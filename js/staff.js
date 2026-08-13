/**
 * staff.js — logic for staff.html
 */

(() => {
  const sidebar = document.getElementById('dashSidebar');
  if (!sidebar) return;

  const user = Auth.requireRole(['staff', 'admin']);
  if (!user) return;

  document.getElementById('userName').textContent = user.displayName;
  document.getElementById('userRole').textContent = user.role === 'admin' ? 'Quản trị viên' : 'Nhân viên';
  document.getElementById('userAvatar').textContent = user.displayName.split(' ').slice(-1)[0].charAt(0).toUpperCase();

  document.getElementById('btnLogout').addEventListener('click', async e => {
    e.preventDefault();
    const ok = await NotifyUI.confirmModal({ title: 'Đăng xuất', message: 'Bạn có chắc chắn muốn đăng xuất?' });
    if (ok) { Auth.logout(); window.location.href = 'login.html'; }
  });

  const TAB_TITLES = {
    overview: 'Tổng quan hàng đợi', calling: 'Gọi số', queue: 'Hàng đợi hiện tại',
    patients: 'Danh sách bệnh nhân', history: 'Lịch sử lấy số'
  };

  function switchTab(tab) {
    Utils.qsa('.dash-sidebar__link[data-tab]').forEach(l => l.classList.toggle('is-active', l.dataset.tab === tab));
    Utils.qsa('.tab-panel[data-tab-panel]').forEach(p => p.classList.toggle('is-active', p.dataset.tabPanel === tab));
    document.getElementById('pageTitle').textContent = TAB_TITLES[tab] || '';
    sidebar.classList.remove('is-open');
    document.getElementById('sidebarScrim').classList.remove('is-open');
    renderAll();
  }

  Utils.qsa('.dash-sidebar__link[data-tab]').forEach(link => {
    link.addEventListener('click', e => { e.preventDefault(); switchTab(link.dataset.tab); });
  });

  const navToggleDash = document.getElementById('navToggleDash');
  const scrim = document.getElementById('sidebarScrim');
  function openSidebar() { sidebar.classList.add('is-open'); scrim.classList.add('is-open'); }
  function closeSidebar() { sidebar.classList.remove('is-open'); scrim.classList.remove('is-open'); }
  if (window.matchMedia('(max-width: 1080px)').matches) navToggleDash.style.display = 'flex';
  window.addEventListener('resize', () => { navToggleDash.style.display = window.matchMedia('(max-width: 1080px)').matches ? 'flex' : 'none'; });
  navToggleDash.addEventListener('click', openSidebar);
  scrim.addEventListener('click', closeSidebar);

  // ---------------- Active department/room selection ----------------
  function populateDeptSelects() {
    const depts = DataManager.getDepartments();
    const rooms = DataManager.getRooms();
    const deptSel = document.getElementById('activeDeptSelect');
    const queueDeptFilter = document.getElementById('queueDeptFilter');
    deptSel.innerHTML = depts.map(d => `<option value="${d.code}">${d.name}</option>`).join('');
    queueDeptFilter.innerHTML = '<option value="">Tất cả khoa</option>' + depts.map(d => `<option value="${d.code}">${d.name}</option>`).join('');
    deptSel.value = user.deptCode && depts.some(d => d.code === user.deptCode) ? user.deptCode : (depts[0] || {}).code;
    updateRoomSelect();

    function updateRoomSelect() {
      const roomSel = document.getElementById('activeRoomSelect');
      const deptRooms = rooms.filter(r => r.deptCode === deptSel.value);
      roomSel.innerHTML = deptRooms.length
        ? deptRooms.map(r => `<option value="${r.id}">${r.id}</option>`).join('')
        : `<option value="P00">P00</option>`;
      if (user.room && deptRooms.some(r => r.id === user.room)) roomSel.value = user.room;
    }
    deptSel.addEventListener('change', updateRoomSelect);
  }
  populateDeptSelects();

  function activeDept() { return document.getElementById('activeDeptSelect').value; }
  function activeRoom() { return document.getElementById('activeRoomSelect').value; }

  // ---------------- Sound toggle ----------------
  function refreshSoundIcon() {
    const s = SpeechAnnouncer.getSettings();
    document.getElementById('soundToggle').innerHTML = Utils.icon(s.enabled ? 'volume' : 'volume-off');
  }
  document.getElementById('soundToggle').addEventListener('click', () => {
    const s = SpeechAnnouncer.getSettings();
    SpeechAnnouncer.setEnabled(!s.enabled);
    refreshSoundIcon();
  });
  refreshSoundIcon();

  // ---------------- Overview ----------------
  function renderOverview() {
    const tickets = DataManager.getTickets();
    document.getElementById('sOvWaiting').textContent = tickets.filter(t => t.status === 'waiting').length;
    document.getElementById('sOvServing').textContent = tickets.filter(t => ['serving', 'calling'].includes(t.status)).length;
    document.getElementById('sOvCompleted').textContent = tickets.filter(t => t.status === 'completed').length;
    document.getElementById('sOvSkipped').textContent = tickets.filter(t => t.status === 'skipped').length;

    const grid = document.getElementById('staffDeptGrid');
    grid.innerHTML = DataManager.getDepartments().map(d => App.deptCardHTML(d, false)).join('');
  }

  // ---------------- Calling panel ----------------
  function renderCallBoard() {
    const dept = activeDept();
    const current = QueueEngine.currentCallFor(dept);
    const queue = QueueEngine.waitingQueueFor(dept);

    document.getElementById('cbNumber').textContent = current ? current.number : '— — —';
    document.getElementById('cbRoom').textContent = current ? `PHÒNG ${current.room}` : 'PHÒNG —';
    document.getElementById('cbNext').textContent = queue.length ? queue[0].number : 'Không còn số chờ';
  }

  document.getElementById('btnCallNext').addEventListener('click', () => {
    const result = QueueEngine.callNext(activeDept(), activeRoom());
    if (!result) { NotifyUI.toast('Không còn bệnh nhân nào đang chờ trong khoa này', 'warning'); return; }
    SpeechAnnouncer.announceCall(result.number, result.room);
    NotifyUI.toast(`Đã gọi số ${result.number}`, 'success');
    renderAll();
  });

  document.getElementById('btnRecall').addEventListener('click', () => {
    const current = QueueEngine.currentCallFor(activeDept());
    if (!current) { NotifyUI.toast('Chưa có số nào đang được gọi', 'warning'); return; }
    QueueEngine.recall(current.number);
    SpeechAnnouncer.announceCall(current.number, current.room);
    NotifyUI.toast(`Đã gọi lại số ${current.number}`, 'info');
    renderAll();
  });

  document.getElementById('btnSkip').addEventListener('click', async () => {
    const current = QueueEngine.currentCallFor(activeDept());
    if (!current) { NotifyUI.toast('Chưa có số nào đang được gọi', 'warning'); return; }
    const ok = await NotifyUI.confirmModal({ title: 'Bỏ qua lượt khám', message: `Bỏ qua số <b>${current.number}</b>?`, confirmText: 'BỎ QUA', danger: true });
    if (!ok) return;
    QueueEngine.skip(current.number);
    NotifyUI.toast(`Đã bỏ qua số ${current.number}`, 'warning');
    renderAll();
  });

  document.getElementById('btnComplete').addEventListener('click', () => {
    const current = QueueEngine.currentCallFor(activeDept());
    if (!current) { NotifyUI.toast('Chưa có số nào đang được gọi', 'warning'); return; }
    QueueEngine.startServing(current.number);
    QueueEngine.complete(current.number);
    NotifyUI.toast(`Đã hoàn thành lượt khám ${current.number}`, 'success');
    renderAll();
  });

  document.getElementById('btnCallSpecific').addEventListener('click', () => {
    const input = document.getElementById('callSpecificInput');
    const number = input.value.trim().toUpperCase();
    if (!number) return;
    const ticket = DataManager.getTicketByNumber(number);
    if (!ticket || ticket.status !== 'waiting') { NotifyUI.toast('Số không hợp lệ hoặc không ở trạng thái chờ', 'error'); return; }
    QueueEngine.callSpecific(number, activeRoom());
    SpeechAnnouncer.announceCall(number, activeRoom());
    NotifyUI.toast(`Đã gọi số ${number}`, 'success');
    input.value = '';
    renderAll();
  });

  // ---------------- Queue table ----------------
  const STATUS_LABEL = { waiting: 'Waiting', calling: 'Calling', serving: 'Serving', completed: 'Completed', skipped: 'Skipped', cancelled: 'Cancelled' };

  function renderQueueTable() {
    const search = document.getElementById('queueSearch').value.trim().toLowerCase();
    const deptFilter = document.getElementById('queueDeptFilter').value;
    const statusFilter = document.getElementById('queueStatusFilter').value;

    let tickets = DataManager.getTickets().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    if (deptFilter) tickets = tickets.filter(t => t.deptCode === deptFilter);
    if (statusFilter) tickets = tickets.filter(t => t.status === statusFilter);
    if (search) tickets = tickets.filter(t => (t.patientName || '').toLowerCase().includes(search) || t.number.toLowerCase().includes(search) || (t.patientPhone || '').includes(search));
    tickets = tickets.slice(0, 100);

    const body = document.getElementById('queueTableBody');
    if (!tickets.length) {
      body.innerHTML = `<tr><td colspan="7"><div class="empty-state">${Utils.icon('ticket')}<div class="empty-state__title">Không có dữ liệu phù hợp</div></div></td></tr>`;
      return;
    }
    const depts = DataManager.getDepartments();
    body.innerHTML = tickets.map(t => {
      const dept = depts.find(d => d.code === t.deptCode);
      const canAct = ['waiting', 'calling', 'serving'].includes(t.status);
      return `
        <tr>
          <td class="mono">${t.number}</td>
          <td>${Utils.escapeHtml(t.patientName)}</td>
          <td>${dept ? dept.name : t.deptCode}</td>
          <td>${Utils.escapeHtml(t.serviceName)}</td>
          <td>${Utils.formatTime(t.createdAt)}</td>
          <td><span class="badge badge--${t.status}">${STATUS_LABEL[t.status]}</span></td>
          <td class="table-actions">
            ${canAct ? `<button class="btn btn--ghost btn--sm" data-quick-complete="${t.number}">Hoàn thành</button>` : ''}
          </td>
        </tr>`;
    }).join('');

    Utils.qsa('[data-quick-complete]', body).forEach(btn => {
      btn.addEventListener('click', () => {
        QueueEngine.complete(btn.dataset.quickComplete);
        NotifyUI.toast(`Đã hoàn thành ${btn.dataset.quickComplete}`, 'success');
        renderAll();
      });
    });
  }

  ['queueSearch'].forEach(id => document.getElementById(id).addEventListener('input', Utils.debounce(renderQueueTable, 200)));
  document.getElementById('queueDeptFilter').addEventListener('change', renderQueueTable);
  document.getElementById('queueStatusFilter').addEventListener('change', renderQueueTable);

  // ---------------- Patients table ----------------
  function renderPatientTable() {
    const search = document.getElementById('patientSearch').value.trim().toLowerCase();
    let patients = DataManager.getPatients();
    if (search) patients = patients.filter(p => [p.id, p.fullName, p.phone, p.cccd].join(' ').toLowerCase().includes(search));
    patients = patients.slice(0, 100);
    const body = document.getElementById('patientTableBody');
    body.innerHTML = patients.length
      ? patients.map(p => `<tr><td class="mono">${p.id}</td><td>${Utils.escapeHtml(p.fullName)}</td><td>${Utils.formatDate(p.dob)}</td><td>${p.phone}</td><td>${p.gender}</td></tr>`).join('')
      : `<tr><td colspan="5"><div class="empty-state">${Utils.icon('users')}<div class="empty-state__title">Không có bệnh nhân phù hợp</div></div></td></tr>`;
  }
  document.getElementById('patientSearch').addEventListener('input', Utils.debounce(renderPatientTable, 200));

  // ---------------- History table ----------------
  function renderHistoryTable() {
    const search = document.getElementById('historySearch').value.trim().toLowerCase();
    const statusFilter = document.getElementById('historyStatusFilter').value;
    let history = DataManager.getHistory();
    if (statusFilter) history = history.filter(h => h.status === statusFilter);
    if (search) history = history.filter(h => (h.patientName || '').toLowerCase().includes(search) || h.number.toLowerCase().includes(search));
    history = history.slice(0, 100);
    const depts = DataManager.getDepartments();
    const body = document.getElementById('historyTableBody');
    body.innerHTML = history.length
      ? history.map(h => {
          const dept = depts.find(d => d.code === h.deptCode);
          return `<tr><td class="mono">${h.number}</td><td>${Utils.escapeHtml(h.patientName)}</td><td>${dept ? dept.name : h.deptCode}</td><td>${Utils.formatDate(h.createdAt)}</td><td><span class="badge badge--${h.status}">${STATUS_LABEL[h.status]}</span></td></tr>`;
        }).join('')
      : `<tr><td colspan="5"><div class="empty-state">${Utils.icon('clock')}<div class="empty-state__title">Chưa có lịch sử</div></div></td></tr>`;
  }
  document.getElementById('historySearch').addEventListener('input', Utils.debounce(renderHistoryTable, 200));
  document.getElementById('historyStatusFilter').addEventListener('change', renderHistoryTable);

  function renderAll() {
    renderOverview();
    renderCallBoard();
    renderQueueTable();
    renderPatientTable();
    renderHistoryTable();
  }

  renderAll();
  setInterval(renderAll, 5000);
})();
