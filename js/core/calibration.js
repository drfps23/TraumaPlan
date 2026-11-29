/**
 * TraumaPlan — Motor de Calibración Radiográfica (CalibrationManager)
 * Convierte píxeles de imagen a milímetros reales usando una referencia
 * conocida (esfera de 25 mm, 30 mm, regla o implante existente).
 */

export class CalibrationManager {
  constructor() {
    this.isActive = false;
    this.mmPerPixel = null;
    this.pixelsPerMm = null;

    // Línea de referencia confirmada
    this.referenceLine = null; // { p1, p2, pixelDistance, realMm }

    // Estado temporal durante el trazado
    this.draftPoints = [];
    this.hoverPoint = null;
    this.pendingLine = null;
  }

  /* ==================== CONTROL DE ESTADO ==================== */

  start() {
    this.isActive = true;
    this.draftPoints = [];
    this.hoverPoint = null;
    this.pendingLine = null;
  }

  cancel() {
    this.isActive = false;
    this.draftPoints = [];
    this.hoverPoint = null;
    this.pendingLine = null;
  }

  reset() {
    this.cancel();
    this.mmPerPixel = null;
    this.pixelsPerMm = null;
    this.referenceLine = null;
  }

  isCalibrated() {
    return typeof this.mmPerPixel === 'number' && this.mmPerPixel > 0;
  }

  pxToMm(pixels) {
    if (!this.isCalibrated()) return null;
    return pixels * this.mmPerPixel;
  }

  mmToPx(mm) {
    if (!this.isCalibrated()) return null;
    return mm * this.pixelsPerMm;
  }

  getDistanceMm(p1, p2) {
    if (!this.isCalibrated()) return null;
    const px = Math.hypot(p2.x - p1.x, p2.y - p1.y);
    return px * this.mmPerPixel;
  }

  /* ==================== INTERACCIÓN EN LIENZO ==================== */

  handlePointerDown(imgPt) {
    if (!this.isActive) return { status: 'ignored' };

    if (this.draftPoints.length === 0) {
      this.draftPoints.push({ x: imgPt.x, y: imgPt.y });
      return { status: 'first-point' };
    }

    const p1 = this.draftPoints[0];
    const p2 = { x: imgPt.x, y: imgPt.y };
    const pixelDistance = Math.hypot(p2.x - p1.x, p2.y - p1.y);

    if (pixelDistance < 5) {
      return { status: 'too-short' };
    }

    this.pendingLine = { p1, p2, pixelDistance };
    this.draftPoints = [];
    this.hoverPoint = null;
    this.isActive = false;

    return {
      status: 'ready-for-input',
      pixelDistance
    };
  }

  handlePointerMove(imgPt) {
    if (!this.isActive || this.draftPoints.length === 0) return false;
    this.hoverPoint = { x: imgPt.x, y: imgPt.y };
    return true;
  }

  applyCalibration(realMm) {
    const value = Number(realMm);
    if (!this.pendingLine || !Number.isFinite(value) || value <= 0) {
      return null;
    }

    const { p1, p2, pixelDistance } = this.pendingLine;
    this.mmPerPixel = value / pixelDistance;
    this.pixelsPerMm = pixelDistance / value;
    this.referenceLine = {
      p1,
      p2,
      pixelDistance,
      realMm: value
    };
    this.pendingLine = null;

    return {
      realMm: value,
      pixelDistance,
      pixelsPerMm: this.pixelsPerMm,
      mmPerPixel: this.mmPerPixel
    };
  }

  discardPending() {
    this.pendingLine = null;
    this.draftPoints = [];
    this.hoverPoint = null;
    this.isActive = false;
  }

  /* ==================== DIBUJO EN CANVAS ==================== */

  draw(ctx, engine) {
    // 1. Dibujar línea confirmada (sutil, como referencia visual de escala)
    if (this.referenceLine) {
      this._drawLine(
        ctx,
        engine,
        this.referenceLine.p1,
        this.referenceLine.p2,
        '#10b981',
        `Calibrado: ${this.referenceLine.realMm} mm`,
        true
      );
    }

    // 2. Dibujar línea pendiente mientras el modal está abierto
    if (this.pendingLine) {
      this._drawLine(
        ctx,
        engine,
        this.pendingLine.p1,
        this.pendingLine.p2,
        '#f59e0b',
        `${this.pendingLine.pixelDistance.toFixed(1)} px`,
        false
      );
    }

    // 3. Dibujar línea en progreso (punto 1 -> cursor)
    if (this.isActive && this.draftPoints.length === 1) {
      const p1 = this.draftPoints[0];
      const sp1 = engine.imageToScreen(p1.x, p1.y);
      this._drawHandle(ctx, sp1.x, sp1.y, '#38bdf8');

      if (this.hoverPoint) {
        const pxDist = Math.hypot(this.hoverPoint.x - p1.x, this.hoverPoint.y - p1.y);
        this._drawLine(ctx, engine, p1, this.hoverPoint, '#38bdf8', `${pxDist.toFixed(0)} px`, false);
      }
    }
  }

  _drawLine(ctx, engine, p1, p2, color, label, isConfirmed) {
    const sp1 = engine.imageToScreen(p1.x, p1.y);
    const sp2 = engine.imageToScreen(p2.x, p2.y);

    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = isConfirmed ? 1.8 : 2.2;
    if (isConfirmed) {
      ctx.setLineDash([6, 4]);
    }

    ctx.beginPath();
    ctx.moveTo(sp1.x, sp1.y);
    ctx.lineTo(sp2.x, sp2.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Topes perpendiculares tipo regla clínica
    const angle = Math.atan2(sp2.y - sp1.y, sp2.x - sp1.x);
    const perp = angle + Math.PI / 2;
    const tick = 7;

    [sp1, sp2].forEach((pt) => {
      ctx.beginPath();
      ctx.moveTo(pt.x - Math.cos(perp) * tick, pt.y - Math.sin(perp) * tick);
      ctx.lineTo(pt.x + Math.cos(perp) * tick, pt.y + Math.sin(perp) * tick);
      ctx.stroke();
      this._drawHandle(ctx, pt.x, pt.y, color);
    });

    // Etiqueta centrada
    if (label) {
      const midX = (sp1.x + sp2.x) / 2;
      const midY = (sp1.y + sp2.y) / 2 - 12;
      ctx.font = '600 12px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      const textWidth = ctx.measureText(label).width;
      const padX = 7;

      ctx.fillStyle = 'rgba(9, 13, 20, 0.88)';
      ctx.strokeStyle = color;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(midX - textWidth / 2 - padX, midY - 11, textWidth + padX * 2, 22, 5);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#f8fafc';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, midX, midY);
    }

    ctx.restore();
  }

  _drawHandle(ctx, x, y, color) {
    ctx.save();
    ctx.fillStyle = '#090d14';
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}
