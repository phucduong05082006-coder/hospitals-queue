/**
 * patient.js — drives the 4-step "take a number" wizard on index.html.
 */

(() => {
  if (!document.getElementById('wizard')) return;

  const state = { deptCode: null, serviceId: null, patient: null, ticket: null };

  const stepsBar = document.getElementById('stepsBar');
  const panels = Utils.qsa('.wizard-panel');

  function goToStep(n) {
    panels.forEach(p => p.classList.toggle('is-active', Number(p.dataset.panel) === n));
    Utils.qsa('.steps-bar__step', stepsBar).forEach(s => {
      const step = Number(s.dataset.step);
      s.classList.toggle('is-active', step === n);
      s.classList.toggle('is-done', step < n);
    });
    window.scrollTo({ top: document.getElementById('wizard').offsetTop - 90, behavior: 'smooth' });
  }

  Utils.qsa('[data-back]').forEach(btn => {
    btn.addEventListener('click', () => goToStep(Number(btn.dataset.back)));
  });

  // ---------------- Step 1: Department ----------------
  function renderWizardDepts() {
    const grid = document.getElementById('wizardDeptGrid');
    const depts = DataManager.getDepartments().filter(d => d.active);
    grid.innerHTML = depts.map(d => App.deptCardHTML(d, true)).join('');
    Utils.qsa('[data-dept-code]', grid).forEach(card => {
      card.addEventListener('click', () => selectDept(card.dataset.deptCode));
      card.addEventListener('keydown', e => { if (e.key === 'Enter') selectDept(card.dataset.deptCode); });
    });
  }

  function selectDept(code) {
    state.deptCode = code;
    const dept = DataManager.getDepartments().find(d => d.code === code);
    document.getElementById('selectedDeptName').textContent = dept ? dept.name : '';
    renderServiceGrid();
    goToStep(2);
  }

  // ---------------- Step 2: Service ----------------
  function renderServiceGrid() {
    const grid = document.getElementById('serviceGrid');
    grid.innerHTML = DataManager.SERVICES.map(s => `
      <div class="radio-card" data-service-id="${s.id}" tabindex="0" role="button">
        <div class="radio-card__name">${Utils.escapeHtml(s.name)}</div>
        <div class="radio-card__meta">${Utils.formatCurrency(s.price)}</div>
      </div>
    `).join('');
    Utils.qsa('[data-service-id]', grid).forEach(card => {
      card.addEventListener('click', () => selectService(card.dataset.serviceId));
      card.addEventListener('keydown', e => { if (e.key === 'Enter') selectService(card.dataset.serviceId); });
    });
    document.getElementById('btnToStep3').disabled = true;
  }

  function selectService(id) {
    state.serviceId = id;
    Utils.qsa('.radio-card', document.getElementById('serviceGrid')).forEach(c => {
      c.classList.toggle('is-selected', c.dataset.serviceId === id);
    });
    document.getElementById('btnToStep3').disabled = false;
  }

  document.getElementById('btnToStep3').addEventListener('click', () => goToStep(3));

  // ---------------- Step 3: Patient info ----------------
  const form = document.getElementById('patientForm');

  function setError(fieldId, msg) {
    const errEl = Utils.qs(`[data-error-for="${fieldId}"]`);
    const input = document.getElementById(fieldId);
    if (errEl) errEl.textContent = msg || '';
    if (input) input.classList.toggle('is-invalid', Boolean(msg));
  }

  function validateForm(data) {
    let ok = true;
    if (!Utils.isNonEmpty(data.fullName)) { setError('fFullName', 'Vui lòng nhập họ và tên'); ok = false; } else setError('fFullName', '');
    if (!Utils.isValidDOB(data.dob)) { setError('fDob', 'Ngày sinh không hợp lệ'); ok = false; } else setError('fDob', '');
    if (!Utils.isValidPhone(data.phone)) { setError('fPhone', 'Số điện thoại không hợp lệ (VD: 0912345678)'); ok = false; } else setError('fPhone', '');
    if (!Utils.isValidCCCD(data.cccd)) { setError('fCccd', 'CCCD phải gồm 9 hoặc 12 chữ số'); ok = false; } else setError('fCccd', '');
    if (!Utils.isNonEmpty(data.gender)) { setError('fGender', 'Vui lòng chọn giới tính'); ok = false; } else setError('fGender', '');
    if (!Utils.isNonEmpty(data.visitType)) { setError('fVisitType', 'Vui lòng chọn hình thức khám'); ok = false; } else setError('fVisitType', '');
    return ok;
  }

  form.addEventListener('submit', e => {
    e.preventDefault();
    const fd = new FormData(form);
    const data = Object.fromEntries(fd.entries());
    if (!validateForm(data)) {
      NotifyUI.toast('Vui lòng kiểm tra lại thông tin đã nhập', 'error');
      const firstInvalid = form.querySelector('.is-invalid');
      if (firstInvalid) firstInvalid.focus();
      return;
    }
    state.patient = data;
    renderConfirmStep();
    goToStep(4);
  });

  // ---------------- Step 4: Confirm ----------------
  function renderConfirmStep() {
    const dept = DataManager.getDepartments().find(d => d.code === state.deptCode);
    const service = DataManager.SERVICES.find(s => s.id === state.serviceId);
    const waiting = App.deptWaitingCount(state.deptCode);
    const waitMin = Utils.estimateWaitMinutes(waiting, dept.avgMinutes);
    document.getElementById('confirmRows').innerHTML = `
      <div class="ticket__row"><span>Bệnh nhân</span><span>${Utils.escapeHtml(state.patient.fullName)}</span></div>
      <div class="ticket__row"><span>Khoa</span><span>${Utils.escapeHtml(dept.name)}</span></div>
      <div class="ticket__row"><span>Dịch vụ</span><span>${Utils.escapeHtml(service.name)}</span></div>
      <div class="ticket__row"><span>Số người đang chờ</span><span>${waiting}</span></div>
      <div class="ticket__row"><span>Thời gian chờ dự kiến</span><span>~${waitMin} phút</span></div>
    `;
  }

  document.getElementById('btnConfirmTicket').addEventListener('click', () => {
    createTicket();
  });

  // ---------------- Step 5: Generate ticket ----------------
  function createTicket() {
    // Find or create the patient record
    let patientRecord = DataManager.findPatientByPhone(state.patient.phone);
    if (!patientRecord) {
      patientRecord = DataManager.addPatient({
        id: state.patient.patientCode || Utils.uid('BN'),
        fullName: state.patient.fullName,
        dob: state.patient.dob,
        phone: state.patient.phone,
        cccd: state.patient.cccd,
        gender: state.patient.gender,
        note: state.patient.note || '',
        createdAt: new Date().toISOString()
      });
    }

    const number = DataManager.nextTicketNumber(state.deptCode);
    const dept = DataManager.getDepartments().find(d => d.code === state.deptCode);
    const service = DataManager.SERVICES.find(s => s.id === state.serviceId);
    const room = (DataManager.getRooms().find(r => r.deptCode === state.deptCode) || {}).id || '—';

    const ticket = {
      number,
      deptCode: state.deptCode,
      patientId: patientRecord.id,
      patientName: state.patient.fullName,
      patientPhone: state.patient.phone,
      serviceId: service.id,
      serviceName: service.name,
      status: 'waiting',
      priorityLevel: dept.priority,
      room,
      note: state.patient.note || '',
      createdAt: new Date().toISOString(),
      calledAt: null
    };
    DataManager.addTicket(ticket);
    DataManager.setCurrentTicket(ticket);
    state.ticket = ticket;

    renderTicket();
    goToStep(5);
    NotifyUI.toast('Bạn đã lấy số thành công!', 'success');
  }

  function renderTicket() {
    const t = state.ticket;
    const dept = DataManager.getDepartments().find(d => d.code === t.deptCode);
    const ahead = Utils.peopleAheadInDept(t.deptCode, t.number);
    const waitMin = Utils.estimateWaitMinutes(ahead, dept.avgMinutes);
    const calling = DataManager.getTickets()
      .filter(x => x.deptCode === t.deptCode && ['calling', 'serving'].includes(x.status))
      .sort((a, b) => new Date(b.calledAt || 0) - new Date(a.calledAt || 0))[0];

    document.getElementById('ticketNumber').textContent = t.number;
    document.getElementById('ticketDept').textContent = dept.name;
    document.getElementById('ticketService').textContent = t.serviceName;
    document.getElementById('ticketCalling').textContent = calling ? calling.number : 'Chưa gọi';
    document.getElementById('ticketAhead').textContent = ahead;
    document.getElementById('ticketWait').textContent = `~${waitMin} phút`;
    document.getElementById('ticketDate').textContent = Utils.formatDateTime(t.createdAt);
  }

  document.getElementById('btnPrintTicket').addEventListener('click', () => window.print());

  document.getElementById('btnDownloadTicket').addEventListener('click', () => {
    downloadTicketAsImage(state.ticket);
  });

  function downloadTicketAsImage(t) {
    if (!t) return;
    const dept = DataManager.getDepartments().find(d => d.code === t.deptCode);
    const canvas = document.createElement('canvas');
    canvas.width = 640; canvas.height = 820;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = '#e0e8ed'; ctx.setLineDash([6, 6]); ctx.lineWidth = 2;
    ctx.strokeRect(20, 20, canvas.width - 40, canvas.height - 40);
    ctx.setLineDash([]);

    ctx.fillStyle = '#55697A'; ctx.font = '700 18px Arial'; ctx.textAlign = 'center';
    ctx.fillText('BỆNH VIỆN ABC', canvas.width / 2, 90);

    ctx.fillStyle = '#8598A6'; ctx.font = '600 14px Arial';
    ctx.fillText('SỐ THỨ TỰ', canvas.width / 2, 130);

    ctx.fillStyle = '#1D6FA5'; ctx.font = '800 120px "Courier New"';
    ctx.fillText(t.number, canvas.width / 2, 280);

    const rows = [
      ['Khoa', dept.name],
      ['Dịch vụ', t.serviceName],
      ['Bệnh nhân', t.patientName],
      ['Ngày', Utils.formatDateTime(t.createdAt)]
    ];
    ctx.textAlign = 'left'; ctx.font = '600 16px Arial';
    let y = 380;
    rows.forEach(([label, val]) => {
      ctx.fillStyle = '#8598A6'; ctx.fillText(label, 60, y);
      ctx.fillStyle = '#142430'; ctx.textAlign = 'right'; ctx.fillText(String(val), canvas.width - 60, y);
      ctx.textAlign = 'left';
      y += 44;
    });

    const link = document.createElement('a');
    link.download = `phieu-so-${t.number}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    NotifyUI.toast('Đã tải phiếu số thứ tự', 'success');
  }

  renderWizardDepts();
})();
