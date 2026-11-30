/**
 * TraumaPlan — Implantes Avanzados de Osteosíntesis con Vistas AP / Lateral (advancedTraumaImplants.js)
 * Incluye Obenque refinado (Rótula ancho libre / Olécranon 2K o 1 Tornillo Ø6.5),
 * Clavo de Húmero, Placa Helicoidal de Húmero (MIPO 90°), Placas Condilares de
 * Húmero Distal (Medial y Dorsolateral) y Placa de Reconstrucción Maleable (Frente y Perfil).
 */

import {
  hexToRgba,
  drawHandleNode,
  drawSurgicalScrew
} from '../arthroplasty/prosthesisPrimitives.js';

const FALLBACK_PX_PER_MM = 4.0;

const BASE_VISUAL = {
  viewMode: 'front', // 'front' (AP / Frente) | 'profile' (Lateral / Perfil)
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
    category: 'Rótula (ancho libre) · Olécranon (2K o 1 Tornillo Ø6.5) · AP/Lat',
    viewLabels: { front: 'AP', profile: 'Lateral' },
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
    category: 'Clavo Humeral Multibloqueo (AP / Lateral)',
    viewLabels: { front: 'AP', profile: 'Lateral' },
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
    category: 'Torsión 90° (Lateral proximal → Anterior distal) · AP/Lat',
    viewLabels: { front: 'AP', profile: 'Lateral' },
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
    category: 'Columna Medial 3.5/2.7 mm (AP / Lateral)',
    viewLabels: { front: 'AP', profile: 'Lateral' },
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
    category: 'Columna Lateral 3.5/2.7 mm (AP / Lateral)',
    viewLabels: { front: 'AP', profile: 'Lateral' },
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
    category: 'Moldeo libre 3 nodos · Frente (Cara) y Perfil (Canto + Tornillos)',
    viewLabels: { front: 'Frente', profile: 'Perfil' },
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

export function getAdvancedViewLabel(item) {
  const spec = ADVANCED_TRAUMA_CATALOG[item?.type];
  const labels = spec?.viewLabels || { front: 'AP', profile: 'Lateral' };
  return item?.viewMode === 'profile' ? labels.profile : labels.front;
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
  const halfL =
    ((Number(item.lengthMm) || Number(item.holes || 8) * 14) * Number(item.lengthScale || 1)) / 2;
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

function drawAxialScrewHead(ctx, x, y, r, stroke) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = hexToRgba(stroke, 0.42);
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.1;
  ctx.stroke();

  // Ranura hexagonal central
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    const hx = x + Math.cos(a) * r * 0.48;
    const hy = y + Math.sin(a) * r * 0.48;
    if (i === 0) ctx.moveTo(hx, hy);
    else ctx.lineTo(hx, hy);
  }
  ctx.closePath();
  ctx.fillStyle = 'rgba(9, 13, 20, 0.85)';
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 0.85;
  ctx.stroke();
  ctx.restore();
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
    const showWidth = item.viewMode !== 'profile' && item.variant !== 'olecranon_screw';
    const halfW = (Number(item.widthMm || 22) * Number(item.widthScale || 1)) / 2;
    return {
      rotate: { x: 0, y: len / 2 + 18 },
      bendNodes: [],
      widthNode: showWidth ? { x: halfW + 8, y: 0 } : null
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
      minX: Math.min(...xs) - 16,
      maxX: Math.max(...xs) + 16,
      minY: Math.min(...ys) - 16,
      maxY: Math.max(...ys) + 16,
      handleLocalPt: handles.rotate
    };
  }
  const len = (Number(item.lengthMm) || 120) * Number(item.lengthScale || 1);
  const halfW =
    item.type === 'tension_band' && item.viewMode !== 'profile'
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
   1. BANDA DE TENSIÓN / OBENQUE (AP Y LATERAL)
   ============================================================ */
function drawFigureOfEightWire(ctx, topY, botY, halfW, px, stroke, lw) {
  const wireColor = '#fde047';
  const yCross = (topY + botY) * 0.5;
  ctx.save();
  ctx.strokeStyle = wireColor;
  ctx.lineWidth = Math.max(1.5, lw * 0.9);
  ctx.lineJoin = 'round';

  ctx.beginPath();
  ctx.moveTo(-halfW - 2 * px, topY);
  ctx.quadraticCurveTo(0, topY - 4.5 * px, halfW + 2 * px, topY);
  ctx.lineTo(-halfW - 1.5 * px, botY);
  ctx.quadraticCurveTo(0, botY + 4.5 * px, halfW + 1.5 * px, botY);
  ctx.closePath();
  ctx.stroke();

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

function drawTensionBandProfile(ctx, px, item, stroke, fill, lw) {
  const variant = item.variant || 'patella_k';
  const len = Number(item.lengthMm || 78) * Number(item.lengthScale || 1) * px;
  const halfL = len / 2;
  const kR = Math.max(1.2, (Number(item.kWireDiaMm || 2.0) * px) / 2);
  const wireColor = '#fde047';

  if (variant === 'olecranon_screw') {
    const screwTopY = -halfL + 4 * px;
    const screwTipY = halfL - 4 * px;
    const diaPx = Number(item.screwDiaMm || 6.5) * px;
    const tunnelX = 10 * px;
    const tunnelY = halfL * 0.54;

    // Arandela metálica proximal
    ctx.beginPath();
    ctx.rect(-diaPx * 0.95, screwTopY + 1.5 * px, diaPx * 1.9, 2.2 * px);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw * 0.85;
    ctx.stroke();

    // Túnel cortical dorsal del cúbito
    ctx.beginPath();
    ctx.arc(tunnelX, tunnelY, 2.1 * px, 0, Math.PI * 2);
    ctx.fillStyle = '#0f172a';
    ctx.fill();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Banda de tensión dorsal en 8 (perfil sagital)
    ctx.save();
    ctx.strokeStyle = wireColor;
    ctx.lineWidth = Math.max(1.5, lw * 0.9);
    ctx.beginPath();
    ctx.moveTo(2 * px, screwTopY + 3.5 * px);
    ctx.quadraticCurveTo(13 * px, screwTopY + 8 * px, 10 * px, 0);
    ctx.quadraticCurveTo(8 * px, tunnelY * 0.7, tunnelX, tunnelY);
    ctx.quadraticCurveTo(14 * px, 2 * px, 5 * px, screwTopY + 3.5 * px);
    ctx.stroke();
    ctx.restore();

    drawSurgicalScrew(ctx, 0, screwTopY, 0, screwTipY, diaPx, {
      stroke,
      fill: hexToRgba(stroke, 0.34),
      lineWidth: lw,
      partialThread: true
    });
    return;
  }

  if (variant === 'olecranon_k') {
    // Vista lateral de codo AO: 2 agujas K oblicuas hacia cortical anterior cubital + cerclaje dorsal
    const tunnelX = 9 * px;
    const tunnelY = halfL * 0.52;

    [-2.2 * px, 1.8 * px].forEach((off) => {
      ctx.beginPath();
      ctx.moveTo(off + 4.5 * px, -halfL + 4 * px);
      ctx.quadraticCurveTo(off + 3.5 * px, -halfL - 2.5 * px, off, -halfL);
      ctx.lineTo(off - 14 * px, halfL);
      ctx.strokeStyle = stroke;
      ctx.lineWidth = Math.max(2.0, kR * 2);
      ctx.lineCap = 'round';
      ctx.stroke();
    });

    ctx.beginPath();
    ctx.arc(tunnelX, tunnelY, 2.1 * px, 0, Math.PI * 2);
    ctx.fillStyle = '#0f172a';
    ctx.fill();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.save();
    ctx.strokeStyle = wireColor;
    ctx.lineWidth = Math.max(1.5, lw * 0.9);
    ctx.beginPath();
    ctx.moveTo(1 * px, -halfL + 4 * px);
    ctx.quadraticCurveTo(12 * px, -halfL + 12 * px, 11 * px, 0);
    ctx.lineTo(tunnelX, tunnelY);
    ctx.quadraticCurveTo(15 * px, 4 * px, 4 * px, -halfL + 5 * px);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Rótula Lateral: 2 agujas K longitudinales paralelas en mitad anterior + cerclaje sobre cara anterior
  [-2.6 * px, 0.8 * px].forEach((kx) => {
    ctx.beginPath();
    ctx.moveTo(kx + 4 * px, -halfL + 4 * px);
    ctx.quadraticCurveTo(kx + 3.5 * px, -halfL - 2.5 * px, kx, -halfL);
    ctx.lineTo(kx, halfL);
    ctx.strokeStyle = stroke;
    ctx.lineWidth = Math.max(2.0, kR * 2);
    ctx.lineCap = 'round';
    ctx.stroke();
  });

  ctx.save();
  ctx.strokeStyle = wireColor;
  ctx.lineWidth = Math.max(1.5, lw * 0.9);
  ctx.beginPath();
  ctx.moveTo(-2.5 * px, -halfL + 5 * px);
  ctx.quadraticCurveTo(11 * px, -halfL + 8 * px, 10 * px, 0);
  ctx.quadraticCurveTo(11 * px, halfL - 10 * px, -2.5 * px, halfL - 7 * px);
  ctx.quadraticCurveTo(7.5 * px, 0, 1 * px, -halfL + 5 * px);
  ctx.stroke();
  ctx.restore();
}

function drawTensionBand(ctx, px, item, stroke, fill, lw) {
  if (item.viewMode === 'profile') {
    drawTensionBandProfile(ctx, px, item, stroke, fill, lw);
    return;
  }

  const variant = item.variant || 'patella_k';
  const len = Number(item.lengthMm || 78) * Number(item.lengthScale || 1) * px;
  const halfL = len / 2;
  const halfW = (Number(item.widthMm || 22) * Number(item.widthScale || 1) * px) / 2;

  if (variant === 'olecranon_screw') {
    const screwTopY = -halfL + 4 * px;
    const screwTipY = halfL - 4 * px;
    const diaPx = Number(item.screwDiaMm || 6.5) * px;
    const tunnelY = halfL * 0.56;
    const wireW = Math.max(7 * px, diaPx * 0.95);

    ctx.beginPath();
    ctx.rect(-diaPx * 0.95, screwTopY + 1.5 * px, diaPx * 1.9, 2.2 * px);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw * 0.85;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, tunnelY, 2.2 * px, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.fill();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    drawFigureOfEightWire(ctx, screwTopY + 3.5 * px, tunnelY, wireW, px, stroke, lw);

    drawSurgicalScrew(ctx, 0, screwTopY, 0, screwTipY, diaPx, {
      stroke,
      fill: hexToRgba(stroke, 0.34),
      lineWidth: lw,
      partialThread: true
    });
    return;
  }

  const kR = Math.max(1.2, (Number(item.kWireDiaMm || 2.0) * px) / 2);
  const spread = variant === 'olecranon_k' ? Math.min(halfW, 8.5 * px) : halfW;
  const skew = variant === 'olecranon_k' ? 4.5 * px : 0;

  [-spread, spread].forEach((kx) => {
    const xBot = kx + skew;
    ctx.beginPath();
    ctx.moveTo(kx - kR * 2.4, -halfL + 4 * px);
    ctx.quadraticCurveTo(kx - kR * 2.2, -halfL - 2.5 * px, kx, -halfL);
    ctx.lineTo(xBot, halfL - 5 * px);
    ctx.lineTo(xBot, halfL);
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
   2. CLAVO ENDOMEDULAR DE HÚMERO (AP Y LATERAL)
   ============================================================ */
function drawHumeralNail(ctx, px, item, stroke, fill, lw) {
  const isProfile = item.viewMode === 'profile';
  const len = Number(item.lengthMm || 240) * Number(item.lengthScale || 1) * px;
  const halfL = len / 2;
  const dia = Number(item.diameterMm || 8) * Number(item.widthScale || 1) * px;
  const rProx = Math.max(dia * 0.62, 4.6 * px);
  const rDist = Math.max(dia * 0.48, 3.4 * px);
  const yBend = -halfL + len * 0.24;

  // En AP: curvatura proximal de Hertel (~5°). En Lateral: perfil recto con sutil arco anterior
  ctx.beginPath();
  if (isProfile) {
    const bow = 3.2 * px;
    ctx.moveTo(-rProx, -halfL);
    ctx.lineTo(rProx, -halfL);
    ctx.quadraticCurveTo(rDist + bow, 0, rDist, halfL - rDist * 1.6);
    ctx.quadraticCurveTo(0, halfL + rDist * 0.8, -rDist, halfL - rDist * 1.6);
    ctx.quadraticCurveTo(-rDist + bow, 0, -rProx, -halfL);
  } else {
    const bendX = -4.5 * px;
    ctx.moveTo(bendX - rProx, -halfL);
    ctx.lineTo(bendX + rProx, -halfL);
    ctx.quadraticCurveTo(rDist * 1.15, yBend, rDist, halfL - rDist * 1.6);
    ctx.quadraticCurveTo(0, halfL + rDist * 0.8, -rDist, halfL - rDist * 1.6);
    ctx.quadraticCurveTo(-rDist * 1.15, yBend, bendX - rProx, -halfL);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.stroke();

  // Bloqueos proximales (Ø4.0 mm)
  const pCount = Math.max(0, Math.min(4, Number(item.proxScrews ?? 3)));
  const proxSpecs = [
    { dy: 12, ang: -16, len: 42, isAp: false },
    { dy: 24, ang: 14, len: 38, isAp: true },
    { dy: 38, ang: -24, len: 46, isAp: false },
    { dy: 50, ang: 0, len: 34, isAp: true }
  ];

  for (let i = 0; i < pCount; i++) {
    const ps = proxSpecs[i];
    const cy = -halfL + ps.dy * px;
    const cx = isProfile ? 1.2 * px : -4.5 * px * Math.max(0, 1 - ps.dy / ((len / px) * 0.28));
    const showLongitudinal = isProfile ? ps.isAp : !ps.isAp || i === 1;

    if (item.showScrews !== false) {
      if (showLongitudinal) {
        const rad = ((isProfile ? (ps.ang > 0 ? 12 : -10) : ps.ang) * Math.PI) / 180;
        const sx1 = cx - Math.cos(rad) * 14 * px;
        const sy1 = cy - Math.sin(rad) * 14 * px;
        drawSurgicalScrew(
          ctx,
          sx1,
          sy1,
          sx1 + Math.cos(rad) * ps.len * px,
          sy1 + Math.sin(rad) * ps.len * px,
          3.8 * px,
          { stroke, fill: hexToRgba(stroke, 0.32), lineWidth: lw }
        );
      } else {
        drawAxialScrewHead(ctx, cx, cy, 2.5 * px, stroke);
      }
    } else {
      ctx.beginPath();
      ctx.arc(cx, cy, 1.9 * px, 0, Math.PI * 2);
      ctx.fillStyle = '#0f172a';
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.stroke();
    }
  }

  // Bloqueos distales (1 AP + 1 ML, Ø3.5 mm)
  const dCount = Math.max(0, Math.min(2, Number(item.distScrews ?? 2)));
  [
    { dOff: 18, isAp: true },
    { dOff: 32, isAp: false }
  ]
    .slice(0, dCount)
    .forEach((ds) => {
      const cy = halfL - ds.dOff * px;
      const longitudinal = isProfile ? ds.isAp : !ds.isAp;
      if (item.showScrews !== false) {
        if (longitudinal) {
          drawSurgicalScrew(ctx, -15 * px, cy, 15 * px, cy, 3.4 * px, {
            stroke,
            fill: hexToRgba(stroke, 0.32),
            lineWidth: lw
          });
        } else {
          drawAxialScrewHead(ctx, 0, cy, 2.2 * px, stroke);
        }
      } else {
        ctx.beginPath();
        ctx.arc(0, cy, 1.7 * px, 0, Math.PI * 2);
        ctx.fillStyle = '#0f172a';
        ctx.fill();
        ctx.strokeStyle = stroke;
        ctx.stroke();
      }
    });
}

/* ============================================================
   3. PLACA HELICOIDAL DE HÚMERO (MIPO 90° — AP Y LATERAL)
   ============================================================ */
function drawHumeralHelicalPlate(ctx, px, item, stroke, fill, lw) {
  const isProfile = item.viewMode === 'profile';
  const holes = Number(item.holes || 10);
  const len = Number(item.lengthMm || 80 + holes * 12) * Number(item.lengthScale || 1) * px;
  const halfL = len / 2;
  const ws = Number(item.widthScale || 1);

  const yHeadBot = -halfL + 40 * px;
  const yTwistMid = -halfL + len * 0.46;
  const yTwistBot = -halfL + len * 0.64;

  // En AP: proximal de canto (lateral), torsión 90°, distal de frente (anterior)
  // En Lateral: proximal de frente (lateral), torsión 90°, distal de canto (anterior)
  const proxW = (isProfile ? 11.5 : 3.4) * ws * px;
  const distW = (isProfile ? 3.2 : 6.2) * ws * px;
  const twistW = 2.6 * ws * px;

  ctx.beginPath();
  ctx.moveTo(-proxW * 0.65, -halfL);
  ctx.quadraticCurveTo(0, -halfL - 4 * px, proxW * 0.72, -halfL + 3 * px);
  ctx.bezierCurveTo(proxW, -halfL + 16 * px, proxW * 0.9, yHeadBot, proxW * 0.75, yHeadBot + 8 * px);
  ctx.bezierCurveTo(proxW * 0.6, yTwistMid - 10 * px, twistW, yTwistMid, distW, yTwistBot);
  ctx.lineTo(distW * 0.92, halfL - 5 * px);
  ctx.quadraticCurveTo(0, halfL + 3 * px, -distW * 0.92, halfL - 5 * px);
  ctx.lineTo(-distW, yTwistBot);
  ctx.bezierCurveTo(-twistW, yTwistMid, -proxW * 0.6, yTwistMid - 10 * px, -proxW * 0.75, yHeadBot + 8 * px);
  ctx.bezierCurveTo(-proxW * 0.9, yHeadBot, -proxW, -halfL + 14 * px, -proxW * 0.65, -halfL);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.stroke();

  // Línea de torsión helicoidal 90°
  ctx.save();
  ctx.strokeStyle = hexToRgba(stroke, 0.75);
  ctx.lineWidth = 1.1;
  ctx.setLineDash([3, 2]);
  ctx.beginPath();
  ctx.moveTo(-proxW * 0.65, yHeadBot + 12 * px);
  ctx.bezierCurveTo(twistW * 0.7, yTwistMid, -twistW * 0.7, yTwistMid + 8 * px, distW * 0.85, yTwistBot);
  ctx.stroke();
  ctx.restore();

  // Segmento proximal
  const proxScrews = [
    { y: -halfL + 11 * px, ang: -12, len: 42 },
    { y: -halfL + 21 * px, ang: 4, len: 46 },
    { y: -halfL + 31 * px, ang: -22, len: 48 }
  ];
  proxScrews.forEach((s) => {
    if (!isProfile) {
      // AP: tornillos cefálicos largos entrando hacia medial
      if (item.showScrews !== false) {
        const r = (s.ang * Math.PI) / 180;
        drawSurgicalScrew(
          ctx,
          -1.5 * px,
          s.y,
          -1.5 * px + Math.cos(r) * s.len * px,
          s.y + Math.sin(r) * s.len * px,
          3.5 * px,
          { stroke, fill: hexToRgba(stroke, 0.3), lineWidth: lw }
        );
      }
    } else {
      // Lateral: cabeza lateral de frente (doble fila de orificios / cabezas axiales)
      [-4.2 * px, 4.2 * px].forEach((hx) => {
        if (item.showScrews !== false) drawAxialScrewHead(ctx, hx, s.y, 2.0 * px, stroke);
        else {
          ctx.beginPath();
          ctx.arc(hx, s.y, 1.6 * px, 0, Math.PI * 2);
          ctx.fillStyle = '#0f172a';
          ctx.fill();
          ctx.strokeStyle = stroke;
          ctx.stroke();
        }
      });
    }
  });

  // Segmento distal
  const distCount = Math.max(3, holes - 4);
  const yStart = yTwistBot + 6 * px;
  const yEnd = halfL - 10 * px;
  for (let i = 0; i < distCount; i++) {
    const t = distCount > 1 ? i / (distCount - 1) : 0.5;
    const cy = yStart + (yEnd - yStart) * t;
    if (isProfile) {
      // Lateral: segmento anterior de canto con tornillos bicorticales hacia posterior
      if (item.showScrews !== false && (i === 0 || i === distCount - 1 || i % 2 === 0)) {
        drawSurgicalScrew(ctx, -1.5 * px, cy, 28 * px, cy, 3.5 * px, {
          stroke,
          fill: hexToRgba(stroke, 0.3),
          lineWidth: lw
        });
      }
    } else {
      // AP: segmento anterior de frente con orificios ovalados y cabezas axiales
      ctx.beginPath();
      ctx.ellipse(0, cy, 1.9 * px, 2.8 * px, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#0f172a';
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.1;
      ctx.stroke();
      if (item.showScrews !== false && (i === 0 || i === distCount - 1 || i % 2 === 0)) {
        drawAxialScrewHead(ctx, 0, cy, 2.1 * px, stroke);
      }
    }
  }
}

/* ============================================================
   4. PLACAS CONDILARES DE HÚMERO DISTAL (AP Y LATERAL)
   ============================================================ */
function drawDistalHumerusPlate(ctx, px, item, stroke, fill, lw, isMedial) {
  const isProfile = item.viewMode === 'profile';
  const holes = Number(item.holes || 7);
  const len = Number(item.lengthMm || 58 + holes * 10) * Number(item.lengthScale || 1) * px;
  const halfL = len / 2;
  const ws = Number(item.widthScale || 1);

  if (isProfile) {
    // Perfil sagital: placa de bajo perfil con curva anterior distal de ~28°
    const thick = 3.2 * ws * px;
    const halfT = thick / 2;
    const curveY = halfL - 34 * px;
    const antShift = 11 * px;

    ctx.beginPath();
    ctx.moveTo(-halfT, -halfL + 3 * px);
    ctx.quadraticCurveTo(0, -halfL - 1 * px, halfT, -halfL + 3 * px);
    ctx.lineTo(halfT, curveY);
    ctx.quadraticCurveTo(halfT + antShift * 0.45, halfL - 14 * px, antShift + halfT, halfL - 2 * px);
    ctx.quadraticCurveTo(antShift, halfL + 3 * px, antShift - halfT, halfL - 2 * px);
    ctx.quadraticCurveTo(-halfT + antShift * 0.35, halfL - 14 * px, -halfT, curveY);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.stroke();

    const shaftHoles = Math.max(3, holes - 3);
    const yTop = -halfL + 10 * px;
    const yMid = curveY - 4 * px;
    for (let i = 0; i < shaftHoles; i++) {
      const t = shaftHoles > 1 ? i / (shaftHoles - 1) : 0.5;
      const cy = yTop + (yMid - yTop) * t;
      if (item.showScrews !== false && (i === 0 || i === shaftHoles - 1 || i % 2 === 0)) {
        drawSurgicalScrew(ctx, -halfT * 0.5, cy, 24 * px, cy, 3.2 * px, {
          stroke,
          fill: hexToRgba(stroke, 0.3),
          lineWidth: lw
        });
      }
    }

    // Bloque distal sagital
    [
      { x: antShift * 0.45, y: halfL - 22 * px },
      { x: antShift * 0.8, y: halfL - 12 * px },
      { x: antShift * 0.98, y: halfL - 3 * px }
    ].forEach((pt) => {
      if (item.showScrews !== false) {
        if (!isMedial) {
          // Dorsolateral: tornillos posteroanteriores hacia capitelum
          drawSurgicalScrew(ctx, pt.x - 1 * px, pt.y, pt.x + 26 * px, pt.y + 4 * px, 2.7 * px, {
            stroke,
            fill: hexToRgba(stroke, 0.32),
            lineWidth: lw
          });
        } else {
          // Medial: tornillos transcondilares vistos axialmente
          drawAxialScrewHead(ctx, pt.x, pt.y, 2.1 * px, stroke);
        }
      }
    });
    return;
  }

  // Vista AP coronal
  const sw = 4.6 * ws * px;
  const dir = isMedial ? 1 : -1;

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
   5. PLACA DE RECONSTRUCCIÓN MALEABLE 3.5 mm (FRENTE Y PERFIL)
   ============================================================ */
function drawMalleableReconPlate(ctx, px, item, stroke, fill, lw) {
  const isProfile = item.viewMode === 'profile';
  const pts = getReconCtrlPts(item);
  const p0 = { x: pts[0].x * px, y: pts[0].y * px };
  const p1 = { x: pts[1].x * px, y: pts[1].y * px };
  const p2 = { x: pts[2].x * px, y: pts[2].y * px };

  const holes = Math.max(4, Number(item.holes || 8));
  const ws = Number(item.widthScale || 1);
  const halfW = (isProfile ? 1.85 : 5.0) * ws * px;
  const steps = Math.max(48, holes * 10);

  const leftEdge = [];
  const rightEdge = [];

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const s = evalQuadBezier(p0, p1, p2, t);
    const wave = isProfile ? 1.0 : 0.78 + 0.22 * Math.cos(t * holes * Math.PI * 2);
    const tipTaper = t < 0.04 ? t / 0.04 : t > 0.96 ? (1 - t) / 0.04 : 1;
    const w = halfW * wave * (0.62 + 0.38 * tipTaper);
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

  // Orificios y tornillos según la vista (Frente = cabezas axiales · Perfil = tornillos roscados Ø3.5 mm)
  for (let i = 0; i < holes; i++) {
    const t = (i + 0.5) / holes;
    const s = evalQuadBezier(p0, p1, p2, t);

    if (isProfile) {
      // Marca del paso del orificio en el canto de la placa
      ctx.beginPath();
      ctx.moveTo(s.x - s.nx * halfW, s.y - s.ny * halfW);
      ctx.lineTo(s.x + s.nx * halfW, s.y + s.ny * halfW);
      ctx.strokeStyle = hexToRgba(stroke, 0.8);
      ctx.lineWidth = 1.0;
      ctx.stroke();

      if (item.showScrews !== false && (i === 0 || i === holes - 1 || i % 2 === 0)) {
        drawSurgicalScrew(
          ctx,
          s.x - s.nx * halfW * 0.7,
          s.y - s.ny * halfW * 0.7,
          s.x + s.nx * 26 * px,
          s.y + s.ny * 26 * px,
          3.5 * px,
          { stroke, fill: hexToRgba(stroke, 0.32), lineWidth: lw }
        );
      }
    } else {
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

      if (item.showScrews !== false && (i === 0 || i === holes - 1 || i % 2 === 0)) {
        drawAxialScrewHead(ctx, s.x, s.y, 2.0 * px, stroke);
      }
    }
  }
}

export function describeAdvancedTraumaImplant(item) {
  const spec = ADVANCED_TRAUMA_CATALOG[item?.type];
  if (!spec) return 'Implante';
  const side = item.flipped === -1 ? 'Izq.' : 'Der.';
  const view = getAdvancedViewLabel(item);
  if (item.type === 'tension_band') {
    const v = spec.variants.find((x) => x.id === item.variant)?.label || 'Obenque';
    const wTxt = item.variant === 'patella_k' && item.viewMode !== 'profile' ? ` (ancho ${Math.round(item.widthMm || 22)} mm)` : '';
    return `${spec.name} · ${v}${wTxt} · ${view}`;
  }
  if (item.type === 'nail_humerus') {
    return `${spec.name} (${side}, ${view}) · Ø${item.diameterMm || 8} × ${Math.round((item.lengthMm || 240) * (item.lengthScale || 1))} mm`;
  }
  return `${spec.name} (${side}, ${view}) · ${item.holes || 8} orif.`;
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
