/**
 * TraumaPlan — Implantes Avanzados de Osteosíntesis (advancedTraumaImplants.js)
 * Incluye Obenque refinado (Rótula ancho libre / Olécranon 2K o 1 tornillo Ø6.5),
 * Clavo de Húmero, Placa Helicoidal de Húmero (MIPO 90°), Placas Condilares de
 * Húmero Distal (Medial y Dorsolateral) y Placa de Reconstrucción Maleable (curva libre).
 */

import {
  hexToRgba,
  drawHandleNode,
  drawSurgicalScrew
} from '../arthroplasty/prosthesisPrimitives.js';

const FALLBACK_PX_PER_MM = 4.0;

const BASE_VISUAL = {
  color: '#38bdf8',
  lineWidth: 1.9,
  sizeScale: 1.0,
  widthScale: 1.0,
  lengthScale: 1.0,
  showScrews: true
};

export const ADVANCED_TRAUMA_CATALOG = {
  tension_band: {
    id: 'tension_band',
    name: 'Banda de Tensión (Obenque)',
    shortName: 'Obenque',
    category: 'Rótula (ancho libre) · Olécranon (2K o 1 Tornillo Ø6.5)',
    variants: [
      { id: 'patella_k', label: 'Rótula (2 Agujas K)' },
      { id: 'olecranon_k', label: 'Olécranon (2 Agujas K)' },
      { id: 'olecranon_screw', label: 'Olécranon (1 Tornillo Ø6.5)' }
    ],
    defaults: {
      ...BASE_VISUAL,
      variant: 'patella_k',
      widthMm: 22,
      lengthMm: 78,
      kWireDiaMm: 2.0,
      screwDiaMm: 6.5
    }
  },
  nail_humerus: {
    id: 'nail_humerus',
    name: 'Clavo Endomedular de Húmero',
    shortName: 'Clavo Húmero',
    category: 'Clavo Humeral Multibloqueo (curvatura proximal 5°)',
    diaOptionsMm: [7, 8, 9, 10],
    lenOptionsMm: [180, 200, 220, 240, 260, 280, 300],
    defaults: {
      ...BASE_VISUAL,
      diameterMm: 8,
      lengthMm: 240,
      proxScrews: 3,
      distScrews: 2
    }
  },
  plate_humeral_helical: {
    id: 'plate_humeral_helical',
    name: 'Placa Helicoidal de Húmero (MIPO)',
    shortName: 'Helicoidal Húmero',
    category: 'Torsión 90° (Lateral proximal → Anterior distal)',
    holeOptions: [6, 8, 10, 12, 14],
    defaults: {
      ...BASE_VISUAL,
      systemMm: 3.5,
      holes: 10,
      lengthMm: 200
    }
  },
  plate_humerus_distal_medial: {
    id: 'plate_humerus_distal_medial',
    name: 'Placa Condilar Húmero Distal — Medial',
    shortName: 'Húm. Distal Medial',
    category: 'Columna Medial 3.5/2.7 mm (tornillos transcondilares)',
    holeOptions: [5, 7, 9, 11],
    defaults: {
      ...BASE_VISUAL,
      systemMm: 3.5,
      holes: 7,
      lengthMm: 120
    }
  },
  plate_humerus_distal_lateral: {
    id: 'plate_humerus_distal_lateral',
    name: 'Placa Condilar Húmero Distal — Dorsolateral',
    shortName: 'Húm. Distal Lateral',
    category: 'Columna Lateral 3.5/2.7 mm (soporte capitelum)',
    holeOptions: [5, 7, 9, 11],
    defaults: {
      ...BASE_VISUAL,
      systemMm: 3.5,
      holes: 7,
      lengthMm: 120
    }
  },
  plate_recon_malleable: {
    id: 'plate_recon_malleable',
    name: 'Placa de Reconstrucción Maleable (3.5 mm)',
    shortName: 'Recon. Maleable',
    category: 'Moldeo libre con 3 nodos curvos (pelvis / clavícula / húmero)',
    holeOptions: [6, 8, 10, 12, 14],
    defaults: {
      ...BASE_VISUAL,
      systemMm: 3.5,
      holes: 8,
      lengthMm: 112,
      ctrlPts: [
        { x: 0, y: -56 },
        { x: 0, y: 0 },
        { x: 0, y: 56 }
      ]
    }
  }
};

export const ADVANCED_TRAUMA_LIST = Object.values(ADVANCED_TRAUMA_CATALOG);

export function isAdvancedTraumaType(type) {
  return Boolean(ADVANCED_TRAUMA_CATALOG[type]);
}

function getTransform(engine, calibration, item) {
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

function getReconCtrlPts(item) {
  const halfL = (Number(item.lengthMm) || (Number(item.holes || 8) * 14)) * Number(item.lengthScale || 1) / 2;
  if (Array.isArray(item.ctrlPts) && item.ctrlPts.length === 3) {
    return item.ctrlPts.map((p) => ({ x: Number(p.x) || 0, y: Number(p.y) || 0 }));
  }
  return [{ x: 0, y: -halfL }, { x: 0, y: 0 }, { x: 0, y: halfL }];
}

function evalQuadBezier(p0, p1, p2, t) {
  const u = 1 - t;
  const x = u * u * p0.x + 2 * u * t * p1.x + t * t * p2.x;
  const y = u * u * p0.y + 2 * u * t * p1.y + t * t * p2.y;
  const tx = 2 * u * (p1.x - p0.x) + 2 * t * (p2.x - p1.x);
  const ty = 2 * u * (p1.y - p0.y) + 2 * t * (p2.y - p1.y);
  const mag = Math.hypot(tx, ty) || 1;
  return { x, y, tx: tx / mag, ty: ty / mag, nx: -ty / mag, ny: tx / mag };
}

export function getAdvancedTraumaHandlesLocalMm(item) {
  const lScale = Number(item.lengthScale || 1.0);
  const len = (Number(item.lengthMm) || 120) * lScale;

  if (item.type === 'plate_recon_malleable') {
    const pts = getReconCtrlPts(item);
    const endTan = evalQuadBezier(pts[0], pts[1], pts[2], 1);
    return {
      rotate: { x: pts[2].x + endTan.tx * 18, y: pts[2].y + endTan.ty * 18 },
      bendNodes: pts.map((p, idx) => ({ idx, x: p.x, y: p.y })),
      widthNode: null
    };
  }

  if (item.type === 'tension_band') {
    const halfW = (Number(item.widthMm || 22) * Number(item.widthScale || 1)) / 2;
    return {
      rotate: { x: 0, y: len / 2 + 18 },
      bendNodes: [],
      widthNode: item.variant === 'olecranon_screw' ? null : { x: halfW + 8, y: 0 }
    };
  }

  return {
    rotate: { x: 0, y: len / 2 + 18 },
    bendNodes: [],
    widthNode: null
  };
}

export function getAdvancedTraumaBoundsMm(item) {
  const handles = getAdvancedTraumaHandlesLocalMm(item);
  if (item.type === 'plate_recon_malleable') {
    const pts = getReconCtrlPts(item);
    const xs = pts.map((p) => p.x);
    const ys = pts.map((p) => p.y);
    return {
      minX: Math.min(...xs) - 14,
      maxX: Math.max(...xs) + 14,
      minY: Math.min(...ys) - 14,
      maxY: Math.max(...ys) + 14,
      handleLocalPt: handles.rotate
    };
  }
  const len = (Number(item.lengthMm) || 120) * Number(item.lengthScale || 1);
  const halfW = item.type === 'tension_band'
    ? Math.max(18, (Number(item.widthMm || 22) * Number(item.widthScale || 1)) / 2 + 10)
    : 22 * Number(item.widthScale || 1);
  return {
    minX: -halfW,
    maxX: halfW,
    minY: -len / 2 - 12,
    maxY: len / 2 + 12,
    handleLocalPt: handles.rotate
  };
}

/* ============================================================
   1. BANDA DE TENSIÓN / OBENQUE (RÓTULA Y OLÉCRANON)
   ============================================================ */
function drawFigureOfEightWire(ctx, topY, botY, halfW, px, stroke, lw) {
  const wireColor = '#fde047';
  const yCross = (topY + botY) * 0.5;
  ctx.save();
  ctx.strokeStyle = wireColor;
  ctx.lineWidth = Math.max(1.5, lw * 0.9);
  ctx.lineJoin = 'round';

  // Lazo en 8 abrazando polos superior e inferior
  ctx.beginPath();
  ctx.moveTo(-halfW - 2 * px, topY);
  ctx.quadraticCurveTo(0, topY - 4.5 * px, halfW + 2 * px, topY);
  ctx.lineTo(-halfW - 1.5 * px, botY);
  ctx.quadraticCurveTo(0, botY + 4.5 * px, halfW + 1.5 * px, botY);
  ctx.closePath();
  ctx.stroke();

  // Segundo trazo sutil (alambre cerclaje 1.2 mm) + nudo trenzado lateral
  ctx.strokeStyle = hexToRgba(stroke, 0.55);
  ctx.lineWidth = 0.9;
  ctx.stroke();

  const twistX = halfW + 3.2 * px;
  const twistY = yCross - 4 * px;
  ctx.strokeStyle = wireColor;
  ctx.lineWidth = Math.max(1.4, lw * 0.8);
  ctx.beginPath();
  ctx.moveTo(twistX - 2.5 * px, twistY);
  ctx.lineTo(twistX + 5.5 * px, twistY - 2.2 * px);
  ctx.moveTo(twistX, twistY - 2 * px);
  ctx.lineTo(twistX + 3.5 * px, twistY + 1.5 * px);
  ctx.stroke();
  ctx.restore();
}

function drawTensionBand(ctx, px, item, stroke, fill, lw) {
  const variant = item.variant || 'patella_k';
  const len = Number(item.lengthMm || 78) * Number(item.lengthScale || 1) * px;
  const halfL = len / 2;
  const halfW = (Number(item.widthMm || 22) * Number(item.widthScale || 1) * px) / 2;

  if (variant === 'olecranon_screw') {
    // 1 solo tornillo esponjoso intramedular Ø6.5 mm + arandela + cerclaje en 8 hasta túnel distal
    const screwTopY = -halfL + 4 * px;
    const screwTipY = halfL - 4 * px;
    const diaPx = Number(item.screwDiaMm || 6.5) * px;
    const tunnelY = halfL * 0.56;
    const wireW = Math.max(7 * px, diaPx * 0.95);

    // Arandela metálica bajo la cabeza del tornillo
    ctx.beginPath();
    ctx.rect(-diaPx * 0.95, screwTopY + 1.5 * px, diaPx * 1.9, 2.2 * px);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw * 0.85;
    ctx.stroke();

    // Túnel óseo transversal distal (círculo cortical)
    ctx.beginPath();
    ctx.arc(0, tunnelY, 2.2 * px, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.fill();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Cerclaje en 8 desde cabeza/arandela hasta túnel distal
    drawFigureOfEightWire(ctx, screwTopY + 3.5 * px, tunnelY, wireW, px, stroke, lw);

    // Tornillo esponjoso rosca parcial Ø6.5 mm
    drawSurgicalScrew(ctx, 0, screwTopY, 0, screwTipY, diaPx, {
      stroke,
      fill: hexToRgba(stroke, 0.34),
      lineWidth: lw,
      partialThread: true
    });
    return;
  }

  // 2 agujas K paralelas (Rótula ancho libre o Olécranon)
  const kR = Math.max(1.2, (Number(item.kWireDiaMm || 2.0) * px) / 2);
  const spread = variant === 'olecranon_k' ? Math.min(halfW, 8.5 * px) : halfW;
  const skew = variant === 'olecranon_k' ? 4.5 * px : 0;

  [-spread, spread].forEach((kx) => {
    const xBot = kx + skew;
    ctx.beginPath();
    // Extremo proximal doblado en gancho/J para evitar migración
    ctx.moveTo(kx - kR * 2.4, -halfL + 4 * px);
    ctx.quadraticCurveTo(kx - kR * 2.2, -halfL - 2.5 * px, kx, -halfL);
    ctx.lineTo(xBot, halfL - 5 * px);
    ctx.lineTo(xBot, halfL); // Punta trocar
    ctx.strokeStyle = stroke;
    ctx.lineWidth = Math.max(2.0, kR * 2);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  });

  const wireTop = -halfL + 7 * px;
  const wireBot = variant === 'olecranon_k' ? halfL * 0.58 : halfL - 10 * px;
  drawFigureOfEightWire(ctx, wireTop, wireBot, spread, px, stroke, lw);
}

/* ============================================================
   2. CLAVO ENDOMEDULAR DE HÚMERO (CURVATURA PROXIMAL 5°)
   ============================================================ */
function drawHumeralNail(ctx, px, item, stroke, fill, lw) {
  const len = Number(item.lengthMm || 240) * Number(item.lengthScale || 1) * px;
  const halfL = len / 2;
  const dia = Number(item.diameterMm || 8) * Number(item.widthScale || 1) * px;
  const rProx = Math.max(dia * 0.62, 4.6 * px);
  const rDist = Math.max(dia * 0.48, 3.4 * px);
  const bendX = -4.5 * px; // Curvatura proximal de Hertel (~5°)
  const yBend = -halfL + len * 0.24;

  // Cuerpo del clavo canulado
  ctx.beginPath();
  ctx.moveTo(bendX - rProx, -halfL);
  ctx.lineTo(bendX + rProx, -halfL);
  ctx.quadraticCurveTo(rDist * 1.15, yBend, rDist, halfL - rDist * 1.6);
  ctx.quadraticCurveTo(0, halfL + rDist * 0.8, -rDist, halfL - rDist * 1.6);
  ctx.quadraticCurveTo(-rDist * 1.15, yBend, bendX - rProx, -halfL);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.stroke();

  // Canal canulado interno
  ctx.save();
  ctx.strokeStyle = hexToRgba(stroke, 0.55);
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 3]);
  ctx.beginPath();
  ctx.moveTo(bendX, -halfL + 3 * px);
  ctx.quadraticCurveTo(0, yBend, 0, halfL - 5 * px);
  ctx.stroke();
  ctx.restore();

  // Bloqueos proximales multiplanares (Ø4.0 mm roscados reales)
  const pCount = Math.max(0, Math.min(4, Number(item.proxScrews ?? 3)));
  const proxSpecs = [
    { dy: 12, ang: -16, len: 42 },
    { dy: 24, ang: 14, len: 40 },
    { dy: 38, ang: -26, len: 46 }, // Tornillo ascendente al calcar
    { dy: 50, ang: 0, len: 34 }
  ];

  for (let i = 0; i < pCount; i++) {
    const ps = proxSpecs[i];
    const cy = -halfL + ps.dy * px;
    const cx = bendX * Math.max(0, 1 - ps.dy / (len / px * 0.28));
    if (item.showScrews !== false) {
      const rad = (ps.ang * Math.PI) / 180;
      const sx1 = cx - Math.cos(rad) * 14 * px;
      const sy1 = cy - Math.sin(rad) * 14 * px;
      const sx2 = sx1 + Math.cos(rad) * ps.len * px;
      const sy2 = sy1 + Math.sin(rad) * ps.len * px;
      drawSurgicalScrew(ctx, sx1, sy1, sx2, sy2, 3.8 * px, {
        stroke,
        fill: hexToRgba(stroke, 0.32),
        lineWidth: lw
      });
    }
    ctx.beginPath();
    ctx.arc(cx, cy, 1.9 * px, 0, Math.PI * 2);
    ctx.fillStyle = '#0f172a';
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.1;
    ctx.stroke();
  }

  // Bloqueos distales (AP y ML, Ø3.5 mm)
  const dCount = Math.max(0, Math.min(2, Number(item.distScrews ?? 2)));
  [18, 32].slice(0, dCount).forEach((dOff, idx) => {
    const cy = halfL - dOff * px;
    if (item.showScrews !== false) {
      drawSurgicalScrew(ctx, -15 * px, cy, 15 * px, cy, 3.4 * px, {
        stroke,
        fill: hexToRgba(stroke, 0.32),
        lineWidth: lw
      });
    }
    ctx.beginPath();
    ctx.ellipse(0, cy, 1.7 * px, (idx === 1 ? 2.8 : 1.7) * px, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#0f172a';
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.1;
    ctx.stroke();
  });
}

/* ============================================================
   3. PLACA HELICOIDAL DE HÚMERO (MIPO 90° LATERAL -> ANTERIOR)
   ============================================================ */
function drawHumeralHelicalPlate(ctx, px, item, stroke, fill, lw) {
  const holes = Number(item.holes || 10);
  const len = Number(item.lengthMm || (80 + holes * 12)) * Number(item.lengthScale || 1) * px;
  const halfL = len / 2;
  const ws = Number(item.widthScale || 1);
  const headW = 12 * ws * px;
  const shaftW = 5.6 * ws * px;
  const twistW = 3.2 * ws * px;

  const yHeadBot = -halfL + 40 * px;
  const yTwistMid = -halfL + len * 0.46;
  const yTwistBot = -halfL + len * 0.64;

  // Silueta helicoidal: cabeza lateral ancha -> estrechamiento torsión 90° -> cuerpo anterior
  ctx.beginPath();
  ctx.moveTo(-headW * 0.55, -halfL);
  ctx.quadraticCurveTo(0, -halfL - 5 * px, headW * 0.72, -halfL + 4 * px);
  ctx.bezierCurveTo(headW * 1.1, -halfL + 16 * px, headW * 0.9, yHeadBot, shaftW, yHeadBot + 8 * px);
  ctx.bezierCurveTo(shaftW * 0.8, yTwistMid - 10 * px, twistW, yTwistMid, shaftW * 0.9, yTwistBot);
  ctx.lineTo(shaftW * 0.85, halfL - 6 * px);
  ctx.quadraticCurveTo(0, halfL + 3 * px, -shaftW * 0.85, halfL - 6 * px);
  ctx.lineTo(-shaftW * 0.9, yTwistBot);
  ctx.bezierCurveTo(-twistW, yTwistMid, -shaftW * 0.8, yTwistMid - 10 * px, -shaftW, yHeadBot + 8 * px);
  ctx.bezierCurveTo(-headW * 0.88, yHeadBot, -headW * 0.96, -halfL + 14 * px, -headW * 0.55, -halfL);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.stroke();

  // Líneas de torsión helicoidal de 90° en zona media (respetando nervio radial)
  ctx.save();
  ctx.strokeStyle = hexToRgba(stroke, 0.75);
  ctx.lineWidth = 1.1;
  ctx.setLineDash([3, 2]);
  ctx.beginPath();
  ctx.moveTo(-shaftW * 0.85, yHeadBot + 14 * px);
  ctx.bezierCurveTo(twistW * 0.6, yTwistMid, -twistW * 0.6, yTwistMid + 8 * px, shaftW * 0.82, yTwistBot);
  ctx.stroke();
  ctx.restore();

  // Tornillos proximales divergentes + soporte calcar (Ø3.5 mm)
  const proxScrews = [
    { y: -halfL + 11 * px, ang: -12, len: 42 },
    { y: -halfL + 21 * px, ang: 4, len: 46 },
    { y: -halfL + 31 * px, ang: -22, len: 48 }
  ];
  proxScrews.forEach((s) => {
    if (item.showScrews !== false) {
      const r = (s.ang * Math.PI) / 180;
      drawSurgicalScrew(ctx, -2 * px, s.y, -2 * px + Math.cos(r) * s.len * px, s.y + Math.sin(r) * s.len * px, 3.5 * px, {
        stroke,
        fill: hexToRgba(stroke, 0.3),
        lineWidth: lw
      });
    }
    ctx.beginPath();
    ctx.arc(0, s.y, 1.8 * px, 0, Math.PI * 2);
    ctx.fillStyle = '#0f172a';
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.stroke();
  });

  // Orificios y tornillos distales anteriores
  const distCount = Math.max(3, holes - 4);
  const yStart = yTwistBot + 6 * px;
  const yEnd = halfL - 10 * px;
  for (let i = 0; i < distCount; i++) {
    const t = distCount > 1 ? i / (distCount - 1) : 0.5;
    const cy = yStart + (yEnd - yStart) * t;
    if (item.showScrews !== false && i % 2 === 0) {
      drawSurgicalScrew(ctx, -2 * px, cy, 28 * px, cy, 3.5 * px, {
        stroke,
        fill: hexToRgba(stroke, 0.3),
        lineWidth: lw
      });
    }
    ctx.beginPath();
    ctx.ellipse(0, cy, 1.8 * px, 2.8 * px, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#0f172a';
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.1;
    ctx.stroke();
  }
}

/* ============================================================
   4. PLACAS CONDILARES DE HÚMERO DISTAL (MEDIAL Y DORSOLATERAL)
   ============================================================ */
function drawDistalHumerusPlate(ctx, px, item, stroke, fill, lw, isMedial) {
  const holes = Number(item.holes || 7);
  const len = Number(item.lengthMm || (58 + holes * 10)) * Number(item.lengthScale || 1) * px;
  const halfL = len / 2;
  const ws = Number(item.widthScale || 1);
  const sw = 4.6 * ws * px;
  const dir = isMedial ? 1 : -1; // Dirección hacia la que se curva la paleta distal

  // Silueta anatómica de columna medial o dorsolateral
  ctx.beginPath();
  ctx.moveTo(-sw, -halfL + 4 * px);
  ctx.quadraticCurveTo(0, -halfL - 2 * px, sw, -halfL + 4 * px);
  ctx.lineTo(sw, halfL - 36 * px);
  ctx.bezierCurveTo(
    sw + dir * 6 * px, halfL - 20 * px,
    dir * 16 * px + sw, halfL - 8 * px,
    dir * 12 * px + sw * 0.7, halfL - 1 * px
  );
  ctx.quadraticCurveTo(dir * 8 * px, halfL + 4 * px, dir * 4 * px - sw * 0.6, halfL - 2 * px);
  ctx.bezierCurveTo(
    dir * 2 * px - sw, halfL - 14 * px,
    -sw, halfL - 24 * px,
    -sw, halfL - 36 * px
  );
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.stroke();

  // Orificios diafisarios proximales + tornillos corticales Ø3.5 mm
  const shaftHoles = Math.max(3, holes - 3);
  const yTop = -halfL + 10 * px;
  const yMid = halfL - 40 * px;
  for (let i = 0; i < shaftHoles; i++) {
    const t = shaftHoles > 1 ? i / (shaftHoles - 1) : 0.5;
    const cy = yTop + (yMid - yTop) * t;
    if (item.showScrews !== false && i % 2 === 0) {
      drawSurgicalScrew(ctx, 0, cy, -dir * 26 * px, cy, 3.2 * px, {
        stroke,
        fill: hexToRgba(stroke, 0.3),
        lineWidth: lw
      });
    }
    ctx.beginPath();
    ctx.ellipse(0, cy, 1.6 * px, 2.4 * px, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#0f172a';
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.1;
    ctx.stroke();
  }

  // Tornillos distales largos transcondilares / bloque articular (Ø2.7 mm)
  const distScrews = isMedial
    ? [
        { x: dir * 6, y: halfL - 24 * px, ang: 175, len: 42 },
        { x: dir * 10, y: halfL - 14 * px, ang: 184, len: 48 },
        { x: dir * 9, y: halfL - 5 * px, ang: 192, len: 44 }
      ]
    : [
        { x: dir * 6, y: halfL - 24 * px, ang: 6, len: 42 },
        { x: dir * 10, y: halfL - 14 * px, ang: -4, len: 46 },
        { x: dir * 8, y: halfL - 5 * px, ang: -12, len: 40 }
      ];

  distScrews.forEach((ds) => {
    const bx = ds.x * px;
    const rad = (ds.ang * Math.PI) / 180;
    if (item.showScrews !== false) {
      drawSurgicalScrew(ctx, bx, ds.y, bx + Math.cos(rad) * ds.len * px, ds.y + Math.sin(rad) * ds.len * px, 2.7 * px, {
        stroke,
        fill: hexToRgba(stroke, 0.32),
        lineWidth: lw
      });
    }
    ctx.beginPath();
    ctx.arc(bx, ds.y, 1.5 * px, 0, Math.PI * 2);
    ctx.fillStyle = '#0f172a';
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.stroke();
  });
}

/* ============================================================
   5. PLACA DE RECONSTRUCCIÓN MALEABLE 3.5 mm (CON ESCOTADURAS)
   ============================================================ */
function drawMalleableReconPlate(ctx, px, item, stroke, fill, lw) {
  const pts = getReconCtrlPts(item);
  const p0 = { x: pts[0].x * px, y: pts[0].y * px };
  const p1 = { x: pts[1].x * px, y: pts[1].y * px };
  const p2 = { x: pts[2].x * px, y: pts[2].y * px };

  const holes = Math.max(4, Number(item.holes || 8));
  const halfW = 5.0 * Number(item.widthScale || 1) * px;
  const steps = Math.max(48, holes * 10);

  const leftEdge = [];
  const rightEdge = [];

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const s = evalQuadBezier(p0, p1, p2, t);
    // Escotaduras clásicas de placa de reconstrucción maleable entre orificios
    const wave = 0.78 + 0.22 * Math.cos(t * holes * Math.PI * 2);
    const tipTaper = t < 0.04 ? t / 0.04 : t > 0.96 ? (1 - t) / 0.04 : 1;
    const w = halfW * wave * (0.55 + 0.45 * tipTaper);
    leftEdge.push({ x: s.x + s.nx * w, y: s.y + s.ny * w });
    rightEdge.push({ x: s.x - s.nx * w, y: s.y - s.ny * w });
  }

  ctx.beginPath();
  ctx.moveTo(leftEdge[0].x, leftEdge[0].y);
  leftEdge.forEach((p) => ctx.lineTo(p.x, p.y));
  for (let i = rightEdge.length - 1; i >= 0; i--) ctx.lineTo(rightEdge[i].x, rightEdge[i].y);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.stroke();

  // Orificios distribuidos a lo largo de la curva + tornillos perpendiculares Ø3.5 mm
  for (let i = 0; i < holes; i++) {
    const t = (i + 0.5) / holes;
    const s = evalQuadBezier(p0, p1, p2, t);

    if (item.showScrews !== false && (i === 0 || i === holes - 1 || i % 2 === 0)) {
      drawSurgicalScrew(ctx, s.x, s.y, s.x + s.nx * 24 * px, s.y + s.ny * 24 * px, 3.4 * px, {
        stroke,
        fill: hexToRgba(stroke, 0.3),
        lineWidth: lw
      });
    }

    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(Math.atan2(s.ty, s.tx));
    ctx.beginPath();
    ctx.ellipse(0, 0, 2.4 * px, 1.7 * px, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#0f172a';
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.restore();
  }
}

export function describeAdvancedTraumaImplant(item) {
  const spec = ADVANCED_TRAUMA_CATALOG[item?.type];
  if (!spec) return 'Implante';
  const side = item.flipped === -1 ? 'Izq.' : 'Der.';
  if (item.type === 'tension_band') {
    const v = spec.variants.find((x) => x.id === item.variant)?.label || 'Obenque';
    return `${spec.name} · ${v}${item.variant === 'patella_k' ? ` (ancho ${Math.round(item.widthMm || 22)} mm)` : ''}`;
  }
  if (item.type === 'nail_humerus') {
    return `${spec.name} (${side}) · Ø${item.diameterMm || 8} × ${Math.round((item.lengthMm || 240) * (item.lengthScale || 1))} mm`;
  }
  return `${spec.name} (${side}) · ${item.holes || 8} orificios`;
}

export function drawAdvancedTraumaImplant(ctx, engine, calibration, item, opts = {}) {
  const tf = getTransform(engine, calibration, item);
  const handles = getAdvancedTraumaHandlesLocalMm(item);
  const px = tf.pxPerMm;
  const isSel = Boolean(opts.isSelected);
  const isHov = Boolean(opts.isHovered);
  const alpha = typeof item.opacity === 'number' ? item.opacity : 0.85;
  const stroke = item.color || '#38bdf8';
  const fill = hexToRgba(stroke, isSel ? 0.2 : 0.14);
  const lw = (Number(item.lineWidth) || 1.9) + (isSel ? 0.45 : isHov ? 0.25 : 0);

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(tf.origin.x, tf.origin.y);
  ctx.rotate(tf.totalAngleRad);
  ctx.scale(tf.flip, 1);

  switch (item.type) {
    case 'tension_band':
      drawTensionBand(ctx, px, item, stroke, fill, lw);
      break;
    case 'nail_humerus':
      drawHumeralNail(ctx, px, item, stroke, fill, lw);
      break;
    case 'plate_humeral_helical':
      drawHumeralHelicalPlate(ctx, px, item, stroke, fill, lw);
      break;
    case 'plate_humerus_distal_medial':
      drawDistalHumerusPlate(ctx, px, item, stroke, fill, lw, true);
      break;
    case 'plate_humerus_distal_lateral':
      drawDistalHumerusPlate(ctx, px, item, stroke, fill, lw, false);
      break;
    case 'plate_recon_malleable':
      drawMalleableReconPlate(ctx, px, item, stroke, fill, lw);
      break;
  }

  // Nodos interactivos cuando el implante está seleccionado
  if (isSel) {
    drawHandleNode(ctx, handles.rotate.x * px, handles.rotate.y * px, '#fbbf24', '#0f172a', 7);
    if (handles.widthNode) {
      drawHandleNode(ctx, handles.widthNode.x * px, handles.widthNode.y * px, '#34d399', '#0f172a', 6);
    }
    handles.bendNodes.forEach((bn) => {
      drawHandleNode(ctx, bn.x * px, bn.y * px, '#34d399', 'rgba(15,23,42,0.88)', 6.5);
    });
  }

  ctx.restore();
}
