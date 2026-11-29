/**
 * TraumaPlan — Motor de Calibración Radiográfica y Unidades (mm / cm)
 * Permite calibrar la escala mediante esfera radiopaca, regla o implante conocido,
 * editar en vivo los extremos de la línea de referencia y alternar instantáneamente
 * todas las lecturas de longitud entre milímetros (mm) y centímetros (cm).
 */

import {
  distance,
  midpoint,
  drawPoint,
  drawSegment,
  drawLabelPill
} from './geometry.js';

export class CalibrationManager {
  constructor() {
    this.isActive = false;
    this.draftPoints = [];
    this.hoverPoint = null;
    this.pendingLine = null; // { p1, p2, pixelDistance }
    this.referenceLine = null; // { p1, p2, realMm, pixelDistance }
    this.pixelsPerMm = null;
    this.unit = 'mm'; // 'mm' | 'cm'
  }

  /* ============================================================
     CONTROL DE UNIDAD GLOBAL (mm ↔ cm)
     ============================================================ */

  getUnit() {
    return this.unit === 'cm' ? 'cm' : 'mm';
  }

  setUnit(nextUnit) {
    this.unit = nextUnit === 'cm' ? 'cm' : 'mm';
    return this.unit;
  }

  toggleUnit() {
    this.unit = this.unit === 'cm' ? 'mm' : 'cm';
    return this.unit;
  }

  formatMm(mmVal, decimalsMm = 1, decimalsCm = 2) {
    const n = Number(mmVal);
    if (!Number.isFinite(n)) return this.unit === 'cm' ? '0.00 cm' : '0.0 mm';
    if (this.unit === 'cm') {
      return `${(n / 10).toFixed(decimalsCm)} cm`;
    }
    return `${n.toFixed(decimalsMm)} mm`;
  }

  formatPx(pxVal, decimalsMm = 1, decimalsCm = 2) {
    if (!this.isCalibrated()) return `${Math.round(pxVal)} px`;
    return this.formatMm(this.pxToMm(pxVal), decimalsMm, decimalsCm);
  }

  /**
   * Convierte automáticamente cualquier texto de resultado con valores en "mm"
   * a "cm" cuando la unidad activa es centímetros (sin alterar tasas como "px/mm").
   */
  formatTextUnits(text) {
    if (!text || this.unit !== 'cm') return text;
    return String(text).replace(/(\/?)(-?\d+(?:\.\d+)?)\s*mm\b/gi, (match, slash, num) => {
      if (slash) return match;
      const cm = parseFloat(num) / 10;
      return `${cm.toFixed(2)} cm`;
    });
  }

  /* ============================================================
     FLUJO DE CALIBRACIÓN INTERACTIVA
     ============================================================ */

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

  discardPending() {
    this.pendingLine = null;
    this.draftPoints = [];
    this.hoverPoint = null;
    this.isActive = false;
  }

  reset() {
    this.isActive = false;
    this.draftPoints = [];
    this.hoverPoint = null;
    this.pendingLine = null;
    this.referenceLine = null;
    this.pixelsPerMm = null;
  }

  isCalibrated() {
    return Boolean(this.pixelsPerMm && this.pixelsPerMm > 0 && this.referenceLine);
  }

  handlePointerDown(imgPt) {
    if (!this.isActive) return { status: 'inactive' };

    if (this.draftPoints.length === 0) {
      this.draftPoints.push({ x: imgPt.x, y: imgPt.y });
      return { status: 'first-point' };
    }

    const p1 = this.draftPoints[0];
    const p2 = { x: imgPt.x, y: imgPt.y };
    const pixelDistance = distance(p1, p2);

    if (pixelDistance < 8) {
      return { status: 'too-short', pixelDistance };
    }

    this.pendingLine = {
      p1: { x: p1.x, y: p1.y },
      p2,
      pixelDistance
    };
    this.isActive = false;
    this.draftPoints = [];
    this.hoverPoint = null;

    return { status: 'ready-for-input', pixelDistance };
  }

  handlePointerMove(imgPt) {
    if (!this.isActive || this.draftPoints.length === 0) return false;
    this.hoverPoint = { x: imgPt.x, y: imgPt.y };
    return true;
  }

  /**
   * Aplica la calibración recibiendo el valor real en milímetros
   * (o en centímetros si el parámetro unitInput es 'cm').
   */
  applyCalibration(value, unitInput = 'mm') {
    const numeric = Number(value);
    if (!Number.isFinite(numeric) || numeric <= 0) return null;

    const realMm = unitInput === 'cm' ? numeric * 10 : numeric;
    const src = this.pendingLine || this.referenceLine;
    if (!src || !src.p1 || !src.p2) return null;

    const pixelDistance = distance(src.p1, src.p2);
    if (pixelDistance < 2) return null;

    this.pixelsPerMm = pixelDistance / realMm;
    this.referenceLine = {
      p1: { x: src.p1.x, y: src.p1.y },
      p2: { x: src.p2.x, y: src.p2.y },
      realMm,
      pixelDistance
    };

    this.pendingLine = null;
    this.draftPoints = [];
    this.hoverPoint = null;
    this.isActive = false;

    return {
      realMm,
      pixelsPerMm: this.pixelsPerMm,
      pixelDistance
    };
  }

  /**
   * Recalcula la escala cuando el usuario arrastra C1 o C2 con el editor de puntos.
   */
  recalculate() {
    if (!this.referenceLine || !this.referenceLine.p1 || !this.referenceLine.p2) {
      return false;
    }
    const d = distance(this.referenceLine.p1, this.referenceLine.p2);
    if (d < 2 || !this.referenceLine.realMm) return false;

    this.referenceLine.pixelDistance = d;
    this.pixelsPerMm = d / this.referenceLine.realMm;
    return true;
  }

  recalibrateFromReference() {
    return this.recalculate();
  }

  updateFromReferenceLine() {
    return this.recalculate();
  }

  updateReferencePoint(index, imgPt) {
    if (!this.referenceLine) return false;
    if (index === 0) {
      this.referenceLine.p1 = { x: imgPt.x, y: imgPt.y };
    } else if (index === 1) {
      this.referenceLine.p2 = { x: imgPt.x, y: imgPt.y };
    }
    return this.recalculate();
  }

  /* ============================================================
     CONVERSIONES GEOMÉTRICAS
     ============================================================ */

  pxToMm(px) {
    if (!this.isCalibrated()) return 0;
    return px / this.pixelsPerMm;
  }

  mmToPx(mm) {
    if (!this.isCalibrated()) return 0;
    return mm * this.pixelsPerMm;
  }

  pxToCm(px) {
    return this.pxToMm(px) / 10;
  }

  getDistanceMm(p1, p2) {
    return this.pxToMm(distance(p1, p2));
  }

  getDistanceCm(p1, p2) {
    return this.getDistanceMm(p1, p2) / 10;
  }

  getDistanceDisplay(p1, p2) {
    return this.formatMm(this.getDistanceMm(p1, p2));
  }

  /* ============================================================
     RENDERIZADO EN EL LIENZO
     ============================================================ */

  draw(ctx, engine) {
    // 1. Línea de calibración aplicada
    if (this.referenceLine && this.referenceLine.p1 && this.referenceLine.p2) {
      const { p1, p2, realMm } = this.referenceLine;
      const color = '#10b981';

      drawSegment(ctx, engine, p1, p2, { color, width: 2.1, dashed: true });
      drawPoint(ctx, engine, p1, color, 'C1');
      drawPoint(ctx, engine, p2, color, 'C2');

      const mid = midpoint(p1, p2);
      const label = `Escala: ${this.formatMm(realMm, 1, 2)}`;
      drawLabelPill(ctx, engine, mid, label, color, -16);
    }

    // 2. Línea pendiente mientras está abierto el modal
    if (this.pendingLine && this.pendingLine.p1 && this.pendingLine.p2) {
      const { p1, p2 } = this.pendingLine;
      const color = '#f59e0b';
      drawSegment(ctx, engine, p1, p2, { color, width: 2.2, dashed: true });
      drawPoint(ctx, engine, p1, color, 'C1');
      drawPoint(ctx, engine, p2, color, 'C2');
    }

    // 3. Borrador en vivo mientras el usuario traza
    if (this.isActive && this.draftPoints.length > 0) {
      const p1 = this.draftPoints[0];
      const color = '#38bdf8';
      if (this.hoverPoint) {
        drawSegment(ctx, engine, p1, this.hoverPoint, { color, width: 1.9, dashed: true });
      }
      drawPoint(ctx, engine, p1, color, 'C1');
    }
  }
}
