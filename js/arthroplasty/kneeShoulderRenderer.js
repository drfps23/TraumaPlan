/**
 * TraumaPlan Pro — Catálogo y Renderizador de Rodilla y Hombro (kneeShoulderRenderer.js)
 * Geometría anatómica continua sin piezas flotantes:
 * - PTR Rodilla (AP bicondílea con espina PE y Lateral curva J de 5 cortes)
 * - Hemiartroplastia y Total Anatómica de Hombro (calota + collarín + aleta lateral + glenoide)
 * - Inversa de Hombro RSA (copa humeral continua + glenosfera + metaglena + tornillos roscados Ø4.5)
 */

import {
  hexToRgba,
  drawHandleNode,
  drawSurgicalScrew
} from './prosthesisPrimitives.js';

const FALLBACK_PX_PER_MM = 4.0;
const DEFAULT_RSA_SCREWS = [-24, 24, -8, 10];
const RSA_HOLE_OFFSETS_MM = [-4.2, 4.2, -1.8, 1.8];

export function ensureShoulderScrews(item, count) {
  const target = Math.max(0, Math.min(4, Number(count) || 0));
  const cur = Array.isArray(item.secScrewsList) ? item.secScrewsList.map((s) => ({ ...s })) : [];
  while (cur.length < target) {
    cur.push({ angleDeg: DEFAULT_RSA_SCREWS[cur.length] ?? 0, lengthMm: 26, diameterMm: 4.5 });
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
        { angleDeg: -24, lengthMm: 26, diameterMm: 4.5 },
        { angleDeg: 24, lengthMm: 24, diameterMm: 4.5 }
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

  if (item.type === 'shoulder_hemi' || item.type === 'shoulder_tsa') {
    const sx = -headR * 0.45;
    const stemRotate = { x: sx, y: headR * 0.65 + stemLen + 18 };
    if (item.type === 'shoulder_hemi') {
      return { stemRotate, secMove: null, secRotate: null, screws: [] };
    }
    const gx = headR * 0.94 + secDx;
    const gy = -headR * 0.22 + secDy;
    const rArm = headR * 0.85 + 9;
    return {
      stemRotate,
      secMove: { x: gx, y: gy },
      secRotate: { x: gx + Math.sin(secRad) * rArm, y: gy - Math.cos(secRad) * rArm },
      screws: []
    };
  }

  // shoulder_rsa
  const sx = -headR - 4;
  const stemRotate = { x: sx, y: headR * 1.1 + stemLen + 18 };
  const cx = secDx;
  const cy = secDy;
  const rArm = headR + 10;
  const secRotate = { x: cx + Math.sin(secRad) * rArm, y: cy - Math.cos(secRad) * rArm };
  const list = Array.isArray(item.secScrewsList) ? item.secScrewsList : [];
  const bxCenter = cx + Math.cos(secRad) * 4.5;
  const byCenter = cy + Math.sin(secRad) * 4.5;

  const screws = list.map((s, index) => {
    const a = (((Number(s.angleDeg) || 0) + (Number(item.secAngleDeg) || 0)) * Math.PI) / 180;
    const len = Math.max(10, Number(s.lengthMm) || 26);
    const holeOff = RSA_HOLE_OFFSETS_MM[index] ?? 0;
    const holeX = bxCenter - Math.sin(secRad) * holeOff;
    const holeY = byCenter + Math.cos(secRad) * holeOff;
    return {
      index,
      baseX: holeX,
      baseY: holeY,
      x: bxCenter + Math.cos(a) * len,
      y: byCenter + Math.sin(a) * len,
      lengthMm: len,
      diameterMm: Number(s.diameterMm) || 4.5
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
    minX: -headR - 34,
    maxX: headR + 30 + Math.max(0, Number(item.secDx || 0)),
    minY: -headR - 14 + Math.min(0, Number(item.secDy || 0)),
    maxY: headR + stemLen + 22,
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
    const scTxt = sc.length ? ` · ${sc.length} torn. Ø4.5 (${sc.map((s) => `${Math.round(s.lengthMm)}mm`).join('/')})` : '';
    return `${spec.name} (${side}) · Glenosfera Ø${item.headMm || 38} mm · Vástago Ø${item.stemSize || 10} mm (${item.neckShaftDeg || 145}°)${scTxt}`;
  }
  return `${spec.name} (${side}) · Cabeza Ø${item.headMm || 46} mm · Vástago Ø${item.stemSize || 10} mm (${item.neckShaftDeg || 135}°)`;
}

/* ============================================================
   1. RODILLA (PTR AP Y LATERAL ANATÓMICAS)
   ============================================================ */
function drawKneeAp(ctx, d, px, item, stroke, fill, lw, flip) {
  const fw = (d.femMlMm / 2) * px;
  const fh = d.femHeightMm * px;
  const tw = (d.tibMlMm / 2) * px;
  const polyH = d.polyMm * px;
  const trayH = d.trayMm * px;
  const keelH = d.keelMm * px;

  // Componente femoral AP (cóndilos anatómicos + escudo troclear + cajón intercondíleo)
  ctx.beginPath();
  ctx.moveTo(-fw, -8 * px);
  ctx.bezierCurveTo(-fw * 1.04, -fh * 0.55, -fw * 0.88, -fh * 0.96, -fw * 0.58, -fh);
  ctx.quadraticCurveTo(0, -fh * 0.92, fw * 0.58, -fh * 0.96);
  ctx.bezierCurveTo(fw * 0.88, -fh * 0.92, fw * 1.04, -fh * 0.55, fw, -8 * px);
  ctx.quadraticCurveTo(fw * 0.92, 1 * px, fw * 0.55, 0);
  ctx.lineTo(fw * 0.22, 0);
  ctx.lineTo(fw * 0.17, -14 * px);
  ctx.quadraticCurveTo(0, -16 * px, -fw * 0.17, -14 * px);
  ctx.lineTo(-fw * 0.22, 0);
  ctx.lineTo(-fw * 0.55, 0);
  ctx.quadraticCurveTo(-fw * 0.92, 1 * px, -fw, -8 * px);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.stroke();

  // Pivotes femorales distales internos (detalle anatómico punteado)
  ctx.save();
  ctx.strokeStyle = hexToRgba(stroke, 0.7);
  ctx.lineWidth = 1.2;
  ctx.setLineDash([3, 2]);
  [-0.52, 0.52].forEach((f) => {
    ctx.strokeRect(fw * f - 2.2 * px, -20 * px, 4.4 * px, 13 * px);
  });
  ctx.restore();

  if (item.hasRevisionStem) {
    const sw = 6.2 * px;
    ctx.fillRect(-sw, -fh - 54 * px, sw * 2, 54 * px);
    ctx.strokeRect(-sw, -fh - 54 * px, sw * 2, 54 * px);
  }

  // Componente tibial independiente (Polietileno con espina + Bandeja + Quilla delta)
  ctx.save();
  ctx.translate(d.secDx * px, (d.polyMm + d.secDy) * px);
  ctx.rotate((d.secAngleDeg * Math.PI) / 180);

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-tw * 0.94, 0);
  ctx.lineTo(-tw * 0.94, -polyH * 0.95);
  ctx.quadraticCurveTo(-tw * 0.5, -polyH * 0.72, -tw * 0.14, -polyH);
  ctx.lineTo(-tw * 0.1, -polyH - 7 * px);
  ctx.lineTo(tw * 0.1, -polyH - 7 * px);
  ctx.lineTo(tw * 0.14, -polyH);
  ctx.quadraticCurveTo(tw * 0.5, -polyH * 0.72, tw * 0.94, -polyH * 0.95);
  ctx.lineTo(tw * 0.94, 0);
  ctx.closePath();
  ctx.fillStyle = 'rgba(203, 213, 225, 0.18)';
  ctx.fill();
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.3;
  ctx.setLineDash([4, 3]);
  ctx.stroke();
  ctx.restore();

  ctx.beginPath();
  ctx.roundRect ? ctx.roundRect(-tw, 0, tw * 2, trayH, 2) : ctx.rect(-tw, 0, tw * 2, trayH);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.stroke();

  const kw = 6 * px;
  ctx.beginPath();
  ctx.moveTo(-tw * 0.52, trayH);
  ctx.lineTo(-kw, trayH + 15 * px);
  ctx.lineTo(-kw * 0.68, trayH + keelH - 3 * px);
  ctx.quadraticCurveTo(0, trayH + keelH + 2 * px, kw * 0.68, trayH + keelH - 3 * px);
  ctx.lineTo(kw, trayH + 15 * px);
  ctx.lineTo(tw * 0.52, trayH);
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

  // Componente femoral Lateral: curva J externa + 5 planos internos de resección + pivote
  ctx.beginPath();
  ctx.moveTo(-halfAp * 0.9, -fh);
  ctx.bezierCurveTo(-halfAp * 1.06, -fh * 0.45, -halfAp * 0.92, -6 * px, -halfAp * 0.52, -1 * px);
  ctx.bezierCurveTo(0, 2 * px, halfAp * 0.65, 2 * px, halfAp * 0.96, -12 * px);
  ctx.bezierCurveTo(halfAp * 1.1, -24 * px, halfAp * 1.02, -fh * 0.64, halfAp * 0.72, -fh * 0.68);
  ctx.lineTo(halfAp * 0.56, -fh * 0.62);
  // 5 planos internos: posterior -> chaflán post -> distal -> chaflán ant -> anterior
  ctx.lineTo(halfAp * 0.56, -16 * px);
  ctx.lineTo(halfAp * 0.3, -8.5 * px);
  ctx.lineTo(-halfAp * 0.34, -8.5 * px);
  ctx.lineTo(-halfAp * 0.64, -18 * px);
  ctx.lineTo(-halfAp * 0.68, -fh * 0.94);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.stroke();

  // Pivote femoral distal interno
  ctx.beginPath();
  ctx.rect(-3 * px, -21 * px, 6 * px, 12.5 * px);
  ctx.fill();
  ctx.stroke();

  // Componente tibial Lateral (Polietileno cóncavo + Bandeja + Quilla inclinada)
  ctx.save();
  ctx.translate(d.secDx * px, (d.polyMm + d.secDy) * px);
  ctx.rotate(totalSlopeRad);

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-tibHalf * 0.94, 0);
  ctx.lineTo(-tibHalf * 0.94, -polyH * 1.05);
  ctx.quadraticCurveTo(0, -polyH * 0.68, tibHalf * 0.94, -polyH * 0.98);
  ctx.lineTo(tibHalf * 0.94, 0);
  ctx.closePath();
  ctx.fillStyle = 'rgba(203, 213, 225, 0.18)';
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
  ctx.moveTo(-kw * 1.25, trayH);
  ctx.lineTo(-kw * 0.7, trayH + keelH - 3 * px);
  ctx.quadraticCurveTo(0, trayH + keelH + 2 * px, kw * 0.65, trayH + keelH - 3 * px);
  ctx.lineTo(kw * 1.15, trayH);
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
   2. HOMBRO (HEMI / TOTAL ANATÓMICA E INVERSA RSA CONTINUAS)
   ============================================================ */
function drawShoulderAnatomic(ctx, px, item, stroke, fill, lw, isTotal) {
  const headR = (Number(item.headMm || 46) / 2) * px;
  const collarR = headR * 0.86;
  const cutRad = ((Number(item.neckShaftDeg) || 135) - 90) * (Math.PI / 180);
  const sinC = Math.sin(cutRad);
  const cosC = Math.cos(cutRad);

  // Extremos exactos del plano de resección (superolateral A e inferomedial calcar B)
  const ax = -collarR * sinC;
  const ay = -collarR * cosC;
  const bx = collarR * sinC;
  const by = collarR * cosC;

  const stemW = Number(item.stemSize || 10) * Number(item.widthScale || 1.0);
  const stemLen = Number(item.stemLengthMm || 115) * Number(item.lengthScale || 1.0) * px;
  const sx = -headR * 0.45;
  const pw = Math.max(6.5, stemW * 0.72) * px;
  const dw = Math.max(3.2, stemW * 0.38) * px;
  const yTip = by + stemLen;

  // 1. Vástago + Metáfisis continua soldada 100% al plano A-B + Aleta lateral
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.lineTo(bx, by);
  // Curva del calcar medial hacia la diáfisis
  ctx.bezierCurveTo(bx - 3 * px, by + 16 * px, sx + pw * 1.1, by + stemLen * 0.25, sx + pw * 0.85, by + stemLen * 0.38);
  ctx.lineTo(sx + dw, yTip - dw * 1.2);
  ctx.quadraticCurveTo(sx, yTip + dw * 0.8, sx - dw, yTip - dw * 1.2);
  ctx.lineTo(sx - pw * 0.9, by + stemLen * 0.35);
  // Aleta lateral metafisaria (para reinserción de troquíter/tuberosidades)
  ctx.quadraticCurveTo(sx - pw * 1.38, by + 4 * px, ax - 3.5 * px, ay + 6 * px);
  ctx.lineTo(ax, ay);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.stroke();

  // Orificios de sutura en la aleta lateral + textura porosa proximal
  ctx.save();
  ctx.fillStyle = 'rgba(9, 13, 20, 0.82)';
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.1;
  [0.25, 0.55].forEach((t) => {
    const hx = ax - 1.2 * px - t * 2.2 * px;
    const hy = ay + 10 * px + t * 14 * px;
    ctx.beginPath();
    ctx.arc(hx, hy, 1.5 * px, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  // Cono Morse interno (acoplamiento cabeza-vástago)
  ctx.rotate(-cutRad);
  ctx.strokeStyle = hexToRgba(stroke, 0.65);
  ctx.setLineDash([3, 2]);
  ctx.strokeRect(-9 * px, -4.5 * px, 9 * px, 9 * px);
  ctx.setLineDash([]);

  // 2. Calota humeral anatómica (espesor real ~0.78 R asentada exactamente sobre x'=0)
  ctx.beginPath();
  ctx.ellipse(0, 0, headR * 0.78, headR, 0, -Math.PI / 2, Math.PI / 2);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.stroke();

  // Línea guía de osteotomía del cuello anatómico
  if (item.showGuides) {
    ctx.beginPath();
    ctx.moveTo(0, -headR * 1.32);
    ctx.lineTo(0, headR * 1.32);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([5, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();

  // 3. Componente glenoideo anatómico (solo Prótesis Total)
  if (isTotal) {
    const gx = (Number(item.headMm || 46) / 2 * 0.94 + Number(item.secDx || 0)) * px;
    const gy = (-Number(item.headMm || 46) / 2 * 0.22 + Number(item.secDy || 0)) * px;
    ctx.save();
    ctx.translate(gx, gy);
    ctx.rotate(((Number(item.secAngleDeg) || 0) * Math.PI) / 180);
    const gh = headR * 0.82;
    const gw = 5.5 * px;
    ctx.beginPath();
    ctx.moveTo(0, -gh);
    ctx.quadraticCurveTo(3.5 * px, 0, 0, gh);
    ctx.lineTo(gw, gh * 0.88);
    ctx.lineTo(gw, 3.8 * px);
    ctx.lineTo(gw + 14 * px, 2.6 * px);
    ctx.lineTo(gw + 14 * px, -2.6 * px);
    ctx.lineTo(gw, -3.8 * px);
    ctx.lineTo(gw, -gh * 0.88);
    ctx.closePath();
    ctx.fillStyle = 'rgba(203, 213, 225, 0.24)';
    ctx.fill();
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1.7;
    ctx.stroke();

    // Marcador radiopaco en la quilla glenoidea
    ctx.beginPath();
    ctx.moveTo(gw + 2 * px, 0);
    ctx.lineTo(gw + 12 * px, 0);
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.restore();
  }
}

function drawShoulderReverse(ctx, handles, px, item, stroke, fill, lw, flip, isSel) {
  const glenoR = (Number(item.headMm || 38) / 2) * px;
  const rsaAngle = Number(item.neckShaftDeg || 145);
  const tiltRad = ((180 - rsaAngle) * Math.PI) / 180;
  const cosT = Math.cos(tiltRad);
  const sinT = Math.sin(tiltRad);

  const stemW = Number(item.stemSize || 10) * Number(item.widthScale || 1.0);
  const stemLen = Number(item.stemLengthMm || 115) * Number(item.lengthScale || 1.0) * px;
  const sx = -glenoR - 4 * px;
  const pw = Math.max(6.5, stemW * 0.72) * px;
  const dw = Math.max(3.2, stemW * 0.38) * px;

  // Puntos exactos de la base posterior de la bandeja epifisaria (conectados al vástago sin hueco)
  const trayBack = glenoR + 8.5 * px;
  const trayHalf = glenoR * 0.78;
  const topX = -trayBack * cosT - trayHalf * sinT;
  const topY = trayBack * sinT - trayHalf * cosT;
  const botX = -trayBack * cosT + trayHalf * sinT;
  const botY = trayBack * sinT + trayHalf * cosT;
  const yTip = botY + stemLen;

  // 1. Vástago humeral + Metáfisis soldados directamente a la bandeja epifisaria
  ctx.beginPath();
  ctx.moveTo(topX, topY);
  ctx.lineTo(botX, botY);
  ctx.bezierCurveTo(botX - 2 * px, botY + 14 * px, sx + pw * 1.05, botY + stemLen * 0.22, sx + pw * 0.85, botY + stemLen * 0.35);
  ctx.lineTo(sx + dw, yTip - dw * 1.2);
  ctx.quadraticCurveTo(sx, yTip + dw * 0.8, sx - dw, yTip - dw * 1.2);
  ctx.lineTo(sx - pw * 0.9, botY + stemLen * 0.32);
  ctx.quadraticCurveTo(sx - pw * 1.25, topY + 20 * px, topX, topY);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.stroke();

  // 2. Bandeja epifisaria metálica + Inserto de polietileno cóncavo
  ctx.save();
  ctx.rotate(-tiltRad);
  const peInR = glenoR + 1.4 * px;
  ctx.beginPath();
  ctx.arc(0, 0, peInR, Math.PI - 0.74, Math.PI + 0.74);
  ctx.lineTo(-trayBack + 3.5 * px, -trayHalf);
  ctx.lineTo(-trayBack + 3.5 * px, trayHalf);
  ctx.closePath();
  ctx.fillStyle = 'rgba(203, 213, 225, 0.24)';
  ctx.fill();
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.beginPath();
  ctx.rect(-trayBack, -trayHalf, 3.5 * px, trayHalf * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.stroke();
  ctx.restore();

  // 3. Glenosfera + Metaglena + Poste central ranurado (independientes)
  const cx = Number(item.secDx || 0) * px;
  const cy = Number(item.secDy || 0) * px;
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
  const bpH = glenoR * 0.74;
  ctx.fillRect(0, -bpH, bpW, bpH * 2);
  ctx.strokeRect(0, -bpH, bpW, bpH * 2);

  // Poste central glenoideo con ranuras de anclaje
  ctx.fillRect(bpW, -3.2 * px, 16 * px, 6.4 * px);
  ctx.strokeRect(bpW, -3.2 * px, 16 * px, 6.4 * px);
  ctx.beginPath();
  [6, 10, 14].forEach((dx) => {
    ctx.moveTo(bpW + dx * px, -3.2 * px);
    ctx.lineTo(bpW + dx * px, 3.2 * px);
  });
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();

  // 4. Tornillos quirúrgicos reales con rosca (Ø4.5 mm) en la metaglena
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
    ctx.translate(x2, y2 - 9);
    ctx.scale(flip, 1);
    ctx.font = '700 9.5px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillStyle = '#fde68a';
    ctx.textAlign = 'center';
    ctx.fillText(`Ø${sc.diameterMm}×${Math.round(sc.lengthMm)}`, 0, 0);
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
  const lw = (Number(item.lineWidth) || 2.0) + (isSel ? 0.45 : isHov ? 0.25 : 0);

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(tf.origin.x, tf.origin.y);
  ctx.rotate(tf.totalAngleRad);
  ctx.scale(tf.flip, 1);

  if (item.type === 'knee_tka') {
    const d = getKneeDimsMm(item);
    if (item.viewMode === 'lat') drawKneeLat(ctx, d, px, item, stroke, fill, lw, tf.flip);
    else drawKneeAp(ctx, d, px, item, stroke, fill, lw, tf.flip);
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
