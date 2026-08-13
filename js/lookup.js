/**
 * lookup.js — logic for lookup.html (tra cứu số thứ tự)
 */

(() => {
  const form = document.getElementById('lookupForm');
  if (!form) return;

  const resultBox = document.getElementById('lookupResult');
  const emptyBox = document.getElementById('lookupEmpty');
  const errorEl = document.getElementById('lookupError');
  let activeNumber = null;
  let pollTimer = null;

  function findTicket(number, phone) {
    const tickets = DataManager.getTickets();
    if (number) {
      return tickets.find(t => t.number.toLowerCase() === number.toLowerCase()) || null;
    }
    if (phone) {
      const matches = tickets.filter(t => t.patientPhone === phone && ['waiting', 'calling', 'serving'].includes(t.status));
      return matches.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0] || null;
    }
    return null;
  }

  const STATUS_LABEL = {
    waiting: 'Đang chờ', calling: 'Đang được gọi', serving: 'Đang khám',
    completed: 'Đã hoàn thành', skipped: 'Đã bỏ qua', cancelled: 'Đã hủy'
  };

  function renderResult(ticket) {
    const dept = DataManager.getDepartments().find(d => d.code === ticket.deptCode);
    const ahead = Utils.peopleAheadInDept(ticket.deptCode, ticket.number);
    const waitMin = Utils.estimateWaitMinutes(ahead, dept ? dept.avgMinutes : 5);
    const calling = DataManager.getTickets()
      .filter(t => t.deptCode === ticket.deptCode && ['calling', 'serving'].includes(t.status))
      .sort((a, b) => new Date(b.calledAt || 0) - new Date(a.calledAt || 0))[0];

    document.getElementById('rNumber').textContent = ticket.number;
    document.getElementById('rCalling').textContent = calling ? calling.number : 'Chưa gọi';
    document.getElementById('rAhead').textContent = ['waiting'].includes(ticket.status) ? `${ahead} người` : '—';
    document.getElementById('rWait').textContent = ticket.status === 'waiting' ? `~${waitMin} phút` : '—';
    document.getElementById('rStatus').textContent = STATUS_LABEL[ticket.status] || ticket.status;
    document.getElementById('rDept').textContent = dept ? dept.name : ticket.deptCode;
    document.getElementById('rRoom').textContent = ticket.room || '—';

    const cancelBtn = document.getElementById('btnCancelTicket');
    cancelBtn.style.display = ticket.status === 'waiting' ? 'inline-flex' : 'none';

    resultBox.style.display = 'block';
    emptyBox.style.display = 'none';
  }

  function doSearch(showEmptyToast) {
    const number = document.getElementById('lkNumber').value.trim();
    const phone = document.getElementById('lkPhone').value.trim();
    errorEl.textContent = '';

    if (!number && !phone) {
      errorEl.textContent = 'Vui lòng nhập số thứ tự hoặc số điện thoại';
      return;
    }
    if (phone && !Utils.isValidPhone(phone)) {
      errorEl.textContent = 'Số điện thoại không hợp lệ';
      return;
    }

    const ticket = findTicket(number, phone);
    if (!ticket) {
      resultBox.style.display = 'none';
      emptyBox.style.display = 'block';
      activeNumber = null;
      if (showEmptyToast) NotifyUI.toast('Không tìm thấy số thứ tự phù hợp', 'error');
      return;
    }
    activeNumber = ticket.number;
    renderResult(ticket);
  }

  form.addEventListener('submit', e => {
    e.preventDefault();
    doSearch(true);
  });

  document.getElementById('btnCancelTicket').addEventListener('click', async () => {
    if (!activeNumber) return;
    const ok = await NotifyUI.confirmModal({
      title: 'Hủy số thứ tự',
      message: `Bạn có chắc chắn muốn hủy số <b>${Utils.escapeHtml(activeNumber)}</b>?`,
      confirmText: 'HỦY SỐ', cancelText: 'KHÔNG', danger: true
    });
    if (!ok) return;
    DataManager.updateTicket(activeNumber, { status: 'cancelled' });
    const ticket = DataManager.getTicketByNumber(activeNumber);
    DataManager.addHistoryEntry(ticket);
    NotifyUI.toast('Đã hủy số thứ tự của bạn', 'success');
    doSearch(false);
  });

  // Auto refresh every 4s while a ticket is being tracked
  pollTimer = setInterval(() => {
    if (activeNumber) {
      const t = DataManager.getTicketByNumber(activeNumber);
      if (t) renderResult(t);
    }
  }, 4000);

  // Pre-fill from the ticket just taken on index.html, if any
  const current = DataManager.getCurrentTicket();
  if (current && current.number) {
    document.getElementById('lkNumber').value = current.number;
    doSearch(false);
  }
})();
