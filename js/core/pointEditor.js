/**
 * TraumaPlan — Editor Interactivo de Puntos, Cuadros de Resultado y Selección
 * - Arrastra nodos de mediciones y extremos de calibración con recálculo en vivo
 * - Arrastra libremente los cuadros de resultado incluso fuera de la radiografía
 * - Detecta clic derecho sobre cuadros, puntos o segmentos de línea
 */

import { pointToSegmentDistance } from './geometry.js';

export class PointEditor {
  constructor(options = {}) {
    this.mouseHitRadius = options.mouseHitRadius || 14;
    this.touchHitRadius = options.touchHitRadius || 24;
    this.lineHitRadius = options.lineHitRadius || 10;

    this.hoveredTarget = null;   // { type: 'label'|'measurement'|'calibration', ... }
    this.draggingTarget = null;
    this.hasMovedDuringDrag = false;
  }

  isDragging() {
    return Boolean(this.draggingTarget);
  }

  isHovering() {
    return Boolean(this.hoveredTarget);
  }

  getCursor() {
    if (this.draggingTarget) return 'grabbing';
    if (this.hoveredTarget) {
      return this.hoveredTarget.type === 'label' ? 'move' : 'grab';
    }
    return null;
  }

  /* ==================== DETECCIÓN PARA ARRASTRE ==================== */

  findTargetAt(screenPt, measurements, calibration, engine, pointerType = 'mouse') {
    const hitRadius = pointerType === 'touch' ? this.touchHitRadius : this.mouseHitRadius;

    // 1. Prioridad a cuadros de resultado (están en la capa superior)
    const boxPad = pointerType === 'touch' ? 8 : 3;
    for (let i = measurements.length - 1; i >= 0; i--) {
      const m = measurements[i];
      const box = m._labelBox;
      if (!box) continue;

      if (
        screenPt.x >= box.x - boxPad &&
        screenPt.x <= box.x + box.w + boxPad &&
        screenPt.y >= box.y - boxPad &&
        screenPt.y <= box.y + box.h + boxPad
      ) {
        return {
          type: 'label',
          measurement: m,
          grabOffset: {
            x: screenPt.x - box.cx,
            y: screenPt.y - box.cy
          }
        };
      }
    }

    // 2. Nodos de mediciones (desde la más reciente hacia atrás)
    let bestTarget = null;
    let bestDist = hitRadius;

    for (let i = measurements.length - 1; i >= 0; i--) {
      const m = measurements[i];
      if (!Array.isArray(m.points)) continue;

      for (let idx = 0; idx < m.points.length; idx++) {
        const pt = m.points[idx];
        const sp = engine.imageToScreen(pt.x, pt.y);
        const d = Math.hypot(screenPt.x - sp.x, screenPt.y - sp.y);
        if (d <= bestDist) {
          bestDist = d;
          bestTarget = {
            type: 'measurement',
            measurement: m,
            pointIndex: idx,
            point: pt
          };
        }
      }
    }

    // 3. Extremos de la línea de calibración confirmada
    if (calibration && calibration.referenceLine) {
      ['p1', 'p2'].forEach((key) => {
        const pt = calibration.referenceLine[key];
        const sp = engine.imageToScreen(pt.x, pt.y);
        const d = Math.hypot(screenPt.x - sp.x, screenPt.y - sp.y);
        if (d <= bestDist) {
          bestDist = d;
          bestTarget = {
            type: 'calibration',
            calibKey: key,
            point: pt
          };
        }
      });
    }

    return bestTarget;
  }

  /* ============ DETECCIÓN COMPLETA PARA CLIC DERECHO ============ */

  /**
   * Devuelve la medición bajo el cursor revisando cuadro, puntos y segmentos de línea.
   */
  findMeasurementAt(screenPt, measurements, engine) {
    // 1. Revisar cuadros de resultado
    for (let i = measurements.length - 1; i >= 0; i--) {
      const m = measurements[i];
      const box = m._labelBox;
      if (
        box &&
        screenPt.x >= box.x - 4 &&
        screenPt.x <= box.x + box.w + 4 &&
        screenPt.y >= box.y - 4 &&
        screenPt.y <= box.y + box.h + 4
      ) {
        return m;
      }
    }

    // 2. Revisar puntos y líneas de cada medición
    let closest = null;
    let bestDist = this.lineHitRadius;

    for (let i = measurements.length - 1; i >= 0; i--) {
      const m = measurements[i];
      if (!Array.isArray(m.points) || m.points.length === 0) continue;

      const sPts = m.points.map((p) => engine.imageToScreen(p.x, p.y));

      // Puntos
      for (const sp of sPts) {
        const d = Math.hypot(screenPt.x - sp.x, screenPt.y - sp.y);
        if (d <= this.mouseHitRadius) {
          return m;
        }
      }

      // Segmentos según cantidad de puntos
      const pairs = this._getSegmentPairs(sPts.length);
      for (const [aIdx, bIdx] of pairs) {
        const d = pointToSegmentDistance(screenPt, sPts[aIdx], sPts[bIdx]);
        if (d <= bestDist) {
          bestDist = d;
          closest = m;
        }
      }

      // Línea guía entre el ancla y el cuadro si el usuario la desplazó
      if (m._anchorImgPt && m._labelBox) {
        const anchorS = engine.imageToScreen(m._anchorImgPt.x, m._anchorImgPt.y);
        const boxCenterS = { x: m._labelBox.cx, y: m._labelBox.cy };
        const dGuide = pointToSegmentDistance(screenPt, anchorS, boxCenterS);
        if (dGuide <= bestDist) {
          bestDist = dGuide;
          closest = m;
        }
      }
    }

    return closest;
  }

  _getSegmentPairs(len) {
    if (len === 2) return [[0, 1]];
    if (len === 3) return [[0, 1], [1, 2]];
    if (len === 4) return [[0, 1], [2, 3]];
    const pairs = [];
    for (let i = 0; i < len - 1; i++) {
      pairs.push([i, i + 1]);
    }
    return pairs;
  }

  /* ==================== CICLO DE ARRASTRE ==================== */

  tryStartDrag(screenPt, measurements, calibration, engine, pointerType = 'mouse') {
    const target = this.findTargetAt(screenPt, measurements, calibration, engine, pointerType);
    if (!target) return false;

    this.draggingTarget = target;
    this.hoveredTarget = target;
    this.hasMovedDuringDrag = false;
    return true;
  }

  updateHover(screenPt, measurements, calibration, engine, pointerType = 'mouse') {
    if (this.draggingTarget) return false;

    const next = this.findTargetAt(screenPt, measurements, calibration, engine, pointerType);
    const changed = !this._sameTarget(this.hoveredTarget, next);
    this.hoveredTarget = next;
    return changed;
  }

  updateDrag(screenPt, imgPt, measurements, calibration, engine) {
    if (!this.draggingTarget) return { updated: false, recalibrated: false };

    this.hasMovedDuringDrag = true;
    const t = this.draggingTarget;

    // 1. Mover cuadro de resultado (puede salir fuera de los bordes de la Rx)
    if (t.type === 'label') {
      const targetScreenX = screenPt.x - t.grabOffset.x;
      const targetScreenY = screenPt.y - t.grabOffset.y;
      t.measurement.labelPos = engine.screenToImage(targetScreenX, targetScreenY);
      return { updated: true, recalibrated: false, measurement: t.measurement, isLabelMove: true };
    }

    // 2. Mover punto de una medición
    if (t.type === 'measurement') {
      const m = t.measurement;
      m.points[t.pointIndex] = { x: imgPt.x, y: imgPt.y };
      t.point = m.points[t.pointIndex];

      m.result = m.tool.calculate(m.points, calibration);
      return { updated: true, recalibrated: false, measurement: m };
    }

    // 3. Mover extremo de la regla de calibración
    if (t.type === 'calibration' && calibration && calibration.referenceLine) {
      const ref = calibration.referenceLine;
      const otherKey = t.calibKey === 'p1' ? 'p2' : 'p1';
      const otherPt = ref[otherKey];
      const newDist = Math.hypot(imgPt.x - otherPt.x, imgPt.y - otherPt.y);

      if (newDist < 5) {
        return { updated: false, recalibrated: false };
      }

      ref[t.calibKey] = { x: imgPt.x, y: imgPt.y };
      t.point = ref[t.calibKey];
      ref.pixelDistance = newDist;
      calibration.mmPerPixel = ref.realMm / newDist;
      calibration.pixelsPerMm = newDist / ref.realMm;

      measurements.forEach((m) => {
        if (m.tool.requiresCalibration) {
          m.result = m.tool.calculate(m.points, calibration);
        }
      });

      return { updated: true, recalibrated: true };
    }

    return { updated: false, recalibrated: false };
  }

  endDrag() {
    if (!this.draggingTarget) return { moved: false, type: null };
    const moved = this.hasMovedDuringDrag;
    const type = this.draggingTarget.type;
    this.draggingTarget = null;
    this.hasMovedDuringDrag = false;
    return { moved, type };
  }

  clear() {
    this.hoveredTarget = null;
    this.draggingTarget = null;
    this.hasMovedDuringDrag = false;
  }

  /* ==================== FEEDBACK VISUAL EN CANVAS ==================== */

  draw(ctx, engine) {
    const active = this.draggingTarget || this.hoveredTarget;
    if (!active) return;

    // Resaltado sutil cuando el cursor está sobre un cuadro de resultado
    if (active.type === 'label') {
      const box = active.measurement?._labelBox;
      if (!box) return;
      ctx.save();
      ctx.strokeStyle = this.draggingTarget ? '#ffffff' : 'rgba(248, 250, 252, 0.75)';
      ctx.lineWidth = this.draggingTarget ? 2 : 1.3;
      ctx.setLineDash([4, 3]);
      ctx.strokeRect(box.x - 3, box.y - 3, box.w + 6, box.h + 6);
      ctx.restore();
      return;
    }

    if (!active.point) return;

    const sp = engine.imageToScreen(active.point.x, active.point.y);
    const isDrag = Boolean(this.draggingTarget);
    const color =
      active.type === 'calibration'
        ? '#10b981'
        : active.measurement?.color || '#38bdf8';

    ctx.save();

    ctx.beginPath();
    ctx.arc(sp.x, sp.y, isDrag ? 15 : 11, 0, Math.PI * 2);
    ctx.fillStyle = isDrag ? 'rgba(56, 189, 248, 0.22)' : 'rgba(56, 189, 248, 0.14)';
    ctx.fill();

    ctx.strokeStyle = isDrag ? '#f8fafc' : color;
    ctx.lineWidth = isDrag ? 2 : 1.5;
    ctx.stroke();

    if (isDrag) {
      const arm = 20;
      const gap = 8;
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.75)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(sp.x - arm, sp.y);
      ctx.lineTo(sp.x - gap, sp.y);
      ctx.moveTo(sp.x + gap, sp.y);
      ctx.lineTo(sp.x + arm, sp.y);
      ctx.moveTo(sp.x, sp.y - arm);
      ctx.lineTo(sp.x, sp.y - gap);
      ctx.moveTo(sp.x, sp.y + gap);
      ctx.lineTo(sp.x, sp.y + arm);
      ctx.stroke();
    }

    ctx.restore();
  }

  _sameTarget(a, b) {
    if (!a && !b) return true;
    if (!a || !b) return false;
    if (a.type !== b.type) return false;
    if (a.type === 'label') return a.measurement === b.measurement;
    if (a.type === 'measurement') {
      return a.measurement === b.measurement && a.pointIndex === b.pointIndex;
    }
    return a.calibKey === b.calibKey;
  }
}
