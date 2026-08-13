/**
 * notification.js — a shared Toast + Modal notification system.
 * Injects its own container into the page on first use.
 */

const NotifyUI = (() => {

  let toastContainer = null;
  let modalRoot = null;

  function ensureContainers() {
    if (!toastContainer) {
      toastContainer = document.createElement('div');
      toastContainer.className = 'toast-stack';
      toastContainer.setAttribute('aria-live', 'polite');
      document.body.appendChild(toastContainer);
    }
    if (!modalRoot) {
      modalRoot = document.createElement('div');
      modalRoot.className = 'modal-root';
      document.body.appendChild(modalRoot);
    }
  }

  const ICON_MAP = { success: 'check', error: 'x', info: 'bell', warning: 'info' };

  function toast(message, type = 'info', duration = 3800) {
    ensureContainers();
    const el = document.createElement('div');
    el.className = `toast toast--${type}`;
    el.innerHTML = `
      <span class="toast__icon">${Utils.icon(ICON_MAP[type] || 'bell')}</span>
      <span class="toast__msg">${Utils.escapeHtml(message)}</span>
      <button class="toast__close" aria-label="Đóng thông báo">${Utils.icon('x')}</button>
      <div class="toast__bar"></div>
    `;
    toastContainer.appendChild(el);
    requestAnimationFrame(() => el.classList.add('toast--show'));

    const close = () => {
      el.classList.remove('toast--show');
      el.classList.add('toast--hide');
      setTimeout(() => el.remove(), 260);
    };
    el.querySelector('.toast__close').addEventListener('click', close);
    const bar = el.querySelector('.toast__bar');
    bar.style.animationDuration = duration + 'ms';
    const timer = setTimeout(close, duration);
    el.addEventListener('mouseenter', () => clearTimeout(timer));
    return el;
  }

  function confirmModal({ title = 'Xác nhận', message = '', confirmText = 'XÁC NHẬN', cancelText = 'HỦY', danger = false } = {}) {
    ensureContainers();
    return new Promise(resolve => {
      const backdrop = document.createElement('div');
      backdrop.className = 'modal-backdrop';
      backdrop.innerHTML = `
        <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="modalTitle">
          <h3 id="modalTitle" class="modal-card__title">${Utils.escapeHtml(title)}</h3>
          <p class="modal-card__msg">${message}</p>
          <div class="modal-card__actions">
            <button class="btn btn--ghost" data-action="cancel">${Utils.escapeHtml(cancelText)}</button>
            <button class="btn ${danger ? 'btn--danger' : 'btn--primary'}" data-action="confirm">${Utils.escapeHtml(confirmText)}</button>
          </div>
        </div>
      `;
      modalRoot.appendChild(backdrop);
      requestAnimationFrame(() => backdrop.classList.add('modal-backdrop--show'));

      function cleanup(result) {
        backdrop.classList.remove('modal-backdrop--show');
        setTimeout(() => backdrop.remove(), 200);
        resolve(result);
      }
      backdrop.querySelector('[data-action="cancel"]').addEventListener('click', () => cleanup(false));
      backdrop.querySelector('[data-action="confirm"]').addEventListener('click', () => cleanup(true));
      backdrop.addEventListener('click', e => { if (e.target === backdrop) cleanup(false); });
      document.addEventListener('keydown', function esc(e) {
        if (e.key === 'Escape') { cleanup(false); document.removeEventListener('keydown', esc); }
      });
    });
  }

  function alertModal({ title = 'Thông báo', message = '', okText = 'ĐÃ HIỂU', type = 'info' } = {}) {
    ensureContainers();
    return new Promise(resolve => {
      const backdrop = document.createElement('div');
      backdrop.className = 'modal-backdrop';
      backdrop.innerHTML = `
        <div class="modal-card modal-card--${type}" role="dialog" aria-modal="true">
          <div class="modal-card__icon">${Utils.icon(type === 'success' ? 'check' : type === 'error' ? 'x' : 'bell')}</div>
          <h3 class="modal-card__title">${Utils.escapeHtml(title)}</h3>
          <p class="modal-card__msg">${message}</p>
          <div class="modal-card__actions modal-card__actions--center">
            <button class="btn btn--primary" data-action="ok">${Utils.escapeHtml(okText)}</button>
          </div>
        </div>
      `;
      modalRoot.appendChild(backdrop);
      requestAnimationFrame(() => backdrop.classList.add('modal-backdrop--show'));
      function cleanup() {
        backdrop.classList.remove('modal-backdrop--show');
        setTimeout(() => backdrop.remove(), 200);
        resolve(true);
      }
      backdrop.querySelector('[data-action="ok"]').addEventListener('click', cleanup);
    });
  }

  return { toast, confirmModal, alertModal };
})();
