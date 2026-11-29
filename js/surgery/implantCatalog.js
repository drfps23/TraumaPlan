/**
 * TraumaPlan — Catálogo Paramétrico de Osteosíntesis (Frente y Perfil)
 * Incluye placas (LCP, T, L, DVR Radio Distal, PHILOS, Condilar/LISS), tornillos
 * (cortical y esponjoso rosca parcial/completa), clavos (tibia, fémur estándar
 * tipo Expert LFN, cefalomedular 1 o 2 tornillos) y fijador externo monolateral.
 */

import {
  PLATE_SYSTEM_SPECS,
  getPlateSystemSpec,
  getScrewEndpointsLocal,
  isScrewVisibleInView
} from './screwConfig.js';

export const PLATE_SYSTEMS = PLATE_SYSTEM_SPECS;
export const SCREW_DIAMETERS = [2.4, 2.7, 3.5, 4.5, 6.5, 7.3];
export const NAIL_DIAMETERS = [8, 9, 10, 11, 12, 13, 14];
export const FIXATOR_PIN_DIAMETERS = [4.0, 5.0, 6.0];

export function getPlateSpec(system) {
  return getPlateSystemSpec(system);
}

function drawRoundedRectPath(ctx, x, y, w, h, r) {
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

/* ============================================================
   CREACIÓN DE CONFIGURACIÓN INICIAL POR TIPO DE IMPLANTE
   ============================================================ */
export function createImplantDefaults(type) {
  const base = {
    type,
    viewMode: 'front', // 'front' (AP / de frente) | 'profile' (Perfil / de canto)
    rotation: 0,
    flipped: 1,
    opacity: 0.78
  };

  switch (type) {
    case 'lcp_straight':
      return { ...base, system: 3.5, holes: 8, color: '#38bdf8' };
    case 'lcp_t':
      return { ...base, system: 3.5, holes: 5, color: '#22d3ee' };
    case 'lcp_l':
      return { ...base, system: 3.5, holes: 6, color: '#06b6d4' };
    case 'plate_dvr':
      return { ...base, system: 2.4, holes: 4, color: '#38bdf8' };
    case 'plate_philos':
      return { ...base, system: 3.5, holes: 5, color: '#60a5fa' };
    case 'plate_liss':
      return { ...base, system: 4.5, holes: 7, color: '#818cf8' };
    case 'screw_cortical':
      return { ...base, diameterMm: 3.5, lengthMm: 36, rotation: Math.PI / 2, color: '#fbbf24' };
    case 'screw_cancellous_partial':
      return { ...base, diameterMm: 6.5, lengthMm: 65, rotation: Math.PI / 2, color: '#f59e0b' };
    case 'screw_cancellous_full':
      return { ...base, diameterMm: 4.5, lengthMm: 50, rotation: Math.PI / 2, color: '#fde047' };
    case 'nail_tibia':
      return { ...base, diameterMm: 10, lengthMm: 320, color: '#a855f7' };
    case 'nail_femur_std':
      return { ...base, diameterMm: 11, lengthMm: 380, color: '#c084fc' };
    case 'nail_cephalomedullary':
      return { ...base, diameterMm: 11, lengthMm: 240, cephalicCount: 1, color: '#e879f9' };
    case 'ext_fixator':
      return { ...base, pinCount: 4, lengthMm: 240, pinDiameterMm: 5.0, color: '#34d399' };
    default:
      return { ...base, type: 'lcp_straight', system: 3.5, holes: 8, color: '#38bdf8' };
  }
}

/* ============================================================
   DIMENSIONES REALES EN MILÍMETROS (PARA HIT-TEST Y ESCALA)
   ============================================================ */
export function getImplantDimensionsMm(imp) {
  const isProfile = imp.viewMode === 'profile';

  if (imp.type === 'lcp_straight') {
    const spec = getPlateSpec(imp.system);
    const lengthMm = (imp.holes - 1) * spec.pitchMm + spec.marginMm * 2;
    return {
      widthMm: isProfile ? Math.max(spec.thicknessMm * 2.2, 6) : spec.widthMm,
      lengthMm,
      spec
    };
  }

  if (imp.type === 'lcp_t' || imp.type === 'lcp_l') {
    const spec = getPlateSpec(imp.system);
    const headWidthMm = spec.widthMm * (imp.type === 'lcp_t' ? 2.45 : 2.15);
    const headHeightMm = spec.widthMm * 1.15;
    const shaftLenMm = (imp.holes - 1) * spec.pitchMm + spec.marginMm * 2;
    const lengthMm = headHeightMm + shaftLenMm;
    return {
      widthMm: isProfile ? Math.max(spec.thicknessMm * 2.6, 8) : headWidthMm,
      shaftWidthMm: spec.widthMm,
      headHeightMm,
      lengthMm,
      spec
    };
  }

  if (imp.type === 'plate_dvr') {
    const spec = getPlateSpec(imp.system || 2.4);
    const headWidthMm = 23.0;
    const headHeightMm = 22.0;
    const shaftWidthMm = Math.max(8.5, spec.widthMm);
    const shaftLenMm = (imp.holes - 1) * spec.pitchMm + spec.marginMm * 2;
    const lengthMm = headHeightMm + shaftLenMm;
    return {
      widthMm: isProfile ? Math.max(spec.thicknessMm * 2.8, 8) : headWidthMm,
      shaftWidthMm,
      headHeightMm,
      lengthMm,
      spec
    };
  }

  if (imp.type === 'plate_philos') {
    const spec = getPlateSpec(imp.system);
    const headWidthMm = spec.widthMm * 2.25;
    const headHeightMm = 42;
    const shaftLenMm = (imp.holes - 1) * spec.pitchMm + spec.marginMm * 2;
    const lengthMm = headHeightMm + shaftLenMm;
    return {
      widthMm: isProfile ? Math.max(spec.thicknessMm * 2.8, 10) : headWidthMm,
      shaftWidthMm: spec.widthMm,
      headHeightMm,
      lengthMm,
      spec
    };
  }

  if (imp.type === 'plate_liss') {
    const spec = getPlateSpec(imp.system);
    const headWidthMm = spec.widthMm * 2.35;
    const headHeightMm = 48;
    const shaftLenMm = (imp.holes - 1) * spec.pitchMm + spec.marginMm * 2;
    const lengthMm = headHeightMm + shaftLenMm;
    return {
      widthMm: isProfile ? Math.max(spec.thicknessMm * 3.0, 12) : headWidthMm,
      shaftWidthMm: spec.widthMm,
      headHeightMm,
      lengthMm,
      spec
    };
  }

  if (imp.type.startsWith('screw_')) {
    return {
      widthMm: imp.diameterMm * 2.0,
      lengthMm: imp.lengthMm
    };
  }

  if (imp.type === 'nail_cephalomedullary') {
    return {
      widthMm: isProfile ? imp.diameterMm * 2.0 : Math.max(imp.diameterMm * 2.5, 44),
      lengthMm: imp.lengthMm
    };
  }

  if (imp.type === 'nail_tibia' || imp.type === 'nail_femur_std') {
    return {
      widthMm: imp.diameterMm * 1.8,
      lengthMm: imp.lengthMm
    };
  }

  if (imp.type === 'ext_fixator') {
    return {
      widthMm: isProfile ? 24 : 78,
      lengthMm: imp.lengthMm
    };
  }

  return { widthMm: 12, lengthMm: 100 };
}

/* ============================================================
   RENDERIZADORES DE PLACAS (FRENTE Y PERFIL / CANTO)
   ============================================================ */

function drawPlateProfile(ctx, imp, dims, strokeMm) {
  const { lengthMm: L, spec } = dims;
  const halfL = L / 2;
  const thick = spec.thicknessMm;
  const halfT = thick / 2;
  const hasFlare = imp.type !== 'lcp_straight';
  const headZone = hasFlare ? (dims.headHeightMm || 26) : 0;

  // Perfil lateral / de canto de la placa (con curva anatómica volar en DVR o metafisaria en PHILOS/LISS)
  ctx.beginPath();
  if (hasFlare) {
    const flareX = imp.type === 'plate_dvr' ? thick * 1.65 : thick * 0.78;
    ctx.moveTo(flareX - halfT, -halfL);
    ctx.lineTo(flareX + halfT, -halfL);
    ctx.quadraticCurveTo(flareX + halfT, -halfL + headZone * 0.62, halfT, -halfL + headZone);
    ctx.lineTo(halfT, halfL - halfT);
    ctx.quadraticCurveTo(halfT, halfL, 0, halfL);
    ctx.quadraticCurveTo(-halfT, halfL, -halfT, halfL - halfT);
    ctx.lineTo(-halfT, -halfL + headZone);
    ctx.quadraticCurveTo(flareX - halfT, -halfL + headZone * 0.62, flareX - halfT, -halfL);
  } else {
    drawRoundedRectPath(ctx, -halfT, -halfL, thick, L, halfT * 0.8);
  }
  ctx.closePath();

  ctx.fillStyle = 'rgba(56, 189, 248, 0.34)';
  ctx.fill();
  ctx.strokeStyle = imp.color;
  ctx.lineWidth = strokeMm * 1.5;
  ctx.stroke();

  // Marcas transversales de los orificios diafisarios vistos de perfil
  const startY = -halfL + (hasFlare ? headZone + spec.marginMm : spec.marginMm);
  ctx.strokeStyle = '#e0f2fe';
  ctx.lineWidth = strokeMm * 1.05;
  for (let i = 0; i < imp.holes; i++) {
    const y = startY + i * spec.pitchMm;
    if (y > halfL - 2) break;
    ctx.beginPath();
    ctx.moveTo(-halfT, y);
    ctx.lineTo(halfT, y);
    ctx.stroke();
  }
}

function drawStraightLcpFront(ctx, imp, dims, strokeMm) {
  const { widthMm: w, lengthMm: L, spec } = dims;
  const halfW = w / 2;
  const halfL = L / 2;

  drawRoundedRectPath(ctx, -halfW, -halfL, w, L, halfW * 0.85);
  ctx.fillStyle = 'rgba(56, 189, 248, 0.24)';
  ctx.fill();
  ctx.strokeStyle = imp.color;
  ctx.lineWidth = strokeMm * 1.5;
  ctx.stroke();

  const startY = -halfL + spec.marginMm;
  for (let i = 0; i < imp.holes; i++) {
    const y = startY + i * spec.pitchMm;
    ctx.beginPath();
    ctx.ellipse(0, y, spec.holeR, spec.holeR * 1.38, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(3, 10, 20, 0.72)';
    ctx.fill();
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = strokeMm;
    ctx.stroke();
  }
}

function drawDvrFront(ctx, imp, dims, strokeMm) {
  const { widthMm: headW, shaftWidthMm: shaftW, headHeightMm: headH, lengthMm: L, spec } = dims;
  const halfL = L / 2;
  const halfHeadW = headW / 2;
  const halfShaftW = shaftW / 2;
  const neckY = -halfL + headH;

  // Silueta anatómica de placa volar DVR (borde distal oblicuo siguiendo inclinación radial / línea watershed)
  ctx.beginPath();
  ctx.moveTo(-halfHeadW + 2.5, -halfL);
  ctx.quadraticCurveTo(0, -halfL + 1.8, halfHeadW - 2.0, -halfL + 4.8);
  ctx.quadraticCurveTo(halfHeadW, -halfL + 6.5, halfHeadW * 0.96, neckY - 3.0);
  ctx.quadraticCurveTo(halfHeadW * 0.9, neckY + 1.5, halfShaftW + 1.2, neckY + 3.0);
  ctx.lineTo(halfShaftW, halfL - halfShaftW * 0.7);
  ctx.quadraticCurveTo(halfShaftW, halfL, 0, halfL);
  ctx.quadraticCurveTo(-halfShaftW, halfL, -halfShaftW, halfL - halfShaftW * 0.7);
  ctx.lineTo(-halfShaftW, neckY + 3.0);
  ctx.quadraticCurveTo(-halfHeadW * 0.9, neckY + 1.0, -halfHeadW, neckY - 4.0);
  ctx.lineTo(-halfHeadW, -halfL + 2.5);
  ctx.quadraticCurveTo(-halfHeadW, -halfL, -halfHeadW + 2.5, -halfL);
  ctx.closePath();

  ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
  ctx.fill();
  ctx.strokeStyle = imp.color;
  ctx.lineWidth = strokeMm * 1.5;
  ctx.stroke();

  // Doble fila distal de orificios de ángulo variable (4 fila distal + 3 fila proximal)
  const rHole = Math.max(1.3, spec.holeR * 0.85);
  const distalRow = [
    [-7.8, -halfL + 4.2],
    [-2.6, -halfL + 5.2],
    [2.6, -halfL + 6.4],
    [7.8, -halfL + 7.8]
  ];
  const proxRow = [
    [-5.6, -halfL + 11.4],
    [0.0, -halfL + 12.6],
    [5.6, -halfL + 13.8]
  ];

  distalRow.forEach(([hx, hy]) => {
    ctx.beginPath();
    ctx.arc(hx, hy, rHole, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(3, 10, 20, 0.78)';
    ctx.fill();
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = strokeMm * 0.95;
    ctx.stroke();
  });

  proxRow.forEach(([hx, hy]) => {
    ctx.beginPath();
    ctx.arc(hx, hy, rHole, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(3, 10, 20, 0.78)';
    ctx.fill();
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = strokeMm * 0.95;
    ctx.stroke();
  });

  // Orificios del vástago radial (el primero oblongo para deslizamiento/altura)
  const startY = neckY + spec.marginMm;
  for (let i = 0; i < imp.holes; i++) {
    const y = startY + i * spec.pitchMm;
    ctx.beginPath();
    ctx.ellipse(0, y, spec.holeR * 0.95, spec.holeR * (i === 0 ? 1.85 : 1.25), 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(3, 10, 20, 0.74)';
    ctx.fill();
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = strokeMm;
    ctx.stroke();
  }
}

function drawTPlateFront(ctx, imp, dims, strokeMm) {
  const { widthMm: headW, shaftWidthMm: shaftW, headHeightMm: headH, lengthMm: L, spec } = dims;
  const halfL = L / 2;
  const halfHeadW = headW / 2;
  const halfShaftW = shaftW / 2;
  const neckY = -halfL + headH;

  ctx.beginPath();
  ctx.moveTo(-halfHeadW + 2, -halfL);
  ctx.lineTo(halfHeadW - 2, -halfL + headH * 0.14);
  ctx.quadraticCurveTo(halfHeadW, -halfL + headH * 0.25, halfHeadW, neckY - 1.5);
  ctx.quadraticCurveTo(halfHeadW, neckY + 1.5, halfShaftW + 1.5, neckY + 2);
  ctx.lineTo(halfShaftW, halfL - halfShaftW * 0.8);
  ctx.quadraticCurveTo(halfShaftW, halfL, 0, halfL);
  ctx.quadraticCurveTo(-halfShaftW, halfL, -halfShaftW, halfL - halfShaftW * 0.8);
  ctx.lineTo(-halfShaftW, neckY + 2);
  ctx.quadraticCurveTo(-halfHeadW, neckY + 1.5, -halfHeadW, neckY - 1.5);
  ctx.lineTo(-halfHeadW, -halfL + 2);
  ctx.closePath();

  ctx.fillStyle = 'rgba(34, 211, 238, 0.24)';
  ctx.fill();
  ctx.strokeStyle = imp.color;
  ctx.lineWidth = strokeMm * 1.5;
  ctx.stroke();

  const usableW = headW - spec.holeR * 3.2;
  for (let i = 0; i < 4; i++) {
    const frac = i / 3;
    const hx = -usableW / 2 + frac * usableW;
    const hy = -halfL + headH * (0.48 + frac * 0.1);
    ctx.beginPath();
    ctx.arc(hx, hy, spec.holeR * 0.9, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(3, 10, 20, 0.76)';
    ctx.fill();
    ctx.strokeStyle = '#cffafe';
    ctx.lineWidth = strokeMm;
    ctx.stroke();
  }

  const startY = neckY + spec.marginMm;
  for (let i = 0; i < imp.holes; i++) {
    const y = startY + i * spec.pitchMm;
    ctx.beginPath();
    ctx.ellipse(0, y, spec.holeR, spec.holeR * 1.32, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(3, 10, 20, 0.72)';
    ctx.fill();
    ctx.strokeStyle = '#cffafe';
    ctx.lineWidth = strokeMm;
    ctx.stroke();
  }
}

function drawLPlateFront(ctx, imp, dims, strokeMm) {
  const { widthMm: headW, shaftWidthMm: shaftW, headHeightMm: headH, lengthMm: L, spec } = dims;
  const halfL = L / 2;
  const halfShaftW = shaftW / 2;
  const neckY = -halfL + headH;
  const armRight = -halfShaftW + headW;

  ctx.beginPath();
  ctx.moveTo(-halfShaftW, -halfL + 2);
  ctx.quadraticCurveTo(-halfShaftW, -halfL, -halfShaftW + 2, -halfL);
  ctx.lineTo(armRight - 2, -halfL);
  ctx.quadraticCurveTo(armRight, -halfL, armRight, -halfL + 2);
  ctx.lineTo(armRight, neckY - 2);
  ctx.quadraticCurveTo(armRight, neckY, armRight - 2, neckY);
  ctx.lineTo(halfShaftW + 2, neckY + 1);
  ctx.quadraticCurveTo(halfShaftW, neckY + 2, halfShaftW, neckY + 4);
  ctx.lineTo(halfShaftW, halfL - halfShaftW * 0.8);
  ctx.quadraticCurveTo(halfShaftW, halfL, 0, halfL);
  ctx.quadraticCurveTo(-halfShaftW, halfL, -halfShaftW, halfL - halfShaftW * 0.8);
  ctx.closePath();

  ctx.fillStyle = 'rgba(6, 182, 212, 0.24)';
  ctx.fill();
  ctx.strokeStyle = imp.color;
  ctx.lineWidth = strokeMm * 1.5;
  ctx.stroke();

  for (let i = 0; i < 3; i++) {
    const hx = -halfShaftW + spec.holeR * 2 + i * ((headW - spec.holeR * 4) / 2);
    const hy = -halfL + headH * 0.5;
    ctx.beginPath();
    ctx.arc(hx, hy, spec.holeR * 0.9, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(3, 10, 20, 0.76)';
    ctx.fill();
    ctx.strokeStyle = '#cffafe';
    ctx.lineWidth = strokeMm;
    ctx.stroke();
  }

  const startY = neckY + spec.marginMm;
  for (let i = 0; i < imp.holes; i++) {
    const y = startY + i * spec.pitchMm;
    ctx.beginPath();
    ctx.ellipse(0, y, spec.holeR, spec.holeR * 1.32, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(3, 10, 20, 0.72)';
    ctx.fill();
    ctx.strokeStyle = '#cffafe';
    ctx.lineWidth = strokeMm;
    ctx.stroke();
  }
}

function drawPhilosFront(ctx, imp, dims, strokeMm) {
  const { widthMm: headW, shaftWidthMm: shaftW, headHeightMm: headH, lengthMm: L, spec } = dims;
  const halfL = L / 2;
  const halfHeadW = headW / 2;
  const halfShaftW = shaftW / 2;
  const neckY = -halfL + headH;

  ctx.beginPath();
  ctx.moveTo(0, -halfL);
  ctx.bezierCurveTo(halfHeadW, -halfL, halfHeadW * 1.05, -halfL + headH * 0.55, halfShaftW, neckY);
  ctx.lineTo(halfShaftW, halfL - halfShaftW * 0.8);
  ctx.quadraticCurveTo(halfShaftW, halfL, 0, halfL);
  ctx.quadraticCurveTo(-halfShaftW, halfL, -halfShaftW, halfL - halfShaftW * 0.8);
  ctx.lineTo(-halfShaftW, neckY);
  ctx.bezierCurveTo(-halfHeadW * 1.05, -halfL + headH * 0.55, -halfHeadW, -halfL, 0, -halfL);
  ctx.closePath();

  ctx.fillStyle = 'rgba(96, 165, 250, 0.25)';
  ctx.fill();
  ctx.strokeStyle = imp.color;
  ctx.lineWidth = strokeMm * 1.5;
  ctx.stroke();

  // Filas A–E (9 orificios bloqueados cefálicos y de soporte del calcar)
  const headHoles = [
    [-4.5, -halfL + 8], [4.5, -halfL + 8],
    [-7.5, -halfL + 16], [0, -halfL + 16], [7.5, -halfL + 16],
    [-6.0, -halfL + 25], [6.0, -halfL + 25],
    [-4.0, -halfL + 33], [4.0, -halfL + 33]
  ];
  headHoles.forEach(([hx, hy]) => {
    ctx.beginPath();
    ctx.arc(hx, hy, spec.holeR * 0.78, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(3, 10, 20, 0.76)';
    ctx.fill();
    ctx.strokeStyle = '#dbeafe';
    ctx.lineWidth = strokeMm * 0.9;
    ctx.stroke();
  });

  const startY = neckY + spec.marginMm;
  for (let i = 0; i < imp.holes; i++) {
    const y = startY + i * spec.pitchMm;
    ctx.beginPath();
    ctx.ellipse(0, y, spec.holeR, spec.holeR * 1.32, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(3, 10, 20, 0.72)';
    ctx.fill();
    ctx.strokeStyle = '#dbeafe';
    ctx.lineWidth = strokeMm;
    ctx.stroke();
  }
}

function drawLissCondylarFront(ctx, imp, dims, strokeMm) {
  const { widthMm: headW, shaftWidthMm: shaftW, headHeightMm: headH, lengthMm: L, spec } = dims;
  const halfL = L / 2;
  const halfShaftW = shaftW / 2;
  const neckY = -halfL + headH;

  ctx.beginPath();
  ctx.moveTo(-halfShaftW, -halfL + 8);
  ctx.bezierCurveTo(-halfShaftW * 1.1, -halfL - 1, headW * 0.65, -halfL - 1, headW * 0.68, -halfL + headH * 0.42);
  ctx.bezierCurveTo(headW * 0.68, -halfL + headH * 0.82, halfShaftW * 1.15, neckY, halfShaftW, neckY + 4);
  ctx.lineTo(halfShaftW, halfL - halfShaftW * 0.8);
  ctx.quadraticCurveTo(halfShaftW, halfL, 0, halfL);
  ctx.quadraticCurveTo(-halfShaftW, halfL, -halfShaftW, halfL - halfShaftW * 0.8);
  ctx.closePath();

  ctx.fillStyle = 'rgba(129, 140, 248, 0.25)';
  ctx.fill();
  ctx.strokeStyle = imp.color;
  ctx.lineWidth = strokeMm * 1.5;
  ctx.stroke();

  const condylarHoles = [
    [-2, -halfL + 10], [8, -halfL + 9], [16, -halfL + 14],
    [-2, -halfL + 22], [8, -halfL + 22], [15, -halfL + 28],
    [3, -halfL + 35]
  ];
  condylarHoles.forEach(([hx, hy]) => {
    ctx.beginPath();
    ctx.arc(hx, hy, spec.holeR * 0.82, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(3, 10, 20, 0.78)';
    ctx.fill();
    ctx.strokeStyle = '#e0e7ff';
    ctx.lineWidth = strokeMm * 0.95;
    ctx.stroke();
  });

  const startY = neckY + spec.marginMm;
  for (let i = 0; i < imp.holes; i++) {
    const y = startY + i * spec.pitchMm;
    ctx.beginPath();
    ctx.ellipse(0, y, spec.holeR, spec.holeR * 1.35, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(3, 10, 20, 0.72)';
    ctx.fill();
    ctx.strokeStyle = '#e0e7ff';
    ctx.lineWidth = strokeMm;
    ctx.stroke();
  }
}

/* ============================================================
   RENDERIZADOR DE TORNILLOS INDEPENDIENTES
   ============================================================ */
function drawScrew(ctx, imp, dims, strokeMm) {
  const d = imp.diameterMm;
  const L = dims.lengthMm;
  const halfL = L / 2;
  const isCancellous = imp.type !== 'screw_cortical';
  const isPartial = imp.type === 'screw_cancellous_partial';

  if (imp.viewMode === 'profile') {
    const headR = d * 0.95;
    ctx.beginPath();
    ctx.arc(0, 0, headR, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(251, 191, 36, 0.35)';
    ctx.fill();
    ctx.strokeStyle = imp.color;
    ctx.lineWidth = strokeMm * 1.5;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, headR * 0.45, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(3, 10, 20, 0.78)';
    ctx.fill();
    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = strokeMm;
    ctx.stroke();
    return;
  }

  const headR = d * 0.92;
  const headH = Math.min(d * 0.95, L * 0.18);
  const coreR = d * (isCancellous ? 0.31 : 0.37);
  const outerR = d * (isCancellous ? 0.56 : 0.5);
  const tipH = Math.min(d * 0.9, L * 0.16);

  drawRoundedRectPath(ctx, -headR, -halfL, headR * 2, headH, headH * 0.45);
  ctx.fillStyle = 'rgba(251, 191, 36, 0.36)';
  ctx.fill();
  ctx.strokeStyle = imp.color;
  ctx.lineWidth = strokeMm * 1.4;
  ctx.stroke();

  const shaftTop = -halfL + headH;
  const tipStart = halfL - tipH;
  ctx.beginPath();
  ctx.moveTo(-coreR, shaftTop);
  ctx.lineTo(coreR, shaftTop);
  ctx.lineTo(coreR, tipStart);
  ctx.lineTo(0, halfL);
  ctx.lineTo(-coreR, tipStart);
  ctx.closePath();
  ctx.fillStyle = 'rgba(251, 191, 36, 0.24)';
  ctx.fill();
  ctx.strokeStyle = imp.color;
  ctx.lineWidth = strokeMm * 1.3;
  ctx.stroke();

  const threadPitch = isCancellous ? Math.max(2.0, d * 0.52) : Math.max(1.2, d * 0.36);
  const threadLen = isPartial ? Math.min(32, L * 0.42) : L;
  const threadStartY = isPartial ? Math.max(shaftTop + 3, halfL - threadLen) : shaftTop + threadPitch * 0.7;

  ctx.strokeStyle = '#fef3c7';
  ctx.lineWidth = strokeMm * (isCancellous ? 1.15 : 0.9);
  for (let y = threadStartY; y < tipStart; y += threadPitch) {
    ctx.beginPath();
    ctx.moveTo(-outerR, y - threadPitch * 0.18);
    ctx.lineTo(outerR, y + threadPitch * 0.18);
    ctx.stroke();
  }
}

/* ============================================================
   RENDERIZADORES DE CLAVOS ENDOMEDULARES (AP Y PERFIL)
   ============================================================ */
function drawTibiaOrFemurNail(ctx, imp, dims, strokeMm) {
  const d = imp.diameterMm;
  const L = dims.lengthMm;
  const halfL = L / 2;
  const halfD = d / 2;
  const isProfile = imp.viewMode === 'profile';
  const isTibia = imp.type === 'nail_tibia';

  const bendY = -halfL + L * (isTibia ? 0.22 : 0.16);
  // En AP: tibia es recta; fémur tiene leve ángulo lateral de entrada trocantérica (5°)
  // En Perfil: tibia tiene curva de Herzog proximal; fémur tiene arco anterior fisiológico
  const proxOffsetX = isTibia
    ? (isProfile ? d * 0.75 : 0)
    : (isProfile ? 0 : -d * 0.32);

  ctx.beginPath();
  if (isProfile && !isTibia) {
    const bowX = d * 0.65;
    ctx.moveTo(-halfD, -halfL);
    ctx.lineTo(halfD, -halfL);
    ctx.quadraticCurveTo(halfD + bowX, 0, halfD * 0.92, halfL - d * 0.8);
    ctx.quadraticCurveTo(0, halfL + 2, -halfD * 0.92, halfL - d * 0.8);
    ctx.quadraticCurveTo(-halfD + bowX, 0, -halfD, -halfL);
  } else {
    ctx.moveTo(proxOffsetX - halfD * 1.1, -halfL);
    ctx.lineTo(proxOffsetX + halfD * 1.1, -halfL);
    ctx.lineTo(halfD, bendY);
    ctx.lineTo(halfD * 0.92, halfL - d * 0.9);
    ctx.quadraticCurveTo(0, halfL + 1.5, -halfD * 0.92, halfL - d * 0.9);
    ctx.lineTo(-halfD, bendY);
  }
  ctx.closePath();

  ctx.fillStyle = 'rgba(168, 85, 247, 0.24)';
  ctx.fill();
  ctx.strokeStyle = imp.color;
  ctx.lineWidth = strokeMm * 1.5;
  ctx.stroke();

  // Orificios estructurales del clavo
  const lockR = Math.max(1.8, d * 0.24);
  const drawHole = (x, y, oval = false, angleRad = 0) => {
    ctx.save();
    ctx.translate(x, y);
    if (angleRad) ctx.rotate(angleRad);
    ctx.beginPath();
    if (oval) {
      ctx.ellipse(0, 0, lockR, lockR * 1.55, 0, 0, Math.PI * 2);
    } else {
      ctx.arc(0, 0, lockR, 0, Math.PI * 2);
    }
    ctx.fillStyle = 'rgba(3, 10, 20, 0.82)';
    ctx.fill();
    ctx.strokeStyle = '#f3e8ff';
    ctx.lineWidth = strokeMm;
    ctx.stroke();
    ctx.restore();
  };

  if (isTibia) {
    const p1Y = -halfL + Math.min(30, L * 0.1);
    const p2Y = -halfL + Math.min(54, L * 0.17);
    const t1 = isProfile ? Math.min(1, (p1Y - -halfL) / (bendY - -halfL + 1e-4)) : 1;
    const t2 = isProfile ? Math.min(1, (p2Y - -halfL) / (bendY - -halfL + 1e-4)) : 1;
    drawHole(isProfile ? proxOffsetX * (1 - t1) : 0, p1Y, false);
    drawHole(isProfile ? proxOffsetX * (1 - t2) : 0, p2Y, true);
    drawHole(0, halfL - Math.min(44, L * 0.14), false);
    drawHole(0, halfL - Math.min(33, L * 0.11), false);
    drawHole(0, halfL - Math.min(22, L * 0.075), false);
  } else {
    // Clavo Femoral Estándar (Expert LFN): oblicuo 120° proximal + transverso proximal + 2 ML y 1 AP distales
    drawHole(isProfile ? 0 : proxOffsetX * 0.45, -halfL + Math.min(36, L * 0.11), true, isProfile ? 0 : 0.52);
    drawHole(isProfile ? 0 : proxOffsetX * 0.15, -halfL + Math.min(54, L * 0.16), true);
    drawHole(0, halfL - Math.min(48, L * 0.14), false);
    drawHole(0, halfL - Math.min(36, L * 0.11), false);
    drawHole(0, halfL - Math.min(24, L * 0.075), false);
  }
}

function drawCephalomedullaryNail(ctx, imp, dims, strokeMm) {
  const d = imp.diameterMm;
  const L = dims.lengthMm;
  const halfL = L / 2;
  const halfD = d / 2;
  const proxHalfD = Math.max(halfD * 1.35, 7.8);
  const neckY = -halfL + 46;

  ctx.beginPath();
  ctx.moveTo(-proxHalfD, -halfL);
  ctx.lineTo(proxHalfD, -halfL);
  ctx.lineTo(proxHalfD, neckY);
  ctx.lineTo(halfD, neckY + 26);
  ctx.lineTo(halfD * 0.9, halfL - d * 0.8);
  ctx.quadraticCurveTo(0, halfL + 1.5, -halfD * 0.9, halfL - d * 0.8);
  ctx.lineTo(-halfD, neckY + 26);
  ctx.lineTo(-proxHalfD, neckY);
  ctx.closePath();

  ctx.fillStyle = 'rgba(232, 121, 249, 0.24)';
  ctx.fill();
  ctx.strokeStyle = imp.color;
  ctx.lineWidth = strokeMm * 1.5;
  ctx.stroke();

  // Orificio de bloqueo distal estructural
  const lockR = Math.max(1.8, d * 0.24);
  ctx.beginPath();
  ctx.ellipse(0, halfL - Math.min(34, L * 0.14), lockR, lockR * 1.4, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(3, 10, 20, 0.82)';
  ctx.fill();
  ctx.strokeStyle = '#fae8ff';
  ctx.lineWidth = strokeMm;
  ctx.stroke();
}

/* ============================================================
   RENDERIZADOR DE FIJADOR EXTERNO MONOLATERAL (BARRA + CLAMPS)
   ============================================================ */
function drawExternalFixator(ctx, imp, dims, strokeMm) {
  const L = dims.lengthMm;
  const halfL = L / 2;
  const barW = 11;
  const pinCount = imp.pinCount || 4;
  const isProfile = imp.viewMode === 'profile';
  const barX = isProfile ? 0 : -28;

  // Barra longitudinal de carbono/aluminio
  drawRoundedRectPath(ctx, barX - barW / 2, -halfL, barW, L, barW * 0.45);
  ctx.fillStyle = 'rgba(52, 211, 153, 0.26)';
  ctx.fill();
  ctx.strokeStyle = imp.color;
  ctx.lineWidth = strokeMm * 1.5;
  ctx.stroke();

  // Clamps sobre la barra en la posición de cada pin
  const ys = (imp.screws && imp.screws.length > 0)
    ? imp.screws.map((s) => s.originY)
    : (() => {
        const list = [];
        const halfPins = Math.floor(pinCount / 2);
        const gap = Math.min(24, (L * 0.32) / Math.max(1, halfPins));
        for (let i = 0; i < halfPins; i++) list.push(-halfL + 22 + i * gap);
        const rem = pinCount - halfPins;
        for (let i = 0; i < rem; i++) list.push(halfL - 22 - (rem - 1 - i) * gap);
        return list;
      })();

  ys.forEach((py) => {
    drawRoundedRectPath(ctx, barX - barW * 0.85, py - 6, barW * 1.7, 12, 3);
    ctx.fillStyle = 'rgba(15, 23, 36, 0.9)';
    ctx.fill();
    ctx.strokeStyle = '#a7f3d0';
    ctx.lineWidth = strokeMm * 1.2;
    ctx.stroke();
  });
}

/* ============================================================
   RENDERIZADOR DE TORNILLOS / BLOQUEOS CALIBRABLES INDIVIDUALES
   ============================================================ */
export function shouldRenderScrew(imp, screw) {
  if (!screw) return false;
  // Pines de fijador y tornillos cefálicos siempre pertenecen al montaje (se encienden/apagan individualmente)
  if (screw.role === 'schanz_pin' || screw.role === 'cephalic') {
    return true;
  }
  return Boolean(imp.showScrews);
}

export function drawImplantScrews(ctx, imp, strokeMm, opts = {}) {
  const screws = imp.screws;
  if (!screws || screws.length === 0) return;

  const { selectedScrewId = null, hoveredScrewId = null, isImplantSelected = false } = opts;
  const isNail = imp.type.startsWith('nail_');

  screws.forEach((screw) => {
    if (!shouldRenderScrew(imp, screw)) return;

    const visibleLongitudinal = isScrewVisibleInView(screw, imp.viewMode);
    const isSel = screw.id === selectedScrewId;
    const isHov = screw.id === hoveredScrewId;

    // 1. Orificio apagado por el cirujano -> mostrar marcador discreto si el implante está seleccionado
    if (!screw.active) {
      if (isImplantSelected && visibleLongitudinal) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(screw.originX, screw.originY, Math.max(2.2, strokeMm * 3.4), 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(15, 23, 36, 0.78)';
        ctx.fill();
        ctx.strokeStyle = isHov ? '#38bdf8' : 'rgba(148, 163, 184, 0.75)';
        ctx.lineWidth = strokeMm * 1.2;
        ctx.setLineDash([strokeMm * 2, strokeMm * 1.6]);
        ctx.stroke();
        ctx.restore();
      }
      return;
    }

    // 2. Vista ortogonal (tornillo visto de punta / axial en la otra proyección)
    if (!visibleLongitudinal) {
      // En placas vistas de frente los orificios ya están en el cuerpo; solo dibujamos sección axial en clavos y fijador
      if (isNail || imp.type === 'ext_fixator') {
        const axialX = 0;
        const axialY = screw.originY;
        const r = Math.max(screw.diameterMm * 0.45, strokeMm * 2.5);
        ctx.save();
        ctx.beginPath();
        ctx.arc(axialX, axialY, r, 0, Math.PI * 2);
        ctx.fillStyle = screw.role === 'cephalic' ? 'rgba(251, 191, 36, 0.55)' : 'rgba(251, 191, 36, 0.42)';
        ctx.fill();
        ctx.strokeStyle = screw.color || '#fbbf24';
        ctx.lineWidth = strokeMm * 1.25;
        ctx.stroke();
        ctx.restore();
      }
      return;
    }

    // 3. Vista longitudinal: dibujar tornillo con cabeza, cuerpo, rosca y punta editable
    const { start, tip, angleRad } = getScrewEndpointsLocal(screw);
    const d = screw.diameterMm || 3.5;
    const bodyW = Math.max(d * 0.68, strokeMm * 2.1);
    const col = screw.color || '#fbbf24';

    ctx.save();
    ctx.translate(start.x, start.y);
    ctx.rotate(angleRad);

    // Cabeza del tornillo (no en pines de Schanz porque nacen del clamp)
    if (screw.role !== 'schanz_pin') {
      const headW = Math.min(d * 0.75, 4.5);
      const headH = Math.max(d * 1.35, bodyW * 1.45);
      drawRoundedRectPath(ctx, -headW * 0.5, -headH / 2, headW, headH, headW * 0.4);
      ctx.fillStyle = isSel ? '#ffffff' : col;
      ctx.fill();
      ctx.strokeStyle = '#090d14';
      ctx.lineWidth = strokeMm * 0.8;
      ctx.stroke();
    }

    // Cuerpo del tornillo + punta cónica
    const tipH = Math.min(d * 0.9, screw.lengthMm * 0.22);
    const shaftEnd = Math.max(2, screw.lengthMm - tipH);
    const halfBody = bodyW / 2;

    ctx.beginPath();
    ctx.moveTo(0, -halfBody);
    ctx.lineTo(shaftEnd, -halfBody);
    ctx.lineTo(screw.lengthMm, 0);
    ctx.lineTo(shaftEnd, halfBody);
    ctx.lineTo(0, halfBody);
    ctx.closePath();

    ctx.fillStyle = isSel ? 'rgba(255, 255, 255, 0.42)' : 'rgba(251, 191, 36, 0.34)';
    ctx.fill();
    ctx.strokeStyle = isSel ? '#ffffff' : col;
    ctx.lineWidth = strokeMm * (isSel || isHov ? 1.55 : 1.15);
    ctx.stroke();

    // Rosca esquemática (parcial distal en cefálico y Schanz; completa en tornillos de placa/bloqueo)
    const partialThread = screw.role === 'cephalic' || screw.role === 'schanz_pin';
    const threadStart = partialThread ? Math.max(4, shaftEnd - Math.min(28, screw.lengthMm * 0.35)) : 3.5;
    const step = Math.max(1.8, d * 0.55);
    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = strokeMm * 0.85;
    for (let x = threadStart; x < shaftEnd; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, -halfBody * 1.18);
      ctx.lineTo(x + step * 0.25, halfBody * 1.18);
      ctx.stroke();
    }

    ctx.restore();

    // Tirador interactivo en la punta del tornillo cuando el implante está seleccionado
    if (isImplantSelected) {
      const tipR = Math.max(strokeMm * (isSel || isHov ? 4.4 : 3.2), 1.8);
      ctx.save();
      ctx.beginPath();
      ctx.arc(tip.x, tip.y, tipR, 0, Math.PI * 2);
      ctx.fillStyle = isSel ? '#ffffff' : isHov ? '#38bdf8' : col;
      ctx.fill();
      ctx.strokeStyle = '#090d14';
      ctx.lineWidth = strokeMm * 1.2;
      ctx.stroke();
      ctx.restore();
    }
  });
}

/* ============================================================
   DESPACHADOR PRINCIPAL DE DIBUJO DEL CUERPO DEL IMPLANTE
   ============================================================ */
export function drawImplantGeometry(ctx, imp, dims, strokeMm) {
  const isPlate =
    imp.type === 'lcp_straight' ||
    imp.type === 'lcp_t' ||
    imp.type === 'lcp_l' ||
    imp.type === 'plate_dvr' ||
    imp.type === 'plate_philos' ||
    imp.type === 'plate_liss';

  if (isPlate && imp.viewMode === 'profile') {
    drawPlateProfile(ctx, imp, dims, strokeMm);
    return;
  }

  switch (imp.type) {
    case 'lcp_straight':
      drawStraightLcpFront(ctx, imp, dims, strokeMm);
      break;
    case 'lcp_t':
      drawTPlateFront(ctx, imp, dims, strokeMm);
      break;
    case 'lcp_l':
      drawLPlateFront(ctx, imp, dims, strokeMm);
      break;
    case 'plate_dvr':
      drawDvrFront(ctx, imp, dims, strokeMm);
      break;
    case 'plate_philos':
      drawPhilosFront(ctx, imp, dims, strokeMm);
      break;
    case 'plate_liss':
      drawLissCondylarFront(ctx, imp, dims, strokeMm);
      break;
    case 'screw_cortical':
    case 'screw_cancellous_partial':
    case 'screw_cancellous_full':
      drawScrew(ctx, imp, dims, strokeMm);
      break;
    case 'nail_tibia':
    case 'nail_femur_std':
      drawTibiaOrFemurNail(ctx, imp, dims, strokeMm);
      break;
    case 'nail_cephalomedullary':
      drawCephalomedullaryNail(ctx, imp, dims, strokeMm);
      break;
    case 'ext_fixator':
      drawExternalFixator(ctx, imp, dims, strokeMm);
      break;
    default:
      drawStraightLcpFront(ctx, imp, dims, strokeMm);
      break;
  }
}
