/**
 * TraumaPlan Pro — Renderizador Radiográfico de Prótesis de Cadera (hipRenderer.js)
 * Dibuja a escala real (mm) los 6 sistemas de cadera (Thompson, Austin-Moore, Bipolar,
 * ATC No Cementada, ATC Cementada y Revisión) con marcas de COR, Offset y Osteotomía.
 */

import { computeHipGeometryMm } from './hipProsthesisCatalog.js';

const FALLBACK_PX_PER_MM = 4.0;

/**
 * Calcula la transformación exacta en pantalla (origen en COR, escala px/mm y rotación total)
 * usando únicamente engine.imageToScreen para ser 100% compatible con zoom y rotación de placa.
 */
export function getHipScreenTransform(engine, calibration, item) {
  const o = engine.imageToScreen(item.x, item.y);
  const ux = engine.imageToScreen(item.x + 1, item.y);
  const screenPxPerImgPx = Math.hypot(ux.x - o.x, ux.y - o.y) || 1;
  const imgRotRad = Math.atan2(ux.y - o.y, ux.x - o.x);

  const imgPxPerMm = calibration?.isCalibrated()
    ? calibration.pixelsPerMm
    : FALLBACK_PX_PER_MM;

  const scaleFactor = item.sizeScale || 1.0;
  return {
    origin: o,
    pxPerMm: imgPxPerMm * screenPxPerImgPx * scaleFactor,
    totalAngleRad: (item.angleRad || 0) + imgRotRad,
    flip: item.flipped === -1 ? -1 : 1
  };
}

/**
 * Devuelve límites locales aproximados en mm (respecto al COR 0,0) para hit-testing y manejador de giro.
 */
export function getHipLocalBoundsMm(item) {
  const geo = computeHipGeometryMm(item);
  const rTop = Math.max(geo.cupOuterDiameterMm / 2, geo.headDiameterMm / 2) + 6;
  return {
    minX: -geo.lateralOffsetMm - geo.proxWidthMm * 0.75,
    maxX: rTop,
    minY: -rTop,
    maxY: geo.neckVerticalRiseMm + geo.stemLengthMm + 10,
    handleLocalPt: { x: -geo.lateralOffsetMm, y: geo.neckVerticalRiseMm + geo.stemLengthMm + 22 }
  };
}

function drawRoundedWindow(ctx, cx, cy, w, h, r) {
  const x = cx - w / 2;
  const y = cy - h / 2;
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

function drawStemContour(ctx, ox, ny, geo, px, expandMm = 0) {
  const pw = (geo.proxWidthMm / 2 + expandMm) * px;
  const dw = (geo.distalWidthMm / 2 + expandMm) * px;
  const yShoulder = (ny - geo.proxWidthMm * 0.62 - expandMm) * px;
  const yCalcar = (ny + geo.proxWidthMm * 0.36) * px;
  const yMid = (ny + geo.stemLengthMm * 0.48) * px;
  const yTip = (ny + geo.stemLengthMm + expandMm * 1.4) * px;
  const sx = ox * px;
  const bow = geo.spec.id === 'hip_thompson' ? 3.2 * px : 0;

  ctx.beginPath();
  ctx.moveTo(sx - pw * 1.08, yShoulder);
  ctx.quadraticCurveTo(sx - pw * 0.85, yMid, sx - dw + bow * 0.3, yTip - dw * 1.2);
  ctx.quadraticCurveTo(sx + bow * 0.3, yTip + dw * 0.6, sx + dw + bow * 0.3, yTip - dw * 1.2);
  ctx.quadraticCurveTo(sx + pw * 0.92 + bow, yMid, sx + pw * 0.95, yCalcar);
  ctx.quadraticCurveTo(sx + pw * 0.35, yShoulder + pw * 0.2, sx - pw * 1.08, yShoulder);
  ctx.closePath();
}

function drawAcetabularCup(ctx, geo, px, item, strokeColor, fillColor) {
  const rOut = (geo.cupOuterDiameterMm / 2) * px;
  const rIn = (geo.headDiameterMm / 2 + 1.4) * px;
  const incRad = (geo.cupInclinationDeg * Math.PI) / 180;
  // Cara del cotilo mirando inferolateralmente: borde superolateral (PI+inc) -> inferomedial (inc)
  const startA = Math.PI + incRad;
  const endA = Math.PI * 2 + incRad;

  // Manto de cemento acetabular (ATC Cementada)
  if (geo.cementMantleMm > 0) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, rOut + geo.cementMantleMm * px, startA, endA);
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.7)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([4, 3]);
    ctx.stroke();
    ctx.restore();
  }

  // Casquete hemisférico del cotilo
  ctx.beginPath();
  ctx.arc(0, 0, rOut, startA, endA);
  ctx.arc(0, 0, rIn, endA, startA, true);
  ctx.closePath();
  ctx.fillStyle = fillColor;
  ctx.fill();
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Anillo marcador radiopaco ecuatorial en cotilo cementado
  if (geo.spec.id === 'hip_tha_cemented') {
    ctx.beginPath();
    ctx.arc(0, 0, (rOut + rIn) * 0.5, startA + 0.15, endA - 0.15);
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([3, 3]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Tornillos ilíacos opcionales (cuadrante posterosuperior) en ATC No Cementada / Revisión
  if (item.cupScrews && geo.spec.id !== 'hip_tha_cemented') {
    const screwAngles = geo.spec.id === 'hip_revision' ? [-1.18, -0.82, -0.48] : [-1.05, -0.68];
    const sLen = (geo.spec.id === 'hip_revision' ? 28 : 22) * px;
    ctx.save();
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = Math.max(1.8, 3.2 * px * 0.38);
    screwAngles.forEach((a) => {
      const x1 = Math.cos(a) * (rOut - 1.5 * px);
      const y1 = Math.sin(a) * (rOut - 1.5 * px);
      const x2 = Math.cos(a) * (rOut + sLen);
      const y2 = Math.sin(a) * (rOut + sLen);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    });
    ctx.restore();
  }

  // Línea de inclinación acetabular de referencia
  ctx.save();
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
  ctx.lineWidth = 1.1;
  ctx.setLineDash([4, 4]);
  const rExt = rOut + 12 * px;
  ctx.beginPath();
  ctx.moveTo(Math.cos(startA) * rExt, Math.sin(startA) * rExt);
  ctx.lineTo(Math.cos(incRad) * rExt, Math.sin(incRad) * rExt);
  ctx.moveTo(-rExt * 0.9, 0);
  ctx.lineTo(rExt * 0.9, 0);
  ctx.stroke();
  ctx.restore();
}

function drawNeckAndHead(ctx, ox, ny, geo, px, strokeColor, fillColor) {
  const neckLen = Math.hypot(ox, ny) || 1;
  const ux = ox / neckLen;
  const uy = ny / neckLen;
  const nx = -uy;
  const nyv = ux;

  const headR = (geo.headDiameterMm / 2) * px;
  const halfNeck = (geo.spec.isMonoblock ? 6.2 : 5.6) * px;
  const nStart = Math.max(4 * px, headR * 0.45);
  const nEnd = neckLen * 0.88 * px;

  // Cuello protésico
  ctx.beginPath();
  ctx.moveTo(ux * nStart + nx * halfNeck * 0.82, uy * nStart + nyv * halfNeck * 0.82);
  ctx.lineTo(ux * nEnd + nx * halfNeck * 1.25, uy * nEnd + nyv * halfNeck * 1.25);
  ctx.lineTo(ux * nEnd - nx * halfNeck * 1.15, uy * nEnd - nyv * halfNeck * 1.15);
  ctx.lineTo(ux * nStart - nx * halfNeck * 0.82, uy * nStart - nyv * halfNeck * 0.82);
  ctx.closePath();
  ctx.fillStyle = fillColor;
  ctx.fill();
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Collarín calcar prominente (Thompson / Austin-Moore)
  if (geo.spec.hasCollar) {
    const cPos = neckLen * 0.72 * px;
    const cHalfA = halfNeck * 1.55;
    const cHalfB = halfNeck * 2.15;
    ctx.beginPath();
    ctx.moveTo(ux * cPos - nx * cHalfA, uy * cPos - nyv * cHalfA);
    ctx.lineTo(ux * cPos + nx * cHalfB, uy * cPos + nyv * cHalfB);
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = Math.max(2.6, 3.4 * px * 0.45);
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  // Cabeza femoral (o doble casquete Bipolar)
  ctx.beginPath();
  ctx.arc(0, 0, headR, 0, Math.PI * 2);
  ctx.fillStyle = fillColor;
  ctx.fill();
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 2;
  ctx.stroke();

  if (geo.spec.isBipolar) {
    const peR = headR * 0.78;
    const innerR = (geo.innerHeadMm / 2) * px;
    ctx.beginPath();
    ctx.arc(0, 0, peR, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.75)';
    ctx.lineWidth = 1.3;
    ctx.setLineDash([4, 3]);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.beginPath();
    ctx.arc(0, 0, innerR, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
    ctx.fill();
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

function drawBiomechanicalGuides(ctx, ox, ny, geo, px, item, flip) {
  const neckLen = Math.hypot(ox, ny) || 1;
  const ux = ox / neckLen;
  const uy = ny / neckLen;
  const nx = -uy;
  const nyv = ux;

  // Plano de osteotomía del cuello femoral (perpendicular al cuello a nivel del calcar)
  if (item.showOsteotomyGuide) {
    const cutDist = neckLen * 0.74 * px;
    const cx = ux * cutDist;
    const cy = uy * cutDist;
    const span = 22 * px;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx - nx * span, cy - nyv * span);
    ctx.lineTo(cx + nx * span, cy + nyv * span);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([6, 4]);
    ctx.stroke();
    ctx.restore();
  }

  // Centro de Rotación (COR) y línea de Offset femoral horizontal
  if (item.showCorMarker) {
    ctx.save();
    // Eje diafisario del vástago
    ctx.beginPath();
    ctx.moveTo(ox * px, -10 * px);
    ctx.lineTo(ox * px, (ny + geo.stemLengthMm + 6) * px);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.stroke();

    // Línea horizontal de Offset (eje vástago -> COR)
    ctx.beginPath();
    ctx.moveTo(ox * px, 0);
    ctx.lineTo(0, 0);
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 1.3;
    ctx.setLineDash([3, 2]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Cruz COR
    const cr = 6;
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-cr, 0);
    ctx.lineTo(cr, 0);
    ctx.moveTo(0, -cr);
    ctx.lineTo(0, cr);
    ctx.stroke();

    // Etiqueta legible (sin espejar texto cuando es izquierda)
    ctx.translate((ox * px) / 2, -9);
    ctx.scale(flip, 1);
    ctx.font = '700 10px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillStyle = '#6ee7b7';
    ctx.textAlign = 'center';
    ctx.fillText(`Off ${Math.round(geo.lateralOffsetMm)} mm`, 0, 0);
    ctx.restore();
  }
}

/**
 * Dibuja una plantilla de prótesis de cadera completa en el canvas principal.
 */
export function drawHipProsthesis(ctx, engine, calibration, item, opts = {}) {
  const geo = computeHipGeometryMm(item);
  const tf = getHipScreenTransform(engine, calibration, item);
  const px = tf.pxPerMm;
  const ox = -geo.lateralOffsetMm;
  const ny = geo.neckVerticalRiseMm;

  const isSel = Boolean(opts.isSelected);
  const isHov = Boolean(opts.isHovered);
  const alpha = typeof item.opacity === 'number' ? item.opacity : 0.85;
  const strokeColor = isSel ? '#fbbf24' : isHov ? '#7dd3fc' : '#38bdf8';
  const fillColor = isSel ? 'rgba(251, 191, 36, 0.16)' : 'rgba(56, 189, 248, 0.15)';

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(tf.origin.x, tf.origin.y);
  ctx.rotate(tf.totalAngleRad);
  ctx.scale(tf.flip, 1);

  // 1. Manto de cemento femoral (Thompson, ATC Cementada o Bipolar cementada)
  if (geo.cementMantleMm > 0) {
    ctx.save();
    drawStemContour(ctx, ox, ny, geo, px, geo.cementMantleMm);
    ctx.fillStyle = 'rgba(253, 224, 71, 0.08)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.72)';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([4, 3]);
    ctx.stroke();
    ctx.restore();
  }

  // 2. Vástago femoral
  drawStemContour(ctx, ox, ny, geo, px, 0);
  ctx.fillStyle = fillColor;
  ctx.fill();
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = isSel ? 2.4 : 1.9;
  ctx.stroke();

  // 2a. Doble ventana fenestrada + orificio proximal (Austin-Moore)
  if (geo.spec.hasFenestrations) {
    const winW = geo.proxWidthMm * 0.36 * px;
    const winH = geo.stemLengthMm * 0.14 * px;
    const y1 = (ny + geo.stemLengthMm * 0.22) * px;
    const y2 = (ny + geo.stemLengthMm * 0.44) * px;
    ctx.save();
    ctx.fillStyle = 'rgba(9, 13, 20, 0.75)';
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 1.3;
    [y1, y2].forEach((wy) => {
      drawRoundedWindow(ctx, ox * px, wy, winW, winH, 3);
      ctx.fill();
      ctx.stroke();
    });
    // Orificio de extracción en hombro
    ctx.beginPath();
    ctx.arc((ox - geo.proxWidthMm * 0.28) * px, (ny - geo.proxWidthMm * 0.22) * px, 2.6 * px, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // 2b. Estrías longitudinales diafisarias (Vástago de Revisión)
  if (geo.spec.isFluted) {
    ctx.save();
    ctx.strokeStyle = strokeColor;
    ctx.globalAlpha = alpha * 0.7;
    ctx.lineWidth = 1.1;
    const yStart = (ny + geo.stemLengthMm * 0.24) * px;
    const yEnd = (ny + geo.stemLengthMm * 0.94) * px;
    [-0.42, 0, 0.42].forEach((f) => {
      ctx.beginPath();
      ctx.moveTo((ox + geo.proxWidthMm * 0.26 * f) * px, yStart);
      ctx.lineTo((ox + geo.distalWidthMm * 0.48 * f) * px, yEnd);
      ctx.stroke();
    });
    ctx.restore();
  }

  // 2c. Zona porosa proximal (ATC No Cementada)
  if (geo.spec.id === 'hip_tha_uncemented') {
    ctx.save();
    ctx.strokeStyle = strokeColor;
    ctx.globalAlpha = alpha * 0.45;
    ctx.lineWidth = 1;
    const yTopP = (ny - geo.proxWidthMm * 0.25) * px;
    const yBotP = (ny + geo.stemLengthMm * 0.34) * px;
    for (let y = yTopP; y < yBotP; y += Math.max(4, 3.5 * px)) {
      ctx.beginPath();
      ctx.moveTo((ox - geo.proxWidthMm * 0.38) * px, y);
      ctx.lineTo((ox + geo.proxWidthMm * 0.34) * px, y + 3);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 3. Cuello y Cabeza / Copa Bipolar
  drawNeckAndHead(ctx, ox, ny, geo, px, strokeColor, fillColor);

  // 4. Cotilo acetabular (si es ATC o Revisión)
  if (geo.spec.hasCup) {
    drawAcetabularCup(ctx, geo, px, item, strokeColor, fillColor);
  }

  // 5. Guías biomecánicas (COR, Offset, Osteotomía)
  drawBiomechanicalGuides(ctx, ox, ny, geo, px, item, tf.flip);

  // 6. Manejador de rotación en el extremo distal cuando está seleccionada
  if (isSel) {
    const hPt = getHipLocalBoundsMm(item).handleLocalPt;
    const hy = hPt.y * px;
    const hx = hPt.x * px;
    ctx.beginPath();
    ctx.moveTo(hx, (ny + geo.stemLengthMm) * px);
    ctx.lineTo(hx, hy);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(hx, hy, 7, 0, Math.PI * 2);
    ctx.fillStyle = '#0f172a';
    ctx.fill();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  ctx.restore();
}
