/**
 * TraumaPlan — Motor Quirúrgico 3: Plantillas Paramétricas de Osteosíntesis
 * Esquemas geométricos genéricos escalables a milímetros reales (calibrados):
 * - Placa Bloqueada Recta (LCP)
 * - Placa Periarticular en T (LCP-T)
 * - Tornillo Cortical / Esponjoso
 * - Clavo Endomedular Bloqueado (IMN)
 */

import { DEG, RAD, distance } from '../core/geometry.js';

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

/* ============================================================
   CATÁLOGO PARAMÉTRICO DE SISTEMAS
   ============================================================ */
const PLATE_SYSTEMS = [
  { system: 2.4, widthMm: 7.5, pitchMm: 8.5, holeR: 1.5, marginMm: 5.5 },
  { system: 2.7, widthMm: 8.5, pitchMm: 9.5, holeR: 1.7, marginMm: 6.0 },
  { system: 3.5, widthMm: 11.0, pitchMm: 13.0, holeR: 2.2, marginMm: 8.0 },
  { system: 4.5, widthMm: 14.0, pitchMm: 17.0, holeR: 2.8, marginMm: 10.0 }
];

const SCREW_DIAMETERS = [2.4, 2.7, 3.5, 4.5, 6.5, 7.3];
const NAIL_DIAMETERS = [8, 9, 10, 11, 12, 13, 14];

function getPlateSpec(system) {
  return PLATE_SYSTEMS.find((s) => s.system === system) || PLATE_SYSTEMS[2];
}

function normalizeDeg180(deg) {
  let d = ((deg + 180) % 360 + 360) % 360 - 180;
  if (Math.abs(d) < 0.05) d = 0;
  return d;
}

function drawRoundedRectPath(ctx, x, y, w, h, r) {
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
     ESCALA Y DIMENSIONES REALES EN MILÍMETROS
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

  _getImplantDimsMm(imp) {
    if (imp.type === 'lcp_straight') {
      const spec = getPlateSpec(imp.system);
      const lengthMm = (imp.holes - 1) * spec.pitchMm + spec.marginMm * 2;
      return { widthMm: spec.widthMm, lengthMm, spec };
    }

    if (imp.type === 'lcp_t') {
      const spec = getPlateSpec(imp.system);
      const headWidthMm = spec.widthMm * 2.45;
      const headHeightMm = spec.widthMm * 1.15;
      const shaftLenMm = (imp.holes - 1) * spec.pitchMm + spec.marginMm * 2;
      const lengthMm = headHeightMm + shaftLenMm;
      return { widthMm: headWidthMm, shaftWidthMm: spec.widthMm, headHeightMm, lengthMm, spec };
    }

    if (imp.type === 'screw') {
      return { widthMm: imp.diameterMm * 1.9, lengthMm: imp.lengthMm };
    }

    // Clavo endomedular (im_nail)
    return { widthMm: imp.diameterMm * 1.5, lengthMm: imp.lengthMm };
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
    const dims = this._getImplantDimsMm(imp);
    const scale = Math.max(0.15, engine.scale || 1);
    const offsetPx = (dims.lengthMm / 2) * pxPerMm + 28 / scale;

    // Arriba del eje local (0, -offsetPx) rotado al mundo de la imagen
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

  addImplant(type, engine, calibration) {
    this.lastEngine = engine;
    this.lastCalibration = calibration;

    const center = this._getCenterImgPos(engine);
    // Desplazamiento escalonado leve si ya existen varios implantes
    const jitter = (this.implants.length % 5) * 12;

    let imp = {
      id: this.nextId++,
      type,
      x: center.x + jitter,
      y: center.y + jitter,
      rotation: 0,
      flipped: 1,
      opacity: 0.78,
      color: '#38bdf8'
    };

    if (type === 'lcp_straight') {
      imp = { ...imp, system: 3.5, holes: 8, color: '#38bdf8' };
    } else if (type === 'lcp_t') {
      imp = { ...imp, system: 3.5, holes: 5, color: '#22d3ee' };
    } else if (type === 'screw') {
      imp = { ...imp, diameterMm: 3.5, lengthMm: 36, rotation: Math.PI / 2, color: '#fbbf24' };
    } else if (type === 'im_nail') {
      imp = { ...imp, diameterMm: 10, lengthMm: 320, color: '#a855f7' };
    }

    this.implants.push(imp);
    this.selectedId = imp.id;
    this._syncToolbar();

    const calibNote =
      calibration && calibration.isCalibrated()
        ? 'a escala real (mm)'
        : '(escala aproximada — calibre la Rx para mm exactos)';
    this.onStatus(`Plantilla insertada ${calibNote}. Arrástrela o use la barra superior para ajustar medidas.`);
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
    this.onStatus('Plantilla duplicada.');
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
    const dims = this._getImplantDimsMm(imp);

    const scale = Math.max(0.15, engine.scale || 1);
    const extraScreenPx = pointerType === 'touch' ? 18 : 9;
    const padMm = extraScreenPx / (pxPerMm * scale);

    const halfW = dims.widthMm / 2 + padMm;
    const halfL = dims.lengthMm / 2 + padMm;

    return Math.abs(localMm.x) <= halfW && Math.abs(localMm.y) <= halfL;
  }

  tryStartDrag(screenPt, imgPt, engine, calibration, pointerType = 'mouse') {
    this.lastEngine = engine;
    this.lastCalibration = calibration;
    if (this.implants.length === 0) return false;

    const hitTol = pointerType === 'touch' ? 24 : 15;
    const selected = this.getSelected();

    // 1. Verificar tirador de rotación del implante seleccionado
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

    // 2. Verificar clic sobre el cuerpo de cualquier implante (de arriba hacia abajo)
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
        this.onStatus('Moviendo plantilla. Suelte para posicionar o ajuste medidas arriba.');
        return true;
      }
    }

    // 3. Tocó fuera -> deseleccionar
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

  _formatSpecText(imp) {
    const dims = this._getImplantDimsMm(imp);
    const deg = normalizeDeg180(imp.rotation * DEG);
    const calibTag =
      this.lastCalibration && this.lastCalibration.isCalibrated()
        ? ''
        : '<span class="uncalib">(sin calibrar)</span>';

    if (imp.type === 'lcp_straight') {
      return `LCP <strong>${imp.system} mm</strong> · <strong>${imp.holes} orif.</strong> (${Math.round(dims.lengthMm)} mm) · ${deg.toFixed(0)}°${calibTag}`;
    }
    if (imp.type === 'lcp_t') {
      return `LCP-T <strong>${imp.system} mm</strong> · <strong>4+${imp.holes} orif.</strong> (${Math.round(dims.lengthMm)} mm) · ${deg.toFixed(0)}°${calibTag}`;
    }
    if (imp.type === 'screw') {
      return `Tornillo <strong>Ø${imp.diameterMm} × ${imp.lengthMm} mm</strong> · ${deg.toFixed(0)}°${calibTag}`;
    }
    return `Clavo IM <strong>Ø${imp.diameterMm} × ${imp.lengthMm} mm</strong> · ${deg.toFixed(0)}°${calibTag}`;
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

    const isPlate = imp.type === 'lcp_straight' || imp.type === 'lcp_t';
    const isTranslucent = imp.opacity < 0.7;
    const sizeLabel = isPlate ? 'Orif.' : 'Long.';

    this.toolbarEl.classList.remove('hidden');
    this.toolbarEl.innerHTML = `
      <span class="tp-imp-stat" id="tp-imp-stat-val">${this._formatSpecText(imp)}</span>
      <button type="button" class="tp-imp-btn" id="tp-imp-minus" title="Reducir ${sizeLabel}">− ${sizeLabel}</button>
      <button type="button" class="tp-imp-btn" id="tp-imp-plus" title="Aumentar ${sizeLabel}">+ ${sizeLabel}</button>
      <button type="button" class="tp-imp-btn" id="tp-imp-sys" title="Cambiar calibre / diámetro">Ø Calibre</button>
      <button type="button" class="tp-imp-btn" id="tp-imp-rot-l" title="Rotar 1° antihorario">↶ 1°</button>
      <button type="button" class="tp-imp-btn" id="tp-imp-rot-r" title="Rotar 1° horario">1° ↷</button>
      ${imp.type === 'lcp_t' || imp.type === 'im_nail' ? '<button type="button" class="tp-imp-btn" id="tp-imp-flip" title="Voltear izquierda/derecha">Espejo</button>' : ''}
      <button type="button" class="tp-imp-btn ${isTranslucent ? 'active' : ''}" id="tp-imp-alpha" title="Alternar translucidez">Transp.</button>
      <button type="button" class="tp-imp-btn" id="tp-imp-dup" title="Duplicar implante">Duplicar</button>
      <button type="button" class="tp-imp-btn danger" id="tp-imp-del" title="Eliminar plantilla">Eliminar</button>
    `;

    this.toolbarEl.querySelector('#tp-imp-minus')?.addEventListener('click', () => {
      if (imp.type === 'lcp_straight') {
        imp.holes = Math.max(4, imp.holes - 1);
      } else if (imp.type === 'lcp_t') {
        imp.holes = Math.max(3, imp.holes - 1);
      } else if (imp.type === 'screw') {
        imp.lengthMm = Math.max(12, imp.lengthMm - 2);
      } else {
        imp.lengthMm = Math.max(180, imp.lengthMm - 10);
      }
      this._updateStatText(imp);
      this.onChange();
    });

    this.toolbarEl.querySelector('#tp-imp-plus')?.addEventListener('click', () => {
      if (imp.type === 'lcp_straight') {
        imp.holes = Math.min(14, imp.holes + 1);
      } else if (imp.type === 'lcp_t') {
        imp.holes = Math.min(9, imp.holes + 1);
      } else if (imp.type === 'screw') {
        imp.lengthMm = Math.min(130, imp.lengthMm + 2);
      } else {
        imp.lengthMm = Math.min(440, imp.lengthMm + 10);
      }
      this._updateStatText(imp);
      this.onChange();
    });

    this.toolbarEl.querySelector('#tp-imp-sys')?.addEventListener('click', () => {
      if (isPlate) {
        const idx = PLATE_SYSTEMS.findIndex((s) => s.system === imp.system);
        imp.system = PLATE_SYSTEMS[(idx + 1) % PLATE_SYSTEMS.length].system;
      } else if (imp.type === 'screw') {
        const idx = SCREW_DIAMETERS.indexOf(imp.diameterMm);
        imp.diameterMm = SCREW_DIAMETERS[(idx + 1) % SCREW_DIAMETERS.length];
      } else {
        const idx = NAIL_DIAMETERS.indexOf(imp.diameterMm);
        imp.diameterMm = NAIL_DIAMETERS[(idx + 1) % NAIL_DIAMETERS.length];
      }
      this._updateStatText(imp);
      this.onChange();
    });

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

    this.toolbarEl.querySelector('#tp-imp-flip')?.addEventListener('click', () => {
      imp.flipped = imp.flipped === 1 ? -1 : 1;
      this.onChange();
    });

    this.toolbarEl.querySelector('#tp-imp-alpha')?.addEventListener('click', () => {
      imp.opacity = imp.opacity < 0.7 ? 0.82 : 0.45;
      this._syncToolbar();
      this.onChange();
    });

    this.toolbarEl.querySelector('#tp-imp-dup')?.addEventListener('click', () => {
      this.duplicateSelected();
    });

    this.toolbarEl.querySelector('#tp-imp-del')?.addEventListener('click', () => {
      this.deleteSelected();
    });
  }

  /* ============================================================
     DIBUJO VECTORIAL PARAMÉTRICO (EN MILÍMETROS REALES)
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

  _drawStraightLcp(ctx, imp, dims, strokeMm) {
    const { widthMm: w, lengthMm: L, spec } = dims;
    const halfW = w / 2;
    const halfL = L / 2;

    // Contorno principal de la placa bloqueada
    drawRoundedRectPath(ctx, -halfW, -halfL, w, L, halfW * 0.85);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.24)';
    ctx.fill();
    ctx.strokeStyle = imp.color;
    ctx.lineWidth = strokeMm * 1.5;
    ctx.stroke();

    // Línea central sutil
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.35)';
    ctx.lineWidth = strokeMm * 0.7;
    ctx.beginPath();
    ctx.moveTo(0, -halfL + spec.marginMm * 0.5);
    ctx.lineTo(0, halfL - spec.marginMm * 0.5);
    ctx.stroke();

    // Orificios combinados LCP
    const startY = -halfL + spec.marginMm;
    for (let i = 0; i < imp.holes; i++) {
      const y = startY + i * spec.pitchMm;

      // Porción ovalada (compresión dinámica) + anillo bloqueado roscado
      ctx.beginPath();
      ctx.ellipse(0, y, spec.holeR, spec.holeR * 1.38, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(3, 10, 20, 0.72)';
      ctx.fill();
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = strokeMm;
      ctx.stroke();

      // Marca interna de bloqueo
      ctx.beginPath();
      ctx.arc(0, y - spec.holeR * 0.35, spec.holeR * 0.52, 0, Math.PI * 2);
      ctx.strokeStyle = imp.color;
      ctx.lineWidth = strokeMm * 0.7;
      ctx.stroke();
    }
  }

  _drawTPlate(ctx, imp, dims, strokeMm) {
    const { widthMm: headW, shaftWidthMm: shaftW, headHeightMm: headH, lengthMm: L, spec } = dims;
    const halfL = L / 2;
    const halfHeadW = headW / 2;
    const halfShaftW = shaftW / 2;
    const neckY = -halfL + headH;

    // Silueta anatómica en T (ligera asimetría oblicua en cabeza para adaptarse al radio/tibia)
    ctx.beginPath();
    ctx.moveTo(-halfHeadW + 2, -halfL);
    ctx.lineTo(halfHeadW - 2, -halfL + headH * 0.16);
    ctx.quadraticCurveTo(halfHeadW, -halfL + headH * 0.25, halfHeadW, neckY - 1.5);
    ctx.quadraticCurveTo(halfHeadW, neckY + 1.5, halfShaftW + 1.5, neckY + 2);
    ctx.lineTo(halfShaftW, halfL - halfShaftW * 0.8);
    ctx.quadraticCurveTo(halfShaftW, halfL, 0, halfL);
    ctx.quadraticCurveTo(-halfShaftW, halfL, -halfShaftW, halfL - halfShaftW * 0.8);
    ctx.lineTo(-halfShaftW, neckY + 2);
    ctx.quadraticCurveTo(-halfHeadW, neckY + 1.5, -halfHeadW, neckY - 1.5);
    ctx.lineTo(-halfHeadW, -halfL + 2);
    ctx.quadraticCurveTo(-halfHeadW, -halfL, -halfHeadW + 2, -halfL);
    ctx.closePath();

    ctx.fillStyle = 'rgba(34, 211, 238, 0.24)';
    ctx.fill();
    ctx.strokeStyle = imp.color;
    ctx.lineWidth = strokeMm * 1.5;
    ctx.stroke();

    // 4 orificios bloqueados en la cabeza distal en T
    const headHoleCount = 4;
    const usableW = headW - spec.holeR * 3.2;
    for (let i = 0; i < headHoleCount; i++) {
      const frac = headHoleCount === 1 ? 0.5 : i / (headHoleCount - 1);
      const hx = -usableW / 2 + frac * usableW;
      const hy = -halfL + headH * (0.48 + frac * 0.12);

      ctx.beginPath();
      ctx.arc(hx, hy, spec.holeR * 0.92, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(3, 10, 20, 0.76)';
      ctx.fill();
      ctx.strokeStyle = '#cffafe';
      ctx.lineWidth = strokeMm;
      ctx.stroke();
    }

    // Orificios del vástago
    const startY = neckY + spec.marginMm;
    for (let i = 0; i < imp.holes; i++) {
      const y = startY + i * spec.pitchMm;
      ctx.beginPath();
      ctx.ellipse(0, y, spec.holeR, spec.holeR * 1.32, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(3, 10, 20, 0.72)';
      ctx.fill();
      ctx.strokeStyle = '#cffafe';
      ctx.lineWidth = strokeMm;
      ctx.stroke();
    }
  }

  _drawScrew(ctx, imp, dims, strokeMm) {
    const d = imp.diameterMm;
    const L = dims.lengthMm;
    const halfL = L / 2;
    const headR = d * 0.92;
    const headH = Math.min(d * 0.95, L * 0.18);
    const coreR = d * 0.36;
    const outerR = d * 0.5;
    const tipH = Math.min(d * 0.9, L * 0.16);

    // Cabeza del tornillo (arriba en -halfL)
    drawRoundedRectPath(ctx, -headR, -halfL, headR * 2, headH, headH * 0.45);
    ctx.fillStyle = 'rgba(251, 191, 36, 0.36)';
    ctx.fill();
    ctx.strokeStyle = imp.color;
    ctx.lineWidth = strokeMm * 1.4;
    ctx.stroke();

    // Cuerpo y punta cónica
    const shaftTop = -halfL + headH;
    const tipStart = halfL - tipH;
    ctx.beginPath();
    ctx.moveTo(-coreR, shaftTop);
    ctx.lineTo(coreR, shaftTop);
    ctx.lineTo(coreR, tipStart);
    ctx.lineTo(0, halfL);
    ctx.lineTo(-coreR, tipStart);
    ctx.closePath();
    ctx.fillStyle = 'rgba(251, 191, 36, 0.25)';
    ctx.fill();
    ctx.strokeStyle = imp.color;
    ctx.lineWidth = strokeMm * 1.3;
    ctx.stroke();

    // Rosca esquemática (rosca parcial distal en tornillos ≥6.5 mm, completa en corticales)
    const threadPitch = Math.max(1.25, d * 0.44);
    const threadStartY = d >= 6.5 ? Math.max(shaftTop + 2, halfL - Math.min(32, L * 0.42)) : shaftTop + threadPitch * 0.7;

    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = strokeMm * 0.95;
    for (let y = threadStartY; y < tipStart; y += threadPitch) {
      ctx.beginPath();
      ctx.moveTo(-outerR, y - threadPitch * 0.18);
      ctx.lineTo(outerR, y + threadPitch * 0.18);
      ctx.stroke();
    }
  }

  _drawIntramedullaryNail(ctx, imp, dims, strokeMm) {
    const d = imp.diameterMm;
    const L = dims.lengthMm;
    const halfL = L / 2;
    const halfD = d / 2;
    const bendY = -halfL + L * 0.22;
    const bendOffsetX = d * 0.65; // Leve curva proximal anatómica (Herzog / entrada)

    // Silueta del clavo endomedular
    ctx.beginPath();
    ctx.moveTo(bendOffsetX - halfD * 1.12, -halfL);
    ctx.lineTo(bendOffsetX + halfD * 1.12, -halfL);
    ctx.lineTo(halfD, bendY);
    ctx.lineTo(halfD * 0.92, halfL - d * 0.9);
    ctx.quadraticCurveTo(halfD * 0.5, halfL, 0, halfL);
    ctx.quadraticCurveTo(-halfD * 0.5, halfL, -halfD * 0.92, halfL - d * 0.9);
    ctx.lineTo(-halfD, bendY);
    ctx.closePath();

    ctx.fillStyle = 'rgba(168, 85, 247, 0.24)';
    ctx.fill();
    ctx.strokeStyle = imp.color;
    ctx.lineWidth = strokeMm * 1.5;
    ctx.stroke();

    // Eje central canulado
    ctx.strokeStyle = 'rgba(216, 180, 254, 0.4)';
    ctx.lineWidth = strokeMm * 0.7;
    ctx.setLineDash([strokeMm * 4, strokeMm * 3]);
    ctx.beginPath();
    ctx.moveTo(bendOffsetX, -halfL + 4);
    ctx.lineTo(0, bendY);
    ctx.lineTo(0, halfL - 6);
    ctx.stroke();
    ctx.setLineDash([]);

    // Orificios de bloqueo proximal (2: estático + dinámico/oblicuo)
    const lockR = Math.max(1.8, d * 0.24);
    const proxYs = [-halfL + Math.min(34, L * 0.11), -halfL + Math.min(54, L * 0.17)];
    proxYs.forEach((py, idx) => {
      const t = (py - -halfL) / (bendY - -halfL + 1e-4);
      const px = bendOffsetX * (1 - Math.min(1, t));
      ctx.beginPath();
      if (idx === 1) {
        ctx.ellipse(px, py, lockR, lockR * 1.55, 0, 0, Math.PI * 2);
      } else {
        ctx.arc(px, py, lockR, 0, Math.PI * 2);
      }
      ctx.fillStyle = 'rgba(3, 10, 20, 0.82)';
      ctx.fill();
      ctx.strokeStyle = '#f3e8ff';
      ctx.lineWidth = strokeMm;
      ctx.stroke();
    });

    // Orificios de bloqueo distal (2 transversales)
    const distYs = [halfL - Math.min(44, L * 0.14), halfL - Math.min(24, L * 0.08)];
    distYs.forEach((dy) => {
      ctx.beginPath();
      ctx.arc(0, dy, lockR, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(3, 10, 20, 0.82)';
      ctx.fill();
      ctx.strokeStyle = '#f3e8ff';
      ctx.lineWidth = strokeMm;
      ctx.stroke();
    });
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
      const dims = this._getImplantDimsMm(imp);

      ctx.save();
      ctx.transform(mat.a, mat.b, mat.c, mat.d, mat.e, mat.f);
      ctx.translate(imp.x, imp.y);
      ctx.rotate(imp.rotation);
      ctx.scale(pxPerMm * imp.flipped, pxPerMm);
      ctx.globalAlpha = imp.opacity;

      if (imp.type === 'lcp_straight') {
        this._drawStraightLcp(ctx, imp, dims, strokeMm);
      } else if (imp.type === 'lcp_t') {
        this._drawTPlate(ctx, imp, dims, strokeMm);
      } else if (imp.type === 'screw') {
        this._drawScrew(ctx, imp, dims, strokeMm);
      } else if (imp.type === 'im_nail') {
        this._drawIntramedullaryNail(ctx, imp, dims, strokeMm);
      }

      // Marco punteado de selección
      if (isSel) {
        ctx.globalAlpha = 0.9;
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = strokeMm * 1.1;
        ctx.setLineDash([strokeMm * 4, strokeMm * 3]);
        const pad = strokeMm * 4;
        ctx.strokeRect(
          -dims.widthMm / 2 - pad,
          -dims.lengthMm / 2 - pad,
          dims.widthMm + pad * 2,
          dims.lengthMm + pad * 2
        );
        ctx.setLineDash([]);
      }

      ctx.restore();

      // Tirador circular de rotación en espacio pantalla cuando está seleccionado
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

        // Punto central del implante
        ctx.fillStyle = '#090d14';
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(centerScr.x, centerScr.y, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Tirador circular de rotación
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
