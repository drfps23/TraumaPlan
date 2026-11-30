/**
 * TraumaPlan Pro — Renderizador Radiográfico de Prótesis de Cadera (hipRenderer.js)
 * Dibuja los 6 sistemas de cadera con acabado anatómico continuo, diferenciación
 * cotilo metálico/polietileno, cono Morse 12/14 y tornillos esponjosos roscados Ø6.5 mm.
 */

import { computeHipGeometryMm } from './hipProsthesisCatalog.js';
import {
  hexToRgba,
  drawHandleNode,
  drawSurgicalScrew
} from './prosthesisPrimitives.js';

export { hexToRgba };

const FALLBACK_PX_PER_MM = 4.0;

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
  const rBase = Math.max(2, rOut - 1.5);
  const rSeat = Math.max(2, rOut - 3.2);

  const screws = list.map((s, index) => {
    const a = ((Number(s.angleDeg) || -45) * Math.PI) / 180;
    const len = Math.max(8, Number(s.lengthMm) || 24);
    return {
      index,
      baseX: cx + Math.cos(a) * rSeat,
      baseY: cy + Math.sin(a) * rSeat,
      x: cx + Math.cos(a) * (rBase + len),
      y: cy + Math.sin(a) * (rBase + len),
      lengthMm: len,
      diameterMm: Number(s.diameterMm) || 6.5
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
  const yShoulder = (ny - geo.proxWidthMm * 0.58 - expandMm) * px;
  const yCalcar = (ny + geo.proxWidthMm * 0.34) * px;
  const yMid = (ny + geo.stemLengthMm * 0.46) * px;
  const yTip = (ny + geo.stemLengthMm + expandMm * 1.4) * px;
  const sx = ox * px;
  const bow = geo.spec.id === 'hip_thompson' ? 3.2 * px : 0;

  ctx.beginPath();
  ctx.moveTo(sx - pw * 1.06, yShoulder);
  ctx.quadraticCurveTo(sx - pw * 0.86, yMid, sx - dw + bow * 0.3, yTip - dw * 1.2);
  ctx.quadraticCurveTo(sx + bow * 0.3, yTip + dw * 0.65, sx + dw + bow * 0.3, yTip - dw * 1.2);
  ctx.quadraticCurveTo(sx + pw * 0.9 + bow, yMid, sx + pw * 0.92, yCalcar);
  ctx.quadraticCurveTo(sx + pw * 0.32, yShoulder + pw * 0.14, sx - pw * 1.06, yShoulder);
  ctx.closePath();
}

function drawAcetabularCup(ctx, geo, handles, px, stroke, fill, lw, flip, isSel) {
  const cx = geo.cupDx * px;
  const cy = geo.cupDy * px;
  const rOut = (geo.cupOuterDiameterMm / 2) * px;
  const rIn = Math.min(rOut * 0.78, (geo.headDiameterMm / 2 + 1.2) * px);
  const incRad = (geo.cupInclinationDeg * Math.PI) / 180;
  const startA = Math.PI + incRad;
  const endA = Math.PI * 2 + incRad;
  const isCemented = geo.spec.id === 'hip_tha_cemented';

  ctx.save();
  ctx.translate(cx, cy);

  if (geo.cementMantleMm > 0) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, rOut + geo.cementMantleMm * px, startA, endA);
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.8)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([4, 3]);
    ctx.stroke();
    ctx.restore();
  }

  if (isCemented) {
    // Cotilo de polietileno cementado con anillo radiopaco ecuatorial
    ctx.beginPath();
    ctx.arc(0, 0, rOut, startA, endA);
    ctx.arc(0, 0, rIn, endA, startA, true);
    ctx.closePath();
    ctx.fillStyle = 'rgba(203, 213, 225, 0.22)';
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, (rOut + rIn) * 0.52, startA + 0.12, endA - 0.12);
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([3, 3]);
    ctx.stroke();
    ctx.setLineDash([]);
  } else {
    // Cotilo metálico press-fit + inserto de polietileno interno diferenciado
    const rShellIn = Math.max(rIn + 1.5 * px, rOut - 3.4 * px);

    // Casquete metálico externo
    ctx.beginPath();
    ctx.arc(0, 0, rOut, startA, endA);
    ctx.arc(0, 0, rShellIn, endA, startA, true);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.stroke();

    // Inserto de polietileno interno
    ctx.beginPath();
    ctx.arc(0, 0, rShellIn, startA, endA);
    ctx.arc(0, 0, rIn, endA, startA, true);
    ctx.closePath();
    ctx.fillStyle = 'rgba(203, 213, 225, 0.18)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.72)';
    ctx.lineWidth = 1.1;
    ctx.setLineDash([3, 2]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Textura porosa / trabéculas sobre la cúpula metálica externa
    ctx.beginPath();
    const steps = 14;
    for (let i = 1; i < steps; i++) {
      const a = startA + ((endA - startA) * i) / steps;
      ctx.moveTo(Math.cos(a) * rOut, Math.sin(a) * rOut);
      ctx.lineTo(Math.cos(a) * (rOut + 1.5 * px), Math.sin(a) * (rOut + 1.5 * px));
    }
    ctx.strokeStyle = hexToRgba(stroke, 0.65);
    ctx.lineWidth = 1.1;
    ctx.stroke();
  }

  // Referencia de inclinación acetabular
  ctx.save();
  ctx.strokeStyle = hexToRgba(stroke, 0.5);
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

  // Tornillos esponjosos acetabulares reales (Ø6.5 mm con cabeza asentada y rosca)
  handles.screws.forEach((sc) => {
    const x1 = sc.baseX * px;
    const y1 = sc.baseY * px;
    const x2 = sc.x * px;
    const y2 = sc.y * px;

    drawSurgicalScrew(ctx, x1, y1, x2, y2, sc.diameterMm * px, {
      stroke,
      fill: hexToRgba(stroke, 0.3),
      lineWidth: lw
    });

    ctx.save();
    ctx.translate(x2, y2 - 10);
    ctx.scale(flip, 1);
    ctx.font = '700 9.5px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillStyle = '#fde68a';
    ctx.textAlign = 'center';
    ctx.fillText(`Ø${sc.diameterMm}×${Math.round(sc.lengthMm)}`, 0, 0);
    ctx.restore();

    if (isSel) {
      drawHandleNode(ctx, x2, y2, '#fbbf24', '#0f172a', 5.5);
    }
  });

  // Nodos de control de la copa (mover en verde, rotar en amarillo)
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
  const halfNeck = (geo.spec.isMonoblock ? 6.0 : 5.4) * px;
  const nStart = Math.max(3.5 * px, headR * 0.42);
  const nEnd = neckLen * 0.96 * px;

  // Cuello protésico con ensanchamiento continuo hacia la metáfisis
  ctx.beginPath();
  ctx.moveTo(ux * nStart + nx * halfNeck * 0.78, uy * nStart + nyv * halfNeck * 0.78);
  ctx.lineTo(ux * nEnd + nx * halfNeck * 1.35, uy * nEnd + nyv * halfNeck * 1.35);
  ctx.lineTo(ux * nEnd - nx * halfNeck * 1.25, uy * nEnd - nyv * halfNeck * 1.25);
  ctx.lineTo(ux * nStart - nx * halfNeck * 0.78, uy * nStart - nyv * halfNeck * 0.78);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.stroke();

  // Línea de cono Morse 12/14 en sistemas modulares
  if (!geo.spec.isMonoblock) {
    const mPos = Math.min(nEnd - 3 * px, headR * 0.98);
    ctx.beginPath();
    ctx.moveTo(ux * mPos - nx * halfNeck * 0.85, uy * mPos - nyv * halfNeck * 0.85);
    ctx.lineTo(ux * mPos + nx * halfNeck * 0.85, uy * mPos + nyv * halfNeck * 0.85);
    ctx.strokeStyle = hexToRgba(stroke, 0.85);
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  // Collarín calcar prominente (Thompson / Austin-Moore)
  if (geo.spec.hasCollar) {
    const cPos = neckLen * 0.72 * px;
    ctx.beginPath();
    ctx.moveTo(ux * cPos - nx * halfNeck * 1.55, uy * cPos - nyv * halfNeck * 1.55);
    ctx.lineTo(ux * cPos + nx * halfNeck * 2.15, uy * cPos + nyv * halfNeck * 2.15);
    ctx.strokeStyle = stroke;
    ctx.lineWidth = Math.max(2.8, lw * 1.55);
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  // Cabeza femoral o doble casquete Bipolar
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
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.8)';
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
  const lw = (Number(item.lineWidth) || 2.0) + (isSel ? 0.45 : isHov ? 0.25 : 0);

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
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.75)';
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
    ctx.globalAlpha = alpha * 0.72;
    ctx.lineWidth = 1.1;
    [-0.42, 0, 0.42].forEach((f) => {
      ctx.beginPath();
      ctx.moveTo((ox + geo.proxWidthMm * 0.26 * f) * px, (ny + geo.stemLengthMm * 0.24) * px);
      ctx.lineTo((ox + geo.distalWidthMm * 0.48 * f) * px, (ny + geo.stemLengthMm * 0.94) * px);
      ctx.stroke();
    });
    ctx.restore();
  }

  if (geo.spec.id === 'hip_tha_uncemented') {
    ctx.save();
    ctx.strokeStyle = hexToRgba(stroke, 0.45);
    ctx.lineWidth = 1;
    const yTopP = (ny - geo.proxWidthMm * 0.22) * px;
    const yBotP = (ny + geo.stemLengthMm * 0.33) * px;
    for (let y = yTopP; y < yBotP; y += Math.max(4, 3.6 * px)) {
      ctx.beginPath();
      ctx.moveTo((ox - geo.proxWidthMm * 0.36) * px, y);
      ctx.lineTo((ox + geo.proxWidthMm * 0.34) * px, y + 3);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawNeckAndHead(ctx, ox, ny, geo, px, stroke, fill, lw);

  if (geo.spec.hasCup) {
    drawAcetabularCup(ctx, geo, handles, px, stroke, fill, lw, tf.flip, isSel);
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
