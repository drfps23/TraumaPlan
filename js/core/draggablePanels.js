/**
 * TraumaPlan — Motor Universal de Cuadros Flotantes Movibles y UX Táctil (draggablePanels.js)
 * Limita el arrastre táctil al encabezado para no bloquear el scroll en celular,
 * excluye el aviso legal y protege el arranque ante cualquier cambio del DOM.
 */

const INTERACTIVE_SELECTOR =
  'input, select, textarea, button, a, option, label, [contenteditable="true"], [data-no-drag]';

const EXCLUDED_STAGE_IDS = new Set([
  'trauma-canvas',
  'empty-canvas-state',
  'prompt-pill'
]);

const MOBILE_UX_STYLES = `
  #trauma-canvas,
  .tp-art-head,
  .tp-imp-head,
  .tp-frag-bar {
    -webkit-touch-callout: none;
    -webkit-user-select: none;
    user-select: none;
  }

  .tp-art-head,
  .tp-imp-head {
    touch-action: none;
  }

  .tp-art-body,
  .tp-imp-body,
  #surgical-tools-list,
  #module-tools-list {
    -webkit-overflow-scrolling: touch;
    overscroll-behavior: contain;
    touch-action: pan-y;
  }

  @media (max-width: 640px), (pointer: coarse) {
    .tp-art-panel,
    .tp-imp-panel {
      width: min(218px, calc(100vw - 68px)) !important;
      max-height: 52vh !important;
      top: max(8px, env(safe-area-inset-top)) !important;
      right: 8px !important;
    }

    .tp-art-head,
    .tp-imp-head {
      padding: 8px 9px !important;
    }

    .tp-art-btn,
    .tp-imp-btn,
    .tp-frag-btn {
      min-height: 28px;
      padding: 4px 8px !important;
      font-size: 11px !important;
    }

    .tp-art-sel,
    .tp-imp-sel {
      min-height: 28px;
      font-size: 12px !important;
    }

    .tp-art-swatch,
    .tp-imp-swatch {
      width: 20px !important;
      height: 20px !important;
    }

    .tp-art-color-input,
    .tp-imp-color-input {
      width: 24px !important;
      height: 24px !important;
    }

    .tp-art-range,
    .tp-imp-range {
      height: 22px;
    }
  }
`;

let globalObserverInitialized = false;
const trackedDraggables = new Set();

function injectMobileUxStyles() {
  if (document.getElementById('tp-mobile-ux-styles')) return;
  const style = document.createElement('style');
  style.id = 'tp-mobile-ux-styles';
  style.textContent = MOBILE_UX_STYLES;
  document.head.appendChild(style);
}

function clampElementToViewport(el) {
  if (!el || el.dataset.userDragged !== '1') return;
  if (el.classList.contains('hidden')) return;

  const style = window.getComputedStyle(el);
  if (style.display === 'none') return;

  const isFixed = style.position === 'fixed';
  const rect = el.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return;

  const curLeft = parseFloat(el.style.left);
  const curTop = parseFloat(el.style.top);
  if (Number.isNaN(curLeft) || Number.isNaN(curTop)) return;

  let maxLeft = Math.max(6, window.innerWidth - rect.width - 6);
  let maxTop = Math.max(6, window.innerHeight - rect.height - 6);

  if (!isFixed) {
    const parent = el.offsetParent || document.body;
    maxLeft = Math.max(6, parent.clientWidth - rect.width - 6);
    maxTop = Math.max(6, parent.clientHeight - rect.height - 6);
  }

  el.style.left = `${Math.round(Math.max(6, Math.min(maxLeft, curLeft)))}px`;
  el.style.top = `${Math.round(Math.max(6, Math.min(maxTop, curTop)))}px`;
}

export function makeElementDraggable(el, opts = {}) {
  if (!el || el.dataset.tpDraggable === '1') return;
  el.dataset.tpDraggable = '1';
  trackedDraggables.add(el);

  const autoHeader = el.querySelector('.tp-art-head, .tp-imp-head, .modal-header');
  const handle = opts.handle || autoHeader || el;
  const hasDedicatedHandle = handle !== el;

  if (!handle.style.cursor) {
    handle.style.cursor = hasDedicatedHandle ? 'grab' : 'move';
  }
  if (hasDedicatedHandle) {
    handle.style.touchAction = 'none';
  }

  let drag = null;

  const onPointerMove = (e) => {
    if (!drag || e.pointerId !== drag.pointerId) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;

    if (!drag.active) {
      if (Math.hypot(dx, dy) < 4) return;
      drag.active = true;
      el.style.right = 'auto';
      el.style.bottom = 'auto';
      el.style.transform = 'none';
      el.style.margin = '0';
      if (hasDedicatedHandle) handle.style.cursor = 'grabbing';
    }

    if (e.cancelable) e.preventDefault();

    const nextLeft = Math.max(drag.minLeft, Math.min(drag.maxLeft, drag.originLeft + dx));
    const nextTop = Math.max(drag.minTop, Math.min(drag.maxTop, drag.originTop + dy));

    el.style.left = `${Math.round(nextLeft)}px`;
    el.style.top = `${Math.round(nextTop)}px`;
    el.dataset.userDragged = '1';
  };

  const endDrag = (e) => {
    if (!drag || (e && e.pointerId !== drag.pointerId)) return;
    const wasActive = drag.active;
    drag = null;
    if (hasDedicatedHandle) handle.style.cursor = 'grab';
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', endDrag);
    window.removeEventListener('pointercancel', endDrag);
    if (wasActive && typeof opts.onDragEnd === 'function') {
      opts.onDragEnd({ left: el.style.left, top: el.style.top });
    }
  };

  handle.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (e.target.closest(INTERACTIVE_SELECTOR)) return;

    e.stopPropagation();

    const style = window.getComputedStyle(el);
    const isFixed = style.position === 'fixed';
    const rect = el.getBoundingClientRect();

    let originLeft = rect.left;
    let originTop = rect.top;
    let maxLeft = Math.max(6, window.innerWidth - rect.width - 6);
    let maxTop = Math.max(6, window.innerHeight - rect.height - 6);

    if (!isFixed) {
      const parent = el.offsetParent || document.body;
      const pRect = parent.getBoundingClientRect();
      originLeft = rect.left - pRect.left - (parent.clientLeft || 0);
      originTop = rect.top - pRect.top - (parent.clientTop || 0);
      maxLeft = Math.max(6, parent.clientWidth - rect.width - 6);
      maxTop = Math.max(6, parent.clientHeight - rect.height - 6);
    }

    drag = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originLeft,
      originTop,
      minLeft: 6,
      minTop: 6,
      maxLeft,
      maxTop,
      active: false
    };

    window.addEventListener('pointermove', onPointerMove, { passive: false });
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);
  });
}

function isFloatingOverlayBox(el) {
  if (!(el instanceof HTMLElement)) return false;
  if (el.dataset.tpDraggable === '1') return false;
  if (el.id === 'disclaimer-modal') return false;
  if (el.classList.contains('modal-overlay') || el.classList.contains('tp-pro-overlay')) {
    return false;
  }
  const style = window.getComputedStyle(el);
  if (style.position !== 'fixed' && style.position !== 'absolute') return false;
  const rect = el.getBoundingClientRect();
  if (rect.width > window.innerWidth * 0.9 && rect.height > window.innerHeight * 0.9) {
    return false;
  }
  return true;
}

function scanAndBindDraggables() {
  try {
    const guide = document.getElementById('measurement-guide');
    if (guide) makeElementDraggable(guide);

    const stage = document.getElementById('canvas-stage');
    if (stage) {
      Array.from(stage.children).forEach((child) => {
        if (!(child instanceof HTMLElement)) return;
        if (EXCLUDED_STAGE_IDS.has(child.id)) return;
        if (child.tagName === 'CANVAS') return;
        if (child.classList.contains('canvas-bottom-bar') || child.classList.contains('bottom-controls')) {
          return;
        }
        if (isFloatingOverlayBox(child)) {
          makeElementDraggable(child);
        }
      });
    }

    Array.from(document.body.children).forEach((child) => {
      if (!(child instanceof HTMLElement)) return;
      if (child.id === 'app' || child.classList.contains('app-shell')) return;
      if (isFloatingOverlayBox(child)) {
        makeElementDraggable(child);
      }
    });

    document.querySelectorAll('.modal-card').forEach((card) => {
      if (card.closest('#disclaimer-modal')) return;
      const header = card.querySelector('.modal-header');
      if (header && card.dataset.tpDraggable !== '1') {
        card.style.position = 'relative';
        makeElementDraggable(card, { handle: header });
      }
    });
  } catch (err) {
    console.warn('[TraumaPlan] draggablePanels:', err);
  }
}

export function initGlobalFloatingDraggables() {
  injectMobileUxStyles();
  if (globalObserverInitialized) return;
  globalObserverInitialized = true;

  scanAndBindDraggables();

  const observer = new MutationObserver(() => {
    scanAndBindDraggables();
  });

  observer.observe(document.body, { childList: true, subtree: false });
  const stage = document.getElementById('canvas-stage');
  if (stage) {
    observer.observe(stage, { childList: true, subtree: false });
  }

  const reclampAll = () => {
    trackedDraggables.forEach((el) => clampElementToViewport(el));
  };
  window.addEventListener('resize', reclampAll);
  window.addEventListener('orientationchange', () => setTimeout(reclampAll, 150));
}
