/**
 * TraumaPlan — Motor Quirúrgico 3: Gestor Interactivo de Osteosíntesis (Frente y Perfil)
 * Conecta el catálogo paramétrico (placas LCP/T/L/PHILOS/LISS, tornillos corticales y
 * esponjosos parcial/completa, clavos tibia/fémur/cefalomedular y fijador externo),
 * vista Frente/Perfil, simulación de tornillos/bloqueos, espejo y duplicado.
 */

import { DEG, RAD, distance } from '../core/geometry.js';
import {
  PLATE_SYSTEMS,
  SCREW_DIAMETERS,
  NAIL_DIAMETERS,
  FIXATOR_PIN_DIAMETERS,
  createImplantDefaults,
  getImplantDimensionsMm,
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
    align-items: center;
    flex-wrap: wrap;
    justify-content: center;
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

    .tp-imp-btn {
      padding: 4px 6px;
      font-size: 11px;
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
  'plate_philos',
  'plate_liss'
]);

const NAIL_TYPES = new Set([
  'nail_tibia',
  'nail_femur_std',
  'nail_cephalomedullary'
]);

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

export class ImplantManager {
  constructor(stageEl, callbacks = {}) {
    this.stageEl = stageEl || document.getElementById('canvas-stage') || document.body;
    this.onChange = callbacks.onChange || (() => {});
    this.onStatus = callbacks.onStatus || (() => {});

    this.implants = [];
    this.nextId = 1;
    this.selectedId = null;

    this.dragState = null; // { mode: 'translate' | 'rotate', implantId, ... }
    this.hoverZone = null; // 'body' | 'rotate' | null

    this.lastEngine = null;
    this.lastCalibration = null;

    this._injectStyles();
    this._buildToolbar();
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
     ESCALA Y GEOMETRÍA EN MILÍMETROS
     ============================================================ */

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

  _getEffectiveBoundsMm(imp) {
    const dims = getImplantDimensionsMm(imp);
    if (imp.type.startsWith('screw_') && imp.viewMode === 'profile') {
      const d = Math.max(8, imp.diameterMm * 2.4);
      return { widthMm: d, lengthMm: d, dims };
    }
    if (PLATE_TYPES.has(imp.type) && imp.viewMode === 'profile' && imp.showScrews) {
      return { widthMm: Math.max(dims.widthMm, 34), lengthMm: dims.lengthMm, dims };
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
    const pxPerMm = this._getPxPerMm(engine, calibration);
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

  /* ============================================================
     CREACIÓN Y GESTIÓN DE PLANTILLAS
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
      showScrews: NAIL_TYPES.has(type) && type !== 'nail_femur_std' ? true : false,
      x: center.x + jitter,
      y: center.y + jitter
    };

    this.implants.push(imp);
    this.selectedId = imp.id;
    this._syncToolbar();

    const calibNote =
      calibration && calibration.isCalibrated()
        ? 'a escala real (mm)'
        : '(escala aproximada — calibre la Rx para mm exactos)';
    this.onStatus(`Plantilla insertada ${calibNote}. Use "Vista: Frente/Perfil", "Espejo" o "Tornillos" arriba.`);
    this.onChange();
    return imp;
  }

  duplicateSelected() {
    const src = this.getSelected();
    if (!src) return null;

    const pxPerMm = this._getPxPerMm(this.lastEngine, this.lastCalibration);
    const offsetPx = 14 * pxPerMm;
    const copy = {
      ...src,
      id: this.nextId++,
      x: src.x + offsetPx,
      y: src.y + offsetPx
    };

    this.implants.push(copy);
    this.selectedId = copy.id;
    this._syncToolbar();
    this.onStatus('Plantilla duplicada (ideal para doble placa o múltiples tornillos).');
    this.onChange();
    return copy;
  }

  getSelected() {
    if (this.selectedId === null) return null;
    return this.implants.find((item) => item.id === this.selectedId) || null;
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
    this.hoverZone = null;
    this._syncToolbar();
    return true;
  }

  deleteSelected() {
    if (this.selectedId === null) return false;
    this.implants = this.implants.filter((item) => item.id !== this.selectedId);
    this.selectedId = null;
    this.dragState = null;
    this.hoverZone = null;
    this._syncToolbar();
    this.onStatus('Plantilla de osteosíntesis eliminada.');
    this.onChange();
    return true;
  }

  clearAll() {
    this.implants = [];
    this.selectedId = null;
    this.dragState = null;
    this.hoverZone = null;
    this._syncToolbar();
  }

  refreshCalibration(calibration) {
    this.lastCalibration = calibration;
    if (this.selectedId !== null) {
      this._syncToolbar();
    }
  }

  /* ============================================================
     INTERACCIÓN (SELECCIÓN, ARRASTRE Y ROTACIÓN)
     ============================================================ */

  _hitTestImplantBody(imp, imgPt, engine, calibration, pointerType) {
    const pxPerMm = this._getPxPerMm(engine, calibration);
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
    }

    for (let i = this.implants.length - 1; i >= 0; i--) {
      const imp = this.implants[i];
      if (this._hitTestImplantBody(imp, imgPt, engine, calibration, pointerType)) {
        this.selectedId = imp.id;
        this.dragState = {
          mode: 'translate',
          implantId: imp.id,
          startImgPt: { x: imgPt.x, y: imgPt.y },
          initialX: imp.x,
          initialY: imp.y,
          moved: false
        };
        this._syncToolbar();
        this.onStatus('Moviendo plantilla. Suelte para posicionar o ajuste vista/medidas arriba.');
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
    }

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
      const changed = this.hoverZone !== null;
      this.hoverZone = null;
      return changed;
    }

    const hitTol = pointerType === 'touch' ? 24 : 15;
    let nextZone = null;
    const selected = this.getSelected();

    if (selected) {
      const rotImg = this._getRotateHandleImgPt(selected, engine, calibration);
      const rotScr = engine.imageToScreen(rotImg.x, rotImg.y);
      if (distance(screenPt, rotScr) <= hitTol) {
        nextZone = 'rotate';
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

    const changed = nextZone !== this.hoverZone;
    this.hoverZone = nextZone;
    return changed;
  }

  getCursor() {
    if (this.dragState) return 'grabbing';
    if (this.hoverZone === 'body') return 'move';
    if (this.hoverZone === 'rotate') return 'grab';
    return null;
  }

  /* ============================================================
     BARRA FLOTANTE PARAMÉTRICA DEL IMPLANTE SELECCIONADO
     ============================================================ */

  _getViewLabel(imp) {
    if (imp.type.startsWith('screw_')) {
      return imp.viewMode === 'profile' ? 'Axial' : 'Lateral';
    }
    if (NAIL_TYPES.has(imp.type)) {
      return imp.viewMode === 'profile' ? 'Perfil' : 'AP';
    }
    return imp.viewMode === 'profile' ? 'Perfil' : 'Frente';
  }

  _formatSpecText(imp) {
    const dims = getImplantDimensionsMm(imp);
    const deg = normalizeDeg180(imp.rotation * DEG);
    const viewTag = this._getViewLabel(imp);
    const calibTag =
      this.lastCalibration && this.lastCalibration.isCalibrated()
        ? ''
        : '<span class="uncalib">(sin mm)</span>';

    switch (imp.type) {
      case 'lcp_straight':
        return `LCP <strong>${imp.system} mm</strong> · <strong>${imp.holes} orif.</strong> (${Math.round(dims.lengthMm)} mm) · ${viewTag} · ${deg.toFixed(0)}°${calibTag}`;
      case 'lcp_t':
        return `LCP-T <strong>${imp.system} mm</strong> · <strong>4+${imp.holes} orif.</strong> (${Math.round(dims.lengthMm)} mm) · ${viewTag}${calibTag}`;
      case 'lcp_l':
        return `LCP-L <strong>${imp.system} mm</strong> · <strong>3+${imp.holes} orif.</strong> (${Math.round(dims.lengthMm)} mm) · ${viewTag}${calibTag}`;
      case 'plate_philos':
        return `PHILOS <strong>${imp.system} mm</strong> · <strong>${imp.holes} diáf.</strong> (${Math.round(dims.lengthMm)} mm) · ${viewTag}${calibTag}`;
      case 'plate_liss':
        return `LISS/Cond. <strong>${imp.system} mm</strong> · <strong>${imp.holes} diáf.</strong> (${Math.round(dims.lengthMm)} mm) · ${viewTag}${calibTag}`;
      case 'screw_cortical':
        return `Cortical <strong>Ø${imp.diameterMm} × ${imp.lengthMm} mm</strong> · ${viewTag} · ${deg.toFixed(0)}°${calibTag}`;
      case 'screw_cancellous_partial':
        return `Esponj. Parcial <strong>Ø${imp.diameterMm} × ${imp.lengthMm} mm</strong> · ${viewTag}${calibTag}`;
      case 'screw_cancellous_full':
        return `Esponj. Compl. <strong>Ø${imp.diameterMm} × ${imp.lengthMm} mm</strong> · ${viewTag}${calibTag}`;
      case 'nail_tibia':
        return `Clavo Tibia <strong>Ø${imp.diameterMm} × ${imp.lengthMm} mm</strong> · ${viewTag}${calibTag}`;
      case 'nail_femur_std':
        return `Clavo Fémur <strong>Ø${imp.diameterMm} × ${imp.lengthMm} mm</strong> · ${imp.showScrews ? 'Bloq.' : '1ª Gen'} · ${viewTag}${calibTag}`;
      case 'nail_cephalomedullary':
        return `Cefalomed. <strong>Ø${imp.diameterMm} × ${imp.lengthMm} mm</strong> · <strong>${imp.cephalicCount || 1} cef.</strong> · ${viewTag}${calibTag}`;
      case 'ext_fixator':
        return `Fijador Ext. <strong>${imp.pinCount} pines Ø${imp.pinDiameterMm}</strong> · ${imp.lengthMm} mm · ${viewTag}${calibTag}`;
      default:
        return `Implante · ${viewTag}${calibTag}`;
    }
  }

  _updateStatText(imp) {
    const el = this.toolbarEl.querySelector('#tp-imp-stat-val');
    if (el && imp) {
      el.innerHTML = this._formatSpecText(imp);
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
    const isTranslucent = imp.opacity < 0.7;

    const viewBtnText = `Vista: ${this._getViewLabel(imp)}`;
    const primarySizeLabel = isPlate ? 'Orif.' : 'Long.';

    const showScrewsToggle =
      (isPlate && imp.viewMode === 'profile') || isNail;
    const screwsBtnLabel = isPlate ? 'Tornillos' : 'Bloqueos';

    this.toolbarEl.classList.remove('hidden');
    this.toolbarEl.innerHTML = `
      <span class="tp-imp-stat" id="tp-imp-stat-val">${this._formatSpecText(imp)}</span>
      <button type="button" class="tp-imp-btn view-btn" id="tp-imp-view" title="Cambiar entre vista de frente (AP) y vista de perfil (lateral/canto)">${viewBtnText}</button>
      <button type="button" class="tp-imp-btn" id="tp-imp-minus" title="Reducir ${primarySizeLabel}">− ${primarySizeLabel}</button>
      <button type="button" class="tp-imp-btn" id="tp-imp-plus" title="Aumentar ${primarySizeLabel}">+ ${primarySizeLabel}</button>
      ${isFixator ? '<button type="button" class="tp-imp-btn" id="tp-imp-pins-m" title="Quitar pin de Schanz">− Pin</button><button type="button" class="tp-imp-btn" id="tp-imp-pins-p" title="Agregar pin de Schanz">+ Pin</button>' : ''}
      <button type="button" class="tp-imp-btn" id="tp-imp-sys" title="Cambiar calibre / diámetro">Ø Calibre</button>
      ${imp.type === 'nail_cephalomedullary' ? `<button type="button" class="tp-imp-btn active" id="tp-imp-ceph" title="Alternar 1 o 2 tornillos cefálicos">${imp.cephalicCount === 2 ? '2 Cefál.' : '1 Cefál.'}</button>` : ''}
      ${showScrewsToggle ? `<button type="button" class="tp-imp-btn ${imp.showScrews ? 'active' : ''}" id="tp-imp-screws" title="Simular colocación de tornillos / bloqueos">${screwsBtnLabel}</button>` : ''}
      <button type="button" class="tp-imp-btn" id="tp-imp-rot-l" title="Rotar 1° antihorario">↶ 1°</button>
      <button type="button" class="tp-imp-btn" id="tp-imp-rot-r" title="Rotar 1° horario">1° ↷</button>
      ${!isScrew ? '<button type="button" class="tp-imp-btn" id="tp-imp-flip" title="Voltear izquierda/derecha (espejo)">Espejo</button>' : ''}
      <button type="button" class="tp-imp-btn ${isTranslucent ? 'active' : ''}" id="tp-imp-alpha" title="Alternar translucidez">Transp.</button>
      <button type="button" class="tp-imp-btn" id="tp-imp-dup" title="Duplicar plantilla (doble placa o varios tornillos)">Duplicar</button>
      <button type="button" class="tp-imp-btn danger" id="tp-imp-del" title="Eliminar plantilla">Eliminar</button>
    `;

    // Cambiar vista Frente / Perfil
    this.toolbarEl.querySelector('#tp-imp-view')?.addEventListener('click', () => {
      imp.viewMode = imp.viewMode === 'front' ? 'profile' : 'front';
      // Al pasar una placa a Perfil por primera vez, activar simulación de tornillos automáticamente
      if (isPlate && imp.viewMode === 'profile' && imp.showScrews === false) {
        imp.showScrews = true;
      }
      this._syncToolbar();
      this.onStatus(`Vista cambiada a ${this._getViewLabel(imp)}.`);
      this.onChange();
    });

    // Reducir orificios o longitud
    this.toolbarEl.querySelector('#tp-imp-minus')?.addEventListener('click', () => {
      if (imp.type === 'lcp_straight') {
        imp.holes = Math.max(4, imp.holes - 1);
      } else if (isPlate) {
        imp.holes = Math.max(3, imp.holes - 1);
      } else if (isScrew) {
        imp.lengthMm = Math.max(12, imp.lengthMm - 2);
      } else if (isFixator) {
        imp.lengthMm = Math.max(120, imp.lengthMm - 20);
      } else {
        imp.lengthMm = Math.max(170, imp.lengthMm - 10);
      }
      this._updateStatText(imp);
      this.onChange();
    });

    // Aumentar orificios o longitud
    this.toolbarEl.querySelector('#tp-imp-plus')?.addEventListener('click', () => {
      if (imp.type === 'lcp_straight') {
        imp.holes = Math.min(16, imp.holes + 1);
      } else if (isPlate) {
        imp.holes = Math.min(12, imp.holes + 1);
      } else if (isScrew) {
        imp.lengthMm = Math.min(130, imp.lengthMm + 2);
      } else if (isFixator) {
        imp.lengthMm = Math.min(420, imp.lengthMm + 20);
      } else {
        imp.lengthMm = Math.min(460, imp.lengthMm + 10);
      }
      this._updateStatText(imp);
      this.onChange();
    });

    // Pines de Schanz del fijador externo
    this.toolbarEl.querySelector('#tp-imp-pins-m')?.addEventListener('click', () => {
      imp.pinCount = Math.max(2, (imp.pinCount || 4) - 1);
      this._updateStatText(imp);
      this.onChange();
    });

    this.toolbarEl.querySelector('#tp-imp-pins-p')?.addEventListener('click', () => {
      imp.pinCount = Math.min(8, (imp.pinCount || 4) + 1);
      this._updateStatText(imp);
      this.onChange();
    });

    // Calibre / sistema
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
      this._updateStatText(imp);
      this.onChange();
    });

    // 1 o 2 tornillos cefálicos (clavo cefalomedular)
    this.toolbarEl.querySelector('#tp-imp-ceph')?.addEventListener('click', () => {
      imp.cephalicCount = imp.cephalicCount === 2 ? 1 : 2;
      this._syncToolbar();
      this.onChange();
    });

    // Simular tornillos / pernos de bloqueo
    this.toolbarEl.querySelector('#tp-imp-screws')?.addEventListener('click', () => {
      imp.showScrews = !imp.showScrews;
      this._syncToolbar();
      this.onChange();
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
  }

  /* ============================================================
     SIMULACIÓN DE TORNILLOS DE PLACA (PERFIL) Y BLOQUEOS DE CLAVO
     ============================================================ */

  _drawTransverseBolt(ctx, x1, y1, x2, y2, diameterMm, strokeMm) {
    ctx.save();
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.88)';
    ctx.lineWidth = Math.max(diameterMm * 0.72, strokeMm * 2.2);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = strokeMm * 0.9;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.restore();
  }

  _drawSimulatedScrews(ctx, imp, dims, strokeMm) {
    if (!imp.showScrews) return;

    // 1. Tornillos atravesando una placa vista de PERFIL (hacia cortical opuesta)
    if (PLATE_TYPES.has(imp.type) && imp.viewMode === 'profile') {
      const { lengthMm: L, spec } = dims;
      const halfL = L / 2;
      const halfT = spec.thicknessMm / 2;
      const hasFlare = imp.type !== 'lcp_straight';
      const headZone = hasFlare ? (dims.headHeightMm || 28) : 0;
      const screwLen = spec.system <= 2.7 ? 20 : spec.system === 3.5 ? 28 : 40;
      const screwD = spec.system;

      // Tornillos diafisarios (saltando un orificio central para simular zona de foco)
      const startY = -halfL + (hasFlare ? headZone + spec.marginMm : spec.marginMm);
      const midIdx = Math.floor(imp.holes / 2);

      for (let i = 0; i < imp.holes; i++) {
        if (imp.holes >= 6 && i === midIdx) continue;
        const y = startY + i * spec.pitchMm;
        if (y > halfL - 2) break;
        this._drawTransverseBolt(ctx, halfT + 1.2, y, -screwLen, y, screwD, strokeMm);
      }

      // Tornillos metafisarios divergentes/convergentes en cabeza periarticular
      if (hasFlare) {
        const count = imp.type === 'plate_philos' || imp.type === 'plate_liss' ? 3 : 2;
        const metaLen = screwLen * 1.28;
        for (let i = 0; i < count; i++) {
          const y = -halfL + 6 + i * (headZone / (count + 0.4));
          const dy = (i - (count - 1) / 2) * 5.5;
          this._drawTransverseBolt(ctx, halfT + 2.4, y, -metaLen, y + dy, screwD, strokeMm);
        }
      }
      return;
    }

    // 2. Pernos de bloqueo transversales en clavos endomedulares
    if (NAIL_TYPES.has(imp.type)) {
      const d = imp.diameterMm;
      const L = dims.lengthMm;
      const halfL = L / 2;
      const boltHalfLen = Math.max(d * 2.1, 20);
      const boltD = Math.max(3.5, d * 0.42);
      const isProfile = imp.viewMode === 'profile';

      // En clavos estándar (tibia / fémur 2ª gen): bloqueos proximales + distales
      if (imp.type === 'nail_tibia' || imp.type === 'nail_femur_std') {
        const proxYs = [-halfL + Math.min(34, L * 0.11), -halfL + Math.min(54, L * 0.17)];
        const distYs = [halfL - Math.min(44, L * 0.14), halfL - Math.min(24, L * 0.08)];

        [...proxYs, ...distYs].forEach((by) => {
          if (!isProfile) {
            this._drawTransverseBolt(ctx, -boltHalfLen, by, boltHalfLen, by, boltD, strokeMm);
          } else {
            ctx.beginPath();
            ctx.arc(0, by, boltD * 0.55, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(251, 191, 36, 0.72)';
            ctx.fill();
            ctx.strokeStyle = '#fef3c7';
            ctx.lineWidth = strokeMm;
            ctx.stroke();
          }
        });
      } else if (imp.type === 'nail_cephalomedullary') {
        // Bloqueo distal del clavo cefalomedular
        const distY = halfL - Math.min(34, L * 0.14);
        if (!isProfile) {
          this._drawTransverseBolt(ctx, -boltHalfLen, distY, boltHalfLen, distY, boltD, strokeMm);
        } else {
          ctx.beginPath();
          ctx.arc(0, distY, boltD * 0.55, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(251, 191, 36, 0.72)';
          ctx.fill();
        }
      }
    }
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
    const pxPerMm = this._getPxPerMm(engine, calibration);
    const screenScale = Math.max(0.15, engine.scale || 1);
    const strokeMm = 1.25 / (pxPerMm * screenScale);

    for (const imp of this.implants) {
      const isSel = imp.id === this.selectedId;
      const { widthMm, lengthMm, dims } = this._getEffectiveBoundsMm(imp);

      ctx.save();
      ctx.transform(mat.a, mat.b, mat.c, mat.d, mat.e, mat.f);
      ctx.translate(imp.x, imp.y);
      ctx.rotate(imp.rotation);
      ctx.scale(pxPerMm * imp.flipped, pxPerMm);
      ctx.globalAlpha = imp.opacity;

      // 1. Geometría vectorial del implante (Frente o Perfil)
      drawImplantGeometry(ctx, imp, dims, strokeMm);

      // 2. Simulación opcional de tornillos / pernos de bloqueo
      this._drawSimulatedScrews(ctx, imp, dims, strokeMm);

      // 3. Marco de selección
      if (isSel) {
        ctx.globalAlpha = 0.9;
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = strokeMm * 1.1;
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

      // 4. Tirador de rotación en espacio pantalla cuando está seleccionado
      if (isSel) {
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
