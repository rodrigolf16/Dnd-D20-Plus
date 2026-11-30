export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

const openNonModalDialogs = new Set();
let globalOverlayListenersBound = false;

function bindGlobalOverlayListeners() {
  if (globalOverlayListenersBound) return;
  globalOverlayListenersBound = true;

  document.addEventListener('pointerdown', e => {
    if (!openNonModalDialogs.size) return;
    openNonModalDialogs.forEach(dlg => {
      if (!dlg.open || !dlg.classList.contains('dm-popover')) return;
      if (dlg.__openedAt && Date.now() - dlg.__openedAt < 120) return;
      if (!dlg.contains(e.target)) closeDialog(dlg);
    });
  });
}

export function closeTopNonModalDialog() {
  if (!openNonModalDialogs.size) return false;
  const last = [...openNonModalDialogs].at(-1);
  if (last && last.open) {
    closeDialog(last);
    return true;
  }
  return false;
}

function wireDialogEnhancements(dialogEl) {
  if (dialogEl.__rondaWired) return;
  dialogEl.__rondaWired = true;

  dialogEl.addEventListener('close', () => {
    openNonModalDialogs.delete(dialogEl);
    const opener = dialogEl.__returnFocusEl;
    dialogEl.__returnFocusEl = null;
    if (opener && opener.isConnected && typeof opener.focus === 'function') {
      requestAnimationFrame(() => opener.focus({ preventScroll: true }));
    }
  });

  dialogEl.addEventListener('click', e => {
    if (e.target === dialogEl && dialogEl.matches(':modal')) {
      closeDialog(dialogEl);
    }
  });

  dialogEl.addEventListener('keydown', e => {
    if (e.key !== 'Enter' || e.shiftKey || e.ctrlKey || e.metaKey) return;
    const tag = e.target?.tagName;
    if (tag !== 'INPUT') return;
    if (e.target.dataset.enterNext !== undefined) return;
    const primary = dialogEl.querySelector('[data-primary-submit]');
    if (primary && !primary.disabled && !primary.hidden) {
      e.preventDefault();
      primary.click();
    }
  });
}

export function openDialog(dialogEl, { mode, focusSelector, selectText = false } = {}) {
  if (!dialogEl) return;
  bindGlobalOverlayListeners();
  wireDialogEnhancements(dialogEl);

  const isNonModal = mode === 'drawer'
    || mode === 'popover'
    || dialogEl.classList.contains('dm-drawer')
    || dialogEl.classList.contains('dm-popover');

  if (isNonModal) {
    openNonModalDialogs.forEach(other => {
      if (other !== dialogEl && other.open) closeDialog(other);
    });
  }

  if (!dialogEl.open) {
    dialogEl.__returnFocusEl = document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;
    dialogEl.__openedAt = Date.now();
    if (isNonModal) {
      dialogEl.show();
      openNonModalDialogs.add(dialogEl);
    } else {
      dialogEl.showModal();
    }
  }

  if (focusSelector) {
    requestAnimationFrame(() => {
      const target = dialogEl.querySelector(focusSelector);
      if (!target || target.hidden || target.disabled) return;
      target.focus({ preventScroll: true });
      if (selectText && typeof target.select === 'function') target.select();
    });
  }
}

export function closeDialog(dialogEl) {
  if (!dialogEl) return;
  openNonModalDialogs.delete(dialogEl);
  if (dialogEl.open) dialogEl.close();
}

export function hasOpenOverlay() {
  return $$('dialog[open]').length > 0 || openNonModalDialogs.size > 0;
}

let toastTimer = null;
export function showToast(msg, selector = '#toast', duration = 3200, action = null) {
  const el = $(selector);
  if (!el) return;
  el.replaceChildren();
  const textSpan = document.createElement('span');
  textSpan.textContent = msg;
  el.append(textSpan);

  if (action && typeof action.onClick === 'function') {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'toast-action-btn';
    btn.textContent = action.label || 'Deshacer';
    btn.addEventListener('click', () => {
      clearTimeout(toastTimer);
      el.classList.remove('show', 'has-action');
      action.onClick();
    });
    el.append(btn);
    el.classList.add('has-action');
  } else {
    el.classList.remove('has-action');
  }

  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show', 'has-action'), duration);
}
