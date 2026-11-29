/**
 * TraumaPlan — Motor Quirúrgico 3: Gestor Interactivo de Osteosíntesis (Frente y Perfil)
 * Conecta screwConfig.js + implantCatalog.js + specialImplants.js para permitir:
 * - Regulación proporcional de tamaño (35%–250%) de cualquier implante + sus tornillos
 * - Placas estándar/especiales (LCP, T, L, DVR, PHILOS, LISS, Clavícula S, Gancho, DHS 135°),
 *   Obenque (Agujas K / Tornillos canulados), Tornillos, Clavos y Fijador Externo
 * - Calibración individual de cada tornillo/bloqueo/pin arrastrando su punta hasta la cortical
 * - Soporte automático de unidades mm / cm según la calibración activa
 */

import { DEG, RAD, distance } from '../core/geometry.js';
import {
  buildImplantScrews,
  getScrewEndpointsLocal,
  updateScrewFromTipLocal,
  isScrewVisibleInView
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

const IMPLANT_STYLES = `
  .tp-imp-bar {
    position: absolute;
    top: 10px;
    left: 50%;
    transform: translateX(-50%);
    z-index: 27;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 5px;
    max-width: calc(100% - 140px);
    padding: 6px 10px;
    background: rgba(15, 23, 36, 0.96);
    border: 1px solid #f59e0b;
    border-radius: 12px;
    box-shadow: 0 14px 32px rgba(0, 0, 0, 0.68);
    backdrop-filter: blur(8px);
    user-select: none;
  }

  .tp-imp-bar.hidden {
    display: none;
  }

  .tp-imp-row {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    justify-content: center;
    gap: 5px;
    width: 100%;
  }

  .tp-imp-screw-row {
    padding-top: 5px;
    border-top: 1px solid rgba(56, 189, 248, 0.28);
  }

  .tp-imp-scale-wrap {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 2px 6px;
    background: #090d14;
    border: 1px solid #253349;
    border-radius: 7px;
  }

  .tp-imp-scale-label {
    font-size: 10.5px;
    font-weight: 700;
    color: #94a3b8;
    white-space: nowrap;
  }

  .tp-imp-scale-slider {
    width: 78px;
    accent-color: #38bdf8;
    cursor: pointer;
    margin: 0;
  }

  .tp-imp-stat {
    font-size: 11.5px;
    font-weight: 700;
    color: #f8fafc;
    padding: 2px 7px;
    border-radius: 6px;
    background: #090d14;
    border: 1px solid #253349;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  .tp-imp-stat strong {
    color: #fbbf24;
  }

  .tp-imp-stat.screw-stat strong {
    color: #38bdf8;
  }

  .tp-imp-stat .uncalib {
    color: #f87171;
    font-weight: 600;
    margin-left: 4px;
  }

  .tp-imp-btn {
    border: 1px solid #364b6b;
    background: #182233;
    color: #f1f5f9;
    border-radius: 6px;
    padding: 4px 8px;
    font-size: 11.5px;
    font-weight: 600;
    cursor: pointer;
    white-space: nowrap;
    transition: background-color 0.14s ease, border-color 0.14s ease;
  }

  .tp-imp-btn.xs {
    padding: 2px 6px;
    font-size: 11px;
  }

  .tp-imp-btn:hover {
    background: #24344d;
    border-color: #fbbf24;
  }

  .tp-imp-btn.active {
    background: rgba(245, 158, 11, 0.22);
    border-color: #f59e0b;
    color: #fde68a;
  }

  .tp-imp-btn.view-btn {
    background: rgba(14, 165, 233, 0.2);
    border-color: #38bdf8;
    color: #bae6fd;
  }

  .tp-imp-btn.view-btn:hover {
    background: rgba(14, 165, 233, 0.34);
  }

  .tp-imp-btn.reduce-btn {
    background: rgba(16, 185, 129, 0.2);
    border-color: #10b981;
    color: #6ee7b7;
  }

  .tp-imp-btn.reduce-btn:hover {
    background: rgba(16, 185, 129, 0.34);
  }

  .tp-imp-btn.danger {
    background: rgba(239, 68, 68, 0.14);
    border-color: rgba(239, 68, 68, 0.45);
    color: #fca5a5;
  }

  .tp-imp-btn.danger:hover {
    background: rgba(239, 68, 68, 0.28);
    color: #ffffff;
  }

  @media (max-width: 640px) {
    .tp-imp-bar {
      left: calc(50% + 26px);
      max-width: calc(100% - 76px);
      padding: 5px 7px;
      gap: 4px;
    }

    .tp-imp-row {
      gap: 4px;
    }

    .tp-imp-btn {
      padding: 4px 6px;
      font-size: 11px;
    }

    .tp-imp-scale-slider {
      width: 62px;
    }

    .tp-imp-stat {
      font-size: 10.5px;
    }
  }
`;

const PLATE_TYPES = new Set([
  'lcp_straight',
  'lcp_t',
  'lcp_l',
  'plate_dvr',
  'plate_philos',
  'plate_liss',
  'plate_clavicle',
  'plate_hook',
  'plate_dhs'
]);

const NAIL_TYPES = new Set([
  'nail_tibia',
  'nail_femur_std',
  'nail_cephalomedullary'
]);

const MIN_SIZE_SCALE = 0.35;
const MAX_SIZE_SCALE = 2.5;

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function normalizeLegacyType(type) {
  if (type === 'screw') return 'screw_cortical';
  if (type === 'im_nail') return 'nail_tibia';
  return type;
}

function normalizeDeg180(deg) {
  let d = ((deg + 180) % 360 + 360) % 360 - 180;
  if (Math.abs(d) < 0.05) d = 0;
  return d;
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

    this.options = {
      defaultOpacity: 0.78,
      showScrewLabels: true
    };

    // dragState: { mode: 'translate' | 'rotate' | 'screw_tip', implantId, screwId?, ... }
    this.dragState = null;
    this.hoverZone = null; // 'body' | 'rotate' | 'screw_tip' | 'screw_hole' | null
    this.hoveredScrewId = null;

    this.lastEngine = null;
    this.lastCalibration = null;

    this._injectStyles();
    this._buildToolbar();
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
    this.toolbarEl.className = 'tp-imp-bar hidden';
    this.toolbarEl.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.stageEl.appendChild(this.toolbarEl);
  }

  /* ============================================================
     FORMATEO DE LONGITUDES (mm / cm) Y ESCALA PROPORCIONAL
     ============================================================ */

  _getUnit() {
    return this.lastCalibration?.unit === 'cm' ? 'cm' : 'mm';
  }

  _formatLength(mmVal, compact = false) {
    const unit = this._getUnit();
    if (unit === 'cm') {
      const cm = (mmVal / 10).toFixed(1);
      return compact ? `${cm} cm` : `${cm} cm`;
    }
    const mm = Math.round(mmVal);
    return compact ? `${mm}` : `${mm} mm`;
  }

  _syncImplantScrews(imp) {
    const dims = getImplantDimensionsMm(imp);
    imp.screws = buildImplantScrews(imp, dims, imp.screws || []);
    if (
      imp.id === this.selectedId &&
      this.selectedScrewId &&
      !imp.screws.some((s) => s.id === this.selectedScrewId)
    ) {
      this.selectedScrewId = null;
    }
  }

  _getPxPerMm(engine, calibration) {
    if (calibration && calibration.isCalibrated() && calibration.pixelsPerMm > 0) {
      return calibration.pixelsPerMm;
    }
    const img = engine?.image || engine?.img;
    if (img) {
      return Math.max(1.4, Math.min(img.width, img.height) / 180);
    }
    return 3.5;
  }

  _getEffectivePxPerMm(imp, engine, calibration) {
    const base = this._getPxPerMm(engine, calibration);
    const scaleFactor = clamp(imp?.sizeScale || 1.0, MIN_SIZE_SCALE, MAX_SIZE_SCALE);
    return base * scaleFactor;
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
    if (img) {
      return { x: img.width / 2, y: img.height / 2 };
    }
    return { x: 200, y: 200 };
  }

  _getRotateHandleImgPt(imp, engine, calibration) {
    const pxPerMm = this._getEffectivePxPerMm(imp, engine, calibration);
    const { lengthMm } = this._getEffectiveBoundsMm(imp);
    const scale = Math.max(0.15, engine.scale || 1);
    const offsetPx = (lengthMm / 2) * pxPerMm + 28 / scale;

    const dx = Math.sin(imp.rotation) * offsetPx;
    const dy = -Math.cos(imp.rotation) * offsetPx;
    return {
      x: imp.x + dx,
      y: imp.y + dy
    };
  }

  _imgToLocalMm(imp, imgPt, pxPerMm) {
    const dx = imgPt.x - imp.x;
    const dy = imgPt.y - imp.y;
    const cos = Math.cos(-imp.rotation);
    const sin = Math.sin(-imp.rotation);
    const rx = (dx * cos - dy * sin) / pxPerMm;
    const ry = (dx * sin + dy * cos) / pxPerMm;
    return {
      x: rx * imp.flipped,
      y: ry
    };
  }

  _localMmToImg(imp, localPt, pxPerMm) {
    const lx = localPt.x * imp.flipped * pxPerMm;
    const ly = localPt.y * pxPerMm;
    const cos = Math.cos(imp.rotation);
    const sin = Math.sin(imp.rotation);
    return {
      x: imp.x + (lx * cos - ly * sin),
      y: imp.y + (lx * sin + ly * cos)
    };
  }

  /* ============================================================
     CREACIÓN, DUPLICACIÓN Y SERIALIZACIÓN (PARA PERFILES / .TRAUMA)
     ============================================================ */

  addImplant(rawType, engine, calibration) {
    this.lastEngine = engine;
    this.lastCalibration = calibration;

    const type = normalizeLegacyType(rawType);
    const defaults = createImplantDefaults(type);
    const center = this._getCenterImgPos(engine);
    const jitter = (this.implants.length % 5) * 12;

    const imp = {
      id: this.nextId++,
      ...defaults,
      opacity: this.options.defaultOpacity,
      sizeScale: 1.0,
      showScrews: NAIL_TYPES.has(type) || type === 'plate_dhs',
      screws: [],
      x: center.x + jitter,
      y: center.y + jitter
    };

    this._syncImplantScrews(imp);

    this.implants.push(imp);
    this.selectedId = imp.id;
    this.selectedScrewId = null;
    this._syncToolbar();

    const calibNote =
      calibration && calibration.isCalibrated()
        ? `a escala real (${this._getUnit()})`
        : '(escala aproximada — calibre la Rx o regule "Tamaño" arriba)';

    let hint = 'Use "Tamaño" para regular la escala o arrastre la punta de cada tornillo.';
    if (type === 'tension_band') {
      hint = 'Use "Agujas K / Tornillos" y "Vista: AP/Perfil" para adaptar el obenque a patela u olécranon.';
    } else if (type === 'plate_clavicle' || type === 'plate_hook') {
      hint = 'Use "Espejo" para alternar Der./Izq. y "Vista" para ver la placa de perfil con tornillos.';
    } else if (type === 'plate_dhs') {
      hint = 'Arrastre la punta del tornillo deslizante DHS (135°) hasta el hueso subcondral y use "Espejo" para cadera izq./der.';
    } else if (PLATE_TYPES.has(type)) {
      hint = 'Use "Tamaño" para ajustar escala o "Vista: Frente/Perfil" para calibrar cada tornillo.';
    }

    this.onStatus(`Plantilla insertada ${calibNote}. ${hint}`);
    this.onChange();
    return imp;
  }

  duplicateSelected() {
    const src = this.getSelected();
    if (!src) return null;

    const pxPerMm = this._getEffectivePxPerMm(src, this.lastEngine, this.lastCalibration);
    const offsetPx = 14 * pxPerMm;
    const copy = {
      ...src,
      id: this.nextId++,
      sizeScale: src.sizeScale || 1.0,
      screws: (src.screws || []).map((s) => ({ ...s })),
      x: src.x + offsetPx,
      y: src.y + offsetPx
    };

    this.implants.push(copy);
    this.selectedId = copy.id;
    this.selectedScrewId = null;
    this._syncToolbar();
    this.onStatus('Plantilla duplicada (ideal para doble placa o múltiples tornillos).');
    this.onChange();
    return copy;
  }

  exportData() {
    return this.implants.map((imp) => ({
      ...imp,
      sizeScale: imp.sizeScale || 1.0,
      screws: (imp.screws || []).map((s) => ({ ...s }))
    }));
  }

  importData(list = []) {
    this.clearAll();
    if (!Array.isArray(list)) return;

    let maxId = 0;
    list.forEach((raw) => {
      if (!raw || !raw.type) return;
      const type = normalizeLegacyType(raw.type);
      const defaults = createImplantDefaults(type);
      const imp = {
        ...defaults,
        ...raw,
        type,
        id: raw.id || this.nextId++,
        sizeScale: clamp(raw.sizeScale || 1.0, MIN_SIZE_SCALE, MAX_SIZE_SCALE),
        screws: Array.isArray(raw.screws) ? raw.screws.map((s) => ({ ...s })) : []
      };
      this._syncImplantScrews(imp);
      this.implants.push(imp);
      if (imp.id > maxId) maxId = imp.id;
    });

    this.nextId = Math.max(this.nextId, maxId + 1);
    this._syncToolbar();
  }

  /**
   * Genera un resumen textual estructurado de cada implante para informes clínicos.
   */
  getClinicalSummaryList() {
    return this.implants.map((imp) => {
      const dims = getImplantDimensionsMm(imp);
      const scale = imp.sizeScale || 1.0;
      const effLen = dims.lengthMm * scale;
      const lenStr = this._formatLength(effLen);
      const side = imp.flipped === -1 ? 'Izq.' : 'Der.';
      const activeScrews = (imp.screws || []).filter((s) => s.active && shouldRenderScrew(imp, s));
      const screwSummary = activeScrews.length
        ? activeScrews
            .map((s) => `${s.label}: Ø${s.diameterMm}×${this._formatLength(s.lengthMm * scale)}`)
            .join('; ')
        : '';

      const names = {
        lcp_straight: `Placa Recta LCP ${imp.system} mm (${imp.holes} orif., ${lenStr})`,
        lcp_t: `Placa en T LCP ${imp.system} mm (4+${imp.holes} orif., ${lenStr})`,
        lcp_l: `Placa en L LCP ${imp.system} mm (3+${imp.holes} orif., ${lenStr})`,
        plate_dvr: `Placa Volar DVR ${imp.system} mm (7+${imp.holes} orif., ${lenStr})`,
        plate_philos: `Placa PHILOS ${imp.system} mm (${imp.holes} diáf., ${lenStr})`,
        plate_liss: `Placa Condilar/LISS ${imp.system} mm (${imp.holes} diáf., ${lenStr})`,
        plate_clavicle: `Placa Anatómica Clavícula ${side} ${imp.system} mm (${imp.holes} orif., ${lenStr})`,
        plate_hook: `Placa Gancho Clavicular ${side} ${imp.system} mm (${imp.holes} orif., ${lenStr})`,
        plate_dhs: `Sistema DHS 135° (${imp.holes} orif., ${lenStr})`,
        tension_band: `Banda de Tensión / Obenque (${imp.obenqueMode === 'screw' ? 'Tornillos canulados' : 'Agujas K'} + alambre en 8, ${lenStr})`,
        screw_cortical: `Tornillo Cortical Ø${imp.diameterMm} mm × ${lenStr}`,
        screw_cancellous_partial: `Tornillo Esponjoso Rosca Parcial Ø${imp.diameterMm} mm × ${lenStr}`,
        screw_cancellous_full: `Tornillo Esponjoso Rosca Completa Ø${imp.diameterMm} mm × ${lenStr}`,
        nail_tibia: `Clavo Endomedular de Tibia Ø${imp.diameterMm} mm × ${lenStr}`,
        nail_femur_std: `Clavo Femoral Estándar Ø${imp.diameterMm} mm × ${lenStr} (${imp.showScrews ? 'Bloqueado' : '1ª Gen'})`,
        nail_cephalomedullary: `Clavo Cefalomedular Ø${imp.diameterMm} mm × ${lenStr} (${imp.cephalicCount || 1} cef.)`,
        ext_fixator: `Fijador Externo Monolateral (${imp.pinCount} pines Ø${imp.pinDiameterMm} mm, barra ${lenStr})`
      };

      return {
        title: names[imp.type] || `Implante (${lenStr})`,
        view: this._getViewLabel(imp),
        screwsDetail: screwSummary
      };
    });
  }

  getSelected() {
    if (this.selectedId === null) return null;
    return this.implants.find((item) => item.id === this.selectedId) || null;
  }

  getSelectedScrew(imp = this.getSelected()) {
    if (!imp || !this.selectedScrewId || !imp.screws) return null;
    return imp.screws.find((s) => s.id === this.selectedScrewId) || null;
  }

  hasSelection() {
    return this.selectedId !== null;
  }

  isDragging() {
    return Boolean(this.dragState);
  }

  getCount() {
    return this.implants.length;
  }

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
    if (this.selectedId !== null) {
      this._syncToolbar();
    }
  }

  /* ============================================================
     HIT-TESTING DE TORNILLOS INDIVIDUALES Y CUERPO DEL IMPLANTE
     ============================================================ */

  _hitTestSelectedScrews(imp, screenPt, engine, calibration, pointerType) {
    if (!imp || !imp.screws || imp.screws.length === 0) return null;

    const pxPerMm = this._getEffectivePxPerMm(imp, engine, calibration);
    const tipTol = pointerType === 'touch' ? 22 : 13;
    const holeTol = pointerType === 'touch' ? 18 : 11;

    let closestTip = null;
    let bestTipDist = Infinity;

    for (const screw of imp.screws) {
      if (!screw.active) continue;
      if (!shouldRenderScrew(imp, screw)) continue;
      if (!isScrewVisibleInView(screw, imp.viewMode)) continue;

      const { tip } = getScrewEndpointsLocal(screw);
      const tipImg = this._localMmToImg(imp, tip, pxPerMm);
      const tipScr = engine.imageToScreen(tipImg.x, tipImg.y);
      const d = distance(screenPt, tipScr);
      if (d <= tipTol && d < bestTipDist) {
        bestTipDist = d;
        closestTip = screw;
      }
    }

    if (closestTip) {
      return { kind: 'screw_tip', screw: closestTip };
    }

    for (const screw of imp.screws) {
      if (screw.active) continue;
      if (!shouldRenderScrew(imp, screw)) continue;
      if (!isScrewVisibleInView(screw, imp.viewMode)) continue;

      const origImg = this._localMmToImg(imp, { x: screw.originX, y: screw.originY }, pxPerMm);
      const origScr = engine.imageToScreen(origImg.x, origImg.y);
      if (distance(screenPt, origScr) <= holeTol) {
        return { kind: 'screw_hole', screw };
      }
    }

    return null;
  }

  _hitTestImplantBody(imp, imgPt, engine, calibration, pointerType) {
    const pxPerMm = this._getEffectivePxPerMm(imp, engine, calibration);
    const localMm = this._imgToLocalMm(imp, imgPt, pxPerMm);
    const { widthMm, lengthMm } = this._getEffectiveBoundsMm(imp);

    const scale = Math.max(0.15, engine.scale || 1);
    const extraScreenPx = pointerType === 'touch' ? 18 : 9;
    const padMm = extraScreenPx / (pxPerMm * scale);

    const halfW = widthMm / 2 + padMm;
    const halfL = lengthMm / 2 + padMm;

    return Math.abs(localMm.x) <= halfW && Math.abs(localMm.y) <= halfL;
  }

  tryStartDrag(screenPt, imgPt, engine, calibration, pointerType = 'mouse') {
    this.lastEngine = engine;
    this.lastCalibration = calibration;
    if (this.implants.length === 0) return false;

    const hitTol = pointerType === 'touch' ? 24 : 15;
    const selected = this.getSelected();

    if (selected) {
      const rotImg = this._getRotateHandleImgPt(selected, engine, calibration);
      const rotScr = engine.imageToScreen(rotImg.x, rotImg.y);
      if (distance(screenPt, rotScr) <= hitTol) {
        const startAngle = Math.atan2(imgPt.y - selected.y, imgPt.x - selected.x);
        this.dragState = {
          mode: 'rotate',
          implantId: selected.id,
          startAngle,
          initialRotation: selected.rotation,
          moved: false
        };
        this.onStatus('Rotando plantilla de osteosíntesis...');
        return true;
      }

      const screwHit = this._hitTestSelectedScrews(selected, screenPt, engine, calibration, pointerType);
      if (screwHit) {
        if (screwHit.kind === 'screw_tip') {
          this.selectedScrewId = screwHit.screw.id;
          this.dragState = {
            mode: 'screw_tip',
            implantId: selected.id,
            screwId: screwHit.screw.id,
            moved: false
          };
          this._syncToolbar();
          this.onStatus(`Calibrando ${screwHit.screw.label}: arrastre hasta la cortical opuesta.`);
          return true;
        }

        if (screwHit.kind === 'screw_hole') {
          screwHit.screw.active = true;
          this.selectedScrewId = screwHit.screw.id;
          this._syncToolbar();
          this.onStatus(`${screwHit.screw.label} activado (${this._formatLength(screwHit.screw.lengthMm * (selected.sizeScale || 1))}).`);
          return true;
        }
      }
    }

    for (let i = this.implants.length - 1; i >= 0; i--) {
      const imp = this.implants[i];
      if (this._hitTestImplantBody(imp, imgPt, engine, calibration, pointerType)) {
        const changedImplant = this.selectedId !== imp.id;
        this.selectedId = imp.id;
        if (changedImplant) {
          this.selectedScrewId = null;
        }
        this.dragState = {
          mode: 'translate',
          implantId: imp.id,
          startImgPt: { x: imgPt.x, y: imgPt.y },
          initialX: imp.x,
          initialY: imp.y,
          moved: false
        };
        this._syncToolbar();
        this.onStatus('Moviendo plantilla. Regule el tamaño arriba o arrastre la punta de cualquier tornillo.');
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
    const imp = this.implants.find((item) => item.id === this.dragState.implantId);
    if (!imp) return false;

    if (this.dragState.mode === 'translate') {
      imp.x = this.dragState.initialX + (imgPt.x - this.dragState.startImgPt.x);
      imp.y = this.dragState.initialY + (imgPt.y - this.dragState.startImgPt.y);
      this.dragState.moved = true;
    } else if (this.dragState.mode === 'rotate') {
      const curAngle = Math.atan2(imgPt.y - imp.y, imgPt.x - imp.x);
      imp.rotation = this.dragState.initialRotation + (curAngle - this.dragState.startAngle);
      this.dragState.moved = true;
      this._updateStatText(imp);
    } else if (this.dragState.mode === 'screw_tip') {
      const screw = (imp.screws || []).find((s) => s.id === this.dragState.screwId);
      if (!screw) return false;
      const pxPerMm = this._getEffectivePxPerMm(imp, this.lastEngine, this.lastCalibration);
      const localMm = this._imgToLocalMm(imp, imgPt, pxPerMm);
      updateScrewFromTipLocal(screw, localMm);
      this.dragState.moved = true;
      this._updateScrewStatText(screw, imp);
    }

    return true;
  }

  endDrag() {
    if (!this.dragState) return { moved: false, mode: null };
    const res = { moved: this.dragState.moved, mode: this.dragState.mode };
    if (this.dragState.mode === 'screw_tip') {
      const imp = this.getSelected();
      const screw = this.getSelectedScrew(imp);
      if (screw) {
        const effLenStr = this._formatLength(screw.lengthMm * (imp.sizeScale || 1));
        const angText =
          Math.abs(screw.angleOffsetDeg || 0) >= 0.5
            ? ` (${screw.angleOffsetDeg > 0 ? '+' : ''}${screw.angleOffsetDeg.toFixed(0)}°)`
            : '';
        this.onStatus(`${screw.label}: Ø${screw.diameterMm} × ${effLenStr}${angText}.`);
      }
    }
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

    const hitTol = pointerType === 'touch' ? 24 : 15;
    let nextZone = null;
    let nextScrewId = null;
    const selected = this.getSelected();

    if (selected) {
      const rotImg = this._getRotateHandleImgPt(selected, engine, calibration);
      const rotScr = engine.imageToScreen(rotImg.x, rotImg.y);
      if (distance(screenPt, rotScr) <= hitTol) {
        nextZone = 'rotate';
      } else {
        const screwHit = this._hitTestSelectedScrews(selected, screenPt, engine, calibration, pointerType);
        if (screwHit) {
          nextZone = screwHit.kind;
          nextScrewId = screwHit.screw.id;
        }
      }
    }

    if (!nextZone) {
      for (let i = this.implants.length - 1; i >= 0; i--) {
        if (this._hitTestImplantBody(this.implants[i], imgPt, engine, calibration, pointerType)) {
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
      return this.dragState.mode === 'screw_tip' ? 'crosshair' : 'grabbing';
    }
    if (this.hoverZone === 'screw_tip') return 'crosshair';
    if (this.hoverZone === 'screw_hole') return 'pointer';
    if (this.hoverZone === 'body') return 'move';
    if (this.hoverZone === 'rotate') return 'grab';
    return null;
  }

  /* ============================================================
     BARRA FLOTANTE PARAMÉTRICA (IMPLANTE + TAMAÑO + TORNILLO ACTIVO)
     ============================================================ */

  _getViewLabel(imp) {
    if (imp.type.startsWith('screw_')) {
      return imp.viewMode === 'profile' ? 'Axial' : 'Lateral';
    }
    if (imp.type === 'plate_clavicle' || imp.type === 'plate_hook') {
      return imp.viewMode === 'profile' ? 'AP/Perfil' : 'Superior';
    }
    if (NAIL_TYPES.has(imp.type) || imp.type === 'plate_dhs' || imp.type === 'tension_band') {
      return imp.viewMode === 'profile' ? 'Perfil' : 'AP';
    }
    return imp.viewMode === 'profile' ? 'Perfil' : 'Frente';
  }

  _formatSpecText(imp) {
    const dims = getImplantDimensionsMm(imp);
    const scaleFactor = imp.sizeScale || 1.0;
    const effLenStr = this._formatLength(dims.lengthMm * scaleFactor);
    const deg = normalizeDeg180(imp.rotation * DEG);
    const viewTag = this._getViewLabel(imp);
    const sideTag = imp.flipped === -1 ? 'Izq.' : 'Der.';
    const calibTag =
      this.lastCalibration && this.lastCalibration.isCalibrated()
        ? ''
        : `<span class="uncalib">(sin ${this._getUnit()})</span>`;

    switch (imp.type) {
      case 'lcp_straight':
        return `LCP <strong>${imp.system} mm</strong> · <strong>${imp.holes} orif.</strong> (${effLenStr}) · ${viewTag} · ${deg.toFixed(0)}°${calibTag}`;
      case 'lcp_t':
        return `LCP-T <strong>${imp.system} mm</strong> · <strong>4+${imp.holes} orif.</strong> (${effLenStr}) · ${viewTag}${calibTag}`;
      case 'lcp_l':
        return `LCP-L <strong>${imp.system} mm</strong> · <strong>3+${imp.holes} orif.</strong> (${effLenStr}) · ${viewTag}${calibTag}`;
      case 'plate_dvr':
        return `DVR <strong>${imp.system} mm</strong> · <strong>7+${imp.holes} orif.</strong> (${effLenStr}) · ${viewTag}${calibTag}`;
      case 'plate_philos':
        return `PHILOS <strong>${imp.system} mm</strong> · <strong>${imp.holes} diáf.</strong> (${effLenStr}) · ${viewTag}${calibTag}`;
      case 'plate_liss':
        return `LISS/Cond. <strong>${imp.system} mm</strong> · <strong>${imp.holes} diáf.</strong> (${effLenStr}) · ${viewTag}${calibTag}`;
      case 'plate_clavicle':
        return `Clavícula <strong>${sideTag}</strong> · <strong>${imp.holes} orif.</strong> (${effLenStr}) · ${viewTag}${calibTag}`;
      case 'plate_hook':
        return `Gancho <strong>${sideTag}</strong> · <strong>${imp.holes} orif.</strong> (${effLenStr}) · ${viewTag}${calibTag}`;
      case 'plate_dhs':
        return `DHS <strong>135°</strong> · <strong>${imp.holes} orif.</strong> (${effLenStr}) · ${viewTag}${calibTag}`;
      case 'tension_band':
        return `Obenque <strong>${imp.obenqueMode === 'screw' ? 'Tornillos' : 'Agujas K'}</strong> (${effLenStr}) · ${viewTag}${calibTag}`;
      case 'screw_cortical':
        return `Cortical <strong>Ø${imp.diameterMm} × ${effLenStr}</strong> · ${viewTag} · ${deg.toFixed(0)}°${calibTag}`;
      case 'screw_cancellous_partial':
        return `Esponj. Parcial <strong>Ø${imp.diameterMm} × ${effLenStr}</strong> · ${viewTag}${calibTag}`;
      case 'screw_cancellous_full':
        return `Esponj. Compl. <strong>Ø${imp.diameterMm} × ${effLenStr}</strong> · ${viewTag}${calibTag}`;
      case 'nail_tibia':
        return `Clavo Tibia <strong>Ø${imp.diameterMm} × ${effLenStr}</strong> · ${viewTag}${calibTag}`;
      case 'nail_femur_std':
        return `Clavo Fémur <strong>Ø${imp.diameterMm} × ${effLenStr}</strong> · ${imp.showScrews ? 'Bloq.' : '1ª Gen'} · ${viewTag}${calibTag}`;
      case 'nail_cephalomedullary':
        return `Cefalomed. <strong>Ø${imp.diameterMm} × ${effLenStr}</strong> · <strong>${imp.cephalicCount || 1} cef.</strong> · ${viewTag}${calibTag}`;
      case 'ext_fixator':
        return `Fijador Ext. <strong>${imp.pinCount} pines Ø${imp.pinDiameterMm}</strong> · ${effLenStr} · ${viewTag}${calibTag}`;
      default:
        return `Implante · ${viewTag}${calibTag}`;
    }
  }

  _formatScrewStatText(screw, imp) {
    const scaleFactor = imp?.sizeScale || 1.0;
    const effLenStr = this._formatLength(screw.lengthMm * scaleFactor);
    const ang = screw.angleOffsetDeg || 0;
    const angTag = Math.abs(ang) >= 0.5 ? ` · ${ang > 0 ? '+' : ''}${ang.toFixed(0)}°` : '';
    return `${screw.label}: <strong>Ø${screw.diameterMm} × ${effLenStr}</strong>${angTag}`;
  }

  _updateStatText(imp) {
    const el = this.toolbarEl.querySelector('#tp-imp-stat-val');
    if (el && imp) {
      el.innerHTML = this._formatSpecText(imp);
    }
  }

  _updateScrewStatText(screw, imp) {
    const el = this.toolbarEl.querySelector('#tp-screw-stat-val');
    if (el && screw) {
      el.innerHTML = this._formatScrewStatText(screw, imp);
    }
  }

  _updateScaleUI(imp) {
    const pct = Math.round((imp.sizeScale || 1.0) * 100);
    const slider = this.toolbarEl.querySelector('#tp-imp-scale-slider');
    const resetBtn = this.toolbarEl.querySelector('#tp-imp-scale-reset');
    if (slider) slider.value = pct;
    if (resetBtn) {
      resetBtn.textContent = `${pct}%`;
      resetBtn.classList.toggle('view-btn', pct !== 100);
    }
    this._updateStatText(imp);
    const activeScrew = this.getSelectedScrew(imp);
    if (activeScrew) {
      this._updateScrewStatText(activeScrew, imp);
    }
  }

  _syncToolbar() {
    const imp = this.getSelected();
    if (!imp) {
      this.toolbarEl.classList.add('hidden');
      this.toolbarEl.innerHTML = '';
      return;
    }

    const isPlate = PLATE_TYPES.has(imp.type);
    const isScrew = imp.type.startsWith('screw_');
    const isNail = NAIL_TYPES.has(imp.type);
    const isFixator = imp.type === 'ext_fixator';
    const isTension = imp.type === 'tension_band';
    const isDhs = imp.type === 'plate_dhs';
    const isClavicular = imp.type === 'plate_clavicle' || imp.type === 'plate_hook';
    const isTranslucent = imp.opacity < 0.7;
    const scalePct = Math.round((imp.sizeScale || 1.0) * 100);

    const viewBtnText = `Vista: ${this._getViewLabel(imp)}`;
    const primarySizeLabel = isPlate ? 'Orif.' : 'Long.';
    const showCaliberBtn = !isDhs && !isTension;
    const showScrewsToggle =
      (isPlate && !isDhs && imp.viewMode === 'profile') ||
      (isDhs && imp.viewMode === 'front') ||
      isNail;
    const screwsBtnLabel = isPlate ? 'Tornillos' : 'Bloqueos';
    const showReduceBtn = typeof this.onReduceToImplant === 'function' && (isPlate || isNail || isFixator);

    let activeScrew = this.getSelectedScrew(imp);
    if (
      activeScrew &&
      (!activeScrew.active ||
        !shouldRenderScrew(imp, activeScrew) ||
        !isScrewVisibleInView(activeScrew, imp.viewMode))
    ) {
      this.selectedScrewId = null;
      activeScrew = null;
    }

    const screwRowHtml = activeScrew
      ? `
        <div class="tp-imp-row tp-imp-screw-row">
          <span class="tp-imp-stat screw-stat" id="tp-screw-stat-val">${this._formatScrewStatText(activeScrew, imp)}</span>
          <button type="button" class="tp-imp-btn" id="tp-sc-minus" title="Acortar 2 mm">−2 mm</button>
          <button type="button" class="tp-imp-btn" id="tp-sc-plus" title="Alargar 2 mm">+2 mm</button>
          ${activeScrew.maxVarAngleDeg > 0 ? '<button type="button" class="tp-imp-btn" id="tp-sc-zero" title="Restablecer ángulo nominal">0° Nominal</button>' : ''}
          <button type="button" class="tp-imp-btn danger" id="tp-sc-off" title="Quitar tornillo de este orificio (toque el orificio para restaurar)">Quitar</button>
          <button type="button" class="tp-imp-btn" id="tp-sc-done" title="Cerrar ajuste de tornillo">✓</button>
        </div>
      `
      : '';

    this.toolbarEl.classList.remove('hidden');
    this.toolbarEl.innerHTML = `
      <div class="tp-imp-row">
        <span class="tp-imp-stat" id="tp-imp-stat-val">${this._formatSpecText(imp)}</span>
        <div class="tp-imp-scale-wrap" title="Regula proporcionalmente el tamaño del implante y todos sus tornillos">
          <span class="tp-imp-scale-label">Tamaño</span>
          <button type="button" class="tp-imp-btn xs" id="tp-imp-scale-m" title="Reducir tamaño 5%">−</button>
          <input type="range" id="tp-imp-scale-slider" class="tp-imp-scale-slider" min="35" max="250" step="5" value="${scalePct}" />
          <button type="button" class="tp-imp-btn xs" id="tp-imp-scale-p" title="Aumentar tamaño 5%">+</button>
          <button type="button" class="tp-imp-btn xs ${scalePct !== 100 ? 'view-btn' : ''}" id="tp-imp-scale-reset" title="Restablecer al 100% (escala calibrada)">${scalePct}%</button>
        </div>
        <button type="button" class="tp-imp-btn view-btn" id="tp-imp-view" title="Cambiar entre vista Frente (AP) y Perfil (canto/lateral)">${viewBtnText}</button>
        <button type="button" class="tp-imp-btn" id="tp-imp-minus" title="Reducir ${primarySizeLabel}">− ${primarySizeLabel}</button>
        <button type="button" class="tp-imp-btn" id="tp-imp-plus" title="Aumentar ${primarySizeLabel}">+ ${primarySizeLabel}</button>
        ${isFixator ? '<button type="button" class="tp-imp-btn" id="tp-imp-pins-m" title="Quitar pin de Schanz">− Pin</button><button type="button" class="tp-imp-btn" id="tp-imp-pins-p" title="Agregar pin de Schanz">+ Pin</button>' : ''}
        ${showCaliberBtn ? '<button type="button" class="tp-imp-btn" id="tp-imp-sys" title="Cambiar calibre / diámetro">Ø Calibre</button>' : ''}
        ${isTension ? `<button type="button" class="tp-imp-btn active" id="tp-imp-obenque" title="Alternar entre 2 Agujas de Kirschner y 2 Tornillos canulados">${imp.obenqueMode === 'screw' ? 'Tornillos' : 'Agujas K'}</button>` : ''}
        ${imp.type === 'nail_cephalomedullary' ? `<button type="button" class="tp-imp-btn active" id="tp-imp-ceph" title="Alternar 1 o 2 tornillos cefálicos">${imp.cephalicCount === 2 ? '2 Cefál.' : '1 Cefál.'}</button>` : ''}
        ${showScrewsToggle ? `<button type="button" class="tp-imp-btn ${imp.showScrews ? 'active' : ''}" id="tp-imp-screws" title="Mostrar u ocultar tornillos / bloqueos">${screwsBtnLabel}</button>` : ''}
        ${showReduceBtn ? '<button type="button" class="tp-imp-btn reduce-btn" id="tp-imp-reduce" title="Reducir y alinear un fragmento óseo directamente sobre este implante">🎯 Reducir al implante</button>' : ''}
        <button type="button" class="tp-imp-btn" id="tp-imp-rot-l" title="Rotar 1° antihorario">↶ 1°</button>
        <button type="button" class="tp-imp-btn" id="tp-imp-rot-r" title="Rotar 1° horario">1° ↷</button>
        ${!isScrew ? `<button type="button" class="tp-imp-btn" id="tp-imp-flip" title="Voltear izquierda/derecha (espejo)">${isClavicular ? `Lado: ${imp.flipped === -1 ? 'Izq.' : 'Der.'}` : 'Espejo'}</button>` : ''}
        <button type="button" class="tp-imp-btn ${isTranslucent ? 'active' : ''}" id="tp-imp-alpha" title="Alternar translucidez">Transp.</button>
        <button type="button" class="tp-imp-btn" id="tp-imp-dup" title="Duplicar plantilla">Duplicar</button>
        <button type="button" class="tp-imp-btn danger" id="tp-imp-del" title="Eliminar plantilla">Eliminar</button>
      </div>
      ${screwRowHtml}
    `;

    // Control de Tamaño Proporcional (implante + todos sus tornillos/bloqueos)
    const applyScale = (nextScale) => {
      imp.sizeScale = clamp(Math.round(nextScale * 100) / 100, MIN_SIZE_SCALE, MAX_SIZE_SCALE);
      this._updateScaleUI(imp);
      this.onChange();
    };

    this.toolbarEl.querySelector('#tp-imp-scale-slider')?.addEventListener('input', (e) => {
      applyScale(parseFloat(e.target.value) / 100);
    });

    this.toolbarEl.querySelector('#tp-imp-scale-m')?.addEventListener('click', () => {
      applyScale((imp.sizeScale || 1.0) - 0.05);
    });

    this.toolbarEl.querySelector('#tp-imp-scale-p')?.addEventListener('click', () => {
      applyScale((imp.sizeScale || 1.0) + 0.05);
    });

    this.toolbarEl.querySelector('#tp-imp-scale-reset')?.addEventListener('click', () => {
      applyScale(1.0);
      this.onStatus('Tamaño restablecido al 100% (escala calibrada).');
    });

    // Cambiar vista Frente / Perfil
    this.toolbarEl.querySelector('#tp-imp-view')?.addEventListener('click', () => {
      imp.viewMode = imp.viewMode === 'front' ? 'profile' : 'front';
      if (isPlate && !isDhs && imp.viewMode === 'profile' && !imp.showScrews) {
        imp.showScrews = true;
      }
      this.selectedScrewId = null;
      this._syncToolbar();
      this.onStatus(
        isPlate && !isDhs && imp.viewMode === 'profile'
          ? 'Vista Perfil activa: regule el tamaño o arrastre la punta de cada tornillo hasta la cortical.'
          : `Vista cambiada a ${this._getViewLabel(imp)}.`
      );
      this.onChange();
    });

    // Reducir orificios o longitud
    this.toolbarEl.querySelector('#tp-imp-minus')?.addEventListener('click', () => {
      if (isDhs) {
        imp.holes = Math.max(2, imp.holes - 1);
      } else if (imp.type === 'lcp_straight' || imp.type === 'plate_clavicle') {
        imp.holes = Math.max(4, imp.holes - 1);
      } else if (isPlate) {
        imp.holes = Math.max(3, imp.holes - 1);
      } else if (isTension) {
        imp.lengthMm = Math.max(40, (imp.lengthMm || 75) - 5);
      } else if (isScrew) {
        imp.lengthMm = Math.max(12, imp.lengthMm - 2);
      } else if (isFixator) {
        imp.lengthMm = Math.max(120, imp.lengthMm - 20);
      } else {
        imp.lengthMm = Math.max(170, imp.lengthMm - 10);
      }
      this._syncImplantScrews(imp);
      this._syncToolbar();
      this.onChange();
    });

    // Aumentar orificios o longitud
    this.toolbarEl.querySelector('#tp-imp-plus')?.addEventListener('click', () => {
      if (isDhs) {
        imp.holes = Math.min(8, imp.holes + 1);
      } else if (imp.type === 'lcp_straight' || imp.type === 'plate_clavicle') {
        imp.holes = Math.min(16, imp.holes + 1);
      } else if (isPlate) {
        imp.holes = Math.min(12, imp.holes + 1);
      } else if (isTension) {
        imp.lengthMm = Math.min(130, (imp.lengthMm || 75) + 5);
      } else if (isScrew) {
        imp.lengthMm = Math.min(130, imp.lengthMm + 2);
      } else if (isFixator) {
        imp.lengthMm = Math.min(420, imp.lengthMm + 20);
      } else {
        imp.lengthMm = Math.min(460, imp.lengthMm + 10);
      }
      this._syncImplantScrews(imp);
      this._syncToolbar();
      this.onChange();
    });

    // Pines de Schanz del fijador externo
    this.toolbarEl.querySelector('#tp-imp-pins-m')?.addEventListener('click', () => {
      imp.pinCount = Math.max(2, (imp.pinCount || 4) - 1);
      this._syncImplantScrews(imp);
      this._syncToolbar();
      this.onChange();
    });

    this.toolbarEl.querySelector('#tp-imp-pins-p')?.addEventListener('click', () => {
      imp.pinCount = Math.min(8, (imp.pinCount || 4) + 1);
      this._syncImplantScrews(imp);
      this._syncToolbar();
      this.onChange();
    });

    // Calibre / diámetro
    this.toolbarEl.querySelector('#tp-imp-sys')?.addEventListener('click', () => {
      if (isPlate) {
        const idx = PLATE_SYSTEMS.findIndex((s) => s.system === imp.system);
        imp.system = PLATE_SYSTEMS[(idx + 1) % PLATE_SYSTEMS.length].system;
      } else if (isScrew) {
        const idx = SCREW_DIAMETERS.indexOf(imp.diameterMm);
        imp.diameterMm = SCREW_DIAMETERS[(idx + 1) % SCREW_DIAMETERS.length];
      } else if (isFixator) {
        const idx = FIXATOR_PIN_DIAMETERS.indexOf(imp.pinDiameterMm);
        imp.pinDiameterMm = FIXATOR_PIN_DIAMETERS[(idx + 1) % FIXATOR_PIN_DIAMETERS.length];
      } else {
        const idx = NAIL_DIAMETERS.indexOf(imp.diameterMm);
        imp.diameterMm = NAIL_DIAMETERS[(idx + 1) % NAIL_DIAMETERS.length];
      }
      this._syncImplantScrews(imp);
      this._syncToolbar();
      this.onChange();
    });

    // Selector Agujas K / Tornillos canulados en Obenque
    this.toolbarEl.querySelector('#tp-imp-obenque')?.addEventListener('click', () => {
      imp.obenqueMode = imp.obenqueMode === 'screw' ? 'kwire' : 'screw';
      this._syncToolbar();
      this.onStatus(
        imp.obenqueMode === 'screw'
          ? 'Obenque cambiado a 2 tornillos canulados + banda de tensión en 8.'
          : 'Obenque cambiado a 2 agujas de Kirschner + banda de tensión en 8.'
      );
      this.onChange();
    });

    // 1 o 2 tornillos cefálicos (clavo cefalomedular)
    this.toolbarEl.querySelector('#tp-imp-ceph')?.addEventListener('click', () => {
      imp.cephalicCount = imp.cephalicCount === 2 ? 1 : 2;
      this._syncImplantScrews(imp);
      this._syncToolbar();
      this.onChange();
    });

    // Encender/apagar tornillos o pernos de bloqueo
    this.toolbarEl.querySelector('#tp-imp-screws')?.addEventListener('click', () => {
      imp.showScrews = !imp.showScrews;
      if (!imp.showScrews) this.selectedScrewId = null;
      this._syncToolbar();
      this.onChange();
    });

    // Reducción indirecta de fractura al implante
    this.toolbarEl.querySelector('#tp-imp-reduce')?.addEventListener('click', () => {
      if (typeof this.onReduceToImplant === 'function') {
        this.onReduceToImplant(imp);
      }
    });

    // Rotación fina ±1°
    this.toolbarEl.querySelector('#tp-imp-rot-l')?.addEventListener('click', () => {
      imp.rotation -= 1 * RAD;
      this._updateStatText(imp);
      this.onChange();
    });

    this.toolbarEl.querySelector('#tp-imp-rot-r')?.addEventListener('click', () => {
      imp.rotation += 1 * RAD;
      this._updateStatText(imp);
      this.onChange();
    });

    // Espejo izquierda/derecha
    this.toolbarEl.querySelector('#tp-imp-flip')?.addEventListener('click', () => {
      imp.flipped = imp.flipped === 1 ? -1 : 1;
      this._syncToolbar();
      this.onChange();
    });

    // Translucidez
    this.toolbarEl.querySelector('#tp-imp-alpha')?.addEventListener('click', () => {
      imp.opacity = imp.opacity < 0.7 ? 0.82 : 0.45;
      this._syncToolbar();
      this.onChange();
    });

    // Duplicar y eliminar
    this.toolbarEl.querySelector('#tp-imp-dup')?.addEventListener('click', () => {
      this.duplicateSelected();
    });

    this.toolbarEl.querySelector('#tp-imp-del')?.addEventListener('click', () => {
      this.deleteSelected();
    });

    // Eventos de la sub-barra de tornillo individual
    if (activeScrew) {
      this.toolbarEl.querySelector('#tp-sc-minus')?.addEventListener('click', () => {
        activeScrew.lengthMm = Math.max(activeScrew.minLenMm, activeScrew.lengthMm - 2);
        this._updateScrewStatText(activeScrew, imp);
        this.onChange();
      });

      this.toolbarEl.querySelector('#tp-sc-plus')?.addEventListener('click', () => {
        activeScrew.lengthMm = Math.min(activeScrew.maxLenMm, activeScrew.lengthMm + 2);
        this._updateScrewStatText(activeScrew, imp);
        this.onChange();
      });

      this.toolbarEl.querySelector('#tp-sc-zero')?.addEventListener('click', () => {
        activeScrew.angleOffsetDeg = 0;
        this._updateScrewStatText(activeScrew, imp);
        this.onChange();
      });

      this.toolbarEl.querySelector('#tp-sc-off')?.addEventListener('click', () => {
        activeScrew.active = false;
        this.selectedScrewId = null;
        this._syncToolbar();
        this.onStatus(`${activeScrew.label} retirado. Toque el orificio punteado si desea recolocarlo.`);
        this.onChange();
      });

      this.toolbarEl.querySelector('#tp-sc-done')?.addEventListener('click', () => {
        this.selectedScrewId = null;
        this._syncToolbar();
        this.onChange();
      });
    }
  }

  /* ============================================================
     ETIQUETAS DE LONGITUD (mm / cm) EN ESPACIO PANTALLA
     ============================================================ */

  _drawScrewLengthBadges(ctx, imp, engine, pxPerMm) {
    if (!this.options.showScrewLabels) return;
    if (!imp.screws || imp.screws.length === 0) return;

    const isDraggingScrew = this.dragState && this.dragState.mode === 'screw_tip';
    const scaleFactor = imp.sizeScale || 1.0;

    imp.screws.forEach((screw) => {
      if (!screw.active) return;
      if (!shouldRenderScrew(imp, screw)) return;
      if (!isScrewVisibleInView(screw, imp.viewMode)) return;

      const isSel = screw.id === this.selectedScrewId;
      const isHov = screw.id === this.hoveredScrewId;
      const isActiveDrag = isDraggingScrew && this.dragState.screwId === screw.id;

      const { start, tip } = getScrewEndpointsLocal(screw);
      const startImg = this._localMmToImg(imp, start, pxPerMm);
      const tipImg = this._localMmToImg(imp, tip, pxPerMm);
      const startScr = engine.imageToScreen(startImg.x, startImg.y);
      const tipScr = engine.imageToScreen(tipImg.x, tipImg.y);

      const vx = tipScr.x - startScr.x;
      const vy = tipScr.y - startScr.y;
      const vLen = Math.hypot(vx, vy) || 1;
      const ux = vx / vLen;
      const uy = vy / vLen;

      const padDist = isSel || isHov || isActiveDrag ? 22 : 16;
      const cx = tipScr.x + ux * padDist;
      const cy = tipScr.y + uy * padDist;

      const effLenMm = screw.lengthMm * scaleFactor;
      const ang = screw.angleOffsetDeg || 0;
      const labelText =
        isSel || isActiveDrag
          ? `${this._formatLength(effLenMm)}${Math.abs(ang) >= 0.5 ? ` (${ang > 0 ? '+' : ''}${ang.toFixed(0)}°)` : ''}`
          : this._formatLength(effLenMm, true);

      ctx.save();
      ctx.font =
        isSel || isHov || isActiveDrag
          ? '700 10.5px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
          : '600 9.5px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';

      const tw = ctx.measureText(labelText).width;
      const bw = tw + 8;
      const bh = isSel || isHov || isActiveDrag ? 17 : 14;

      drawPillRect(ctx, cx - bw / 2, cy - bh / 2, bw, bh, 4);
      ctx.fillStyle = isSel || isActiveDrag ? 'rgba(9, 13, 20, 0.94)' : 'rgba(9, 13, 20, 0.78)';
      ctx.fill();
      ctx.strokeStyle = isSel || isActiveDrag ? '#38bdf8' : isHov ? '#fbbf24' : 'rgba(148, 163, 184, 0.45)';
      ctx.lineWidth = isSel || isActiveDrag ? 1.2 : 0.8;
      ctx.stroke();

      ctx.fillStyle = isSel || isActiveDrag ? '#7dd3fc' : '#f1f5f9';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(labelText, cx, cy + 0.5);
      ctx.restore();
    });
  }

  /* ============================================================
     RENDERIZADO PRINCIPAL SOBRE EL LIENZO
     ============================================================ */

  _getImageToScreenMatrix(engine) {
    const o = engine.imageToScreen(0, 0);
    const ux = engine.imageToScreen(1, 0);
    const uy = engine.imageToScreen(0, 1);
    return {
      a: ux.x - o.x,
      b: ux.y - o.y,
      c: uy.x - o.x,
      d: uy.y - o.y,
      e: o.x,
      f: o.y
    };
  }

  draw(ctx, engine, calibration = null) {
    this.lastEngine = engine;
    this.lastCalibration = calibration;
    if (this.implants.length === 0) return;

    const mat = this._getImageToScreenMatrix(engine);
    const screenScale = Math.max(0.15, engine.scale || 1);

    for (const imp of this.implants) {
      const isSel = imp.id === this.selectedId;
      const pxPerMm = this._getEffectivePxPerMm(imp, engine, calibration);
      const strokeMm = 1.25 / (pxPerMm * screenScale);
      const { widthMm, lengthMm, dims } = this._getEffectiveBoundsMm(imp);

      ctx.save();
      ctx.transform(mat.a, mat.b, mat.c, mat.d, mat.e, mat.f);
      ctx.translate(imp.x, imp.y);
      ctx.rotate(imp.rotation);
      ctx.scale(pxPerMm * imp.flipped, pxPerMm);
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
        ctx.strokeRect(
          -widthMm / 2 - pad,
          -lengthMm / 2 - pad,
          widthMm + pad * 2,
          lengthMm + pad * 2
        );
        ctx.setLineDash([]);
      }

      ctx.restore();

      if (isSel) {
        this._drawScrewLengthBadges(ctx, imp, engine, pxPerMm);

        const centerScr = engine.imageToScreen(imp.x, imp.y);
        const rotImg = this._getRotateHandleImgPt(imp, engine, calibration);
        const rotScr = engine.imageToScreen(rotImg.x, rotImg.y);

        ctx.save();
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(centerScr.x, centerScr.y);
        ctx.lineTo(rotScr.x, rotScr.y);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = '#090d14';
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(centerScr.x, centerScr.y, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = this.hoverZone === 'rotate' ? '#fcd34d' : '#f59e0b';
        ctx.strokeStyle = '#031521';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(rotScr.x, rotScr.y, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#031521';
        ctx.font = '800 12px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('↻', rotScr.x, rotScr.y + 0.5);
        ctx.restore();
      }
    }
  }
}
