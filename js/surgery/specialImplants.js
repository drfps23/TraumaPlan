/**
 * TraumaPlan — Implantes Especiales (specialImplants.js)
 * Módulo independiente para:
 * - Placa Anatómica de Clavícula (curva en S, Superior y Perfil)
 * - Placa Gancho Clavicular (gancho subacromial anatómico)
 * - Sistema DHS (Tornillo Dinámico de Cadera 130°–140° con cañón sincronizado)
 * - Respaldo compatible de Banda de Tensión / Obenque
 */

import { hexToRgba } from '../arthroplasty/prosthesisPrimitives.js';
import { getPlateSystemSpec } from './screwConfig.js';

export const SPECIAL_IMPLANT_TYPES = new Set([
  'plate_clavicle',
  'plate_hook',
  'plate_dhs',
  'tension_band'
]);

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function drawRoundedRect(ctx, x, y, w, h, r) {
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

export function createSpecialImplantDefaults(type) {
  const base = { type, viewMode: 'front', rotation: 0, flipped: 1, opacity: 0.78 };
  switch (type) {
    case 'plate_clavicle':
      return { ...base, system: 3.5, holes: 7, rotation: -Math.PI / 2, color: '#38bdf8' };
    case 'plate_hook':
      return { ...base, system: 3.5, holes: 5, rotation: -Math.PI / 2, color: '#22d3ee' };
    case 'plate_dhs':
      return { ...base, system: 4.5, holes: 4, color: '#a855f7' };
    case 'tension_band':
      return { ...base, lengthMm: 75, obenqueMode: 'kwire', color: '#f59e0b' };
    default:
      return null;
  }
}

export function getSpecialDimensionsMm(imp) {
  const isProfile = imp.viewMode === 'profile';

  if (imp.type === 'plate_clavicle') {
    const spec = getPlateSystemSpec(imp.system || 3.5);
    const lengthMm = (imp.holes - 1) * spec.pitchMm + spec.marginMm * 2;
    return { widthMm: isProfile ? 10 : spec.widthMm * 2.1, lengthMm, spec };
  }

  if (imp.type === 'plate_hook') {
    const spec = getPlateSystemSpec(imp.system || 3.5);
    const hookZoneMm = 26;
    const lengthMm = hookZoneMm + (imp.holes - 1) * spec.pitchMm + spec.marginMm * 2;
    return { widthMm: isProfile ? 24 : spec.widthMm * 1.6, hookZoneMm, lengthMm, spec };
  }

  if (imp.type === 'plate_dhs') {
    const spec = getPlateSystemSpec(4.5);
    const barrelZoneMm = 30;
    const lengthMm = barrelZoneMm + (imp.holes - 1) * spec.pitchMm + spec.marginMm * 2;
    return { widthMm: isProfile ? spec.widthMm : 42, barrelZoneMm, lengthMm, spec };
  }

  if (imp.type === 'tension_band') {
    return { widthMm: isProfile ? 24 : 34, lengthMm: imp.lengthMm || 75 };
  }

  return null;
}

/* ============================================================
   TORNILLOS CALIBRABLES PARA IMPLANTES ESPECIALES
   ============================================================ */
export function buildSpecialImplantScrews(imp, dims, prevMap) {
  const merge = (def) => {
    const prev = prevMap.get(def.id);
    if (!prev) return def;
    return {
      ...def,
      active: typeof prev.active === 'boolean' ? prev.active : def.active,
      lengthMm: typeof prev.lengthMm === 'number' ? clamp(prev.lengthMm, def.minLenMm, def.maxLenMm) : def.lengthMm,
      angleOffsetDeg:
        typeof prev.angleOffsetDeg === 'number'
          ? clamp(prev.angleOffsetDeg, -def.maxVarAngleDeg, def.maxVarAngleDeg)
          : def.angleOffsetDeg
    };
  };

  const screws = [];
  const halfL = dims.lengthMm / 2;
  const spec = dims.spec || getPlateSystemSpec(imp.system || 3.5);

  // 1. Placa Anatómica de Clavícula (tornillos cortos en perfil hacia inferior)
  if (imp.type === 'plate_clavicle') {
    const startY = -halfL + spec.marginMm;
    const mid = Math.floor(imp.holes / 2);
    for (let i = 0; i < imp.holes; i++) {
      const y = startY + i * spec.pitchMm;
      screws.push(merge({
        id: `clav_${i}`,
        label: `Clavícula #${i + 1}`,
        role: 'shaft',
        view: 'profile',
        originX: spec.thicknessMm / 2,
        originY: y,
        baseAngleDeg: 180,
        angleOffsetDeg: 0,
        maxVarAngleDeg: 15,
        lengthMm: 16,
        minLenMm: 10,
        maxLenMm: 28,
        diameterMm: spec.system,
        active: !(imp.holes >= 6 && i === mid),
        color: '#fbbf24'
      }));
    }
    return screws;
  }

  // 2. Placa Gancho Clavicular (orificios mediales en perfil)
  if (imp.type === 'plate_hook') {
    const startY = -halfL + dims.hookZoneMm + spec.marginMm;
    for (let i = 0; i < imp.holes; i++) {
      const y = startY + i * spec.pitchMm;
      screws.push(merge({
        id: `hook_${i}`,
        label: `Medial #${i + 1}`,
        role: 'shaft',
        view: 'profile',
        originX: spec.thicknessMm / 2,
        originY: y,
        baseAngleDeg: 180,
        angleOffsetDeg: 0,
        maxVarAngleDeg: 12,
        lengthMm: 16,
        minLenMm: 10,
        maxLenMm: 28,
        diameterMm: spec.system,
        active: true,
        color: '#fbbf24'
      }));
    }
    return screws;
  }

  // 3. Sistema DHS (Tornillo deslizante cefálico 135° + corticales 4.5 mm en vista AP/front)
  if (imp.type === 'plate_dhs') {
    const plateX = -10;
    screws.push(merge({
      id: 'dhs_lag',
      label: 'Tornillo Deslizante DHS (135°)',
      role: 'cephalic',
      view: 'front',
      originX: plateX - 2,
      originY: -halfL + 18,
      baseAngleDeg: -45, // 135° respecto a la diáfisis distal (+y)
      angleOffsetDeg: 0,
      maxVarAngleDeg: 5, // Permite ajustar de 130° a 140°
      lengthMm: 95,
      minLenMm: 65,
      maxLenMm: 130,
      diameterMm: 12.5,
      active: true,
      color: '#fbbf24'
    }));

    const startY = -halfL + dims.barrelZoneMm + spec.marginMm;
    for (let i = 0; i < imp.holes; i++) {
      const y = startY + i * spec.pitchMm;
      screws.push(merge({
        id: `dhs_cort_${i}`,
        label: `Cortical DHS #${i + 1}`,
        role: 'shaft',
        view: 'front',
        originX: plateX - 2,
        originY: y,
        baseAngleDeg: 0,
        angleOffsetDeg: 0,
        maxVarAngleDeg: 10,
        lengthMm: 38,
        minLenMm: 20,
        maxLenMm: 68,
        diameterMm: 4.5,
        active: true,
        color: '#38bdf8'
      }));
    }
    return screws;
  }

  return screws;
}

/* ============================================================
   DIBUJO VECTORIAL ANATÓMICO (FRENTE Y PERFIL) CON COLOR LIBRE
   ============================================================ */
function drawClaviclePlate(ctx, imp, dims, strokeMm) {
  const { lengthMm: L, spec } = dims;
  const halfL = L / 2;
  const isProfile = imp.viewMode === 'profile';
  const col = imp.color || '#38bdf8';

  if (isProfile) {
    const halfT = spec.thicknessMm / 2;
    drawRoundedRect(ctx, -halfT, -halfL, spec.thicknessMm, L, halfT * 0.85);
    ctx.fillStyle = hexToRgba(col, 0.32);
    ctx.fill();
    ctx.strokeStyle = col;
    ctx.lineWidth = strokeMm * 1.5;
    ctx.stroke();

    // Marcas de paso de tornillo en el canto de la placa
    const startY = -halfL + spec.marginMm;
    ctx.strokeStyle = hexToRgba(col, 0.85);
    ctx.lineWidth = strokeMm * 1.05;
    for (let i = 0; i < imp.holes; i++) {
      const y = startY + i * spec.pitchMm;
      ctx.beginPath();
      ctx.moveTo(-halfT, y);
      ctx.lineTo(halfT, y);
      ctx.stroke();
    }
    return;
  }

  // Vista superior en S anatómica con extremos redondeados y ancho uniforme
  const halfW = spec.widthMm / 2;
  const amp = Math.min(7.5, L * 0.085);
  const steps = 36;
  const freq = Math.PI * 1.6;
  const curveX = (t) => Math.sin((t - 0.5) * freq) * amp;
  const curveDxDt = (t) => Math.cos((t - 0.5) * freq) * amp * freq;

  const leftPts = [];
  const rightPts = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const y = -halfL + t * L;
    const x = curveX(t);
    const tx = curveDxDt(t);
    const ty = L;
    const mag = Math.hypot(tx, ty) || 1;
    const nx = ty / mag;
    const ny = -tx / mag;
    // Ahusamiento suave en extremos atraumáticos
    const cap = t < 0.05 ? Math.sqrt(t / 0.05) : t > 0.95 ? Math.sqrt((1 - t) / 0.05) : 1;
    const w = halfW * (0.42 + 0.58 * cap);
    leftPts.push({ x: x - nx * w, y: y - ny * w });
    rightPts.push({ x: x + nx * w, y: y + ny * w });
  }

  ctx.beginPath();
  ctx.moveTo(leftPts[0].x, leftPts[0].y);
  leftPts.forEach((p) => ctx.lineTo(p.x, p.y));
  for (let i = rightPts.length - 1; i >= 0; i--) {
    ctx.lineTo(rightPts[i].x, rightPts[i].y);
  }
  ctx.closePath();

  ctx.fillStyle = hexToRgba(col, 0.25);
  ctx.fill();
  ctx.strokeStyle = col;
  ctx.lineWidth = strokeMm * 1.5;
  ctx.stroke();

  // Orificios combinados LCP rotados según la tangente de la S
  const startY = -halfL + spec.marginMm;
  for (let i = 0; i < imp.holes; i++) {
    const y = startY + i * spec.pitchMm;
    const t = (y + halfL) / L;
    const angle = Math.atan2(L, curveDxDt(t)) - Math.PI / 2;
    ctx.save();
    ctx.translate(curveX(t), y);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.ellipse(0, 0, spec.holeR, spec.holeR * 1.32, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(3, 10, 20, 0.76)';
    ctx.fill();
    ctx.strokeStyle = col;
    ctx.lineWidth = strokeMm;
    ctx.stroke();
    ctx.restore();
  }
}

function drawHookPlate(ctx, imp, dims, strokeMm) {
  const { lengthMm: L, hookZoneMm, spec } = dims;
  const halfL = L / 2;
  const isProfile = imp.viewMode === 'profile';
  const col = imp.color || '#22d3ee';

  if (isProfile) {
    // Vista AP/Perfil real: contorno continuo cerrado con escalón y gancho subacromial atraumático
    const t = spec.thicknessMm;
    const ht = t / 2;
    const hookDrop = 16;
    const yStep = -halfL + hookZoneMm - 3;
    const yTip = -halfL + 2;
    const rBend = ht * 1.1;

    ctx.beginPath();
    // Arista derecha del cuerpo medial hacia el escalón
    ctx.moveTo(ht, halfL - ht);
    ctx.lineTo(ht, yStep - ht + rBend);
    ctx.quadraticCurveTo(ht, yStep - ht, ht - rBend, yStep - ht);
    // Tramo superior del escalón hacia el gancho
    ctx.lineTo(-hookDrop + ht + rBend, yStep - ht);
    ctx.quadraticCurveTo(-hookDrop + ht, yStep - ht, -hookDrop + ht, yStep - ht - rBend);
    // Cara interna del gancho subacromial
    ctx.lineTo(-hookDrop + ht, yTip + ht);
    // Punta atraumática redondeada bajo el acromion
    ctx.quadraticCurveTo(-hookDrop, yTip - ht * 1.1, -hookDrop - ht, yTip + ht);
    // Cara externa del gancho hacia el codo inferior
    ctx.lineTo(-hookDrop - ht, yStep + ht - rBend);
    ctx.quadraticCurveTo(-hookDrop - ht, yStep + ht, -hookDrop - ht + rBend, yStep + ht);
    // Tramo inferior del escalón volviendo a la clavícula
    ctx.lineTo(-ht - rBend, yStep + ht);
    ctx.quadraticCurveTo(-ht, yStep + ht, -ht, yStep + ht + rBend);
    // Arista izquierda del cuerpo medial y punta medial redondeada
    ctx.lineTo(-ht, halfL - ht);
    ctx.quadraticCurveTo(0, halfL + ht * 0.7, ht, halfL - ht);
    ctx.closePath();

    ctx.fillStyle = hexToRgba(col, 0.32);
    ctx.fill();
    ctx.strokeStyle = col;
    ctx.lineWidth = strokeMm * 1.5;
    ctx.stroke();

    // Marcas de orificios mediales en el perfil
    const startY = -halfL + hookZoneMm + spec.marginMm;
    ctx.strokeStyle = hexToRgba(col, 0.85);
    ctx.lineWidth = strokeMm * 1.05;
    for (let i = 0; i < imp.holes; i++) {
      const y = startY + i * spec.pitchMm;
      ctx.beginPath();
      ctx.moveTo(-ht, y);
      ctx.lineTo(ht, y);
      ctx.stroke();
    }
    return;
  }

  // Vista superior de la placa gancho con transición continua al brazo posterior
  const halfW = spec.widthMm / 2;
  const yNeck = -halfL + hookZoneMm * 0.62;
  const hookW = spec.widthMm * 0.52;

  ctx.beginPath();
  ctx.moveTo(-halfW, -halfL + 2.5);
  ctx.quadraticCurveTo(-halfW, -halfL, -halfW + hookW * 0.5, -halfL);
  ctx.quadraticCurveTo(-halfW + hookW, -halfL, -halfW + hookW, -halfL + 2.5);
  ctx.lineTo(-halfW + hookW, yNeck - 3);
  ctx.quadraticCurveTo(-halfW + hookW, yNeck + 2, halfW, yNeck + 5);
  ctx.lineTo(halfW, halfL - halfW * 0.8);
  ctx.quadraticCurveTo(halfW, halfL, 0, halfL);
  ctx.quadraticCurveTo(-halfW, halfL, -halfW, halfL - halfW * 0.8);
  ctx.closePath();

  ctx.fillStyle = hexToRgba(col, 0.25);
  ctx.fill();
  ctx.strokeStyle = col;
  ctx.lineWidth = strokeMm * 1.5;
  ctx.stroke();

  const startY = -halfL + hookZoneMm + spec.marginMm;
  for (let i = 0; i < imp.holes; i++) {
    const y = startY + i * spec.pitchMm;
    ctx.beginPath();
    ctx.ellipse(0, y, spec.holeR, spec.holeR * 1.32, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(3, 10, 20, 0.76)';
    ctx.fill();
    ctx.strokeStyle = col;
    ctx.lineWidth = strokeMm;
    ctx.stroke();
  }
}

function drawDhsPlate(ctx, imp, dims, strokeMm) {
  const { lengthMm: L, barrelZoneMm, spec } = dims;
  const halfL = L / 2;
  const isProfile = imp.viewMode === 'profile';
  const col = imp.color || '#a855f7';

  if (isProfile) {
    // Vista lateral de fémur: placa DHS vista de frente
    const halfW = spec.widthMm / 2;
    drawRoundedRect(ctx, -halfW, -halfL, spec.widthMm, L, halfW * 0.72);
    ctx.fillStyle = hexToRgba(col, 0.25);
    ctx.fill();
    ctx.strokeStyle = col;
    ctx.lineWidth = strokeMm * 1.5;
    ctx.stroke();

    // Orificio proximal del cañón + anillo biselado
    ctx.beginPath();
    ctx.arc(0, -halfL + 18, 6.2, 0, Math.PI * 2);
    ctx.fillStyle = hexToRgba(col, 0.36);
    ctx.fill();
    ctx.strokeStyle = col;
    ctx.lineWidth = strokeMm * 1.2;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, -halfL + 18, 3.8, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(251, 191, 36, 0.45)';
    ctx.fill();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = strokeMm;
    ctx.stroke();

    const startY = -halfL + barrelZoneMm + spec.marginMm;
    for (let i = 0; i < imp.holes; i++) {
      const y = startY + i * spec.pitchMm;
      ctx.beginPath();
      ctx.ellipse(0, y, spec.holeR, spec.holeR * 1.38, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(3, 10, 20, 0.78)';
      ctx.fill();
      ctx.strokeStyle = col;
      ctx.lineWidth = strokeMm;
      ctx.stroke();
    }
    return;
  }

  // Vista AP de cadera: placa lateral de canto + cañón tubular sincronizado con ángulo DHS (130°–140°)
  const plateX = -10;
  const thick = 5.4;
  const halfT = thick / 2;
  const lagScrew = (imp.screws || []).find((s) => s.id === 'dhs_lag');
  const angleOffsetDeg = lagScrew?.angleOffsetDeg || 0;
  const bRad = ((-45 + angleOffsetDeg) * Math.PI) / 180;
  const bLen = 38;

  // Cañón deslizante a 135° (±5°) con canal interno punteado
  ctx.save();
  ctx.translate(plateX, -halfL + 18);
  ctx.rotate(bRad);
  drawRoundedRect(ctx, -2.2, -6.3, bLen, 12.6, 2.8);
  ctx.fillStyle = hexToRgba(col, 0.30);
  ctx.fill();
  ctx.strokeStyle = col;
  ctx.lineWidth = strokeMm * 1.5;
  ctx.stroke();

  // Canal deslizante interno del tornillo cefálico
  ctx.save();
  ctx.strokeStyle = hexToRgba(col, 0.72);
  ctx.lineWidth = strokeMm * 0.9;
  ctx.setLineDash([strokeMm * 3, strokeMm * 2]);
  ctx.beginPath();
  ctx.moveTo(1, -3.5);
  ctx.lineTo(bLen - 2, -3.5);
  ctx.moveTo(1, 3.5);
  ctx.lineTo(bLen - 2, 3.5);
  ctx.stroke();
  ctx.restore();
  ctx.restore();

  // Placa diafisaria lateral de canto
  drawRoundedRect(ctx, plateX - halfT, -halfL, thick, L, halfT * 0.55);
  ctx.fillStyle = hexToRgba(col, 0.34);
  ctx.fill();
  ctx.strokeStyle = col;
  ctx.lineWidth = strokeMm * 1.5;
  ctx.stroke();

  // Marcas de los orificios corticales 4.5 mm
  const startY = -halfL + barrelZoneMm + spec.marginMm;
  ctx.strokeStyle = hexToRgba(col, 0.85);
  ctx.lineWidth = strokeMm * 1.05;
  for (let i = 0; i < imp.holes; i++) {
    const y = startY + i * spec.pitchMm;
    ctx.beginPath();
    ctx.moveTo(plateX - halfT, y);
    ctx.lineTo(plateX + halfT, y);
    ctx.stroke();
  }
}

function drawTensionBand(ctx, imp, dims, strokeMm) {
  const L = dims.lengthMm;
  const halfL = L / 2;
  const isProfile = imp.viewMode === 'profile';
  const isScrew = imp.obenqueMode === 'screw';
  const col = imp.color || '#38bdf8';
  const pinD = isScrew ? 4.0 : 2.0;
  const xs = isProfile ? [-1.8, 1.8] : [-9.5, 9.5];

  xs.forEach((px, idx) => {
    ctx.save();
    ctx.strokeStyle = col;
    ctx.fillStyle = hexToRgba(col, 0.32);
    ctx.lineWidth = strokeMm * 1.3;
    if (isScrew) {
      drawRoundedRect(ctx, px - pinD * 0.85, -halfL, pinD * 1.7, 5, 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.rect(px - pinD * 0.42, -halfL + 5, pinD * 0.84, L - 9);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(px + (idx === 0 ? -4 : 4), -halfL + 6);
      ctx.quadraticCurveTo(px + (idx === 0 ? -3 : 3), -halfL - 2, px, -halfL + 2);
      ctx.lineTo(px, halfL);
      ctx.lineWidth = Math.max(pinD, strokeMm * 2.2);
      ctx.lineCap = 'round';
      ctx.stroke();
    }
    ctx.restore();
  });

  ctx.save();
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = Math.max(1.3, strokeMm * 1.7);
  ctx.lineJoin = 'round';
  const topY = -halfL + 3;
  const botY = halfL - 10;
  if (!isProfile) {
    ctx.beginPath();
    ctx.moveTo(xs[0] - 2, topY);
    ctx.lineTo(xs[1] + 2, topY);
    ctx.lineTo(xs[0] - 3, botY);
    ctx.lineTo(xs[1] + 3, botY);
    ctx.closePath();
    ctx.stroke();
  } else {
    const surfX = -11;
    ctx.beginPath();
    ctx.moveTo(2, topY);
    ctx.quadraticCurveTo(surfX - 2, topY - 2, surfX, topY + 10);
    ctx.lineTo(surfX, botY - 8);
    ctx.quadraticCurveTo(surfX, botY + 3, 2, botY);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawSpecialImplantGeometry(ctx, imp, dims, strokeMm) {
  switch (imp.type) {
    case 'plate_clavicle':
      drawClaviclePlate(ctx, imp, dims, strokeMm);
      break;
    case 'plate_hook':
      drawHookPlate(ctx, imp, dims, strokeMm);
      break;
    case 'plate_dhs':
      drawDhsPlate(ctx, imp, dims, strokeMm);
      break;
    case 'tension_band':
      drawTensionBand(ctx, imp, dims, strokeMm);
      break;
    default:
      break;
  }
}
