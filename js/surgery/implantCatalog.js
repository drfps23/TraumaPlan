/**
 * TraumaPlan — Catálogo Paramétrico de Osteosíntesis (Frente y Perfil)
 * Incluye placas (LCP, T, L, PHILOS, Condilar/LISS), tornillos (cortical y esponjoso
 * rosca parcial/completa), clavos (tibia, fémur estándar, cefalomedular 1 o 2 tornillos)
 * y fijador externo monolateral con pines de Schanz.
 */

export const PLATE_SYSTEMS = [
  { system: 2.4, widthMm: 7.5, pitchMm: 8.5, holeR: 1.5, marginMm: 5.5, thicknessMm: 2.4 },
  { system: 2.7, widthMm: 8.5, pitchMm: 9.5, holeR: 1.7, marginMm: 6.0, thicknessMm: 2.8 },
  { system: 3.5, widthMm: 11.0, pitchMm: 13.0, holeR: 2.2, marginMm: 8.0, thicknessMm: 3.6 },
  { system: 4.5, widthMm: 14.5, pitchMm: 17.0, holeR: 2.8, marginMm: 10.0, thicknessMm: 4.6 }
];

export const SCREW_DIAMETERS = [2.4, 2.7, 3.5, 4.5, 6.5, 7.3];
export const NAIL_DIAMETERS = [8, 9, 10, 11, 12, 13, 14];
export const FIXATOR_PIN_DIAMETERS = [4.0, 5.0, 6.0];

export function getPlateSpec(system) {
  return PLATE_SYSTEMS.find((s) => s.system === system) || PLATE_SYSTEMS[2];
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
    viewMode: 'front', // 'front' (de frente / en face) | 'profile' (de perfil / canto)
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
      widthMm: isProfile ? imp.diameterMm * 2.0 : Math.max(imp.diameterMm * 2.5, 52),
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
  const headZone = hasFlare ? (dims.headHeightMm || 28) : 0;

  // Perfil lateral / de canto de la placa (con leve contorno anatómico si es periarticular)
  ctx.beginPath();
  if (hasFlare) {
    const flareX = thick * 0.7;
    ctx.moveTo(flareX - halfT, -halfL);
    ctx.lineTo(flareX + halfT, -halfL);
    ctx.quadraticCurveTo(flareX + halfT, -halfL + headZone * 0.65, halfT, -halfL + headZone);
    ctx.lineTo(halfT, halfL - halfT);
    ctx.quadraticCurveTo(halfT, halfL, 0, halfL);
    ctx.quadraticCurveTo(-halfT, halfL, -halfT, halfL - halfT);
    ctx.lineTo(-halfT, -halfL + headZone);
    ctx.quadraticCurveTo(flareX - halfT, -halfL + headZone * 0.65, flareX - halfT, -halfL);
  } else {
    drawRoundedRectPath(ctx, -halfT, -halfL, thick, L, halfT * 0.8);
  }
  ctx.closePath();

  ctx.fillStyle = 'rgba(56, 189, 248, 0.34)';
  ctx.fill();
  ctx.strokeStyle = imp.color;
  ctx.lineWidth = strokeMm * 1.5;
  ctx.stroke();

  // Marcas transversales de los orificios vistos de perfil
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

  // En cabeza periarticular vista de perfil, mostrar guías de tornillos bloqueados
  if (hasFlare) {
    const guideCount = imp.type === 'plate_philos' || imp.type === 'plate_liss' ? 3 : 2;
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.75)';
    ctx.lineWidth = strokeMm * 0.85;
    ctx.setLineDash([strokeMm * 2.5, strokeMm * 2]);
    for (let i = 0; i < guideCount; i++) {
      const y = -halfL + 6 + i * (headZone / (guideCount + 0.4));
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(-spec.widthMm * 2.2, y + (i - 1) * 3.5);
      ctx.stroke();
    }
    ctx.setLineDash([]);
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

  // 3 orificios en la rama horizontal en L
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

  // Cabeza anatómica ensanchada tipo PHILOS para húmero proximal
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

  // Patrón de 9 orificios bloqueados proximales (filas A-E típicas PHILOS)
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

  // Orificios diafisarios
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

  // Cabeza condilar asimétrica tipo LISS (fémur distal / tibia proximal)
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

  // 7 orificios condilares bloqueados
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

  // Orificios diafisarios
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
   RENDERIZADOR DE TORNILLOS (CORTICAL / ESPONJOSO PARCIAL / COMPLETA)
   ============================================================ */
function drawScrew(ctx, imp, dims, strokeMm) {
  const d = imp.diameterMm;
  const L = dims.lengthMm;
  const halfL = L / 2;
  const isCancellous = imp.type !== 'screw_cortical';
  const isPartial = imp.type === 'screw_cancellous_partial';

  // Si está en vista de perfil "axial" (cabeza de frente mirando el tornillo de punta), dibujar círculo concéntrico
  if (imp.viewMode === 'profile') {
    const headR = d * 0.95;
    ctx.beginPath();
    ctx.arc(0, 0, headR, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(251, 191, 36, 0.35)';
    ctx.fill();
    ctx.strokeStyle = imp.color;
    ctx.lineWidth = strokeMm * 1.5;
    ctx.stroke();

    // Hexágono / estrella interna de la cabeza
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

  // Cabeza
  drawRoundedRectPath(ctx, -headR, -halfL, headR * 2, headH, headH * 0.45);
  ctx.fillStyle = 'rgba(251, 191, 36, 0.36)';
  ctx.fill();
  ctx.strokeStyle = imp.color;
  ctx.lineWidth = strokeMm * 1.4;
  ctx.stroke();

  // Vástago + punta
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

  // Paso de rosca (más ancho y profundo en esponjoso)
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
   RENDERIZADORES DE CLAVOS ENDOMEDULARES (FRENTE AP Y PERFIL LAT)
   ============================================================ */
function drawTibiaOrFemurNail(ctx, imp, dims, strokeMm) {
  const d = imp.diameterMm;
  const L = dims.lengthMm;
  const halfL = L / 2;
  const halfD = d / 2;
  const isProfile = imp.viewMode === 'profile';
  const isTibia = imp.type === 'nail_tibia';

  // En AP (front) el clavo es recto; en Perfil (profile) muestra la curva de Herzog (tibia) o arco anterior (fémur)
  const bendY = -halfL + L * (isTibia ? 0.22 : 0.45);
  const bendOffsetX = !isProfile ? 0 : isTibia ? d * 0.75 : d * 0.55;

  ctx.beginPath();
  if (isProfile && !isTibia) {
    // Arco femoral anterior suave en perfil lateral
    ctx.moveTo(-halfD, -halfL);
    ctx.lineTo(halfD, -halfL);
    ctx.quadraticCurveTo(halfD + bendOffsetX, 0, halfD * 0.92, halfL - d * 0.8);
    ctx.quadraticCurveTo(0, halfL + 2, -halfD * 0.92, halfL - d * 0.8);
    ctx.quadraticCurveTo(-halfD + bendOffsetX, 0, -halfD, -halfL);
  } else {
    ctx.moveTo(bendOffsetX - halfD * 1.08, -halfL);
    ctx.lineTo(bendOffsetX + halfD * 1.08, -halfL);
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

  // Orificios de bloqueo proximal y distal
  const lockR = Math.max(1.8, d * 0.24);
  const proxYs = [-halfL + Math.min(34, L * 0.11), -halfL + Math.min(54, L * 0.17)];
  proxYs.forEach((py, idx) => {
    const t = isTibia && isProfile ? Math.min(1, (py - -halfL) / (bendY - -halfL + 1e-4)) : 1;
    const px = isTibia && isProfile ? bendOffsetX * (1 - t) : 0;
    ctx.beginPath();
    if (idx === 1) {
      ctx.ellipse(px, py, lockR, lockR * 1.5, 0, 0, Math.PI * 2);
    } else {
      ctx.arc(px, py, lockR, 0, Math.PI * 2);
    }
    ctx.fillStyle = 'rgba(3, 10, 20, 0.82)';
    ctx.fill();
    ctx.strokeStyle = '#f3e8ff';
    ctx.lineWidth = strokeMm;
    ctx.stroke();
  });

  const distYs = [halfL - Math.min(44, L * 0.14), halfL - Math.min(24, L * 0.08)];
  distYs.forEach((dy) => {
    ctx.beginPath();
    ctx.arc(0, dy, lockR, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(3, 10, 20, 0.82)';
    ctx.fill();
    ctx.strokeStyle = '#f3e8ff';
    ctx.lineWidth = strokeMm;
    ctx.stroke();
  });
}

function drawCephalomedullaryNail(ctx, imp, dims, strokeMm) {
  const d = imp.diameterMm;
  const L = dims.lengthMm;
  const halfL = L / 2;
  const halfD = d / 2;
  const proxHalfD = Math.max(halfD * 1.35, 7.8);
  const isProfile = imp.viewMode === 'profile';
  const neckY = -halfL + 46;

  // Cuerpo proximal ensanchado (15–17 mm) + vástago distal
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

  // Tornillo(s) o lámina cefálica a ~130° (visibles en AP / front; en perfil vistos en eje)
  const cephCount = imp.cephalicCount === 2 ? 2 : 1;
  const cephLen = 88;
  const angleRad = (130 - 90) * (Math.PI / 180); // 40° hacia arriba-medial

  if (!isProfile) {
    const offsetsY = cephCount === 2 ? [-halfL + 26, -halfL + 42] : [-halfL + 34];
    offsetsY.forEach((oy, idx) => {
      const screwD = cephCount === 2 ? (idx === 0 ? 5.5 : 8.0) : 10.5;
      const sx = -18;
      const ex = sx + Math.cos(angleRad) * cephLen;
      const ey = oy - Math.sin(angleRad) * cephLen;

      ctx.save();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = screwD * 0.72;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sx, oy + Math.sin(angleRad) * 14);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      ctx.strokeStyle = '#fef3c7';
      ctx.lineWidth = strokeMm * 1.1;
      ctx.beginPath();
      ctx.moveTo(sx, oy + Math.sin(angleRad) * 14);
      ctx.lineTo(ex, ey);
      ctx.stroke();
      ctx.restore();
    });
  } else {
    // En perfil lateral se ven los orificios cefálicos de frente
    const offsetsY = cephCount === 2 ? [-halfL + 26, -halfL + 42] : [-halfL + 34];
    offsetsY.forEach((oy, idx) => {
      ctx.beginPath();
      ctx.arc(0, oy, idx === 0 && cephCount === 2 ? 3.2 : 4.6, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(251, 191, 36, 0.45)';
      ctx.fill();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = strokeMm * 1.2;
      ctx.stroke();
    });
  }

  // Bloqueo distal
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
   RENDERIZADOR DE FIJADOR EXTERNO MONOLATERAL (FRENTE Y PERFIL)
   ============================================================ */
function drawExternalFixator(ctx, imp, dims, strokeMm) {
  const L = dims.lengthMm;
  const halfL = L / 2;
  const barW = 11;
  const pinCount = imp.pinCount || 4;
  const pinD = imp.pinDiameterMm || 5.0;
  const isProfile = imp.viewMode === 'profile';
  const barX = isProfile ? 0 : -28;
  const pinLen = 68;

  // Barra de carbono/aluminio longitudinal
  drawRoundedRectPath(ctx, barX - barW / 2, -halfL, barW, L, barW * 0.45);
  ctx.fillStyle = 'rgba(52, 211, 153, 0.26)';
  ctx.fill();
  ctx.strokeStyle = imp.color;
  ctx.lineWidth = strokeMm * 1.5;
  ctx.stroke();

  // Distribución de pines de Schanz en 2 grupos (proximal y distal al foco)
  const halfPins = Math.floor(pinCount / 2);
  const ys = [];
  const gap = Math.min(24, (L * 0.32) / Math.max(1, halfPins));

  for (let i = 0; i < halfPins; i++) {
    ys.push(-halfL + 22 + i * gap);
  }
  const rem = pinCount - halfPins;
  for (let i = 0; i < rem; i++) {
    ys.push(halfL - 22 - (rem - 1 - i) * gap);
  }

  ys.forEach((py) => {
    // Clamp / rótula sobre la barra
    drawRoundedRectPath(ctx, barX - barW * 0.85, py - 6, barW * 1.7, 12, 3);
    ctx.fillStyle = 'rgba(15, 23, 36, 0.9)';
    ctx.fill();
    ctx.strokeStyle = '#a7f3d0';
    ctx.lineWidth = strokeMm * 1.2;
    ctx.stroke();

    if (!isProfile) {
      // Pin de Schanz horizontal hacia el hueso
      ctx.fillStyle = 'rgba(209, 250, 229, 0.45)';
      ctx.strokeStyle = '#6ee7b7';
      ctx.lineWidth = strokeMm * 1.1;
      ctx.beginPath();
      ctx.rect(barX + barW * 0.85, py - pinD / 2, pinLen, pinD);
      ctx.fill();
      ctx.stroke();

      // Punta roscada distal del pin de Schanz
      const tipX = barX + barW * 0.85 + pinLen;
      ctx.beginPath();
      ctx.moveTo(tipX, py - pinD / 2);
      ctx.lineTo(tipX + 6, py);
      ctx.lineTo(tipX, py + pinD / 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      // En perfil los pines se ven de punta (círculo en el clamp)
      ctx.beginPath();
      ctx.arc(barX, py, pinD * 0.65, 0, Math.PI * 2);
      ctx.fillStyle = '#6ee7b7';
      ctx.fill();
    }
  });
}

/* ============================================================
   DESPACHADOR PRINCIPAL DE DIBUJO
   ============================================================ */
export function drawImplantGeometry(ctx, imp, dims, strokeMm) {
  const isPlate =
    imp.type === 'lcp_straight' ||
    imp.type === 'lcp_t' ||
    imp.type === 'lcp_l' ||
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
