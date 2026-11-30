/**
 * TraumaPlan Pro — Renderizador Radiográfico de Prótesis de Cadera (hipRenderer.js)
 * Soporta color y grosor personalizables, escala libre de vástago (grosor/longitud),
 * copa acetabular movible y rotable de forma independiente y tornillos orientables en mm.
 */

import { computeHipGeometryMm } from './hipProsthesisCatalog.js';

const FALLBACK_PX_PER_MM = 4.0;

export function hexToRgba(hex, alpha = 0.16) {
  const clean = String(hex || '#38bdf8').replace('#', '').trim();
  const full = clean.length === 3
    ? clean.split('').map((c) => c + c).join('')
    : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return `rgba(56, 189, 248, ${alpha})`;
  return `rgba(${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}, ${alpha})`;
}

export function getHipScreenTransform(engine, calibration, item) {
  const o = engine.imageToScreen(item.x, item.y);
  const ux = engine.imageToScreen(item.x + 1, item.y);
  const screenPxPerImgPx = Math.hypot(ux.x - o.x, ux.y - o.y) || 1;
  const imgRotRad = Math.atan2(ux.y - o.y, ux.x - o.x);
  const imgPxPerMm = calibration?.isCalibrated() ? calibration.pixelsPerMm : FALLBACK_PX_PER_MM;

  return {
    origin: o,
    pxPerMm: imgPxPerMm * screenPxPerImgPx * (item.sizeScale || 1.0),
    totalAngleRad: (item.angleRad || 0) + imgRotRad,
    flip: item.flipped === -1 ? -1 : 1
  };
}

/**
 * Devuelve todos los nodos interactivos en mm locales (vástago, copa y cada tornillo).
 */
export function getHipHandlesLocalMm(item) {
  const geo = computeHipGeometryMm(item);
  const stemRotate = {
    x: -geo.lateralOffsetMm,
    y: geo.neckVerticalRiseMm + geo.stemLengthMm + 20
  };

  if (!geo.spec.hasCup) {
    return { stemRotate, cupMove: null, cupRotate: null, screws: [] };
  }

  const cx = geo.cupDx;
  const cy = geo.cupDy;
  const rOut = geo.cupOuterDiameterMm / 2;
  const incRad = (geo.cupInclinationDeg * Math.PI) / 180;
  const rimAngle = Math.PI + incRad;
  const cupMove = { x: cx, y: cy };
  const cupRotate = {
    x: cx + Math.cos(rimAngle) * (rOut + 10),
    y: cy + Math.sin(rimAngle) * (rOut + 10)
  };

  const list = Array.isArray(item.cupScrewsList) ? item.cupScrewsList : [];
  const screws = list.map((s, index) => {
    const a = ((Number(s.angleDeg) || -45) * Math.PI) / 180;
    const len = Math.max(8, Number(s.lengthMm) || 24);
    const rBase = Math.max(2, rOut - 1.5);
    return {
      index,
      baseX: cx + Math.cos(a) * rBase,
      baseY: cy + Math.sin(a) * rBase,
      x: cx + Math.cos(a) * (rBase + len),
      y: cy + Math.sin(a) * (rBase + len),
      lengthMm: len
    };
  });

  return { stemRotate, cupMove, cupRotate, screws };
}

export function getHipLocalBoundsMm(item) {
  const geo = computeHipGeometryMm(item);
  const handles = getHipHandlesLocalMm(item);
  const rHead = geo.headDiameterMm / 2 + 6;
  const rCup = geo.cupOuterDiameterMm / 2 + 8;

  let minX = Math.min(-geo.lateralOffsetMm - geo.proxWidthMm * 0.85, -rHead);
  let maxX = rHead;
  let minY = -rHead;
  let maxY = geo.neckVerticalRiseMm + geo.stemLengthMm + 10;

  if (geo.spec.hasCup) {
    minX = Math.min(minX, geo.cupDx - rCup);
    maxX = Math.max(maxX, geo.cupDx + rCup);
    minY = Math.min(minY, geo.cupDy - rCup);
    maxY = Math.max(maxY, geo.cupDy + rCup);
  }

  return { minX, maxX, minY, maxY, handleLocalPt: handles.stemRotate };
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

function drawHandleNode(ctx, x, y, stroke, fill = '#0f172a', r = 6.5) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

function drawAcetabularCup(ctx, geo, handles, px, item, stroke, fill, lw, flip, isSel) {
  const cx = geo.cupDx * px;
  const cy = geo.cupDy * px;
  const rOut = (geo.cupOuterDiameterMm / 2) * px;
  const rIn = Math.min(rOut * 0.82, (geo.headDiameterMm / 2 + 1.4) * px);
  const incRad = (geo.cupInclinationDeg * Math.PI) / 180;
  const startA = Math.PI + incRad;
  const endA = Math.PI * 2 + incRad;

  ctx.save();
  ctx.translate(cx, cy);

  if (geo.cementMantleMm > 0) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, rOut + geo.cementMantleMm * px, startA, endA);
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.78)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([4, 3]);
    ctx.stroke();
    ctx.restore();
  }

  ctx.beginPath();
  ctx.arc(0, 0, rOut, startA, endA);
  ctx.arc(0, 0, rIn, endA, startA, true);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.stroke();

  if (geo.spec.id === 'hip_tha_cemented') {
    ctx.beginPath();
    ctx.arc(0, 0, (rOut + rIn) * 0.5, startA + 0.15, endA - 0.15);
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([3, 3]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Línea de inclinación acetabular + lectura del ángulo
  ctx.save();
  ctx.strokeStyle = hexToRgba(stroke, 0.55);
  ctx.lineWidth = 1.1;
  ctx.setLineDash([4, 4]);
  const rExt = rOut + 10 * px;
  ctx.beginPath();
  ctx.moveTo(Math.cos(startA) * rExt, Math.sin(startA) * rExt);
  ctx.lineTo(Math.cos(incRad) * rExt, Math.sin(incRad) * rExt);
  ctx.moveTo(-rExt * 0.85, 0);
  ctx.lineTo(rExt * 0.85, 0);
  ctx.stroke();
  ctx.restore();

  ctx.restore();

  // Tornillos acetabulares individuales (orientables y medibles en mm)
  handles.screws.forEach((sc) => {
    const x1 = sc.baseX * px;
    const y1 = sc.baseY * px;
    const x2 = sc.x * px;
    const y2 = sc.y * px;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = stroke;
    ctx.lineWidth = Math.max(2, lw * 1.15);
    ctx.lineCap = 'round';
    ctx.stroke();

    // Etiqueta de longitud del tornillo junto a la punta
    ctx.translate(x2, y2 - 9);
    ctx.scale(flip, 1);
    ctx.font = '700 9.5px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillStyle = '#fde68a';
    ctx.textAlign = 'center';
    ctx.fillText(`${Math.round(sc.lengthMm)}mm`, 0, 0);
    ctx.restore();

    if (isSel) {
      drawHandleNode(ctx, x2, y2, '#fbbf24', '#0f172a', 5.5);
    }
  });

  // Controles de la copa cuando la prótesis está seleccionada
  if (isSel && handles.cupMove && handles.cupRotate) {
    const rx = handles.cupRotate.x * px;
    const ry = handles.cupRotate.y * px;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(startA) * rOut, cy + Math.sin(startA) * rOut);
    ctx.lineTo(rx, ry);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.3;
    ctx.stroke();

    drawHandleNode(ctx, rx, ry, '#fbbf24', '#0f172a', 6);
    drawHandleNode(ctx, cx, cy, '#34d399', 'rgba(15, 23, 42, 0.85)', 6.5);

    ctx.translate(rx, ry - 11);
    ctx.scale(flip, 1);
    ctx.font = '700 10px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillStyle = '#fde68a';
    ctx.textAlign = 'center';
    ctx.fillText(`${Math.round(geo.cupInclinationDeg)}°`, 0, 0);
    ctx.restore();
  }
}

function drawNeckAndHead(ctx, ox, ny, geo, px, stroke, fill, lw) {
  const neckLen = Math.hypot(ox, ny) || 1;
  const ux = ox / neckLen;
  const uy = ny / neckLen;
  const nx = -uy;
  const nyv = ux;

  const headR = (geo.headDiameterMm / 2) * px;
  const halfNeck = (geo.spec.isMonoblock ? 6.2 : 5.6) * px;
  const nStart = Math.max(4 * px, headR * 0.45);
  const nEnd = neckLen * 0.88 * px;

  ctx.beginPath();
  ctx.moveTo(ux * nStart + nx * halfNeck * 0.82, uy * nStart + nyv * halfNeck * 0.82);
  ctx.lineTo(ux * nEnd + nx * halfNeck * 1.25, uy * nEnd + nyv * halfNeck * 1.25);
  ctx.lineTo(ux * nEnd - nx * halfNeck * 1.15, uy * nEnd - nyv * halfNeck * 1.15);
  ctx.lineTo(ux * nStart - nx * halfNeck * 0.82, uy * nStart - nyv * halfNeck * 0.82);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.stroke();

  if (geo.spec.hasCollar) {
    const cPos = neckLen * 0.72 * px;
    ctx.beginPath();
    ctx.moveTo(ux * cPos - nx * halfNeck * 1.55, uy * cPos - nyv * halfNeck * 1.55);
    ctx.lineTo(ux * cPos + nx * halfNeck * 2.15, uy * cPos + nyv * halfNeck * 2.15);
    ctx.strokeStyle = stroke;
    ctx.lineWidth = Math.max(2.6, lw * 1.5);
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.arc(0, 0, headR, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.stroke();

  if (geo.spec.isBipolar) {
    ctx.beginPath();
    ctx.arc(0, 0, headR * 0.78, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.78)';
    ctx.lineWidth = 1.3;
    ctx.setLineDash([4, 3]);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.beginPath();
    ctx.arc(0, 0, (geo.innerHeadMm / 2) * px, 0, Math.PI * 2);
    ctx.fillStyle = hexToRgba(stroke, 0.28);
    ctx.fill();
    ctx.strokeStyle = stroke;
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

  if (item.showOsteotomyGuide) {
    const cutDist = neckLen * 0.74 * px;
    const span = 22 * px;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(ux * cutDist - nx * span, uy * cutDist - nyv * span);
    ctx.lineTo(ux * cutDist + nx * span, uy * cutDist + nyv * span);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 4]);
    ctx.stroke();
    ctx.restore();
  }

  if (item.showCorMarker) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(ox * px, -10 * px);
    ctx.lineTo(ox * px, (ny + geo.stemLengthMm + 6) * px);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.42)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(ox * px, 0);
    ctx.lineTo(0, 0);
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 1.3;
    ctx.setLineDash([3, 2]);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-6, 0);
    ctx.lineTo(6, 0);
    ctx.moveTo(0, -6);
    ctx.lineTo(0, 6);
    ctx.stroke();

    ctx.translate((ox * px) / 2, -9);
    ctx.scale(flip, 1);
    ctx.font = '700 10px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillStyle = '#6ee7b7';
    ctx.textAlign = 'center';
    ctx.fillText(`Off ${Math.round(geo.lateralOffsetMm)} mm`, 0, 0);
    ctx.restore();
  }
}

export function drawHipProsthesis(ctx, engine, calibration, item, opts = {}) {
  const geo = computeHipGeometryMm(item);
  const handles = getHipHandlesLocalMm(item);
  const tf = getHipScreenTransform(engine, calibration, item);
  const px = tf.pxPerMm;
  const ox = -geo.lateralOffsetMm;
  const ny = geo.neckVerticalRiseMm;

  const isSel = Boolean(opts.isSelected);
  const isHov = Boolean(opts.isHovered);
  const alpha = typeof item.opacity === 'number' ? item.opacity : 0.85;
  const stroke = item.color || '#38bdf8';
  const fill = hexToRgba(stroke, isSel ? 0.2 : 0.14);
  const lw = (Number(item.lineWidth) || 2.0) + (isSel ? 0.5 : isHov ? 0.25 : 0);

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(tf.origin.x, tf.origin.y);
  ctx.rotate(tf.totalAngleRad);
  ctx.scale(tf.flip, 1);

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

  drawStemContour(ctx, ox, ny, geo, px, 0);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.stroke();

  if (geo.spec.hasFenestrations) {
    const winW = geo.proxWidthMm * 0.36 * px;
    const winH = geo.stemLengthMm * 0.14 * px;
    ctx.save();
    ctx.fillStyle = 'rgba(9, 13, 20, 0.75)';
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.3;
    [0.22, 0.44].forEach((f) => {
      drawRoundedWindow(ctx, ox * px, (ny + geo.stemLengthMm * f) * px, winW, winH, 3);
      ctx.fill();
      ctx.stroke();
    });
    ctx.beginPath();
    ctx.arc((ox - geo.proxWidthMm * 0.28) * px, (ny - geo.proxWidthMm * 0.22) * px, 2.6 * px, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  if (geo.spec.isFluted) {
    ctx.save();
    ctx.strokeStyle = stroke;
    ctx.globalAlpha = alpha * 0.7;
    ctx.lineWidth = 1.1;
    [-0.42, 0, 0.42].forEach((f) => {
      ctx.beginPath();
      ctx.moveTo((ox + geo.proxWidthMm * 0.26 * f) * px, (ny + geo.stemLengthMm * 0.24) * px);
      ctx.lineTo((ox + geo.distalWidthMm * 0.48 * f) * px, (ny + geo.stemLengthMm * 0.94) * px);
      ctx.stroke();
    });
    ctx.restore();
  }

  drawNeckAndHead(ctx, ox, ny, geo, px, stroke, fill, lw);

  if (geo.spec.hasCup) {
    drawAcetabularCup(ctx, geo, handles, px, item, stroke, fill, lw, tf.flip, isSel);
  }

  drawBiomechanicalGuides(ctx, ox, ny, geo, px, item, tf.flip);

  if (isSel) {
    const hx = handles.stemRotate.x * px;
    const hy = handles.stemRotate.y * px;
    ctx.beginPath();
    ctx.moveTo(hx, (ny + geo.stemLengthMm) * px);
    ctx.lineTo(hx, hy);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    drawHandleNode(ctx, hx, hy, '#fbbf24', '#0f172a', 7);
  }

  ctx.restore();
}
