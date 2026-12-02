/**
 * TraumaPlan — Motor Quirúrgico 3: Gestor Interactivo de Osteosíntesis (implantEngine.js)
 * Unifica implantes clásicos (LCP, PHILOS, LISS, DHS, DVR, clavos, fijador) e implantes
 * avanzados (Obenque refinado, Clavo Húmero, Helicoidal, Húmero Distal, Recon Maleable)
 * con paleta viva de alto contraste, mapa individual de orificios/tornillos,
 * Bloqueado vs. Cortical, color propio por tornillo, perfil bajo LCP y tirador directo (⤢).
 */

import { DEG, RAD, distance } from '../core/geometry.js';
import {
  makeElementDraggable,
  initGlobalFloatingDraggables
} from '../core/draggablePanels.js';
import {
  SURGICAL_HIGH_CONTRAST_COLORS,
  buildImplantScrews,
  getScrewEndpointsLocal,
  updateScrewFromTipLocal,
  isScrewVisibleInView,
  getScrewMaxAngleDeg,
  applyScrewPreset
} from './screwConfig.js';
import {
  PLATE_SYSTEMS,
  SCREW_DIAMETERS,
  NAIL_DIAMETERS,
  FIXATOR_PIN_DIAMETERS,
  createImplantDefaults,
  getImplantDimensionsMm,
  shouldRenderScrew,
  drawImplantScrews,
  drawImplantGeometry
} from './implantCatalog.js';
import {
  ADVANCED_TRAUMA_CATALOG,
  ADVANCED_TRAUMA_LIST,
  isAdvancedTraumaType,
  getAdvancedViewLabel,
  getAdvancedTraumaHandlesLocalMm,
  getAdvancedTraumaBoundsMm,
  describeAdvancedTraumaImplant,
  drawAdvancedTraumaImplant
} from './advancedTraumaImplants.js';

const IMPLANT_STYLES = `
  .tp-imp-panel {
    position: absolute; right: 12px; top: 12px; z-index: 27;
    width: 262px; max-height: calc(100% - 76px);
    background: rgba(15, 23, 36, 0.96); border: 1px solid #f59e0b;
    border-radius: 11px; box-shadow: 0 14px 32px rgba(0, 0, 0, 0.72);
    backdrop-filter: blur(8px); display: flex; flex-direction: column;
    color: #f1f5f9; font-size: 11px; user-select: none;
  }
  .tp-imp-panel.hidden { display: none; }
  .tp-imp-head {
    display: flex; align-items: center; justify-content: space-between; gap: 6px;
    padding: 6px 8px; background: rgba(19, 28, 43, 0.94);
    border-bottom: 1px solid #253349; border-radius: 10px 10px 0 0; cursor: grab;
  }
  .tp-imp-head:active { cursor: grabbing; }
  .tp-imp-title {
    font-weight: 800; color: #fbbf24; font-size: 11.5px;
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .tp-imp-head-btns { display: flex; align-items: center; gap: 4px; flex-shrink: 0; }
  .tp-imp-body {
    padding: 7px 8px; overflow-y: auto; display: flex; flex-direction: column; gap: 6px;
  }
  .tp-imp-panel.collapsed .tp-imp-body { display: none; }
  .tp-imp-panel.collapsed .tp-imp-head { border-bottom: none; border-radius: 10px; }
  .tp-imp-stat {
    font-size: 11px; font-weight: 700; color: #e2e8f0; padding: 4px 6px;
    border-radius: 6px; background: #090d14; border: 1px solid #253349;
    font-variant-numeric: tabular-nums; line-height: 1.35;
  }
  .tp-imp-stat strong { color: #fbbf24; }
  .tp-imp-stat.screw-stat { border-color: rgba(0, 229, 255, 0.5); }
  .tp-imp-stat.screw-stat strong { color: #00e5ff; }
  .tp-imp-stat .uncalib { color: #f87171; font-weight: 600; margin-left: 4px; }
  .tp-imp-row { display: flex; align-items: center; flex-wrap: wrap; gap: 4px; }
  .tp-imp-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 5px; }
  .tp-imp-field { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
  .tp-imp-field span { color: #94a3b8; font-weight: 700; font-size: 10px; }
  .tp-imp-sel {
    width: 100%; background: #131c2b; border: 1px solid #2c3e58; border-radius: 6px;
    color: #f8fafc; padding: 3px 5px; font-size: 11px; font-weight: 700;
  }
  .tp-imp-slider-row { display: flex; align-items: center; gap: 5px; }
  .tp-imp-slider-row .lbl { color: #94a3b8; font-weight: 700; font-size: 10px; width: 42px; flex-shrink: 0; }
  .tp-imp-range { flex: 1; min-width: 0; accent-color: #38bdf8; cursor: pointer; margin: 0; }
  .tp-imp-val { color: #7dd3fc; font-weight: 700; font-size: 10px; width: 34px; text-align: right; flex-shrink: 0; }
  .tp-imp-sep { height: 1px; background: #1e293b; margin: 1px 0; }
  .tp-imp-colors { display: flex; align-items: center; gap: 4px; flex-wrap: wrap; }
  .tp-imp-swatch {
    width: 17px; height: 17px; border-radius: 50%; border: 2px solid rgba(2, 6, 14, 0.7);
    cursor: pointer; padding: 0; box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.2);
  }
  .tp-imp-swatch.active { border-color: #ffffff; transform: scale(1.16); box-shadow: 0 0 0 1.5px #00e5ff; }
  .tp-imp-color-input {
    width: 21px; height: 21px; border: 1px solid #475569; border-radius: 5px;
    background: transparent; padding: 0; cursor: pointer;
  }
  .tp-imp-btn {
    border: 1px solid #364b6b; background: #182233; color: #f1f5f9;
    border-radius: 6px; padding: 3px 7px; font-size: 10.5px; font-weight: 700;
    cursor: pointer; white-space: nowrap;
  }
  .tp-imp-btn:hover { background: #24344d; border-color: #fbbf24; }
  .tp-imp-btn.active { background: rgba(245, 158, 11, 0.22); border-color: #f59e0b; color: #fde68a; }
  .tp-imp-btn.view-btn { background: rgba(14, 165, 233, 0.2); border-color: #38bdf8; color: #bae6fd; }
  .tp-imp-btn.reduce-btn { background: rgba(16, 185, 129, 0.2); border-color: #10b981; color: #6ee7b7; }
  .tp-imp-btn.lock-btn { background: rgba(34, 255, 102, 0.14); border-color: rgba(34, 255, 102, 0.6); color: #86efac; }
  .tp-imp-btn.cort-btn { background: rgba(255, 106, 0, 0.18); border-color: rgba(255, 106, 0, 0.65); color: #fdba74; }
  .tp-imp-btn.danger { background: rgba(239, 68, 68, 0.14); border-color: rgba(239, 68, 68, 0.45); color: #fca5a5; }
  .tp-imp-btn.danger:hover { background: rgba(239, 68, 68, 0.28); color: #fff; }
  .tp-imp-mini-btn {
    border: 1px solid #334155; background: #111a29; color: #cbd5e1;
    border-radius: 5px; padding: 2px 5px; font-size: 9.5px; font-weight: 700; cursor: pointer;
  }
  .tp-imp-mini-btn:hover { border-color: #38bdf8; color: #ffffff; }
  .tp-imp-holes-box {
    background: #0a101a; border: 1px solid #223047; border-radius: 7px;
    padding: 6px; display: flex; flex-direction: column; gap: 5px;
  }
  .tp-imp-holes-head {
    display: flex; align-items: center; justify-content: space-between; gap: 4px; flex-wrap: wrap;
  }
  .tp-imp-holes-lbl { font-size: 10px; font-weight: 800; color: #7dd3fc; }
  .tp-imp-holes-grid { display: flex; flex-wrap: wrap; gap: 4px; }
  .tp-imp-hole-pill {
    min-width: 26px; height: 22px; padding: 0 5px; border-radius: 5px;
    font-size: 10px; font-weight: 800; cursor: pointer;
    display: inline-flex; align-items: center; justify-content: center; gap: 3px;
    transition: transform 0.1s ease;
  }
  .tp-imp-hole-pill.on {
    background: rgba(15, 23, 42, 0.95); color: #f8fafc; border: 1.5px solid #ffee00;
  }
  .tp-imp-hole-pill.off {
    background: rgba(9, 13, 20, 0.7); color: #64748b; border: 1px dashed #334155;
  }
  .tp-imp-hole-pill.sel {
    box-shadow: 0 0 0 1.5px #ffffff, 0 0 8px rgba(0, 229, 255, 0.65);
    transform: translateY(-1px);
  }
  .tp-imp-hole-dot {
    width: 6px; height: 6px; border-radius: 50%; flex-shrink: 0;
  }
  .tp-imp-screw-box {
    background: #0c1422; border: 1px solid rgba(0, 229, 255, 0.42);
    border-radius: 7px; padding: 6px; display: flex; flex-direction: column; gap: 5px;
  }
  .tp-imp-sub-lbl {
    font-size: 9.5px; color: #94a3b8; font-weight: 700; display: flex;
    align-items: center; justify-content: space-between; gap: 4px;
  }
`;

const PLATE_TYPES = new Set([
  'lcp_straight', 'lcp_t', 'lcp_l', 'plate_dvr',
  'plate_philos', 'plate_liss', 'plate_clavicle', 'plate_hook', 'plate_dhs'
]);
const NAIL_TYPES = new Set(['nail_tibia', 'nail_femur_std', 'nail_cephalomedullary']);

const MIN_SIZE_SCALE = 0.25;
const MAX_SIZE_SCALE = 3.0;
const FALLBACK_ADV_PX_PER_MM = 4.0;

const clamp = (val, min, max) => Math.max(min, Math.min(max, val));

function normalizeLegacyType(type) {
  if (type === 'screw') return 'screw_cortical';
  if (type === 'im_nail') return 'nail_tibia';
  return type;
}

function normalizeDeg180(deg) {
  let d = ((deg + 180) % 360 + 360) % 360 - 180;
  return Math.abs(d) < 0.05 ? 0 : d;
}

function drawPillRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function buildOptions(arr, selectedVal, fmt = (v) => String(v)) {
  return arr
    .map((v) => `<option value="${v}" ${String(v) === String(selectedVal) ? 'selected' : ''}>${fmt(v)}</option>`)
    .join('');
}

function makeStraightReconPts(holes = 8) {
  const half = (holes * 14) / 2;
  return [{ x: 0, y: -half }, { x: 0, y: 0 }, { x: 0, y: half }];
}

function buildColorSwatchesHtml(currentColor, attrName) {
  const cur = (currentColor || '#00e5ff').toLowerCase();
  return SURGICAL_HIGH_CONTRAST_COLORS.map(
    (c) => `<button type="button" class="tp-imp-swatch ${cur === c ? 'active' : ''}" ${attrName}="${c}" style="background:${c};" title="Color ${c}"></button>`
  ).join('');
}

/**
 * Inyecta los botones de implantes avanzados nuevos dentro del panel Cirugía
 * (sin tocar index.html). Obenque ya existe en el HTML y usa automáticamente el motor refinado.
 */
export function mountAdvancedTraumaButtons(containerEl, onAddImplant) {
  if (!containerEl || containerEl.querySelector('#tp-adv-trauma-section')) return;
  const newItems = ADVANCED_TRAUMA_LIST.filter((s) => s.id !== 'tension_band');
  if (!newItems.length) return;

  const box = document.createElement('div');
  box.id = 'tp-adv-trauma-section';
  box.style.cssText = 'display:flex;flex-direction:column;gap:5px;margin-top:8px;';
  box.innerHTML = `
    <div style="font-size:10.5px;color:#38bdf8;text-transform:uppercase;letter-spacing:0.6px;font-weight:800;">
      Húmero y Reconstrucción
    </div>
  `;

  newItems.forEach((spec) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tool-btn';
    btn.dataset.addAdvImplant = spec.id;
    btn.innerHTML = `
      <span class="tool-icon">🔩</span>
      <span class="tool-label" style="display:flex;flex-direction:column;min-width:0;line-height:1.25;">
        <span style="font-weight:700;font-size:12.5px;color:#f1f5f9;">${spec.name}</span>
        <span style="font-size:10.5px;color:#94a3b8;font-weight:400;">${spec.category}</span>
      </span>
      <span class="soon-tag">mm</span>
    `;
    btn.addEventListener('click', () => onAddImplant(spec.id));
    box.appendChild(btn);
  });

  const anchor =
    containerEl.querySelector('#arthroplasty-pro-section') ||
    containerEl.querySelector('#btn-surgery-order-list');
  if (anchor) containerEl.insertBefore(box, anchor);
  else containerEl.appendChild(box);
}

export class ImplantManager {
  constructor(stageEl, callbacks = {}) {
    this.stageEl = stageEl || document.getElementById('canvas-stage') || document.body;
    this.onChange = callbacks.onChange || (() => {});
    this.onStatus = callbacks.onStatus || (() => {});
    this.onReduceToImplant = callbacks.onReduceToImplant || null;

    this.implants = [];
    this.nextId = 1;
    this.selectedId = null;
    this.selectedScrewId = null;
    this.isCollapsed = false;

    this.options = { defaultOpacity: 0.84, showScrewLabels: true };
    this.dragState = null;
    this.hoverZone = null;
    this.hoveredScrewId = null;
    this.lastEngine = null;
    this.lastCalibration = null;

    this._injectStyles();
    this._buildToolbar();
    initGlobalFloatingDraggables();
  }

  setOptions(opts = {}) {
    if (typeof opts.defaultOpacity === 'number') {
      this.options.defaultOpacity = clamp(opts.defaultOpacity, 0.35, 1.0);
    }
    if (typeof opts.showScrewLabels === 'boolean') {
      this.options.showScrewLabels = opts.showScrewLabels;
    }
  }

  _injectStyles() {
    if (document.getElementById('tp-imp-styles')) return;
    const style = document.createElement('style');
    style.id = 'tp-imp-styles';
    style.textContent = IMPLANT_STYLES;
    document.head.appendChild(style);
  }

  _buildToolbar() {
    this.toolbarEl = document.createElement('div');
    this.toolbarEl.className = 'tp-imp-panel hidden';
    this.toolbarEl.innerHTML = `
      <div class="tp-imp-head" title="Arrastre con clic izquierdo para mover">
        <span class="tp-imp-title" id="tp-imp-title">⠿ Osteosíntesis</span>
        <div class="tp-imp-head-btns">
          <button type="button" class="tp-imp-btn" id="tp-imp-collapse" title="Plegar / desplegar">−</button>
          <button type="button" class="tp-imp-btn danger" id="tp-imp-del-head" title="Eliminar implante">✕</button>
        </div>
      </div>
      <div class="tp-imp-body" id="tp-imp-body"></div>
    `;
    this.toolbarEl.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.stageEl.appendChild(this.toolbarEl);

    this.titleEl = this.toolbarEl.querySelector('#tp-imp-title');
    this.bodyEl = this.toolbarEl.querySelector('#tp-imp-body');
    this.collapseBtn = this.toolbarEl.querySelector('#tp-imp-collapse');

    this.collapseBtn.addEventListener('click', () => {
      this.isCollapsed = !this.isCollapsed;
      this.toolbarEl.classList.toggle('collapsed', this.isCollapsed);
      this.collapseBtn.textContent = this.isCollapsed ? '+' : '−';
    });
    this.toolbarEl.querySelector('#tp-imp-del-head').addEventListener('click', () => this.deleteSelected());
    makeElementDraggable(this.toolbarEl);
  }

  /* ============================================================
     UTILIDADES DE ESCALA Y TRANSFORMACIÓN (CLÁSICOS + AVANZADOS)
     ============================================================ */

  _getUnit() { return this.lastCalibration?.unit === 'cm' ? 'cm' : 'mm'; }

  _formatLength(mmVal, compact = false) {
    if (this._getUnit() === 'cm') return `${(mmVal / 10).toFixed(1)} cm`;
    const mm = Math.round(mmVal);
    return compact ? `${mm}` : `${mm} mm`;
  }

  _syncImplantScrews(imp) {
    if (isAdvancedTraumaType(imp.type)) return;
    const dims = getImplantDimensionsMm(imp);
    imp.screws = buildImplantScrews(imp, dims, imp.screws || []);
    if (imp.id === this.selectedId && this.selectedScrewId && !imp.screws.some((s) => s.id === this.selectedScrewId)) {
      this.selectedScrewId = null;
    }
  }

  _getPxPerMm(engine, calibration) {
    if (calibration && calibration.isCalibrated() && calibration.pixelsPerMm > 0) {
      return calibration.pixelsPerMm;
    }
    const img = engine?.image || engine?.img;
    return img ? Math.max(1.4, Math.min(img.width, img.height) / 180) : 3.5;
  }

  _getEffectivePxPerMm(imp, engine, calibration) {
    return this._getPxPerMm(engine, calibration) * clamp(imp?.sizeScale || 1.0, MIN_SIZE_SCALE, MAX_SIZE_SCALE);
  }

  _getEffectiveBoundsMm(imp) {
    const dims = getImplantDimensionsMm(imp);
    if (imp.type.startsWith('screw_') && imp.viewMode === 'profile') {
      const d = Math.max(8, imp.diameterMm * 2.4);
      return { widthMm: d, lengthMm: d, dims };
    }
    if (PLATE_TYPES.has(imp.type) && imp.type !== 'plate_dhs' && imp.viewMode === 'profile') {
      return { widthMm: Math.max(dims.widthMm, 12), lengthMm: dims.lengthMm, dims };
    }
    return { widthMm: dims.widthMm, lengthMm: dims.lengthMm, dims };
  }

  _getCenterImgPos(engine) {
    if (engine && typeof engine.screenToImage === 'function' && engine.canvas) {
      const rect = engine.canvas.getBoundingClientRect();
      return engine.screenToImage(rect.width / 2, rect.height / 2);
    }
    const img = engine?.image || engine?.img;
    return img ? { x: img.width / 2, y: img.height / 2 } : { x: 200, y: 200 };
  }

  _getRotateHandleImgPt(imp, engine, calibration) {
    const pxPerMm = this._getEffectivePxPerMm(imp, engine, calibration);
    const { lengthMm } = this._getEffectiveBoundsMm(imp);
    const scale = Math.max(0.15, engine.scale || 1);
    const lScale = Number(imp.lengthScale || 1.0);
    const offsetPx = (lengthMm / 2) * pxPerMm * lScale + 28 / scale;
    return { x: imp.x + Math.sin(imp.rotation) * offsetPx, y: imp.y - Math.cos(imp.rotation) * offsetPx };
  }

  _getScaleAnchorImgPt(imp, engine, calibration) {
    const pxPerMm = this._getEffectivePxPerMm(imp, engine, calibration);
    const { lengthMm } = this._getEffectiveBoundsMm(imp);
    const lScale = Number(imp.lengthScale || 1.0);
    const edgePx = (lengthMm / 2) * pxPerMm * lScale;
    return { x: imp.x - Math.sin(imp.rotation) * edgePx, y: imp.y + Math.cos(imp.rotation) * edgePx };
  }

  _getScaleHandleImgPt(imp, engine, calibration) {
    const pxPerMm = this._getEffectivePxPerMm(imp, engine, calibration);
    const { lengthMm } = this._getEffectiveBoundsMm(imp);
    const scale = Math.max(0.15, engine.scale || 1);
    const lScale = Number(imp.lengthScale || 1.0);
    const offsetPx = (lengthMm / 2) * pxPerMm * lScale + 28 / scale;
    return { x: imp.x - Math.sin(imp.rotation) * offsetPx, y: imp.y + Math.cos(imp.rotation) * offsetPx };
  }

  _imgToLocalMm(imp, imgPt, pxPerMm) {
    const dx = imgPt.x - imp.x;
    const dy = imgPt.y - imp.y;
    const cos = Math.cos(-imp.rotation);
    const sin = Math.sin(-imp.rotation);
    const wScale = Number(imp.widthScale || 1.0);
    const lScale = Number(imp.lengthScale || 1.0);
    return {
      x: ((dx * cos - dy * sin) / (pxPerMm * wScale)) * imp.flipped,
      y: (dx * sin + dy * cos) / (pxPerMm * lScale)
    };
  }

  _localMmToImg(imp, localPt, pxPerMm) {
    const lx = localPt.x * imp.flipped * pxPerMm * Number(imp.widthScale || 1.0);
    const ly = localPt.y * pxPerMm * Number(imp.lengthScale || 1.0);
    const cos = Math.cos(imp.rotation);
    const sin = Math.sin(imp.rotation);
    return { x: imp.x + (lx * cos - ly * sin), y: imp.y + (lx * sin + ly * cos) };
  }

  _getAdvScreenTransform(imp, engine, calibration) {
    const o = engine.imageToScreen(imp.x, imp.y);
    const ux = engine.imageToScreen(imp.x + 1, imp.y);
    const screenPxPerImgPx = Math.hypot(ux.x - o.x, ux.y - o.y) || 1;
    const imgRotRad = Math.atan2(ux.y - o.y, ux.x - o.x);
    const imgPxPerMm = calibration?.isCalibrated() && calibration.pixelsPerMm > 0
      ? calibration.pixelsPerMm
      : FALLBACK_ADV_PX_PER_MM;
    return {
      origin: o,
      pxPerMm: imgPxPerMm * screenPxPerImgPx * (imp.sizeScale || 1.0),
      totalAngleRad: (imp.rotation || 0) + imgRotRad,
      flip: imp.flipped === -1 ? -1 : 1
    };
  }

  _advLocalToScreen(localPt, tf) {
    const sx = localPt.x * tf.pxPerMm * tf.flip;
    const sy = localPt.y * tf.pxPerMm;
    const cos = Math.cos(tf.totalAngleRad);
    const sin = Math.sin(tf.totalAngleRad);
    return { x: tf.origin.x + sx * cos - sy * sin, y: tf.origin.y + sx * sin + sy * cos };
  }

  _advScreenToLocal(screenPt, tf) {
    const dx = screenPt.x - tf.origin.x;
    const dy = screenPt.y - tf.origin.y;
    const cos = Math.cos(-tf.totalAngleRad);
    const sin = Math.sin(-tf.totalAngleRad);
    const rx = dx * cos - dy * sin;
    const ry = dx * sin + dy * cos;
    return { x: (rx * tf.flip) / tf.pxPerMm, y: ry / tf.pxPerMm };
  }

  _advImgToLocal(imgPt, imp, calibration) {
    const basePx = calibration?.isCalibrated() && calibration.pixelsPerMm > 0
      ? calibration.pixelsPerMm
      : FALLBACK_ADV_PX_PER_MM;
    const pxPerMm = basePx * (imp.sizeScale || 1.0);
    const dx = imgPt.x - imp.x;
    const dy = imgPt.y - imp.y;
    const ang = -(imp.rotation || 0);
    const rx = dx * Math.cos(ang) - dy * Math.sin(ang);
    const ry = dx * Math.sin(ang) + dy * Math.cos(ang);
    return { x: (rx * (imp.flipped === -1 ? -1 : 1)) / pxPerMm, y: ry / pxPerMm };
  }

  _getAdvScaleHandleScreenPt(imp, engine, calibration) {
    const tf = this._getAdvScreenTransform(imp, engine, calibration);
    const b = getAdvancedTraumaBoundsMm(imp);
    const cx = (b.minX + b.maxX) / 2;
    const extraMm = 28 / Math.max(0.1, tf.pxPerMm);
    return {
      anchorScr: this._advLocalToScreen({ x: cx, y: b.maxY }, tf),
      handleScr: this._advLocalToScreen({ x: cx, y: b.maxY + extraMm }, tf)
    };
  }

  /* ============================================================
     CREACIÓN, DUPLICACIÓN Y SERIALIZACIÓN
     ============================================================ */

  addImplant(rawType, engine, calibration) {
    this.lastEngine = engine;
    this.lastCalibration = calibration;

    const type = normalizeLegacyType(rawType);
    const center = this._getCenterImgPos(engine);
    const jitter = (this.implants.length % 5) * 12;

    let imp;
    if (isAdvancedTraumaType(type)) {
      const spec = ADVANCED_TRAUMA_CATALOG[type];
      imp = {
        id: this.nextId++,
        type,
        ...spec.defaults,
        color: spec.defaults.color || '#00e5ff',
        lowProfile: true,
        ctrlPts: Array.isArray(spec.defaults.ctrlPts) ? spec.defaults.ctrlPts.map((p) => ({ ...p })) : undefined,
        opacity: this.options.defaultOpacity,
        rotation: 0,
        angleRad: 0,
        flipped: 1,
        x: center.x + jitter,
        y: center.y + jitter
      };
    } else {
      const defaults = createImplantDefaults(type);
      imp = {
        id: this.nextId++,
        ...defaults,
        lowProfile: defaults.lowProfile !== false,
        opacity: this.options.defaultOpacity,
        sizeScale: 1.0,
        widthScale: 1.0,
        lengthScale: 1.0,
        color: defaults.color || '#00e5ff',
        showScrews: NAIL_TYPES.has(type) || type === 'plate_dhs',
        screws: [],
        x: center.x + jitter,
        y: center.y + jitter
      };
      this._syncImplantScrews(imp);
    }

    this.implants.push(imp);
    this.selectedId = imp.id;
    this.selectedScrewId = null;
    this._syncToolbar();

    let hint = 'Arrastre ↻ para rotar, ⤢ para tamaño y use el mapa de orificios para quitar/poner tornillos y cambiar su color.';
    if (type === 'tension_band') hint = 'Obenque: alterne AP/Lateral, use ⤢ para tamaño y el nodo lateral para ancho.';
    else if (type === 'plate_recon_malleable') hint = 'Placa Maleable: arrastre los 3 nodos verdes para moldearla y ⤢ para ajustar tamaño.';

    this.onStatus(`Plantilla insertada. ${hint}`);
    this.onChange();
    return imp;
  }

  duplicateSelected() {
    const src = this.getSelected();
    if (!src) return null;
    const offsetPx = 14 * this._getEffectivePxPerMm(src, this.lastEngine, this.lastCalibration);
    const copy = {
      ...src,
      id: this.nextId++,
      screws: Array.isArray(src.screws) ? src.screws.map((s) => ({ ...s })) : [],
      ctrlPts: Array.isArray(src.ctrlPts) ? src.ctrlPts.map((p) => ({ ...p })) : undefined,
      x: src.x + offsetPx,
      y: src.y + offsetPx
    };
    this.implants.push(copy);
    this.selectedId = copy.id;
    this.selectedScrewId = null;
    this._syncToolbar();
    this.onStatus('Plantilla duplicada (ideal para doble placa medial/lateral o múltiples tornillos).');
    this.onChange();
    return copy;
  }

  exportData() {
    return this.implants.map((imp) => ({
      ...imp,
      lowProfile: imp.lowProfile !== false,
      angleRad: imp.rotation || 0,
      sizeScale: imp.sizeScale || 1.0,
      widthScale: imp.widthScale || 1.0,
      lengthScale: imp.lengthScale || 1.0,
      screws: Array.isArray(imp.screws) ? imp.screws.map((s) => ({ ...s })) : [],
      ctrlPts: Array.isArray(imp.ctrlPts) ? imp.ctrlPts.map((p) => ({ ...p })) : undefined
    }));
  }

  importData(list = []) {
    this.clearAll();
    if (!Array.isArray(list)) return;

    let maxId = 0;
    list.forEach((raw) => {
      if (!raw || !raw.type) return;
      const type = normalizeLegacyType(raw.type);
      let imp;

      if (isAdvancedTraumaType(type)) {
        const spec = ADVANCED_TRAUMA_CATALOG[type];
        const rot = typeof raw.rotation === 'number' ? raw.rotation : (raw.angleRad || 0);
        imp = {
          ...spec.defaults,
          ...raw,
          type,
          id: raw.id || this.nextId++,
          lowProfile: raw.lowProfile !== false,
          viewMode: raw.viewMode === 'profile' ? 'profile' : 'front',
          rotation: rot,
          angleRad: rot,
          flipped: raw.flipped === -1 ? -1 : 1,
          sizeScale: clamp(raw.sizeScale || 1.0, MIN_SIZE_SCALE, MAX_SIZE_SCALE),
          widthScale: clamp(raw.widthScale || 1.0, 0.5, 2.0),
          lengthScale: clamp(raw.lengthScale || 1.0, 0.5, 2.0),
          ctrlPts: Array.isArray(raw.ctrlPts)
            ? raw.ctrlPts.map((p) => ({ ...p }))
            : Array.isArray(spec.defaults.ctrlPts)
            ? spec.defaults.ctrlPts.map((p) => ({ ...p }))
            : undefined
        };
        if (type === 'tension_band' && !raw.variant && raw.obenqueMode) {
          imp.variant = raw.obenqueMode === 'screw' ? 'olecranon_screw' : 'patella_k';
        }
      } else {
        const defaults = createImplantDefaults(type);
        imp = {
          ...defaults,
          widthScale: 1.0,
          lengthScale: 1.0,
          ...raw,
          type,
          id: raw.id || this.nextId++,
          lowProfile: raw.lowProfile !== false,
          sizeScale: clamp(raw.sizeScale || 1.0, MIN_SIZE_SCALE, MAX_SIZE_SCALE),
          screws: Array.isArray(raw.screws) ? raw.screws.map((s) => ({ ...s })) : []
        };
        this._syncImplantScrews(imp);
      }

      this.implants.push(imp);
      if (imp.id > maxId) maxId = imp.id;
    });

    this.nextId = Math.max(this.nextId, maxId + 1);
    this._syncToolbar();
  }

  getClinicalSummaryList() {
    return this.implants.map((imp) => {
      if (isAdvancedTraumaType(imp.type)) {
        return {
          title: describeAdvancedTraumaImplant(imp),
          view: `${getAdvancedViewLabel(imp)} · ${imp.flipped === -1 ? 'Izq.' : 'Der.'}`,
          screwsDetail: ''
        };
      }
      const dims = getImplantDimensionsMm(imp);
      const scale = (imp.sizeScale || 1.0) * (imp.lengthScale || 1.0);
      const lenStr = this._formatLength(dims.lengthMm * scale);
      const side = imp.flipped === -1 ? 'Izq.' : 'Der.';
      const allScrews = Array.isArray(imp.screws) ? imp.screws : [];
      const activeScrews = allScrews.filter((s) => s.active && shouldRenderScrew(imp, s));
      const lockCount = activeScrews.filter((s) => s.supportsLockToggle && s.lockType !== 'cortical').length;
      const cortCount = activeScrews.filter((s) => s.supportsLockToggle && s.lockType === 'cortical').length;
      const mixTag =
        lockCount + cortCount > 0
          ? `[${activeScrews.length}/${allScrews.length} ocup.: ${lockCount} bloq., ${cortCount} cort.] `
          : '';
      const screwSummary = activeScrews.length
        ? mixTag +
          activeScrews
            .map((s) => {
              const tTag = s.supportsLockToggle ? (s.lockType === 'cortical' ? ' Cort.' : ' Bloq.') : '';
              return `${s.label}${tTag}: Ø${s.diameterMm}×${this._formatLength(s.lengthMm * (imp.sizeScale || 1))}`;
            })
            .join('; ')
        : '';

      const lpTag = PLATE_TYPES.has(imp.type) && imp.type !== 'plate_dhs' && imp.lowProfile !== false ? ' Bajo Perfil' : '';
      const names = {
        lcp_straight: `Placa Recta LCP${lpTag} ${imp.system} mm (${imp.holes} orif., ${lenStr})`,
        lcp_t: `Placa en T LCP${lpTag} ${imp.system} mm (4+${imp.holes} orif., ${lenStr})`,
        lcp_l: `Placa en L LCP${lpTag} ${imp.system} mm (3+${imp.holes} orif., ${lenStr})`,
        plate_dvr: `Placa Volar DVR${lpTag} ${imp.system} mm (7+${imp.holes} orif., ${lenStr})`,
        plate_philos: `Placa PHILOS${lpTag} ${imp.system} mm (${imp.holes} diáf., ${lenStr})`,
        plate_liss: `Placa Condilar/LISS${lpTag} ${imp.system} mm (${imp.holes} diáf., ${lenStr})`,
        plate_clavicle: `Placa Anatómica Clavícula ${side} ${imp.system} mm (${imp.holes} orif., ${lenStr})`,
        plate_hook: `Placa Gancho Clavicular ${side} ${imp.system} mm (${imp.holes} orif., ${lenStr})`,
        plate_dhs: `Sistema DHS 135° (${imp.holes} orif., ${lenStr})`,
        screw_cortical: `Tornillo Cortical Ø${imp.diameterMm} mm × ${lenStr}`,
        screw_cancellous_partial: `Tornillo Esponjoso Rosca Parcial Ø${imp.diameterMm} mm × ${lenStr}`,
        screw_cancellous_full: `Tornillo Esponjoso Rosca Completa Ø${imp.diameterMm} mm × ${lenStr}`,
        nail_tibia: `Clavo Endomedular de Tibia Ø${imp.diameterMm} mm × ${lenStr}`,
        nail_femur_std: `Clavo Femoral Estándar Ø${imp.diameterMm} mm × ${lenStr}`,
        nail_cephalomedullary: `Clavo Cefalomedular Ø${imp.diameterMm} mm × ${lenStr} (${imp.cephalicCount || 1} cef.)`,
        ext_fixator: `Fijador Externo Monolateral (${imp.pinCount} pines Ø${imp.pinDiameterMm} mm, barra ${lenStr})`
      };
      return { title: names[imp.type] || `Implante (${lenStr})`, view: this._getViewLabel(imp), screwsDetail: screwSummary };
    });
  }

  getSelected() { return this.selectedId === null ? null : this.implants.find((i) => i.id === this.selectedId) || null; }
  getSelectedScrew(imp = this.getSelected()) {
    return !imp || !this.selectedScrewId || !imp.screws ? null : imp.screws.find((s) => s.id === this.selectedScrewId) || null;
  }
  hasSelection() { return this.selectedId !== null; }
  isDragging() { return Boolean(this.dragState); }
  getCount() { return this.implants.length; }

  deselect() {
    if (this.selectedId === null) return false;
    this.selectedId = null;
    this.selectedScrewId = null;
    this.hoverZone = null;
    this.hoveredScrewId = null;
    this._syncToolbar();
    return true;
  }

  deleteSelected() {
    if (this.selectedId === null) return false;
    this.implants = this.implants.filter((item) => item.id !== this.selectedId);
    this.selectedId = null;
    this.selectedScrewId = null;
    this.dragState = null;
    this.hoverZone = null;
    this.hoveredScrewId = null;
    this._syncToolbar();
    this.onStatus('Plantilla de osteosíntesis eliminada.');
    this.onChange();
    return true;
  }

  clearAll() {
    this.implants = [];
    this.selectedId = null;
    this.selectedScrewId = null;
    this.dragState = null;
    this.hoverZone = null;
    this.hoveredScrewId = null;
    this._syncToolbar();
  }

  refreshCalibration(calibration) {
    this.lastCalibration = calibration;
    if (this.selectedId !== null) this._syncToolbar();
  }

  /* ============================================================
     HIT-TESTING Y ARRASTRE (INCLUYE TIRADOR DIRECTO DE ESCALA ⤢)
     ============================================================ */

  _hitTestSelectedAdvHandles(imp, screenPt, engine, calibration, pointerType) {
    const tf = this._getAdvScreenTransform(imp, engine, calibration);
    const h = getAdvancedTraumaHandlesLocalMm(imp);
    const tol = pointerType === 'touch' ? 26 : 15;
    const near = (pt) => pt && distance(screenPt, this._advLocalToScreen(pt, tf)) <= tol;

    for (const bn of h.bendNodes || []) {
      if (near(bn)) return { kind: 'adv_bend', nodeIdx: bn.idx };
    }
    if (near(h.widthNode)) return { kind: 'adv_width' };
    if (near(h.rotate)) return { kind: 'rotate' };

    const { handleScr } = this._getAdvScaleHandleScreenPt(imp, engine, calibration);
    if (distance(screenPt, handleScr) <= tol) return { kind: 'scale' };

    return null;
  }

  _hitTestSelectedScrews(imp, screenPt, engine, calibration, pointerType) {
    if (!imp || !imp.screws || imp.screws.length === 0) return null;
    const pxPerMm = this._getEffectivePxPerMm(imp, engine, calibration);
    const tipTol = pointerType === 'touch' ? 22 : 13;
    const holeTol = pointerType === 'touch' ? 18 : 11;

    let closestTip = null;
    let bestDist = Infinity;
    for (const screw of imp.screws) {
      if (!screw.active || !shouldRenderScrew(imp, screw) || !isScrewVisibleInView(screw, imp.viewMode)) continue;
      const tipImg = this._localMmToImg(imp, getScrewEndpointsLocal(screw).tip, pxPerMm);
      const tipScr = engine.imageToScreen(tipImg.x, tipImg.y);
      const d = distance(screenPt, tipScr);
      if (d <= tipTol && d < bestDist) { bestDist = d; closestTip = screw; }
    }
    if (closestTip) return { kind: 'screw_tip', screw: closestTip };

    for (const screw of imp.screws) {
      if (screw.active || !shouldRenderScrew(imp, screw) || !isScrewVisibleInView(screw, imp.viewMode)) continue;
      const origImg = this._localMmToImg(imp, { x: screw.originX, y: screw.originY }, pxPerMm);
      const origScr = engine.imageToScreen(origImg.x, origImg.y);
      if (distance(screenPt, origScr) <= holeTol) return { kind: 'screw_hole', screw };
    }
    return null;
  }

  _hitTestImplantBody(imp, screenPt, imgPt, engine, calibration, pointerType) {
    if (isAdvancedTraumaType(imp.type)) {
      const tf = this._getAdvScreenTransform(imp, engine, calibration);
      const loc = this._advScreenToLocal(screenPt, tf);
      const b = getAdvancedTraumaBoundsMm(imp);
      const pad = pointerType === 'touch' ? 10 : 5;
      return loc.x >= b.minX - pad && loc.x <= b.maxX + pad && loc.y >= b.minY - pad && loc.y <= b.maxY + pad;
    }
    const pxPerMm = this._getEffectivePxPerMm(imp, engine, calibration);
    const localMm = this._imgToLocalMm(imp, imgPt, pxPerMm);
    const { widthMm, lengthMm } = this._getEffectiveBoundsMm(imp);
    const padMm = (pointerType === 'touch' ? 18 : 9) / (pxPerMm * Math.max(0.15, engine.scale || 1));
    return Math.abs(localMm.x) <= widthMm / 2 + padMm && Math.abs(localMm.y) <= lengthMm / 2 + padMm;
  }

  tryStartDrag(screenPt, imgPt, engine, calibration, pointerType = 'mouse') {
    this.lastEngine = engine;
    this.lastCalibration = calibration;
    if (this.implants.length === 0) return false;

    const hitTol = pointerType === 'touch' ? 26 : 15;
    const selected = this.getSelected();

    if (selected) {
      if (isAdvancedTraumaType(selected.type)) {
        const advHit = this._hitTestSelectedAdvHandles(selected, screenPt, engine, calibration, pointerType);
        if (advHit) {
          if (advHit.kind === 'rotate') {
            this.dragState = {
              mode: 'rotate', implantId: selected.id,
              startAngle: Math.atan2(imgPt.y - selected.y, imgPt.x - selected.x),
              initialRotation: selected.rotation || 0, moved: false
            };
          } else if (advHit.kind === 'scale') {
            this.dragState = {
              mode: 'scale', implantId: selected.id,
              startDist: Math.max(12, distance(imgPt, { x: selected.x, y: selected.y })),
              initialSizeScale: clamp(selected.sizeScale || 1.0, MIN_SIZE_SCALE, MAX_SIZE_SCALE),
              moved: false
            };
          } else if (advHit.kind === 'adv_width') {
            this.dragState = { mode: 'adv_width', implantId: selected.id, moved: false };
          } else if (advHit.kind === 'adv_bend') {
            this.dragState = { mode: 'adv_bend', implantId: selected.id, nodeIdx: advHit.nodeIdx, moved: false };
          }
          return true;
        }
      } else {
        const rotImg = this._getRotateHandleImgPt(selected, engine, calibration);
        if (distance(screenPt, engine.imageToScreen(rotImg.x, rotImg.y)) <= hitTol) {
          this.dragState = {
            mode: 'rotate', implantId: selected.id,
            startAngle: Math.atan2(imgPt.y - selected.y, imgPt.x - selected.x),
            initialRotation: selected.rotation, moved: false
          };
          return true;
        }
        const scaleImg = this._getScaleHandleImgPt(selected, engine, calibration);
        if (distance(screenPt, engine.imageToScreen(scaleImg.x, scaleImg.y)) <= hitTol) {
          this.dragState = {
            mode: 'scale', implantId: selected.id,
            startDist: Math.max(12, distance(imgPt, { x: selected.x, y: selected.y })),
            initialSizeScale: clamp(selected.sizeScale || 1.0, MIN_SIZE_SCALE, MAX_SIZE_SCALE),
            moved: false
          };
          return true;
        }
        const screwHit = this._hitTestSelectedScrews(selected, screenPt, engine, calibration, pointerType);
        if (screwHit) {
          if (screwHit.kind === 'screw_tip') {
            this.selectedScrewId = screwHit.screw.id;
            this.dragState = { mode: 'screw_tip', implantId: selected.id, screwId: screwHit.screw.id, moved: false };
            this._syncToolbar();
            return true;
          }
          screwHit.screw.active = true;
          this.selectedScrewId = screwHit.screw.id;
          this._syncToolbar();
          return true;
        }
      }
    }

    for (let i = this.implants.length - 1; i >= 0; i--) {
      const imp = this.implants[i];
      if (this._hitTestImplantBody(imp, screenPt, imgPt, engine, calibration, pointerType)) {
        if (this.selectedId !== imp.id) this.selectedScrewId = null;
        this.selectedId = imp.id;
        this.dragState = {
          mode: 'translate', implantId: imp.id,
          startImgPt: { x: imgPt.x, y: imgPt.y },
          initialX: imp.x, initialY: imp.y, moved: false
        };
        this._syncToolbar();
        return true;
      }
    }

    if (this.selectedId !== null) {
      this.deselect();
      this.onChange();
    }
    return false;
  }

  updateDrag(imgPt) {
    if (!this.dragState) return false;
    const imp = this.implants.find((i) => i.id === this.dragState.implantId);
    if (!imp) return false;

    if (this.dragState.mode === 'translate') {
      imp.x = this.dragState.initialX + (imgPt.x - this.dragState.startImgPt.x);
      imp.y = this.dragState.initialY + (imgPt.y - this.dragState.startImgPt.y);
    } else if (this.dragState.mode === 'rotate') {
      const cur = Math.atan2(imgPt.y - imp.y, imgPt.x - imp.x);
      imp.rotation = this.dragState.initialRotation + (cur - this.dragState.startAngle);
      imp.angleRad = imp.rotation;
      this._updateStatText(imp);
    } else if (this.dragState.mode === 'scale') {
      const curDist = Math.max(6, distance(imgPt, { x: imp.x, y: imp.y }));
      const ratio = curDist / Math.max(12, this.dragState.startDist);
      const nextScale = clamp(
        Math.round(this.dragState.initialSizeScale * ratio * 100) / 100,
        MIN_SIZE_SCALE,
        MAX_SIZE_SCALE
      );
      imp.sizeScale = nextScale;
      const rng = this.bodyEl.querySelector('input[data-range="sizeScale"]');
      const lbl = this.bodyEl.querySelector('[data-val="sizeScale"]');
      if (rng) rng.value = String(nextScale);
      if (lbl) lbl.textContent = `${Math.round(nextScale * 100)}%`;
      this._updateStatText(imp);
      const sc = this.getSelectedScrew(imp);
      if (sc) this._updateScrewStatText(sc, imp);
    } else if (this.dragState.mode === 'adv_width') {
      const loc = this._advImgToLocal(imgPt, imp, this.lastCalibration);
      const newHalfW = Math.max(4, Math.abs(loc.x) - 8);
      imp.widthMm = clamp(Math.round((newHalfW * 2) / (imp.widthScale || 1)), 8, 65);
      const rng = this.bodyEl.querySelector('input[data-range="widthMm"]');
      const lbl = this.bodyEl.querySelector('[data-val="widthMm"]');
      if (rng) rng.value = imp.widthMm;
      if (lbl) lbl.textContent = `${imp.widthMm}mm`;
      this._updateStatText(imp);
    } else if (this.dragState.mode === 'adv_bend') {
      const loc = this._advImgToLocal(imgPt, imp, this.lastCalibration);
      if (!Array.isArray(imp.ctrlPts) || imp.ctrlPts.length !== 3) {
        imp.ctrlPts = makeStraightReconPts(imp.holes || 8);
      }
      imp.ctrlPts[this.dragState.nodeIdx] = {
        x: Math.round(loc.x * 10) / 10,
        y: Math.round(loc.y * 10) / 10
      };
    } else if (this.dragState.mode === 'screw_tip') {
      const screw = (imp.screws || []).find((s) => s.id === this.dragState.screwId);
      if (!screw) return false;
      const localMm = this._imgToLocalMm(imp, imgPt, this._getEffectivePxPerMm(imp, this.lastEngine, this.lastCalibration));
      updateScrewFromTipLocal(screw, localMm);
      this._updateScrewStatText(screw, imp);
    }

    this.dragState.moved = true;
    return true;
  }

  endDrag() {
    if (!this.dragState) return { moved: false, mode: null };
    const res = { moved: this.dragState.moved, mode: this.dragState.mode };
    this.dragState = null;
    return res;
  }

  updateHover(screenPt, imgPt, engine, calibration, pointerType = 'mouse') {
    this.lastEngine = engine;
    this.lastCalibration = calibration;
    if (this.dragState || this.implants.length === 0) {
      const changed = this.hoverZone !== null || this.hoveredScrewId !== null;
      this.hoverZone = null;
      this.hoveredScrewId = null;
      return changed;
    }

    const hitTol = pointerType === 'touch' ? 26 : 15;
    let nextZone = null;
    let nextScrewId = null;
    const selected = this.getSelected();

    if (selected) {
      if (isAdvancedTraumaType(selected.type)) {
        const advHit = this._hitTestSelectedAdvHandles(selected, screenPt, engine, calibration, pointerType);
        if (advHit) nextZone = advHit.kind;
      } else {
        const rotImg = this._getRotateHandleImgPt(selected, engine, calibration);
        const scaleImg = this._getScaleHandleImgPt(selected, engine, calibration);
        if (distance(screenPt, engine.imageToScreen(rotImg.x, rotImg.y)) <= hitTol) {
          nextZone = 'rotate';
        } else if (distance(screenPt, engine.imageToScreen(scaleImg.x, scaleImg.y)) <= hitTol) {
          nextZone = 'scale';
        } else {
          const screwHit = this._hitTestSelectedScrews(selected, screenPt, engine, calibration, pointerType);
          if (screwHit) { nextZone = screwHit.kind; nextScrewId = screwHit.screw.id; }
        }
      }
    }

    if (!nextZone) {
      for (let i = this.implants.length - 1; i >= 0; i--) {
        if (this._hitTestImplantBody(this.implants[i], screenPt, imgPt, engine, calibration, pointerType)) {
          nextZone = 'body';
          break;
        }
      }
    }

    const changed = nextZone !== this.hoverZone || nextScrewId !== this.hoveredScrewId;
    this.hoverZone = nextZone;
    this.hoveredScrewId = nextScrewId;
    return changed;
  }

  getCursor() {
    if (this.dragState) {
      if (this.dragState.mode === 'scale') return 'nwse-resize';
      return this.dragState.mode === 'screw_tip' || this.dragState.mode === 'adv_bend' ? 'crosshair' : 'grabbing';
    }
    if (this.hoverZone === 'scale') return 'nwse-resize';
    if (this.hoverZone === 'screw_tip' || this.hoverZone === 'adv_bend' || this.hoverZone === 'adv_width') return 'crosshair';
    if (this.hoverZone === 'screw_hole') return 'pointer';
    if (this.hoverZone === 'body') return 'move';
    if (this.hoverZone === 'rotate') return 'grab';
    return null;
  }

  /* ============================================================
     PANEL LATERAL MOVIBLE (CLÁSICOS + AVANZADOS)
     ============================================================ */

  _getViewLabel(imp) {
    if (isAdvancedTraumaType(imp.type)) return getAdvancedViewLabel(imp);
    if (imp.type.startsWith('screw_')) return imp.viewMode === 'profile' ? 'Axial' : 'Lateral';
    if (imp.type === 'plate_clavicle' || imp.type === 'plate_hook') return imp.viewMode === 'profile' ? 'AP/Perfil' : 'Superior';
    if (NAIL_TYPES.has(imp.type) || imp.type === 'plate_dhs') return imp.viewMode === 'profile' ? 'Perfil' : 'AP';
    return imp.viewMode === 'profile' ? 'Perfil' : 'Frente';
  }

  _formatSpecText(imp) {
    const deg = normalizeDeg180((imp.rotation || 0) * DEG);
    if (isAdvancedTraumaType(imp.type)) {
      return `${describeAdvancedTraumaImplant(imp)} · <strong>${deg.toFixed(0)}°</strong>`;
    }
    const dims = getImplantDimensionsMm(imp);
    const lenStr = this._formatLength(dims.lengthMm * (imp.sizeScale || 1) * (imp.lengthScale || 1));
    const viewTag = this._getViewLabel(imp);
    const cal = this.lastCalibration?.isCalibrated() ? '' : `<span class="uncalib">(sin ${this._getUnit()})</span>`;
    return `${imp.system ? `Sist. <strong>${imp.system}mm</strong>` : imp.diameterMm ? `<strong>Ø${imp.diameterMm}mm</strong>` : 'Implante'} · <strong>${imp.holes ? `${imp.holes} orif.` : lenStr}</strong> · ${viewTag} · ${deg.toFixed(0)}°${cal}`;
  }

  _formatScrewStatText(screw, imp) {
    const effLenStr = this._formatLength(screw.lengthMm * (imp?.sizeScale || 1));
    const ang = screw.angleOffsetDeg || 0;
    const typeBadge = screw.supportsLockToggle
      ? (screw.lockType === 'cortical' ? ' · Cortical' : ' · Bloqueado')
      : '';
    return `${screw.label}${typeBadge}: <strong>Ø${screw.diameterMm} × ${effLenStr}</strong>${Math.abs(ang) >= 0.5 ? ` (${ang > 0 ? '+' : ''}${ang.toFixed(0)}°)` : ''}`;
  }

  _updateStatText(imp) {
    const el = this.bodyEl.querySelector('#tp-imp-stat-val');
    if (el && imp) el.innerHTML = this._formatSpecText(imp);
  }

  _updateScrewStatText(screw, imp) {
    const el = this.bodyEl.querySelector('#tp-screw-stat-val');
    if (el && screw) el.innerHTML = this._formatScrewStatText(screw, imp);
  }

  _buildSharedVisualControls(imp) {
    const scPct = Math.round((imp.sizeScale || 1) * 100);
    const wPct = Math.round((imp.widthScale || 1) * 100);
    const lPct = Math.round((imp.lengthScale || 1) * 100);
    const curColor = (imp.color || '#00e5ff').toLowerCase();

    return `
      <div class="tp-imp-sep"></div>
      <div class="tp-imp-slider-row"><span class="lbl">Escala</span><input type="range" class="tp-imp-range" data-range="sizeScale" min="0.25" max="3.0" step="0.05" value="${imp.sizeScale || 1}" /><span class="tp-imp-val" data-val="sizeScale">${scPct}%</span></div>
      <div class="tp-imp-slider-row"><span class="lbl">Grosor</span><input type="range" class="tp-imp-range" data-range="widthScale" min="0.5" max="2.0" step="0.05" value="${imp.widthScale || 1}" /><span class="tp-imp-val" data-val="widthScale">${wPct}%</span></div>
      <div class="tp-imp-slider-row"><span class="lbl">Largo</span><input type="range" class="tp-imp-range" data-range="lengthScale" min="0.5" max="2.0" step="0.05" value="${imp.lengthScale || 1}" /><span class="tp-imp-val" data-val="lengthScale">${lPct}%</span></div>
      <div class="tp-imp-sep"></div>
      <div class="tp-imp-sub-lbl"><span>Color del implante (alto contraste)</span></div>
      <div class="tp-imp-colors">
        ${buildColorSwatchesHtml(curColor, 'data-color')}
        <input type="color" class="tp-imp-color-input" data-color-picker value="${curColor}" title="Color libre" />
      </div>
    `;
  }

  _buildHoleMapHtml(imp) {
    const screws = Array.isArray(imp.screws) ? imp.screws : [];
    if (screws.length === 0) return '';

    const activeCount = screws.filter((s) => s.active).length;
    const isPlate = PLATE_TYPES.has(imp.type);
    const lockCount = screws.filter((s) => s.active && s.supportsLockToggle && s.lockType !== 'cortical').length;
    const cortCount = screws.filter((s) => s.active && s.supportsLockToggle && s.lockType === 'cortical').length;
    const detailSub = isPlate && lockCount + cortCount > 0 ? ` · ${lockCount}B/${cortCount}C` : '';

    const pills = screws
      .map((sc, idx) => {
        const lbl = sc.shortLabel || String(idx + 1);
        const isSel = sc.id === this.selectedScrewId;
        const scCol = sc.color || '#ffee00';
        const isCort = sc.supportsLockToggle && sc.lockType === 'cortical';
        const borderStyle = sc.active ? `border-color:${scCol};` : '';
        const dotHtml = sc.active
          ? `<span class="tp-imp-hole-dot" style="background:${scCol};${isCort ? 'border-radius:1px;' : ''}"></span>`
          : '';
        const titleTxt = sc.active
          ? `${sc.label} (${isCort ? 'Cortical' : 'Bloqueado'}) — clic para editar, 2º clic para quitar`
          : `${sc.label} (Libre) — clic para colocar tornillo`;
        return `<button type="button" class="tp-imp-hole-pill ${sc.active ? 'on' : 'off'} ${isSel ? 'sel' : ''}" data-hole-id="${sc.id}" style="${borderStyle}" title="${titleTxt}">${dotHtml}<span>${lbl}</span></button>`;
      })
      .join('');

    const presetsHtml = isPlate
      ? `
        <button type="button" class="tp-imp-mini-btn" data-sc-preset="all" title="Colocar tornillos en todos los orificios">Todos</button>
        <button type="button" class="tp-imp-mini-btn" data-sc-preset="bridge" title="Dejar foco central libre (placa puente)">Puente</button>
        <button type="button" class="tp-imp-mini-btn" data-sc-preset="alternating" title="Tornillos alternos en diáfisis">Alt.</button>
        <button type="button" class="tp-imp-mini-btn" data-sc-preset="none" title="Vaciar todos los orificios">Vaciar</button>
      `
      : `
        <button type="button" class="tp-imp-mini-btn" data-sc-preset="all">Todos</button>
        <button type="button" class="tp-imp-mini-btn" data-sc-preset="none">Vaciar</button>
      `;

    return `
      <div class="tp-imp-holes-box">
        <div class="tp-imp-holes-head">
          <span class="tp-imp-holes-lbl">Tornillos (${activeCount}/${screws.length}${detailSub})</span>
          <div class="tp-imp-row">${presetsHtml}</div>
        </div>
        <div class="tp-imp-holes-grid">${pills}</div>
      </div>
    `;
  }

  _buildSelectedScrewEditorHtml(activeScrew, imp) {
    if (!activeScrew) return '';
    const isCort = activeScrew.lockType === 'cortical';
    const scColor = (activeScrew.color || '#ffee00').toLowerCase();
    const maxAng = getScrewMaxAngleDeg(activeScrew);

    return `
      <div class="tp-imp-screw-box">
        <div class="tp-imp-stat screw-stat" id="tp-screw-stat-val">${this._formatScrewStatText(activeScrew, imp)}</div>
        <div class="tp-imp-row">
          ${
            activeScrew.supportsLockToggle
              ? `<button type="button" class="tp-imp-btn ${isCort ? 'cort-btn' : 'lock-btn'}" id="tp-sc-lock-toggle" title="Cambiar entre tornillo de bloqueo (ángulo fijo) y cortical (ángulo libre)">${isCort ? '○ Cortical' : '🔒 Bloqueado'}</button>`
              : ''
          }
          <button type="button" class="tp-imp-btn" id="tp-sc-minus">−2mm</button>
          <button type="button" class="tp-imp-btn" id="tp-sc-plus">+2mm</button>
          ${maxAng > 0 ? '<button type="button" class="tp-imp-btn" id="tp-sc-zero">0°</button>' : ''}
          <button type="button" class="tp-imp-btn danger" id="tp-sc-off">Quitar</button>
          <button type="button" class="tp-imp-btn" id="tp-sc-done" title="Cerrar editor de tornillo">✓</button>
        </div>
        <div class="tp-imp-sub-lbl">
          <span>Color de este tornillo</span>
          <button type="button" class="tp-imp-mini-btn" id="tp-sc-color-all" title="Aplicar este color a todos los tornillos del implante">Aplicar a todos</button>
        </div>
        <div class="tp-imp-colors">
          ${buildColorSwatchesHtml(scColor, 'data-sc-color')}
          <input type="color" class="tp-imp-color-input" id="tp-sc-color-picker" value="${scColor}" title="Color libre del tornillo" />
        </div>
      </div>
    `;
  }

  _syncToolbar() {
    const imp = this.getSelected();
    if (!imp) {
      this.toolbarEl.classList.add('hidden');
      this.bodyEl.innerHTML = '';
      return;
    }

    this.toolbarEl.classList.remove('hidden');

    if (isAdvancedTraumaType(imp.type)) {
      this._renderAdvancedToolbar(imp);
      return;
    }
    this._renderClassicToolbar(imp);
  }

  _renderAdvancedToolbar(imp) {
    const spec = ADVANCED_TRAUMA_CATALOG[imp.type];
    this.titleEl.textContent = `⠿ ${spec.shortName}`;

    const fields = [];
    const extras = [];
    const topBtns = [
      `<button type="button" class="tp-imp-btn view-btn" id="tp-adv-view" title="Cambiar proyección radiográfica">Vista: ${getAdvancedViewLabel(imp)}</button>`
    ];
    const actions = [];

    if (imp.type === 'tension_band') {
      fields.push(`<div class="tp-imp-field" style="grid-column:1/-1;"><span>Configuración</span><select class="tp-imp-sel" data-adv-str="variant">${spec.variants.map((v) => `<option value="${v.id}" ${v.id === imp.variant ? 'selected' : ''}>${v.label}</option>`).join('')}</select></div>`);
      if (imp.variant !== 'olecranon_screw' && imp.viewMode !== 'profile') {
        const wMm = Math.round(imp.widthMm || 22);
        extras.push(`<div class="tp-imp-slider-row"><span class="lbl">Ancho</span><input type="range" class="tp-imp-range" data-range="widthMm" min="8" max="65" step="1" value="${wMm}" /><span class="tp-imp-val" data-val="widthMm">${wMm}mm</span></div>`);
      }
    } else if (imp.type === 'nail_humerus') {
      fields.push(`<div class="tp-imp-field"><span>Diámetro</span><select class="tp-imp-sel" data-adv-num="diameterMm">${buildOptions(spec.diaOptionsMm, imp.diameterMm, (v) => `Ø${v} mm`)}</select></div>`);
      fields.push(`<div class="tp-imp-field"><span>Longitud</span><select class="tp-imp-sel" data-adv-num="lengthMm">${buildOptions(spec.lenOptionsMm, imp.lengthMm, (v) => `${v} mm`)}</select></div>`);
      fields.push(`<div class="tp-imp-field"><span>Bloq. Prox</span><select class="tp-imp-sel" data-adv-num="proxScrews">${buildOptions([0, 1, 2, 3, 4], imp.proxScrews ?? 3)}</select></div>`);
      fields.push(`<div class="tp-imp-field"><span>Bloq. Dist</span><select class="tp-imp-sel" data-adv-num="distScrews">${buildOptions([0, 1, 2], imp.distScrews ?? 2)}</select></div>`);
    } else {
      fields.push(`<div class="tp-imp-field"><span>Orificios</span><select class="tp-imp-sel" data-adv-holes>${buildOptions(spec.holeOptions, imp.holes, (v) => `${v} orif.`)}</select></div>`);
      if (imp.type === 'plate_recon_malleable') {
        topBtns.push('<button type="button" class="tp-imp-btn" id="tp-adv-straight">Enderezar</button>');
      }
    }

    if (imp.type !== 'tension_band') {
      topBtns.push(`<button type="button" class="tp-imp-btn ${imp.showScrews !== false ? 'active' : ''}" id="tp-adv-screws">Tornillos</button>`);
    }
    if (typeof this.onReduceToImplant === 'function' && imp.type !== 'tension_band') {
      actions.push('<button type="button" class="tp-imp-btn reduce-btn" id="tp-imp-reduce">🎯 Reducir</button>');
    }
    actions.push(`<button type="button" class="tp-imp-btn" id="tp-imp-flip">${imp.flipped === -1 ? 'Izq ⇄' : 'Der ⇄'}</button>`);
    actions.push('<button type="button" class="tp-imp-btn" id="tp-imp-rot-l">↶ 1°</button>');
    actions.push('<button type="button" class="tp-imp-btn" id="tp-imp-rot-r">1° ↷</button>');
    actions.push(`<button type="button" class="tp-imp-btn ${imp.opacity < 0.7 ? 'active' : ''}" id="tp-imp-alpha">Transp.</button>`);
    actions.push('<button type="button" class="tp-imp-btn" id="tp-imp-dup">Duplicar</button>');

    this.bodyEl.innerHTML = `
      <div class="tp-imp-stat" id="tp-imp-stat-val">${this._formatSpecText(imp)}</div>
      <div class="tp-imp-row">${topBtns.join('')}</div>
      <div class="tp-imp-grid">${fields.join('')}</div>
      ${extras.join('')}
      ${this._buildSharedVisualControls(imp)}
      <div class="tp-imp-row">${actions.join('')}</div>
    `;

    this._bindCommonEvents(imp);
    this.bodyEl.querySelector('#tp-adv-view')?.addEventListener('click', () => {
      imp.viewMode = imp.viewMode === 'profile' ? 'front' : 'profile';
      this._syncToolbar();
      this.onStatus(`${spec.shortName}: vista cambiada a ${getAdvancedViewLabel(imp)}.`);
      this.onChange();
    });
    this.bodyEl.querySelectorAll('[data-adv-str]').forEach((sel) => {
      sel.addEventListener('change', () => {
        imp[sel.dataset.advStr] = sel.value;
        this._syncToolbar();
        this.onChange();
      });
    });
    this.bodyEl.querySelectorAll('[data-adv-num]').forEach((sel) => {
      sel.addEventListener('change', () => {
        imp[sel.dataset.advNum] = parseFloat(sel.value);
        this._updateStatText(imp);
        this.onChange();
      });
    });
    this.bodyEl.querySelector('[data-adv-holes]')?.addEventListener('change', (e) => {
      const h = parseInt(e.target.value, 10);
      imp.holes = h;
      imp.lengthMm = imp.type === 'plate_humeral_helical' ? 80 + h * 12 : imp.type === 'plate_recon_malleable' ? h * 14 : 58 + h * 10;
      if (imp.type === 'plate_recon_malleable') imp.ctrlPts = makeStraightReconPts(h);
      this._updateStatText(imp);
      this.onChange();
    });
    this.bodyEl.querySelector('#tp-adv-straight')?.addEventListener('click', () => {
      imp.ctrlPts = makeStraightReconPts(imp.holes || 8);
      this.onChange();
    });
    this.bodyEl.querySelector('#tp-adv-screws')?.addEventListener('click', () => {
      imp.showScrews = imp.showScrews === false;
      this._syncToolbar();
      this.onChange();
    });
  }

  _renderClassicToolbar(imp) {
    const isPlate = PLATE_TYPES.has(imp.type);
    const isScrew = imp.type.startsWith('screw_');
    const isNail = NAIL_TYPES.has(imp.type);
    const isFixator = imp.type === 'ext_fixator';
    const isDhs = imp.type === 'plate_dhs';
    const primarySizeLabel = isPlate ? 'Orif.' : 'Long.';
    const showScrewsToggle = isPlate || isNail;
    const supportsLowProfile =
      isPlate && !isDhs && imp.type !== 'plate_clavicle' && imp.type !== 'plate_hook';

    this.titleEl.textContent = `⠿ ${isPlate ? 'Placa' : isNail ? 'Clavo' : isFixator ? 'Fijador Ext.' : 'Tornillo'}`;

    let activeScrew = this.getSelectedScrew(imp);
    if (activeScrew && !activeScrew.active) {
      this.selectedScrewId = null;
      activeScrew = null;
    }

    const holeMapHtml = this._buildHoleMapHtml(imp);
    const screwBoxHtml = this._buildSelectedScrewEditorHtml(activeScrew, imp);

    this.bodyEl.innerHTML = `
      <div class="tp-imp-stat" id="tp-imp-stat-val">${this._formatSpecText(imp)}</div>
      <div class="tp-imp-row">
        <button type="button" class="tp-imp-btn view-btn" id="tp-imp-view">Vista: ${this._getViewLabel(imp)}</button>
        <button type="button" class="tp-imp-btn" id="tp-imp-minus">− ${primarySizeLabel}</button>
        <button type="button" class="tp-imp-btn" id="tp-imp-plus">+ ${primarySizeLabel}</button>
        ${!isDhs ? '<button type="button" class="tp-imp-btn" id="tp-imp-sys">Ø Calibre</button>' : ''}
        ${
          supportsLowProfile
            ? `<button type="button" class="tp-imp-btn ${imp.lowProfile !== false ? 'active' : ''}" id="tp-imp-lowprof" title="Alternar muescas LC-DCP de bajo perfil">${imp.lowProfile !== false ? 'Bajo Perfil' : 'Perfil Est.'}</button>`
            : ''
        }
        ${isFixator ? '<button type="button" class="tp-imp-btn" id="tp-imp-pins-m">− Pin</button><button type="button" class="tp-imp-btn" id="tp-imp-pins-p">+ Pin</button>' : ''}
        ${imp.type === 'nail_cephalomedullary' ? `<button type="button" class="tp-imp-btn active" id="tp-imp-ceph">${imp.cephalicCount === 2 ? '2 Cefál.' : '1 Cefál.'}</button>` : ''}
        ${showScrewsToggle ? `<button type="button" class="tp-imp-btn ${imp.showScrews ? 'active' : ''}" id="tp-imp-screws">${isPlate ? 'Tornillos' : 'Bloqueos'}</button>` : ''}
      </div>
      ${holeMapHtml}
      ${screwBoxHtml}
      ${this._buildSharedVisualControls(imp)}
      <div class="tp-imp-row">
        ${typeof this.onReduceToImplant === 'function' && (isPlate || isNail || isFixator) ? '<button type="button" class="tp-imp-btn reduce-btn" id="tp-imp-reduce">🎯 Reducir</button>' : ''}
        <button type="button" class="tp-imp-btn" id="tp-imp-rot-l">↶ 1°</button>
        <button type="button" class="tp-imp-btn" id="tp-imp-rot-r">1° ↷</button>
        ${!isScrew ? `<button type="button" class="tp-imp-btn" id="tp-imp-flip">${imp.flipped === -1 ? 'Izq ⇄' : 'Der ⇄'}</button>` : ''}
        <button type="button" class="tp-imp-btn ${imp.opacity < 0.7 ? 'active' : ''}" id="tp-imp-alpha">Transp.</button>
        <button type="button" class="tp-imp-btn" id="tp-imp-dup">Duplicar</button>
      </div>
    `;

    this._bindCommonEvents(imp);

    this.bodyEl.querySelector('#tp-imp-view')?.addEventListener('click', () => {
      imp.viewMode = imp.viewMode === 'front' ? 'profile' : 'front';
      if (isPlate && !isDhs && imp.viewMode === 'profile' && !imp.showScrews) imp.showScrews = true;
      this._syncToolbar();
      this.onChange();
    });
    this.bodyEl.querySelector('#tp-imp-lowprof')?.addEventListener('click', () => {
      imp.lowProfile = imp.lowProfile === false;
      this._syncToolbar();
      this.onStatus(
        imp.lowProfile
          ? 'Placa en Bajo Perfil (LCP/LC-DCP con muescas de contacto limitado).'
          : 'Placa en Perfil Estándar.'
      );
      this.onChange();
    });
    this.bodyEl.querySelector('#tp-imp-minus')?.addEventListener('click', () => {
      if (isDhs) imp.holes = Math.max(2, imp.holes - 1);
      else if (imp.type === 'lcp_straight' || imp.type === 'plate_clavicle') imp.holes = Math.max(4, imp.holes - 1);
      else if (isPlate) imp.holes = Math.max(3, imp.holes - 1);
      else if (isScrew) imp.lengthMm = Math.max(12, imp.lengthMm - 2);
      else if (isFixator) imp.lengthMm = Math.max(120, imp.lengthMm - 20);
      else imp.lengthMm = Math.max(170, imp.lengthMm - 10);
      this._syncImplantScrews(imp);
      this._syncToolbar();
      this.onChange();
    });
    this.bodyEl.querySelector('#tp-imp-plus')?.addEventListener('click', () => {
      if (isDhs) imp.holes = Math.min(8, imp.holes + 1);
      else if (imp.type === 'lcp_straight' || imp.type === 'plate_clavicle') imp.holes = Math.min(16, imp.holes + 1);
      else if (isPlate) imp.holes = Math.min(12, imp.holes + 1);
      else if (isScrew) imp.lengthMm = Math.min(130, imp.lengthMm + 2);
      else if (isFixator) imp.lengthMm = Math.min(420, imp.lengthMm + 20);
      else imp.lengthMm = Math.min(460, imp.lengthMm + 10);
      this._syncImplantScrews(imp);
      this._syncToolbar();
      this.onChange();
    });
    this.bodyEl.querySelector('#tp-imp-pins-m')?.addEventListener('click', () => {
      imp.pinCount = Math.max(2, (imp.pinCount || 4) - 1);
      this._syncImplantScrews(imp);
      this._syncToolbar();
      this.onChange();
    });
    this.bodyEl.querySelector('#tp-imp-pins-p')?.addEventListener('click', () => {
      imp.pinCount = Math.min(8, (imp.pinCount || 4) + 1);
      this._syncImplantScrews(imp);
      this._syncToolbar();
      this.onChange();
    });
    this.bodyEl.querySelector('#tp-imp-sys')?.addEventListener('click', () => {
      if (isPlate) imp.system = PLATE_SYSTEMS[(PLATE_SYSTEMS.findIndex((s) => s.system === imp.system) + 1) % PLATE_SYSTEMS.length].system;
      else if (isScrew) imp.diameterMm = SCREW_DIAMETERS[(SCREW_DIAMETERS.indexOf(imp.diameterMm) + 1) % SCREW_DIAMETERS.length];
      else if (isFixator) imp.pinDiameterMm = FIXATOR_PIN_DIAMETERS[(FIXATOR_PIN_DIAMETERS.indexOf(imp.pinDiameterMm) + 1) % FIXATOR_PIN_DIAMETERS.length];
      else imp.diameterMm = NAIL_DIAMETERS[(NAIL_DIAMETERS.indexOf(imp.diameterMm) + 1) % NAIL_DIAMETERS.length];
      this._syncImplantScrews(imp);
      this._syncToolbar();
      this.onChange();
    });
    this.bodyEl.querySelector('#tp-imp-ceph')?.addEventListener('click', () => {
      imp.cephalicCount = imp.cephalicCount === 2 ? 1 : 2;
      this._syncImplantScrews(imp);
      this._syncToolbar();
      this.onChange();
    });
    this.bodyEl.querySelector('#tp-imp-screws')?.addEventListener('click', () => {
      imp.showScrews = !imp.showScrews;
      if (!imp.showScrews) this.selectedScrewId = null;
      this._syncToolbar();
      this.onChange();
    });

    // Mapa interactivo de orificios/tornillos
    this.bodyEl.querySelectorAll('[data-hole-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sc = (imp.screws || []).find((s) => s.id === btn.dataset.holeId);
        if (!sc) return;
        if (!imp.showScrews) imp.showScrews = true;

        if (!sc.active) {
          sc.active = true;
          this.selectedScrewId = sc.id;
        } else if (this.selectedScrewId === sc.id) {
          sc.active = false;
          this.selectedScrewId = null;
        } else {
          this.selectedScrewId = sc.id;
        }
        this._syncToolbar();
        this.onChange();
      });
    });

    this.bodyEl.querySelectorAll('[data-sc-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const preset = btn.dataset.scPreset;
        if (!imp.showScrews && preset !== 'none') imp.showScrews = true;
        applyScrewPreset(imp.screws, preset);
        if (this.selectedScrewId) {
          const cur = (imp.screws || []).find((s) => s.id === this.selectedScrewId);
          if (!cur || !cur.active) this.selectedScrewId = null;
        }
        this._syncToolbar();
        this.onChange();
      });
    });

    if (activeScrew) {
      this.bodyEl.querySelector('#tp-sc-lock-toggle')?.addEventListener('click', () => {
        const nextType = activeScrew.lockType === 'cortical' ? 'locking' : 'cortical';
        activeScrew.lockType = nextType;
        const maxAng = getScrewMaxAngleDeg(activeScrew);
        activeScrew.angleOffsetDeg = clamp(activeScrew.angleOffsetDeg || 0, -maxAng, maxAng);
        if (!activeScrew.customColor) {
          activeScrew.color = nextType === 'cortical' ? '#ff6a00' : '#ffee00';
        }
        this._syncToolbar();
        this.onStatus(
          nextType === 'cortical'
            ? `${activeScrew.label}: cambiado a Cortical (angulación libre ±${maxAng}°).`
            : `${activeScrew.label}: cambiado a Bloqueado (cabeza roscada LCP).`
        );
        this.onChange();
      });
      this.bodyEl.querySelector('#tp-sc-minus')?.addEventListener('click', () => {
        activeScrew.lengthMm = Math.max(activeScrew.minLenMm, activeScrew.lengthMm - 2);
        this._updateScrewStatText(activeScrew, imp);
        this.onChange();
      });
      this.bodyEl.querySelector('#tp-sc-plus')?.addEventListener('click', () => {
        activeScrew.lengthMm = Math.min(activeScrew.maxLenMm, activeScrew.lengthMm + 2);
        this._updateScrewStatText(activeScrew, imp);
        this.onChange();
      });
      this.bodyEl.querySelector('#tp-sc-zero')?.addEventListener('click', () => {
        activeScrew.angleOffsetDeg = 0;
        this._updateScrewStatText(activeScrew, imp);
        this.onChange();
      });
      this.bodyEl.querySelector('#tp-sc-off')?.addEventListener('click', () => {
        activeScrew.active = false;
        this.selectedScrewId = null;
        this._syncToolbar();
        this.onChange();
      });
      this.bodyEl.querySelector('#tp-sc-done')?.addEventListener('click', () => {
        this.selectedScrewId = null;
        this._syncToolbar();
        this.onChange();
      });
      this.bodyEl.querySelectorAll('[data-sc-color]').forEach((btn) => {
        btn.addEventListener('click', () => {
          activeScrew.color = btn.dataset.scColor;
          activeScrew.customColor = true;
          this._syncToolbar();
          this.onChange();
        });
      });
      this.bodyEl.querySelector('#tp-sc-color-picker')?.addEventListener('input', (e) => {
        activeScrew.color = e.target.value;
        activeScrew.customColor = true;
        this.onChange();
      });
      this.bodyEl.querySelector('#tp-sc-color-all')?.addEventListener('click', () => {
        const col = activeScrew.color || '#ffee00';
        (imp.screws || []).forEach((s) => {
          s.color = col;
          s.customColor = true;
        });
        this._syncToolbar();
        this.onStatus('Color aplicado a todos los tornillos del implante.');
        this.onChange();
      });
    }
  }

  _bindCommonEvents(imp) {
    this.bodyEl.querySelectorAll('input[data-range]').forEach((inp) => {
      inp.addEventListener('input', () => {
        const prop = inp.dataset.range;
        const val = parseFloat(inp.value);
        imp[prop] = val;
        const lbl = this.bodyEl.querySelector(`[data-val="${prop}"]`);
        if (lbl) lbl.textContent = prop === 'widthMm' ? `${Math.round(val)}mm` : `${Math.round(val * 100)}%`;
        this._updateStatText(imp);
        const sc = this.getSelectedScrew(imp);
        if (sc) this._updateScrewStatText(sc, imp);
        this.onChange();
      });
    });
    this.bodyEl.querySelectorAll('[data-color]').forEach((btn) => {
      btn.addEventListener('click', () => {
        imp.color = btn.dataset.color;
        this._syncToolbar();
        this.onChange();
      });
    });
    this.bodyEl.querySelector('[data-color-picker]')?.addEventListener('input', (e) => {
      imp.color = e.target.value;
      this.onChange();
    });
    this.bodyEl.querySelector('#tp-imp-reduce')?.addEventListener('click', () => this.onReduceToImplant?.(imp));
    this.bodyEl.querySelector('#tp-imp-rot-l')?.addEventListener('click', () => {
      imp.rotation = (imp.rotation || 0) - 1 * RAD;
      imp.angleRad = imp.rotation;
      this._updateStatText(imp);
      this.onChange();
    });
    this.bodyEl.querySelector('#tp-imp-rot-r')?.addEventListener('click', () => {
      imp.rotation = (imp.rotation || 0) + 1 * RAD;
      imp.angleRad = imp.rotation;
      this._updateStatText(imp);
      this.onChange();
    });
    this.bodyEl.querySelector('#tp-imp-flip')?.addEventListener('click', () => {
      imp.flipped = imp.flipped === -1 ? 1 : -1;
      this._syncToolbar();
      this.onChange();
    });
    this.bodyEl.querySelector('#tp-imp-alpha')?.addEventListener('click', () => {
      imp.opacity = imp.opacity < 0.7 ? 0.88 : 0.45;
      this._syncToolbar();
      this.onChange();
    });
    this.bodyEl.querySelector('#tp-imp-dup')?.addEventListener('click', () => this.duplicateSelected());
  }

  /* ============================================================
     RENDERIZADO PRINCIPAL
     ============================================================ */

  _drawScrewLengthBadges(ctx, imp, engine, pxPerMm) {
    if (!this.options.showScrewLabels || !imp.screws?.length) return;
    const isDrag = this.dragState?.mode === 'screw_tip';
    const scaleFactor = imp.sizeScale || 1.0;

    imp.screws.forEach((screw) => {
      if (!screw.active || !shouldRenderScrew(imp, screw) || !isScrewVisibleInView(screw, imp.viewMode)) return;
      const isSel = screw.id === this.selectedScrewId;
      const isHov = screw.id === this.hoveredScrewId;
      const isAct = isDrag && this.dragState.screwId === screw.id;

      const { start, tip } = getScrewEndpointsLocal(screw);
      const sImg = this._localMmToImg(imp, start, pxPerMm);
      const tImg = this._localMmToImg(imp, tip, pxPerMm);
      const sScr = engine.imageToScreen(sImg.x, sImg.y);
      const tScr = engine.imageToScreen(tImg.x, tImg.y);
      const vLen = Math.hypot(tScr.x - sScr.x, tScr.y - sScr.y) || 1;
      const pad = isSel || isHov || isAct ? 22 : 16;
      const cx = tScr.x + ((tScr.x - sScr.x) / vLen) * pad;
      const cy = tScr.y + ((tScr.y - sScr.y) / vLen) * pad;

      const label = isSel || isAct ? this._formatLength(screw.lengthMm * scaleFactor) : this._formatLength(screw.lengthMm * scaleFactor, true);
      ctx.save();
      ctx.font = '700 10px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      const bw = ctx.measureText(label).width + 8;
      const bh = 15;
      drawPillRect(ctx, cx - bw / 2, cy - bh / 2, bw, bh, 4);
      ctx.fillStyle = 'rgba(9, 13, 20, 0.9)';
      ctx.fill();
      ctx.strokeStyle = isSel || isAct ? '#00e5ff' : screw.color || 'rgba(148, 163, 184, 0.5)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = isSel || isAct ? '#7dd3fc' : '#f8fafc';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, cx, cy + 0.5);
      ctx.restore();
    });
  }

  _drawScaleHandle(ctx, anchorScr, handleScr, imp) {
    const isDraggingThis =
      this.dragState && this.dragState.mode === 'scale' && this.dragState.implantId === imp.id;
    const isActive = isDraggingThis || this.hoverZone === 'scale';

    ctx.save();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(anchorScr.x, anchorScr.y);
    ctx.lineTo(handleScr.x, handleScr.y);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = isActive ? '#7dd3fc' : '#0ea5e9';
    ctx.strokeStyle = '#031521';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(handleScr.x, handleScr.y, isActive ? 11.5 : 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#031521';
    ctx.font = '800 12px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('⤢', handleScr.x, handleScr.y + 0.5);

    if (isDraggingThis) {
      const pctText = `${Math.round((imp.sizeScale || 1) * 100)}%`;
      ctx.font = '800 11px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      const bw = ctx.measureText(pctText).width + 12;
      const bh = 18;
      const px = handleScr.x + 16;
      const py = handleScr.y - bh / 2;
      drawPillRect(ctx, px, py, bw, bh, 5);
      ctx.fillStyle = 'rgba(9, 13, 20, 0.92)';
      ctx.fill();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = '#e0f2fe';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(pctText, px + bw / 2, py + bh / 2 + 0.5);
    }
    ctx.restore();
  }

  _getImageToScreenMatrix(engine) {
    const o = engine.imageToScreen(0, 0);
    const ux = engine.imageToScreen(1, 0);
    const uy = engine.imageToScreen(0, 1);
    return { a: ux.x - o.x, b: ux.y - o.y, c: uy.x - o.x, d: uy.y - o.y, e: o.x, f: o.y };
  }

  draw(ctx, engine, calibration = null) {
    this.lastEngine = engine;
    this.lastCalibration = calibration;
    if (this.implants.length === 0) return;

    const mat = this._getImageToScreenMatrix(engine);
    const screenScale = Math.max(0.15, engine.scale || 1);

    for (const imp of this.implants) {
      const isSel = imp.id === this.selectedId;

      if (isAdvancedTraumaType(imp.type)) {
        imp.angleRad = imp.rotation || 0;
        drawAdvancedTraumaImplant(ctx, engine, calibration, imp, {
          isSelected: isSel,
          isHovered: isSel && Boolean(this.hoverZone)
        });
        if (isSel) {
          const { anchorScr, handleScr } = this._getAdvScaleHandleScreenPt(imp, engine, calibration);
          this._drawScaleHandle(ctx, anchorScr, handleScr, imp);
        }
        continue;
      }

      const pxPerMm = this._getEffectivePxPerMm(imp, engine, calibration);
      const wScale = Number(imp.widthScale || 1.0);
      const lScale = Number(imp.lengthScale || 1.0);
      const strokeMm = 1.25 / (pxPerMm * screenScale * Math.sqrt(wScale * lScale));
      const { widthMm, lengthMm, dims } = this._getEffectiveBoundsMm(imp);

      ctx.save();
      ctx.transform(mat.a, mat.b, mat.c, mat.d, mat.e, mat.f);
      ctx.translate(imp.x, imp.y);
      ctx.rotate(imp.rotation);
      ctx.scale(pxPerMm * imp.flipped * wScale, pxPerMm * lScale);
      ctx.globalAlpha = imp.opacity;

      drawImplantGeometry(ctx, imp, dims, strokeMm);
      drawImplantScrews(ctx, imp, strokeMm, {
        selectedScrewId: isSel ? this.selectedScrewId : null,
        hoveredScrewId: isSel ? this.hoveredScrewId : null,
        isImplantSelected: isSel
      });

      if (isSel) {
        ctx.globalAlpha = 0.85;
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = strokeMm * 1.05;
        ctx.setLineDash([strokeMm * 4, strokeMm * 3]);
        const pad = strokeMm * 4;
        ctx.strokeRect(-widthMm / 2 - pad, -lengthMm / 2 - pad, widthMm + pad * 2, lengthMm + pad * 2);
        ctx.setLineDash([]);
      }
      ctx.restore();

      if (isSel) {
        this._drawScrewLengthBadges(ctx, imp, engine, pxPerMm);
        const cScr = engine.imageToScreen(imp.x, imp.y);
        const rImg = this._getRotateHandleImgPt(imp, engine, calibration);
        const rScr = engine.imageToScreen(rImg.x, rImg.y);

        ctx.save();
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(cScr.x, cScr.y);
        ctx.lineTo(rScr.x, rScr.y);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = this.hoverZone === 'rotate' ? '#fcd34d' : '#f59e0b';
        ctx.strokeStyle = '#031521';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(rScr.x, rScr.y, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#031521';
        ctx.font = '800 12px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('↻', rScr.x, rScr.y + 0.5);
        ctx.restore();

        const sAnchorImg = this._getScaleAnchorImgPt(imp, engine, calibration);
        const sHandleImg = this._getScaleHandleImgPt(imp, engine, calibration);
        this._drawScaleHandle(
          ctx,
          engine.imageToScreen(sAnchorImg.x, sAnchorImg.y),
          engine.imageToScreen(sHandleImg.x, sHandleImg.y),
          imp
        );
      }
    }
  }
}
