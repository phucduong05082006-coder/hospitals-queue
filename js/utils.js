/**
 * utils.js — shared helpers used across every page.
 */

const Utils = (() => {

  // ---- Validation ----
  function isValidPhone(phone) {
    return /^0\d{9,10}$/.test((phone || '').trim());
  }

  function isValidCCCD(cccd) {
    return /^\d{9}(\d{3})?$/.test((cccd || '').trim());
  }

  function isValidDOB(dob) {
    if (!dob) return false;
    const d = new Date(dob);
    if (isNaN(d.getTime())) return false;
    const now = new Date();
    return d < now && d.getFullYear() > 1900;
  }

  function isNonEmpty(val) {
    return typeof val === 'string' ? val.trim().length > 0 : val !== null && val !== undefined;
  }

  // ---- Formatting ----
  function formatDate(dateLike) {
    const d = new Date(dateLike);
    if (isNaN(d.getTime())) return '—';
    return d.toLocaleDateString('vi-VN');
  }

  function formatTime(dateLike) {
    const d = new Date(dateLike);
    if (isNaN(d.getTime())) return '—';
    return d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  }

  function formatDateTime(dateLike) {
    return `${formatDate(dateLike)} ${formatTime(dateLike)}`;
  }

  function formatCurrency(amount) {
    if (!amount) return 'Miễn phí';
    return amount.toLocaleString('vi-VN') + ' đ';
  }

  function pad(n, len = 2) { return String(n).padStart(len, '0'); }

  function calcAge(dob) {
    const d = new Date(dob);
    if (isNaN(d.getTime())) return '—';
    const diff = Date.now() - d.getTime();
    return Math.floor(diff / (365.25 * 24 * 3600 * 1000));
  }

  // ---- Debounce ----
  function debounce(fn, delay = 250) {
    let timer = null;
    return (...args) => {
      clearTimeout(timer);
      timer = setTimeout(() => fn(...args), delay);
    };
  }

  // ---- Waiting time estimation ----
  // Số người phía trước × thời gian khám trung bình của khoa
  function estimateWaitMinutes(peopleAhead, avgMinutes) {
    return Math.max(0, peopleAhead) * (avgMinutes || 5);
  }

  function peopleAheadInDept(deptCode, ticketNumber) {
    const tickets = DataManager.getTickets();
    const queue = tickets
      .filter(t => t.deptCode === deptCode && ['waiting', 'calling'].includes(t.status))
      .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    const idx = queue.findIndex(t => t.number === ticketNumber);
    return idx === -1 ? queue.length : idx;
  }

  // ---- Icons (inline SVG, no external icon font dependency for core ones) ----
  const ICONS = {
    stethoscope: '<path d="M4.8 2v6a4 4 0 0 0 8 0V2"/><path d="M8.8 14v3a5 5 0 0 0 10 0v-2"/><circle cx="18.8" cy="15" r="2"/><path d="M4.8 8H3M12.8 8h1.8"/>',
    scissors: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4 8.12 15.88M14.47 14.48 20 20M8.12 8.12 12 12"/>',
    baby: '<path d="M9 12h.01M15 12h.01M10 16c.5.5 1.5 1 2 1s1.5-.5 2-1"/><path d="M12 2a8 8 0 0 1 8 8v1a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V10a8 8 0 0 1 8-8Z"/>',
    'heart-pulse': '<path d="M19 14c1.5-2 3-4 3-6.5A4.5 4.5 0 0 0 17.5 3 4.5 4.5 0 0 0 13 7.5c0 .3 0 .5.05.75M13 7.5A4.5 4.5 0 0 0 8.5 3 4.5 4.5 0 0 0 4 7.5C4 12 8 15 12 19"/><path d="M3.5 12h4l1.5-3 2 6 1.5-3H21"/>',
    ear: '<path d="M6 12c0-4 3-8 7-8a5 5 0 0 1 5 5c0 2-1 3-1 5a3 3 0 0 1-6 0v-1"/><path d="M6 12c0 3 1 6 4 8"/>',
    tooth: '<path d="M8 3c-2.5 0-4 2-4 4.5C4 12 5 14 5.5 18c.2 1.5.9 2 1.5 2s1-.7 1.3-2.3c.3-1.7.7-3.2 1.7-3.2s1.4 1.5 1.7 3.2c.3 1.6.7 2.3 1.3 2.3s1.3-.5 1.5-2c.5-4 1.5-6 1.5-10.5C16 5 14.5 3 12 3c-1 0-1.5.5-2 .5S9 3 8 3Z"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
    sparkles: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8"/>',
    flower: '<circle cx="12" cy="12" r="2.5"/><path d="M12 2a3 3 0 0 1 0 6 3 3 0 0 1 0-6ZM12 16a3 3 0 0 1 0 6 3 3 0 0 1 0-6ZM2 12a3 3 0 0 1 6 0 3 3 0 0 1-6 0ZM16 12a3 3 0 0 1 6 0 3 3 0 0 1-6 0Z"/>',
    siren: '<path d="M12 2a6 6 0 0 1 6 6v6H6V8a6 6 0 0 1 6-6Z"/><path d="M4 21v-2a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2M12 2V1M4 8H2M22 8h-2"/>',
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 5 2 6 2 6H4s2-1 2-6"/><path d="M9.5 20a2.5 2.5 0 0 0 5 0"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/>',
    users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
    ticket: '<path d="M3 9a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v1.5a1.5 1.5 0 0 0 0 3V15a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-1.5a1.5 1.5 0 0 0 0-3V9Z"/><path d="M13 5v2M13 17v2M13 9.5v1M13 13.5v1"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/>',
    print: '<path d="M6 9V3h12v6M6 18H4a1 1 0 0 1-1-1v-5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v5a1 1 0 0 1-1 1h-2"/><rect x="6" y="14" width="12" height="7"/>',
    download: '<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>',
    'arrow-left': '<path d="M19 12H5M12 19l-7-7 7-7"/>',
    'arrow-right': '<path d="M5 12h14M12 5l7 7-7 7"/>',
    trash: '<path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0-1 14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2L4 6h16Z"/>',
    edit: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
    volume: '<path d="M11 5 6 9H2v6h4l5 4V5Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>',
    'volume-off': '<path d="M11 5 6 9H2v6h4l5 4V5Z"/><path d="m17 9 5 6M22 9l-5 6"/>',
    building: '<rect x="4" y="2" width="16" height="20" rx="1"/><path d="M9 22v-4h6v4M9 6h1M14 6h1M9 10h1M14 10h1M9 14h1M14 14h1"/>',
    'door-open': '<path d="M13 4v16M3 20h18M13 4 5 6v14M13 4l6 1v15M17 12h.01"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    'bar-chart': '<path d="M3 3v18h18M8 17V10M13 17V6M18 17v-4"/>',
    home: '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9Z"/><path d="M9 22V12h6v10"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.6 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.6a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/>',
    phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3.1-8.7A2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .3 2 .7 2.9a2 2 0 0 1-.4 2.1L8 10a16 16 0 0 0 6 6l1.3-1.4a2 2 0 0 1 2.1-.4c.9.4 1.9.6 2.9.7a2 2 0 0 1 1.7 2Z"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 16v-4M12 8h.01"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    filter: '<path d="M22 3H2l8 9.46V19l4 2v-8.54L22 3Z"/>',
    'log-in': '<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3"/>',
    upload: '<path d="M12 21V9M7 14l5-5 5 5M5 3h14"/>',
    'refresh-ccw': '<path d="M3 12a9 9 0 0 1 15-6.7L21 8M21 3v5h-5M21 12a9 9 0 0 1-15 6.7L3 16M3 21v-5h5"/>',
    'skip-forward': '<path d="M5 4l10 8-10 8V4Z"/><path d="M19 5v14"/>',
    'phone-call': '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3.1-8.7A2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .3 2 .7 2.9a2 2 0 0 1-.4 2.1L8 10a16 16 0 0 0 6 6l1.3-1.4a2 2 0 0 1 2.1-.4c.9.4 1.9.6 2.9.7a2 2 0 0 1 1.7 2Z"/>'
  };

  function icon(name, cls = 'icon') {
    const path = ICONS[name] || ICONS.info;
    return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${path}</svg>`;
  }

  // ---- misc ----
  function uid(prefix = 'id') {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str ?? '';
    return div.innerHTML;
  }

  function qs(sel, root = document) { return root.querySelector(sel); }
  function qsa(sel, root = document) { return Array.from(root.querySelectorAll(sel)); }

  return {
    isValidPhone, isValidCCCD, isValidDOB, isNonEmpty,
    formatDate, formatTime, formatDateTime, formatCurrency, pad, calcAge,
    debounce, estimateWaitMinutes, peopleAheadInDept,
    icon, uid, escapeHtml, qs, qsa
  };
})();
