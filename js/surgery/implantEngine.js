/**
 * TraumaPlan — Motor Quirúrgico 3: Gestor Interactivo de Osteosíntesis (implantEngine.js)
 * Controla estado, geometría, arrastre, tornillos individuales (clásicos y avanzados),
 * tirador directo de escala (⤢), serialización (.trauma) y renderizado en lienzo.
 * La interfaz del panel lateral vive en ./implantToolbar.js para mantener módulos compactos.
 */

import { distance } from '../core/geometry.js';
import {
  buildImplantScrews,
  getScrewEndpointsLocal,
  updateScrewFromTipLocal,
  isScrewVisibleInView
} from './screwConfig.js';
import {
  createImplantDefaults,
  getImplantDimensionsMm,
  shouldRenderScrew,
  drawImplantScrews,
  drawImplantGeometry
} from './implantCatalog.js';
import {
  ADVANCED_TRAUMA_CATALOG,
  makePelvisQuadPresetCtrlPts,
  isAdvancedTraumaType,
  getAdvancedViewLabel,
  getAdvancedTraumaHandlesLocalMm,
  getAdvancedTraumaBoundsMm,
  buildAdvancedImplantScrews,
  getAdvancedScrewsLayoutLocalMm,
  updateAdvancedScrewFromTipLocalMm,
  describeAdvancedTraumaImplant,
  drawAdvancedTraumaImplant
} from './advancedTraumaImplants.js';
import {
  PLATE_TYPES,
  NAIL_TYPES,
  makeStraightReconPts,
  mountAdvancedTraumaButtons,
  ImplantToolbar
} from './implantToolbar.js';

export { mountAdvancedTraumaButtons };

const MIN_SIZE_SCALE = 0.25;
const MAX_SIZE_SCALE = 3.0;
const FALLBACK_ADV_PX_PER_MM = 4.0;

const clamp = (val, min, max) => Math.max(min, Math.min(max, val));

function normalizeLegacyType(type) {
  if (type === 'screw') return 'screw_cortical';
  if (type === 'im_nail') return 'nail_tibia';
  return type;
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

    this.options = { defaultOpacity: 0.84, showScrewLabels: true };
    this.dragState = null;
    this.hoverZone = null;
    this.hoveredScrewId = null;
    this.lastEngine = null;
    this.lastCalibration = null;

    this.toolbar = new ImplantToolbar(this.stageEl, this);
    this.toolbarEl = this.toolbar.el;
    this.bodyEl = this.toolbar.bodyEl;
  }

  setOptions(opts = {}) {
    if (typeof opts.defaultOpacity === 'number') {
      this.options.defaultOpacity = clamp(opts.defaultOpacity, 0.35, 1.0);
    }
    if (typeof opts.showScrewLabels === 'boolean') {
      this.options.showScrewLabels = opts.showScrewLabels;
    }
  }

  _syncToolbar() { this.toolbar.sync(); }
  _updateStatText(imp) { this.toolbar.updateStatText(imp); }
  _updateScrewStatText(screw, imp) { this.toolbar.updateScrewStatText(screw, imp); }

  /* ============================================================
     ESCALA, TRANSFORMACIONES Y SINCRONIZACIÓN DE TORNILLOS
     ============================================================ */

  _getUnit() { return this.lastCalibration?.unit === 'cm' ? 'cm' : 'mm'; }

  _formatLength(mmVal, compact = false) {
    if (this._getUnit() === 'cm') return `${(mmVal / 10).toFixed(1)} cm`;
    const mm = Math.round(mmVal);
    return compact ? `${mm}` : `${mm} mm`;
  }

  _getViewLabel(imp) {
    if (isAdvancedTraumaType(imp.type)) return getAdvancedViewLabel(imp);
    if (imp.type.startsWith('screw_')) return imp.viewMode === 'profile' ? 'Axial' : 'Lateral';
    if (imp.type === 'plate_clavicle' || imp.type === 'plate_hook') return imp.viewMode === 'profile' ? 'AP/Perfil' : 'Superior';
    if (NAIL_TYPES.has(imp.type) || imp.type === 'plate_dhs') return imp.viewMode === 'profile' ? 'Perfil' : 'AP';
    return imp.viewMode === 'profile' ? 'Perfil' : 'Frente';
  }

  _syncImplantScrews(imp) {
    if (isAdvancedTraumaType(imp.type)) {
      imp.screws = buildAdvancedImplantScrews(imp, imp.screws || []);
    } else {
      const dims = getImplantDimensionsMm(imp);
      imp.screws = buildImplantScrews(imp, dims, imp.screws || []);
    }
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
     CREACIÓN, DUPLICACIÓN, SERIALIZACIÓN Y RESUMEN CLÍNICO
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
        screws: [],
        opacity: this.options.defaultOpacity,
        rotation: 0,
        angleRad: 0,
        flipped: 1,
        x: center.x + jitter,
        y: center.y + jitter
      };
      this._syncImplantScrews(imp);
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
    else if (type === 'plate_recon_malleable') hint = 'Placa Maleable: moldee con los 3 nodos verdes, use el mapa de orificios para tornillos y ⤢ para tamaño.';
    else if (type === 'plate_pelvis_quadrilateral') hint = 'Placa Pélvica Stoppa: moldee los 3 nodos verdes sobre la línea innominada y ajuste cada tornillo desde su punta.';
    else if (type === 'ext_fixator_pelvic') hint = 'Fijador Pélvico: arrastre el nodo verde para el ancho pélvico y las puntas de los pines para profundidad y ángulo.';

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
          screws: Array.isArray(raw.screws) ? raw.screws.map((s) => ({ ...s })) : [],
          ctrlPts: Array.isArray(raw.ctrlPts)
            ? raw.ctrlPts.map((p) => ({ ...p }))
            : Array.isArray(spec.defaults.ctrlPts)
            ? spec.defaults.ctrlPts.map((p) => ({ ...p }))
            : undefined
        };
        if (type === 'tension_band' && !raw.variant && raw.obenqueMode) {
          imp.variant = raw.obenqueMode === 'screw' ? 'olecranon_screw' : 'patella_k';
        }
        this._syncImplantScrews(imp);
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

  _buildScrewsClinicalSummary(imp, includeAllVisible = false) {
    const allScrews = Array.isArray(imp.screws) ? imp.screws : [];
    if (allScrews.length === 0) return '';
    const activeScrews = allScrews.filter((s) =>
      s.active && (includeAllVisible ? imp.showScrews !== false : shouldRenderScrew(imp, s))
    );
    if (activeScrews.length === 0) return '';

    const lockCount = activeScrews.filter((s) => s.supportsLockToggle && s.lockType !== 'cortical').length;
    const cortCount = activeScrews.filter((s) => s.supportsLockToggle && s.lockType === 'cortical').length;
    const mixTag =
      lockCount + cortCount > 0
        ? `[${activeScrews.length}/${allScrews.length} ocup.: ${lockCount} bloq., ${cortCount} cort.] `
        : '';

    return (
      mixTag +
      activeScrews
        .map((s) => {
          const tTag = s.supportsLockToggle ? (s.lockType === 'cortical' ? ' Cort.' : ' Bloq.') : '';
          return `${s.label}${tTag}: Ø${s.diameterMm}×${this._formatLength(s.lengthMm * (imp.sizeScale || 1))}`;
        })
        .join('; ')
    );
  }

  getClinicalSummaryList() {
    return this.implants.map((imp) => {
      if (isAdvancedTraumaType(imp.type)) {
        return {
          title: describeAdvancedTraumaImplant(imp),
          view: `${getAdvancedViewLabel(imp)} · ${imp.flipped === -1 ? 'Izq.' : 'Der.'}`,
          screwsDetail: this._buildScrewsClinicalSummary(imp, true)
        };
      }
      const dims = getImplantDimensionsMm(imp);
      const scale = (imp.sizeScale || 1.0) * (imp.lengthScale || 1.0);
      const lenStr = this._formatLength(dims.lengthMm * scale);
      const side = imp.flipped === -1 ? 'Izq.' : 'Der.';
      const screwSummary = this._buildScrewsClinicalSummary(imp, false);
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
     HIT-TESTING Y ARRASTRE (CLÁSICOS + AVANZADOS + TORNILLOS)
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

  _hitTestSelectedAdvScrews(imp, screenPt, engine, calibration, pointerType) {
    if (!imp || imp.showScrews === false || !Array.isArray(imp.screws) || imp.screws.length === 0) return null;
    const tf = this._getAdvScreenTransform(imp, engine, calibration);
    const layout = getAdvancedScrewsLayoutLocalMm(imp);
    const tipTol = pointerType === 'touch' ? 22 : 13;
    const holeTol = pointerType === 'touch' ? 18 : 11;

    let closestTip = null;
    let bestDist = Infinity;
    for (const entry of layout) {
      if (!entry.screw.active || !entry.visibleLongitudinal) continue;
      const tipScr = this._advLocalToScreen(entry.tip, tf);
      const d = distance(screenPt, tipScr);
      if (d <= tipTol && d < bestDist) {
        bestDist = d;
        closestTip = entry.screw;
      }
    }
    if (closestTip) return { kind: 'screw_tip', screw: closestTip };

    for (const entry of layout) {
      if (entry.screw.active || !entry.visibleLongitudinal) continue;
      const origScr = this._advLocalToScreen(entry.origin, tf);
      if (distance(screenPt, origScr) <= holeTol) {
        return { kind: 'screw_hole', screw: entry.screw };
      }
    }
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
        const advScrewHit = this._hitTestSelectedAdvScrews(selected, screenPt, engine, calibration, pointerType);
        if (advScrewHit) {
          if (advScrewHit.kind === 'screw_tip') {
            this.selectedScrewId = advScrewHit.screw.id;
            this.dragState = { mode: 'adv_screw_tip', implantId: selected.id, screwId: advScrewHit.screw.id, moved: false };
            this._syncToolbar();
            return true;
          }
          advScrewHit.screw.active = true;
          this.selectedScrewId = advScrewHit.screw.id;
          this._syncToolbar();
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
      this.toolbar.updateLiveRange('sizeScale', nextScale, `${Math.round(nextScale * 100)}%`);
      this._updateStatText(imp);
      const sc = this.getSelectedScrew(imp);
      if (sc) this._updateScrewStatText(sc, imp);
    } else if (this.dragState.mode === 'adv_width') {
      const loc = this._advImgToLocal(imgPt, imp, this.lastCalibration);
      const newHalfW = Math.max(4, Math.abs(loc.x) - 8);
      const isStaple = imp.type === 'plate_mini_frag' && imp.miniVariant === 'compression_staple';
      const minW = imp.type === 'ext_fixator_pelvic' ? 110 : imp.type === 'nail_elastic_ten' ? 10 : 8;
      const maxW = imp.type === 'ext_fixator_pelvic' ? 320 : isStaple ? 24 : imp.type === 'nail_elastic_ten' ? 45 : 65;
      imp.widthMm = clamp(Math.round((newHalfW * 2) / (imp.widthScale || 1)), minW, maxW);
      this.toolbar.updateLiveRange('widthMm', imp.widthMm, `${imp.widthMm}mm`);
      this._updateStatText(imp);
    } else if (this.dragState.mode === 'adv_bend') {
      const loc = this._advImgToLocal(imgPt, imp, this.lastCalibration);
      if (!Array.isArray(imp.ctrlPts) || imp.ctrlPts.length !== 3) {
        imp.ctrlPts = imp.type === 'plate_pelvis_quadrilateral'
          ? makePelvisQuadPresetCtrlPts(imp.pelvisVariant || 'suprapectineal_quad', imp.holes || 12, imp.viewMode || 'front')
          : makeStraightReconPts(imp.holes || 8);
      }
      imp.ctrlPts[this.dragState.nodeIdx] = {
        x: Math.round(loc.x * 10) / 10,
        y: Math.round(loc.y * 10) / 10
      };
    } else if (this.dragState.mode === 'adv_screw_tip') {
      const screw = (imp.screws || []).find((s) => s.id === this.dragState.screwId);
      if (!screw) return false;
      const loc = this._advImgToLocal(imgPt, imp, this.lastCalibration);
      updateAdvancedScrewFromTipLocalMm(imp, screw, loc);
      this._updateScrewStatText(screw, imp);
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
        if (advHit) {
          nextZone = advHit.kind;
        } else {
          const advScrewHit = this._hitTestSelectedAdvScrews(selected, screenPt, engine, calibration, pointerType);
          if (advScrewHit) {
            nextZone = advScrewHit.kind;
            nextScrewId = advScrewHit.screw.id;
          }
        }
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
      if (
        this.dragState.mode === 'screw_tip' ||
        this.dragState.mode === 'adv_screw_tip' ||
        this.dragState.mode === 'adv_bend'
      ) {
        return 'crosshair';
      }
      return 'grabbing';
    }
    if (this.hoverZone === 'scale') return 'nwse-resize';
    if (this.hoverZone === 'screw_tip' || this.hoverZone === 'adv_bend' || this.hoverZone === 'adv_width') return 'crosshair';
    if (this.hoverZone === 'screw_hole') return 'pointer';
    if (this.hoverZone === 'body') return 'move';
    if (this.hoverZone === 'rotate') return 'grab';
    return null;
  }

  /* ============================================================
     RENDERIZADO EN LIENZO (ETIQUETAS, TIRADOR ⤢ Y GEOMETRÍA)
     ============================================================ */

  _drawBadgePill(ctx, cx, cy, label, strokeColor, isHighlighted) {
    ctx.save();
    ctx.font = '700 10px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    const bw = ctx.measureText(label).width + 8;
    const bh = 15;
    drawPillRect(ctx, cx - bw / 2, cy - bh / 2, bw, bh, 4);
    ctx.fillStyle = 'rgba(9, 13, 20, 0.9)';
    ctx.fill();
    ctx.strokeStyle = isHighlighted ? '#00e5ff' : strokeColor || 'rgba(148, 163, 184, 0.5)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = isHighlighted ? '#7dd3fc' : '#f8fafc';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, cx, cy + 0.5);
    ctx.restore();
  }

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

      const label = isSel || isAct
        ? this._formatLength(screw.lengthMm * scaleFactor)
        : this._formatLength(screw.lengthMm * scaleFactor, true);
      this._drawBadgePill(ctx, cx, cy, label, screw.color, isSel || isAct);
    });
  }

  _drawAdvScrewLengthBadges(ctx, imp, engine, calibration) {
    if (!this.options.showScrewLabels || imp.showScrews === false || !imp.screws?.length) return;
    const tf = this._getAdvScreenTransform(imp, engine, calibration);
    const layout = getAdvancedScrewsLayoutLocalMm(imp);
    const isDrag = this.dragState?.mode === 'adv_screw_tip';
    const scaleFactor = imp.sizeScale || 1.0;

    layout.forEach((entry) => {
      const { screw, visibleLongitudinal, origin, tip } = entry;
      if (!screw.active || !visibleLongitudinal) return;
      const isSel = screw.id === this.selectedScrewId;
      const isHov = screw.id === this.hoveredScrewId;
      const isAct = isDrag && this.dragState.screwId === screw.id;

      const sScr = this._advLocalToScreen(origin, tf);
      const tScr = this._advLocalToScreen(tip, tf);
      const vLen = Math.hypot(tScr.x - sScr.x, tScr.y - sScr.y) || 1;
      const pad = isSel || isHov || isAct ? 22 : 16;
      const cx = tScr.x + ((tScr.x - sScr.x) / vLen) * pad;
      const cy = tScr.y + ((tScr.y - sScr.y) / vLen) * pad;

      const label = isSel || isAct
        ? this._formatLength(screw.lengthMm * scaleFactor)
        : this._formatLength(screw.lengthMm * scaleFactor, true);
      this._drawBadgePill(ctx, cx, cy, label, screw.color, isSel || isAct);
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
          isHovered: isSel && Boolean(this.hoverZone),
          selectedScrewId: isSel ? this.selectedScrewId : null,
          hoveredScrewId: isSel ? this.hoveredScrewId : null
        });
        if (isSel) {
          this._drawAdvScrewLengthBadges(ctx, imp, engine, calibration);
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
