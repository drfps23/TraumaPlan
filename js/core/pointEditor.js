/**
 * TraumaPlan — Editor Interactivo de Puntos (PointEditor)
 * Permite seleccionar, arrastrar y afinar cualquier nodo de una medición
 * o de la regla de calibración con recálculo automático en tiempo real.
 */

export class PointEditor {
  constructor(options = {}) {
    this.mouseHitRadius = options.mouseHitRadius || 14;
    this.touchHitRadius = options.touchHitRadius || 24;

    this.hoveredTarget = null;   // { type, measurement?, pointIndex?, calibKey?, point }
    this.draggingTarget = null;  // Mismo formato mientras se arrastra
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
    if (this.hoveredTarget) return 'grab';
    return null;
  }

  /* ==================== DETECCIÓN DE NODOS (HIT-TEST) ==================== */

  findTargetAt(screenPt, measurements, calibration, engine, pointerType = 'mouse') {
    const hitRadius = pointerType === 'touch' ? this.touchHitRadius : this.mouseHitRadius;
    let bestTarget = null;
    let bestDist = hitRadius;

    // 1. Revisar nodos de mediciones (desde la más reciente hacia atrás)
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

    // 2. Revisar extremos de la línea de calibración confirmada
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

  updateDrag(imgPt, measurements, calibration) {
    if (!this.draggingTarget) return { updated: false, recalibrated: false };

    this.hasMovedDuringDrag = true;
    const t = this.draggingTarget;

    if (t.type === 'measurement') {
      const m = t.measurement;
      m.points[t.pointIndex] = { x: imgPt.x, y: imgPt.y };
      t.point = m.points[t.pointIndex];

      // Recalcular medición en vivo
      m.result = m.tool.calculate(m.points, calibration);
      return { updated: true, recalibrated: false, measurement: m };
    }

    if (t.type === 'calibration' && calibration && calibration.referenceLine) {
      const ref = calibration.referenceLine;
      const otherKey = t.calibKey === 'p1' ? 'p2' : 'p1';
      const otherPt = ref[otherKey];
      const newDist = Math.hypot(imgPt.x - otherPt.x, imgPt.y - otherPt.y);

      // Evitar colapsar la calibración a 0 px
      if (newDist < 5) {
        return { updated: false, recalibrated: false };
      }

      ref[t.calibKey] = { x: imgPt.x, y: imgPt.y };
      t.point = ref[t.calibKey];
      ref.pixelDistance = newDist;
      calibration.mmPerPixel = ref.realMm / newDist;
      calibration.pixelsPerMm = newDist / ref.realMm;

      // Recalcular todas las mediciones que dependan de milímetros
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
    if (!this.draggingTarget) return false;
    const moved = this.hasMovedDuringDrag;
    this.draggingTarget = null;
    this.hasMovedDuringDrag = false;
    return moved;
  }

  clear() {
    this.hoveredTarget = null;
    this.draggingTarget = null;
    this.hasMovedDuringDrag = false;
  }

  /* ==================== FEEDBACK VISUAL EN CANVAS ==================== */

  draw(ctx, engine) {
    const active = this.draggingTarget || this.hoveredTarget;
    if (!active || !active.point) return;

    const sp = engine.imageToScreen(active.point.x, active.point.y);
    const isDrag = Boolean(this.draggingTarget);
    const color = active.type === 'calibration' ? '#10b981' : '#38bdf8';

    ctx.save();

    // Halo exterior translúcido
    ctx.beginPath();
    ctx.arc(sp.x, sp.y, isDrag ? 15 : 11, 0, Math.PI * 2);
    ctx.fillStyle = isDrag ? 'rgba(56, 189, 248, 0.22)' : 'rgba(56, 189, 248, 0.14)';
    ctx.fill();

    ctx.strokeStyle = isDrag ? '#f8fafc' : color;
    ctx.lineWidth = isDrag ? 2 : 1.5;
    ctx.stroke();

    // Mira de precisión cuando está arrastrando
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
    if (a.type === 'measurement') {
      return a.measurement === b.measurement && a.pointIndex === b.pointIndex;
    }
    return a.calibKey === b.calibKey;
  }
}
