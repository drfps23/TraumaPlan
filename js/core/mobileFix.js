/**
 * TraumaPlan — Adaptación PC, Tablet y Teléfono (mobileFix.js)
 * Módulo autocontenido para ergonomía multidispositivo de nivel clínico:
 *  - PC (> 1180px): mantiene intacta la experiencia completa de escritorio.
 *  - Tablet (768px – 1180px o táctil >= 768px): barras deslizables limpias,
 *    paneles flotantes de osteosíntesis/prótesis anclados a la derecha (sin ocupar
 *    todo el ancho inferior), objetivos táctiles cómodos y Modo Fantasma al arrastrar.
 *  - Teléfono (<= 767px o horizontal bajo táctil): cajón inferior compacto plegable
 *    con botones rápidos bilingües (EN | ES), autocierre inteligente del cajón de
 *    herramientas al insertar un implante y Modo Fantasma automático sobre la Rx.
 */

const MOBILE_FIX_CSS = `
  /* En PC y Tablet la barra rápida de teléfono permanece oculta */
  .tp-mob-sheet-bar {
    display: none;
  }

  /* Evita scroll/rebote de página al arrastrar sobre la radiografía */
  #trauma-canvas {
    touch-action: none !important;
    -webkit-touch-callout: none;
    -webkit-user-select: none;
    user-select: none;
  }

  /* Garantiza scroll vertical fluido dentro de Cirugía, Medir, Imagen y Datos */
  #dock-drawer {
    display: flex;
    flex-direction: column;
    max-height: calc(100% - 16px) !important;
    overflow: hidden !important;
  }
  #dock-drawer.hidden {
    display: none !important;
  }
  #dock-drawer .dock-drawer-header {
    flex: 0 0 auto !important;
  }
  #dock-drawer .dock-drawer-body {
    flex: 1 1 auto !important;
    min-height: 0 !important;
    overflow-y: auto !important;
    overflow-x: hidden !important;
    -webkit-overflow-scrolling: touch !important;
    overscroll-behavior-y: contain !important;
    touch-action: pan-y !important;
    padding-bottom: 56px !important;
  }

  /* Efecto fantasma automático al arrastrar sobre la radiografía (Tablet + Teléfono) */
  .tp-mob-ghost {
    opacity: 0.14 !important;
    pointer-events: none !important;
    transition: opacity 0.14s ease !important;
  }

  /* ============================================================
     NIVEL 1: TABLETS Y DISPOSITIVOS TÁCTILES (<= 1180px o coarse)
     Barras deslizables limpias, safe-area y paneles flotantes a la derecha
     ============================================================ */
  @media (max-width: 1180px), (hover: none) and (pointer: coarse) {
    #canvas-stage {
      overflow: hidden !important;
    }

    .topbar {
      display: flex !important;
      flex-wrap: nowrap !important;
      align-items: center !important;
      justify-content: space-between !important;
      gap: 8px !important;
      padding: max(6px, env(safe-area-inset-top)) max(10px, env(safe-area-inset-right)) 6px max(10px, env(safe-area-inset-left)) !important;
      height: auto !important;
      min-height: 48px !important;
      width: 100% !important;
      max-width: 100vw !important;
      box-sizing: border-box !important;
      overflow: hidden !important;
    }

    .topbar-left {
      display: flex !important;
      align-items: center !important;
      gap: 6px !important;
      flex: 0 0 auto !important;
      min-width: 0 !important;
      overflow: hidden !important;
    }

    .topbar-actions {
      display: flex !important;
      flex-wrap: nowrap !important;
      align-items: center !important;
      justify-content: flex-end !important;
      gap: 6px !important;
      flex: 1 1 auto !important;
      min-width: 0 !important;
      overflow-x: auto !important;
      overflow-y: hidden !important;
      -webkit-overflow-scrolling: touch !important;
      overscroll-behavior-x: contain !important;
      touch-action: pan-x !important;
      scrollbar-width: none !important;
      padding-right: 4px !important;
    }

    .topbar-actions::-webkit-scrollbar,
    #clinical-phase-bar::-webkit-scrollbar,
    footer.bottom-bar::-webkit-scrollbar {
      display: none !important;
    }

    .topbar-actions .btn {
      flex: 0 0 auto !important;
      white-space: nowrap !important;
    }

    /* Franja clínica en 1 sola fila deslizable si la pantalla se estrecha */
    #clinical-phase-bar {
      display: flex !important;
      flex-wrap: nowrap !important;
      align-items: center !important;
      justify-content: space-between !important;
      width: 100% !important;
      max-width: 100vw !important;
      box-sizing: border-box !important;
      overflow-x: auto !important;
      overflow-y: hidden !important;
      -webkit-overflow-scrolling: touch !important;
      overscroll-behavior-x: contain !important;
      touch-action: pan-x !important;
      scrollbar-width: none !important;
      padding: 5px max(12px, env(safe-area-inset-right)) 5px max(10px, env(safe-area-inset-left)) !important;
      gap: 8px !important;
    }

    #clinical-phase-bar > div {
      display: flex !important;
      flex-wrap: nowrap !important;
      align-items: center !important;
      flex: 0 0 auto !important;
      gap: 5px !important;
    }

    #clinical-phase-bar button {
      flex: 0 0 auto !important;
      white-space: nowrap !important;
    }

    /* En tablet los paneles flotantes permanecen cómodos a la derecha sin invadir el centro */
    .tp-imp-panel,
    .tp-art-panel {
      max-height: calc(100% - 24px) !important;
      transition: opacity 0.16s ease !important;
    }

    .tp-imp-panel .tp-imp-body,
    .tp-art-panel .tp-art-body {
      -webkit-overflow-scrolling: touch !important;
      overscroll-behavior-y: contain !important;
      touch-action: pan-y !important;
    }

    /* Barra inferior deslizable sin recortar botones en pantallas medianas */
    footer.bottom-bar {
      display: flex !important;
      flex-wrap: nowrap !important;
      align-items: center !important;
      justify-content: space-between !important;
      width: 100% !important;
      max-width: 100vw !important;
      box-sizing: border-box !important;
      overflow-x: auto !important;
      overflow-y: hidden !important;
      -webkit-overflow-scrolling: touch !important;
      overscroll-behavior-x: contain !important;
      touch-action: pan-x !important;
      scrollbar-width: none !important;
      gap: 8px !important;
      padding: 6px max(12px, env(safe-area-inset-right)) max(6px, env(safe-area-inset-bottom)) max(10px, env(safe-area-inset-left)) !important;
    }

    footer.bottom-bar .bottom-bar-group {
      display: flex !important;
      flex-wrap: nowrap !important;
      align-items: center !important;
      flex: 0 0 auto !important;
      gap: 5px !important;
    }

    footer.bottom-bar button,
    footer.bottom-bar label,
    footer.bottom-bar span {
      flex: 0 0 auto !important;
      white-space: nowrap !important;
    }
  }

  /* ============================================================
     NIVEL 2: TELÉFONOS (<= 767px) Y TELÉFONO HORIZONTAL (<= 500px alto táctil)
     Cajón inferior compacto plegable para maximizar el área radiográfica
     ============================================================ */
  @media (max-width: 767px), ((max-height: 500px) and (hover: none) and (pointer: coarse)) {
    .topbar {
      gap: 6px !important;
      padding: max(6px, env(safe-area-inset-top)) max(8px, env(safe-area-inset-right)) 6px max(8px, env(safe-area-inset-left)) !important;
      min-height: 44px !important;
    }

    .topbar-left {
      gap: 5px !important;
      max-width: 44vw !important;
    }

    .topbar .brand {
      gap: 5px !important;
    }

    .topbar .brand-name {
      font-size: 14px !important;
      font-weight: 800 !important;
      white-space: nowrap !important;
    }

    .topbar .logo-topbar {
      width: 24px !important;
      height: 24px !important;
    }

    .topbar .logo-topbar svg,
    .topbar .logo-topbar img {
      width: 24px !important;
      height: 24px !important;
      display: block !important;
    }

    #active-module-pill,
    #active-profile-pill {
      font-size: 10px !important;
      padding: 2px 6px !important;
      max-width: 72px !important;
      overflow: hidden !important;
      text-overflow: ellipsis !important;
      white-space: nowrap !important;
    }

    .topbar-actions {
      justify-content: flex-start !important;
      gap: 5px !important;
      padding-right: 10px !important;
    }

    .topbar-actions .btn {
      font-size: 11px !important;
      padding: 5px 8px !important;
      min-height: 29px !important;
    }

    .topbar-actions .privacy-pill {
      display: none !important;
    }

    #clinical-phase-bar {
      justify-content: flex-start !important;
      padding: 4px 14px 4px 8px !important;
      gap: 6px !important;
    }

    #clinical-phase-bar button {
      font-size: 11px !important;
      padding: 4px 8px !important;
    }

    #dock-drawer {
      width: min(292px, calc(100vw - 66px)) !important;
      max-width: calc(100vw - 66px) !important;
    }

    /* Cajón inferior compacto para Prótesis y Osteosíntesis (plegado por defecto en teléfono) */
    .tp-art-panel,
    .tp-imp-panel {
      position: absolute !important;
      left: max(6px, env(safe-area-inset-left)) !important;
      right: max(6px, env(safe-area-inset-right)) !important;
      bottom: 6px !important;
      top: auto !important;
      transform: none !important;
      margin: 0 !important;
      width: auto !important;
      max-width: calc(100% - 12px) !important;
      max-height: min(48dvh, calc(100% - 14px)) !important;
      border-radius: 12px !important;
      z-index: 29 !important;
    }

    .tp-art-panel .tp-art-head,
    .tp-imp-panel .tp-imp-head {
      display: none !important;
    }

    .tp-art-panel .tp-art-body,
    .tp-imp-panel .tp-imp-body {
      display: none !important;
      overflow-y: auto !important;
      overflow-x: hidden !important;
      max-height: min(36dvh, calc(100dvh - 220px)) !important;
      border-top: 1px solid #253349;
    }

    .tp-art-panel.tp-mob-expanded .tp-art-body,
    .tp-imp-panel.tp-mob-expanded .tp-imp-body {
      display: flex !important;
    }

    .tp-mob-sheet-bar {
      display: flex !important;
      align-items: center;
      justify-content: space-between;
      gap: 4px;
      padding: 5px 6px;
      background: rgba(15, 23, 36, 0.97);
      border-radius: 11px;
      touch-action: manipulation;
    }

    .tp-mob-sheet-title {
      font-weight: 800;
      font-size: 11.5px;
      color: #fbbf24;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      min-width: 0;
      flex: 1 1 auto;
      padding-left: 3px;
    }

    .tp-mob-sheet-btns {
      display: flex;
      align-items: center;
      gap: 4px;
      flex-shrink: 0;
    }

    .tp-mob-qbtn {
      border: 1px solid #364b6b;
      background: #182233;
      color: #f1f5f9;
      border-radius: 7px;
      min-height: 30px;
      min-width: 30px;
      padding: 0 7px;
      font-size: 11.5px;
      font-weight: 800;
      line-height: 1;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
    }

    .tp-mob-qbtn.scale-btn {
      background: rgba(14, 165, 233, 0.16);
      border-color: rgba(56, 189, 248, 0.5);
      color: #7dd3fc;
      font-size: 14px;
      padding: 0 9px;
    }

    .tp-mob-qbtn.view-qbtn {
      background: rgba(14, 165, 233, 0.22);
      border-color: #38bdf8;
      color: #e0f2fe;
      font-size: 10.5px;
      max-width: 66px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .tp-mob-qbtn.expand-qbtn.active {
      background: rgba(245, 158, 11, 0.24);
      border-color: #f59e0b;
      color: #fde68a;
    }

    .tp-mob-qbtn.del-qbtn {
      background: rgba(239, 68, 68, 0.16);
      border-color: rgba(239, 68, 68, 0.45);
      color: #fca5a5;
    }

    .tp-mob-scale-tag {
      font-size: 10px;
      font-weight: 700;
      color: #94a3b8;
      min-width: 32px;
      text-align: center;
      font-variant-numeric: tabular-nums;
    }

    footer.bottom-bar {
      justify-content: flex-start !important;
      gap: 6px !important;
      padding: 6px 16px max(6px, env(safe-area-inset-bottom)) 8px !important;
    }

    footer.bottom-bar .bottom-bar-group:last-child {
      padding-right: 12px !important;
    }

    footer.bottom-bar .btn {
      font-size: 11px !important;
      padding: 5px 9px !important;
      min-height: 30px !important;
    }
  }
`;

function isCompactPhoneViewport() {
  return window.innerWidth <= 767 || (window.innerHeight <= 500 && window.matchMedia?.('(pointer: coarse)').matches);
}

function injectMobileCss() {
  if (document.getElementById('tp-mobile-fix-css')) return;
  const style = document.createElement('style');
  style.id = 'tp-mobile-fix-css';
  style.textContent = MOBILE_FIX_CSS;
  document.head.appendChild(style);
}

function protectTouchContainers() {
  const drawer = document.getElementById('dock-drawer');
  const rail = document.getElementById('dock-rail');
  if (rail) {
    rail.dataset.tpDraggable = '1';
    rail.dataset.noDrag = '1';
  }
  if (drawer) {
    drawer.dataset.tpDraggable = '1';
    drawer.dataset.noDrag = '1';
  }

  const touchScrollSelectors = [
    '#dock-drawer .dock-drawer-body',
    '.topbar-actions',
    '#clinical-phase-bar',
    'footer.bottom-bar'
  ];

  touchScrollSelectors.forEach((sel) => {
    const el = document.querySelector(sel);
    if (!el || el.dataset.tpTouchReady === '1') return;
    el.dataset.tpTouchReady = '1';
    el.addEventListener('touchstart', (e) => e.stopPropagation(), { passive: true });
    el.addEventListener('touchmove', (e) => e.stopPropagation(), { passive: true });
    if (sel.includes('dock-drawer-body')) {
      el.addEventListener('pointerdown', (e) => e.stopPropagation());
    }
  });

  // En teléfonos pequeños, cerrar automáticamente el drawer al insertar un implante/prótesis
  // para dejar despejada la radiografía y mostrar directo el cajón inferior compacto
  if (drawer && drawer.dataset.tpAutoCloseBound !== '1') {
    drawer.dataset.tpAutoCloseBound = '1';
    drawer.addEventListener('click', (e) => {
      if (!isCompactPhoneViewport()) return;
      const hit = e.target.closest('[data-add-implant], [data-add-adv-implant], [data-add-prosthesis]');
      if (!hit) return;
      setTimeout(() => {
        if (!drawer.classList.contains('hidden')) {
          document.getElementById('dock-drawer-close')?.click();
        }
      }, 60);
    });
  }
}

/* ============================================================
   CAJÓN INFERIOR COMPACTO PARA PRÓTESIS Y OSTEOSÍNTESIS EN TELÉFONO
   ============================================================ */

function findScaleSlider(panel) {
  return (
    panel.querySelector('input[data-range="sizeScale"]') ||
    panel.querySelector('input[data-prop="sizeScale"]') ||
    panel.querySelector('input[data-prop="scale"]') ||
    panel.querySelector('.tp-imp-body input[type="range"], .tp-art-body input[type="range"]')
  );
}

function findViewButton(panel) {
  const direct = panel.querySelector('#tp-imp-view, #tp-adv-view, #tp-art-view, .view-btn');
  if (direct) return direct;
  const btns = panel.querySelectorAll('.tp-imp-body button, .tp-art-body button');
  for (const b of btns) {
    if (/^(vista|view)\s*:/i.test((b.textContent || '').trim())) return b;
  }
  return null;
}

function findDeleteButton(panel) {
  return panel.querySelector(
    '#tp-imp-del-head, #tp-art-del-head, .tp-imp-head .danger, .tp-art-head .danger'
  );
}

function formatScaleLabel(slider) {
  if (!slider) return '';
  const val = parseFloat(slider.value);
  if (!Number.isFinite(val)) return '';
  const max = parseFloat(slider.max) || 3;
  const pct = max <= 10 ? Math.round(val * 100) : Math.round(val);
  return `${pct}%`;
}

function stepScaleSlider(panel, dir) {
  const slider = findScaleSlider(panel);
  if (!slider) return;
  const cur = parseFloat(slider.value);
  const min = parseFloat(slider.min);
  const max = parseFloat(slider.max);
  const baseStep = parseFloat(slider.step) || (max <= 10 ? 0.05 : 5);
  const delta = max <= 10 ? Math.max(baseStep, 0.1) : Math.max(baseStep, 10);
  const next = Math.max(min, Math.min(max, Math.round((cur + dir * delta) * 1000) / 1000));
  slider.value = String(next);
  slider.dispatchEvent(new Event('input', { bubbles: true }));
  slider.dispatchEvent(new Event('change', { bubbles: true }));
}

function formatCompactViewLabel(text) {
  const clean = (text || 'AP').replace(/^(vista|view)\s*:\s*/i, '').trim();
  if (/^lateral$/i.test(clean)) return 'Lat';
  if (/^profile$/i.test(clean)) return 'Prof.';
  if (/^ap\s*\(dorsal\)$/i.test(clean)) return 'AP';
  if (/^ap\s*pelvis$/i.test(clean)) return 'AP';
  return clean || 'AP';
}

function syncMobileSheetBar(panel, bar) {
  if (!panel || !bar) return;

  if (panel.classList.contains('hidden')) {
    if (panel.classList.contains('tp-mob-expanded')) {
      panel.classList.remove('tp-mob-expanded');
    }
    const expBtn = bar.querySelector('[data-mob-act="expand"]');
    if (expBtn) {
      if (expBtn.classList.contains('active')) expBtn.classList.remove('active');
      if (expBtn.textContent !== '⚙ ▴') expBtn.textContent = '⚙ ▴';
    }
    return;
  }

  const rawTitle = (panel.querySelector('.tp-imp-title, .tp-art-title')?.textContent || 'Implant')
    .replace(/^[⠿⋮☰\s]+/, '')
    .trim();
  const titleEl = bar.querySelector('.tp-mob-sheet-title');
  if (titleEl && titleEl.textContent !== rawTitle) {
    titleEl.textContent = rawTitle;
  }

  const slider = findScaleSlider(panel);
  const tagEl = bar.querySelector('.tp-mob-scale-tag');
  const minusBtn = bar.querySelector('[data-mob-act="scale-"]');
  const plusBtn = bar.querySelector('[data-mob-act="scale+"]');
  const hasSlider = Boolean(slider);
  const disp = hasSlider ? '' : 'none';
  if (minusBtn && minusBtn.style.display !== disp) minusBtn.style.display = disp;
  if (plusBtn && plusBtn.style.display !== disp) plusBtn.style.display = disp;
  if (tagEl) {
    if (tagEl.style.display !== disp) tagEl.style.display = disp;
    const nextLbl = formatScaleLabel(slider);
    if (tagEl.textContent !== nextLbl) tagEl.textContent = nextLbl;
  }

  const realViewBtn = findViewButton(panel);
  const qViewBtn = bar.querySelector('[data-mob-act="view"]');
  if (qViewBtn) {
    if (realViewBtn) {
      if (qViewBtn.style.display !== '') qViewBtn.style.display = '';
      const shortLbl = formatCompactViewLabel(realViewBtn.textContent);
      if (qViewBtn.textContent !== shortLbl) qViewBtn.textContent = shortLbl;
    } else if (qViewBtn.style.display !== 'none') {
      qViewBtn.style.display = 'none';
    }
  }
}

function attachMobileSheetBar(panel) {
  if (!panel || panel.dataset.tpMobSheet === '1') return;
  panel.dataset.tpMobSheet = '1';

  const bar = document.createElement('div');
  bar.className = 'tp-mob-sheet-bar';
  bar.dataset.noDrag = '1';
  bar.dataset.noI18n = '1';
  bar.innerHTML = `
    <span class="tp-mob-sheet-title">Implant</span>
    <div class="tp-mob-sheet-btns">
      <button type="button" class="tp-mob-qbtn scale-btn" data-mob-act="scale-" aria-label="Scale down">−</button>
      <span class="tp-mob-scale-tag">100%</span>
      <button type="button" class="tp-mob-qbtn scale-btn" data-mob-act="scale+" aria-label="Scale up">+</button>
      <button type="button" class="tp-mob-qbtn view-qbtn" data-mob-act="view">AP</button>
      <button type="button" class="tp-mob-qbtn expand-qbtn" data-mob-act="expand" aria-label="More options">⚙ ▴</button>
      <button type="button" class="tp-mob-qbtn del-qbtn" data-mob-act="del" aria-label="Delete">✕</button>
    </div>
  `;

  bar.addEventListener('pointerdown', (e) => e.stopPropagation());
  bar.addEventListener('touchstart', (e) => e.stopPropagation(), { passive: true });

  let rafId = 0;
  const scheduleSync = () => {
    if (rafId) return;
    rafId = window.requestAnimationFrame(() => {
      rafId = 0;
      syncMobileSheetBar(panel, bar);
    });
  };

  bar.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-mob-act]');
    if (!btn) return;
    e.stopPropagation();
    const act = btn.dataset.mobAct;
    if (act === 'scale-') {
      stepScaleSlider(panel, -1);
      scheduleSync();
    } else if (act === 'scale+') {
      stepScaleSlider(panel, 1);
      scheduleSync();
    } else if (act === 'view') {
      findViewButton(panel)?.click();
      scheduleSync();
    } else if (act === 'expand') {
      const open = panel.classList.toggle('tp-mob-expanded');
      btn.classList.toggle('active', open);
      btn.textContent = open ? '⚙ ▾' : '⚙ ▴';
    } else if (act === 'del') {
      findDeleteButton(panel)?.click();
    }
  });

  panel.addEventListener('input', scheduleSync);
  window.addEventListener('traumaplan:langchange', scheduleSync);
  panel.insertBefore(bar, panel.firstChild);

  const panelObs = new MutationObserver((mutations) => {
    const hasExternalChange = mutations.some((m) => !bar.contains(m.target));
    if (hasExternalChange) scheduleSync();
  });
  panelObs.observe(panel, {
    attributes: true,
    attributeFilter: ['class'],
    childList: true,
    subtree: true
  });

  scheduleSync();
}

function scanAndEnhancePanels() {
  document.querySelectorAll('.tp-imp-panel, .tp-art-panel').forEach((panel) => {
    attachMobileSheetBar(panel);
  });
}

/* ============================================================
   MODO FANTASMA AUTOMÁTICO AL ARRASTRAR SOBRE LA RADIOGRAFÍA
   ============================================================ */

function initGhostModeOnCanvasDrag() {
  const canvas = document.getElementById('trauma-canvas');
  if (!canvas || canvas.dataset.tpGhostReady === '1') return;
  canvas.dataset.tpGhostReady = '1';

  let dragStart = null;
  let ghostActive = false;

  const setGhost = (on) => {
    if (ghostActive === on) return;
    ghostActive = on;
    document
      .querySelectorAll('.tp-imp-panel, .tp-art-panel, .tp-frag-panel, .tp-frag-bar, #measurement-guide')
      .forEach((el) => el.classList.toggle('tp-mob-ghost', on));
  };

  canvas.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    dragStart = { id: e.pointerId, x: e.clientX, y: e.clientY };
  });

  window.addEventListener(
    'pointermove',
    (e) => {
      if (!dragStart || e.pointerId !== dragStart.id) return;
      if (!ghostActive && Math.hypot(e.clientX - dragStart.x, e.clientY - dragStart.y) > 5) {
        setGhost(true);
      }
    },
    { passive: true }
  );

  const endGhost = () => {
    dragStart = null;
    if (ghostActive) setGhost(false);
  };

  window.addEventListener('pointerup', endGhost);
  window.addEventListener('pointercancel', endGhost);
  window.addEventListener('blur', endGhost);
}

function initMobileFix() {
  try {
    injectMobileCss();
    protectTouchContainers();
    scanAndEnhancePanels();
    initGhostModeOnCanvasDrag();

    const stage = document.getElementById('canvas-stage');
    if (stage) {
      const stageObs = new MutationObserver(() => scanAndEnhancePanels());
      stageObs.observe(stage, { childList: true });
    }
  } catch (err) {
    console.warn('[TraumaPlan] mobileFix:', err);
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initMobileFix);
} else {
  initMobileFix();
}
