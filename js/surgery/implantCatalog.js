/**
 * TraumaPlan — Catálogo Paramétrico de Osteosíntesis (Frente y Perfil)
 * Placas LCP de bajo perfil con muescas de contacto limitado (LC-DCP) y Combi-Holes,
 * especiales (Clavícula, Gancho, DHS), tornillos roscados reales (Bloqueado vs. Cortical),
 * clavos y fijador externo con colores quirúrgicos vivos y halo de contraste radiográfico.
 */

import { hexToRgba } from '../arthroplasty/prosthesisPrimitives.js';
import {
  PLATE_SYSTEM_SPECS,
  getPlateSystemSpec,
  getScrewEndpointsLocal,
  isScrewVisibleInView
} from './screwConfig.js';
import {
  SPECIAL_IMPLANT_TYPES,
  createSpecialImplantDefaults,
  getSpecialDimensionsMm,
  drawSpecialImplantGeometry
} from './specialImplants.js';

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

/**
 * Rellena y traza el contorno actual con un halo oscuro radiográfico por debajo
 * para que colores vivos (amarillo, cian, verde neón, blanco) destaquen sobre hueso denso.
 */
function fillAndStrokeWithHalo(ctx, col, strokeMm, fillAlpha = 0.26, lineMult = 1.55) {
  ctx.fillStyle = hexToRgba(col, fillAlpha);
  ctx.fill();

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(2, 6, 14, 0.86)';
  ctx.lineWidth = strokeMm * (lineMult + 1.35);
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = col;
  ctx.lineWidth = strokeMm * lineMult;
  ctx.stroke();
  ctx.restore();
}

function getShaftScrewByIndex(imp, idx) {
  if (!Array.isArray(imp?.screws)) return null;
  return imp.screws.find((s) => s.id === `shaft_${idx}`) || null;
}

/**
 * Dibuja un orificio combinado (Combi-Hole LCP) en vista Frente:
 * mitad superior circular roscada (bloqueo) + mitad inferior ovalada (compresión dinámica).
 * Si el tornillo está activo y showScrews está encendido, dibuja su cabeza axial en su color propio.
 */
function drawCombiHoleFront(ctx, x, y, holeR, strokeMm, plateColor, screw, showAxialHead, isElongated = false) {
  const halfH = holeR * (isElongated ? 1.85 : 1.42);
  const halfW = holeR * 0.96;

  // Contorno externo del Combi-Hole (cápsula)
  drawRoundedRectPath(ctx, x - halfW, y - halfH, halfW * 2, halfH * 2, halfW);
  ctx.fillStyle = 'rgba(3, 8, 16, 0.84)';
  ctx.fill();
  ctx.strokeStyle = plateColor;
  ctx.lineWidth = strokeMm * 1.05;
  ctx.stroke();

  // Aro roscado de bloqueo en la mitad superior del Combi-Hole
  const lockY = y - halfH * 0.34;
  const lockR = halfW * 0.78;
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, lockY, lockR, 0, Math.PI * 2);
  ctx.strokeStyle = hexToRgba(plateColor, 0.78);
  ctx.lineWidth = strokeMm * 0.75;
  ctx.setLineDash([strokeMm * 1.4, strokeMm * 1.0]);
  ctx.stroke();
  ctx.restore();

  // Si lleva tornillo activo y los tornillos están visibles, mostrar cabeza axial con su color
  if (showAxialHead && screw && screw.active) {
    const isLock = screw.lockType !== 'cortical';
    const scCol = screw.color || '#ffee00';
    const headY = isLock ? lockY : y + halfH * 0.3;
    const headR = isLock ? halfW * 0.86 : halfW * 0.92;

    ctx.save();
    ctx.beginPath();
    ctx.arc(x, headY, headR, 0, Math.PI * 2);
    ctx.fillStyle = hexToRgba(scCol, 0.88);
    ctx.fill();
    ctx.strokeStyle = 'rgba(2, 6, 14, 0.9)';
    ctx.lineWidth = strokeMm * 1.1;
    ctx.stroke();

    // Distintivo de cabeza: anillo de bloqueo (doble aro) vs hueco hexagonal cortical
    ctx.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI) / 3;
      const hx = x + Math.cos(a) * headR * 0.44;
      const hy = headY + Math.sin(a) * headR * 0.44;
      if (k === 0) ctx.moveTo(hx, hy);
      else ctx.lineTo(hx, hy);
    }
    ctx.closePath();
    ctx.fillStyle = 'rgba(3, 8, 16, 0.86)';
    ctx.fill();

    if (isLock) {
      ctx.beginPath();
      ctx.arc(x, headY, headR * 1.06, 0, Math.PI * 2);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = strokeMm * 0.65;
      ctx.stroke();
    }
    ctx.restore();
  }
}

/**
 * Dibuja un tornillo quirúrgico real en espacio milimétrico local (0,0 -> +lengthMm, 0).
 * Diferencia visualmente tornillo Bloqueado (cabeza cónica roscada) vs Cortical (cabeza esférica),
 * con halo de contraste radiográfico y respeto total a su color individual.
 */
function drawThreadedScrewMm(ctx, lengthMm, diaMm, strokeMm, opts = {}) {
  const len = Math.max(4, Number(lengthMm) || 24);
  const d = Math.max(1.5, Number(diaMm) || 3.5);
  const isCancellous = Boolean(opts.isCancellous);
  const isPartial = Boolean(opts.isPartial);
  const isSchanz = Boolean(opts.isSchanz);
  const isLocking = opts.lockType === 'locking' && !isSchanz;
  const isSel = Boolean(opts.isSel);
  const isHov = Boolean(opts.isHov);

  const stroke = opts.stroke || '#ffee00';
  const fill = hexToRgba(stroke, isSel ? 0.48 : 0.34);
  const lw = strokeMm * (isSel || isHov ? 1.5 : 1.15);
  const haloColor = isSel ? 'rgba(255, 255, 255, 0.92)' : 'rgba(2, 6, 14, 0.85)';
  const haloW = lw + strokeMm * (isSel ? 1.9 : 1.25);

  const rOut = Math.max(d * (isCancellous ? 0.56 : 0.5), strokeMm * 1.45);
  const rCore = rOut * (isCancellous ? 0.54 : 0.68);
  const rHead = rOut * (isLocking ? 1.52 : isCancellous ? 1.58 : 1.68);
  const headLen = isSchanz ? 0 : Math.min(len * 0.16, Math.max(d * (isLocking ? 0.78 : 0.72), 2.2));
  const tipLen = Math.min(len * 0.16, Math.max(d * 0.85, 2.4));
  const bodyEnd = Math.max(headLen + 1.5, len - tipLen);

  const pitch = isCancellous
    ? Math.max(1.7, d * 0.44, strokeMm * 2.2)
    : Math.max(1.15, d * 0.35, strokeMm * 1.8);

  const partialLen = Math.min(isCancellous ? 32 : 28, (bodyEnd - headLen) * 0.42);
  const threadStart = isPartial
    ? Math.max(headLen + 1.5, bodyEnd - partialLen)
    : headLen + Math.max(0.8, pitch * 0.55);

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // 1. Cabeza diferenciada: Bloqueada (cónica roscada encajada) vs Cortical (esférica sobresaliente)
  if (!isSchanz) {
    ctx.beginPath();
    if (isLocking) {
      // Cabeza cónica roscada de bloqueo (a ras de la placa)
      ctx.moveTo(0, -rHead);
      ctx.lineTo(0, rHead);
      ctx.lineTo(headLen * 1.05, rCore * 1.08);
      ctx.lineTo(headLen * 1.05, -rCore * 1.08);
      ctx.closePath();
    } else {
      // Cabeza semiesférica cortical convencional (angulación libre)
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

    // Detalle interno de cabeza
    if (isLocking) {
      // Estrías transversales de la rosca cónica de bloqueo
      ctx.beginPath();
      const t1 = headLen * 0.32;
      const t2 = headLen * 0.68;
      ctx.moveTo(t1, -rHead * 0.85);
      ctx.lineTo(t1, rHead * 0.85);
      ctx.moveTo(t2, -rHead * 0.68);
      ctx.lineTo(t2, rHead * 0.68);
      ctx.strokeStyle = stroke;
      ctx.lineWidth = Math.max(strokeMm * 0.6, lw * 0.5);
      ctx.stroke();
    } else {
      // Ranura hexagonal interna de cabeza cortical
      ctx.beginPath();
      ctx.moveTo(-headLen * 0.25, -rCore * 0.55);
      ctx.lineTo(headLen * 0.48, -rCore * 0.55);
      ctx.moveTo(-headLen * 0.25, rCore * 0.55);
      ctx.lineTo(headLen * 0.48, rCore * 0.55);
      ctx.strokeStyle = stroke;
      ctx.lineWidth = Math.max(strokeMm * 0.65, lw * 0.55);
      ctx.stroke();
    }
  }

  // 2. Silueta continua del vástago con dientes de rosca y punta cónica autorroscante
  ctx.beginPath();
  ctx.moveTo(headLen, -rCore);
  if (threadStart > headLen) {
    ctx.lineTo(threadStart, -rCore);
  }

  let x = threadStart;
  while (x + pitch <= bodyEnd) {
    ctx.lineTo(x + pitch * 0.34, -rOut);
    ctx.lineTo(x + pitch * 0.82, -rCore);
    x += pitch;
  }

  ctx.lineTo(bodyEnd, -rCore * 0.9);
  ctx.lineTo(len, 0);
  ctx.lineTo(bodyEnd, rCore * 0.9);

  while (x - pitch >= threadStart - 0.05) {
    const prev = x - pitch;
    ctx.lineTo(prev + pitch * 0.82, rCore);
    ctx.lineTo(prev + pitch * 0.34, rOut);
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

  // 3. Líneas helicoidales transversales sobre el segmento roscado
  ctx.beginPath();
  for (let tx = threadStart + pitch * 0.34; tx < bodyEnd - pitch * 0.25; tx += pitch) {
    ctx.moveTo(tx, -rOut * 0.92);
    ctx.lineTo(tx + pitch * 0.42, rOut * 0.92);
  }
  ctx.strokeStyle = stroke;
  ctx.globalAlpha *= 0.72;
  ctx.lineWidth = Math.max(strokeMm * 0.55, lw * 0.52);
  ctx.stroke();

  ctx.restore();
}

/* ============================================================
   CREACIÓN DE CONFIGURACIÓN INICIAL POR TIPO DE IMPLANTE
   ============================================================ */
export function createImplantDefaults(type) {
  if (SPECIAL_IMPLANT_TYPES.has(type)) {
    return createSpecialImplantDefaults(type);
  }

  const base = {
    type,
    viewMode: 'front', // 'front' (AP / de frente) | 'profile' (Perfil / de canto)
    lowProfile: true,  // Muescas de contacto limitado LC-DCP / LCP + extremos biselados
    rotation: 0,
    flipped: 1,
    opacity: 0.84
  };

  switch (type) {
    case 'lcp_straight':
      return { ...base, system: 3.5, holes: 8, color: '#00e5ff' };
    case 'lcp_t':
      return { ...base, system: 3.5, holes: 5, color: '#00e5ff' };
    case 'lcp_l':
      return { ...base, system: 3.5, holes: 6, color: '#22ff66' };
    case 'plate_dvr':
      return { ...base, system: 2.4, holes: 4, color: '#00e5ff' };
    case 'plate_philos':
      return { ...base, system: 3.5, holes: 5, color: '#00e5ff' };
    case 'plate_liss':
      return { ...base, system: 4.5, holes: 7, color: '#22ff66' };
    case 'screw_cortical':
      return { ...base, diameterMm: 3.5, lengthMm: 36, rotation: Math.PI / 2, color: '#ffee00' };
    case 'screw_cancellous_partial':
      return { ...base, diameterMm: 6.5, lengthMm: 65, rotation: Math.PI / 2, color: '#ff6a00' };
    case 'screw_cancellous_full':
      return { ...base, diameterMm: 4.5, lengthMm: 50, rotation: Math.PI / 2, color: '#ffee00' };
    case 'nail_tibia':
      return { ...base, diameterMm: 10, lengthMm: 320, color: '#ff2a85' };
    case 'nail_femur_std':
      return { ...base, diameterMm: 11, lengthMm: 380, color: '#a855f7' };
    case 'nail_cephalomedullary':
      return { ...base, diameterMm: 11, lengthMm: 240, cephalicCount: 1, color: '#ff2a85' };
    case 'ext_fixator':
      return { ...base, pinCount: 4, lengthMm: 240, pinDiameterMm: 5.0, color: '#22ff66' };
    default:
      return { ...base, type: 'lcp_straight', system: 3.5, holes: 8, color: '#00e5ff' };
  }
}

/* ============================================================
   DIMENSIONES REALES EN MILÍMETROS (PARA HIT-TEST Y ESCALA)
   ============================================================ */
export function getImplantDimensionsMm(imp) {
  if (SPECIAL_IMPLANT_TYPES.has(imp.type)) {
    return getSpecialDimensionsMm(imp);
  }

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
    return {
      widthMm: isProfile ? Math.max(spec.thicknessMm * 2.6, 8) : headWidthMm,
      shaftWidthMm: spec.widthMm,
      headHeightMm,
      lengthMm: headHeightMm + shaftLenMm,
      spec
    };
  }

  if (imp.type === 'plate_dvr') {
    const spec = getPlateSpec(imp.system || 2.4);
    const headWidthMm = 23.0;
    const headHeightMm = 22.0;
    const shaftWidthMm = Math.max(8.5, spec.widthMm);
    const shaftLenMm = (imp.holes - 1) * spec.pitchMm + spec.marginMm * 2;
    return {
      widthMm: isProfile ? Math.max(spec.thicknessMm * 2.8, 8) : headWidthMm,
      shaftWidthMm,
      headHeightMm,
      lengthMm: headHeightMm + shaftLenMm,
      spec
    };
  }

  if (imp.type === 'plate_philos') {
    const spec = getPlateSpec(imp.system);
    const headWidthMm = spec.widthMm * 2.25;
    const headHeightMm = 42;
    const shaftLenMm = (imp.holes - 1) * spec.pitchMm + spec.marginMm * 2;
    return {
      widthMm: isProfile ? Math.max(spec.thicknessMm * 2.8, 10) : headWidthMm,
      shaftWidthMm: spec.widthMm,
      headHeightMm,
      lengthMm: headHeightMm + shaftLenMm,
      spec
    };
  }

  if (imp.type === 'plate_liss') {
    const spec = getPlateSpec(imp.system);
    const headWidthMm = spec.widthMm * 2.35;
    const headHeightMm = 48;
    const shaftLenMm = (imp.holes - 1) * spec.pitchMm + spec.marginMm * 2;
    return {
      widthMm: isProfile ? Math.max(spec.thicknessMm * 3.0, 12) : headWidthMm,
      shaftWidthMm: spec.widthMm,
      headHeightMm,
      lengthMm: headHeightMm + shaftLenMm,
      spec
    };
  }

  if (imp.type.startsWith('screw_')) {
    return { widthMm: imp.diameterMm * 2.0, lengthMm: imp.lengthMm };
  }

  if (imp.type === 'nail_cephalomedullary') {
    return {
      widthMm: isProfile ? imp.diameterMm * 2.0 : Math.max(imp.diameterMm * 2.5, 44),
      lengthMm: imp.lengthMm
    };
  }

  if (imp.type === 'nail_tibia' || imp.type === 'nail_femur_std') {
    return { widthMm: imp.diameterMm * 1.8, lengthMm: imp.lengthMm };
  }

  if (imp.type === 'ext_fixator') {
    return { widthMm: isProfile ? 24 : 78, lengthMm: imp.lengthMm };
  }

  return { widthMm: 12, lengthMm: 100 };
}

/* ============================================================
   RENDERIZADORES DE PLACAS (PERFIL CON MUESCAS LC-DCP Y FRENTE)
   ============================================================ */

function drawPlateProfile(ctx, imp, dims, strokeMm) {
  const { lengthMm: L, spec } = dims;
  const halfL = L / 2;
  const thick = spec.thicknessMm;
  const halfT = thick / 2;
  const isLowProfile = imp.lowProfile !== false;
  const hasFlare = imp.type !== 'lcp_straight';
  const headZone = hasFlare ? (dims.headHeightMm || 26) : 0;
  const col = imp.color || '#00e5ff';

  const startY = -halfL + (hasFlare ? headZone + spec.marginMm : spec.marginMm);
  const holeYs = [];
  for (let i = 0; i < imp.holes; i++) {
    const y = startY + i * spec.pitchMm;
    if (y > halfL - 2) break;
    holeYs.push(y);
  }

  const bevelLen = isLowProfile ? Math.min(spec.marginMm * 0.9, thick * 1.9) : halfT;
  const notchDepth = isLowProfile ? thick * 0.46 : 0;
  const footHalf = Math.min(spec.holeR * 1.15, spec.pitchMm * 0.24);

  ctx.beginPath();
  if (hasFlare) {
    const flareX = imp.type === 'plate_dvr' ? thick * 1.6 : thick * 0.76;
    ctx.moveTo(flareX - halfT, -halfL);
    ctx.lineTo(flareX + halfT * (isLowProfile ? 0.72 : 1.0), -halfL);
    ctx.quadraticCurveTo(flareX + halfT, -halfL + headZone * 0.62, halfT, -halfL + headZone);
  } else {
    // Extremo proximal biselado de bajo perfil (tipo MIPO)
    ctx.moveTo(-halfT, -halfL + bevelLen * 0.45);
    ctx.quadraticCurveTo(-halfT, -halfL, 0, -halfL);
    ctx.quadraticCurveTo(halfT, -halfL, halfT, -halfL + bevelLen);
  }

  // Cara externa (tejidos blandos, x = +halfT) hasta extremo distal biselado
  ctx.lineTo(halfT, halfL - bevelLen);
  ctx.quadraticCurveTo(halfT, halfL, 0, halfL);
  ctx.quadraticCurveTo(-halfT, halfL, -halfT, halfL - bevelLen * 0.45);

  // Cara ósea (x = -halfT) subiendo de distal a proximal CON MUESCAS DE CONTACTO LIMITADO (LC-DCP / LCP)
  if (isLowProfile && holeYs.length >= 2) {
    const lastIdx = holeYs.length - 1;
    const bottomFootY = Math.min(halfL - bevelLen * 0.45, holeYs[lastIdx] + footHalf);
    ctx.lineTo(-halfT, bottomFootY);

    for (let i = lastIdx; i >= 1; i--) {
      const yBot = holeYs[i] - footHalf;
      const yTop = holeYs[i - 1] + footHalf;
      ctx.lineTo(-halfT, yBot);
      const span = yBot - yTop;
      if (span > 0.6) {
        // Muesca arqueada de contacto limitado: se despega de la cortical entre orificios
        ctx.bezierCurveTo(
          -halfT + notchDepth, yBot - span * 0.16,
          -halfT + notchDepth, yTop + span * 0.16,
          -halfT, yTop
        );
      } else {
        ctx.lineTo(-halfT, yTop);
      }
    }

    const topFootY = Math.max(-halfL + (hasFlare ? headZone : bevelLen * 0.45), holeYs[0] - footHalf);
    ctx.lineTo(-halfT, topFootY);
  }

  if (hasFlare) {
    const flareX = imp.type === 'plate_dvr' ? thick * 1.6 : thick * 0.76;
    ctx.lineTo(-halfT, -halfL + headZone);
    ctx.quadraticCurveTo(flareX - halfT, -halfL + headZone * 0.62, flareX - halfT, -halfL);
  }
  ctx.closePath();

  fillAndStrokeWithHalo(ctx, col, strokeMm, 0.32, 1.55);

  // Canales transversales de los orificios (con rosca interna de bloqueo o vacíos)
  for (let i = 0; i < holeYs.length; i++) {
    const y = holeYs[i];
    const screw = getShaftScrewByIndex(imp, i);
    const isEmpty = screw && !screw.active;
    const isLock = !screw || screw.lockType !== 'cortical';
    const chanH = Math.min(spec.holeR * 0.78, thick * 0.48);

    ctx.save();
    if (isEmpty) {
      // Orificio libre: canal oscuro abierto claramente visible en el perfil de la placa
      ctx.fillStyle = 'rgba(2, 6, 14, 0.9)';
      ctx.fillRect(-halfT + strokeMm * 0.4, y - chanH, thick - strokeMm * 0.8, chanH * 2);
      ctx.strokeStyle = hexToRgba(col, 0.9);
      ctx.lineWidth = strokeMm * 0.8;
      ctx.beginPath();
      ctx.moveTo(-halfT, y - chanH);
      ctx.lineTo(halfT, y - chanH);
      ctx.moveTo(-halfT, y + chanH);
      ctx.lineTo(halfT, y + chanH);
      ctx.stroke();
    } else {
      ctx.strokeStyle = isLock ? '#ffffff' : hexToRgba(col, 0.9);
      ctx.lineWidth = strokeMm * 1.05;
      ctx.beginPath();
      ctx.moveTo(-halfT, y);
      ctx.lineTo(halfT, y);
      ctx.stroke();
      if (isLock) {
        // Muescas de asiento roscado de bloqueo en el borde externo
        ctx.strokeStyle = hexToRgba('#ffffff', 0.72);
        ctx.lineWidth = strokeMm * 0.65;
        ctx.beginPath();
        ctx.moveTo(halfT * 0.35, y - chanH * 0.75);
        ctx.lineTo(halfT * 0.35, y + chanH * 0.75);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
}

function drawStraightLcpFront(ctx, imp, dims, strokeMm) {
  const { widthMm: w, lengthMm: L, spec } = dims;
  const halfW = w / 2;
  const halfL = L / 2;
  const isLowProfile = imp.lowProfile !== false;
  const col = imp.color || '#00e5ff';

  const startY = -halfL + spec.marginMm;
  const holeYs = [];
  for (let i = 0; i < imp.holes; i++) {
    const y = startY + i * spec.pitchMm;
    if (y > halfL - 2) break;
    holeYs.push(y);
  }

  if (isLowProfile && holeYs.length >= 2) {
    // Contorno LC-DCP / LCP de bajo perfil con suaves muescas laterales en cintura entre orificios
    const waistW = halfW * 0.84;
    const rTip = halfW * 0.82;
    ctx.beginPath();
    ctx.moveTo(-halfW + rTip, -halfL);
    ctx.lineTo(halfW - rTip, -halfL);
    ctx.quadraticCurveTo(halfW, -halfL, halfW, -halfL + rTip);

    for (let i = 0; i < holeYs.length - 1; i++) {
      const y1 = holeYs[i];
      const y2 = holeYs[i + 1];
      const ym = (y1 + y2) / 2;
      ctx.lineTo(halfW, y1 + spec.holeR * 0.9);
      ctx.quadraticCurveTo(waistW, ym, halfW, y2 - spec.holeR * 0.9);
    }

    ctx.lineTo(halfW, halfL - rTip);
    ctx.quadraticCurveTo(halfW, halfL, halfW - rTip, halfL);
    ctx.lineTo(-halfW + rTip, halfL);
    ctx.quadraticCurveTo(-halfW, halfL, -halfW, halfL - rTip);

    for (let i = holeYs.length - 1; i >= 1; i--) {
      const yBot = holeYs[i];
      const yTop = holeYs[i - 1];
      const ym = (yBot + yTop) / 2;
      ctx.lineTo(-halfW, yBot - spec.holeR * 0.9);
      ctx.quadraticCurveTo(-waistW, ym, -halfW, yTop + spec.holeR * 0.9);
    }

    ctx.lineTo(-halfW, -halfL + rTip);
    ctx.quadraticCurveTo(-halfW, -halfL, -halfW + rTip, -halfL);
    ctx.closePath();
  } else {
    drawRoundedRectPath(ctx, -halfW, -halfL, w, L, halfW * 0.85);
  }

  fillAndStrokeWithHalo(ctx, col, strokeMm, 0.25, 1.55);

  const showAxial = Boolean(imp.showScrews);
  for (let i = 0; i < holeYs.length; i++) {
    const screw = getShaftScrewByIndex(imp, i);
    drawCombiHoleFront(ctx, 0, holeYs[i], spec.holeR, strokeMm, col, screw, showAxial, false);
  }
}

function drawDvrFront(ctx, imp, dims, strokeMm) {
  const { widthMm: headW, shaftWidthMm: shaftW, headHeightMm: headH, lengthMm: L, spec } = dims;
  const halfL = L / 2;
  const halfHeadW = headW / 2;
  const halfShaftW = shaftW / 2;
  const neckY = -halfL + headH;
  const col = imp.color || '#00e5ff';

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

  fillAndStrokeWithHalo(ctx, col, strokeMm, 0.25, 1.55);

  const rHole = Math.max(1.3, spec.holeR * 0.85);
  const distalRow = [[-7.8, -halfL + 4.2], [-2.6, -halfL + 5.2], [2.6, -halfL + 6.4], [7.8, -halfL + 7.8]];
  const proxRow = [[-5.6, -halfL + 11.4], [0.0, -halfL + 12.6], [5.6, -halfL + 13.8]];

  distalRow.forEach(([hx, hy]) => {
    ctx.beginPath();
    ctx.arc(hx, hy, rHole, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(3, 10, 20, 0.82)';
    ctx.fill();
    ctx.strokeStyle = col;
    ctx.lineWidth = strokeMm * 0.95;
    ctx.stroke();
  });

  proxRow.forEach(([hx, hy]) => {
    ctx.beginPath();
    ctx.arc(hx, hy, rHole, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(3, 10, 20, 0.82)';
    ctx.fill();
    ctx.strokeStyle = '#ffee00';
    ctx.lineWidth = strokeMm * 0.95;
    ctx.stroke();
  });

  const showAxial = Boolean(imp.showScrews);
  const startY = neckY + spec.marginMm;
  for (let i = 0; i < imp.holes; i++) {
    const y = startY + i * spec.pitchMm;
    if (y > halfL - 2) break;
    const screw = getShaftScrewByIndex(imp, i);
    drawCombiHoleFront(ctx, 0, y, spec.holeR * 0.95, strokeMm, col, screw, showAxial, i === 0);
  }
}

function drawTPlateFront(ctx, imp, dims, strokeMm) {
  const { widthMm: headW, shaftWidthMm: shaftW, headHeightMm: headH, lengthMm: L, spec } = dims;
  const halfL = L / 2;
  const halfHeadW = headW / 2;
  const halfShaftW = shaftW / 2;
  const neckY = -halfL + headH;
  const col = imp.color || '#00e5ff';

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

  fillAndStrokeWithHalo(ctx, col, strokeMm, 0.25, 1.55);

  const usableW = headW - spec.holeR * 3.2;
  for (let i = 0; i < 4; i++) {
    const frac = i / 3;
    const hx = -usableW / 2 + frac * usableW;
    const hy = -halfL + headH * (0.48 + frac * 0.1);
    ctx.beginPath();
    ctx.arc(hx, hy, spec.holeR * 0.9, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(3, 10, 20, 0.82)';
    ctx.fill();
    ctx.strokeStyle = col;
    ctx.lineWidth = strokeMm;
    ctx.stroke();
  }

  const showAxial = Boolean(imp.showScrews);
  const startY = neckY + spec.marginMm;
  for (let i = 0; i < imp.holes; i++) {
    const y = startY + i * spec.pitchMm;
    if (y > halfL - 2) break;
    const screw = getShaftScrewByIndex(imp, i);
    drawCombiHoleFront(ctx, 0, y, spec.holeR, strokeMm, col, screw, showAxial, false);
  }
}

function drawLPlateFront(ctx, imp, dims, strokeMm) {
  const { widthMm: headW, shaftWidthMm: shaftW, headHeightMm: headH, lengthMm: L, spec } = dims;
  const halfL = L / 2;
  const halfShaftW = shaftW / 2;
  const neckY = -halfL + headH;
  const armRight = -halfShaftW + headW;
  const col = imp.color || '#22ff66';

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

  fillAndStrokeWithHalo(ctx, col, strokeMm, 0.25, 1.55);

  for (let i = 0; i < 3; i++) {
    const hx = -halfShaftW + spec.holeR * 2 + i * ((headW - spec.holeR * 4) / 2);
    const hy = -halfL + headH * 0.5;
    ctx.beginPath();
    ctx.arc(hx, hy, spec.holeR * 0.9, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(3, 10, 20, 0.82)';
    ctx.fill();
    ctx.strokeStyle = col;
    ctx.lineWidth = strokeMm;
    ctx.stroke();
  }

  const showAxial = Boolean(imp.showScrews);
  const startY = neckY + spec.marginMm;
  for (let i = 0; i < imp.holes; i++) {
    const y = startY + i * spec.pitchMm;
    if (y > halfL - 2) break;
    const screw = getShaftScrewByIndex(imp, i);
    drawCombiHoleFront(ctx, 0, y, spec.holeR, strokeMm, col, screw, showAxial, false);
  }
}

function drawPhilosFront(ctx, imp, dims, strokeMm) {
  const { widthMm: headW, shaftWidthMm: shaftW, headHeightMm: headH, lengthMm: L, spec } = dims;
  const halfL = L / 2;
  const halfHeadW = headW / 2;
  const halfShaftW = shaftW / 2;
  const neckY = -halfL + headH;
  const col = imp.color || '#00e5ff';

  ctx.beginPath();
  ctx.moveTo(0, -halfL);
  ctx.bezierCurveTo(halfHeadW, -halfL, halfHeadW * 1.05, -halfL + headH * 0.55, halfShaftW, neckY);
  ctx.lineTo(halfShaftW, halfL - halfShaftW * 0.8);
  ctx.quadraticCurveTo(halfShaftW, halfL, 0, halfL);
  ctx.quadraticCurveTo(-halfShaftW, halfL, -halfShaftW, halfL - halfShaftW * 0.8);
  ctx.lineTo(-halfShaftW, neckY);
  ctx.bezierCurveTo(-halfHeadW * 1.05, -halfL + headH * 0.55, -halfHeadW, -halfL, 0, -halfL);
  ctx.closePath();

  fillAndStrokeWithHalo(ctx, col, strokeMm, 0.25, 1.55);

  const headHoles = [
    [-4.5, -halfL + 8], [4.5, -halfL + 8],
    [-7.5, -halfL + 16], [0, -halfL + 16], [7.5, -halfL + 16],
    [-6.0, -halfL + 25], [6.0, -halfL + 25],
    [-4.0, -halfL + 33], [4.0, -halfL + 33]
  ];
  headHoles.forEach(([hx, hy]) => {
    ctx.beginPath();
    ctx.arc(hx, hy, spec.holeR * 0.78, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(3, 10, 20, 0.82)';
    ctx.fill();
    ctx.strokeStyle = col;
    ctx.lineWidth = strokeMm * 0.9;
    ctx.stroke();
  });

  const showAxial = Boolean(imp.showScrews);
  const startY = neckY + spec.marginMm;
  for (let i = 0; i < imp.holes; i++) {
    const y = startY + i * spec.pitchMm;
    if (y > halfL - 2) break;
    const screw = getShaftScrewByIndex(imp, i);
    drawCombiHoleFront(ctx, 0, y, spec.holeR, strokeMm, col, screw, showAxial, false);
  }
}

function drawLissCondylarFront(ctx, imp, dims, strokeMm) {
  const { widthMm: headW, shaftWidthMm: shaftW, headHeightMm: headH, lengthMm: L, spec } = dims;
  const halfL = L / 2;
  const halfShaftW = shaftW / 2;
  const neckY = -halfL + headH;
  const col = imp.color || '#22ff66';

  ctx.beginPath();
  ctx.moveTo(-halfShaftW, -halfL + 8);
  ctx.bezierCurveTo(-halfShaftW * 1.1, -halfL - 1, headW * 0.65, -halfL - 1, headW * 0.68, -halfL + headH * 0.42);
  ctx.bezierCurveTo(headW * 0.68, -halfL + headH * 0.82, halfShaftW * 1.15, neckY, halfShaftW, neckY + 4);
  ctx.lineTo(halfShaftW, halfL - halfShaftW * 0.8);
  ctx.quadraticCurveTo(halfShaftW, halfL, 0, halfL);
  ctx.quadraticCurveTo(-halfShaftW, halfL, -halfShaftW, halfL - halfShaftW * 0.8);
  ctx.closePath();

  fillAndStrokeWithHalo(ctx, col, strokeMm, 0.25, 1.55);

  const condylarHoles = [
    [-2, -halfL + 10], [8, -halfL + 9], [16, -halfL + 14],
    [-2, -halfL + 22], [8, -halfL + 22], [15, -halfL + 28],
    [3, -halfL + 35]
  ];
  condylarHoles.forEach(([hx, hy]) => {
    ctx.beginPath();
    ctx.arc(hx, hy, spec.holeR * 0.82, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(3, 10, 20, 0.82)';
    ctx.fill();
    ctx.strokeStyle = col;
    ctx.lineWidth = strokeMm * 0.95;
    ctx.stroke();
  });

  const showAxial = Boolean(imp.showScrews);
  const startY = neckY + spec.marginMm;
  for (let i = 0; i < imp.holes; i++) {
    const y = startY + i * spec.pitchMm;
    if (y > halfL - 2) break;
    const screw = getShaftScrewByIndex(imp, i);
    drawCombiHoleFront(ctx, 0, y, spec.holeR, strokeMm, col, screw, showAxial, false);
  }
}

/* ============================================================
   RENDERIZADOR DE TORNILLOS INDEPENDIENTES (ROSCADOS REALES)
   ============================================================ */
function drawScrew(ctx, imp, dims, strokeMm) {
  const d = imp.diameterMm;
  const L = dims.lengthMm;
  const halfL = L / 2;
  const col = imp.color || '#ffee00';
  const isCancellous = imp.type !== 'screw_cortical';
  const isPartial = imp.type === 'screw_cancellous_partial';

  if (imp.viewMode === 'profile') {
    const headR = d * 0.95;
    ctx.beginPath();
    ctx.arc(0, 0, headR, 0, Math.PI * 2);
    fillAndStrokeWithHalo(ctx, col, strokeMm, 0.36, 1.55);

    // Hueco hexagonal central en vista axial
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      const hx = Math.cos(a) * headR * 0.45;
      const hy = Math.sin(a) * headR * 0.45;
      if (i === 0) ctx.moveTo(hx, hy);
      else ctx.lineTo(hx, hy);
    }
    ctx.closePath();
    ctx.fillStyle = 'rgba(3, 10, 20, 0.84)';
    ctx.fill();
    ctx.strokeStyle = col;
    ctx.lineWidth = strokeMm;
    ctx.stroke();
    return;
  }

  ctx.save();
  ctx.translate(0, -halfL);
  ctx.rotate(Math.PI / 2);
  drawThreadedScrewMm(ctx, L, d, strokeMm, {
    stroke: col,
    lockType: 'cortical',
    isCancellous,
    isPartial,
    isSchanz: false
  });
  ctx.restore();
}

/* ============================================================
   RENDERIZADORES DE CLAVOS ENDOMEDULARES (AP Y PERFIL)
   ============================================================ */
function drawTibiaOrFemurNail(ctx, imp, dims, strokeMm) {
  const d = imp.diameterMm;
  const L = dims.lengthMm;
  const halfL = L / 2;
  const halfD = d / 2;
  const col = imp.color || '#ff2a85';
  const isProfile = imp.viewMode === 'profile';
  const isTibia = imp.type === 'nail_tibia';

  const bendY = -halfL + L * (isTibia ? 0.22 : 0.16);
  const proxOffsetX = isTibia ? (isProfile ? d * 0.75 : 0) : (isProfile ? 0 : -d * 0.32);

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

  fillAndStrokeWithHalo(ctx, col, strokeMm, 0.25, 1.55);

  const lockR = Math.max(1.8, d * 0.24);
  const drawHole = (x, y, oval = false, angleRad = 0) => {
    ctx.save();
    ctx.translate(x, y);
    if (angleRad) ctx.rotate(angleRad);
    ctx.beginPath();
    if (oval) ctx.ellipse(0, 0, lockR, lockR * 1.55, 0, 0, Math.PI * 2);
    else ctx.arc(0, 0, lockR, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(3, 10, 20, 0.84)';
    ctx.fill();
    ctx.strokeStyle = col;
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
  const col = imp.color || '#ff2a85';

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

  fillAndStrokeWithHalo(ctx, col, strokeMm, 0.25, 1.55);

  const lockR = Math.max(1.8, d * 0.24);
  ctx.beginPath();
  ctx.ellipse(0, halfL - Math.min(34, L * 0.14), lockR, lockR * 1.4, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(3, 10, 20, 0.84)';
  ctx.fill();
  ctx.strokeStyle = col;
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
  const col = imp.color || '#22ff66';

  drawRoundedRectPath(ctx, barX - barW / 2, -halfL, barW, L, barW * 0.45);
  fillAndStrokeWithHalo(ctx, col, strokeMm, 0.28, 1.55);

  const ys =
    imp.screws && imp.screws.length > 0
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
    ctx.fillStyle = 'rgba(10, 16, 26, 0.92)';
    ctx.fill();
    ctx.strokeStyle = col;
    ctx.lineWidth = strokeMm * 1.25;
    ctx.stroke();
  });
}

/* ============================================================
   TORNILLOS / BLOQUEOS CALIBRABLES INDIVIDUALES (ROSCADOS REALES)
   ============================================================ */
export function shouldRenderScrew(imp, screw) {
  if (!screw) return false;
  if (screw.role === 'schanz_pin' || screw.role === 'cephalic') return true;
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

    if (!screw.active) {
      if (isImplantSelected && visibleLongitudinal) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(screw.originX, screw.originY, Math.max(2.2, strokeMm * 3.5), 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(9, 13, 20, 0.82)';
        ctx.fill();
        ctx.strokeStyle = isHov ? '#00e5ff' : 'rgba(203, 213, 225, 0.82)';
        ctx.lineWidth = strokeMm * 1.25;
        ctx.setLineDash([strokeMm * 2, strokeMm * 1.6]);
        ctx.stroke();
        ctx.restore();
      }
      return;
    }

    if (!visibleLongitudinal) {
      if (isNail || imp.type === 'ext_fixator') {
        const r = Math.max(screw.diameterMm * 0.45, strokeMm * 2.5);
        const col = screw.color || '#ffee00';
        ctx.save();
        ctx.beginPath();
        ctx.arc(0, screw.originY, r, 0, Math.PI * 2);
        fillAndStrokeWithHalo(ctx, col, strokeMm, 0.52, 1.3);
        ctx.restore();
      }
      return;
    }

    const { start, tip, angleRad } = getScrewEndpointsLocal(screw);
    const d = screw.diameterMm || 3.5;
    const col = screw.color || '#ffee00';
    const isSchanz = screw.role === 'schanz_pin';
    const isCephalic = screw.role === 'cephalic';
    const lockType = screw.supportsLockToggle ? (screw.lockType || 'locking') : 'cortical';

    ctx.save();
    ctx.translate(start.x, start.y);
    ctx.rotate(angleRad);
    drawThreadedScrewMm(ctx, screw.lengthMm, d, strokeMm, {
      stroke: col,
      lockType,
      isCancellous: isCephalic || d >= 6.0,
      isPartial: isCephalic || isSchanz,
      isSchanz,
      isSel,
      isHov
    });
    ctx.restore();

    if (isImplantSelected) {
      const tipR = Math.max(strokeMm * (isSel || isHov ? 4.5 : 3.3), 1.8);
      ctx.save();
      ctx.beginPath();
      ctx.arc(tip.x, tip.y, tipR, 0, Math.PI * 2);
      ctx.fillStyle = isSel ? '#ffffff' : isHov ? '#00e5ff' : col;
      ctx.fill();
      ctx.strokeStyle = '#02060e';
      ctx.lineWidth = strokeMm * 1.3;
      ctx.stroke();
      ctx.restore();
    }
  });
}

/* ============================================================
   DESPACHADOR PRINCIPAL DE DIBUJO DEL CUERPO DEL IMPLANTE
   ============================================================ */
export function drawImplantGeometry(ctx, imp, dims, strokeMm) {
  if (SPECIAL_IMPLANT_TYPES.has(imp.type)) {
    drawSpecialImplantGeometry(ctx, imp, dims, strokeMm);
    return;
  }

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
