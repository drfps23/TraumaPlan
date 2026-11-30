/**
 * TraumaPlan Pro — Catálogo y Renderizador de Rodilla y Hombro (kneeShoulderRenderer.js)
 * Siluetas radiográficas anatómicas a escala real en mm:
 * - PTR Rodilla: AP (troclea asimétrica, cajón PS, quilla delta) y Lateral (curva J de 5 cortes)
 * - Hemiartroplastia y Total Anatómica de Hombro: casquete esférico real (h ≈ 0.39·Ø), aleta lateral y glenoide concéntrica
 * - Inversa de Hombro (RSA): glenosfera, metaglena con tornillo central Ø6.5 + tornillos periféricos Ø4.5 y vástago continuo
 */

import {
  hexToRgba,
  drawHandleNode,
  drawSurgicalScrew
} from './prosthesisPrimitives.js';

const FALLBACK_PX_PER_MM = 4.0;
const DEFAULT_RSA_SCREWS = [-24, 24, -10, 10];
const RSA_HOLE_OFFSETS_MM = [-5.2, 5.2, -2.5, 2.5];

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

/**
 * Calcula la geometría esférica real de una cabeza humeral anatómica en mm:
 * base a = Ø/2, espesor h = 0.39·Ø, radio de curvatura verdadero R = (a²+h²)/(2h).
 */
function getAnatomicShoulderGeomMm(item) {
  const headD = Number(item.headMm || 46);
  const baseR = headD / 2;
  const capH = headD * 0.39;
  const sphereR = (baseR * baseR + capH * capH) / (2 * capH);
  const sphereBack = sphereR - capH;
  const theta = Math.asin(Math.min(0.999, baseR / sphereR));
  const cutRad = ((Number(item.neckShaftDeg) || 135) - 90) * (Math.PI / 180);
  const sinC = Math.sin(cutRad);
  const cosC = Math.cos(cutRad);

  // Centro de rotación esférico en coordenadas locales (sin rotar)
  const corX = -sphereBack * cosC;
  const corY = sphereBack * sinC;
  const collarR = baseR * 0.84;
  // Offset medial anatómico (~8.5 mm lateral al COR)
  const stemAxisX = corX - 8.5;
  const stemLen = Number(item.stemLengthMm || 115) * Number(item.lengthScale || 1.0);
  const stemW = Number(item.stemSize || 10) * Number(item.widthScale || 1.0);

  return {
    headD, baseR, capH, sphereR, sphereBack, theta,
    cutRad, sinC, cosC, corX, corY, collarR,
    stemAxisX, stemLen, stemW,
    ax: -collarR * sinC, ay: -collarR * cosC,
    bx: collarR * sinC, by: collarR * cosC,
    glenoidBaseX: corX + sphereR + 1.8,
    glenoidBaseY: corY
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

  if (item.type === 'shoulder_hemi' || item.type === 'shoulder_tsa') {
    const g = getAnatomicShoulderGeomMm(item);
    const stemRotate = { x: g.stemAxisX, y: g.by + g.stemLen + 18 };
    if (item.type === 'shoulder_hemi') {
      return { stemRotate, secMove: null, secRotate: null, screws: [] };
    }
    const gx = g.glenoidBaseX + secDx;
    const gy = g.glenoidBaseY + secDy;
    const rArm = g.baseR * 0.85 + 9;
    return {
      stemRotate,
      secMove: { x: gx, y: gy },
      secRotate: { x: gx + Math.sin(secRad) * rArm, y: gy - Math.cos(secRad) * rArm },
      screws: []
    };
  }

  // shoulder_rsa
  const glenoR = Number(item.headMm || 38) / 2;
  const tiltRad = ((180 - Number(item.neckShaftDeg || 145)) * Math.PI) / 180;
  const stemLen = Number(item.stemLengthMm || 115) * Number(item.lengthScale || 1.0);
  const sx = -(glenoR + 8) * Math.cos(tiltRad) - 2;
  const botY = (glenoR + 8.5) * Math.sin(tiltRad) + glenoR * 0.78 * Math.cos(tiltRad);
  const stemRotate = { x: sx, y: botY + stemLen + 18 };

  const cx = secDx;
  const cy = secDy;
  const rArm = glenoR + 10;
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
    minX: -headR - 32,
    maxX: headR + 34 + Math.max(0, Number(item.secDx || 0)),
    minY: -headR - 14 + Math.min(0, Number(item.secDy || 0)),
    maxY: headR + stemLen + 24,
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

  // Componente femoral AP: escudo troclear con ligera elevación lateral + cóndilos + cajón PS
  ctx.beginPath();
  ctx.moveTo(-fw, -8 * px);
  ctx.bezierCurveTo(-fw * 1.04, -fh * 0.52, -fw * 0.88, -fh * 0.98, -fw * 0.56, -fh * 1.04);
  ctx.quadraticCurveTo(0, -fh * 0.88, fw * 0.54, -fh * 0.94);
  ctx.bezierCurveTo(fw * 0.86, -fh * 0.88, fw * 1.04, -fh * 0.5, fw, -8 * px);
  ctx.quadraticCurveTo(fw * 0.9, 1.5 * px, fw * 0.56, 0);
  ctx.lineTo(fw * 0.22, 0);
  ctx.lineTo(fw * 0.17, -14 * px);
  ctx.quadraticCurveTo(0, -16 * px, -fw * 0.17, -14 * px);
  ctx.lineTo(-fw * 0.22, 0);
  ctx.lineTo(-fw * 0.56, 0);
  ctx.quadraticCurveTo(-fw * 0.9, 1.5 * px, -fw, -8 * px);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.stroke();

  // Cajón intercondíleo interno y pivotes distales
  ctx.save();
  ctx.strokeStyle = hexToRgba(stroke, 0.72);
  ctx.lineWidth = 1.2;
  ctx.setLineDash([3, 2]);
  ctx.strokeRect(-fw * 0.17, -26 * px, fw * 0.34, 12 * px);
  [-0.54, 0.54].forEach((f) => {
    ctx.strokeRect(fw * f - 2.1 * px, -19 * px, 4.2 * px, 12 * px);
  });
  ctx.restore();

  if (item.hasRevisionStem) {
    const sw = 6.2 * px;
    ctx.fillRect(-sw, -fh - 54 * px, sw * 2, 54 * px);
    ctx.strokeRect(-sw, -fh - 54 * px, sw * 2, 54 * px);
  }

  // Componente tibial independiente (Polietileno con espina PS + Bandeja + Quilla delta)
  ctx.save();
  ctx.translate(d.secDx * px, (d.polyMm + d.secDy) * px);
  ctx.rotate((d.secAngleDeg * Math.PI) / 180);

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-tw * 0.94, 0);
  ctx.lineTo(-tw * 0.94, -polyH * 0.96);
  ctx.quadraticCurveTo(-tw * 0.52, -polyH * 0.72, -tw * 0.15, -polyH);
  ctx.lineTo(-tw * 0.1, -polyH - 7 * px);
  ctx.lineTo(tw * 0.1, -polyH - 7 * px);
  ctx.lineTo(tw * 0.15, -polyH);
  ctx.quadraticCurveTo(tw * 0.52, -polyH * 0.72, tw * 0.94, -polyH * 0.96);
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

  // Componente femoral Lateral: escudo anterior + curva J distal/posterior + 5 planos internos
  ctx.beginPath();
  ctx.moveTo(-halfAp * 0.88, -fh);
  ctx.bezierCurveTo(-halfAp * 1.06, -fh * 0.44, -halfAp * 0.92, -5 * px, -halfAp * 0.5, -0.5 * px);
  ctx.bezierCurveTo(0, 2 * px, halfAp * 0.66, 2 * px, halfAp * 0.98, -11 * px);
  ctx.bezierCurveTo(halfAp * 1.12, -25 * px, halfAp * 1.04, -fh * 0.64, halfAp * 0.72, -fh * 0.68);
  ctx.lineTo(halfAp * 0.56, -fh * 0.62);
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

  // Pivote femoral distal y cajón PS punteado
  ctx.beginPath();
  ctx.rect(-3 * px, -21 * px, 6 * px, 12.5 * px);
  ctx.fill();
  ctx.stroke();

  // Componente tibial Lateral (Polietileno cóncavo + Bandeja + Quilla)
  ctx.save();
  ctx.translate(d.secDx * px, (d.polyMm + d.secDy) * px);
  ctx.rotate(totalSlopeRad);

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-tibHalf * 0.94, 0);
  ctx.lineTo(-tibHalf * 0.94, -polyH * 1.05);
  ctx.quadraticCurveTo(0, -polyH * 0.66, tibHalf * 0.94, -polyH * 0.98);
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
  ctx.moveTo(-kw * 1.35, trayH);
  ctx.lineTo(-kw * 0.72, trayH + keelH - 3 * px);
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
   2. HOMBRO (HEMI / TOTAL ANATÓMICA E INVERSA RSA REALISTAS)
   ============================================================ */
function drawShoulderAnatomic(ctx, px, item, stroke, fill, lw, isTotal) {
  const g = getAnatomicShoulderGeomMm(item);
  const ax = g.ax * px;
  const ay = g.ay * px;
  const bx = g.bx * px;
  const by = g.by * px;
  const sx = g.stemAxisX * px;
  const pw = Math.max(6.2, g.stemW * 0.72) * px;
  const dw = Math.max(3.2, g.stemW * 0.38) * px;
  const stemLenPx = g.stemLen * px;
  const yTip = by + stemLenPx;

  // 1. Vástago + Metáfisis continua soldada al collarín A-B + Aleta lateral con orificios
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.lineTo(bx, by);
  ctx.bezierCurveTo(
    bx - 2.5 * px, by + 16 * px,
    sx + pw * 1.12, by + stemLenPx * 0.24,
    sx + pw * 0.86, by + stemLenPx * 0.36
  );
  ctx.lineTo(sx + dw, yTip - dw * 1.2);
  ctx.quadraticCurveTo(sx, yTip + dw * 0.85, sx - dw, yTip - dw * 1.2);
  ctx.lineTo(sx - pw * 0.9, by + stemLenPx * 0.34);
  ctx.quadraticCurveTo(sx - pw * 1.38, by + 3 * px, ax - 3.6 * px, ay + 5.5 * px);
  ctx.lineTo(ax, ay);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.stroke();

  // Orificios de reinserción de tuberosidades + recubrimiento poroso proximal
  ctx.save();
  ctx.fillStyle = 'rgba(9, 13, 20, 0.82)';
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.1;
  [0.25, 0.55].forEach((t) => {
    const hx = ax - 1.4 * px - t * 2.0 * px;
    const hy = ay + 9.5 * px + t * 13 * px;
    ctx.beginPath();
    ctx.arc(hx, hy, 1.45 * px, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  // Textura porosa metafisaria
  ctx.strokeStyle = hexToRgba(stroke, 0.42);
  ctx.lineWidth = 1;
  for (let y = by + 6 * px; y < by + stemLenPx * 0.32; y += Math.max(4, 3.6 * px)) {
    ctx.beginPath();
    ctx.moveTo(sx - pw * 0.55, y);
    ctx.lineTo(sx + pw * 0.5, y + 2.5);
    ctx.stroke();
  }

  // 2. Casquete esférico humeral anatómico real (arco circular verdadero de radio sphereR)
  ctx.rotate(-g.cutRad);
  const sphereRPx = g.sphereR * px;
  const sphereBackPx = g.sphereBack * px;

  // Cono Morse interno
  ctx.strokeStyle = hexToRgba(stroke, 0.65);
  ctx.setLineDash([3, 2]);
  ctx.strokeRect(-8.5 * px, -4.4 * px, 8.5 * px, 8.8 * px);
  ctx.setLineDash([]);

  ctx.beginPath();
  ctx.arc(-sphereBackPx, 0, sphereRPx, -g.theta, g.theta);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.stroke();

  // Línea guía de osteotomía del cuello anatómico
  if (item.showGuides) {
    ctx.beginPath();
    ctx.moveTo(0, -g.baseR * 1.3 * px);
    ctx.lineTo(0, g.baseR * 1.3 * px);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([5, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();

  // Cruz del Centro de Rotación (COR) esférico real
  if (item.showGuides) {
    ctx.save();
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(g.corX * px - 5, g.corY * px);
    ctx.lineTo(g.corX * px + 5, g.corY * px);
    ctx.moveTo(g.corX * px, g.corY * px - 5);
    ctx.lineTo(g.corX * px, g.corY * px + 5);
    ctx.stroke();
    ctx.restore();
  }

  // 3. Componente glenoideo anatómico concéntrico (solo Prótesis Total)
  if (isTotal) {
    const gx = (g.glenoidBaseX + Number(item.secDx || 0)) * px;
    const gy = (g.glenoidBaseY + Number(item.secDy || 0)) * px;
    const gh = g.baseR * 0.78 * px;
    const gw = 5.5 * px;
    const dishDepth = 3.2 * px;

    ctx.save();
    ctx.translate(gx, gy);
    ctx.rotate(((Number(item.secAngleDeg) || 0) * Math.PI) / 180);

    // Glenoide de polietileno con superficie cóncava (discordancia radial) y quilla posterior
    ctx.beginPath();
    ctx.moveTo(-dishDepth, -gh);
    ctx.quadraticCurveTo(dishDepth * 0.85, 0, -dishDepth, gh);
    ctx.lineTo(gw * 0.72, gh * 0.9);
    ctx.quadraticCurveTo(gw, gh * 0.55, gw, 3.6 * px);
    ctx.lineTo(gw + 13.5 * px, 2.5 * px);
    ctx.lineTo(gw + 13.5 * px, -2.5 * px);
    ctx.lineTo(gw, -3.6 * px);
    ctx.quadraticCurveTo(gw, -gh * 0.55, gw * 0.72, -gh * 0.9);
    ctx.closePath();
    ctx.fillStyle = 'rgba(203, 213, 225, 0.24)';
    ctx.fill();
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1.7;
    ctx.stroke();

    // Marcador radiopaco en la quilla
    ctx.beginPath();
    ctx.moveTo(gw + 2 * px, 0);
    ctx.lineTo(gw + 11.5 * px, 0);
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.4;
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
  const pw = Math.max(6.4, stemW * 0.72) * px;
  const dw = Math.max(3.2, stemW * 0.38) * px;

  const trayBack = glenoR + 8.5 * px;
  const trayHalf = glenoR * 0.78;
  const topX = -trayBack * cosT - trayHalf * sinT;
  const topY = trayBack * sinT - trayHalf * cosT;
  const botX = -trayBack * cosT + trayHalf * sinT;
  const botY = trayBack * sinT + trayHalf * cosT;
  const sx = -trayBack * cosT - 2 * px;
  const yTip = botY + stemLen;

  // 1. Vástago humeral + Metáfisis continua soldada a la bandeja epifisaria
  ctx.beginPath();
  ctx.moveTo(topX, topY);
  ctx.lineTo(botX, botY);
  ctx.bezierCurveTo(
    botX - 2 * px, botY + 14 * px,
    sx + pw * 1.05, botY + stemLen * 0.22,
    sx + pw * 0.85, botY + stemLen * 0.35
  );
  ctx.lineTo(sx + dw, yTip - dw * 1.2);
  ctx.quadraticCurveTo(sx, yTip + dw * 0.85, sx - dw, yTip - dw * 1.2);
  ctx.lineTo(sx - pw * 0.9, botY + stemLen * 0.32);
  ctx.quadraticCurveTo(sx - pw * 1.28, topY + 20 * px, topX, topY);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.stroke();

  // Recubrimiento poroso metafisario
  ctx.save();
  ctx.strokeStyle = hexToRgba(stroke, 0.42);
  ctx.lineWidth = 1;
  for (let y = botY + 6 * px; y < botY + stemLen * 0.3; y += Math.max(4, 3.6 * px)) {
    ctx.beginPath();
    ctx.moveTo(sx - pw * 0.55, y);
    ctx.lineTo(sx + pw * 0.5, y + 2.5);
    ctx.stroke();
  }
  ctx.restore();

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

  // 3. Glenosfera + Metaglena + Tornillo central compresivo Ø6.5 mm (independientes)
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

  // Metaglena (baseplate)
  const bpW = 4.5 * px;
  const bpH = glenoR * 0.72;
  ctx.fillRect(0, -bpH, bpW, bpH * 2);
  ctx.strokeRect(0, -bpH, bpW, bpH * 2);

  // Tornillo compresivo central real Ø6.5 × 26 mm
  drawSurgicalScrew(ctx, bpW * 0.45, 0, bpW + 25 * px, 0, 6.2 * px, {
    stroke,
    fill: hexToRgba(stroke, 0.3),
    lineWidth: lw
  });

  if (item.showGuides) {
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-5, 0);
    ctx.lineTo(5, 0);
    ctx.moveTo(0, -5);
    ctx.lineTo(0, 5);
    ctx.stroke();

    // Límite inferior anti-scapular notching
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(-glenoR * 0.9, glenoR);
    ctx.lineTo(glenoR * 1.1, glenoR);
    ctx.stroke();
  }
  ctx.restore();

  // 4. Tornillos periféricos orientables Ø4.5 mm en la metaglena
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
