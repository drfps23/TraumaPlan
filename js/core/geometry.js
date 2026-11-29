/**
 * TraumaPlan — Motor Geométrico, Evaluador Clínico y Dibujo de Etiquetas
 * Funciones matemáticas puras y utilidades de renderizado compartidas por los 7 módulos.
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
 * Distancia mínima desde un punto `pt` hasta el segmento finito (a -> b).
 * Usado para detectar clic derecho o selección sobre líneas de una medición.
 */
export function pointToSegmentDistance(pt, a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-9) return distance(pt, a);

  let t = ((pt.x - a.x) * dx + (pt.y - a.y) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(pt.x - (a.x + t * dx), pt.y - (a.y + t * dy));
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

export function angleToHorizontal(p1, p2) {
  const dx = Math.abs(p2.x - p1.x);
  const dy = Math.abs(p2.y - p1.y);
  return Math.atan2(dy, dx) * DEG;
}

export function angleToVertical(p1, p2) {
  return 90 - angleToHorizontal(p1, p2);
}

/**
 * Intersección de dos rectas infinitas (p1-p2) y (p3-p4).
 * Base para ángulos entre ejes separados y localización de CORA.
 */
export function lineIntersection(p1, p2, p3, p4) {
  const a1 = p2.y - p1.y;
  const b1 = p1.x - p2.x;
  const c1 = a1 * p1.x + b1 * p1.y;

  const a2 = p4.y - p3.y;
  const b2 = p3.x - p4.x;
  const c2 = a2 * p3.x + b2 * p3.y;

  const det = a1 * b2 - a2 * b1;
  if (Math.abs(det) < 1e-6) return null;

  return {
    x: (b2 * c1 - b1 * c2) / det,
    y: (a1 * c2 - a2 * c1) / det
  };
}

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

export function perpendicularDistance(pt, lineP1, lineP2) {
  const proj = projectPointOnLine(pt, lineP1, lineP2);
  return {
    distance: distance(pt, proj),
    projection: proj
  };
}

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

function traceRoundedRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export function drawPoint(ctx, engine, imgPt, color = '#38bdf8', label = '', radius = 4.5) {
  const sp = engine.imageToScreen(imgPt.x, imgPt.y);
  ctx.save();
  ctx.fillStyle = '#090d14';
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(sp.x, sp.y, radius, 0, Math.PI * 2);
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
  const { color = '#38bdf8', width = 2.2, dashed = false } = options;
  const sp1 = engine.imageToScreen(p1.x, p1.y);
  const sp2 = engine.imageToScreen(p2.x, p2.y);

  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  if (dashed) ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.moveTo(sp1.x, sp1.y);
  ctx.lineTo(sp2.x, sp2.y);
  ctx.stroke();
  ctx.restore();
}

export function drawExtendedAxis(ctx, engine, p1, p2, extendPx = 70, options = {}) {
  const { color = '#38bdf8', width = 1.8, dashed = true } = options;
  const dir = normalize(p2.x - p1.x, p2.y - p1.y);
  const a = { x: p1.x - dir.x * extendPx, y: p1.y - dir.y * extendPx };
  const b = { x: p2.x + dir.x * extendPx, y: p2.y + dir.y * extendPx };
  drawSegment(ctx, engine, a, b, { color, width, dashed });
}

/**
 * Etiqueta simple (compatibilidad con trazos auxiliares).
 */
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
  traceRoundedRect(ctx, x - tw / 2 - padX, y - 11, tw + padX * 2, 22, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#f8fafc';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
  ctx.restore();
}

/**
 * Cuadro clínico de resultado en 2 líneas (Nombre arriba / Medición abajo).
 * Arrastrable libremente incluso fuera de la radiografía, con línea guía hacia el ángulo.
 */
export function drawMeasurementBox(ctx, engine, measurement, anchorImgPt, options = {}) {
  const color = measurement.color || options.color || getStatusColor(measurement.result?.status);
  const title = measurement.customName || options.title || measurement.tool?.name || 'Medición';
  const valueText = measurement.result?.displayValue || '';
  const baseFont = measurement.fontSize || 12;

  const anchorScreen = engine.imageToScreen(anchorImgPt.x, anchorImgPt.y);

  // Posición del cuadro: si el usuario lo movió, usar labelPos (en coords de imagen); si no, sobre el ancla
  let boxCenterScreen;
  if (measurement.labelPos) {
    boxCenterScreen = engine.imageToScreen(measurement.labelPos.x, measurement.labelPos.y);
  } else {
    boxCenterScreen = {
      x: anchorScreen.x,
      y: anchorScreen.y + (options.defaultOffsetY ?? -34)
    };
  }

  ctx.save();

  const titleSize = Math.max(9, baseFont - 2);
  const valSize = baseFont + 2;
  const fontFamily = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';

  ctx.font = `600 ${titleSize}px ${fontFamily}`;
  const titleW = ctx.measureText(title).width;

  ctx.font = `800 ${valSize}px ${fontFamily}`;
  const valW = ctx.measureText(valueText).width;

  const padX = 11;
  const padY = 6;
  const gapY = 3;
  const boxW = Math.max(titleW, valW) + padX * 2 + 4;
  const boxH = titleSize + valSize + gapY + padY * 2;

  const left = boxCenterScreen.x - boxW / 2;
  const top = boxCenterScreen.y - boxH / 2;

  // Línea guía punteada desde el ángulo hasta el cuadro cuando está separado
  const distToAnchor = Math.hypot(
    boxCenterScreen.x - anchorScreen.x,
    boxCenterScreen.y - anchorScreen.y
  );

  if (distToAnchor > 18) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.65;
    ctx.lineWidth = 1.25;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(anchorScreen.x, anchorScreen.y);
    ctx.lineTo(boxCenterScreen.x, boxCenterScreen.y);
    ctx.stroke();
    ctx.restore();
  }

  // Fondo del cuadro
  ctx.fillStyle = 'rgba(9, 13, 20, 0.94)';
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  traceRoundedRect(ctx, left, top, boxW, boxH, 7);
  ctx.fill();
  ctx.stroke();

  // Barra lateral de color identificativo
  ctx.fillStyle = color;
  traceRoundedRect(ctx, left + 2, top + 4, 3, boxH - 8, 2);
  ctx.fill();

  // Línea 1: Nombre de la medición
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.font = `600 ${titleSize}px ${fontFamily}`;
  ctx.fillStyle = '#cbd5e1';
  ctx.fillText(title, boxCenterScreen.x + 1, top + padY);

  // Línea 2: Resultado numérico destacado
  ctx.font = `800 ${valSize}px ${fontFamily}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(valueText, boxCenterScreen.x + 1, top + padY + titleSize + gapY);

  ctx.restore();

  // Guardar geometría en pantalla para que PointEditor detecte arrastre y clic derecho
  measurement._labelBox = {
    x: left,
    y: top,
    w: boxW,
    h: boxH,
    cx: boxCenterScreen.x,
    cy: boxCenterScreen.y
  };
  measurement._anchorImgPt = anchorImgPt;
}

export function getStatusColor(status) {
  if (status === 'normal') return '#10b981';
  if (status === 'mild') return '#f59e0b';
  if (status === 'severe') return '#ef4444';
  return '#38bdf8';
}
