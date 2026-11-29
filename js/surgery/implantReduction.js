/**
 * TraumaPlan — Motor Quirúrgico 4: Reducción Indirecta al Implante (implantReduction.js)
 * Permite colocar primero la placa, clavo o fijador como molde de referencia y
 * reducir automáticamente el fragmento óseo desplazado alineando su eje y cortical
 * directamente contra el implante ("reduction to the plate / over the nail").
 */

import { DEG, distance } from '../core/geometry.js';

/**
 * Calcula el eje longitudinal principal de un polígono óseo (PCA 2D)
 * en coordenadas locales del fragmento.
 */
function computePrincipalAxis(polygon, centroid) {
  let cxx = 0;
  let cyy = 0;
  let cxy = 0;

  for (const p of polygon) {
    const dx = p.x - centroid.x;
    const dy = p.y - centroid.y;
    cxx += dx * dx;
    cyy += dy * dy;
    cxy += dx * dy;
  }

  const theta = 0.5 * Math.atan2(2 * cxy, cxx - cyy);
  return {
    x: Math.cos(theta),
    y: Math.sin(theta),
    angleRad: theta
  };
}

/**
 * Estima el ancho medio (perpendicular al eje principal) del fragmento en píxeles
 * para apoyar la cortical contra la placa en vista de Perfil.
 */
function estimateFragmentHalfWidthPx(polygon, centroid, axis) {
  const nx = -axis.y;
  const ny = axis.x;
  let minProj = Infinity;
  let maxProj = -Infinity;

  for (const p of polygon) {
    const proj = (p.x - centroid.x) * nx + (p.y - centroid.y) * ny;
    if (proj < minProj) minProj = proj;
    if (proj > maxProj) maxProj = proj;
  }

  const width = Math.max(8, maxProj - minProj);
  return width * 0.46;
}

function normalizeRadPi(rad) {
  let r = ((rad + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
  return r;
}

/**
 * Reduce un fragmento óseo alineándolo al eje y posición del implante seleccionado.
 * Devuelve { ok, message, angleDeg, shiftPx }.
 */
export function reduceFragmentToImplant(frag, imp, engine, calibration, fragmentManager) {
  if (!imp) {
    return { ok: false, message: 'Seleccione primero un implante de referencia.' };
  }
  if (!frag || !Array.isArray(frag.polygon) || frag.polygon.length < 3) {
    return {
      ok: false,
      needsCut: true,
      message: 'Rodee el fragmento desplazado; al cerrar el recorte se reducirá automáticamente al implante.'
    };
  }

  // 1. Eje longitudinal del implante en coordenadas de imagen (+y local rotado)
  const uImp = {
    x: -Math.sin(imp.rotation),
    y: Math.cos(imp.rotation)
  };
  // Normal lateral del implante (+x local rotado, respetando espejo)
  const nImp = {
    x: Math.cos(imp.rotation) * (imp.flipped || 1),
    y: Math.sin(imp.rotation) * (imp.flipped || 1)
  };

  // 2. Eje longitudinal intrínseco del fragmento (PCA sobre su contorno cortical)
  const fragAxis = computePrincipalAxis(frag.polygon, frag.initialCentroid);

  // Orientar el eje del fragmento para tomar el giro mínimo (sin voltear el hueso 180°)
  const impAngle = Math.atan2(uImp.y, uImp.x);
  let targetRot = normalizeRadPi(impAngle - fragAxis.angleRad);
  if (targetRot > Math.PI / 2) targetRot -= Math.PI;
  if (targetRot < -Math.PI / 2) targetRot += Math.PI;

  // 3. Centrar el pivote en el centroide del fragmento y aplicar rotación correctora
  const oldCentroidWorld = {
    x: frag.initialCentroid.x + frag.tx,
    y: frag.initialCentroid.y + frag.ty
  };

  frag.pivotLocal = { ...frag.initialCentroid };
  frag.rotation = targetRot;

  // 4. Proyectar el fragmento sobre el eje del implante conservando su altura longitudinal
  const relX = oldCentroidWorld.x - imp.x;
  const relY = oldCentroidWorld.y - imp.y;
  const alongProj = relX * uImp.x + relY * uImp.y;

  // Si es una placa en vista de perfil, apoyar la cortical contra la cara interna de la placa
  const isPlateProfile =
    imp.viewMode === 'profile' &&
    (imp.type.startsWith('lcp_') ||
      imp.type.startsWith('plate_') && imp.type !== 'plate_dhs');

  let lateralOffsetPx = 0;
  if (isPlateProfile) {
    const halfBonePx = estimateFragmentHalfWidthPx(frag.polygon, frag.initialCentroid, fragAxis);
    lateralOffsetPx = -halfBonePx;
  }

  const targetWorldCentroid = {
    x: imp.x + uImp.x * alongProj + nImp.x * lateralOffsetPx,
    y: imp.y + uImp.y * alongProj + nImp.y * lateralOffsetPx
  };

  frag.tx = targetWorldCentroid.x - frag.initialCentroid.x;
  frag.ty = targetWorldCentroid.y - frag.initialCentroid.y;
  frag.maskOriginal = true;

  // 5. Seleccionar el fragmento reducido para permitir ajuste fino longitudinal o ±1°
  if (fragmentManager) {
    fragmentManager.selectedId = frag.id;
    fragmentManager._syncToolbar();
    fragmentManager.onChange();
  }

  const shiftPx = distance(frag.initialCentroid, targetWorldCentroid);
  const shiftText =
    calibration && calibration.isCalibrated()
      ? calibration.formatPx(shiftPx)
      : `${Math.round(shiftPx)} px`;
  const rotDeg = targetRot * DEG;
  const sign = rotDeg > 0 ? '+' : '';

  const message = `Reducción al implante aplicada (Δθ: ${sign}${rotDeg.toFixed(1)}° · Δd: ${shiftText}). Puede afinar longitud o rotación arriba.`;
  return {
    ok: true,
    message,
    angleDeg: rotDeg,
    shiftPx
  };
}
