/**
 * TraumaPlan — Adaptación Móvil, Barras Deslizables, Cajón Compacto,
 * Modo Fantasma e Ícono de Inicio (mobileFix.js)
 * Módulo autocontenido: mantiene intacta la experiencia en PC y optimiza
 * pantallas táctiles (iPhone / Android) sin bloquear el hilo principal.
 */

const MOBILE_FIX_CSS = `
  /* En PC la barra móvil rápida permanece oculta */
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

  @media (max-width: 860px), (hover: none) and (pointer: coarse) {
    /* Recorta cualquier panel flotante dentro del área de la radiografía */
    #canvas-stage {
      overflow: hidden !important;
    }

    /* 1. Barra superior limpia: logo + TraumaPlan a la izquierda, botones deslizables a la derecha */
    .topbar {
      display: flex !important;
      flex-wrap: nowrap !important;
      align-items: center !important;
      justify-content: space-between !important;
      gap: 6px !important;
      padding: max(6px, env(safe-area-inset-top)) 8px 6px 8px !important;
      height: auto !important;
      min-height: 46px !important;
      width: 100% !important;
      max-width: 100vw !important;
      box-sizing: border-box !important;
      overflow: hidden !important;
    }

    .topbar-left {
      display: flex !important;
      align-items: center !important;
      gap: 5px !important;
      flex: 0 0 auto !important;
      max-width: 44vw !important;
      overflow: hidden !important;
    }

    .topbar .brand {
      display: inline-flex !important;
      align-items: center !important;
      gap: 5px !important;
      flex-shrink: 0 !important;
    }

    .topbar .brand-name {
      font-size: 14px !important;
      font-weight: 800 !important;
      white-space: nowrap !important;
    }

    .topbar .logo-topbar svg {
      width: 22px !important;
      height: 22px !important;
      display: block !important;
    }

    #active-module-pill,
    #active-profile-pill {
      font-size: 10px !important;
      padding: 2px 6px !important;
      max-width: 70px !important;
      overflow: hidden !important;
      text-overflow: ellipsis !important;
      white-space: nowrap !important;
    }

    .topbar-actions {
      display: flex !important;
      flex-wrap: nowrap !important;
      align-items: center !important;
      justify-content: flex-start !important;
      gap: 5px !important;
      flex: 1 1 auto !important;
      flex-shrink: 1 !important;
      min-width: 0 !important;
      overflow-x: auto !important;
      overflow-y: hidden !important;
      -webkit-overflow-scrolling: touch !important;
      overscroll-behavior-x: contain !important;
      touch-action: pan-x !important;
      scrollbar-width: none !important;
      padding-right: 10px !important;
    }

    .topbar-actions::-webkit-scrollbar,
    #clinical-phase-bar::-webkit-scrollbar,
    footer.bottom-bar::-webkit-scrollbar {
      display: none !important;
    }

    .topbar-actions .btn {
      flex: 0 0 auto !important;
      white-space: nowrap !important;
      font-size: 11px !important;
      padding: 5px 8px !important;
      min-height: 29px !important;
    }

    .topbar-actions .privacy-pill {
      display: none !important;
    }

    /* 2. Franja clínica en 1 sola fila deslizable horizontalmente */
    #clinical-phase-bar {
      display: flex !important;
      flex-wrap: nowrap !important;
      align-items: center !important;
      justify-content: flex-start !important;
      width: 100% !important;
      max-width: 100vw !important;
      box-sizing: border-box !important;
      overflow-x: auto !important;
      overflow-y: hidden !important;
      -webkit-overflow-scrolling: touch !important;
      overscroll-behavior-x: contain !important;
      touch-action: pan-x !important;
      scrollbar-width: none !important;
      padding: 5px 14px 5px 8px !important;
      gap: 6px !important;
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
      font-size: 11px !important;
      padding: 4px 8px !important;
    }

    /* 3. Drawer lateral adaptado al ancho del teléfono */
    #dock-drawer {
      width: min(295px, calc(100vw - 66px)) !important;
      max-width: calc(100vw - 66px) !important;
    }

    /* 4. Cajón inferior compacto para Prótesis y Osteosíntesis (plegado por defecto en móvil) */
    .tp-art-panel,
    .tp-imp-panel {
      position: absolute !important;
      left: 6px !important;
      right: 6px !important;
      bottom: 6px !important;
      top: auto !important;
      transform: none !important;
      margin: 0 !important;
      width: auto !important;
      max-width: calc(100% - 12px) !important;
      max-height: 46vh !important;
      border-radius: 12px !important;
      z-index: 29 !important;
      transition: opacity 0.16s ease !important;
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
      -webkit-overflow-scrolling: touch !important;
      overscroll-behavior-y: contain !important;
      touch-action: pan-y !important;
      max-height: 36vh !important;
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
      background: rgba(15, 23, 36, 0.96);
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

    /* Efecto fantasma automático al arrastrar sobre la radiografía */
    .tp-mob-ghost {
      opacity: 0.14 !important;
      pointer-events: none !important;
    }

    /* 5. Barra inferior deslizable a los lados sin cortar "Eliminar" */
    footer.bottom-bar {
      display: flex !important;
      flex-wrap: nowrap !important;
      align-items: center !important;
      justify-content: flex-start !important;
      width: 100% !important;
      max-width: 100vw !important;
      box-sizing: border-box !important;
      overflow-x: auto !important;
      overflow-y: hidden !important;
      -webkit-overflow-scrolling: touch !important;
      overscroll-behavior-x: contain !important;
      touch-action: pan-x !important;
      scrollbar-width: none !important;
      gap: 6px !important;
      padding: 6px 16px max(6px, env(safe-area-inset-bottom)) 8px !important;
    }

    footer.bottom-bar .bottom-bar-group {
      display: flex !important;
      flex-wrap: nowrap !important;
      align-items: center !important;
      flex: 0 0 auto !important;
      gap: 5px !important;
    }

    footer.bottom-bar .bottom-bar-group:last-child {
      padding-right: 12px !important;
    }

    footer.bottom-bar button,
    footer.bottom-bar label,
    footer.bottom-bar span {
      flex: 0 0 auto !important;
      white-space: nowrap !important;
    }

    footer.bottom-bar .btn {
      font-size: 11px !important;
      padding: 5px 9px !important;
      min-height: 30px !important;
    }
  }
`;

function injectMobileCss() {
  if (document.getElementById('tp-mobile-fix-css')) return;
  const style = document.createElement('style');
  style.id = 'tp-mobile-fix-css';
  style.textContent = MOBILE_FIX_CSS;
  document.head.appendChild(style);
}

function ensureAppleTouchPngIcon() {
  try {
    const size = 180;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    if (!ctx) return;

    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, '#0f172a');
    grad.addColorStop(1, '#070d18');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(90, 90, 64, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 4;
    ctx.setLineDash([12, 7]);
    ctx.beginPath();
    ctx.arc(90, 90, 52, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(90, 22);
    ctx.lineTo(90, 158);
    ctx.moveTo(22, 90);
    ctx.lineTo(158, 90);
    ctx.stroke();

    const px = 76;
    const py = 36;
    const pw = 28;
    const ph = 108;
    const r = 13;
    ctx.beginPath();
    ctx.moveTo(px + r, py);
    ctx.lineTo(px + pw - r, py);
    ctx.quadraticCurveTo(px + pw, py, px + pw, py + r);
    ctx.lineTo(px + pw, py + ph - r);
    ctx.quadraticCurveTo(px + pw, py + ph, px + pw - r, py + ph);
    ctx.lineTo(px + r, py + ph);
    ctx.quadraticCurveTo(px, py + ph, px, py + ph - r);
    ctx.lineTo(px, py + r);
    ctx.quadraticCurveTo(px, py, px + r, py);
    ctx.closePath();
    ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 5;
    ctx.stroke();

    [56, 78, 102, 124].forEach((hy) => {
      ctx.beginPath();
      ctx.arc(90, hy, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = '#090d14';
      ctx.fill();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 3;
      ctx.stroke();
    });

    const pngUrl = c.toDataURL('image/png');
    let appleLink = document.querySelector('link[rel="apple-touch-icon"]');
    if (!appleLink) {
      appleLink = document.createElement('link');
      appleLink.rel = 'apple-touch-icon';
      document.head.appendChild(appleLink);
    }
    appleLink.setAttribute('sizes', '180x180');
    appleLink.href = pngUrl;
  } catch (err) {
    console.warn('[TraumaPlan] icon:', err);
  }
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
}

/* ============================================================
   CAJÓN INFERIOR COMPACTO PARA PRÓTESIS Y OSTEOSÍNTESIS EN MÓVIL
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
    if (/vista/i.test(b.textContent || '')) return b;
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

  const rawTitle = (panel.querySelector('.tp-imp-title, .tp-art-title')?.textContent || 'Implante')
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
      const shortLbl = (realViewBtn.textContent || 'Vista').replace(/^Vista:\s*/i, '').trim();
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
  bar.innerHTML = `
    <span class="tp-mob-sheet-title">Implante</span>
    <div class="tp-mob-sheet-btns">
      <button type="button" class="tp-mob-qbtn scale-btn" data-mob-act="scale-" aria-label="Reducir tamaño">−</button>
      <span class="tp-mob-scale-tag">100%</span>
      <button type="button" class="tp-mob-qbtn scale-btn" data-mob-act="scale+" aria-label="Aumentar tamaño">+</button>
      <button type="button" class="tp-mob-qbtn view-qbtn" data-mob-act="view">AP</button>
      <button type="button" class="tp-mob-qbtn expand-qbtn" data-mob-act="expand" aria-label="Más opciones">⚙ ▴</button>
      <button type="button" class="tp-mob-qbtn del-qbtn" data-mob-act="del" aria-label="Eliminar">✕</button>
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
      .querySelectorAll('.tp-imp-panel, .tp-art-panel, .tp-frag-bar, #measurement-guide')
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
    ensureAppleTouchPngIcon();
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
