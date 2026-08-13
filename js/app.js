/**
 * app.js — shared bootstrap logic for every page (header, theme, icons)
 * plus the home-page dashboard (stats + department preview).
 */

const App = (() => {

  function renderIcons(root = document) {
    Utils.qsa('[data-icon]', root).forEach(el => {
      el.innerHTML = Utils.icon(el.dataset.icon, el.dataset.iconClass || 'icon');
    });
  }

  function applyTheme(isDark) {
    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
    const btn = document.getElementById('themeToggle');
    if (btn) btn.innerHTML = Utils.icon(isDark ? 'sun' : 'moon');
  }

  function initTheme() {
    const isDark = DataManager.getDarkMode();
    applyTheme(isDark);
    const btn = document.getElementById('themeToggle');
    if (btn) {
      btn.addEventListener('click', () => {
        const next = !DataManager.getDarkMode();
        DataManager.setDarkMode(next);
        applyTheme(next);
      });
    }
  }

  function initMobileNav() {
    const toggle = document.getElementById('navToggle');
    const nav = document.getElementById('mainNav');
    if (!toggle || !nav) return;
    toggle.addEventListener('click', () => nav.classList.toggle('is-mobile-open'));
    Utils.qsa('.nav__link', nav).forEach(link => link.addEventListener('click', () => nav.classList.remove('is-mobile-open')));
  }

  function initSmoothScroll() {
    Utils.qsa('[data-scroll]').forEach(el => {
      el.addEventListener('click', e => {
        const target = document.getElementById(el.dataset.scroll);
        if (target) {
          e.preventDefault();
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    });
  }

  function initClock(elId) {
    const el = document.getElementById(elId);
    if (!el) return;
    const tick = () => { el.textContent = new Date().toLocaleTimeString('vi-VN'); };
    tick();
    setInterval(tick, 1000);
  }

  // ---- Home page: quick stats + hero calling number + department grid ----
  function computeQuickStats() {
    const tickets = DataManager.getTickets();
    const departments = DataManager.getDepartments();
    return {
      waiting: tickets.filter(t => t.status === 'waiting').length,
      serving: tickets.filter(t => ['serving', 'calling'].includes(t.status)).length,
      completed: tickets.filter(t => t.status === 'completed').length,
      activeDepts: departments.filter(d => d.active).length
    };
  }

  function renderQuickStats() {
    const s = computeQuickStats();
    const map = { statWaiting: s.waiting, statServing: s.serving, statCompleted: s.completed, statDepts: s.activeDepts };
    Object.entries(map).forEach(([id, val]) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    });
  }

  function renderHeroCalling() {
    const tickets = DataManager.getTickets();
    const calling = tickets
      .filter(t => ['calling', 'serving'].includes(t.status))
      .sort((a, b) => new Date(b.calledAt || 0) - new Date(a.calledAt || 0))[0];
    const numEl = document.getElementById('heroCallingNumber');
    const roomEl = document.getElementById('heroCallingRoom');
    if (numEl) numEl.textContent = calling ? calling.number : '—';
    if (roomEl) roomEl.textContent = calling ? calling.room : '—';
  }

  function deptWaitingCount(deptCode) {
    return DataManager.getTickets().filter(t => t.deptCode === deptCode && t.status === 'waiting').length;
  }

  function deptCardHTML(dept, clickable) {
    const waiting = deptWaitingCount(dept.code);
    const waitMin = Utils.estimateWaitMinutes(waiting, dept.avgMinutes);
    return `
      <div class="card dept-card ${clickable ? 'card--interactive' : ''}" data-dept-code="${dept.code}" tabindex="${clickable ? '0' : '-1'}" role="${clickable ? 'button' : 'group'}" aria-label="Khoa ${Utils.escapeHtml(dept.name)}">
        <div class="dept-card__icon">${Utils.icon(dept.icon, 'icon icon--lg')}</div>
        <div class="dept-card__name">${Utils.escapeHtml(dept.name)}</div>
        <div class="dept-card__meta">
          <span class="dept-card__meta-row">${Utils.icon('users', 'icon icon--sm')} ${waiting} người đang chờ</span>
          <span class="dept-card__meta-row">${Utils.icon('clock', 'icon icon--sm')} Thời gian chờ: ~${waitMin} phút</span>
        </div>
        <span class="badge ${dept.active ? 'badge--active' : 'badge--paused'}">${dept.active ? 'Đang hoạt động' : 'Tạm dừng'}</span>
      </div>`;
  }

  function renderDeptPreview() {
    const grid = document.getElementById('deptPreviewGrid');
    if (!grid) return;
    const depts = DataManager.getDepartments();
    if (!depts.length) {
      grid.innerHTML = `<div class="empty-state">${Utils.icon('building')}<div class="empty-state__title">Chưa có khoa nào</div></div>`;
      return;
    }
    grid.innerHTML = depts.map(d => deptCardHTML(d, false)).join('');
  }

  function initHomeDashboard() {
    if (!document.getElementById('quickStats')) return;
    renderQuickStats();
    renderHeroCalling();
    renderDeptPreview();
    initClock('heroClock');
    setInterval(() => { renderQuickStats(); renderHeroCalling(); renderDeptPreview(); }, 4000);

    const btnTake = document.getElementById('btnTakeNumber');
    if (btnTake) btnTake.addEventListener('click', () => {
      document.getElementById('wizard').scrollIntoView({ behavior: 'smooth' });
    });
  }

  function markActiveNav() {
    const path = window.location.pathname.split('/').pop() || 'index.html';
    Utils.qsa('.nav__link, .dash-sidebar__link').forEach(link => {
      const href = (link.getAttribute('href') || '').split('#')[0];
      if (href === path) link.classList.add('is-active');
    });
  }

  function init() {
    renderIcons();
    initTheme();
    initMobileNav();
    initSmoothScroll();
    markActiveNav();
    initHomeDashboard();
  }

  document.addEventListener('DOMContentLoaded', init);

  return { renderIcons, applyTheme, initClock, computeQuickStats, deptCardHTML, deptWaitingCount, markActiveNav };
})();
