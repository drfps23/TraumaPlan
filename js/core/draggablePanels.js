/**
 * TraumaPlan — Motor Universal de Cuadros Flotantes Movibles (draggablePanels.js)
 * Permite mover con clic izquierdo (o dedo en móvil) cualquier cuadro flotante,
 * barra contextual de prótesis/implantes/fragmentos, guía clínica, menú de estilo
 * de mediciones y ventanas modales sin bloquear controles internos.
 */

const INTERACTIVE_SELECTOR =
  'input, select, textarea, button, a, option, label, [contenteditable="true"], [data-no-drag]';

const EXCLUDED_STAGE_IDS = new Set([
  'trauma-canvas',
  'empty-canvas-state',
  'prompt-pill'
]);

let globalObserverInitialized = false;

/**
 * Convierte un elemento flotante en arrastrable con clic izquierdo.
 * @param {HTMLElement} el Elemento que se desplazará.
 * @param {object} opts { handle?: HTMLElement, onDragEnd?: Function }
 */
export function makeElementDraggable(el, opts = {}) {
  if (!el || el.dataset.tpDraggable === '1') return;
  el.dataset.tpDraggable = '1';

  const handle = opts.handle || el;
  if (!handle.style.cursor) {
    handle.style.cursor = opts.handle ? 'grab' : 'move';
  }

  let drag = null;

  const onPointerMove = (e) => {
    if (!drag || e.pointerId !== drag.pointerId) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;

    if (!drag.active) {
      if (Math.hypot(dx, dy) < 3) return;
      drag.active = true;
      // Fijar coordenadas explícitas left/top para evitar saltos al soltar right/bottom/transform
      el.style.right = 'auto';
      el.style.bottom = 'auto';
      el.style.transform = 'none';
      el.style.margin = '0';
      if (opts.handle) handle.style.cursor = 'grabbing';
    }

    const nextLeft = Math.max(
      drag.minLeft,
      Math.min(drag.maxLeft, drag.originLeft + dx)
    );
    const nextTop = Math.max(
      drag.minTop,
      Math.min(drag.maxTop, drag.originTop + dy)
    );

    el.style.left = `${Math.round(nextLeft)}px`;
    el.style.top = `${Math.round(nextTop)}px`;
    el.dataset.userDragged = '1';
  };

  const endDrag = (e) => {
    if (!drag || (e && e.pointerId !== drag.pointerId)) return;
    const wasActive = drag.active;
    drag = null;
    if (opts.handle) handle.style.cursor = 'grab';
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', endDrag);
    window.removeEventListener('pointercancel', endDrag);
    if (wasActive && typeof opts.onDragEnd === 'function') {
      opts.onDragEnd({ left: el.style.left, top: el.style.top });
    }
  };

  handle.addEventListener('pointerdown', (e) => {
    // Solo botón izquierdo en ratón (0) o toque primario
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    // No interferir con botones, sliders, selects, inputs ni textos editables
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

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);
  });
}

function isFloatingOverlayBox(el) {
  if (!(el instanceof HTMLElement)) return false;
  if (el.dataset.tpDraggable === '1') return false;
  if (el.classList.contains('modal-overlay') || el.classList.contains('tp-pro-overlay')) {
    return false;
  }
  const style = window.getComputedStyle(el);
  if (style.position !== 'fixed' && style.position !== 'absolute') return false;
  // Descartar capas de pantalla completa
  const rect = el.getBoundingClientRect();
  if (rect.width > window.innerWidth * 0.9 && rect.height > window.innerHeight * 0.9) {
    return false;
  }
  return true;
}

function scanAndBindDraggables() {
  // 1. Guía clínica flotante sobre el lienzo
  const guide = document.getElementById('measurement-guide');
  if (guide) makeElementDraggable(guide);

  // 2. Cualquier barra o cuadro flotante dentro de #canvas-stage (implantes, fragmentos, prótesis)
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

  // 3. Menús contextuales flotantes en document.body (ej. menú de color/texto de mediciones)
  Array.from(document.body.children).forEach((child) => {
    if (!(child instanceof HTMLElement)) return;
    if (child.id === 'app' || child.classList.contains('app-shell')) return;
    if (isFloatingOverlayBox(child)) {
      makeElementDraggable(child);
    }
  });

  // 4. Tarjetas modales movibles desde su encabezado (.modal-header)
  document.querySelectorAll('.modal-card').forEach((card) => {
    const header = card.querySelector('.modal-header');
    if (header && card.dataset.tpDraggable !== '1') {
      card.style.position = 'relative';
      makeElementDraggable(card, { handle: header });
    }
  });
}

/**
 * Activa el arrastre universal en toda la aplicación y observa paneles nuevos
 * creados dinámicamente (menú de clic derecho, barras de implantes, etc.).
 */
export function initGlobalFloatingDraggables() {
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
}
