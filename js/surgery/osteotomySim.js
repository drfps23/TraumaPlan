/**
 * TraumaPlan — Simulación Visual de Osteotomía de Apertura / Cierre (osteotomySim.js)
 * Genera automáticamente un segmento distal recortado y rotado exactamente α° sobre
 * la bisagra cortical a partir de una medición CORA, alineando los ejes proximal y distal.
 */

import { DEG, normalize, distance, midpoint } from '../core/geometry.js';

function rotateVec(v, rad) {
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  return {
    x: v.x * c - v.y * s,
    y: v.x * s + v.y * c
  };
}

function computeCentroid(poly) {
  if (!poly.length) return { x: 0, y: 0 };
  let sx = 0;
  let sy = 0;
  for (const p of poly) {
    sx += p.x;
    sy += p.y;
  }
  return { x: sx / poly.length, y: sy / poly.length };
}

/**
 * Recorte Sutherland-Hodgman de un polígono (incluso no convexo)
 * contra el rectángulo de la imagen [0, imgW] x [0, imgH].
 */
function clipPolygonToRect(poly, imgW, imgH) {
  const edges = [
    { inside: (p) => p.x >= 0, intersect: (a, b) => intersectVertical(a, b, 0) },
    { inside: (p) => p.x <= imgW, intersect: (a, b) => intersectVertical(a, b, imgW) },
    { inside: (p) => p.y >= 0, intersect: (a, b) => intersectHorizontal(a, b, 0) },
    { inside: (p) => p.y <= imgH, intersect: (a, b) => intersectHorizontal(a, b, imgH) }
  ];

  let output = poly;
  for (const edge of edges) {
    const input = output;
    output = [];
    if (input.length === 0) break;

    let prev = input[input.length - 1];
    let prevIn = edge.inside(prev);

    for (const curr of input) {
      const currIn = edge.inside(curr);
      if (currIn) {
        if (!prevIn) output.push(edge.intersect(prev, curr));
        output.push(curr);
      } else if (prevIn) {
        output.push(edge.intersect(prev, curr));
      }
      prev = curr;
      prevIn = currIn;
    }
  }
  return output;
}

function intersectVertical(a, b, xEdge) {
  const dx = b.x - a.x;
  const t = Math.abs(dx) < 1e-9 ? 0 : (xEdge - a.x) / dx;
  return { x: xEdge, y: a.y + t * (b.y - a.y) };
}

function intersectHorizontal(a, b, yEdge) {
  const dy = b.y - a.y;
  const t = Math.abs(dy) < 1e-9 ? 0 : (yEdge - a.y) / dy;
  return { x: a.x + t * (b.x - a.x), y: yEdge };
}

/**
 * Busca la última medición CORA (Apertura o Cierre) trazada en la radiografía.
 */
export function findLatestCoraMeasurement(measurements) {
  if (!Array.isArray(measurements)) return null;
  for (let i = measurements.length - 1; i >= 0; i--) {
    const m = measurements[i];
    if (
      m?.tool?.id === 'surgery_cora_opening' ||
      m?.tool?.id === 'surgery_cora_closing'
    ) {
      return m;
    }
  }
  return null;
}

/**
 * Construye y activa la simulación visual de osteotomía a partir de una medición CORA.
 * Devuelve { ok, message, fragment } para que app.js notifique al usuario.
 */
export function simulateOsteotomyFromCora(coraMeasurement, engine, fragmentManager) {
  if (!coraMeasurement || !coraMeasurement.points || coraMeasurement.points.length < 6) {
    return {
      ok: false,
      message: 'Primero trace una medición CORA · Apertura o CORA · Cierre para simular la osteotomía.'
    };
  }

  const img = engine?.image || engine?.img;
  if (!img) {
    return { ok: false, message: 'Cargue una radiografía local para simular la osteotomía.' };
  }

  const [p1, p2, d1, d2, hinge, cortex] = coraMeasurement.points;
  const boneW = distance(hinge, cortex);
  if (boneW < 4) {
    return { ok: false, message: 'Separe ligeramente los puntos Bisagra y Cortical para definir el corte.' };
  }

  // 1. Alinear ambos ejes estrictamente en sentido proximal -> distal
  const midP = midpoint(p1, p2);
  const midD = midpoint(d1, d2);
  const proxToDist = { x: midD.x - midP.x, y: midD.y - midP.y };

  let vP = normalize(p2.x - p1.x, p2.y - p1.y);
  if (vP.x * proxToDist.x + vP.y * proxToDist.y < 0) {
    vP = { x: -vP.x, y: -vP.y };
  }

  let vD = normalize(d2.x - d1.x, d2.y - d1.y);
  if (vD.x * proxToDist.x + vD.y * proxToDist.y < 0) {
    vD = { x: -vD.x, y: -vD.y };
  }

  // 2. Giro firmado exacto que alinea vD paralelo a vP
  const cross = vD.x * vP.y - vD.y * vP.x;
  const dot = vD.x * vP.x + vD.y * vP.y;
  const deltaRad = Math.atan2(cross, dot);
  const alphaDeg = Math.abs(deltaRad * DEG);

  if (alphaDeg < 0.3) {
    return {
      ok: false,
      message: 'Los ejes proximal y distal ya están prácticamente alineados (<0.3°).'
    };
  }

  // 3. Evaluar si el giro sobre esta bisagra abre o cierra la cuña en la cortical marcada
  const uCut = normalize(cortex.x - hinge.x, cortex.y - hinge.y);
  const rotCut = rotateVec(uCut, deltaRad);
  const deltaOnDistAxis = (rotCut.x - uCut.x) * vD.x + (rotCut.y - uCut.y) * vD.y;
  const physicalMode = deltaOnDistAxis >= 0 ? 'opening' : 'closing';

  // 4. Construir polígono del corredor distal (evita cortar la extremidad contralateral)
  const hingeMargin = Math.max(boneW * 0.95, 28);
  const cortexMargin = Math.max(boneW * 1.95, 48);
  const farDist = Math.hypot(img.width, img.height) * 1.2;

  const pHingeSide = {
    x: hinge.x - uCut.x * hingeMargin,
    y: hinge.y - uCut.y * hingeMargin
  };

  // En cierre (closing), el borde distal del corte se retrae exactamente -deltaRad
  // para resecar la cuña ósea y que al rotar +deltaRad cierre a tope contra el corte proximal.
  const uDistCut = physicalMode === 'closing' ? rotateVec(uCut, -deltaRad) : uCut;
  const pCortexSide = {
    x: hinge.x + uDistCut.x * cortexMargin,
    y: hinge.y + uDistCut.y * cortexMargin
  };

  const pBotCortex = {
    x: pCortexSide.x + vD.x * farDist,
    y: pCortexSide.y + vD.y * farDist
  };
  const pBotHinge = {
    x: pHingeSide.x + vD.x * farDist,
    y: pHingeSide.y + vD.y * farDist
  };

  const rawPoly = [pHingeSide, { x: hinge.x, y: hinge.y }, pCortexSide, pBotCortex, pBotHinge];
  const clippedPoly = clipPolygonToRect(rawPoly, img.width, img.height);

  if (clippedPoly.length < 3) {
    return {
      ok: false,
      message: 'No se pudo generar el recorte distal dentro de los límites de la radiografía.'
    };
  }

  // 5. Reemplazar simulación previa del mismo CORA si ya existía
  const existingIdx = fragmentManager.fragments.findIndex(
    (f) => f.sourceCoraId === coraMeasurement.id
  );
  if (existingIdx >= 0) {
    fragmentManager.fragments.splice(existingIdx, 1);
  }

  const centroid = computeCentroid(clippedPoly);
  const modeLabel = physicalMode === 'opening' ? 'Apertura' : 'Cierre';
  const wedgeTxt =
    coraMeasurement.result?.wedgeMm != null
      ? ` · Cuña ${coraMeasurement.result.wedgeMm.toFixed(1)} mm`
      : '';

  const frag = {
    id: fragmentManager.nextId++,
    name: `Osteotomía ${modeLabel} (${alphaDeg.toFixed(1)}°)`,
    sourceCoraId: coraMeasurement.id,
    polygon: clippedPoly,
    initialCentroid: { ...centroid },
    pivotLocal: { x: hinge.x, y: hinge.y },
    tx: 0,
    ty: 0,
    rotation: deltaRad,
    opacity: 0.96,
    maskOriginal: true
  };

  fragmentManager.cancelCutting();
  fragmentManager.fragments.push(frag);
  fragmentManager.selectedId = frag.id;
  fragmentManager._syncToolbar();

  const statusMsg = `Osteotomía de ${modeLabel} simulada (${alphaDeg.toFixed(1)}°${wedgeTxt}). Puede afinar ±1°, usar Transp. o colocar una placa encima.`;
  fragmentManager.onStatus(statusMsg);
  fragmentManager.onChange();

  return { ok: true, message: statusMsg, fragment: frag };
}
