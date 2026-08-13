/**
 * display.js — logic for display.html, the public "now serving" board.
 * Listens for changes made by staff.html (via the `storage` event, which
 * fires cross-tab) and also polls locally as a fallback within one tab.
 */

(() => {
  let lastAnnouncedNumber = null;

  function tickClock() {
    document.getElementById('qdClock').textContent = new Date().toLocaleTimeString('vi-VN');
  }

  function latestCalled() {
    return DataManager.getTickets()
      .filter(t => ['calling', 'serving'].includes(t.status) && t.calledAt)
      .sort((a, b) => new Date(b.calledAt) - new Date(a.calledAt))[0] || null;
  }

  function renderHero() {
    const t = latestCalled();
    const numberEl = document.getElementById('qdNumber');
    const roomEl = document.getElementById('qdRoom');

    if (!t) {
      numberEl.textContent = '— — —';
      roomEl.textContent = 'PHÒNG —';
      return;
    }

    if (t.number !== lastAnnouncedNumber) {
      numberEl.classList.remove('anim-flip');
      // eslint-disable-next-line no-unused-expressions
      void numberEl.offsetWidth; // restart animation
      numberEl.classList.add('anim-flip');
      SpeechAnnouncer.announceCall(t.number, t.room);
      lastAnnouncedNumber = t.number;
    }
    numberEl.textContent = t.number;
    roomEl.textContent = `PHÒNG ${t.room.replace(/\D/g, '') || t.room}`;
  }

  function renderDeptList() {
    const list = document.getElementById('qdDeptList');
    const departments = DataManager.getDepartments().filter(d => d.active);
    const tickets = DataManager.getTickets();

    list.innerHTML = departments.map(dept => {
      const recent = tickets
        .filter(t => t.deptCode === dept.code && ['calling', 'serving'].includes(t.status))
        .sort((a, b) => new Date(b.calledAt || 0) - new Date(a.calledAt || 0))
        .slice(0, 3);
      const room = (DataManager.getRooms().find(r => r.deptCode === dept.code) || {}).id || '—';
      const rows = recent.length
        ? recent.map(t => `<div class="qd-dept__row"><span>${t.number}</span><span>${room}</span></div>`).join('')
        : `<div class="qd-dept__row"><span>—</span><span>${room}</span></div>`;
      return `<div class="qd-dept"><div class="qd-dept__name">${dept.name.toUpperCase()}</div>${rows}</div>`;
    }).join('');
  }

  function refresh() {
    renderHero();
    renderDeptList();
  }

  tickClock();
  setInterval(tickClock, 1000);
  refresh();
  setInterval(refresh, 2500);

  // Cross-tab updates (staff.html running in another tab/window)
  window.addEventListener('storage', e => {
    if (e.key === DataManager.KEYS.TICKETS) refresh();
  });
})();
