/**
 * TraumaPlan — Motor de Calibración Radiográfica y Unidades (mm / cm)
 * La línea de referencia solo es visible durante el trazado inicial; una vez aplicada
 * la calibración, desaparece de la radiografía manteniendo la escala real activa
 * y el cambio instantáneo entre milímetros (mm) y centímetros (cm).
 */

import {
  distance,
  drawPoint,
  drawSegment
} from './geometry.js';

export class CalibrationManager {
  constructor() {
    this.isActive = false;
    this.draftPoints = [];
    this.hoverPoint = null;
    this.pendingLine = null; // { p1, p2, pixelDistance } solo mientras está abierto el modal
    this.referenceLine = null; // { realMm, pixelDistance } sin p1/p2 para no dejar trazos ni puntos fantasma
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
   * Aplica la calibración y oculta inmediatamente la línea auxiliar del lienzo.
   */
  applyCalibration(value, unitInput = 'mm') {
    const numeric = Number(value);
    if (!Number.isFinite(numeric) || numeric <= 0) return null;

    const realMm = unitInput === 'cm' ? numeric * 10 : numeric;
    const src = this.pendingLine;
    const pixelDistance = src ? distance(src.p1, src.p2) : this.referenceLine?.pixelDistance || 0;
    if (pixelDistance < 2) return null;

    this.pixelsPerMm = pixelDistance / realMm;
    this.referenceLine = {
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

  /* ============================================================
     SERIALIZACIÓN PARA HISTORIAL DESHACER, PERFILES Y .TRAUMA
     ============================================================ */

  exportState() {
    if (!this.isCalibrated()) return null;
    return {
      realMm: this.referenceLine.realMm,
      pixelDistance: this.referenceLine.pixelDistance || 0,
      pixelsPerMm: this.pixelsPerMm
    };
  }

  importState(data) {
    this.reset();
    if (!data || !data.pixelsPerMm || data.pixelsPerMm <= 0) return;
    const realMm = Number(data.realMm) || 25;
    const pixelDistance = Number(data.pixelDistance) || data.pixelsPerMm * realMm;
    this.pixelsPerMm = Number(data.pixelsPerMm);
    this.referenceLine = { realMm, pixelDistance };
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
     RENDERIZADO EN EL LIENZO (SOLO DURANTE EL TRAZADO ACTIVO)
     ============================================================ */

  draw(ctx, engine) {
    // 1. Línea temporal únicamente mientras el modal de calibración está abierto
    if (this.pendingLine && this.pendingLine.p1 && this.pendingLine.p2) {
      const { p1, p2 } = this.pendingLine;
      const color = '#f59e0b';
      drawSegment(ctx, engine, p1, p2, { color, width: 2.2, dashed: true });
      drawPoint(ctx, engine, p1, color, 'C1');
      drawPoint(ctx, engine, p2, color, 'C2');
      return;
    }

    // 2. Borrador en vivo mientras el usuario marca los 2 extremos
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
