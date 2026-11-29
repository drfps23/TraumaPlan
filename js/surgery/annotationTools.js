/**
 * TraumaPlan — Herramientas de Anotación Quirúrgica y Diámetro Medular (annotationTools.js)
 * Todas las herramientas son 100% editables (vértices arrastrables, cuadros movibles,
 * personalización de texto, color, grosor y tamaño de fuente por clic derecho o pulsación larga):
 * - Diámetro de Canal Endomedular (Istmo) con referencia geométrica de calibre de clavo
 * - Línea de Corte / Osteotomía Libre (longitud calibrada + ángulo)
 * - Flecha Quirúrgica con texto editable
 * - Nota / Etiqueta Libre sobre radiografía con línea guía
 */

import {
  distance,
  midpoint,
  drawPoint,
  drawSegment,
  drawMeasurementBox
} from '../core/geometry.js';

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

function drawArrowheadScreen(ctx, fromScr, toScr, color, size = 12) {
  const angle = Math.atan2(toScr.y - fromScr.y, toScr.x - fromScr.x);
  const spread = Math.PI / 6.5;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(toScr.x, toScr.y);
  ctx.lineTo(
    toScr.x - size * Math.cos(angle - spread),
    toScr.y - size * Math.sin(angle - spread)
  );
  ctx.lineTo(
    toScr.x - size * Math.cos(angle + spread),
    toScr.y - size * Math.sin(angle + spread)
  );
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = '#090d14';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}

function drawCalloutBox(ctx, engine, m, defaultScreenPos, anchorScreenPos, fallbackText) {
  const text = (m.customName || '').trim() || fallbackText;
  const color = m.color || '#38bdf8';
  const fontSize = Math.max(10, Math.min(24, m.fontSize || 12));

  let cx = defaultScreenPos.x;
  let cy = defaultScreenPos.y;
  if (m.labelPos) {
    const customScr = engine.imageToScreen(m.labelPos.x, m.labelPos.y);
    cx = customScr.x;
    cy = customScr.y;
  }

  ctx.save();
  ctx.font = `700 ${fontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
  const textW = ctx.measureText(text).width;
  const padX = 11;
  const padY = 6;
  const bw = Math.max(54, textW + padX * 2 + 5);
  const bh = fontSize + padY * 2;
  const bx = cx - bw / 2;
  const by = cy - bh / 2;

  // Línea guía discreta si el cuadro está separado del punto de anclaje
  if (anchorScreenPos && Math.hypot(cx - anchorScreenPos.x, cy - anchorScreenPos.y) > 18) {
    ctx.beginPath();
    ctx.moveTo(anchorScreenPos.x, anchorScreenPos.y);
    ctx.lineTo(cx, cy);
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.65;
    ctx.lineWidth = 1.25;
    ctx.setLineDash([4, 3]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
  }

  drawRoundedRect(ctx, bx, by, bw, bh, 7);
  ctx.fillStyle = 'rgba(9, 13, 20, 0.92)';
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Barra de acento izquierda
  drawRoundedRect(ctx, bx + 2, by + 3, 3.5, bh - 6, 2);
  ctx.fillStyle = color;
  ctx.fill();

  ctx.fillStyle = '#f8fafc';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, bx + padX + 4, cy + 0.5);
  ctx.restore();

  // Exponer caja para arrastre libre y detección de clic derecho / pulsación larga
  m._labelBox = { x: bx, y: by, w: bw, h: bh };
}

/* ============================================================
   1. DIÁMETRO DE CANAL ENDOMEDULAR (ISTMO)
   ============================================================ */
const canalDiameterTool = {
  id: 'surg_canal_diameter',
  name: 'Diámetro de Canal (Istmo)',
  shortName: 'Canal Medular',
  fullName: 'Diámetro del canal endomedular en el istmo (cortical a cortical interna)',
  icon: '↔',
  isSurgical: true,
  isAnnotation: false,
  pointsRequired: 2,
  requiresCalibration: true,
  pointLabels: ['C1', 'C2'],
  promptSteps: [
    'Paso 1/2: Marque la cortical interna (endostio) de un borde en el istmo más estrecho.',
    'Paso 2/2: Marque la cortical interna opuesta perpendicular al eje diafisario.'
  ],
  guideSvg: `
    <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M62 8 L66 82 M118 8 L114 82" stroke="#64748b" stroke-width="3"/>
      <path d="M72 8 L75 82 M108 8 L105 82" stroke="#cbd5e1" stroke-width="1.4" stroke-dasharray="3 2"/>
      <line x1="74" y1="45" x2="106" y2="45" stroke="#10b981" stroke-width="2.4"/>
      <line x1="74" y1="36" x2="74" y2="54" stroke="#10b981" stroke-width="2"/>
      <line x1="106" y1="36" x2="106" y2="54" stroke="#10b981" stroke-width="2"/>
      <text x="58" y="25" fill="#10b981" font-size="9.5" font-weight="700">Ø Istmo Endostal</text>
    </svg>
  `,
  guideText: 'Mida de endostio a endostio en el segmento más estrecho (istmo) para estimar el calibre del clavo endomedular.',
  calculate(points, calibration) {
    const [p1, p2] = points;
    const mm = calibration.getDistanceMm(p1, p2);
    const isCm = calibration.getUnit() === 'cm';
    const minUnreamed = Math.max(6, Math.floor(mm - 1.5));
    const maxUnreamed = Math.max(7, Math.floor(mm - 0.5));
    const reamedRef = Math.max(8, Math.round(mm + 0.5));

    return {
      value: mm,
      displayValue: isCm ? `Ø ${(mm / 10).toFixed(2)} cm` : `Ø ${mm.toFixed(1)} mm`,
      normalText: 'Medición endostal (istmo)',
      deficitText:
        mm >= 7
          ? `Ref. geométrica clavo: Ø${minUnreamed}–${maxUnreamed} (sin fresar) · Ø${reamedRef} (fresado)`
          : 'Canal estrecho (< 7) — verificar magnificación o calibre pediátrico/antebrazo',
      status: 'info'
    };
  },
  drawDraft(ctx, engine, pts, hoverPt, color) {
    const p1 = pts[0];
    if (hoverPt) {
      drawSegment(ctx, engine, p1, hoverPt, { color, width: 2, dashed: true });
    }
    drawPoint(ctx, engine, p1, color, 'C1');
  },
  draw(ctx, engine, m) {
    const [p1, p2] = m.points;
    const color = m.color || '#10b981';
    const lw = m.lineWidth || 2.2;

    const s1 = engine.imageToScreen(p1.x, p1.y);
    const s2 = engine.imageToScreen(p2.x, p2.y);
    const dx = s2.x - s1.x;
    const dy = s2.y - s1.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const tick = 11;

    // Trazado tipo calibrador endostal (línea + topes perpendiculares corticales)
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(s1.x, s1.y);
    ctx.lineTo(s2.x, s2.y);
    // Tope cortical C1
    ctx.moveTo(s1.x - nx * tick, s1.y - ny * tick);
    ctx.lineTo(s1.x + nx * tick, s1.y + ny * tick);
    // Tope cortical C2
    ctx.moveTo(s2.x - nx * tick, s2.y - ny * tick);
    ctx.lineTo(s2.x + nx * tick, s2.y + ny * tick);
    ctx.stroke();
    ctx.restore();

    if (len > 26) {
      drawArrowheadScreen(ctx, s2, s1, color, 8);
      drawArrowheadScreen(ctx, s1, s2, color, 8);
    }

    drawPoint(ctx, engine, p1, color, 'C1');
    drawPoint(ctx, engine, p2, color, 'C2');

    drawMeasurementBox(ctx, engine, m, midpoint(p1, p2), {
      color,
      title: 'Canal Medular'
    });
  }
};

/* ============================================================
   2. LÍNEA DE CORTE / OSTEOTOMÍA LIBRE
   ============================================================ */
const osteotomyLineTool = {
  id: 'surg_osteotomy_line',
  name: 'Línea de Corte / Osteotomía',
  shortName: 'Corte Óseo',
  fullName: 'Plano libre de corte u osteotomía quirúrgica (2 pts)',
  icon: '✂',
  isSurgical: true,
  isAnnotation: true,
  pointsRequired: 2,
  requiresCalibration: false,
  pointLabels: ['O1', 'O2'],
  promptSteps: [
    'Paso 1/2: Marque la cortical de entrada de la sierra / osteotomía (O1).',
    'Paso 2/2: Marque la cortical de salida o punto final del corte (O2).'
  ],
  guideSvg: `
    <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
      <line x1="36" y1="62" x2="144" y2="28" stroke="#f59e0b" stroke-width="2.6" stroke-dasharray="7 4"/>
      <circle cx="36" cy="62" r="3.8" fill="#f59e0b"/>
      <circle cx="144" cy="28" r="3.8" fill="#f59e0b"/>
      <text x="54" y="24" fill="#fbbf24" font-size="9.5" font-weight="700">Plano de Osteotomía</text>
    </svg>
  `,
  guideText: 'Traza un plano libre de corte (osteotomía de cuello femoral, trocánter, cuña o resección) con longitud e inclinación.',
  calculate(points, calibration) {
    const [p1, p2] = points;
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    let angleDeg = Math.abs((Math.atan2(dy, dx) * 180) / Math.PI);
    if (angleDeg > 90) angleDeg = 180 - angleDeg;

    if (calibration && calibration.isCalibrated()) {
      const mm = calibration.getDistanceMm(p1, p2);
      const isCm = calibration.getUnit() === 'cm';
      return {
        value: mm,
        displayValue: isCm ? `${(mm / 10).toFixed(2)} cm` : `${mm.toFixed(1)} mm`,
        normalText: 'Plano de corte libre',
        deficitText: `Inclinación horizontal: ${angleDeg.toFixed(1)}°`,
        status: 'info'
      };
    }

    const px = distance(p1, p2);
    return {
      value: angleDeg,
      displayValue: `${angleDeg.toFixed(1)}°`,
      normalText: 'Plano de corte libre',
      deficitText: `Trazo: ${Math.round(px)} px (calibre la Rx para ver longitud real)`,
      status: 'info'
    };
  },
  drawDraft(ctx, engine, pts, hoverPt, color) {
    const p1 = pts[0];
    if (hoverPt) {
      drawSegment(ctx, engine, p1, hoverPt, { color, width: 2.2, dashed: true });
    }
    drawPoint(ctx, engine, p1, color, 'O1');
  },
  draw(ctx, engine, m) {
    const [p1, p2] = m.points;
    const color = m.color || '#f59e0b';
    const lw = m.lineWidth || 2.4;

    const s1 = engine.imageToScreen(p1.x, p1.y);
    const s2 = engine.imageToScreen(p2.x, p2.y);
    const dx = s2.x - s1.x;
    const dy = s2.y - s1.y;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    const nx = -uy;
    const ny = ux;

    // Línea de corte quirúrgica discontinua con marcas de dirección de sierra
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = lw;
    ctx.setLineDash([9, 5]);
    ctx.beginPath();
    ctx.moveTo(s1.x - ux * 12, s1.y - uy * 12);
    ctx.lineTo(s2.x + ux * 12, s2.y + uy * 12);
    ctx.stroke();
    ctx.setLineDash([]);

    // Pequeños marcadores de entrada y salida de corte
    ctx.lineWidth = Math.max(1.5, lw * 0.8);
    ctx.beginPath();
    ctx.moveTo(s1.x - nx * 7, s1.y - ny * 7);
    ctx.lineTo(s1.x + nx * 7, s1.y + ny * 7);
    ctx.moveTo(s2.x - nx * 7, s2.y - ny * 7);
    ctx.lineTo(s2.x + nx * 7, s2.y + ny * 7);
    ctx.stroke();
    ctx.restore();

    drawPoint(ctx, engine, p1, color, 'O1');
    drawPoint(ctx, engine, p2, color, 'O2');

    drawMeasurementBox(ctx, engine, m, midpoint(p1, p2), {
      color,
      title: 'Corte Óseo'
    });
  }
};

/* ============================================================
   3. FLECHA QUIRÚRGICA CON TEXTO EDITABLE
   ============================================================ */
const surgicalArrowTool = {
  id: 'surg_arrow',
  name: 'Flecha Quirúrgica + Texto',
  shortName: 'Flecha',
  fullName: 'Flecha de señalización anatómica con etiqueta editable (2 pts)',
  icon: '➔',
  isSurgical: true,
  isAnnotation: true,
  openStyleOnCreate: true,
  pointsRequired: 2,
  requiresCalibration: false,
  pointLabels: ['Origen', 'Punta'],
  promptSteps: [
    'Paso 1/2: Marque el origen de la flecha (donde irá el texto).',
    'Paso 2/2: Marque el punto exacto que desea señalar (punta de la flecha).'
  ],
  guideSvg: `
    <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="16" y="22" width="66" height="22" rx="5" fill="#0f172a" stroke="#38bdf8" stroke-width="1.5"/>
      <text x="24" y="37" fill="#f8fafc" font-size="9.5" font-weight="700">Fragmento</text>
      <line x1="84" y1="36" x2="146" y2="62" stroke="#38bdf8" stroke-width="2.4"/>
      <polygon points="154,65 140,66 146,55" fill="#38bdf8"/>
    </svg>
  `,
  guideText: 'Señale fragmentos clave, puntos de entrada de clavo o abordajes. Al terminar podrá escribir el texto y cambiar color o grosor.',
  calculate() {
    return {
      value: null,
      displayValue: 'Anotación',
      normalText: 'Señalización quirúrgica',
      deficitText: 'Clic derecho o mantenga pulsado para cambiar texto, color y tamaño',
      status: 'info'
    };
  },
  drawDraft(ctx, engine, pts, hoverPt, color) {
    const p1 = pts[0];
    if (hoverPt) {
      const s1 = engine.imageToScreen(p1.x, p1.y);
      const s2 = engine.imageToScreen(hoverPt.x, hoverPt.y);
      drawSegment(ctx, engine, p1, hoverPt, { color, width: 2.2, dashed: false });
      if (Math.hypot(s2.x - s1.x, s2.y - s1.y) > 10) {
        drawArrowheadScreen(ctx, s1, s2, color, 12);
      }
    }
    drawPoint(ctx, engine, p1, color, '');
  },
  draw(ctx, engine, m) {
    const [p1, p2] = m.points;
    const color = m.color || '#38bdf8';
    const lw = m.lineWidth || 2.4;

    const s1 = engine.imageToScreen(p1.x, p1.y);
    const s2 = engine.imageToScreen(p2.x, p2.y);
    const dx = s2.x - s1.x;
    const dy = s2.y - s1.y;
    const len = Math.hypot(dx, dy) || 1;
    const headSize = Math.max(10, lw * 4.5);

    const endX = len > headSize ? s2.x - (dx / len) * (headSize * 0.75) : s2.x;
    const endY = len > headSize ? s2.y - (dy / len) * (headSize * 0.75) : s2.y;

    // Halo oscuro sutil para legibilidad sobre hueso brillante
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(s1.x, s1.y);
    ctx.lineTo(endX, endY);
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.lineWidth = lw + 2;
    ctx.lineCap = 'round';
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(s1.x, s1.y);
    ctx.lineTo(endX, endY);
    ctx.strokeStyle = color;
    ctx.lineWidth = lw;
    ctx.stroke();
    ctx.restore();

    if (len > 8) {
      drawArrowheadScreen(ctx, s1, s2, color, headSize);
    }

    // Punto discreto en el origen (arrastrable)
    ctx.save();
    ctx.beginPath();
    ctx.arc(s1.x, s1.y, 4, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = '#090d14';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();

    const defaultBoxPos = {
      x: s1.x - (dx / len) * 26,
      y: s1.y - (dy / len) * 20 - 14
    };
    drawCalloutBox(ctx, engine, m, defaultBoxPos, s1, 'Señalización');
  }
};

/* ============================================================
   4. NOTA / ETIQUETA LIBRE SOBRE LA RADIOGRAFÍA
   ============================================================ */
const surgicalNoteTool = {
  id: 'surg_text_note',
  name: 'Nota / Etiqueta Libre',
  shortName: 'Nota',
  fullName: 'Etiqueta de texto libre sobre la radiografía (1 pt)',
  icon: '🏷️',
  isSurgical: true,
  isAnnotation: true,
  openStyleOnCreate: true,
  pointsRequired: 1,
  requiresCalibration: false,
  pointLabels: ['Nota'],
  promptSteps: [
    'Paso 1/1: Toque el lugar de la radiografía donde desea colocar la nota quirúrgica.'
  ],
  guideSvg: `
    <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="26" y="20" width="128" height="28" rx="6" fill="#0f172a" stroke="#a855f7" stroke-width="1.7"/>
      <rect x="30" y="24" width="4" height="20" rx="2" fill="#a855f7"/>
      <text x="42" y="38" fill="#f8fafc" font-size="10" font-weight="700">Abordaje lateral</text>
      <line x1="90" y1="48" x2="90" y2="70" stroke="#a855f7" stroke-width="1.5" stroke-dasharray="3 2"/>
      <circle cx="90" cy="72" r="4" fill="#a855f7"/>
    </svg>
  `,
  guideText: 'Agregue notas breves (abordaje, paso quirúrgico o referencia). Puede arrastrar el texto libremente fuera de la placa.',
  calculate() {
    return {
      value: null,
      displayValue: 'Nota libre',
      normalText: 'Anotación quirúrgica',
      deficitText: 'Clic derecho o mantenga pulsado para editar texto, color y tamaño',
      status: 'info'
    };
  },
  draw(ctx, engine, m) {
    const [p1] = m.points;
    const color = m.color || '#a855f7';
    const s1 = engine.imageToScreen(p1.x, p1.y);

    // Pin de anclaje discreto (arrastrable)
    ctx.save();
    ctx.beginPath();
    ctx.arc(s1.x, s1.y, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = '#090d14';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();

    const defaultBoxPos = { x: s1.x, y: s1.y - 28 };
    drawCalloutBox(ctx, engine, m, defaultBoxPos, s1, 'Nota quirúrgica');
  }
};

export const annotationTools = [
  canalDiameterTool,
  osteotomyLineTool,
  surgicalArrowTool,
  surgicalNoteTool
];
