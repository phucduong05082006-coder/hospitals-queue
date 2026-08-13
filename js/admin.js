/**
 * admin.js — logic for admin.html (full admin control panel)
 */

(() => {
  const sidebar = document.getElementById('dashSidebar');
  if (!sidebar) return;

  const user = Auth.requireRole(['admin']);
  if (!user) return;

  document.getElementById('userName').textContent = user.displayName;
  document.getElementById('userRole').textContent = 'Quản trị viên';
  document.getElementById('userAvatar').textContent = user.displayName.split(' ').slice(-1)[0].charAt(0).toUpperCase();

  document.getElementById('btnLogout').addEventListener('click', async e => {
    e.preventDefault();
    const ok = await NotifyUI.confirmModal({ title: 'Đăng xuất', message: 'Bạn có chắc chắn muốn đăng xuất?' });
    if (ok) { Auth.logout(); window.location.href = 'login.html'; }
  });

  // ---------------- Tabs ----------------
  const TAB_TITLES = {
    overview: 'Tổng quan hệ thống', departments: 'Quản lý khoa', rooms: 'Quản lý phòng khám',
    patients: 'Quản lý bệnh nhân', history: 'Lịch sử lấy số', statistics: 'Thống kê', settings: 'Cài đặt hệ thống'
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

  // ---------------- Generic form modal helper ----------------
  const modalTemplate = document.getElementById('formModalTemplate');
  function openFormModal({ title, fields, initial = {}, onSave }) {
    const node = modalTemplate.content.cloneNode(true);
    const backdrop = node.querySelector('.modal-backdrop');
    backdrop.querySelector('.modal-card__title').textContent = title;
    const body = backdrop.querySelector('.modal-card__form-body');
    body.innerHTML = fields.map(f => {
      if (f.type === 'select') {
        return `<div class="field"><label>${f.label}</label>
          <select data-field="${f.name}">${f.options.map(o => `<option value="${o.value}" ${initial[f.name] === o.value ? 'selected' : ''}>${o.label}</option>`).join('')}</select></div>`;
      }
      if (f.type === 'checkbox') {
        return `<div class="field"><label style="display:flex;align-items:center;gap:8px;"><input type="checkbox" data-field="${f.name}" ${initial[f.name] ? 'checked' : ''} style="width:18px;height:18px;" /> ${f.label}</label></div>`;
      }
      return `<div class="field"><label>${f.label}</label><input type="${f.type || 'text'}" data-field="${f.name}" value="${initial[f.name] ?? ''}" placeholder="${f.placeholder || ''}" /></div>`;
    }).join('');

    document.getElementById('sidebarScrim').parentElement; // no-op, keep structure
    document.body.appendChild(backdrop);
    requestAnimationFrame(() => backdrop.classList.add('modal-backdrop--show'));

    function close() { backdrop.classList.remove('modal-backdrop--show'); setTimeout(() => backdrop.remove(), 200); }
    backdrop.addEventListener('click', e => { if (e.target === backdrop) close(); });
    backdrop.querySelector('[data-action="cancel"]').addEventListener('click', close);
    backdrop.querySelector('[data-action="save"]').addEventListener('click', () => {
      const values = {};
      fields.forEach(f => {
        const el = backdrop.querySelector(`[data-field="${f.name}"]`);
        values[f.name] = f.type === 'checkbox' ? el.checked : el.value.trim();
      });
      const missing = fields.filter(f => f.required && !values[f.name] && f.type !== 'checkbox');
      if (missing.length) {
        NotifyUI.toast(`Vui lòng nhập: ${missing.map(f => f.label).join(', ')}`, 'error');
        return;
      }
      onSave(values);
      close();
    });
  }

  // ================= DEPARTMENTS =================
  function renderDeptTable() {
    const search = document.getElementById('deptSearch').value.trim().toLowerCase();
    let depts = DataManager.getDepartments();
    if (search) depts = depts.filter(d => d.name.toLowerCase().includes(search) || d.code.toLowerCase().includes(search));
    const rooms = DataManager.getRooms();
    const body = document.getElementById('deptTableBody');
    body.innerHTML = depts.length ? depts.map(d => {
      const room = (rooms.find(r => r.deptCode === d.code) || {}).id || '—';
      return `
        <tr>
          <td class="mono">${d.code}</td>
          <td>${Utils.escapeHtml(d.name)}</td>
          <td>${room}</td>
          <td>${d.avgMinutes} phút</td>
          <td><span class="badge ${d.active ? 'badge--active' : 'badge--paused'}">${d.active ? 'Hoạt động' : 'Tạm dừng'}</span></td>
          <td class="table-actions">
            <button class="icon-btn btn--sm" data-edit-dept="${d.code}" title="Sửa">${Utils.icon('edit', 'icon icon--sm')}</button>
            <button class="icon-btn btn--sm" data-toggle-dept="${d.code}" title="Bật/tắt">${Utils.icon(d.active ? 'volume-off' : 'volume', 'icon icon--sm')}</button>
            <button class="icon-btn btn--sm" data-delete-dept="${d.code}" title="Xóa">${Utils.icon('trash', 'icon icon--sm')}</button>
          </td>
        </tr>`;
    }).join('') : `<tr><td colspan="6"><div class="empty-state">${Utils.icon('building')}<div class="empty-state__title">Chưa có khoa nào</div></div></td></tr>`;

    Utils.qsa('[data-edit-dept]', body).forEach(btn => btn.addEventListener('click', () => editDept(btn.dataset.editDept)));
    Utils.qsa('[data-toggle-dept]', body).forEach(btn => btn.addEventListener('click', () => toggleDept(btn.dataset.toggleDept)));
    Utils.qsa('[data-delete-dept]', body).forEach(btn => btn.addEventListener('click', () => deleteDept(btn.dataset.deleteDept)));
  }

  document.getElementById('deptSearch').addEventListener('input', Utils.debounce(renderDeptTable, 200));

  document.getElementById('btnAddDept').addEventListener('click', () => {
    openFormModal({
      title: 'Thêm khoa mới',
      fields: [
        { name: 'code', label: 'Mã khoa (1 chữ cái)', required: true, placeholder: 'K' },
        { name: 'name', label: 'Tên khoa', required: true, placeholder: 'Khoa Xét nghiệm' },
        { name: 'avgMinutes', label: 'Thời gian khám TB (phút)', type: 'number', required: true, placeholder: '6' },
        { name: 'icon', label: 'Icon', type: 'select', options: [
          { value: 'stethoscope', label: 'Ống nghe' }, { value: 'heart-pulse', label: 'Tim mạch' },
          { value: 'eye', label: 'Mắt' }, { value: 'baby', label: 'Nhi' }, { value: 'sparkles', label: 'Da liễu' }
        ] },
        { name: 'active', label: 'Đang hoạt động', type: 'checkbox' }
      ],
      initial: { active: true, avgMinutes: 6 },
      onSave: values => {
        const code = values.code.toUpperCase().slice(0, 2);
        if (DataManager.getDepartments().some(d => d.code === code)) {
          NotifyUI.toast('Mã khoa đã tồn tại', 'error'); return;
        }
        DataManager.addDepartment({
          code, name: values.name, icon: values.icon || 'stethoscope',
          avgMinutes: Number(values.avgMinutes) || 6, active: Boolean(values.active), priority: 4
        });
        const settings = DataManager.getSettings();
        settings.counters = settings.counters || {}; settings.counters[code] = 0;
        DataManager.saveSettings(settings);
        NotifyUI.toast('Đã thêm khoa mới', 'success');
        renderAll();
      }
    });
  });

  function editDept(code) {
    const dept = DataManager.getDepartments().find(d => d.code === code);
    if (!dept) return;
    openFormModal({
      title: `Sửa khoa: ${dept.name}`,
      fields: [
        { name: 'name', label: 'Tên khoa', required: true },
        { name: 'avgMinutes', label: 'Thời gian khám TB (phút)', type: 'number', required: true },
        { name: 'active', label: 'Đang hoạt động', type: 'checkbox' }
      ],
      initial: dept,
      onSave: values => {
        DataManager.updateDepartment(code, { name: values.name, avgMinutes: Number(values.avgMinutes) || dept.avgMinutes, active: Boolean(values.active) });
        NotifyUI.toast('Đã cập nhật khoa', 'success');
        renderAll();
      }
    });
  }

  function toggleDept(code) {
    const dept = DataManager.getDepartments().find(d => d.code === code);
    if (!dept) return;
    DataManager.updateDepartment(code, { active: !dept.active });
    NotifyUI.toast(`Đã ${dept.active ? 'tạm dừng' : 'kích hoạt'} ${dept.name}`, 'info');
    renderAll();
  }

  async function deleteDept(code) {
    const dept = DataManager.getDepartments().find(d => d.code === code);
    const ok = await NotifyUI.confirmModal({ title: 'Xóa khoa', message: `Bạn có chắc chắn muốn xóa <b>${Utils.escapeHtml(dept.name)}</b>?`, confirmText: 'XÓA', danger: true });
    if (!ok) return;
    DataManager.deleteDepartment(code);
    NotifyUI.toast('Đã xóa khoa', 'success');
    renderAll();
  }

  // ================= ROOMS =================
  function renderRoomTable() {
    const search = document.getElementById('roomSearch').value.trim().toLowerCase();
    let rooms = DataManager.getRooms();
    if (search) rooms = rooms.filter(r => r.id.toLowerCase().includes(search));
    const depts = DataManager.getDepartments();
    const body = document.getElementById('roomTableBody');
    body.innerHTML = rooms.length ? rooms.map(r => {
      const dept = depts.find(d => d.code === r.deptCode);
      return `
        <tr>
          <td class="mono">${r.id}</td>
          <td>${dept ? Utils.escapeHtml(dept.name) : '—'}</td>
          <td>${r.staffCount}</td>
          <td class="table-actions">
            <button class="icon-btn btn--sm" data-edit-room="${r.id}" title="Sửa">${Utils.icon('edit', 'icon icon--sm')}</button>
            <button class="icon-btn btn--sm" data-delete-room="${r.id}" title="Xóa">${Utils.icon('trash', 'icon icon--sm')}</button>
          </td>
        </tr>`;
    }).join('') : `<tr><td colspan="4"><div class="empty-state">${Utils.icon('door-open')}<div class="empty-state__title">Chưa có phòng nào</div></div></td></tr>`;

    Utils.qsa('[data-edit-room]', body).forEach(btn => btn.addEventListener('click', () => editRoom(btn.dataset.editRoom)));
    Utils.qsa('[data-delete-room]', body).forEach(btn => btn.addEventListener('click', () => deleteRoom(btn.dataset.deleteRoom)));
  }

  document.getElementById('roomSearch').addEventListener('input', Utils.debounce(renderRoomTable, 200));

  function deptOptions() {
    return DataManager.getDepartments().map(d => ({ value: d.code, label: d.name }));
  }

  document.getElementById('btnAddRoom').addEventListener('click', () => {
    openFormModal({
      title: 'Thêm phòng khám',
      fields: [
        { name: 'id', label: 'Mã phòng', required: true, placeholder: 'P11' },
        { name: 'deptCode', label: 'Gán cho khoa', type: 'select', options: deptOptions(), required: true },
        { name: 'staffCount', label: 'Số lượng nhân viên', type: 'number', required: true, placeholder: '1' }
      ],
      initial: { staffCount: 1 },
      onSave: values => {
        const id = values.id.toUpperCase();
        if (DataManager.getRooms().some(r => r.id === id)) { NotifyUI.toast('Mã phòng đã tồn tại', 'error'); return; }
        DataManager.addRoom({ id, deptCode: values.deptCode, staffCount: Number(values.staffCount) || 1 });
        NotifyUI.toast('Đã thêm phòng khám', 'success');
        renderAll();
      }
    });
  });

  function editRoom(id) {
    const room = DataManager.getRooms().find(r => r.id === id);
    if (!room) return;
    openFormModal({
      title: `Sửa phòng: ${id}`,
      fields: [
        { name: 'deptCode', label: 'Gán cho khoa', type: 'select', options: deptOptions(), required: true },
        { name: 'staffCount', label: 'Số lượng nhân viên', type: 'number', required: true }
      ],
      initial: room,
      onSave: values => {
        DataManager.updateRoom(id, { deptCode: values.deptCode, staffCount: Number(values.staffCount) || room.staffCount });
        NotifyUI.toast('Đã cập nhật phòng khám', 'success');
        renderAll();
      }
    });
  }

  async function deleteRoom(id) {
    const ok = await NotifyUI.confirmModal({ title: 'Xóa phòng', message: `Bạn có chắc chắn muốn xóa phòng <b>${id}</b>?`, confirmText: 'XÓA', danger: true });
    if (!ok) return;
    DataManager.deleteRoom(id);
    NotifyUI.toast('Đã xóa phòng khám', 'success');
    renderAll();
  }

  // ================= PATIENTS =================
  function renderPatientTable() {
    const search = document.getElementById('aPatientSearch').value.trim().toLowerCase();
    let patients = DataManager.getPatients();
    if (search) patients = patients.filter(p => [p.id, p.fullName, p.phone, p.cccd].join(' ').toLowerCase().includes(search));
    patients = patients.slice(0, 150);
    const body = document.getElementById('aPatientTableBody');
    body.innerHTML = patients.length ? patients.map(p => `
      <tr>
        <td class="mono">${p.id}</td>
        <td>${Utils.escapeHtml(p.fullName)}</td>
        <td>${Utils.formatDate(p.dob)}</td>
        <td>${p.phone}</td>
        <td>${p.gender}</td>
        <td class="table-actions">
          <button class="icon-btn btn--sm" data-edit-patient="${p.id}" title="Sửa">${Utils.icon('edit', 'icon icon--sm')}</button>
          <button class="icon-btn btn--sm" data-delete-patient="${p.id}" title="Xóa">${Utils.icon('trash', 'icon icon--sm')}</button>
        </td>
      </tr>`).join('') : `<tr><td colspan="6"><div class="empty-state">${Utils.icon('users')}<div class="empty-state__title">Không có bệnh nhân phù hợp</div></div></td></tr>`;

    Utils.qsa('[data-edit-patient]', body).forEach(btn => btn.addEventListener('click', () => editPatient(btn.dataset.editPatient)));
    Utils.qsa('[data-delete-patient]', body).forEach(btn => btn.addEventListener('click', () => deletePatient(btn.dataset.deletePatient)));
  }
  document.getElementById('aPatientSearch').addEventListener('input', Utils.debounce(renderPatientTable, 200));

  document.getElementById('btnAddPatient').addEventListener('click', () => {
    openFormModal({
      title: 'Thêm bệnh nhân',
      fields: [
        { name: 'fullName', label: 'Họ và tên', required: true },
        { name: 'dob', label: 'Ngày sinh', type: 'date', required: true },
        { name: 'phone', label: 'Số điện thoại', required: true },
        { name: 'cccd', label: 'CCCD', required: true },
        { name: 'gender', label: 'Giới tính', type: 'select', options: [{ value: 'Nam', label: 'Nam' }, { value: 'Nữ', label: 'Nữ' }, { value: 'Khác', label: 'Khác' }], required: true }
      ],
      onSave: values => {
        if (!Utils.isValidPhone(values.phone)) { NotifyUI.toast('Số điện thoại không hợp lệ', 'error'); return; }
        if (!Utils.isValidCCCD(values.cccd)) { NotifyUI.toast('CCCD không hợp lệ', 'error'); return; }
        DataManager.addPatient({ id: Utils.uid('BN'), ...values, note: '', createdAt: new Date().toISOString() });
        NotifyUI.toast('Đã thêm bệnh nhân', 'success');
        renderAll();
      }
    });
  });

  function editPatient(id) {
    const patient = DataManager.getPatients().find(p => p.id === id);
    if (!patient) return;
    openFormModal({
      title: `Sửa bệnh nhân: ${patient.fullName}`,
      fields: [
        { name: 'fullName', label: 'Họ và tên', required: true },
        { name: 'phone', label: 'Số điện thoại', required: true },
        { name: 'gender', label: 'Giới tính', type: 'select', options: [{ value: 'Nam', label: 'Nam' }, { value: 'Nữ', label: 'Nữ' }, { value: 'Khác', label: 'Khác' }], required: true }
      ],
      initial: patient,
      onSave: values => {
        if (!Utils.isValidPhone(values.phone)) { NotifyUI.toast('Số điện thoại không hợp lệ', 'error'); return; }
        DataManager.updatePatient(id, values);
        NotifyUI.toast('Đã cập nhật bệnh nhân', 'success');
        renderAll();
      }
    });
  }

  async function deletePatient(id) {
    const ok = await NotifyUI.confirmModal({ title: 'Xóa bệnh nhân', message: 'Bạn có chắc chắn muốn xóa bệnh nhân này?', confirmText: 'XÓA', danger: true });
    if (!ok) return;
    DataManager.deletePatient(id);
    NotifyUI.toast('Đã xóa bệnh nhân', 'success');
    renderAll();
  }

  // ================= HISTORY =================
  const STATUS_LABEL = { waiting: 'Waiting', calling: 'Calling', serving: 'Serving', completed: 'Completed', skipped: 'Skipped', cancelled: 'Cancelled' };

  function populateHistoryDeptFilter() {
    const sel = document.getElementById('aHistoryDeptFilter');
    sel.innerHTML = '<option value="">Tất cả khoa</option>' + DataManager.getDepartments().map(d => `<option value="${d.code}">${d.name}</option>`).join('');
  }

  function renderHistoryTable() {
    const search = document.getElementById('aHistorySearch').value.trim().toLowerCase();
    const deptFilter = document.getElementById('aHistoryDeptFilter').value;
    const statusFilter = document.getElementById('aHistoryStatusFilter').value;
    let history = DataManager.getHistory();
    if (deptFilter) history = history.filter(h => h.deptCode === deptFilter);
    if (statusFilter) history = history.filter(h => h.status === statusFilter);
    if (search) history = history.filter(h => (h.patientName || '').toLowerCase().includes(search) || h.number.toLowerCase().includes(search));
    history = history.slice(0, 150);
    const depts = DataManager.getDepartments();
    const body = document.getElementById('aHistoryTableBody');
    body.innerHTML = history.length ? history.map(h => {
      const dept = depts.find(d => d.code === h.deptCode);
      return `<tr><td class="mono">${h.number}</td><td>${Utils.escapeHtml(h.patientName)}</td><td>${dept ? dept.name : h.deptCode}</td><td>${Utils.formatDate(h.createdAt)}</td><td><span class="badge badge--${h.status}">${STATUS_LABEL[h.status]}</span></td></tr>`;
    }).join('') : `<tr><td colspan="5"><div class="empty-state">${Utils.icon('clock')}<div class="empty-state__title">Chưa có lịch sử</div></div></td></tr>`;
  }
  document.getElementById('aHistorySearch').addEventListener('input', Utils.debounce(renderHistoryTable, 200));
  document.getElementById('aHistoryDeptFilter').addEventListener('change', renderHistoryTable);
  document.getElementById('aHistoryStatusFilter').addEventListener('change', renderHistoryTable);

  document.getElementById('btnExportHistoryCsv').addEventListener('click', () => {
    const history = DataManager.getHistory();
    const header = ['So', 'BenhNhan', 'Khoa', 'DichVu', 'Ngay', 'TrangThai'];
    const rows = history.map(h => [h.number, h.patientName, h.deptCode, h.serviceName, Utils.formatDateTime(h.createdAt), h.status]);
    const csv = [header, ...rows].map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
    downloadBlob(csv, 'lich-su-lay-so.csv', 'text/csv;charset=utf-8;');
    NotifyUI.toast('Đã xuất file CSV', 'success');
  });

  function downloadBlob(content, filename, type) {
    const blob = new Blob(['\ufeff' + content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename; a.click();
    URL.revokeObjectURL(url);
  }

  // ================= OVERVIEW =================
  function renderOverview() {
    const tickets = DataManager.getTickets();
    const patients = DataManager.getPatients();
    document.getElementById('aTotalPatients').textContent = patients.length;
    document.getElementById('aWaiting').textContent = tickets.filter(t => t.status === 'waiting').length;
    document.getElementById('aCompleted').textContent = tickets.filter(t => t.status === 'completed').length;

    const days = new Set(tickets.map(t => Utils.formatDate(t.createdAt)));
    document.getElementById('aAvgPerDay').textContent = Math.round(tickets.length / Math.max(1, days.size));

    document.getElementById('adDeptGrid').innerHTML = DataManager.getDepartments().map(d => App.deptCardHTML(d, false)).join('');
  }

  // ================= STATISTICS =================
  function renderStatistics() {
    const panel = document.querySelector('[data-tab-panel="statistics"]');
    if (!panel.classList.contains('is-active')) return;

    const tickets = DataManager.getTickets();
    const depts = DataManager.getDepartments();

    // By department
    const byDept = depts.map(d => tickets.filter(t => t.deptCode === d.code).length);
    Charts.barChart(document.getElementById('chartByDept'), depts.map(d => d.code), byDept);

    // By hour
    const hourCounts = new Array(24).fill(0);
    tickets.forEach(t => { const h = new Date(t.createdAt).getHours(); hourCounts[h] += 1; });
    const hourLabels = hourCounts.map((_, i) => `${i}h`);
    Charts.lineChart(document.getElementById('chartByHour'), hourLabels, hourCounts, { color: '#2E9E75' });

    // Status distribution
    const statuses = ['waiting', 'calling', 'serving', 'completed', 'skipped', 'cancelled'];
    const statusCounts = statuses.map(s => tickets.filter(t => t.status === s).length);
    Charts.doughnutChart(document.getElementById('chartStatus'), statuses.map(s => STATUS_LABEL[s]), statusCounts);

    // Summary metrics
    const completedWithWait = tickets.filter(t => t.status === 'completed' && t.calledAt);
    const avgWait = completedWithWait.length
      ? Math.round(completedWithWait.reduce((sum, t) => sum + (new Date(t.calledAt) - new Date(t.createdAt)) / 60000, 0) / completedWithWait.length)
      : 0;
    document.getElementById('statAvgWait').textContent = `${Math.max(0, avgWait)} phút`;

    let topDeptIdx = byDept.indexOf(Math.max(...byDept));
    document.getElementById('statTopDept').textContent = depts[topDeptIdx] ? depts[topDeptIdx].name : '—';

    let topHourIdx = hourCounts.indexOf(Math.max(...hourCounts));
    document.getElementById('statTopHour').textContent = `${topHourIdx}h - ${topHourIdx + 1}h`;
  }

  // ================= SETTINGS =================
  function initSettingsForm() {
    const settings = DataManager.getSettings();
    document.getElementById('settingSoundEnabled').checked = settings.soundEnabled !== false;
    document.getElementById('settingVolume').value = typeof settings.soundVolume === 'number' ? settings.soundVolume : 0.8;
  }
  document.getElementById('settingSoundEnabled').addEventListener('change', e => SpeechAnnouncer.setEnabled(e.target.checked));
  document.getElementById('settingVolume').addEventListener('input', e => SpeechAnnouncer.setVolume(Number(e.target.value)));

  document.getElementById('btnExportJson').addEventListener('click', () => {
    const data = DataManager.exportAll();
    downloadBlob(JSON.stringify(data, null, 2), `hospital-queue-export-${Date.now()}.json`, 'application/json');
    NotifyUI.toast('Đã xuất dữ liệu JSON', 'success');
  });

  document.getElementById('btnImportJson').addEventListener('click', () => document.getElementById('importFileInput').click());
  document.getElementById('importFileInput').addEventListener('change', async e => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const ok = await NotifyUI.confirmModal({ title: 'Import dữ liệu', message: 'Import sẽ ghi đè toàn bộ dữ liệu hiện tại. Tiếp tục?', confirmText: 'IMPORT', danger: true });
      if (!ok) return;
      DataManager.importAll(parsed);
      NotifyUI.toast('Đã import dữ liệu thành công', 'success');
      renderAll();
    } catch (err) {
      console.warn('Import failed', err);
      NotifyUI.alertModal({ title: 'Import thất bại', message: 'File JSON không hợp lệ hoặc thiếu dữ liệu bắt buộc.', type: 'error' });
    } finally {
      e.target.value = '';
    }
  });

  document.getElementById('btnResetSystem').addEventListener('click', async () => {
    const ok = await NotifyUI.confirmModal({
      title: 'CẢNH BÁO',
      message: 'Toàn bộ dữ liệu demo sẽ bị xóa và thay bằng dữ liệu mẫu ban đầu. Hành động này không thể hoàn tác.',
      confirmText: 'RESET', cancelText: 'HỦY', danger: true
    });
    if (!ok) return;
    DataManager.resetSystem();
    NotifyUI.toast('Đã reset dữ liệu hệ thống', 'success');
    renderAll();
  });

  function renderAll() {
    renderOverview();
    renderDeptTable();
    renderRoomTable();
    renderPatientTable();
    populateHistoryDeptFilter();
    renderHistoryTable();
    renderStatistics();
  }

  initSettingsForm();
  renderAll();
  setInterval(renderAll, 6000);
})();
