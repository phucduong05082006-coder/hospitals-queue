/**
 * queue.js — queue transition rules shared by the staff dashboard.
 * Handles FIFO + priority ordering (cấp cứu > trẻ em/người cao tuổi > lịch hẹn > thường).
 */

const QueueEngine = (() => {

  function priorityScore(ticket) {
    // Lower number = called sooner. priorityLevel comes from the department,
    // 1 = Cấp cứu, 2 = Trẻ em / người cao tuổi, 3 = Đặt lịch, 4 = Thông thường.
    let score = ticket.priorityLevel || 4;
    if (ticket.serviceId === 'priority') score = Math.min(score, 1);
    if (ticket.serviceId === 'appointment') score = Math.min(score, 3);
    return score;
  }

  function waitingQueueFor(deptCode) {
    return DataManager.getTickets()
      .filter(t => t.deptCode === deptCode && t.status === 'waiting')
      .sort((a, b) => {
        const p = priorityScore(a) - priorityScore(b);
        if (p !== 0) return p;
        return new Date(a.createdAt) - new Date(b.createdAt);
      });
  }

  function callNext(deptCode, room) {
    const queue = waitingQueueFor(deptCode);
    if (!queue.length) return null;
    const next = queue[0];
    return DataManager.updateTicket(next.number, {
      status: 'calling',
      room: room || next.room,
      calledAt: new Date().toISOString()
    });
  }

  function callSpecific(number, room) {
    const t = DataManager.getTicketByNumber(number);
    if (!t) return null;
    return DataManager.updateTicket(number, {
      status: 'calling',
      room: room || t.room,
      calledAt: new Date().toISOString()
    });
  }

  function recall(number) {
    const t = DataManager.getTicketByNumber(number);
    if (!t) return null;
    return DataManager.updateTicket(number, { calledAt: new Date().toISOString() });
  }

  function skip(number) {
    const t = DataManager.updateTicket(number, { status: 'skipped' });
    if (t) DataManager.addHistoryEntry(t);
    return t;
  }

  function complete(number) {
    const t = DataManager.updateTicket(number, { status: 'completed' });
    if (t) DataManager.addHistoryEntry(t);
    return t;
  }

  function startServing(number) {
    return DataManager.updateTicket(number, { status: 'serving' });
  }

  function cancel(number) {
    const t = DataManager.updateTicket(number, { status: 'cancelled' });
    if (t) DataManager.addHistoryEntry(t);
    return t;
  }

  function currentCallFor(deptCode) {
    return DataManager.getTickets()
      .filter(t => t.deptCode === deptCode && ['calling', 'serving'].includes(t.status))
      .sort((a, b) => new Date(b.calledAt || 0) - new Date(a.calledAt || 0))[0] || null;
  }

  return { waitingQueueFor, callNext, callSpecific, recall, skip, complete, startServing, cancel, currentCallFor, priorityScore };
})();
