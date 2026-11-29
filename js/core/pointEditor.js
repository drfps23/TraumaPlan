/**
 * TraumaPlan — Editor Directo de Puntos, Líneas y Cuadros de Medición (pointEditor.js)
 * Permite:
 * - Arrastrar cualquier vértice de cualquier medición para afinar la posición con mira de precisión
 * - Arrastrar cualquier cuadro de resultados libremente (incluso fuera de la radiografía)
 * - Detectar clic derecho sobre vértices, segmentos o cuadros para abrir el menú de estilo/edición
 */

import { distance } from './geometry.js';

function distToSegment(p, a, b) {
  const vx = b.x - a.x;
  const vy = b.y - a.y;
  const lenSq = vx * vx + vy * vy;
  if (lenSq < 1e-6) return distance(p, a);
  let t = ((p.x - a.x) * vx + (p.y - a.y) * vy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(p.x - (a.x + t * vx), p.y - (a.y + t * vy));
}

function getLabelScreenRect(m, engine) {
  const raw = m._labelBox || m._labelRect || m.labelRect || m._box;
  if (raw) {
    if (typeof raw.x === 'number' && typeof raw.y === 'number') {
      const w = typeof raw.w === 'number' ? raw.w : typeof raw.width === 'number' ? raw.width : 0;
      const h = typeof raw.h === 'number' ? raw.h : typeof raw.height === 'number' ? raw.height : 0;
      if (w > 0 && h > 0) {
        return { x: raw.x, y: raw.y, w, h };
      }
    }
    if (
      typeof raw.left === 'number' &&
      typeof raw.top === 'number' &&
      typeof raw.right === 'number' &&
      typeof raw.bottom === 'number'
    ) {
      return {
        x: raw.left,
        y: raw.top,
        w: raw.right - raw.left,
        h: raw.bottom - raw.top
      };
    }
  }

  // Respaldo si el módulo no expuso el rectángulo en pantalla
  if (m.labelPos && engine && typeof engine.imageToScreen === 'function') {
    const scr = engine.imageToScreen(m.labelPos.x, m.labelPos.y);
    return { x: scr.x - 58, y: scr.y - 20, w: 116, h: 40 };
  }
  return null;
}

function isPointInRect(pt, rect, pad = 0) {
  if (!rect) return false;
  return (
    pt.x >= rect.x - pad &&
    pt.x <= rect.x + rect.w + pad &&
    pt.y >= rect.y - pad &&
    pt.y <= rect.y + rect.h + pad
  );
}

function recalculateMeasurementResult(m, calibration) {
  if (!m || !m.tool || typeof m.tool.calculate !== 'function') return;
  if (m.tool.requiresCalibration && (!calibration || !calibration.isCalibrated())) return;

  const raw = m.tool.calculate(m.points, calibration);
  if (!raw) return;

  if (
    calibration &&
    typeof calibration.getUnit === 'function' &&
    calibration.getUnit() === 'cm' &&
    typeof calibration.formatTextUnits === 'function'
  ) {
    m.result = {
      ...raw,
      displayValue: calibration.formatTextUnits(raw.displayValue),
      normalText: calibration.formatTextUnits(raw.normalText),
      deficitText: calibration.formatTextUnits(raw.deficitText)
    };
  } else {
    m.result = raw;
  }
}

export class PointEditor {
  constructor() {
    // target: { type: 'point' | 'label' | 'calibration', measurement?, pointIndex?, rect?, offsetImg? }
    this.hoveredTarget = null;
    this.draggingTarget = null;
    this.movedDuringDrag = false;
  }

  clear() {
    this.hoveredTarget = null;
    this.draggingTarget = null;
    this.movedDuringDrag = false;
  }

  isDragging() {
    return Boolean(this.draggingTarget);
  }

  getCursor() {
    if (this.draggingTarget) return 'grabbing';
    if (!this.hoveredTarget) return null;
    if (this.hoveredTarget.type === 'label') return 'move';
    return 'grab';
  }

  /* ============================================================
     DETECCIÓN DE OBJETIVOS (PUNTOS Y CUADROS DE MEDICIÓN)
     ============================================================ */

  _hitTest(screenPt, measurements, calibration, engine, pointerType = 'mouse') {
    const pointTol = pointerType === 'touch' ? 24 : 14;
    const labelPad = pointerType === 'touch' ? 8 : 3;

    // 1. Prioridad máxima: vértices / puntos de todas las mediciones (de la más reciente a la primera)
    let bestPoint = null;
    let bestDist = Infinity;

    for (let i = measurements.length - 1; i >= 0; i--) {
      const m = measurements[i];
      if (!Array.isArray(m.points)) continue;

      for (let idx = 0; idx < m.points.length; idx++) {
        const pt = m.points[idx];
        const scr = engine.imageToScreen(pt.x, pt.y);
        const d = distance(screenPt, scr);
        if (d <= pointTol && d < bestDist) {
          bestDist = d;
          bestPoint = {
            type: 'point',
            measurement: m,
            pointIndex: idx
          };
        }
      }
    }

    if (bestPoint) return bestPoint;

    // 2. Cuadros de resultado desplazables
    for (let i = measurements.length - 1; i >= 0; i--) {
      const m = measurements[i];
      const rect = getLabelScreenRect(m, engine);
      if (isPointInRect(screenPt, rect, labelPad)) {
        return {
          type: 'label',
          measurement: m,
          rect
        };
      }
    }

    // 3. Puntos de calibración solo si la línea auxiliar está visible en pantalla
    const ref = calibration?.referenceLine;
    if (ref && ref.p1 && ref.p2) {
      const s1 = engine.imageToScreen(ref.p1.x, ref.p1.y);
      const s2 = engine.imageToScreen(ref.p2.x, ref.p2.y);
      const d1 = distance(screenPt, s1);
      const d2 = distance(screenPt, s2);
      if (d1 <= pointTol || d2 <= pointTol) {
        return {
          type: 'calibration',
          pointIndex: d1 <= d2 ? 0 : 1
        };
      }
    }

    return null;
  }

  /**
   * Busca la medición completa bajo el cursor (vértices, cuadro o cualquier segmento)
   * para abrir el menú de edición (color, grosor, tamaño, nombre o eliminar).
   */
  findMeasurementAt(screenPt, measurements, engine, pointerType = 'mouse') {
    const pointTol = pointerType === 'touch' ? 24 : 16;
    const lineTol = pointerType === 'touch' ? 18 : 11;

    for (let i = measurements.length - 1; i >= 0; i--) {
      const m = measurements[i];

      // a) Cuadro de texto
      const rect = getLabelScreenRect(m, engine);
      if (isPointInRect(screenPt, rect, 4)) {
        return m;
      }

      if (!Array.isArray(m.points) || m.points.length === 0) continue;
      const scrPts = m.points.map((pt) => engine.imageToScreen(pt.x, pt.y));

      // b) Cualquier vértice
      for (const sp of scrPts) {
        if (distance(screenPt, sp) <= pointTol) {
          return m;
        }
      }

      // c) Cualquier segmento trazado entre los puntos
      if (scrPts.length === 2) {
        if (distToSegment(screenPt, scrPts[0], scrPts[1]) <= lineTol) return m;
      } else if (scrPts.length === 4) {
        if (
          distToSegment(screenPt, scrPts[0], scrPts[1]) <= lineTol ||
          distToSegment(screenPt, scrPts[2], scrPts[3]) <= lineTol
        ) {
          return m;
        }
      } else {
        for (let k = 0; k < scrPts.length - 1; k++) {
          if (distToSegment(screenPt, scrPts[k], scrPts[k + 1]) <= lineTol) {
            return m;
          }
        }
      }
    }

    return null;
  }

  /* ============================================================
     FLUJO DE ARRASTRE Y HOVER
     ============================================================ */

  updateHover(screenPt, measurements, calibration, engine, pointerType = 'mouse') {
    if (this.draggingTarget) return false;
    const next = this._hitTest(screenPt, measurements, calibration, engine, pointerType);
    const prev = this.hoveredTarget;

    const same =
      prev === next ||
      (prev &&
        next &&
        prev.type === next.type &&
        prev.measurement === next.measurement &&
        prev.pointIndex === next.pointIndex);

    this.hoveredTarget = next;
    return !same;
  }

  tryStartDrag(screenPt, measurements, calibration, engine, pointerType = 'mouse') {
    const hit = this._hitTest(screenPt, measurements, calibration, engine, pointerType);
    if (!hit) return false;

    this.hoveredTarget = hit;
    this.movedDuringDrag = false;

    if (hit.type === 'label') {
      const m = hit.measurement;
      const rect = hit.rect;
      const clickImg = engine.screenToImage(screenPt.x, screenPt.y);

      let anchorImg;
      if (m.labelPos) {
        anchorImg = { x: m.labelPos.x, y: m.labelPos.y };
      } else if (rect) {
        anchorImg = engine.screenToImage(rect.x + rect.w / 2, rect.y + rect.h / 2);
      } else {
        anchorImg = { x: clickImg.x, y: clickImg.y };
      }

      this.draggingTarget = {
        ...hit,
        offsetImg: {
          x: anchorImg.x - clickImg.x,
          y: anchorImg.y - clickImg.y
        }
      };
      return true;
    }

    this.draggingTarget = hit;
    return true;
  }

  updateDrag(screenPt, imgPt, measurements, calibration, engine) {
    if (!this.draggingTarget) {
      return { updated: false, recalibrated: false, isLabelMove: false };
    }

    const t = this.draggingTarget;
    this.movedDuringDrag = true;

    if (t.type === 'point' && t.measurement && t.measurement.points[t.pointIndex]) {
      t.measurement.points[t.pointIndex] = { x: imgPt.x, y: imgPt.y };
      recalculateMeasurementResult(t.measurement, calibration);
      return { updated: true, recalibrated: false, isLabelMove: false };
    }

    if (t.type === 'label' && t.measurement) {
      const off = t.offsetImg || { x: 0, y: 0 };
      t.measurement.labelPos = {
        x: imgPt.x + off.x,
        y: imgPt.y + off.y
      };
      return { updated: true, recalibrated: false, isLabelMove: true };
    }

    if (t.type === 'calibration' && calibration && typeof calibration.updateReferencePoint === 'function') {
      const ok = calibration.updateReferencePoint(t.pointIndex, imgPt);
      return { updated: ok, recalibrated: ok, isLabelMove: false };
    }

    return { updated: false, recalibrated: false, isLabelMove: false };
  }

  endDrag() {
    if (!this.draggingTarget) {
      return { moved: false, type: null };
    }
    const type = this.draggingTarget.type;
    const moved = this.movedDuringDrag;
    this.draggingTarget = null;
    this.movedDuringDrag = false;
    return { moved, type };
  }

  /* ============================================================
     FEEDBACK VISUAL EN EL LIENZO (ANILLO DE SELECCIÓN Y MIRA)
     ============================================================ */

  draw(ctx, engine) {
    const active = this.draggingTarget || this.hoveredTarget;
    if (!active) return;

    const isDrag = Boolean(this.draggingTarget);

    if (active.type === 'point' && active.measurement) {
      const pt = active.measurement.points?.[active.pointIndex];
      if (!pt) return;
      const scr = engine.imageToScreen(pt.x, pt.y);
      const color = active.measurement.color || '#38bdf8';

      ctx.save();
      // Halo externo de selección
      ctx.beginPath();
      ctx.arc(scr.x, scr.y, isDrag ? 14 : 11, 0, Math.PI * 2);
      ctx.fillStyle = isDrag ? 'rgba(56, 189, 248, 0.22)' : 'rgba(255, 255, 255, 0.16)';
      ctx.fill();
      ctx.strokeStyle = isDrag ? '#ffffff' : color;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Mira de precisión fina mientras se arrastra el punto
      if (isDrag) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(scr.x - 19, scr.y);
        ctx.lineTo(scr.x - 6, scr.y);
        ctx.moveTo(scr.x + 6, scr.y);
        ctx.lineTo(scr.x + 19, scr.y);
        ctx.moveTo(scr.x, scr.y - 19);
        ctx.lineTo(scr.x, scr.y - 6);
        ctx.moveTo(scr.x, scr.y + 6);
        ctx.lineTo(scr.x, scr.y + 19);
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    if (active.type === 'label' && active.measurement) {
      const rect = getLabelScreenRect(active.measurement, engine);
      if (!rect) return;
      ctx.save();
      ctx.strokeStyle = isDrag ? '#ffffff' : '#38bdf8';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 3]);
      ctx.strokeRect(rect.x - 2, rect.y - 2, rect.w + 4, rect.h + 4);
      ctx.restore();
    }
  }
}
