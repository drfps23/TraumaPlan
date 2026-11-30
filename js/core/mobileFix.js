/**
 * TraumaPlan — Adaptación Móvil, Scroll Táctil e Ícono de Inicio (mobileFix.js)
 * Módulo autocontenido: reorganiza la barra superior en pantallas chicas, desbloquea
 * el scroll vertical en Cirugía/Medir/Datos y genera el PNG 180x180 para iOS/Android.
 */

const MOBILE_FIX_CSS = `
  /* Evita rebote de página al arrastrar sobre la radiografía */
  #trauma-canvas {
    touch-action: none !important;
    -webkit-touch-callout: none;
    -webkit-user-select: none;
    user-select: none;
  }

  /* Desbloquea scroll vertical suave en Cirugía, Medir y Resultados */
  #surgical-tools-list,
  #module-tools-list,
  #results-list,
  .tp-mob-scroll-pane {
    overflow-y: auto !important;
    overflow-x: hidden !important;
    -webkit-overflow-scrolling: touch !important;
    overscroll-behavior-y: contain !important;
    touch-action: pan-y !important;
  }

  @media (max-width: 820px), (pointer: coarse) {
    /* Encabezado superior: título limpio a la izquierda + íconos compactos desplazables a la derecha */
    .tp-mob-header {
      display: flex !important;
      flex-wrap: nowrap !important;
      align-items: center !important;
      justify-content: space-between !important;
      gap: 6px !important;
      padding: max(6px, env(safe-area-inset-top)) 8px 6px 8px !important;
      height: auto !important;
      min-height: 46px !important;
      max-width: 100vw !important;
      box-sizing: border-box !important;
      overflow: hidden !important;
    }

    .tp-mob-brand {
      display: flex !important;
      align-items: center !important;
      gap: 5px !important;
      flex: 0 0 auto !important;
      min-width: 0 !important;
      max-width: 44vw !important;
      overflow: hidden !important;
    }

    #go-home-btn {
      display: inline-flex !important;
      align-items: center !important;
      gap: 5px !important;
      padding: 3px 5px !important;
      font-size: 13.5px !important;
      font-weight: 800 !important;
      white-space: nowrap !important;
      flex-shrink: 0 !important;
    }

    #go-home-btn svg,
    .brand-logo-slot svg {
      width: 22px !important;
      height: 22px !important;
      flex-shrink: 0 !important;
    }

    #active-module-pill,
    #active-profile-pill {
      font-size: 10px !important;
      padding: 2px 6px !important;
      max-width: 72px !important;
      overflow: hidden !important;
      text-overflow: ellipsis !important;
      white-space: nowrap !important;
      flex-shrink: 1 !important;
    }

    .tp-mob-actions {
      display: flex !important;
      flex-wrap: nowrap !important;
      align-items: center !important;
      justify-content: flex-start !important;
      gap: 4px !important;
      flex: 1 1 auto !important;
      min-width: 0 !important;
      overflow-x: auto !important;
      overflow-y: hidden !important;
      -webkit-overflow-scrolling: touch !important;
      touch-action: pan-x !important;
      scrollbar-width: none !important;
      padding-right: 4px !important;
    }

    .tp-mob-actions::-webkit-scrollbar,
    .tp-mob-subbar::-webkit-scrollbar {
      display: none !important;
    }

    .tp-mob-actions > button,
    .tp-mob-actions .btn {
      flex: 0 0 auto !important;
      white-space: nowrap !important;
      font-size: 11px !important;
      line-height: 1.1 !important;
      padding: 5px 7px !important;
      min-height: 30px !important;
      border-radius: 7px !important;
    }

    /* Sub-barra (Preop/Postop, AP/Lat, Unidad, Pedido, Candado) */
    .tp-mob-subbar {
      display: flex !important;
      flex-wrap: nowrap !important;
      align-items: center !important;
      gap: 4px !important;
      overflow-x: auto !important;
      overflow-y: hidden !important;
      -webkit-overflow-scrolling: touch !important;
      touch-action: pan-x !important;
      scrollbar-width: none !important;
      padding: 4px 8px !important;
      max-width: 100vw !important;
      box-sizing: border-box !important;
    }

    .tp-mob-subbar > * {
      flex: 0 0 auto !important;
      white-space: nowrap !important;
    }

    .tp-mob-subbar button {
      font-size: 11px !important;
      padding: 4px 8px !important;
      min-height: 28px !important;
    }

    /* Paneles del dock lateral izquierdo: altura limitada y scroll libre */
    #surgical-tools-list,
    #module-tools-list,
    #results-list {
      max-height: calc(100dvh - 155px) !important;
      padding-bottom: 56px !important;
    }

    /* Cuadros movibles de Prótesis y Osteosíntesis más compactos en móvil */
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
  }
`;

function injectMobileCss() {
  if (document.getElementById('tp-mobile-fix-css')) return;
  const style = document.createElement('style');
  style.id = 'tp-mobile-fix-css';
  style.textContent = MOBILE_FIX_CSS;
  document.head.appendChild(style);
}

/**
 * Genera un PNG 180x180 nítido en memoria y lo asigna a apple-touch-icon y favicon
 * para que iOS (Safari -> Añadir a pantalla de inicio) muestre siempre el ícono real.
 */
function ensureAppleTouchPngIcon() {
  try {
    const size = 180;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    if (!ctx) return;

    // Fondo azul marino quirúrgico
    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, '#0f172a');
    grad.addColorStop(1, '#070d18');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Aro exterior e interior estilo goniómetro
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

    // Retícula quirúrgica
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(90, 22);
    ctx.lineTo(90, 158);
    ctx.moveTo(22, 90);
    ctx.lineTo(158, 90);
    ctx.stroke();

    // Placa LCP vertical central con 4 orificios dorados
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
      appleLink.sizes = '180x180';
      document.head.appendChild(appleLink);
    }
    appleLink.href = pngUrl;

    let favLink = document.querySelector('link[rel="icon"]');
    if (!favLink) {
      favLink = document.createElement('link');
      favLink.rel = 'icon';
      document.head.appendChild(favLink);
    }
    favLink.type = 'image/png';
    favLink.href = pngUrl;
  } catch (err) {
    console.warn('[TraumaPlan] icon:', err);
  }
}

function tagMobileHeaderAndScrollPanes() {
  try {
    // 1. Identificar barra superior y separar bloque de marca vs botones
    const homeBtn = document.getElementById('go-home-btn');
    const header = homeBtn ? homeBtn.closest('header, nav, .topbar, .app-header') : document.querySelector('header');
    if (header) {
      header.classList.add('tp-mob-header');
      Array.from(header.children).forEach((child) => {
        if (!(child instanceof HTMLElement)) return;
        if (child === homeBtn || child.contains(homeBtn)) {
          child.classList.add('tp-mob-brand');
        } else if (child.querySelector('button')) {
          child.classList.add('tp-mob-actions');
        }
      });
    }

    // 2. Identificar sub-barra de fases/proyecciones si existe fuera del header
    const phaseBtn = document.getElementById('phase-preop-btn') || document.getElementById('open-order-btn');
    if (phaseBtn) {
      const sub = phaseBtn.closest('div, section, nav');
      if (sub && sub !== header && !sub.contains(header)) {
        sub.classList.add('tp-mob-subbar');
      }
    }

    // 3. Desbloquear scroll táctil vertical en los paneles de Cirugía, Medir y Datos
    const listIds = ['surgical-tools-list', 'module-tools-list', 'results-list'];
    listIds.forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;

      const unlockScroll = (node) => {
        if (!node || node.dataset.tpScrollUnlocked === '1') return;
        node.dataset.tpScrollUnlocked = '1';
        node.classList.add('tp-mob-scroll-pane');
        node.dataset.noDrag = '1';
        // Evita que un listener padre de touchmove/pointerdown bloquee el desplazamiento vertical
        node.addEventListener('touchstart', (e) => e.stopPropagation(), { passive: true });
        node.addEventListener('touchmove', (e) => e.stopPropagation(), { passive: true });
      };

      unlockScroll(el);

      // También proteger el contenedor del panel lateral (drawer) para que draggablePanels no lo capture
      let p = el.parentElement;
      for (let i = 0; i < 2 && p; i++) {
        if (p.id === 'workspace-view' || p === document.body) break;
        p.dataset.tpDraggable = '1';
        p.dataset.noDrag = '1';
        unlockScroll(p);
        p = p.parentElement;
      }
    });
  } catch (err) {
    console.warn('[TraumaPlan] mobileFix:', err);
  }
}

function initMobileFix() {
  injectMobileCss();
  ensureAppleTouchPngIcon();
  tagMobileHeaderAndScrollPanes();
  // Re-aplicar después de que app.js inyecte botones dinámicos (Artroplastia y Húmero)
  setTimeout(tagMobileHeaderAndScrollPanes, 400);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initMobileFix);
} else {
  initMobileFix();
}
