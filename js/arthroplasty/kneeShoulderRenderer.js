/**
 * TraumaPlan Pro — Catálogo y Renderizador de Rodilla y Hombro (kneeShoulderRenderer.js)
 * Soporta color/grosor libres, escala/ancho/longitud ajustables, componente secundario
 * independiente (tibia en PTR, glenoide/glenosfera en hombro) y tornillos orientables en RSA.
 */

import { hexToRgba } from './hipRenderer.js';

const FALLBACK_PX_PER_MM = 4.0;
const DEFAULT_RSA_SCREWS = [-24, 24, -8, 10];

export function ensureShoulderScrews(item, count) {
  const target = Math.max(0, Math.min(4, Number(count) || 0));
  const cur = Array.isArray(item.secScrewsList) ? item.secScrewsList.map((s) => ({ ...s })) : [];
  while (cur.length < target) {
    cur.push({ angleDeg: DEFAULT_RSA_SCREWS[cur.length] ?? 0, lengthMm: 26 });
  }
  return cur.slice(0, target);
}

const BASE_VISUAL = {
  color: '#38bdf8',
  lineWidth: 2.0,
  sizeScale: 1.0,
  widthScale: 1.0,
  lengthScale: 1.0,
  secDx: 0,
  secDy: 0,
  secAngleDeg: 0
};

export const KNEE_SHOULDER_SYSTEMS = {
  knee_tka: {
    id: 'knee_tka',
    joint: 'knee',
    name: 'Prótesis Total de Rodilla (PTR)',
    shortName: 'PTR Rodilla',
    category: 'Artroplastia Total de Rodilla (AP / Lateral)',
    hasSecondary: true,
    secondaryLabel: 'Tibia',
    hasSecScrews: false,
    sizeOptions: [1, 2, 3, 4, 5, 6, 7, 8],
    polyOptionsMm: [8, 9, 10, 12, 14, 16, 18],
    valgusOptionsDeg: [4, 5, 6, 7, 8],
    slopeOptionsDeg: [0, 3, 5, 7, 9],
    defaults: {
      ...BASE_VISUAL,
      size: 4,
      viewMode: 'ap',
      polyMm: 10,
      valgusCutDeg: 6,
      tibialSlopeDeg: 3,
      hasRevisionStem: false,
      showGuides: true,
      secScrewsList: []
    }
  },
  shoulder_hemi: {
    id: 'shoulder_hemi',
    joint: 'shoulder',
    name: 'Hemiartroplastia de Hombro',
    shortName: 'Hemi Hombro',
    category: 'Hemiartroplastia Humeral Anatómica',
    hasSecondary: false,
    hasSecScrews: false,
    headOptionsMm: [38, 40, 42, 44, 46, 48, 50, 52, 54, 56],
    stemSizes: [6, 8, 10, 12, 14, 16],
    defaults: {
      ...BASE_VISUAL,
      headMm: 46,
      stemSize: 10,
      stemLengthMm: 115,
      neckShaftDeg: 135,
      showGuides: true,
      secScrewsList: []
    }
  },
  shoulder_tsa: {
    id: 'shoulder_tsa',
    joint: 'shoulder',
    name: 'Prótesis Total Anatómica de Hombro',
    shortName: 'Total Hombro',
    category: 'Artroplastia Total Anatómica (Humeral + Glenoide)',
    hasSecondary: true,
    secondaryLabel: 'Glenoide',
    hasSecScrews: false,
    headOptionsMm: [38, 40, 42, 44, 46, 48, 50, 52, 54, 56],
    stemSizes: [6, 8, 10, 12, 14, 16],
    defaults: {
      ...BASE_VISUAL,
      headMm: 46,
      stemSize: 10,
      stemLengthMm: 115,
      neckShaftDeg: 135,
      showGuides: true,
      secScrewsList: []
    }
  },
  shoulder_rsa: {
    id: 'shoulder_rsa',
    joint: 'shoulder',
    name: 'Prótesis Inversa de Hombro (RSA)',
    shortName: 'Inversa Hombro',
    category: 'Artroplastia Reversa (Glenosfera + Metaglena)',
    hasSecondary: true,
    secondaryLabel: 'Glenosfera',
    hasSecScrews: true,
    glenoOptionsMm: [34, 36, 38, 40, 42, 44],
    stemSizes: [6, 8, 10, 12, 14, 16],
    rsaAngleOptionsDeg: [135, 145, 155],
    defaults: {
      ...BASE_VISUAL,
      headMm: 38,
      stemSize: 10,
      stemLengthMm: 115,
      neckShaftDeg: 145,
      showGuides: true,
      secScrewsList: [
        { angleDeg: -24, lengthMm: 26 },
        { angleDeg: 24, lengthMm: 24 }
      ]
    }
  }
};

export const KNEE_SHOULDER_LIST = Object.values(KNEE_SHOULDER_SYSTEMS);

function getScreenTransform(engine, calibration, item) {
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

function getKneeDimsMm(item) {
  const sz = Number(item.size || 4);
  const ws = Number(item.widthScale || 1.0);
  const ls = Number(item.lengthScale || 1.0);
  return {
    femMlMm: (56 + (sz - 1) * 4) * ws,
    femApMm: (52 + (sz - 1) * 3.5) * ws,
    femHeightMm: (46 + (sz - 1) * 3) * ls,
    tibMlMm: (60 + (sz - 1) * 4) * ws,
    tibApMm: (40 + (sz - 1) * 2.8) * ws,
    polyMm: Number(item.polyMm || 10),
    trayMm: 4.5,
    keelMm: (item.hasRevisionStem ? 95 : 36) * ls,
    valgusDeg: Number(item.valgusCutDeg ?? 6),
    slopeDeg: Number(item.tibialSlopeDeg ?? 3),
    secDx: Number(item.secDx || 0),
    secDy: Number(item.secDy || 0),
    secAngleDeg: Number(item.secAngleDeg || 0)
  };
}

function drawHandleNode(ctx, x, y, stroke, fill = '#0f172a', r = 6) {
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

/**
 * Devuelve todos los nodos interactivos en mm locales (rotación principal,
 * movimiento/rotación del componente secundario y puntas de tornillos RSA).
 */
export function getKneeShoulderHandlesLocalMm(item) {
  const secDx = Number(item.secDx || 0);
  const secDy = Number(item.secDy || 0);
  const secRad = ((Number(item.secAngleDeg) || 0) * Math.PI) / 180;

  if (item.type === 'knee_tka') {
    const d = getKneeDimsMm(item);
    const stemRotate = { x: 0, y: -(d.femHeightMm + (item.hasRevisionStem ? 64 : 22)) };
    const secMove = { x: secDx, y: d.polyMm + secDy };
    const rArm = (item.viewMode === 'lat' ? d.tibApMm : d.tibMlMm) * 0.55 + 10;
    const secRotate = {
      x: secMove.x + Math.cos(secRad) * rArm,
      y: secMove.y + Math.sin(secRad) * rArm
    };
    return { stemRotate, secMove, secRotate, screws: [] };
  }

  const headR = Number(item.headMm || 44) / 2;
  const stemLen = Number(item.stemLengthMm || 115) * Number(item.lengthScale || 1.0);
  const stemRotate = { x: -headR - 8, y: stemLen + 26 };

  if (item.type === 'shoulder_hemi') {
    return { stemRotate, secMove: null, secRotate: null, screws: [] };
  }

  if (item.type === 'shoulder_tsa') {
    const gx = headR + 4 + secDx;
    const gy = secDy;
    const rArm = headR * 0.9 + 10;
    return {
      stemRotate,
      secMove: { x: gx, y: gy },
      secRotate: { x: gx + Math.sin(secRad) * rArm, y: gy - Math.cos(secRad) * rArm },
      screws: []
    };
  }

  // shoulder_rsa: glenosfera + metaglena + tornillos orientables
  const cx = secDx;
  const cy = secDy;
  const rArm = headR + 10;
  const secRotate = { x: cx + Math.sin(secRad) * rArm, y: cy - Math.cos(secRad) * rArm };
  const list = Array.isArray(item.secScrewsList) ? item.secScrewsList : [];
  const screws = list.map((s, index) => {
    const a = (((Number(s.angleDeg) || 0) + (Number(item.secAngleDeg) || 0)) * Math.PI) / 180;
    const len = Math.max(10, Number(s.lengthMm) || 26);
    const bx = cx + Math.cos(secRad) * 4.5;
    const by = cy + Math.sin(secRad) * 4.5;
    return {
      index,
      baseX: bx,
      baseY: by,
      x: bx + Math.cos(a) * len,
      y: by + Math.sin(a) * len,
      lengthMm: len
    };
  });
  return { stemRotate, secMove: { x: cx, y: cy }, secRotate, screws };
}

export function getKneeShoulderLocalBoundsMm(item) {
  const handles = getKneeShoulderHandlesLocalMm(item);
  if (item.type === 'knee_tka') {
    const d = getKneeDimsMm(item);
    const halfW = (item.viewMode === 'lat' ? d.femApMm : d.tibMlMm) * 0.6 + Math.abs(d.secDx);
    return {
      minX: -halfW,
      maxX: halfW,
      minY: -(d.femHeightMm + (item.hasRevisionStem ? 60 : 14)),
      maxY: d.polyMm + d.trayMm + d.keelMm + Math.max(0, d.secDy) + 12,
      handleLocalPt: handles.stemRotate
    };
  }
  const headR = Number(item.headMm || 44) / 2;
  const stemLen = Number(item.stemLengthMm || 115) * Number(item.lengthScale || 1.0);
  return {
    minX: -headR - 36,
    maxX: headR + 30 + Math.max(0, Number(item.secDx || 0)),
    minY: -headR - 16 + Math.min(0, Number(item.secDy || 0)),
    maxY: stemLen + 28,
    handleLocalPt: handles.stemRotate
  };
}

export function describeKneeShoulderProsthesis(item) {
  const spec = KNEE_SHOULDER_SYSTEMS[item.type];
  if (!spec) return 'Prótesis';
  const side = item.flipped === -1 ? 'Izquierda' : 'Derecha';

  if (item.type === 'knee_tka') {
    const mode = item.viewMode === 'lat' ? 'Lateral' : 'AP';
    const extra = item.hasRevisionStem ? ' · Vástago revisión' : '';
    return `${spec.name} (${side}, ${mode}) · Talla ${item.size || 4} · PE ${item.polyMm || 10} mm · Valgo ${item.valgusCutDeg ?? 6}° / Pendiente ${item.tibialSlopeDeg ?? 3}°${extra}`;
  }
  if (item.type === 'shoulder_rsa') {
    const sc = Array.isArray(item.secScrewsList) ? item.secScrewsList : [];
    const scTxt = sc.length ? ` · ${sc.length} torn. (${sc.map((s) => `${Math.round(s.lengthMm)}mm`).join('/')})` : '';
    return `${spec.name} (${side}) · Glenosfera Ø${item.headMm || 38} mm · Vástago Ø${item.stemSize || 10} mm (${item.neckShaftDeg || 145}°)${scTxt}`;
  }
  return `${spec.name} (${side}) · Cabeza Ø${item.headMm || 46} mm · Vástago Ø${item.stemSize || 10} mm (${item.neckShaftDeg || 135}°)`;
}

/* ============================================================
   RENDERIZADO DE RODILLA (PTR AP Y LATERAL)
   ============================================================ */
function drawKneeAp(ctx, d, px, item, stroke, fill, lw, flip, isSel) {
  const fw = (d.femMlMm / 2) * px;
  const fh = d.femHeightMm * px;
  const tw = (d.tibMlMm / 2) * px;
  const polyH = d.polyMm * px;
  const trayH = d.trayMm * px;
  const keelH = d.keelMm * px;

  // Componente femoral AP
  ctx.beginPath();
  ctx.moveTo(-fw, -6 * px);
  ctx.quadraticCurveTo(-fw * 1.02, -fh * 0.72, -fw * 0.72, -fh);
  ctx.lineTo(fw * 0.72, -fh);
  ctx.quadraticCurveTo(fw * 1.02, -fh * 0.72, fw, -6 * px);
  ctx.quadraticCurveTo(fw * 0.92, 0, fw * 0.55, 0);
  ctx.lineTo(fw * 0.22, 0);
  ctx.lineTo(fw * 0.16, -13 * px);
  ctx.lineTo(-fw * 0.16, -13 * px);
  ctx.lineTo(-fw * 0.22, 0);
  ctx.lineTo(-fw * 0.55, 0);
  ctx.quadraticCurveTo(-fw * 0.92, 0, -fw, -6 * px);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.stroke();

  if (item.hasRevisionStem) {
    const sw = 6.5 * px;
    ctx.fillRect(-sw, -fh - 54 * px, sw * 2, 54 * px);
    ctx.strokeRect(-sw, -fh - 54 * px, sw * 2, 54 * px);
  }

  // Componente tibial independiente (secDx, secDy, secAngleDeg)
  ctx.save();
  ctx.translate(d.secDx * px, (d.polyMm + d.secDy) * px);
  ctx.rotate((d.secAngleDeg * Math.PI) / 180);

  ctx.save();
  ctx.beginPath();
  ctx.rect(-tw * 0.94, -polyH, tw * 1.88, polyH);
  ctx.fillStyle = 'rgba(148, 163, 184, 0.2)';
  ctx.fill();
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.3;
  ctx.setLineDash([4, 3]);
  ctx.stroke();
  ctx.restore();

  ctx.beginPath();
  ctx.rect(-tw, 0, tw * 2, trayH);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.stroke();

  const kw = 6 * px;
  ctx.beginPath();
  ctx.moveTo(-tw * 0.48, trayH);
  ctx.lineTo(-kw, trayH + 14 * px);
  ctx.lineTo(-kw * 0.72, trayH + keelH);
  ctx.lineTo(kw * 0.72, trayH + keelH);
  ctx.lineTo(kw, trayH + 14 * px);
  ctx.lineTo(tw * 0.48, trayH);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (item.showGuides) {
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(-tw * 1.3, trayH);
    ctx.lineTo(tw * 1.3, trayH);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();

  if (item.showGuides) {
    ctx.save();
    const axisLen = fh + 42 * px;
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(0, -axisLen);
    ctx.lineTo(0, polyH + trayH + keelH * 0.5);
    ctx.stroke();

    const vRad = (d.valgusDeg * Math.PI) / 180;
    ctx.strokeStyle = stroke;
    ctx.beginPath();
    ctx.moveTo(0, -8 * px);
    ctx.lineTo(-Math.sin(vRad) * axisLen, -Math.cos(vRad) * axisLen);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.translate(0, -axisLen - 6);
    ctx.scale(flip, 1);
    ctx.font = '700 10px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillStyle = '#7dd3fc';
    ctx.textAlign = 'center';
    ctx.fillText(`Valgo ${d.valgusDeg}° · PE ${d.polyMm} mm`, 0, 0);
    ctx.restore();
  }
}

function drawKneeLat(ctx, d, px, item, stroke, fill, lw, flip) {
  const halfAp = (d.femApMm / 2) * px;
  const fh = d.femHeightMm * px;
  const tibHalf = (d.tibApMm / 2) * px;
  const polyH = d.polyMm * px;
  const trayH = d.trayMm * px;
  const keelH = d.keelMm * px;
  const totalSlopeRad = ((d.slopeDeg + d.secAngleDeg) * Math.PI) / 180;

  ctx.beginPath();
  ctx.moveTo(-halfAp * 0.92, -fh);
  ctx.quadraticCurveTo(-halfAp * 1.05, -fh * 0.3, -halfAp * 0.72, -2 * px);
  ctx.quadraticCurveTo(-halfAp * 0.1, 2 * px, halfAp * 0.42, 0);
  ctx.quadraticCurveTo(halfAp * 1.08, -6 * px, halfAp * 0.95, -fh * 0.56);
  ctx.lineTo(halfAp * 0.62, -fh * 0.6);
  ctx.lineTo(halfAp * 0.62, -16 * px);
  ctx.lineTo(halfAp * 0.34, -9 * px);
  ctx.lineTo(-halfAp * 0.36, -9 * px);
  ctx.lineTo(-halfAp * 0.66, -18 * px);
  ctx.lineTo(-halfAp * 0.66, -fh * 0.92);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.stroke();

  ctx.save();
  ctx.translate(d.secDx * px, (d.polyMm + d.secDy) * px);
  ctx.rotate(totalSlopeRad);

  ctx.save();
  ctx.beginPath();
  ctx.rect(-tibHalf * 0.94, -polyH, tibHalf * 1.88, polyH);
  ctx.fillStyle = 'rgba(148, 163, 184, 0.2)';
  ctx.fill();
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.3;
  ctx.setLineDash([4, 3]);
  ctx.stroke();
  ctx.restore();

  ctx.beginPath();
  ctx.rect(-tibHalf, 0, tibHalf * 2, trayH);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.stroke();

  const kw = 6 * px;
  ctx.beginPath();
  ctx.moveTo(-kw, trayH);
  ctx.lineTo(-kw * 0.65, trayH + keelH);
  ctx.lineTo(kw * 0.65, trayH + keelH);
  ctx.lineTo(kw, trayH);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (item.showGuides) {
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(-tibHalf * 1.3, trayH);
    ctx.lineTo(tibHalf * 1.3, trayH);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.translate(0, trayH + keelH + 14);
    ctx.scale(flip, 1);
    ctx.font = '700 10px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillStyle = '#fbbf24';
    ctx.textAlign = 'center';
    ctx.fillText(`Pendiente ${Math.round(d.slopeDeg + d.secAngleDeg)}° · PE ${d.polyMm} mm`, 0, 0);
  }
  ctx.restore();
}

/* ============================================================
   RENDERIZADO DE HOMBRO (HEMI, TOTAL ANATÓMICA E INVERSA RSA)
   ============================================================ */
function drawHumeralStem(ctx, sx, yTop, item, px, stroke, fill, lw) {
  const stemSize = Number(item.stemSize || 10) * Number(item.widthScale || 1.0);
  const stemLen = Number(item.stemLengthMm || 115) * Number(item.lengthScale || 1.0);
  const pw = Math.max(7, stemSize * 0.88) * px;
  const dw = Math.max(3.5, stemSize * 0.42) * px;
  const lenPx = stemLen * px;

  ctx.beginPath();
  ctx.moveTo(sx - pw, yTop);
  ctx.quadraticCurveTo(sx - pw * 0.72, yTop + lenPx * 0.45, sx - dw, yTop + lenPx - dw);
  ctx.quadraticCurveTo(sx, yTop + lenPx + dw * 0.5, sx + dw, yTop + lenPx - dw);
  ctx.quadraticCurveTo(sx + pw * 0.75, yTop + lenPx * 0.45, sx + pw * 0.92, yTop + 12 * px);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.stroke();
}

function drawShoulderAnatomic(ctx, px, item, stroke, fill, lw, isTotal) {
  const headR = (Number(item.headMm || 46) / 2) * px;
  const cutAngle = ((item.neckShaftDeg || 135) - 90) * (Math.PI / 180);

  drawHumeralStem(ctx, -headR * 0.72, headR * 0.35, item, px, stroke, fill, lw);

  ctx.save();
  ctx.rotate(-cutAngle);
  ctx.beginPath();
  ctx.arc(0, 0, headR, -Math.PI / 2, Math.PI / 2);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.stroke();

  if (item.showGuides) {
    ctx.beginPath();
    ctx.moveTo(0, -headR * 1.35);
    ctx.lineTo(0, headR * 1.35);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([5, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();

  if (isTotal) {
    const gx = (Number(item.headMm || 46) / 2 + 4 + Number(item.secDx || 0)) * px;
    const gy = Number(item.secDy || 0) * px;
    ctx.save();
    ctx.translate(gx, gy);
    ctx.rotate(((Number(item.secAngleDeg) || 0) * Math.PI) / 180);
    const gh = headR * 0.85;
    const gw = 5 * px;
    ctx.beginPath();
    ctx.moveTo(0, -gh);
    ctx.quadraticCurveTo(3 * px, 0, 0, gh);
    ctx.lineTo(gw, gh * 0.9);
    ctx.lineTo(gw, 4 * px);
    ctx.lineTo(gw + 13 * px, 3 * px);
    ctx.lineTo(gw + 13 * px, -3 * px);
    ctx.lineTo(gw, -4 * px);
    ctx.lineTo(gw, -gh * 0.9);
    ctx.closePath();
    ctx.fillStyle = 'rgba(148, 163, 184, 0.25)';
    ctx.fill();
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1.7;
    ctx.stroke();
    ctx.restore();
  }
}

function drawShoulderReverse(ctx, handles, px, item, stroke, fill, lw, flip, isSel) {
  const glenoR = (Number(item.headMm || 38) / 2) * px;
  const tiltRad = ((180 - Number(item.neckShaftDeg || 145)) * Math.PI) / 180;
  const cx = Number(item.secDx || 0) * px;
  const cy = Number(item.secDy || 0) * px;

  // Copa humeral + vástago humeral
  ctx.save();
  ctx.translate(-glenoR * 0.25, 0);
  ctx.rotate(tiltRad);
  ctx.beginPath();
  ctx.arc(0, 0, glenoR + 6 * px, Math.PI * 0.62, Math.PI * 1.38);
  ctx.arc(0, 0, glenoR + 1.5 * px, Math.PI * 1.38, Math.PI * 0.62, true);
  ctx.closePath();
  ctx.fillStyle = 'rgba(148, 163, 184, 0.28)';
  ctx.fill();
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();

  drawHumeralStem(ctx, -glenoR - 10 * px, glenoR * 0.25, item, px, stroke, fill, lw);

  // Glenosfera + Metaglena independientes (secDx, secDy, secAngleDeg)
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(((Number(item.secAngleDeg) || 0) * Math.PI) / 180);

  ctx.beginPath();
  ctx.arc(0, 0, glenoR, Math.PI / 2, (3 * Math.PI) / 2);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.stroke();

  const bpW = 4.5 * px;
  const bpH = glenoR * 0.72;
  ctx.fillRect(0, -bpH, bpW, bpH * 2);
  ctx.strokeRect(0, -bpH, bpW, bpH * 2);
  ctx.fillRect(bpW, -3 * px, 15 * px, 6 * px);
  ctx.strokeRect(bpW, -3 * px, 15 * px, 6 * px);
  ctx.restore();

  // Tornillos orientables de metaglena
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
    ctx.lineWidth = Math.max(2, lw * 1.1);
    ctx.lineCap = 'round';
    ctx.stroke();

    ctx.translate(x2, y2 - 8);
    ctx.scale(flip, 1);
    ctx.font = '700 9.5px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillStyle = '#fde68a';
    ctx.textAlign = 'center';
    ctx.fillText(`${Math.round(sc.lengthMm)}mm`, 0, 0);
    ctx.restore();

    if (isSel) drawHandleNode(ctx, x2, y2, '#fbbf24', '#0f172a', 5.5);
  });
}

export function drawKneeShoulderProsthesis(ctx, engine, calibration, item, opts = {}) {
  const tf = getScreenTransform(engine, calibration, item);
  const handles = getKneeShoulderHandlesLocalMm(item);
  const px = tf.pxPerMm;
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

  if (item.type === 'knee_tka') {
    const d = getKneeDimsMm(item);
    if (item.viewMode === 'lat') drawKneeLat(ctx, d, px, item, stroke, fill, lw, tf.flip);
    else drawKneeAp(ctx, d, px, item, stroke, fill, lw, tf.flip, isSel);
  } else if (item.type === 'shoulder_rsa') {
    drawShoulderReverse(ctx, handles, px, item, stroke, fill, lw, tf.flip, isSel);
  } else {
    drawShoulderAnatomic(ctx, px, item, stroke, fill, lw, item.type === 'shoulder_tsa');
  }

  if (isSel) {
    drawHandleNode(ctx, handles.stemRotate.x * px, handles.stemRotate.y * px, '#fbbf24', '#0f172a', 7);
    if (handles.secMove && handles.secRotate) {
      ctx.beginPath();
      ctx.moveTo(handles.secMove.x * px, handles.secMove.y * px);
      ctx.lineTo(handles.secRotate.x * px, handles.secRotate.y * px);
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.7)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      drawHandleNode(ctx, handles.secMove.x * px, handles.secMove.y * px, '#34d399', 'rgba(15,23,42,0.85)', 6.5);
      drawHandleNode(ctx, handles.secRotate.x * px, handles.secRotate.y * px, '#fbbf24', '#0f172a', 6);
    }
  }

  ctx.restore();
}
