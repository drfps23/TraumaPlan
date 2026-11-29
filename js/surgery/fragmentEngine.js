/**
 * TraumaPlan — Motor Quirúrgico 2: Recorte, Traslación y Rotación de Fragmentos Óseos
 * Permite recortar un polígono libre de la radiografía, desplazar el fragmento,
 * reubicar su bisagra/pivote anatómico y rotarlo para simular reducciones u osteotomías.
 * Incluye ficha clínica guiada paso a paso (FRAGMENT_CUT_TOOL) y serialización para Perfiles.
 */

import { DEG, RAD, distance } from '../core/geometry.js';

/* ============================================================
   FICHA TÉCNICA Y GUÍA PASO A PASO (BOTÓN ⓘ Y MINI-GUÍA VIVA)
   ============================================================ */
export const FRAGMENT_CUT_TOOL = {
  id: 'surgery_cut_fragment',
  name: 'Recortar y Reducir Fragmento Óseo',
  shortName: 'Recortar Fragmento',
  fullName: 'Recorte poligonal libre, traslación y rotación sobre bisagra cortical',
  icon: '🔪',
  isSurgical: true,
  pointsRequired: 4,
  requiresCalibration: false,
  promptSteps: [
    'Paso 1/4 — Inicio del contorno: Marque puntos rodeando el borde cortical del fragmento óseo que desea movilizar.',
    'Paso 2/4 — Trazado del polígono: Continúe bordeando el fragmento alrededor del trazo de fractura (mínimo 3 puntos).',
    'Paso 3/4 — Cerrar recorte: Toque sobre el punto verde inicial (P1) o pulse "Cerrar recorte ✓" en la barra superior.',
    'Paso 4/4 — Simular reducción: Arrastre el fragmento para trasladarlo, ubique el pivote blanco en la bisagra cortical y gire con ↻ o ±1°.'
  ],
  guideSvg: `
    <svg viewBox="0 0 205 104" fill="none" xmlns="http://www.w3.org/2000/svg">
      <!-- Segmento proximal fijo -->
      <path d="M40 6 L44 44 L66 40 L62 6" stroke="#64748b" stroke-width="1.6" fill="rgba(148,163,184,0.06)"/>
      <!-- Segmento distal desplazado dentro del polígono de recorte -->
      <path d="M52 54 L76 48 L88 94 L64 98 Z" stroke="#94a3b8" stroke-width="1.6" fill="rgba(148,163,184,0.12)"/>
      <!-- Polígono de recorte punteado -->
      <polygon points="46,50 80,43 93,96 59,100" fill="rgba(14,165,233,0.16)" stroke="#38bdf8" stroke-width="1.5" stroke-dasharray="4 3"/>
      <!-- Puntos numerados del polígono -->
      <circle cx="46" cy="50" r="6" fill="#10b981"/><text x="46" y="53" text-anchor="middle" fill="#031521" font-size="8" font-weight="800">1</text>
      <circle cx="80" cy="43" r="5.5" fill="#38bdf8"/><text x="80" y="46" text-anchor="middle" fill="#031521" font-size="7.5" font-weight="800">2</text>
      <circle cx="93" cy="96" r="5.5" fill="#38bdf8"/><text x="93" y="99" text-anchor="middle" fill="#031521" font-size="7.5" font-weight="800">3</text>
      <circle cx="59" cy="100" r="5.5" fill="#38bdf8"/><text x="59" y="103" text-anchor="middle" fill="#031521" font-size="7.5" font-weight="800">4</text>
      <!-- Pivote blanco y tirador de rotación -->
      <line x1="70" y1="72" x2="70" y2="24" stroke="#38bdf8" stroke-width="1.2" stroke-dasharray="3 2"/>
      <circle cx="70" cy="72" r="5" fill="#090d14" stroke="#ffffff" stroke-width="1.8"/>
      <circle cx="70" cy="72" r="2" fill="#f59e0b"/>
      <circle cx="70" cy="24" r="7" fill="#0ea5e9" stroke="#031521" stroke-width="1.4"/>
      <text x="70" y="27" text-anchor="middle" fill="#031521" font-size="9" font-weight="800">↻</text>
      <!-- Leyenda clara -->
      <text x="106" y="20" fill="#34d399" font-size="8" font-weight="700">1: Punto inicial (cerrar)</text>
      <text x="106" y="36" fill="#7dd3fc" font-size="8">2–4: Rodear el fragmento</text>
      <text x="106" y="52" fill="#f8fafc" font-size="8">◉ Pivote: mover a bisagra</text>
      <text x="106" y="68" fill="#38bdf8" font-size="8">↻ Tirador: rotar reducción</text>
      <text x="106" y="84" fill="#94a3b8" font-size="7.8">Transp.: alinear corticales</text>
    </svg>
  `,
  guideText:
    'Rodee el fragmento óseo con 3 o más clics y cierre en el punto verde P1 (o en "Cerrar recorte ✓"). Luego arrastre para reducir, mueva el pivote blanco a la bisagra cortical, gire con ↻ o ±1° y use "Transp." para verificar la congruencia cortical.',
  reference:
    'AO Principles of Fracture Management, 3rd ed.; Paley D. Principles of Deformity Correction. Springer, 2002.'
};

const FRAGMENT_STYLES = `
  .tp-frag-bar {
    position: absolute;
    top: 10px;
    left: 50%;
    transform: translateX(-50%);
    z-index: 26;
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    justify-content: center;
    gap: 6px;
    max-width: calc(100% - 140px);
    padding: 6px 10px;
    background: rgba(15, 23, 36, 0.95);
    border: 1px solid #38bdf8;
    border-radius: 12px;
    box-shadow: 0 14px 32px rgba(0, 0, 0, 0.65);
    backdrop-filter: blur(8px);
    user-select: none;
  }

  .tp-frag-bar.hidden {
    display: none;
  }

  .tp-frag-stat {
    font-size: 11.5px;
    font-weight: 700;
    color: #e2e8f0;
    padding: 2px 6px;
    border-radius: 6px;
    background: #090d14;
    border: 1px solid #253349;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  .tp-frag-stat strong {
    color: #38bdf8;
  }

  .tp-frag-btn {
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

  .tp-frag-btn:hover:not(:disabled) {
    background: #24344d;
    border-color: #38bdf8;
  }

  .tp-frag-btn:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }

  .tp-frag-btn.primary {
    background: #0ea5e9;
    border-color: #0ea5e9;
    color: #031521;
    font-weight: 700;
  }

  .tp-frag-btn.primary:hover:not(:disabled) {
    background: #38bdf8;
  }

  .tp-frag-btn.active {
    background: rgba(14, 165, 233, 0.22);
    border-color: #38bdf8;
    color: #7dd3fc;
  }

  .tp-frag-btn.danger {
    background: rgba(239, 68, 68, 0.14);
    border-color: rgba(239, 68, 68, 0.45);
    color: #fca5a5;
  }

  .tp-frag-btn.danger:hover {
    background: rgba(239, 68, 68, 0.28);
    color: #ffffff;
  }

  @media (max-width: 640px) {
    .tp-frag-bar {
      left: calc(50% + 26px);
      max-width: calc(100% - 76px);
      padding: 5px 7px;
      gap: 4px;
    }

    .tp-frag-btn {
      padding: 4px 6px;
      font-size: 11px;
    }

    .tp-frag-stat {
      font-size: 10.5px;
    }
  }
`;

function computePolygonCentroid(pts) {
  if (!pts.length) return { x: 0, y: 0 };
  let sx = 0;
  let sy = 0;
  for (const p of pts) {
    sx += p.x;
    sy += p.y;
  }
  return { x: sx / pts.length, y: sy / pts.length };
}

function pointInPolygon(pt, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x;
    const yi = poly[i].y;
    const xj = poly[j].x;
    const yj = poly[j].y;

    const intersect =
      yi > pt.y !== yj > pt.y &&
      pt.x < ((xj - xi) * (pt.y - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function normalizeDeg180(deg) {
  let d = ((deg + 180) % 360 + 360) % 360 - 180;
  if (Math.abs(d) < 0.05) d = 0;
  return d;
}

export class FragmentManager {
  constructor(stageEl, callbacks = {}) {
    this.stageEl = stageEl || document.getElementById('canvas-stage') || document.body;
    this.onChange = callbacks.onChange || (() => {});
    this.onStatus = callbacks.onStatus || (() => {});
    this.onCutFinished = callbacks.onCutFinished || (() => {});
    this.onStepChange = callbacks.onStepChange || (() => {});

    this.fragments = [];
    this.nextId = 1;
    this.selectedId = null;

    // Estado de recorte poligonal
    this.isCutting = false;
    this.draftPoly = [];
    this.hoverImgPt = null;
    this.hoverSnapFirst = false;

    // Estado de manipulación (translate | rotate | pivot)
    this.dragState = null;
    this.hoverZone = null; // 'body' | 'rotate' | 'pivot' | null

    this.lastCalibration = null;

    this._injectStyles();
    this._buildToolbar();
  }

  _injectStyles() {
    if (document.getElementById('tp-frag-styles')) return;
    const style = document.createElement('style');
    style.id = 'tp-frag-styles';
    style.textContent = FRAGMENT_STYLES;
    document.head.appendChild(style);
  }

  _buildToolbar() {
    this.toolbarEl = document.createElement('div');
    this.toolbarEl.className = 'tp-frag-bar hidden';
    this.toolbarEl.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.stageEl.appendChild(this.toolbarEl);
  }

  /* ============================================================
     SERIALIZACIÓN PARA PERFILES DE CASOS CLÍNICOS
     ============================================================ */

  exportData() {
    return this.fragments.map((f) => ({
      id: f.id,
      name: f.name,
      sourceCoraId: f.sourceCoraId || null,
      polygon: (f.polygon || []).map((p) => ({ x: p.x, y: p.y })),
      initialCentroid: { ...f.initialCentroid },
      pivotLocal: { ...f.pivotLocal },
      tx: f.tx || 0,
      ty: f.ty || 0,
      rotation: f.rotation || 0,
      opacity: typeof f.opacity === 'number' ? f.opacity : 0.92,
      maskOriginal: typeof f.maskOriginal === 'boolean' ? f.maskOriginal : true
    }));
  }

  importData(list = []) {
    this.clearAll();
    if (!Array.isArray(list)) return;

    let maxId = 0;
    list.forEach((raw) => {
      if (!raw || !Array.isArray(raw.polygon) || raw.polygon.length < 3) return;
      const poly = raw.polygon.map((p) => ({ x: p.x, y: p.y }));
      const centroid = raw.initialCentroid || computePolygonCentroid(poly);
      const frag = {
        id: raw.id || this.nextId++,
        name: raw.name || `Fragmento ${this.fragments.length + 1}`,
        sourceCoraId: raw.sourceCoraId || null,
        polygon: poly,
        initialCentroid: { x: centroid.x, y: centroid.y },
        pivotLocal: raw.pivotLocal
          ? { x: raw.pivotLocal.x, y: raw.pivotLocal.y }
          : { x: centroid.x, y: centroid.y },
        tx: raw.tx || 0,
        ty: raw.ty || 0,
        rotation: raw.rotation || 0,
        opacity: typeof raw.opacity === 'number' ? raw.opacity : 0.92,
        maskOriginal: typeof raw.maskOriginal === 'boolean' ? raw.maskOriginal : true
      };
      this.fragments.push(frag);
      if (frag.id > maxId) maxId = frag.id;
    });

    this.nextId = Math.max(this.nextId, maxId + 1);
    this._syncToolbar();
  }

  /* ============================================================
     TRANSFORMACIONES GEOMÉTRICAS DEL FRAGMENTO
     ============================================================ */

  _getPivotWorld(frag) {
    return {
      x: frag.pivotLocal.x + frag.tx,
      y: frag.pivotLocal.y + frag.ty
    };
  }

  _localToWorld(frag, pt) {
    const cos = Math.cos(frag.rotation);
    const sin = Math.sin(frag.rotation);
    const rx = pt.x - frag.pivotLocal.x;
    const ry = pt.y - frag.pivotLocal.y;
    return {
      x: frag.pivotLocal.x + frag.tx + (rx * cos - ry * sin),
      y: frag.pivotLocal.y + frag.ty + (rx * sin + ry * cos)
    };
  }

  _worldToLocal(frag, pt) {
    const cos = Math.cos(-frag.rotation);
    const sin = Math.sin(-frag.rotation);
    const dx = pt.x - (frag.pivotLocal.x + frag.tx);
    const dy = pt.y - (frag.pivotLocal.y + frag.ty);
    return {
      x: frag.pivotLocal.x + (dx * cos - dy * sin),
      y: frag.pivotLocal.y + (dx * sin + dy * cos)
    };
  }

  _getRotateHandleImgPt(frag, engine) {
    let maxR = 24;
    for (const p of frag.polygon) {
      const d = distance(p, frag.pivotLocal);
      if (d > maxR) maxR = d;
    }
    const scale = Math.max(0.15, engine.scale || 1);
    const offset = Math.max(maxR + 22 / scale, 44 / scale);
    const localHandle = {
      x: frag.pivotLocal.x,
      y: frag.pivotLocal.y - offset
    };
    return this._localToWorld(frag, localHandle);
  }

  _repositionPivot(frag, newPivotWorld) {
    const newPivotLocal = this._worldToLocal(frag, newPivotWorld);
    frag.pivotLocal = newPivotLocal;
    frag.tx = newPivotWorld.x - newPivotLocal.x;
    frag.ty = newPivotWorld.y - newPivotLocal.y;
  }

  /* ============================================================
     MODO RECORTE POLIGONAL
     ============================================================ */

  startCutting() {
    this.isCutting = true;
    this.draftPoly = [];
    this.hoverImgPt = null;
    this.hoverSnapFirst = false;
    this.selectedId = null;
    this.dragState = null;
    this._syncToolbar();
    this.onStepChange(0);
    this.onStatus(FRAGMENT_CUT_TOOL.promptSteps[0]);
    this.onChange();
  }

  cancelCutting() {
    if (!this.isCutting) return;
    this.isCutting = false;
    this.draftPoly = [];
    this.hoverImgPt = null;
    this.hoverSnapFirst = false;
    this._syncToolbar();
    this.onChange();
  }

  undoCutPoint() {
    if (!this.isCutting || this.draftPoly.length === 0) return false;
    this.draftPoly.pop();
    this.hoverSnapFirst = false;
    this._syncToolbar();
    const stepIdx = this.draftPoly.length === 0 ? 0 : this.draftPoly.length < 3 ? 1 : 2;
    this.onStepChange(stepIdx);
    this.onStatus(`Punto de recorte deshecho (${this.draftPoly.length} pts).`);
    this.onChange();
    return true;
  }

  finishCutting() {
    if (!this.isCutting || this.draftPoly.length < 3) return false;

    const poly = this.draftPoly.map((p) => ({ x: p.x, y: p.y }));
    const centroid = computePolygonCentroid(poly);

    const frag = {
      id: this.nextId++,
      name: `Fragmento ${this.fragments.length + 1}`,
      sourceCoraId: null,
      polygon: poly,
      initialCentroid: { ...centroid },
      pivotLocal: { ...centroid },
      tx: 0,
      ty: 0,
      rotation: 0,
      opacity: 0.92,
      maskOriginal: true
    };

    this.fragments.push(frag);
    this.selectedId = frag.id;
    this.isCutting = false;
    this.draftPoly = [];
    this.hoverImgPt = null;
    this.hoverSnapFirst = false;

    this._syncToolbar();
    this.onStepChange(3);
    this.onStatus(`${frag.name} recortado. Arrástrelo para reducir, ubique el pivote blanco en la bisagra y gire con ↻ o ±1°.`);
    this.onCutFinished(frag);
    this.onChange();
    return true;
  }

  handleCutPointerDown(screenPt, imgPt, engine, pointerType = 'mouse') {
    if (!this.isCutting) return false;

    if (this.draftPoly.length >= 3) {
      const firstScreen = engine.imageToScreen(this.draftPoly[0].x, this.draftPoly[0].y);
      const snapRadius = pointerType === 'touch' ? 24 : 15;
      if (distance(screenPt, firstScreen) <= snapRadius) {
        this.finishCutting();
        return true;
      }
    }

    this.draftPoly.push({ x: imgPt.x, y: imgPt.y });
    this._syncToolbar();

    if (this.draftPoly.length < 3) {
      this.onStepChange(1);
      this.onStatus(`Recorte (${this.draftPoly.length} pts): Siga bordeando el contorno cortical del fragmento.`);
    } else {
      this.onStepChange(2);
      this.onStatus(`Recorte (${this.draftPoly.length} pts): Siga marcando o toque el punto verde P1 / "Cerrar recorte ✓".`);
    }
    this.onChange();
    return true;
  }

  handleCutPointerMove(screenPt, imgPt, engine, pointerType = 'mouse') {
    if (!this.isCutting) return false;
    this.hoverImgPt = { x: imgPt.x, y: imgPt.y };

    if (this.draftPoly.length >= 3) {
      const firstScreen = engine.imageToScreen(this.draftPoly[0].x, this.draftPoly[0].y);
      const snapRadius = pointerType === 'touch' ? 24 : 15;
      this.hoverSnapFirst = distance(screenPt, firstScreen) <= snapRadius;
    } else {
      this.hoverSnapFirst = false;
    }
    return true;
  }

  /* ============================================================
     SELECCIÓN, ARRASTRE, ROTACIÓN Y PIVOTE
     ============================================================ */

  getSelected() {
    if (this.selectedId === null) return null;
    return this.fragments.find((f) => f.id === this.selectedId) || null;
  }

  isDragging() {
    return Boolean(this.dragState);
  }

  hasSelection() {
    return this.selectedId !== null;
  }

  deselect() {
    if (this.selectedId === null) return false;
    this.selectedId = null;
    this.hoverZone = null;
    this._syncToolbar();
    return true;
  }

  clearAll() {
    this.isCutting = false;
    this.draftPoly = [];
    this.fragments = [];
    this.selectedId = null;
    this.dragState = null;
    this.hoverZone = null;
    this._syncToolbar();
  }

  deleteSelected() {
    if (this.selectedId === null) return false;
    this.fragments = this.fragments.filter((f) => f.id !== this.selectedId);
    this.selectedId = null;
    this.dragState = null;
    this.hoverZone = null;
    this._syncToolbar();
    this.onStatus('Fragmento eliminado.');
    this.onChange();
    return true;
  }

  tryStartDrag(screenPt, imgPt, engine, pointerType = 'mouse') {
    if (this.isCutting || this.fragments.length === 0) return false;

    const hitTol = pointerType === 'touch' ? 24 : 14;
    const selected = this.getSelected();

    if (selected) {
      const rotImg = this._getRotateHandleImgPt(selected, engine);
      const rotScr = engine.imageToScreen(rotImg.x, rotImg.y);
      if (distance(screenPt, rotScr) <= hitTol) {
        const pivotWorld = this._getPivotWorld(selected);
        const startAngle = Math.atan2(imgPt.y - pivotWorld.y, imgPt.x - pivotWorld.x);
        this.dragState = {
          mode: 'rotate',
          fragId: selected.id,
          startAngle,
          initialRotation: selected.rotation,
          moved: false
        };
        this.onStatus('Arrastre en círculo para rotar el fragmento alrededor de la bisagra.');
        return true;
      }

      const pivWorld = this._getPivotWorld(selected);
      const pivScr = engine.imageToScreen(pivWorld.x, pivWorld.y);
      if (distance(screenPt, pivScr) <= hitTol) {
        this.dragState = {
          mode: 'pivot',
          fragId: selected.id,
          moved: false
        };
        this.onStatus('Arrastre el pivote blanco hasta la cortical o bisagra deseada.');
        return true;
      }
    }

    for (let i = this.fragments.length - 1; i >= 0; i--) {
      const frag = this.fragments[i];
      const localPt = this._worldToLocal(frag, imgPt);
      if (pointInPolygon(localPt, frag.polygon)) {
        this.selectedId = frag.id;
        this.dragState = {
          mode: 'translate',
          fragId: frag.id,
          startImgPt: { x: imgPt.x, y: imgPt.y },
          initialTx: frag.tx,
          initialTy: frag.ty,
          moved: false
        };
        this._syncToolbar();
        this.onStatus(`Moviendo ${frag.name}. Suelte para fijar la reducción.`);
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
    const frag = this.fragments.find((f) => f.id === this.dragState.fragId);
    if (!frag) return false;

    if (this.dragState.mode === 'translate') {
      frag.tx = this.dragState.initialTx + (imgPt.x - this.dragState.startImgPt.x);
      frag.ty = this.dragState.initialTy + (imgPt.y - this.dragState.startImgPt.y);
      this.dragState.moved = true;
    } else if (this.dragState.mode === 'rotate') {
      const pivotWorld = this._getPivotWorld(frag);
      const curAngle = Math.atan2(imgPt.y - pivotWorld.y, imgPt.x - pivotWorld.x);
      frag.rotation = this.dragState.initialRotation + (curAngle - this.dragState.startAngle);
      this.dragState.moved = true;
    } else if (this.dragState.mode === 'pivot') {
      this._repositionPivot(frag, imgPt);
      this.dragState.moved = true;
    }

    this._updateStatLabel(frag);
    return true;
  }

  endDrag() {
    if (!this.dragState) return { moved: false, mode: null };
    const res = { moved: this.dragState.moved, mode: this.dragState.mode };
    this.dragState = null;
    return res;
  }

  updateHover(screenPt, imgPt, engine, pointerType = 'mouse') {
    if (this.isCutting || this.dragState || this.fragments.length === 0) {
      const changed = this.hoverZone !== null;
      this.hoverZone = null;
      return changed;
    }

    const hitTol = pointerType === 'touch' ? 24 : 14;
    let nextZone = null;
    const selected = this.getSelected();

    if (selected) {
      const rotScr = engine.imageToScreen(
        this._getRotateHandleImgPt(selected, engine).x,
        this._getRotateHandleImgPt(selected, engine).y
      );
      const pivScr = engine.imageToScreen(
        this._getPivotWorld(selected).x,
        this._getPivotWorld(selected).y
      );
      if (distance(screenPt, rotScr) <= hitTol) {
        nextZone = 'rotate';
      } else if (distance(screenPt, pivScr) <= hitTol) {
        nextZone = 'pivot';
      }
    }

    if (!nextZone) {
      for (let i = this.fragments.length - 1; i >= 0; i--) {
        const frag = this.fragments[i];
        if (pointInPolygon(this._worldToLocal(frag, imgPt), frag.polygon)) {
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
    if (this.isCutting) return 'crosshair';
    if (this.dragState) {
      return this.dragState.mode === 'pivot' ? 'crosshair' : 'grabbing';
    }
    if (this.hoverZone === 'body') return 'move';
    if (this.hoverZone === 'rotate') return 'grab';
    if (this.hoverZone === 'pivot') return 'crosshair';
    return null;
  }

  /* ============================================================
     BARRA FLOTANTE DE CONTROL DEL FRAGMENTO / RECORTE
     ============================================================ */

  _formatFragStats(frag) {
    const rotDeg = normalizeDeg180(frag.rotation * DEG);
    const movedCentroid = this._localToWorld(frag, frag.initialCentroid);
    const shiftPx = distance(movedCentroid, frag.initialCentroid);

    const rotSign = rotDeg > 0 ? '+' : '';
    const shiftText =
      this.lastCalibration && this.lastCalibration.isCalibrated()
        ? `${this.lastCalibration.pxToMm(shiftPx).toFixed(1)} mm`
        : `${Math.round(shiftPx)} px`;

    return `Δθ: <strong>${rotSign}${rotDeg.toFixed(1)}°</strong> · Δd: <strong>${shiftText}</strong>`;
  }

  _updateStatLabel(frag) {
    const el = this.toolbarEl.querySelector('#tp-frag-stat-val');
    if (el && frag) {
      el.innerHTML = this._formatFragStats(frag);
    }
  }

  _syncToolbar() {
    if (this.isCutting) {
      const n = this.draftPoly.length;
      this.toolbarEl.classList.remove('hidden');
      this.toolbarEl.innerHTML = `
        <span class="tp-frag-stat">Recorte: <strong>${n} pts</strong></span>
        <button type="button" class="tp-frag-btn primary" id="tp-frag-finish" ${n < 3 ? 'disabled' : ''}>Cerrar recorte ✓</button>
        <button type="button" class="tp-frag-btn" id="tp-frag-undo-pt" ${n === 0 ? 'disabled' : ''}>Deshacer pt</button>
        <button type="button" class="tp-frag-btn danger" id="tp-frag-cancel">Cancelar</button>
      `;

      this.toolbarEl.querySelector('#tp-frag-finish')?.addEventListener('click', () => this.finishCutting());
      this.toolbarEl.querySelector('#tp-frag-undo-pt')?.addEventListener('click', () => this.undoCutPoint());
      this.toolbarEl.querySelector('#tp-frag-cancel')?.addEventListener('click', () => {
        this.cancelCutting();
        this.onStatus('Recorte de fragmento cancelado.');
      });
      return;
    }

    const frag = this.getSelected();
    if (frag) {
      const isTranslucent = frag.opacity < 0.85;
      this.toolbarEl.classList.remove('hidden');
      this.toolbarEl.innerHTML = `
        <span class="tp-frag-stat" id="tp-frag-stat-val">${this._formatFragStats(frag)}</span>
        <button type="button" class="tp-frag-btn" id="tp-frag-rot-l" title="Rotar 1° antihorario">↶ 1°</button>
        <button type="button" class="tp-frag-btn" id="tp-frag-rot-r" title="Rotar 1° horario">1° ↷</button>
        <button type="button" class="tp-frag-btn ${isTranslucent ? 'active' : ''}" id="tp-frag-alpha" title="Alternar translucidez para ver corticales">Transp.</button>
        <button type="button" class="tp-frag-btn ${frag.maskOriginal ? 'active' : ''}" id="tp-frag-mask" title="Oscurecer lecho original">Lecho</button>
        <button type="button" class="tp-frag-btn" id="tp-frag-reset" title="Devolver a posición original">Reset</button>
        <button type="button" class="tp-frag-btn danger" id="tp-frag-del" title="Eliminar fragmento">Eliminar</button>
      `;

      this.toolbarEl.querySelector('#tp-frag-rot-l')?.addEventListener('click', () => {
        frag.rotation -= 1 * RAD;
        this._updateStatLabel(frag);
        this.onChange();
      });

      this.toolbarEl.querySelector('#tp-frag-rot-r')?.addEventListener('click', () => {
        frag.rotation += 1 * RAD;
        this._updateStatLabel(frag);
        this.onChange();
      });

      this.toolbarEl.querySelector('#tp-frag-alpha')?.addEventListener('click', () => {
        frag.opacity = frag.opacity < 0.85 ? 0.96 : 0.72;
        this._syncToolbar();
        this.onChange();
      });

      this.toolbarEl.querySelector('#tp-frag-mask')?.addEventListener('click', () => {
        frag.maskOriginal = !frag.maskOriginal;
        this._syncToolbar();
        this.onChange();
      });

      this.toolbarEl.querySelector('#tp-frag-reset')?.addEventListener('click', () => {
        frag.pivotLocal = { ...frag.initialCentroid };
        frag.tx = 0;
        frag.ty = 0;
        frag.rotation = 0;
        this._syncToolbar();
        this.onStatus(`${frag.name} restaurado a su posición original.`);
        this.onChange();
      });

      this.toolbarEl.querySelector('#tp-frag-del')?.addEventListener('click', () => {
        this.deleteSelected();
      });
      return;
    }

    this.toolbarEl.classList.add('hidden');
    this.toolbarEl.innerHTML = '';
  }

  /* ============================================================
     RENDERIZADO EN EL CANVAS (IMAGEN RECORTADA + CONTROLES)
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

  _getFilterString(engine) {
    if (typeof engine.getFilterString === 'function') {
      return engine.getFilterString();
    }
    const b = engine.brightness ?? 100;
    const c = engine.contrast ?? 100;
    const inv = engine.inverted || engine.invert ? 100 : 0;
    return `brightness(${b}%) contrast(${c}%) invert(${inv}%)`;
  }

  draw(ctx, engine, calibration = null) {
    this.lastCalibration = calibration;
    const img = engine.image || engine.img;
    if (!img) return;

    const mat = this._getImageToScreenMatrix(engine);
    const filterStr = this._getFilterString(engine);

    for (const frag of this.fragments) {
      if (!frag.maskOriginal) continue;
      const movedDist = Math.hypot(frag.tx, frag.ty);
      if (movedDist < 1 && Math.abs(frag.rotation) < 0.005) continue;

      ctx.save();
      ctx.beginPath();
      frag.polygon.forEach((pt, idx) => {
        const s = engine.imageToScreen(pt.x, pt.y);
        if (idx === 0) ctx.moveTo(s.x, s.y);
        else ctx.lineTo(s.x, s.y);
      });
      ctx.closePath();
      ctx.fillStyle = 'rgba(4, 7, 13, 0.72)';
      ctx.fill();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
    }

    for (const frag of this.fragments) {
      const isSel = frag.id === this.selectedId;

      ctx.save();
      ctx.transform(mat.a, mat.b, mat.c, mat.d, mat.e, mat.f);
      ctx.translate(frag.pivotLocal.x + frag.tx, frag.pivotLocal.y + frag.ty);
      ctx.rotate(frag.rotation);
      ctx.translate(-frag.pivotLocal.x, -frag.pivotLocal.y);

      ctx.beginPath();
      frag.polygon.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      });
      ctx.closePath();
      ctx.clip();

      ctx.globalAlpha = frag.opacity;
      ctx.filter = filterStr;
      ctx.drawImage(img, 0, 0);
      ctx.restore();

      ctx.save();
      ctx.beginPath();
      frag.polygon.forEach((pt, idx) => {
        const w = this._localToWorld(frag, pt);
        const s = engine.imageToScreen(w.x, w.y);
        if (idx === 0) ctx.moveTo(s.x, s.y);
        else ctx.lineTo(s.x, s.y);
      });
      ctx.closePath();
      ctx.strokeStyle = isSel ? '#38bdf8' : 'rgba(56, 189, 248, 0.55)';
      ctx.lineWidth = isSel ? 2.1 : 1.3;
      if (!isSel) ctx.setLineDash([5, 4]);
      ctx.stroke();
      ctx.restore();

      if (isSel) {
        const pivWorld = this._getPivotWorld(frag);
        const pivScr = engine.imageToScreen(pivWorld.x, pivWorld.y);
        const rotImg = this._getRotateHandleImgPt(frag, engine);
        const rotScr = engine.imageToScreen(rotImg.x, rotImg.y);

        ctx.save();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(pivScr.x, pivScr.y);
        ctx.lineTo(rotScr.x, rotScr.y);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = '#090d14';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(pivScr.x, pivScr.y, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.arc(pivScr.x, pivScr.y, 2.6, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = this.hoverZone === 'rotate' ? '#38bdf8' : '#0ea5e9';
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

    if (this.isCutting && this.draftPoly.length > 0) {
      ctx.save();
      ctx.beginPath();
      this.draftPoly.forEach((pt, idx) => {
        const s = engine.imageToScreen(pt.x, pt.y);
        if (idx === 0) ctx.moveTo(s.x, s.y);
        else ctx.lineTo(s.x, s.y);
      });

      if (this.hoverImgPt) {
        const hScr = engine.imageToScreen(this.hoverImgPt.x, this.hoverImgPt.y);
        ctx.lineTo(hScr.x, hScr.y);
      }

      if (this.draftPoly.length >= 3) {
        ctx.fillStyle = 'rgba(14, 165, 233, 0.14)';
        ctx.fill();
      }

      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.stroke();
      ctx.setLineDash([]);

      this.draftPoly.forEach((pt, idx) => {
        const s = engine.imageToScreen(pt.x, pt.y);
        const isFirst = idx === 0;
        const snap = isFirst && this.draftPoly.length >= 3;

        ctx.beginPath();
        ctx.arc(s.x, s.y, snap && this.hoverSnapFirst ? 8.5 : isFirst ? 6 : 4, 0, Math.PI * 2);
        ctx.fillStyle = snap ? '#10b981' : '#38bdf8';
        ctx.fill();
        ctx.strokeStyle = '#090d14';
        ctx.lineWidth = 1.6;
        ctx.stroke();

        if (isFirst) {
          ctx.font = '700 10px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
          ctx.fillStyle = snap ? '#34d399' : '#7dd3fc';
          ctx.fillText(snap ? 'P1 (cerrar)' : 'P1', s.x + 10, s.y - 6);
        }
      });

      ctx.restore();
    }
  }
}
