/**
 * TraumaPlan — Adaptación Móvil, Barras Deslizables, Scroll Táctil e Ícono de Inicio (mobileFix.js)
 * Ajustado a las clases exactas de index.html (.topbar, #clinical-phase-bar,
 * #dock-drawer, .dock-drawer-body, footer.bottom-bar).
 */

const MOBILE_FIX_CSS = `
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

  @media (max-width: 860px), (pointer: coarse) {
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

    /* 4. Cuadros movibles de Prótesis y Osteosíntesis compactos en celular */
    .tp-art-panel,
    .tp-imp-panel {
      width: min(214px, calc(100vw - 66px)) !important;
      max-height: 50vh !important;
      right: 6px !important;
    }

    .tp-art-head,
    .tp-imp-head {
      touch-action: none !important;
      padding: 7px 8px !important;
    }

    .tp-art-body,
    .tp-imp-body {
      overflow-y: auto !important;
      -webkit-overflow-scrolling: touch !important;
      touch-action: pan-y !important;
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

function initMobileFix() {
  injectMobileCss();
  ensureAppleTouchPngIcon();
  protectTouchContainers();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initMobileFix);
} else {
  initMobileFix();
}
