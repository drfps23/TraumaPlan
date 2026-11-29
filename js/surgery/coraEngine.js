/**
 * TraumaPlan — Motor Quirúrgico 1: CORA y Osteotomías de Apertura / Cierre
 * Basado en los principios de corrección de deformidades de Dror Paley:
 * - Intersección de ejes proximal y distal (CORA)
 * - Magnitud de angulación (α) y Línea Bisectriz Transversa (tBL)
 * - Altura geométrica exacta de base de cuña: h = 2 · W · sin(α / 2)
 * - Evaluación automática de Regla 1 vs. Regla 2 de Paley (traslación secundaria)
 */

import {
  RAD,
  normalize,
  distance,
  midpoint,
  angleBetweenLines,
  lineIntersection,
  perpendicularDistance,
  drawPoint,
  drawSegment,
  drawExtendedAxis,
  drawMeasurementBox,
  drawLabelPill
} from '../core/geometry.js';

/* ============================================================
   UTILIDADES GEOMÉTRICAS DE CORA Y CUÑA
   ============================================================ */

function rotateVector(vx, vy, angleRad) {
  const cos = Math.cos(angleRad);
  const sin = Math.sin(angleRad);
  return {
    x: vx * cos - vy * sin,
    y: vx * sin + vy * cos
  };
}

/**
 * Calcula CORA, ángulo de deformidad (α) y vector unitario de la
 * Línea Bisectriz Transversa (tBL) de Paley a partir de 4 puntos de ejes.
 */
function computeCoraCore(p1, p2, d1, d2) {
  const cora = lineIntersection(p1, p2, d1, d2);
  const { acute } = angleBetweenLines(p1, p2, d1, d2);

  let v1 = normalize(p2.x - p1.x, p2.y - p1.y);
  let v2 = normalize(d2.x - d1.x, d2.y - d1.y);

  // Alinear ambos vectores en el mismo sentido longitudinal para obtener la bisectriz real
  if (v1.x * v2.x + v1.y * v2.y < 0) {
    v2 = { x: -v2.x, y: -v2.y };
  }

  const longBis = normalize(v1.x + v2.x, v1.y + v2.y);
  const transBis = { x: -longBis.y, y: longBis.x };

  return {
    cora,
    alphaDeg: acute,
    alphaRad: acute * RAD,
    longBis,
    transBis
  };
}

/**
 * Cálculo completo de CORA + Cuña de Osteotomía (Apertura o Cierre).
 */
function calculateOsteotomy(points, calibration, mode = 'opening') {
  const [p1, p2, d1, d2, hinge, cortex] = points;
  const core = computeCoraCore(p1, p2, d1, d2);
  const { cora, alphaDeg, alphaRad, transBis } = core;

  const widthPx = distance(hinge, cortex);
  const halfAngle = alphaRad / 2;

  // Base geométrica exacta de la cuña al rotar el segmento distal α° sobre la bisagra
  const wedgeBasePx = 2 * widthPx * Math.sin(halfAngle);

  // Vértices de la cuña centrados en el eje de osteotomía (hinge -> cortex)
  const wx = cortex.x - hinge.x;
  const wy = cortex.y - hinge.y;
  const vA = rotateVector(wx, wy, -halfAngle);
  const vB = rotateVector(wx, wy, halfAngle);
  const wedgePtA = { x: hinge.x + vA.x, y: hinge.y + vA.y };
  const wedgePtB = { x: hinge.x + vB.x, y: hinge.y + vB.y };

  // Evaluación de Regla 1 vs Regla 2 de Paley (distancia del CORA al plano de osteotomía)
  let coraOffsetPx = 0;
  let secondaryTransPx = 0;
  if (cora && widthPx > 1e-4) {
    coraOffsetPx = perpendicularDistance(cora, hinge, cortex).distance;
    secondaryTransPx = 2 * coraOffsetPx * Math.sin(halfAngle);
  }

  const isCalib = Boolean(calibration && calibration.isCalibrated());
  const modeLabel = mode === 'opening' ? 'Apertura' : 'Cierre';

  if (isCalib) {
    const widthMm = calibration.pxToMm(widthPx);
    const wedgeMm = calibration.pxToMm(wedgeBasePx);
    const offsetMm = calibration.pxToMm(coraOffsetPx);
    const transMm = calibration.pxToMm(secondaryTransPx);

    const ruleText =
      !cora || alphaDeg < 1
        ? 'Ejes prácticamente alineados (sin deformidad angular significativa).'
        : offsetMm <= 5
        ? `Nivel en CORA (Regla 1 de Paley): corrección pura sin traslación secundaria.`
        : `Corte a ${offsetMm.toFixed(1)} mm del CORA (Regla 2 de Paley): induce ~${transMm.toFixed(1)} mm de traslación secundaria.`;

    const status = alphaDeg < 2 ? 'normal' : offsetMm <= 5 ? 'info' : 'mild';

    return {
      value: alphaDeg,
      wedgeMm,
      widthMm,
      offsetMm,
      transMm,
      displayValue: `${alphaDeg.toFixed(1)}° · ${wedgeMm.toFixed(1)} mm`,
      normalText: `Cuña ${modeLabel} (Ancho óseo ${widthMm.toFixed(1)} mm)`,
      deficitText: ruleText,
      status,
      mode,
      cora,
      transBis,
      wedgePtA,
      wedgePtB,
      isCalibrated: true
    };
  }

  // Sin calibración: mostrar grados de corrección y evaluación relativa de Paley
  const relOffset = widthPx > 1e-4 ? coraOffsetPx / widthPx : 0;
  const ruleText =
    !cora || alphaDeg < 1
      ? 'Ejes prácticamente alineados.'
      : relOffset <= 0.18
      ? 'Nivel sobre CORA (Regla 1 de Paley). Calibre en mm para obtener altura exacta de la cuña.'
      : 'Corte desplazado del CORA (Regla 2 de Paley: requiere traslación). Calibre en mm para altura de cuña.';

  return {
    value: alphaDeg,
    wedgeMm: null,
    widthMm: null,
    displayValue: `${alphaDeg.toFixed(1)}° (sin mm)`,
    normalText: `Cuña ${modeLabel} · Calibre para mm`,
    deficitText: ruleText,
    status: relOffset <= 0.18 ? 'info' : 'mild',
    mode,
    cora,
    transBis,
    wedgePtA,
    wedgePtB,
    isCalibrated: false
  };
}

/**
 * Renderiza ejes proximal/distal, punto CORA, línea bisectriz transversa (tBL)
 * y la cuña geométrica traslúcida (apertura en verde / cierre en ámbar).
 */
function drawOsteotomyOverlay(ctx, engine, m, mode = 'opening') {
  const [p1, p2, d1, d2, hinge, cortex] = m.points;
  const r = m.result || {};
  const color = m.color || (mode === 'opening' ? '#10b981' : '#f59e0b');
  const lw = m.lineWidth || 2.2;
  const auxLw = Math.max(1.3, lw * 0.7);
  const cora = r.cora;

  // 1. Ejes proximal y distal extendidos hacia el CORA
  const refSpan = Math.max(distance(p1, p2), distance(d1, d2), 80);
  if (cora && distance(cora, midpoint(p2, d1)) < refSpan * 4) {
    drawSegment(ctx, engine, p1, cora, { color, width: auxLw, dashed: true });
    drawSegment(ctx, engine, d2, cora, { color, width: auxLw, dashed: true });
  } else {
    drawExtendedAxis(ctx, engine, p1, p2, 55, { color, width: auxLw, dashed: true });
    drawExtendedAxis(ctx, engine, d1, d2, 55, { color, width: auxLw, dashed: true });
  }

  // 2. Punto CORA y Línea Bisectriz Transversa de Paley (tBL)
  if (cora && r.transBis && distance(cora, midpoint(hinge, cortex)) < refSpan * 5) {
    const tLen = Math.max(distance(hinge, cortex) * 1.15, 65);
    const tA = { x: cora.x - r.transBis.x * tLen, y: cora.y - r.transBis.y * tLen };
    const tB = { x: cora.x + r.transBis.x * tLen, y: cora.y + r.transBis.y * tLen };

    drawSegment(ctx, engine, tA, tB, { color: '#38bdf8', width: 1.4, dashed: true });

    // Marca de mira en CORA
    const sCora = engine.imageToScreen(cora.x, cora.y);
    ctx.save();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(sCora.x, sCora.y, 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(sCora.x, sCora.y, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = '800 10.5px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText('CORA', sCora.x + 10, sCora.y - 8);
    ctx.restore();
  }

  // 3. Cuña de Osteotomía (triángulo traslúcido desde la bisagra hacia la cortical)
  if (r.wedgePtA && r.wedgePtB) {
    const sH = engine.imageToScreen(hinge.x, hinge.y);
    const sA = engine.imageToScreen(r.wedgePtA.x, r.wedgePtA.y);
    const sB = engine.imageToScreen(r.wedgePtB.x, r.wedgePtB.y);

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(sH.x, sH.y);
    ctx.lineTo(sA.x, sA.y);
    ctx.lineTo(sB.x, sB.y);
    ctx.closePath();

    ctx.fillStyle =
      mode === 'opening'
        ? 'rgba(16, 185, 129, 0.26)'
        : 'rgba(245, 158, 11, 0.28)';
    ctx.fill();
    ctx.restore();

    // Bordes del corte de osteotomía
    drawSegment(ctx, engine, hinge, r.wedgePtA, { color, width: lw });
    drawSegment(ctx, engine, hinge, r.wedgePtB, { color, width: lw });

    // Línea de base de la cuña (apertura o resección)
    drawSegment(ctx, engine, r.wedgePtA, r.wedgePtB, {
      color: mode === 'opening' ? '#34d399' : '#fbbf24',
      width: lw + 0.6,
      dashed: mode === 'opening'
    });
  }

  // Línea central de planificación (Bisagra -> Cortical)
  drawSegment(ctx, engine, hinge, cortex, { color: '#94a3b8', width: 1.1, dashed: true });

  // 4. Nodos editables
  drawPoint(ctx, engine, p1, color, 'P1');
  drawPoint(ctx, engine, p2, color, 'P2');
  drawPoint(ctx, engine, d1, color, 'D1');
  drawPoint(ctx, engine, d2, color, 'D2');
  drawPoint(ctx, engine, hinge, '#ffffff', 'Bis.', 5.2);
  drawPoint(ctx, engine, cortex, color, 'Cort.');

  // 5. Cuadro movible de resultado (sigla arriba / grados + mm abajo)
  const defaultTitle = mode === 'opening' ? 'CORA Apertura' : 'CORA Cierre';
  drawMeasurementBox(ctx, engine, m, cortex, {
    color,
    title: defaultTitle
  });
}

/**
 * Vista previa en vivo mientras el cirujano marca los 6 puntos:
 * tras el punto 4 ya proyecta el CORA y el ángulo α en pantalla.
 */
function drawOsteotomyDraft(ctx, engine, pts, hoverPt, previewColor) {
  const labels = ['P1', 'P2', 'D1', 'D2', 'Bis.', 'Cort.'];

  if (pts.length >= 2) {
    drawSegment(ctx, engine, pts[0], pts[1], { color: previewColor, width: 1.8, dashed: true });
  } else if (pts.length === 1 && hoverPt) {
    drawSegment(ctx, engine, pts[0], hoverPt, { color: previewColor, width: 1.4, dashed: true });
  }

  if (pts.length >= 4) {
    drawSegment(ctx, engine, pts[2], pts[3], { color: previewColor, width: 1.8, dashed: true });

    // Previsualizar CORA y bisectriz en vivo a partir del 4to punto
    const core = computeCoraCore(pts[0], pts[1], pts[2], pts[3]);
    if (core.cora) {
      drawSegment(ctx, engine, pts[0], core.cora, { color: previewColor, width: 1.2, dashed: true });
      drawSegment(ctx, engine, pts[3], core.cora, { color: previewColor, width: 1.2, dashed: true });
      drawPoint(ctx, engine, core.cora, '#38bdf8', 'CORA', 5);
      drawLabelPill(ctx, engine, core.cora, `CORA: ${core.alphaDeg.toFixed(1)}°`, '#38bdf8', -20);
    }
  } else if (pts.length === 3 && hoverPt) {
    drawSegment(ctx, engine, pts[2], hoverPt, { color: previewColor, width: 1.4, dashed: true });
  }

  if (pts.length === 5 && hoverPt) {
    drawSegment(ctx, engine, pts[4], hoverPt, { color: '#10b981', width: 2, dashed: true });
  }

  pts.forEach((pt, idx) => {
    drawPoint(ctx, engine, pt, idx === 4 ? '#ffffff' : previewColor, labels[idx] || `P${idx + 1}`);
  });
}

/* ============================================================
   EXPORTACIÓN DE HERRAMIENTAS QUIRÚRGICAS CORA / OSTEOTOMÍA
   ============================================================ */
export const coraTools = [
  {
    id: 'surgery_cora_opening',
    name: 'CORA · Osteotomía de Apertura',
    shortName: 'CORA Apertura',
    fullName: 'Localización de CORA y cálculo de cuña de apertura (Opening Wedge)',
    icon: '📐',
    isSurgical: true,
    pointsRequired: 6,
    requiresCalibration: false,
    pointLabels: ['P1', 'P2', 'D1', 'D2', 'Bis.', 'Cort.'],
    promptSteps: [
      'Paso 1/6 (Eje Proximal): Marque el centro proximal del hueso/segmento proximal (P1).',
      'Paso 2/6 (Eje Proximal): Marque el centro distal del eje proximal hacia la deformidad (P2).',
      'Paso 3/6 (Eje Distal): Marque el centro proximal del eje distal cerca de la deformidad (D1).',
      'Paso 4/6 (Eje Distal): Marque el centro distal del eje distal (D2) — calcula CORA.',
      'Paso 5/6 (Bisagra): Marque la cortical intacta que actuará como BISAGRA de la osteotomía.',
      'Paso 6/6 (Corte): Marque la cortical opuesta donde se ABRIRÁ la cuña.'
    ],
    guideSvg: `
      <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
        <line x1="78" y1="8" x2="88" y2="54" stroke="#38bdf8" stroke-width="1.6" stroke-dasharray="4 3"/>
        <line x1="88" y1="42" x2="108" y2="82" stroke="#38bdf8" stroke-width="1.6" stroke-dasharray="4 3"/>
        <circle cx="88" cy="45" r="4.5" stroke="#38bdf8" stroke-width="1.6"/>
        <text x="96" y="42" fill="#38bdf8" font-size="8.5" font-weight="700">CORA</text>
        <polygon points="108,46 66,38 66,54" fill="rgba(16,185,129,0.32)" stroke="#10b981" stroke-width="1.8"/>
        <circle cx="108" cy="46" r="3.5" fill="#ffffff" stroke="#10b981" stroke-width="1.5"/>
        <text x="114" y="49" fill="#f8fafc" font-size="8.5">Bisagra</text>
        <text x="20" y="50" fill="#34d399" font-size="8.5">Apertura (mm)</text>
      </svg>
    `,
    guideText: 'Traza ejes proximal y distal para hallar el CORA y la bisectriz de Paley (tBL), luego marca bisagra y cortical de apertura para calcular la altura exacta de la cuña (h = 2·W·sin(α/2)).',
    reference: 'Paley D. Principles of Deformity Correction. Springer, 2002; Hernigou P et al. JBJS Am. 1987;69(3):332–354.',
    calculate(points, calibration) {
      return calculateOsteotomy(points, calibration, 'opening');
    },
    draw(ctx, engine, m) {
      drawOsteotomyOverlay(ctx, engine, m, 'opening');
    },
    drawDraft(ctx, engine, pts, hoverPt, color) {
      drawOsteotomyDraft(ctx, engine, pts, hoverPt, color);
    }
  },
  {
    id: 'surgery_cora_closing',
    name: 'CORA · Osteotomía de Cierre',
    shortName: 'CORA Cierre',
    fullName: 'Localización de CORA y cuña de sustracción/cierre (Closing Wedge)',
    icon: '📐',
    isSurgical: true,
    pointsRequired: 6,
    requiresCalibration: false,
    pointLabels: ['P1', 'P2', 'D1', 'D2', 'Bis.', 'Cort.'],
    promptSteps: [
      'Paso 1/6 (Eje Proximal): Marque el centro proximal del hueso/segmento proximal (P1).',
      'Paso 2/6 (Eje Proximal): Marque el centro distal del eje proximal hacia la deformidad (P2).',
      'Paso 3/6 (Eje Distal): Marque el centro proximal del eje distal cerca de la deformidad (D1).',
      'Paso 4/6 (Eje Distal): Marque el centro distal del eje distal (D2) — calcula CORA.',
      'Paso 5/6 (Bisagra): Marque la cortical intacta que actuará como BISAGRA del cierre.',
      'Paso 6/6 (Resección): Marque la cortical convexa donde se RESECARÁ la cuña ósea.'
    ],
    guideSvg: `
      <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
        <line x1="78" y1="8" x2="88" y2="54" stroke="#38bdf8" stroke-width="1.6" stroke-dasharray="4 3"/>
        <line x1="88" y1="42" x2="108" y2="82" stroke="#38bdf8" stroke-width="1.6" stroke-dasharray="4 3"/>
        <circle cx="88" cy="45" r="4.5" stroke="#38bdf8" stroke-width="1.6"/>
        <text x="96" y="42" fill="#38bdf8" font-size="8.5" font-weight="700">CORA</text>
        <polygon points="66,46 112,37 112,55" fill="rgba(245,158,11,0.34)" stroke="#f59e0b" stroke-width="1.8"/>
        <circle cx="66" cy="46" r="3.5" fill="#ffffff" stroke="#f59e0b" stroke-width="1.5"/>
        <text x="26" y="49" fill="#f8fafc" font-size="8.5">Bisagra</text>
        <text x="116" y="50" fill="#fbbf24" font-size="8.5">Cierre (mm)</text>
      </svg>
    `,
    guideText: 'Calcula el CORA, la bisectriz transversa de Paley y la base exacta en milímetros de la cuña ósea a resecar para osteotomía de sustracción/cierre.',
    reference: 'Paley D. Principles of Deformity Correction. Springer, 2002; Coventry MB. JBJS Am. 1985;67(7):1136–1140.',
    calculate(points, calibration) {
      return calculateOsteotomy(points, calibration, 'closing');
    },
    draw(ctx, engine, m) {
      drawOsteotomyOverlay(ctx, engine, m, 'closing');
    },
    drawDraft(ctx, engine, pts, hoverPt, color) {
      drawOsteotomyDraft(ctx, engine, pts, hoverPt, color);
    }
  }
];
