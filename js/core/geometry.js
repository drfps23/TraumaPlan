/**
 * TraumaPlan — Motor Geométrico y Evaluador de Pérdida Anatómica
 * Funciones matemáticas puras y utilidades de dibujo compartidas por los 7 módulos.
 */

export const DEG = 180 / Math.PI;
export const RAD = Math.PI / 180;

/* ==================== CÁLCULOS GEOMÉTRICOS ==================== */

export function distance(p1, p2) {
  return Math.hypot(p2.x - p1.x, p2.y - p1.y);
}

export function midpoint(p1, p2) {
  return {
    x: (p1.x + p2.x) / 2,
    y: (p1.y + p2.y) / 2
  };
}

export function normalize(vx, vy) {
  const len = Math.hypot(vx, vy);
  if (len < 1e-9) return { x: 0, y: 0 };
  return { x: vx / len, y: vy / len };
}

/**
 * Ángulo interno en grados (0° a 180°) en el vértice `v` formado por `a -> v -> b`.
 */
export function angle3Points(a, v, b) {
  const v1 = normalize(a.x - v.x, a.y - v.y);
  const v2 = normalize(b.x - v.x, b.y - v.y);
  const dot = Math.max(-1, Math.min(1, v1.x * v2.x + v1.y * v2.y));
  return Math.acos(dot) * DEG;
}

/**
 * Ángulo entre dos rectas definidas por (p1,p2) y (p3,p4).
 * Devuelve ángulo agudo (0-90°), obtuso (90-180°) y ángulo directo entre vectores (0-180°).
 */
export function angleBetweenLines(p1, p2, p3, p4) {
  const v1 = normalize(p2.x - p1.x, p2.y - p1.y);
  const v2 = normalize(p4.x - p3.x, p4.y - p3.y);
  const dot = Math.max(-1, Math.min(1, v1.x * v2.x + v1.y * v2.y));
  const raw = Math.acos(dot) * DEG;
  const acute = raw > 90 ? 180 - raw : raw;
  const obtuse = 180 - acute;
  return { acute, obtuse, raw };
}

/**
 * Ángulo agudo de una línea respecto a la horizontal (0° a 90°).
 */
export function angleToHorizontal(p1, p2) {
  const dx = Math.abs(p2.x - p1.x);
  const dy = Math.abs(p2.y - p1.y);
  return Math.atan2(dy, dx) * DEG;
}

/**
 * Ángulo agudo de una línea respecto a la vertical (0° a 90°).
 */
export function angleToVertical(p1, p2) {
  return 90 - angleToHorizontal(p1, p2);
}

/**
 * Intersección de dos rectas infinitas (p1-p2) y (p3-p4).
 * Fundamental para ángulos entre ejes separados y cálculo de CORA.
 */
export function lineIntersection(p1, p2, p3, p4) {
  const a1 = p2.y - p1.y;
  const b1 = p1.x - p2.x;
  const c1 = a1 * p1.x + b1 * p1.y;

  const a2 = p4.y - p3.y;
  const b2 = p3.x - p4.x;
  const c2 = a2 * p3.x + b2 * p3.y;

  const det = a1 * b2 - a2 * b1;
  if (Math.abs(det) < 1e-6) return null; // Paralelas

  return {
    x: (b2 * c1 - b1 * c2) / det,
    y: (a1 * c2 - a2 * c1) / det
  };
}

/**
 * Proyección ortogonal (pie de la perpendicular) de `pt` sobre la recta (lineP1, lineP2).
 */
export function projectPointOnLine(pt, lineP1, lineP2) {
  const dx = lineP2.x - lineP1.x;
  const dy = lineP2.y - lineP1.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-9) return { x: lineP1.x, y: lineP1.y };

  const t = ((pt.x - lineP1.x) * dx + (pt.y - lineP1.y) * dy) / lenSq;
  return {
    x: lineP1.x + t * dx,
    y: lineP1.y + t * dy
  };
}

/**
 * Distancia perpendicular de un punto `pt` a una recta (lineP1, lineP2) en píxeles.
 */
export function perpendicularDistance(pt, lineP1, lineP2) {
  const proj = projectPointOnLine(pt, lineP1, lineP2);
  return {
    distance: distance(pt, proj),
    projection: proj
  };
}

/**
 * Distancia proyectada a lo largo de un eje (lineP1 -> lineP2) entre dos puntos `a` y `b`.
 * Muy útil para altura radial y varianza cubital siguiendo el eje del radio.
 */
export function distanceAlongAxis(a, b, axisP1, axisP2) {
  const dir = normalize(axisP2.x - axisP1.x, axisP2.y - axisP1.y);
  const projA = projectPointOnLine(a, axisP1, axisP2);
  const projB = projectPointOnLine(b, axisP1, axisP2);
  const signed = (b.x - a.x) * dir.x + (b.y - a.y) * dir.y;
  return {
    distance: Math.abs(signed),
    signed,
    projA,
    projB
  };
}

/* ============ EVALUADOR DE RANGO NORMAL Y PÉRDIDA ANATÓMICA ============ */

/**
 * Compara un valor medido contra su rango fisiológico de referencia y calcula el déficit.
 * @param {number} value - Valor medido
 * @param {object} ref - { min, max, ideal, unit, lowText, highText, mildMargin }
 */
export function evaluateClinicalRange(value, ref) {
  const unit = ref.unit || '°';
  const min = ref.min;
  const max = ref.max;
  const ideal = typeof ref.ideal === 'number' ? ref.ideal : (min + max) / 2;
  const mildMargin = typeof ref.mildMargin === 'number' ? ref.mildMargin : Math.max(3, (max - min) * 0.5);

  const normalText = ref.normalLabel || `${min}${unit} a ${max}${unit}`;

  if (value >= min && value <= max) {
    return {
      status: 'normal',
      normalText,
      deficitText: 'Dentro de rango anatómico normal.'
    };
  }

  if (value < min) {
    const diffFromRange = min - value;
    const diffFromIdeal = ideal - value;
    const status = diffFromRange <= mildMargin ? 'mild' : 'severe';
    const label = ref.lowText || 'Disminución / pérdida';
    return {
      status,
      normalText,
      deficitText: `${label}: −${diffFromIdeal.toFixed(1)}${unit} respecto al valor ideal (${ideal}${unit}).`
    };
  }

  const diffFromRange = value - max;
  const diffFromIdeal = value - ideal;
  const status = diffFromRange <= mildMargin ? 'mild' : 'severe';
  const label = ref.highText || 'Aumento / exceso';
  return {
    status,
    normalText,
    deficitText: `${label}: +${diffFromIdeal.toFixed(1)}${unit} respecto al valor ideal (${ideal}${unit}).`
  };
}

/* ==================== UTILIDADES DE DIBUJO EN CANVAS ==================== */

export function drawPoint(ctx, engine, imgPt, color = '#38bdf8', label = '') {
  const sp = engine.imageToScreen(imgPt.x, imgPt.y);
  ctx.save();
  ctx.fillStyle = '#090d14';
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(sp.x, sp.y, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (label) {
    ctx.font = '700 11px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillStyle = color;
    ctx.fillText(label, sp.x + 8, sp.y - 6);
  }
  ctx.restore();
}

export function drawSegment(ctx, engine, p1, p2, options = {}) {
  const { color = '#38bdf8', width = 2, dashed = false } = options;
  const sp1 = engine.imageToScreen(p1.x, p1.y);
  const sp2 = engine.imageToScreen(p2.x, p2.y);

  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  if (dashed) ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.moveTo(sp1.x, sp1.y);
  ctx.lineTo(sp2.x, sp2.y);
  ctx.stroke();
  ctx.restore();
}

/**
 * Dibuja una línea extendida sutil pasando por p1 y p2 (útil para ejes anatómicos y mecánicos).
 */
export function drawExtendedAxis(ctx, engine, p1, p2, extendPx = 70, options = {}) {
  const { color = '#38bdf8', width = 1.6, dashed = true } = options;
  const dir = normalize(p2.x - p1.x, p2.y - p1.y);
  const a = { x: p1.x - dir.x * extendPx, y: p1.y - dir.y * extendPx };
  const b = { x: p2.x + dir.x * extendPx, y: p2.y + dir.y * extendPx };
  drawSegment(ctx, engine, a, b, { color, width, dashed });
}

export function drawLabelPill(ctx, engine, imgPt, text, color = '#38bdf8', offsetY = -16) {
  const sp = engine.imageToScreen(imgPt.x, imgPt.y);
  const x = sp.x;
  const y = sp.y + offsetY;

  ctx.save();
  ctx.font = '700 12px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  const tw = ctx.measureText(text).width;
  const padX = 8;

  ctx.fillStyle = 'rgba(9, 13, 20, 0.9)';
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(x - tw / 2 - padX, y - 11, tw + padX * 2, 22, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#f8fafc';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
  ctx.restore();
}

export function getStatusColor(status) {
  if (status === 'normal') return '#10b981';
  if (status === 'mild') return '#f59e0b';
  if (status === 'severe') return '#ef4444';
  return '#38bdf8';
}
