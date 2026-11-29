/**
 * TraumaPlan — Implantes Especiales (specialImplants.js)
 * Módulo independiente para:
 * - Placa Anatómica de Clavícula (curva en S, Izq/Der)
 * - Placa Gancho Clavicular (subacromial)
 * - Sistema DHS (Tornillo Dinámico de Cadera 135°)
 * - Banda de Tensión / Obenque (Agujas K o Tornillos canulados + alambre en 8)
 */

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
   DIBUJO VECTORIAL (FRENTE Y PERFIL)
   ============================================================ */
function drawClaviclePlate(ctx, imp, dims, strokeMm) {
  const { lengthMm: L, spec } = dims;
  const halfL = L / 2;
  const isProfile = imp.viewMode === 'profile';

  if (isProfile) {
    const halfT = spec.thicknessMm / 2;
    drawRoundedRect(ctx, -halfT, -halfL, spec.thicknessMm, L, halfT * 0.8);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.34)';
    ctx.fill();
    ctx.strokeStyle = imp.color;
    ctx.lineWidth = strokeMm * 1.5;
    ctx.stroke();
    return;
  }

  // Vista superior en S anatómica (curva medial anterior y lateral posterior)
  const w = spec.widthMm;
  const amp = Math.min(7.5, L * 0.085);
  const steps = 28;
  const curveX = (t) => Math.sin((t - 0.5) * Math.PI * 1.6) * amp;

  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const y = -halfL + t * L;
    const x = curveX(t) - w / 2;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  for (let i = steps; i >= 0; i--) {
    const t = i / steps;
    const y = -halfL + t * L;
    const x = curveX(t) + w / 2;
    ctx.lineTo(x, y);
  }
  ctx.closePath();

  ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
  ctx.fill();
  ctx.strokeStyle = imp.color;
  ctx.lineWidth = strokeMm * 1.5;
  ctx.stroke();

  const startY = -halfL + spec.marginMm;
  for (let i = 0; i < imp.holes; i++) {
    const y = startY + i * spec.pitchMm;
    const t = (y + halfL) / L;
    ctx.beginPath();
    ctx.ellipse(curveX(t), y, spec.holeR, spec.holeR * 1.25, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(3, 10, 20, 0.74)';
    ctx.fill();
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = strokeMm;
    ctx.stroke();
  }
}

function drawHookPlate(ctx, imp, dims, strokeMm) {
  const { lengthMm: L, hookZoneMm, spec } = dims;
  const halfL = L / 2;
  const isProfile = imp.viewMode === 'profile';

  if (isProfile) {
    // Vista lateral/AP real de clavícula: cuerpo + escalón descendente del gancho subacromial
    const t = spec.thicknessMm;
    const hookDrop = 16;
    const hookReach = 15;
    ctx.beginPath();
    ctx.moveTo(0, halfL);
    ctx.lineTo(0, -halfL + hookZoneMm - 4);
    ctx.lineTo(-hookDrop, -halfL + hookZoneMm - 6);
    ctx.lineTo(-hookDrop, -halfL + 2);
    ctx.lineWidth = t;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = imp.color;
    ctx.stroke();

    ctx.lineWidth = strokeMm * 1.2;
    ctx.strokeStyle = '#cffafe';
    ctx.stroke();

    // Contorno superior del gancho
    ctx.beginPath();
    ctx.moveTo(-hookDrop, -halfL + 2);
    ctx.lineTo(-hookDrop - 1, -halfL + 2 - hookReach * 0.25);
    ctx.strokeStyle = imp.color;
    ctx.lineWidth = t * 0.9;
    ctx.stroke();
    return;
  }

  // Vista superior de la placa gancho
  const halfW = spec.widthMm / 2;
  drawRoundedRect(ctx, -halfW, -halfL + hookZoneMm * 0.45, spec.widthMm, L - hookZoneMm * 0.45, halfW * 0.8);
  ctx.fillStyle = 'rgba(34, 211, 238, 0.25)';
  ctx.fill();
  ctx.strokeStyle = imp.color;
  ctx.lineWidth = strokeMm * 1.5;
  ctx.stroke();

  // Gancho lateral estrecho desplazado posteriormente
  drawRoundedRect(ctx, -halfW * 0.95, -halfL, spec.widthMm * 0.55, hookZoneMm * 0.65, 2.5);
  ctx.fillStyle = 'rgba(34, 211, 238, 0.35)';
  ctx.fill();
  ctx.stroke();

  const startY = -halfL + hookZoneMm + spec.marginMm;
  for (let i = 0; i < imp.holes; i++) {
    const y = startY + i * spec.pitchMm;
    ctx.beginPath();
    ctx.ellipse(0, y, spec.holeR, spec.holeR * 1.3, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(3, 10, 20, 0.74)';
    ctx.fill();
    ctx.strokeStyle = '#cffafe';
    ctx.lineWidth = strokeMm;
    ctx.stroke();
  }
}

function drawDhsPlate(ctx, imp, dims, strokeMm) {
  const { lengthMm: L, barrelZoneMm, spec } = dims;
  const halfL = L / 2;
  const isProfile = imp.viewMode === 'profile';

  if (isProfile) {
    // Vista lateral de fémur: placa DHS vista de frente
    const halfW = spec.widthMm / 2;
    drawRoundedRect(ctx, -halfW, -halfL, spec.widthMm, L, halfW * 0.7);
    ctx.fillStyle = 'rgba(168, 85, 247, 0.25)';
    ctx.fill();
    ctx.strokeStyle = imp.color;
    ctx.lineWidth = strokeMm * 1.5;
    ctx.stroke();

    // Orificio del cañón proximal
    ctx.beginPath();
    ctx.arc(0, -halfL + 18, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(251, 191, 36, 0.4)';
    ctx.fill();
    ctx.strokeStyle = '#fbbf24';
    ctx.stroke();

    const startY = -halfL + barrelZoneMm + spec.marginMm;
    for (let i = 0; i < imp.holes; i++) {
      const y = startY + i * spec.pitchMm;
      ctx.beginPath();
      ctx.ellipse(0, y, spec.holeR, spec.holeR * 1.35, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(3, 10, 20, 0.78)';
      ctx.fill();
      ctx.strokeStyle = '#f3e8ff';
      ctx.lineWidth = strokeMm;
      ctx.stroke();
    }
    return;
  }

  // Vista AP de cadera: placa lateral de canto + cañón tubular a 135°
  const plateX = -10;
  const thick = 5.4;
  drawRoundedRect(ctx, plateX - thick / 2, -halfL, thick, L, thick * 0.45);
  ctx.fillStyle = 'rgba(168, 85, 247, 0.34)';
  ctx.fill();
  ctx.strokeStyle = imp.color;
  ctx.lineWidth = strokeMm * 1.5;
  ctx.stroke();

  // Cañón deslizante a 135° (38 mm estándar)
  const bLen = 36;
  const bRad = -Math.PI / 4;
  ctx.save();
  ctx.translate(plateX, -halfL + 18);
  ctx.rotate(bRad);
  drawRoundedRect(ctx, -2, -6.2, bLen, 12.4, 3);
  ctx.fillStyle = 'rgba(168, 85, 247, 0.32)';
  ctx.fill();
  ctx.strokeStyle = imp.color;
  ctx.lineWidth = strokeMm * 1.5;
  ctx.stroke();
  ctx.restore();
}

function drawTensionBand(ctx, imp, dims, strokeMm) {
  const L = dims.lengthMm;
  const halfL = L / 2;
  const isProfile = imp.viewMode === 'profile';
  const isScrew = imp.obenqueMode === 'screw';
  const pinD = isScrew ? 4.0 : 2.0;

  // Separación de las 2 agujas K o 2 tornillos canulados
  const xs = isProfile ? [-1.8, 1.8] : [-9.5, 9.5];

  xs.forEach((px, idx) => {
    ctx.save();
    ctx.strokeStyle = isScrew ? '#fbbf24' : '#e2e8f0';
    ctx.fillStyle = isScrew ? 'rgba(251, 191, 36, 0.32)' : 'rgba(226, 232, 240, 0.42)';
    ctx.lineWidth = strokeMm * 1.3;

    if (isScrew) {
      // Tornillo canulado paralelo
      drawRoundedRect(ctx, px - pinD * 0.85, -halfL, pinD * 1.7, 5, 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.rect(px - pinD * 0.42, -halfL + 5, pinD * 0.84, L - 9);
      ctx.fill();
      ctx.stroke();
      // Rosca parcial distal
      ctx.strokeStyle = '#fef3c7';
      ctx.lineWidth = strokeMm * 0.9;
      for (let y = halfL - L * 0.32; y < halfL - 4; y += 2.6) {
        ctx.beginPath();
        ctx.moveTo(px - pinD * 0.65, y);
        ctx.lineTo(px + pinD * 0.65, y + 0.8);
        ctx.stroke();
      }
    } else {
      // Aguja de Kirschner con extremo proximal doblado en gancho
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

  // Alambre de banda de tensión en forma de 8 (Obenque)
  ctx.save();
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = Math.max(1.3, strokeMm * 1.7);
  ctx.lineJoin = 'round';

  const topY = -halfL + 3;
  const botY = halfL - 10;

  if (!isProfile) {
    // Vista AP: figura en 8 simétrica cruzando el foco + bucle distal
    ctx.beginPath();
    ctx.moveTo(xs[0] - 2, topY);
    ctx.lineTo(xs[1] + 2, topY);
    ctx.lineTo(xs[0] - 3, botY);
    ctx.lineTo(xs[1] + 3, botY);
    ctx.closePath();
    ctx.stroke();

    // Nudo / torsión lateral del alambre
    ctx.beginPath();
    ctx.arc(xs[1] + 4.5, 0, 2.2, 0, Math.PI * 2);
    ctx.fillStyle = '#38bdf8';
    ctx.fill();
  } else {
    // Vista Perfil: asa posterior/anterior por detrás de las puntas y túnel óseo distal
    const surfX = -11;
    ctx.beginPath();
    ctx.moveTo(2, topY);
    ctx.quadraticCurveTo(surfX - 2, topY - 2, surfX, topY + 10);
    ctx.lineTo(surfX, botY - 8);
    ctx.quadraticCurveTo(surfX, botY + 3, 2, botY);
    ctx.stroke();

    // Túnel óseo transversal distal
    ctx.beginPath();
    ctx.arc(2, botY, 2.6, 0, Math.PI * 2);
    ctx.fillStyle = '#090d14';
    ctx.fill();
    ctx.strokeStyle = '#7dd3fc';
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
