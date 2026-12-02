/**
 * TraumaPlan — Implantes Avanzados de Osteosíntesis con Vistas AP / Lateral (advancedTraumaImplants.js)
 * Incluye Obenque refinado (Rótula ancho libre / Olécranon 2K o 1 Tornillo Ø6.5),
 * Clavo de Húmero, Placa Helicoidal de Húmero (MIPO 90°), Placas Condilares de
 * Húmero Distal (Medial y Dorsolateral) y Placa de Reconstrucción Maleable (Frente y Perfil)
 * con muescas LC-DCP de bajo perfil, Combi-Holes, halo de contraste radiográfico y
 * gestión individual de tornillos (Bloqueado vs. Cortical, color, longitud y ángulo).
 */

import {
  hexToRgba,
  drawHandleNode
} from '../arthroplasty/prosthesisPrimitives.js';

const FALLBACK_PX_PER_MM = 4.0;
const DEG_PER_RAD = 180 / Math.PI;
const RAD_PER_DEG = Math.PI / 180;

const clamp = (val, min, max) => Math.max(min, Math.min(max, val));

function normalizeAngleDiff(deg) {
  return ((deg + 180) % 360 + 360) % 360 - 180;
}

const BASE_VISUAL = {
  viewMode: 'front', // 'front' (AP / Frente) | 'profile' (Lateral / Perfil)
  lowProfile: true,
  color: '#00e5ff',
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
      color: '#ff2a85',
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
      color: '#00e5ff',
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
      color: '#22ff66',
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

/* ============================================================
   PRIMITIVAS DE ALTO CONTRASTE, COMBI-HOLE Y TORNILLO BLOQ/CORT
   ============================================================ */

function fillAndStrokeWithHalo(ctx, stroke, fill, lw) {
  ctx.fillStyle = fill;
  ctx.fill();

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(2, 6, 14, 0.88)';
  ctx.lineWidth = lw + 2.2;
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.stroke();
  ctx.restore();
}

function strokeLineWithHalo(ctx, stroke, lw) {
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(2, 6, 14, 0.85)';
  ctx.lineWidth = lw + 2.2;
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.stroke();
  ctx.restore();
}

function drawAxialScrewHead(ctx, x, y, r, stroke, isLocking = true) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = hexToRgba(stroke, 0.86);
  ctx.fill();
  ctx.strokeStyle = 'rgba(2, 6, 14, 0.92)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Ranura hexagonal central
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    const hx = x + Math.cos(a) * r * 0.45;
    const hy = y + Math.sin(a) * r * 0.45;
    if (i === 0) ctx.moveTo(hx, hy);
    else ctx.lineTo(hx, hy);
  }
  ctx.closePath();
  ctx.fillStyle = 'rgba(3, 8, 16, 0.88)';
  ctx.fill();

  if (isLocking) {
    ctx.beginPath();
    ctx.arc(x, y, r * 1.08, 0, Math.PI * 2);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 0.9;
    ctx.stroke();
  }
  ctx.restore();
}

function drawCombiHolePx(ctx, x, y, rx, ry, angleRad, plateColor, screw, showAxial) {
  ctx.save();
  ctx.translate(x, y);
  if (angleRad) ctx.rotate(angleRad);

  // Cápsula del Combi-Hole
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(3, 8, 16, 0.86)';
  ctx.fill();
  ctx.strokeStyle = plateColor;
  ctx.lineWidth = 1.15;
  ctx.stroke();

  // Aro roscado de bloqueo en un extremo del orificio
  const isHorizontal = rx > ry;
  const lockOff = (isHorizontal ? rx : ry) * 0.28;
  const lockR = Math.min(rx, ry) * 0.72;
  ctx.beginPath();
  ctx.arc(isHorizontal ? -lockOff : 0, isHorizontal ? 0 : -lockOff, lockR, 0, Math.PI * 2);
  ctx.strokeStyle = hexToRgba(plateColor, 0.78);
  ctx.lineWidth = 0.85;
  ctx.setLineDash([2, 1.4]);
  ctx.stroke();
  ctx.setLineDash([]);

  if (showAxial && screw && screw.active) {
    const isLock = screw.lockType !== 'cortical';
    const scCol = screw.color || '#ffee00';
    const headShift = isLock ? -lockOff : lockOff * 0.85;
    drawAxialScrewHead(
      ctx,
      isHorizontal ? headShift : 0,
      isHorizontal ? 0 : headShift,
      Math.min(rx, ry) * 0.88,
      scCol,
      isLock
    );
  }
  ctx.restore();
}

/**
 * Dibuja un tornillo quirúrgico roscado en píxeles de pantalla entre (x1, y1) y (x2, y2),
 * diferenciando Bloqueado (cabeza cónica roscada) vs Cortical (cabeza esférica),
 * con halo de contraste radiográfico y respeto total al color individual.
 */
function drawAdvThreadedScrew(ctx, x1, y1, x2, y2, diaPx, opts = {}) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  if (len < 3) return;

  const ang = Math.atan2(y2 - y1, x2 - x1);
  const stroke = opts.stroke || '#ffee00';
  const isSel = Boolean(opts.isSel);
  const isHov = Boolean(opts.isHov);
  const isLocking = opts.lockType === 'locking';
  const isPartial = Boolean(opts.partialThread);
  const lw = (Number(opts.lineWidth) || 1.6) * (isSel || isHov ? 1.25 : 0.92);
  const haloColor = isSel ? 'rgba(255, 255, 255, 0.92)' : 'rgba(2, 6, 14, 0.88)';
  const haloW = lw + (isSel ? 2.8 : 1.9);
  const fill = hexToRgba(stroke, isSel ? 0.5 : 0.36);

  const d = Math.max(3.2, diaPx);
  const rOut = d * (isPartial ? 0.54 : 0.5);
  const rCore = rOut * (isPartial ? 0.56 : 0.66);
  const rHead = rOut * (isLocking ? 1.52 : 1.66);
  const headLen = Math.min(len * 0.18, Math.max(d * (isLocking ? 0.8 : 0.72), 4.2));
  const tipLen = Math.min(len * 0.18, Math.max(d * 0.85, 4.5));
  const bodyEnd = Math.max(headLen + 2, len - tipLen);
  const pitch = Math.max(2.6, d * (isPartial ? 0.48 : 0.38));
  const threadStart = isPartial
    ? Math.max(headLen + 2, bodyEnd - (bodyEnd - headLen) * 0.44)
    : headLen + Math.max(1.2, pitch * 0.5);

  ctx.save();
  ctx.translate(x1, y1);
  ctx.rotate(ang);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // 1. Cabeza diferenciada (Bloqueada cónica roscada vs Cortical semiesférica)
  ctx.beginPath();
  if (isLocking) {
    ctx.moveTo(0, -rHead);
    ctx.lineTo(0, rHead);
    ctx.lineTo(headLen * 1.04, rCore * 1.08);
    ctx.lineTo(headLen * 1.04, -rCore * 1.08);
    ctx.closePath();
  } else {
    ctx.moveTo(0, -rHead);
    ctx.quadraticCurveTo(-headLen * 0.68, 0, 0, rHead);
    ctx.lineTo(headLen, rCore);
    ctx.lineTo(headLen, -rCore);
    ctx.closePath();
  }
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = haloColor;
  ctx.lineWidth = haloW;
  ctx.stroke();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.stroke();

  if (isLocking) {
    ctx.beginPath();
    ctx.moveTo(headLen * 0.34, -rHead * 0.82);
    ctx.lineTo(headLen * 0.34, rHead * 0.82);
    ctx.moveTo(headLen * 0.68, -rHead * 0.64);
    ctx.lineTo(headLen * 0.68, rHead * 0.64);
    ctx.strokeStyle = stroke;
    ctx.lineWidth = Math.max(0.8, lw * 0.52);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(-headLen * 0.24, -rCore * 0.52);
    ctx.lineTo(headLen * 0.45, -rCore * 0.52);
    ctx.moveTo(-headLen * 0.24, rCore * 0.52);
    ctx.lineTo(headLen * 0.45, rCore * 0.52);
    ctx.strokeStyle = stroke;
    ctx.lineWidth = Math.max(0.85, lw * 0.55);
    ctx.stroke();
  }

  // 2. Vástago y dientes de rosca
  ctx.beginPath();
  ctx.moveTo(headLen, -rCore);
  if (threadStart > headLen) ctx.lineTo(threadStart, -rCore);

  let x = threadStart;
  while (x + pitch <= bodyEnd) {
    ctx.lineTo(x + pitch * 0.35, -rOut);
    ctx.lineTo(x + pitch * 0.82, -rCore);
    x += pitch;
  }

  ctx.lineTo(bodyEnd, -rCore * 0.9);
  ctx.lineTo(len, 0);
  ctx.lineTo(bodyEnd, rCore * 0.9);

  while (x - pitch >= threadStart - 0.05) {
    const prev = x - pitch;
    ctx.lineTo(prev + pitch * 0.82, rCore);
    ctx.lineTo(prev + pitch * 0.35, rOut);
    x = prev;
  }

  ctx.lineTo(threadStart, rCore);
  ctx.lineTo(headLen, rCore);
  ctx.closePath();

  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = haloColor;
  ctx.lineWidth = haloW;
  ctx.stroke();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.stroke();

  // 3. Estrías helicoidales
  ctx.beginPath();
  for (let tx = threadStart + pitch * 0.35; tx < bodyEnd - pitch * 0.25; tx += pitch) {
    ctx.moveTo(tx, -rOut * 0.9);
    ctx.lineTo(tx + pitch * 0.42, rOut * 0.9);
  }
  ctx.strokeStyle = stroke;
  ctx.globalAlpha *= 0.72;
  ctx.lineWidth = Math.max(0.75, lw * 0.5);
  ctx.stroke();

  ctx.restore();
}

function drawScrewTipNodePx(ctx, x, y, col, isSel, isHov) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, isSel || isHov ? 5.2 : 3.8, 0, Math.PI * 2);
  ctx.fillStyle = isSel ? '#ffffff' : isHov ? '#00e5ff' : col;
  ctx.fill();
  ctx.strokeStyle = '#02060e';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();
}

function drawEmptyHoleHandlePx(ctx, x, y, isHov) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, 4.2, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(9, 13, 20, 0.84)';
  ctx.fill();
  ctx.strokeStyle = isHov ? '#00e5ff' : 'rgba(203, 213, 225, 0.85)';
  ctx.lineWidth = 1.3;
  ctx.setLineDash([2.5, 2]);
  ctx.stroke();
  ctx.restore();
}

/* ============================================================
   GESTIÓN INDIVIDUAL DE TORNILLOS EN IMPLANTES AVANZADOS
   ============================================================ */

function getAdvScrewMaxAngleDeg(screw) {
  if (!screw) return 0;
  const base = Number(screw.maxVarAngleDeg || 0);
  if (screw.lockType === 'cortical' && screw.supportsLockToggle) {
    return Math.max(25, base);
  }
  return base;
}

export function buildAdvancedImplantScrews(item, previousScrews = []) {
  if (!item || !isAdvancedTraumaType(item.type) || item.type === 'tension_band') {
    return [];
  }

  const prevMap = new Map();
  (previousScrews || []).forEach((s) => prevMap.set(s.id, s));

  const mergePrev = (def) => {
    const base = {
      lockType: 'locking',
      supportsLockToggle: true,
      customColor: false,
      angleOffsetDeg: 0,
      maxVarAngleDeg: 15,
      ...def
    };
    const prev = prevMap.get(base.id);
    if (!prev) return base;

    const lockType =
      base.supportsLockToggle && (prev.lockType === 'cortical' || prev.lockType === 'locking')
        ? prev.lockType
        : base.lockType;
    const merged = {
      ...base,
      active: typeof prev.active === 'boolean' ? prev.active : base.active,
      lengthMm: typeof prev.lengthMm === 'number' ? clamp(prev.lengthMm, base.minLenMm, base.maxLenMm) : base.lengthMm,
      lockType,
      customColor: Boolean(prev.customColor),
      color: prev.customColor && prev.color ? prev.color : base.color
    };
    const maxAng = getAdvScrewMaxAngleDeg(merged);
    merged.angleOffsetDeg =
      typeof prev.angleOffsetDeg === 'number'
        ? clamp(prev.angleOffsetDeg, -maxAng, maxAng)
        : base.angleOffsetDeg;
    return merged;
  };

  const out = [];

  if (item.type === 'nail_humerus') {
    const pCount = clamp(Number(item.proxScrews ?? 3), 0, 4);
    const dCount = clamp(Number(item.distScrews ?? 2), 0, 2);
    const proxDefaults = [
      { len: 42, col: '#22ff66' },
      { len: 38, col: '#ffee00' },
      { len: 46, col: '#22ff66' },
      { len: 34, col: '#ffee00' }
    ];
    for (let i = 0; i < pCount; i++) {
      out.push(
        mergePrev({
          id: `nh_prox_${i}`,
          shortLabel: `P${i + 1}`,
          label: `Bloqueo Proximal #${i + 1}`,
          role: 'head',
          active: true,
          lockType: 'cortical',
          supportsLockToggle: false,
          diameterMm: 4.0,
          lengthMm: proxDefaults[i].len,
          minLenMm: 20,
          maxLenMm: 68,
          maxVarAngleDeg: 8,
          color: proxDefaults[i].col
        })
      );
    }
    for (let i = 0; i < dCount; i++) {
      out.push(
        mergePrev({
          id: `nh_dist_${i}`,
          shortLabel: `D${i + 1}`,
          label: `Bloqueo Distal ${i === 0 ? 'AP' : 'ML'}`,
          role: 'dist_ml',
          active: true,
          lockType: 'cortical',
          supportsLockToggle: false,
          diameterMm: 3.5,
          lengthMm: 30,
          minLenMm: 16,
          maxLenMm: 56,
          maxVarAngleDeg: 5,
          color: '#00e5ff'
        })
      );
    }
    return out;
  }

  if (item.type === 'plate_humeral_helical') {
    const holes = Number(item.holes || 10);
    const proxLens = [42, 46, 48];
    for (let i = 0; i < 3; i++) {
      out.push(
        mergePrev({
          id: `hh_p${i}`,
          shortLabel: `P${i + 1}`,
          label: `Cefálico Proximal #${i + 1}`,
          role: 'head',
          active: true,
          lockType: 'locking',
          supportsLockToggle: true,
          diameterMm: 3.5,
          lengthMm: proxLens[i],
          minLenMm: 22,
          maxLenMm: 66,
          maxVarAngleDeg: 15,
          color: '#00e5ff'
        })
      );
    }
    const distCount = Math.max(3, holes - 4);
    for (let i = 0; i < distCount; i++) {
      out.push(
        mergePrev({
          id: `hh_d${i}`,
          shortLabel: `${i + 1}`,
          label: `Diáfisis Distal #${i + 1}`,
          role: 'shaft',
          active: i === 0 || i === distCount - 1 || i % 2 === 0,
          lockType: 'locking',
          supportsLockToggle: true,
          diameterMm: 3.5,
          lengthMm: 28,
          minLenMm: 14,
          maxLenMm: 52,
          maxVarAngleDeg: 15,
          color: '#ffee00'
        })
      );
    }
    return out;
  }

  if (item.type === 'plate_humerus_distal_medial' || item.type === 'plate_humerus_distal_lateral') {
    const holes = Number(item.holes || 7);
    const shaftHoles = Math.max(3, holes - 3);
    for (let i = 0; i < shaftHoles; i++) {
      out.push(
        mergePrev({
          id: `hd_s${i}`,
          shortLabel: `${i + 1}`,
          label: `Diáfisis #${i + 1}`,
          role: 'shaft',
          active: i === 0 || i === shaftHoles - 1 || i % 2 === 0,
          lockType: 'locking',
          supportsLockToggle: true,
          diameterMm: 3.5,
          lengthMm: 26,
          minLenMm: 12,
          maxLenMm: 50,
          maxVarAngleDeg: 15,
          color: '#ffee00'
        })
      );
    }
    const distLens = item.type === 'plate_humerus_distal_medial' ? [42, 48, 44] : [42, 46, 40];
    for (let i = 0; i < 3; i++) {
      out.push(
        mergePrev({
          id: `hd_d${i}`,
          shortLabel: `C${i + 1}`,
          label: `Condilar Distal #${i + 1}`,
          role: 'head',
          active: true,
          lockType: 'locking',
          supportsLockToggle: true,
          diameterMm: 2.7,
          lengthMm: distLens[i],
          minLenMm: 14,
          maxLenMm: 62,
          maxVarAngleDeg: 15,
          color: '#00e5ff'
        })
      );
    }
    return out;
  }

  if (item.type === 'plate_recon_malleable') {
    const holes = Math.max(4, Number(item.holes || 8));
    for (let i = 0; i < holes; i++) {
      out.push(
        mergePrev({
          id: `rec_${i}`,
          shortLabel: `${i + 1}`,
          label: `Orificio #${i + 1}`,
          role: 'shaft',
          active: i === 0 || i === holes - 1 || i % 2 === 0,
          lockType: 'locking',
          supportsLockToggle: true,
          diameterMm: 3.5,
          lengthMm: 26,
          minLenMm: 10,
          maxLenMm: 75,
          maxVarAngleDeg: 15,
          color: '#ffee00'
        })
      );
    }
    return out;
  }

  return out;
}

function getResolvedScrews(item) {
  if (Array.isArray(item.screws) && item.screws.length > 0) return item.screws;
  return buildAdvancedImplantScrews(item, []);
}

/**
 * Calcula la geometría local (en mm) de cada tornillo según la vista actual y el moldeo.
 * Permite tanto el renderizado como el arrastre directo de la punta desde implantEngine.js.
 */
export function getAdvancedScrewsLayoutLocalMm(item) {
  const screws = getResolvedScrews(item);
  if (screws.length === 0) return [];

  const isProfile = item.viewMode === 'profile';
  const ws = Number(item.widthScale || 1);
  const ls = Number(item.lengthScale || 1);
  const res = [];

  const pushEntry = (screw, origin, baseAngleRad, visibleLongitudinal) => {
    const ang = baseAngleRad + (screw.angleOffsetDeg || 0) * RAD_PER_DEG;
    const len = Number(screw.lengthMm || 26);
    res.push({
      screw,
      visibleLongitudinal,
      origin,
      baseAngleRad,
      angleRad: ang,
      tip: {
        x: origin.x + Math.cos(ang) * len,
        y: origin.y + Math.sin(ang) * len
      }
    });
  };

  if (item.type === 'nail_humerus') {
    const len = Number(item.lengthMm || 240) * ls;
    const halfL = len / 2;
    const proxSpecs = [
      { dy: 12, ang: -16, isAp: false },
      { dy: 24, ang: 14, isAp: true },
      { dy: 38, ang: -24, isAp: false },
      { dy: 50, ang: 0, isAp: true }
    ];
    const distSpecs = [
      { dOff: 18, isAp: true },
      { dOff: 32, isAp: false }
    ];

    screws.forEach((sc) => {
      if (sc.id.startsWith('nh_prox_')) {
        const i = parseInt(sc.id.replace('nh_prox_', ''), 10) || 0;
        const ps = proxSpecs[i] || proxSpecs[0];
        const cy = -halfL + ps.dy;
        const cx = isProfile ? 1.2 : -4.5 * Math.max(0, 1 - ps.dy / (len * 0.28));
        const showLong = isProfile ? ps.isAp : !ps.isAp || i === 1;
        const baseDeg = isProfile ? (ps.ang > 0 ? 12 : -10) : ps.ang;
        const rad = baseDeg * RAD_PER_DEG;
        const origin = showLong
          ? { x: cx - Math.cos(rad) * 14, y: cy - Math.sin(rad) * 14 }
          : { x: cx, y: cy };
        pushEntry(sc, origin, rad, showLong);
      } else if (sc.id.startsWith('nh_dist_')) {
        const i = parseInt(sc.id.replace('nh_dist_', ''), 10) || 0;
        const ds = distSpecs[i] || distSpecs[0];
        const cy = halfL - ds.dOff;
        const showLong = isProfile ? ds.isAp : !ds.isAp;
        const origin = showLong ? { x: -sc.lengthMm / 2, y: cy } : { x: 0, y: cy };
        pushEntry(sc, origin, 0, showLong);
      }
    });
    return res;
  }

  if (item.type === 'plate_humeral_helical') {
    const holes = Number(item.holes || 10);
    const len = Number(item.lengthMm || 80 + holes * 12) * ls;
    const halfL = len / 2;
    const yTwistBot = -halfL + len * 0.64;
    const proxSpecs = [
      { y: -halfL + 11, ang: -12 },
      { y: -halfL + 21, ang: 4 },
      { y: -halfL + 31, ang: -22 }
    ];
    const distCount = Math.max(3, holes - 4);
    const yStart = yTwistBot + 6;
    const yEnd = halfL - 10;

    screws.forEach((sc) => {
      if (sc.id.startsWith('hh_p')) {
        const i = parseInt(sc.id.replace('hh_p', ''), 10) || 0;
        const ps = proxSpecs[i] || proxSpecs[0];
        const origin = { x: !isProfile ? -1.5 : 0, y: ps.y };
        pushEntry(sc, origin, ps.ang * RAD_PER_DEG, !isProfile);
      } else if (sc.id.startsWith('hh_d')) {
        const i = parseInt(sc.id.replace('hh_d', ''), 10) || 0;
        const t = distCount > 1 ? i / (distCount - 1) : 0.5;
        const cy = yStart + (yEnd - yStart) * t;
        const origin = { x: isProfile ? -1.5 : 0, y: cy };
        pushEntry(sc, origin, 0, isProfile);
      }
    });
    return res;
  }

  if (item.type === 'plate_humerus_distal_medial' || item.type === 'plate_humerus_distal_lateral') {
    const isMedial = item.type === 'plate_humerus_distal_medial';
    const holes = Number(item.holes || 7);
    const len = Number(item.lengthMm || 58 + holes * 10) * ls;
    const halfL = len / 2;
    const shaftHoles = Math.max(3, holes - 3);
    const dir = isMedial ? 1 : -1;

    if (isProfile) {
      const thick = 3.2 * ws;
      const halfT = thick / 2;
      const curveY = halfL - 34;
      const antShift = 11;
      const yTop = -halfL + 10;
      const yMid = curveY - 4;
      const distPts = [
        { x: antShift * 0.45, y: halfL - 22 },
        { x: antShift * 0.8, y: halfL - 12 },
        { x: antShift * 0.98, y: halfL - 3 }
      ];

      screws.forEach((sc) => {
        if (sc.id.startsWith('hd_s')) {
          const i = parseInt(sc.id.replace('hd_s', ''), 10) || 0;
          const t = shaftHoles > 1 ? i / (shaftHoles - 1) : 0.5;
          const cy = yTop + (yMid - yTop) * t;
          pushEntry(sc, { x: -halfT * 0.5, y: cy }, 0, true);
        } else if (sc.id.startsWith('hd_d')) {
          const i = parseInt(sc.id.replace('hd_d', ''), 10) || 0;
          const pt = distPts[i] || distPts[0];
          pushEntry(sc, { x: pt.x - (isMedial ? 0 : 1), y: pt.y }, 9 * RAD_PER_DEG, !isMedial);
        }
      });
    } else {
      const yTop = -halfL + 10;
      const yMid = halfL - 40;
      const distSpecs = isMedial
        ? [
            { x: dir * 6, y: halfL - 24, ang: 175 },
            { x: dir * 10, y: halfL - 14, ang: 184 },
            { x: dir * 9, y: halfL - 5, ang: 192 }
          ]
        : [
            { x: dir * 6, y: halfL - 24, ang: 6 },
            { x: dir * 10, y: halfL - 14, ang: -4 },
            { x: dir * 8, y: halfL - 5, ang: -12 }
          ];

      screws.forEach((sc) => {
        if (sc.id.startsWith('hd_s')) {
          const i = parseInt(sc.id.replace('hd_s', ''), 10) || 0;
          const t = shaftHoles > 1 ? i / (shaftHoles - 1) : 0.5;
          const cy = yTop + (yMid - yTop) * t;
          const baseAng = dir > 0 ? Math.PI : 0;
          pushEntry(sc, { x: 0, y: cy }, baseAng, true);
        } else if (sc.id.startsWith('hd_d')) {
          const i = parseInt(sc.id.replace('hd_d', ''), 10) || 0;
          const ds = distSpecs[i] || distSpecs[0];
          pushEntry(sc, { x: ds.x, y: ds.y }, ds.ang * RAD_PER_DEG, true);
        }
      });
    }
    return res;
  }

  if (item.type === 'plate_recon_malleable') {
    const pts = getReconCtrlPts(item);
    const holes = Math.max(4, Number(item.holes || 8));
    const halfW = (isProfile ? 1.85 : 5.0) * ws;

    screws.forEach((sc, idx) => {
      const i = sc.id.startsWith('rec_') ? (parseInt(sc.id.replace('rec_', ''), 10) || idx) : idx;
      const t = (i + 0.5) / holes;
      const s = evalQuadBezier(pts[0], pts[1], pts[2], t);
      const baseAng = Math.atan2(s.ny, s.nx);
      const origin = isProfile
        ? { x: s.x - s.nx * halfW * 0.72, y: s.y - s.ny * halfW * 0.72 }
        : { x: s.x, y: s.y };
      pushEntry(sc, origin, baseAng, isProfile);
    });
    return res;
  }

  return res;
}

export function updateAdvancedScrewFromTipLocalMm(item, screw, tipLocalMm) {
  const layout = getAdvancedScrewsLayoutLocalMm(item).find((e) => e.screw.id === screw.id);
  if (!layout) return;

  const dx = tipLocalMm.x - layout.origin.x;
  const dy = tipLocalMm.y - layout.origin.y;
  const rawLen = Math.hypot(dx, dy);

  screw.lengthMm = clamp(Math.round(rawLen), screw.minLenMm, screw.maxLenMm);

  const maxAng = getAdvScrewMaxAngleDeg(screw);
  if (rawLen > 4 && maxAng > 0) {
    const rawAngleDeg = Math.atan2(dy, dx) * DEG_PER_RAD;
    const baseDeg = layout.baseAngleRad * DEG_PER_RAD;
    const delta = normalizeAngleDiff(rawAngleDeg - baseDeg);
    screw.angleOffsetDeg = clamp(delta, -maxAng, maxAng);
  }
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
   1. BANDA DE TENSIÓN / OBENQUE (AP Y LATERAL — ALTO CONTRASTE)
   ============================================================ */
function drawFigureOfEightWire(ctx, topY, botY, halfW, px, lw) {
  const wireColor = '#ffee00';
  const yCross = (topY + botY) * 0.5;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-halfW - 2 * px, topY);
  ctx.quadraticCurveTo(0, topY - 4.5 * px, halfW + 2 * px, topY);
  ctx.lineTo(-halfW - 1.5 * px, botY);
  ctx.quadraticCurveTo(0, botY + 4.5 * px, halfW + 1.5 * px, botY);
  ctx.closePath();
  strokeLineWithHalo(ctx, wireColor, Math.max(1.7, lw * 0.95));

  const twistX = halfW + 3.2 * px;
  const twistY = yCross - 4 * px;
  ctx.beginPath();
  ctx.moveTo(twistX - 2.5 * px, twistY);
  ctx.lineTo(twistX + 5.5 * px, twistY - 2.2 * px);
  ctx.moveTo(twistX, twistY - 2 * px);
  ctx.lineTo(twistX + 3.5 * px, twistY + 1.5 * px);
  strokeLineWithHalo(ctx, wireColor, Math.max(1.5, lw * 0.85));
  ctx.restore();
}

function drawTensionBandProfile(ctx, px, item, stroke, fill, lw) {
  const variant = item.variant || 'patella_k';
  const len = Number(item.lengthMm || 78) * Number(item.lengthScale || 1) * px;
  const halfL = len / 2;
  const kR = Math.max(1.3, (Number(item.kWireDiaMm || 2.0) * px) / 2);
  const wireColor = '#ffee00';

  if (variant === 'olecranon_screw') {
    const screwTopY = -halfL + 4 * px;
    const screwTipY = halfL - 4 * px;
    const diaPx = Number(item.screwDiaMm || 6.5) * px;
    const tunnelX = 10 * px;
    const tunnelY = halfL * 0.54;

    // Arandela metálica proximal
    ctx.beginPath();
    ctx.rect(-diaPx * 0.95, screwTopY + 1.5 * px, diaPx * 1.9, 2.2 * px);
    fillAndStrokeWithHalo(ctx, stroke, fill, lw * 0.9);

    // Túnel cortical dorsal del cúbito
    ctx.beginPath();
    ctx.arc(tunnelX, tunnelY, 2.1 * px, 0, Math.PI * 2);
    ctx.fillStyle = '#030712';
    ctx.fill();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Banda de tensión dorsal en 8 (perfil sagital)
    ctx.beginPath();
    ctx.moveTo(2 * px, screwTopY + 3.5 * px);
    ctx.quadraticCurveTo(13 * px, screwTopY + 8 * px, 10 * px, 0);
    ctx.quadraticCurveTo(8 * px, tunnelY * 0.7, tunnelX, tunnelY);
    ctx.quadraticCurveTo(14 * px, 2 * px, 5 * px, screwTopY + 3.5 * px);
    strokeLineWithHalo(ctx, wireColor, Math.max(1.7, lw * 0.92));

    drawAdvThreadedScrew(ctx, 0, screwTopY, 0, screwTipY, diaPx, {
      stroke,
      lockType: 'cortical',
      lineWidth: lw,
      partialThread: true
    });
    return;
  }

  if (variant === 'olecranon_k') {
    const tunnelX = 9 * px;
    const tunnelY = halfL * 0.52;

    [-2.2 * px, 1.8 * px].forEach((off) => {
      ctx.beginPath();
      ctx.moveTo(off + 4.5 * px, -halfL + 4 * px);
      ctx.quadraticCurveTo(off + 3.5 * px, -halfL - 2.5 * px, off, -halfL);
      ctx.lineTo(off - 14 * px, halfL);
      strokeLineWithHalo(ctx, stroke, Math.max(2.1, kR * 2));
    });

    ctx.beginPath();
    ctx.arc(tunnelX, tunnelY, 2.1 * px, 0, Math.PI * 2);
    ctx.fillStyle = '#030712';
    ctx.fill();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(1 * px, -halfL + 4 * px);
    ctx.quadraticCurveTo(12 * px, -halfL + 12 * px, 11 * px, 0);
    ctx.lineTo(tunnelX, tunnelY);
    ctx.quadraticCurveTo(15 * px, 4 * px, 4 * px, -halfL + 5 * px);
    strokeLineWithHalo(ctx, wireColor, Math.max(1.7, lw * 0.92));
    return;
  }

  // Rótula Lateral
  [-2.6 * px, 0.8 * px].forEach((kx) => {
    ctx.beginPath();
    ctx.moveTo(kx + 4 * px, -halfL + 4 * px);
    ctx.quadraticCurveTo(kx + 3.5 * px, -halfL - 2.5 * px, kx, -halfL);
    ctx.lineTo(kx, halfL);
    strokeLineWithHalo(ctx, stroke, Math.max(2.1, kR * 2));
  });

  ctx.beginPath();
  ctx.moveTo(-2.5 * px, -halfL + 5 * px);
  ctx.quadraticCurveTo(11 * px, -halfL + 8 * px, 10 * px, 0);
  ctx.quadraticCurveTo(11 * px, halfL - 10 * px, -2.5 * px, halfL - 7 * px);
  ctx.quadraticCurveTo(7.5 * px, 0, 1 * px, -halfL + 5 * px);
  strokeLineWithHalo(ctx, wireColor, Math.max(1.7, lw * 0.92));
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
    fillAndStrokeWithHalo(ctx, stroke, fill, lw * 0.9);

    ctx.beginPath();
    ctx.arc(0, tunnelY, 2.2 * px, 0, Math.PI * 2);
    ctx.fillStyle = '#030712';
    ctx.fill();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    drawFigureOfEightWire(ctx, screwTopY + 3.5 * px, tunnelY, wireW, px, lw);

    drawAdvThreadedScrew(ctx, 0, screwTopY, 0, screwTipY, diaPx, {
      stroke,
      lockType: 'cortical',
      lineWidth: lw,
      partialThread: true
    });
    return;
  }

  const kR = Math.max(1.3, (Number(item.kWireDiaMm || 2.0) * px) / 2);
  const spread = variant === 'olecranon_k' ? Math.min(halfW, 8.5 * px) : halfW;
  const skew = variant === 'olecranon_k' ? 4.5 * px : 0;

  [-spread, spread].forEach((kx) => {
    const xBot = kx + skew;
    ctx.beginPath();
    ctx.moveTo(kx - kR * 2.4, -halfL + 4 * px);
    ctx.quadraticCurveTo(kx - kR * 2.2, -halfL - 2.5 * px, kx, -halfL);
    ctx.lineTo(xBot, halfL - 5 * px);
    ctx.lineTo(xBot, halfL);
    strokeLineWithHalo(ctx, stroke, Math.max(2.1, kR * 2));
  });

  const wireTop = -halfL + 7 * px;
  const wireBot = variant === 'olecranon_k' ? halfL * 0.58 : halfL - 10 * px;
  drawFigureOfEightWire(ctx, wireTop, wireBot, spread, px, lw);
}

/* ============================================================
   RENDERIZADOR COMÚN DE TORNILLOS INDIVIDUALES PARA AVANZADOS
   ============================================================ */
function renderAdvancedScrews(ctx, px, item, lw, opts = {}) {
  if (item.showScrews === false) return;
  const layout = getAdvancedScrewsLayoutLocalMm(item);
  const isImpSel = Boolean(opts.isSelected);
  const selId = opts.selectedScrewId || null;
  const hovId = opts.hoveredScrewId || null;

  layout.forEach((entry) => {
    const { screw, visibleLongitudinal, origin, tip } = entry;
    const isSel = isImpSel && screw.id === selId;
    const isHov = isImpSel && screw.id === hovId;
    const scCol = screw.color || '#ffee00';

    if (!screw.active) {
      if (isImpSel && visibleLongitudinal) {
        drawEmptyHoleHandlePx(ctx, origin.x * px, origin.y * px, isHov);
      }
      return;
    }

    if (!visibleLongitudinal) {
      // Para clavo o cabeza lateral en vista ortogonal se dibuja cabeza axial
      if (item.type === 'nail_humerus' || (item.type === 'plate_humerus_distal_medial' && item.viewMode === 'profile' && screw.role === 'head')) {
        drawAxialScrewHead(ctx, origin.x * px, origin.y * px, Math.max(2.1 * px, 3.2), scCol, screw.lockType === 'locking');
      }
      return;
    }

    drawAdvThreadedScrew(
      ctx,
      origin.x * px,
      origin.y * px,
      tip.x * px,
      tip.y * px,
      (screw.diameterMm || 3.5) * px,
      {
        stroke: scCol,
        lockType: screw.supportsLockToggle ? (screw.lockType || 'locking') : 'cortical',
        lineWidth: lw,
        isSel,
        isHov
      }
    );

    if (isImpSel) {
      drawScrewTipNodePx(ctx, tip.x * px, tip.y * px, scCol, isSel, isHov);
    }
  });
}

/* ============================================================
   2. CLAVO ENDOMEDULAR DE HÚMERO (AP Y LATERAL)
   ============================================================ */
function drawHumeralNail(ctx, px, item, stroke, fill, lw, opts) {
  const isProfile = item.viewMode === 'profile';
  const len = Number(item.lengthMm || 240) * Number(item.lengthScale || 1) * px;
  const halfL = len / 2;
  const dia = Number(item.diameterMm || 8) * Number(item.widthScale || 1) * px;
  const rProx = Math.max(dia * 0.62, 4.6 * px);
  const rDist = Math.max(dia * 0.48, 3.4 * px);
  const yBend = -halfL + len * 0.24;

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
  fillAndStrokeWithHalo(ctx, stroke, fill, lw);

  // Orificios vacíos del clavo
  const layout = getAdvancedScrewsLayoutLocalMm(item);
  layout.forEach((entry) => {
    if (item.showScrews === false || !entry.screw.active) {
      const cy = entry.origin.y * px;
      const cx = entry.visibleLongitudinal ? 0 : entry.origin.x * px;
      ctx.beginPath();
      ctx.arc(cx, cy, 1.8 * px, 0, Math.PI * 2);
      ctx.fillStyle = '#030712';
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }
  });

  renderAdvancedScrews(ctx, px, item, lw, opts);
}

/* ============================================================
   3. PLACA HELICOIDAL DE HÚMERO (MIPO 90° — BAJO PERFIL)
   ============================================================ */
function drawHumeralHelicalPlate(ctx, px, item, stroke, fill, lw, opts) {
  const isProfile = item.viewMode === 'profile';
  const isLowProfile = item.lowProfile !== false;
  const holes = Number(item.holes || 10);
  const len = Number(item.lengthMm || 80 + holes * 12) * Number(item.lengthScale || 1) * px;
  const halfL = len / 2;
  const ws = Number(item.widthScale || 1);

  const yHeadBot = -halfL + 40 * px;
  const yTwistMid = -halfL + len * 0.46;
  const yTwistBot = -halfL + len * 0.64;

  const proxW = (isProfile ? 11.5 : 3.4) * ws * px;
  const distW = (isProfile ? 3.2 : 6.2) * ws * px;
  const twistW = 2.6 * ws * px;

  const distCount = Math.max(3, holes - 4);
  const yStart = yTwistBot + 6 * px;
  const yEnd = halfL - 10 * px;

  ctx.beginPath();
  ctx.moveTo(-proxW * 0.62, -halfL + 2 * px);
  ctx.quadraticCurveTo(0, -halfL - 3.5 * px, proxW * 0.68, -halfL + 3 * px);
  ctx.bezierCurveTo(proxW, -halfL + 16 * px, proxW * 0.9, yHeadBot, proxW * 0.75, yHeadBot + 8 * px);
  ctx.bezierCurveTo(proxW * 0.6, yTwistMid - 10 * px, twistW, yTwistMid, distW, yTwistBot);

  // En vista Lateral (segmento distal de canto), trazar muescas de contacto limitado en cara ósea (+x)
  if (isProfile && isLowProfile && distCount >= 2) {
    const notchDepth = distW * 0.72;
    const footHalf = Math.min(2.6 * px, ((yEnd - yStart) / Math.max(1, distCount - 1)) * 0.24);
    for (let i = 0; i < distCount - 1; i++) {
      const y1 = yStart + ((yEnd - yStart) * i) / (distCount - 1) + footHalf;
      const y2 = yStart + ((yEnd - yStart) * (i + 1)) / (distCount - 1) - footHalf;
      ctx.lineTo(distW, y1);
      if (y2 > y1 + 1) {
        const span = y2 - y1;
        ctx.bezierCurveTo(
          distW - notchDepth, y1 + span * 0.18,
          distW - notchDepth, y2 - span * 0.18,
          distW, y2
        );
      }
    }
  }

  ctx.lineTo(distW * 0.88, halfL - 5 * px);
  ctx.quadraticCurveTo(0, halfL + 3 * px, -distW * 0.88, halfL - 5 * px);
  ctx.lineTo(-distW, yTwistBot);
  ctx.bezierCurveTo(-twistW, yTwistMid, -proxW * 0.6, yTwistMid - 10 * px, -proxW * 0.75, yHeadBot + 8 * px);
  ctx.bezierCurveTo(-proxW * 0.9, yHeadBot, -proxW, -halfL + 14 * px, -proxW * 0.62, -halfL + 2 * px);
  ctx.closePath();
  fillAndStrokeWithHalo(ctx, stroke, fill, lw);

  // Línea de torsión helicoidal 90°
  ctx.save();
  ctx.strokeStyle = hexToRgba(stroke, 0.8);
  ctx.lineWidth = 1.15;
  ctx.setLineDash([3, 2]);
  ctx.beginPath();
  ctx.moveTo(-proxW * 0.65, yHeadBot + 12 * px);
  ctx.bezierCurveTo(twistW * 0.7, yTwistMid, -twistW * 0.7, yTwistMid + 8 * px, distW * 0.85, yTwistBot);
  ctx.stroke();
  ctx.restore();

  const screws = getResolvedScrews(item);
  const showAxial = item.showScrews !== false;

  // Orificios proximales en Lateral (cara lateral de frente)
  if (isProfile) {
    const proxYs = [-halfL + 11 * px, -halfL + 21 * px, -halfL + 31 * px];
    proxYs.forEach((py, idx) => {
      const sc = screws.find((s) => s.id === `hh_p${idx}`);
      [-4.2 * px, 4.2 * px].forEach((hx) => {
        if (showAxial && sc?.active) {
          drawAxialScrewHead(ctx, hx, py, 2.0 * px, sc.color || '#00e5ff', sc.lockType !== 'cortical');
        } else {
          ctx.beginPath();
          ctx.arc(hx, py, 1.6 * px, 0, Math.PI * 2);
          ctx.fillStyle = '#030712';
          ctx.fill();
          ctx.strokeStyle = stroke;
          ctx.stroke();
        }
      });
    });
  }

  // Orificios distales en AP (Combi-Holes frontales) o marcas de canal en Lateral
  for (let i = 0; i < distCount; i++) {
    const t = distCount > 1 ? i / (distCount - 1) : 0.5;
    const cy = yStart + (yEnd - yStart) * t;
    const sc = screws.find((s) => s.id === `hh_d${i}`);
    if (!isProfile) {
      drawCombiHolePx(ctx, 0, cy, 2.0 * px, 3.0 * px, 0, stroke, sc, showAxial);
    } else if (sc && !sc.active) {
      ctx.fillStyle = 'rgba(2, 6, 14, 0.9)';
      ctx.fillRect(-distW * 0.85, cy - 1.5 * px, distW * 1.7, 3.0 * px);
    }
  }

  renderAdvancedScrews(ctx, px, item, lw, opts);
}

/* ============================================================
   4. PLACAS CONDILARES DE HÚMERO DISTAL (BAJO PERFIL + LC-DCP)
   ============================================================ */
function drawDistalHumerusPlate(ctx, px, item, stroke, fill, lw, isMedial, opts) {
  const isProfile = item.viewMode === 'profile';
  const isLowProfile = item.lowProfile !== false;
  const holes = Number(item.holes || 7);
  const len = Number(item.lengthMm || 58 + holes * 10) * Number(item.lengthScale || 1) * px;
  const halfL = len / 2;
  const ws = Number(item.widthScale || 1);
  const screws = getResolvedScrews(item);
  const shaftHoles = Math.max(3, holes - 3);

  if (isProfile) {
    const thick = 3.2 * ws * px;
    const halfT = thick / 2;
    const curveY = halfL - 34 * px;
    const antShift = 11 * px;
    const yTop = -halfL + 10 * px;
    const yMid = curveY - 4 * px;

    ctx.beginPath();
    ctx.moveTo(-halfT, -halfL + 4 * px);
    ctx.quadraticCurveTo(0, -halfL - 1.5 * px, halfT, -halfL + 4 * px);

    // Muescas de contacto limitado LC-DCP en cara ósea (+halfT) entre orificios diafisarios
    if (isLowProfile && shaftHoles >= 2) {
      const notchDepth = thick * 0.44;
      const footHalf = Math.min(2.4 * px, ((yMid - yTop) / Math.max(1, shaftHoles - 1)) * 0.24);
      for (let i = 0; i < shaftHoles - 1; i++) {
        const y1 = yTop + ((yMid - yTop) * i) / (shaftHoles - 1) + footHalf;
        const y2 = yTop + ((yMid - yTop) * (i + 1)) / (shaftHoles - 1) - footHalf;
        ctx.lineTo(halfT, y1);
        if (y2 > y1 + 1) {
          const span = y2 - y1;
          ctx.bezierCurveTo(
            halfT - notchDepth, y1 + span * 0.18,
            halfT - notchDepth, y2 - span * 0.18,
            halfT, y2
          );
        }
      }
    }

    ctx.lineTo(halfT, curveY);
    ctx.quadraticCurveTo(halfT + antShift * 0.45, halfL - 14 * px, antShift + halfT, halfL - 2 * px);
    ctx.quadraticCurveTo(antShift, halfL + 3 * px, antShift - halfT, halfL - 2 * px);
    ctx.quadraticCurveTo(-halfT + antShift * 0.35, halfL - 14 * px, -halfT, curveY);
    ctx.closePath();
    fillAndStrokeWithHalo(ctx, stroke, fill, lw);

    for (let i = 0; i < shaftHoles; i++) {
      const t = shaftHoles > 1 ? i / (shaftHoles - 1) : 0.5;
      const cy = yTop + (yMid - yTop) * t;
      const sc = screws.find((s) => s.id === `hd_s${i}`);
      if (sc && !sc.active) {
        ctx.fillStyle = 'rgba(2, 6, 14, 0.9)';
        ctx.fillRect(-halfT * 0.85, cy - 1.4 * px, thick * 0.85, 2.8 * px);
      }
    }

    renderAdvancedScrews(ctx, px, item, lw, opts);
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
  fillAndStrokeWithHalo(ctx, stroke, fill, lw);

  const yTop = -halfL + 10 * px;
  const yMid = halfL - 40 * px;
  for (let i = 0; i < shaftHoles; i++) {
    const t = shaftHoles > 1 ? i / (shaftHoles - 1) : 0.5;
    const cy = yTop + (yMid - yTop) * t;
    const sc = screws.find((s) => s.id === `hd_s${i}`);
    drawCombiHolePx(ctx, 0, cy, 1.7 * px, 2.6 * px, 0, stroke, sc, false);
  }

  const distPts = isMedial
    ? [{ x: dir * 6, y: halfL - 24 * px }, { x: dir * 10, y: halfL - 14 * px }, { x: dir * 9, y: halfL - 5 * px }]
    : [{ x: dir * 6, y: halfL - 24 * px }, { x: dir * 10, y: halfL - 14 * px }, { x: dir * 8, y: halfL - 5 * px }];

  distPts.forEach((pt) => {
    ctx.beginPath();
    ctx.arc(pt.x * px, pt.y, 1.5 * px, 0, Math.PI * 2);
    ctx.fillStyle = '#030712';
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.05;
    ctx.stroke();
  });

  renderAdvancedScrews(ctx, px, item, lw, opts);
}

/* ============================================================
   5. PLACA DE RECONSTRUCCIÓN MALEABLE 3.5 mm (MUESCAS LC-DCP)
   ============================================================ */
function drawMalleableReconPlate(ctx, px, item, stroke, fill, lw, opts) {
  const isProfile = item.viewMode === 'profile';
  const isLowProfile = item.lowProfile !== false;
  const pts = getReconCtrlPts(item);
  const p0 = { x: pts[0].x * px, y: pts[0].y * px };
  const p1 = { x: pts[1].x * px, y: pts[1].y * px };
  const p2 = { x: pts[2].x * px, y: pts[2].y * px };

  const holes = Math.max(4, Number(item.holes || 8));
  const ws = Number(item.widthScale || 1);
  const halfW = (isProfile ? 1.95 : 5.0) * ws * px;
  const steps = Math.max(64, holes * 14);

  const boneEdge = [];   // +nx (cara ósea en Perfil)
  const outerEdge = [];  // -nx (cara externa en Perfil)

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const s = evalQuadBezier(p0, p1, p2, t);
    const tipTaper = t < 0.045 ? t / 0.045 : t > 0.955 ? (1 - t) / 0.045 : 1;

    if (isProfile) {
      // Perfil con extremos biselados de bajo perfil y muescas arqueadas de contacto limitado en cara ósea (+nx)
      const outerW = halfW * (0.48 + 0.52 * tipTaper);
      let boneW = halfW * (0.65 + 0.35 * tipTaper);
      if (isLowProfile && t > 0.06 && t < 0.94) {
        // phase = 0 en los centros de orificio, +/-0.5 entre orificios -> muesca hacia adentro (-nx) entre orificios
        const u = t * holes;
        const distFromHole = Math.abs(u - Math.floor(u) - 0.5); // 0 en orificio, 0.5 en el puente
        const notchFactor = Math.max(0, (distFromHole - 0.18) / 0.32); // 0 junto al orificio, 1 en medio
        const smoothNotch = notchFactor * notchFactor * (3 - 2 * notchFactor);
        boneW -= halfW * 0.82 * smoothNotch;
      }
      boneEdge.push({ x: s.x + s.nx * boneW, y: s.y + s.ny * boneW });
      outerEdge.push({ x: s.x - s.nx * outerW, y: s.y - s.ny * outerW });
    } else {
      // Frente: muescas características de placa de reconstrucción en cintura entre cada orificio
      const wave = isLowProfile
        ? 0.72 + 0.28 * Math.cos(t * holes * Math.PI * 2 - Math.PI)
        : 0.86 + 0.14 * Math.cos(t * holes * Math.PI * 2 - Math.PI);
      const w = halfW * wave * (0.6 + 0.4 * tipTaper);
      boneEdge.push({ x: s.x + s.nx * w, y: s.y + s.ny * w });
      outerEdge.push({ x: s.x - s.nx * w, y: s.y - s.ny * w });
    }
  }

  ctx.beginPath();
  ctx.moveTo(boneEdge[0].x, boneEdge[0].y);
  boneEdge.forEach((p) => ctx.lineTo(p.x, p.y));
  for (let i = outerEdge.length - 1; i >= 0; i--) ctx.lineTo(outerEdge[i].x, outerEdge[i].y);
  ctx.closePath();
  fillAndStrokeWithHalo(ctx, stroke, fill, lw);

  const screws = getResolvedScrews(item);
  const showAxial = item.showScrews !== false;

  for (let i = 0; i < holes; i++) {
    const t = (i + 0.5) / holes;
    const s = evalQuadBezier(p0, p1, p2, t);
    const sc = screws.find((x) => x.id === `rec_${i}`);

    if (isProfile) {
      if (sc && !sc.active) {
        // Orificio libre claramente abierto en el canto
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(Math.atan2(s.ty, s.tx));
        ctx.fillStyle = 'rgba(2, 6, 14, 0.92)';
        ctx.fillRect(-1.4 * px, -halfW * 0.92, 2.8 * px, halfW * 1.84);
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.moveTo(s.x - s.nx * halfW, s.y - s.ny * halfW);
        ctx.lineTo(s.x + s.nx * halfW, s.y + s.ny * halfW);
        ctx.strokeStyle = sc?.lockType === 'cortical' ? hexToRgba(stroke, 0.85) : '#ffffff';
        ctx.lineWidth = 1.1;
        ctx.stroke();
      }
    } else {
      const tanAngle = Math.atan2(s.ty, s.tx);
      drawCombiHolePx(ctx, s.x, s.y, 2.5 * px, 1.75 * px, tanAngle, stroke, sc, showAxial);
    }
  }

  renderAdvancedScrews(ctx, px, item, lw, opts);
}

export function describeAdvancedTraumaImplant(item) {
  const spec = ADVANCED_TRAUMA_CATALOG[item?.type];
  if (!spec) return 'Implante';
  const side = item.flipped === -1 ? 'Izq.' : 'Der.';
  const view = getAdvancedViewLabel(item);
  const lpTag = item.type !== 'tension_band' && item.type !== 'nail_humerus' && item.lowProfile !== false ? ' Bajo Perfil' : '';

  if (item.type === 'tension_band') {
    const v = spec.variants.find((x) => x.id === item.variant)?.label || 'Obenque';
    const wTxt = item.variant === 'patella_k' && item.viewMode !== 'profile' ? ` (ancho ${Math.round(item.widthMm || 22)} mm)` : '';
    return `${spec.name} · ${v}${wTxt} · ${view}`;
  }
  if (item.type === 'nail_humerus') {
    return `${spec.name} (${side}, ${view}) · Ø${item.diameterMm || 8} × ${Math.round((item.lengthMm || 240) * (item.lengthScale || 1))} mm`;
  }
  const screws = Array.isArray(item.screws) ? item.screws : [];
  const active = screws.filter((s) => s.active);
  const scTag = screws.length ? ` · ${active.length}/${screws.length} torn.` : '';
  return `${spec.name}${lpTag} (${side}, ${view}) · ${item.holes || 8} orif.${scTag}`;
}

export function drawAdvancedTraumaImplant(ctx, engine, calibration, item, opts = {}) {
  const tf = getTransform(engine, calibration, item);
  const handles = getAdvancedTraumaHandlesLocalMm(item);
  const px = tf.pxPerMm;
  const isSel = Boolean(opts.isSelected);
  const isHov = Boolean(opts.isHovered);
  const alpha = typeof item.opacity === 'number' ? item.opacity : 0.86;
  const stroke = item.color || '#00e5ff';
  const fill = hexToRgba(stroke, isSel ? 0.28 : 0.2);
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
      drawHumeralNail(ctx, px, item, stroke, fill, lw, opts);
      break;
    case 'plate_humeral_helical':
      drawHumeralHelicalPlate(ctx, px, item, stroke, fill, lw, opts);
      break;
    case 'plate_humerus_distal_medial':
      drawDistalHumerusPlate(ctx, px, item, stroke, fill, lw, true, opts);
      break;
    case 'plate_humerus_distal_lateral':
      drawDistalHumerusPlate(ctx, px, item, stroke, fill, lw, false, opts);
      break;
    case 'plate_recon_malleable':
      drawMalleableReconPlate(ctx, px, item, stroke, fill, lw, opts);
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
