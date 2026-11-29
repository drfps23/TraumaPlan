/**
 * TraumaPlan — Módulo Anatómico: Cadera y Pelvis
 * Incluye: NSA Femoral, LCEA (Wiberg), Índice de Tönnis, TAD (Baumgaertner),
 * Ángulo de Pauwels, Offset Femoral y Discrepancia de Longitud (LLD).
 * Cálculos invariantes a lateralidad (izq/der), cuadros abreviados y referencias bibliográficas.
 */

import {
  DEG,
  normalize,
  midpoint,
  angleBetweenLines,
  perpendicularDistance,
  projectPointOnLine,
  evaluateClinicalRange,
  drawPoint,
  drawSegment,
  drawExtendedAxis,
  drawMeasurementBox,
  getStatusColor
} from '../core/geometry.js';

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

export const hipModule = {
  id: 'hip',
  name: 'Cadera y Pelvis',
  tools: [
    /* ============================================================
       1. NSA — ÁNGULO CERVICODIAFISARIO FEMORAL (AP)
       ============================================================ */
    {
      id: 'hip_nsa',
      name: 'NSA (Cervicodiafisario)',
      shortName: 'NSA',
      fullName: 'Ángulo cervicodiafisario femoral (AP)',
      icon: '📐',
      pointsRequired: 4,
      requiresCalibration: false,
      pointLabels: ['CF', 'BC', 'D1', 'D2'],
      promptSteps: [
        'Paso 1/4: Marque el centro de la cabeza femoral (CF).',
        'Paso 2/4: Marque el centro de la base del cuello femoral (BC).',
        'Paso 3/4: Marque el centro proximal de la diáfisis femoral (D1).',
        'Paso 4/4: Marque el centro distal de la diáfisis femoral (D2).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="110" cy="22" r="10" stroke="#64748b" stroke-width="1.8" fill="rgba(148,163,184,0.06)"/>
          <path d="M100 26 L82 40 L74 34 L68 48 L72 84 L88 84 L90 50 L108 32" stroke="#64748b" stroke-width="1.8" fill="rgba(148,163,184,0.05)"/>
          <line x1="110" y1="22" x2="78" y2="47" stroke="#f59e0b" stroke-width="2.2"/>
          <line x1="80" y1="36" x2="80" y2="84" stroke="#38bdf8" stroke-width="1.8" stroke-dasharray="4 3"/>
          <circle cx="110" cy="22" r="3" fill="#f59e0b"/><text x="122" y="24" fill="#f59e0b" font-size="8.5">CF</text>
          <circle cx="84" cy="42" r="3" fill="#f59e0b"/><text x="92" y="47" fill="#f59e0b" font-size="8.5">BC</text>
          <circle cx="80" cy="54" r="3" fill="#38bdf8"/><text x="52" y="56" fill="#38bdf8" font-size="8.5">D1</text>
          <circle cx="80" cy="78" r="3" fill="#38bdf8"/><text x="52" y="80" fill="#38bdf8" font-size="8.5">D2</text>
        </svg>
      `,
      guideText: 'Normal en adulto: 120°–135° (ideal 128°). <120° indica coxa vara; >135° indica coxa valga. Clave en reducción de fracturas intertrocantéricas y de cuello.',
      reference: 'Hoaglund FT, Low WD. Clin Orthop Relat Res. 1980;(152):10–16; Paley D. Principles of Deformity Correction, 2002.',
      calculate(points) {
        const [cf, bc, d1, d2] = points;
        // Vector cuello hacia cabeza (BC -> CF) y vector diáfisis hacia distal (D1 -> D2)
        const toHead = normalize(cf.x - bc.x, cf.y - bc.y);
        const toDistal = normalize(d2.x - d1.x, d2.y - d1.y);
        const dot = clamp(toHead.x * toDistal.x + toHead.y * toDistal.y, -1, 1);
        const value = Math.acos(dot) * DEG;

        const evalRes = evaluateClinicalRange(value, {
          min: 120,
          max: 135,
          ideal: 128,
          unit: '°',
          mildMargin: 8,
          normalLabel: '120° a 135° (ideal 128°)',
          lowText: 'Coxa vara / colapso en varo (<120°)',
          highText: 'Coxa valga / alineación en valgo (>135°)'
        });

        return {
          value,
          displayValue: `${value.toFixed(1)}°`,
          normalText: evalRes.normalText,
          deficitText: evalRes.deficitText,
          status: evalRes.status
        };
      },
      draw(ctx, engine, m) {
        const [cf, bc, d1, d2] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.2;

        drawExtendedAxis(ctx, engine, d1, d2, 45, { color, width: Math.max(1.4, lw * 0.8), dashed: true });
        drawExtendedAxis(ctx, engine, bc, cf, 28, { color, width: lw, dashed: false });

        drawPoint(ctx, engine, cf, color, 'CF');
        drawPoint(ctx, engine, bc, color, 'BC');
        drawPoint(ctx, engine, d1, color, 'D1');
        drawPoint(ctx, engine, d2, color, 'D2');

        drawMeasurementBox(ctx, engine, m, bc, {
          color,
          title: 'NSA'
        });
      }
    },

    /* ============================================================
       2. LCEA — ÁNGULO CENTRO-BORDE LATERAL DE WIBERG (AP PELVIS)
       ============================================================ */
    {
      id: 'hip_lcea',
      name: 'LCEA (Wiberg)',
      shortName: 'LCEA',
      fullName: 'Ángulo centro-borde lateral de Wiberg corregido (AP pelvis)',
      icon: '∠',
      pointsRequired: 4,
      requiresCalibration: false,
      pointLabels: ['LC', 'LI', 'CF', 'BA'],
      promptSteps: [
        'Paso 1/4: Marque la lágrima (o isquion) del lado CONTRALATERAL (LC).',
        'Paso 2/4: Marque la lágrima (o isquion) de la cadera A MEDIR (LI — horizontal pélvica).',
        'Paso 3/4: Marque el centro de la cabeza femoral (CF).',
        'Paso 4/4: Marque el borde lateral del techo acetabular / sourcil (BA).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <line x1="30" y1="68" x2="150" y2="68" stroke="#64748b" stroke-width="1.4" stroke-dasharray="4 3"/>
          <circle cx="112" cy="48" r="14" stroke="#64748b" stroke-width="1.8" fill="rgba(148,163,184,0.06)"/>
          <path d="M98 34 C108 26 124 26 130 34" stroke="#94a3b8" stroke-width="2"/>
          <line x1="112" y1="48" x2="112" y2="16" stroke="#38bdf8" stroke-width="1.7" stroke-dasharray="3 3"/>
          <line x1="112" y1="48" x2="128" y2="31" stroke="#f59e0b" stroke-width="2.2"/>
          <circle cx="52" cy="68" r="3" fill="#38bdf8"/><text x="44" y="81" fill="#38bdf8" font-size="8">LC</text>
          <circle cx="96" cy="68" r="3" fill="#38bdf8"/><text x="89" y="81" fill="#38bdf8" font-size="8">LI</text>
          <circle cx="112" cy="48" r="3" fill="#f59e0b"/><text x="92" y="52" fill="#f59e0b" font-size="8">CF</text>
          <circle cx="128" cy="31" r="3" fill="#f59e0b"/><text x="134" y="32" fill="#f59e0b" font-size="8">BA</text>
        </svg>
      `,
      guideText: 'Normal: 25°–40° (ideal 32°). <20° indica displasia acetabular; 20°–25° limítrofe (borderline); >40° sugiere sobrecobertura / pinzamiento tipo pincer.',
      reference: 'Wiberg G. Acta Chir Scand. 1939; Tannast M et al. Clin Orthop Relat Res. 2015;473(4):1234–1246.',
      calculate(points) {
        const [lc, li, cf, ba] = points;
        // LC -> LI apunta hacia el lado lateral de la cadera medida (invariante a izq/der)
        const toLateral = normalize(li.x - lc.x, li.y - lc.y);
        const vecEdge = normalize(ba.x - cf.x, ba.y - cf.y);

        // Proyección sobre eje lateral = sin(LCEA), positivo si es lateral y negativo si es medial
        const sinVal = clamp(vecEdge.x * toLateral.x + vecEdge.y * toLateral.y, -1, 1);
        const value = Math.asin(sinVal) * DEG;

        // Calcular vector vertical superior perpendicular a LC-LI para dibujar la vertical de referencia
        const perpA = { x: -toLateral.y, y: toLateral.x };
        const perpB = { x: toLateral.y, y: -toLateral.x };
        const upAxis = perpA.x * vecEdge.x + perpA.y * vecEdge.y >= 0 ? perpA : perpB;

        const evalRes = evaluateClinicalRange(value, {
          min: 25,
          max: 40,
          ideal: 32,
          unit: '°',
          mildMargin: 5,
          normalLabel: '25° a 40° (ideal 32°)',
          lowText: value < 20 ? 'Displasia acetabular (<20°)' : 'Cobertura acetabular limítrofe (borderline 20°–25°)',
          highText: 'Sobrecobertura acetabular (>40° — valorar pincer)'
        });

        return {
          value,
          displayValue: `${value.toFixed(1)}°`,
          normalText: evalRes.normalText,
          deficitText: evalRes.deficitText,
          status: evalRes.status,
          upAxis
        };
      },
      draw(ctx, engine, m) {
        const [lc, li, cf, ba] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.2;
        const auxLw = Math.max(1.2, lw * 0.65);

        // Línea horizontal pélvica
        drawExtendedAxis(ctx, engine, lc, li, 35, { color: '#94a3b8', width: auxLw, dashed: true });

        // Vertical perpendicular a la pelvis pasando por CF
        const up = m.result.upAxis || { x: 0, y: -1 };
        const edgeDist = Math.max(55, Math.hypot(ba.x - cf.x, ba.y - cf.y) * 1.25);
        const topPt = { x: cf.x + up.x * edgeDist, y: cf.y + up.y * edgeDist };

        drawSegment(ctx, engine, cf, topPt, { color, width: auxLw, dashed: true });
        drawSegment(ctx, engine, cf, ba, { color, width: lw });

        drawPoint(ctx, engine, lc, '#94a3b8', 'LC');
        drawPoint(ctx, engine, li, '#94a3b8', 'LI');
        drawPoint(ctx, engine, cf, color, 'CF');
        drawPoint(ctx, engine, ba, color, 'BA');

        drawMeasurementBox(ctx, engine, m, midpoint(topPt, ba), {
          color,
          title: 'LCEA'
        });
      }
    },

    /* ============================================================
       3. ÍNDICE DE TÖNNIS — INCLINACIÓN DEL TECHO ACETABULAR (AP)
       ============================================================ */
    {
      id: 'hip_tonnis',
      name: 'Tönnis (Techo Acetabular)',
      shortName: 'Tönnis',
      fullName: 'Ángulo de Tönnis / inclinación del techo acetabular (AP pelvis)',
      icon: '⚖️',
      pointsRequired: 4,
      requiresCalibration: false,
      pointLabels: ['L1', 'L2', 'BM', 'BL'],
      promptSteps: [
        'Paso 1/4: Marque la lágrima (o isquion) izquierda (L1 — referencia horizontal).',
        'Paso 2/4: Marque la lágrima (o isquion) derecha (L2 — referencia horizontal).',
        'Paso 3/4: Marque el borde MEDIAL del techo acetabular / sourcil (BM).',
        'Paso 4/4: Marque el borde LATERAL del techo acetabular / sourcil (BL).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <line x1="28" y1="68" x2="152" y2="68" stroke="#64748b" stroke-width="1.4" stroke-dasharray="4 3"/>
          <line x1="88" y1="38" x2="146" y2="38" stroke="#38bdf8" stroke-width="1.4" stroke-dasharray="3 3"/>
          <line x1="94" y1="38" x2="136" y2="27" stroke="#f59e0b" stroke-width="2.2"/>
          <circle cx="52" cy="68" r="3" fill="#38bdf8"/><text x="45" y="81" fill="#38bdf8" font-size="8">L1</text>
          <circle cx="128" cy="68" r="3" fill="#38bdf8"/><text x="121" y="81" fill="#38bdf8" font-size="8">L2</text>
          <circle cx="94" cy="38" r="3" fill="#f59e0b"/><text x="72" y="40" fill="#f59e0b" font-size="8">BM</text>
          <circle cx="136" cy="27" r="3" fill="#f59e0b"/><text x="142" y="29" fill="#f59e0b" font-size="8">BL</text>
        </svg>
      `,
      guideText: 'Normal: 0° a 10° (ideal 5°). >10° indica techo oblicuo / displasia; <0° indica inclinación descendente (sobrecobertura / coxa profunda).',
      reference: 'Tönnis D. Congenital Dysplasia and Dislocation of the Hip, 1987; Clohisy JC et al. JBJS Am. 2008;90(Suppl 4):47–66.',
      calculate(points) {
        const [l1, l2, bm, bl] = points;
        const midRoof = midpoint(bm, bl);
        const proj = projectPointOnLine(midRoof, l1, l2);
        // Vector perpendicular hacia superior (de línea pélvica hacia el techo acetabular)
        const upAxis = normalize(midRoof.x - proj.x, midRoof.y - proj.y);
        const roofVec = normalize(bl.x - bm.x, bl.y - bm.y);

        const sinVal = clamp(roofVec.x * upAxis.x + roofVec.y * upAxis.y, -1, 1);
        const value = Math.asin(sinVal) * DEG;

        const evalRes = evaluateClinicalRange(value, {
          min: 0,
          max: 10,
          ideal: 5,
          unit: '°',
          mildMargin: 5,
          normalLabel: '0° a 10° (ideal 5°)',
          lowText: 'Ángulo de Tönnis negativo (<0° — valorar sobrecobertura / pincer)',
          highText: 'Inclinación acetabular aumentada (>10° — displasia)'
        });

        const sign = value > 0 ? '+' : '';
        return {
          value,
          displayValue: `${sign}${value.toFixed(1)}°`,
          normalText: evalRes.normalText,
          deficitText: evalRes.deficitText,
          status: evalRes.status
        };
      },
      draw(ctx, engine, m) {
        const [l1, l2, bm, bl] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.2;
        const auxLw = Math.max(1.2, lw * 0.65);

        // Horizontal pélvica y paralela pasando por BM
        drawExtendedAxis(ctx, engine, l1, l2, 30, { color: '#94a3b8', width: auxLw, dashed: true });
        const hDir = normalize(l2.x - l1.x, l2.y - l1.y);
        const roofSpan = Math.max(55, Math.hypot(bl.x - bm.x, bl.y - bm.y) * 1.2);
        const sideSign = (bl.x - bm.x) * hDir.x + (bl.y - bm.y) * hDir.y >= 0 ? 1 : -1;
        const parEnd = {
          x: bm.x + hDir.x * sideSign * roofSpan,
          y: bm.y + hDir.y * sideSign * roofSpan
        };

        drawSegment(ctx, engine, bm, parEnd, { color, width: auxLw, dashed: true });
        drawSegment(ctx, engine, bm, bl, { color, width: lw });

        drawPoint(ctx, engine, l1, '#94a3b8', 'L1');
        drawPoint(ctx, engine, l2, '#94a3b8', 'L2');
        drawPoint(ctx, engine, bm, color, 'BM');
        drawPoint(ctx, engine, bl, color, 'BL');

        drawMeasurementBox(ctx, engine, m, midpoint(bm, bl), {
          color,
          title: 'Tönnis'
        });
      }
    },

    /* ============================================================
       4. TAD — DISTANCIA PUNTA-ÁPEX DE BAUMGAERTNER (CALIBRADO mm)
       ============================================================ */
    {
      id: 'hip_tad',
      name: 'TAD (Punta–Ápex, mm)',
      shortName: 'TAD',
      fullName: 'Distancia Punta–Ápex en tornillo/lámina cefálica (Baumgaertner)',
      icon: '🎯',
      pointsRequired: 2,
      requiresCalibration: true,
      pointLabels: ['Punta', 'Ápex'],
      promptSteps: [
        'Paso 1/2: Marque la PUNTA del tornillo cefálico o lámina helicoidal.',
        'Paso 2/2: Marque el ÁPEX de la cabeza femoral (intersección eje cuello–hueso subcondral).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="114" cy="36" r="22" stroke="#64748b" stroke-width="1.8" fill="rgba(148,163,184,0.06)"/>
          <line x1="48" y1="68" x2="108" y2="39" stroke="#38bdf8" stroke-width="5" stroke-linecap="round"/>
          <line x1="108" y1="39" x2="133" y2="27" stroke="#f59e0b" stroke-width="2.4"/>
          <circle cx="108" cy="39" r="3.5" fill="#f59e0b"/><text x="78" y="34" fill="#f59e0b" font-size="8.5">Punta</text>
          <circle cx="133" cy="27" r="3.5" fill="#10b981"/><text x="139" y="29" fill="#10b981" font-size="8.5">Ápex</text>
        </svg>
      `,
      guideText: 'Mide el componente de TAD en esta proyección (AP o Lateral). Objetivo total (TAD AP + TAD Lat) < 25 mm (≤12.5 mm por vista) para minimizar riesgo de cut-out.',
      reference: 'Baumgaertner MR, Curtin SL, Lindskog DM et al. JBJS Am. 1995;77(7):1058–1064.',
      calculate(points, calibration) {
        const [tip, apex] = points;
        const mm = calibration.getDistanceMm(tip, apex);

        const evalRes = evaluateClinicalRange(mm, {
          min: 0,
          max: 12.5,
          ideal: 10,
          unit: ' mm',
          mildMargin: 5,
          normalLabel: '≤ 12.5 mm / vista (AP+Lat < 25 mm)',
          lowText: 'Posición subcondral estrecha (verificar no perforación articular)',
          highText: 'Componente TAD elevado (sumar AP + Lat; >25 mm aumenta riesgo de cut-out)'
        });

        return {
          value: mm,
          displayValue: `${mm.toFixed(1)} mm`,
          normalText: evalRes.normalText,
          deficitText: `Vista única: ${mm.toFixed(1)} mm · ${evalRes.deficitText}`,
          status: evalRes.status
        };
      },
      draw(ctx, engine, m) {
        const [tip, apex] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.4;

        drawSegment(ctx, engine, tip, apex, { color, width: lw });
        drawPoint(ctx, engine, tip, color, 'Punta');
        drawPoint(ctx, engine, apex, color, 'Ápex');

        drawMeasurementBox(ctx, engine, m, midpoint(tip, apex), {
          color,
          title: 'TAD'
        });
      }
    },

    /* ============================================================
       5. ÁNGULO DE PAUWELS — FRACTURA DE CUELLO FEMORAL (AP)
       ============================================================ */
    {
      id: 'hip_pauwels',
      name: 'Pauwels (Cuello Femoral)',
      shortName: 'Pauwels',
      fullName: 'Ángulo de Pauwels — verticalidad del trazo de fractura cervical (AP)',
      icon: '⚡',
      pointsRequired: 4,
      requiresCalibration: false,
      pointLabels: ['H1', 'H2', 'F1', 'F2'],
      promptSteps: [
        'Paso 1/4: Marque referencia horizontal pélvica izquierda (H1 — lágrima/isquion).',
        'Paso 2/4: Marque referencia horizontal pélvica derecha (H2).',
        'Paso 3/4: Marque el extremo SUPERIOR del trazo de fractura cervical (F1).',
        'Paso 4/4: Marque el extremo INFERIOR del trazo de fractura cervical (F2).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <line x1="28" y1="70" x2="152" y2="70" stroke="#64748b" stroke-width="1.5" stroke-dasharray="4 3"/>
          <circle cx="114" cy="26" r="11" stroke="#64748b" stroke-width="1.8" fill="rgba(148,163,184,0.06)"/>
          <path d="M103 31 L84 44 L76 76" stroke="#64748b" stroke-width="1.8"/>
          <line x1="100" y1="22" x2="88" y2="56" stroke="#ef4444" stroke-width="2.4"/>
          <circle cx="100" cy="22" r="3" fill="#ef4444"/><text x="80" y="20" fill="#ef4444" font-size="8.5">F1</text>
          <circle cx="88" cy="56" r="3" fill="#ef4444"/><text x="95" y="59" fill="#ef4444" font-size="8.5">F2</text>
        </svg>
      `,
      guideText: 'Tipo I (<30°): compresión favorable. Tipo II (30°–50°): inestabilidad intermedia. Tipo III (>50°): alto cizallamiento vertical y riesgo de fallo.',
      reference: 'Pauwels F. Der Schenkelhalsbruch, 1935; Bartoníček J. J Orthop Trauma. 2001;15(5):358–360.',
      calculate(points) {
        const [h1, h2, f1, f2] = points;
        const { acute } = angleBetweenLines(h1, h2, f1, f2);

        let typeLabel = 'Tipo I';
        let status = 'normal';
        let deficitText = 'Pauwels Tipo I (<30°): fuerzas predominantemente compresivas, mayor estabilidad.';

        if (acute > 50) {
          typeLabel = 'Tipo III';
          status = 'severe';
          deficitText = 'Pauwels Tipo III (>50°): alto cizallamiento vertical y riesgo de varo/pseudoartrosis (valorar fijación angular estable).';
        } else if (acute >= 30) {
          typeLabel = 'Tipo II';
          status = 'mild';
          deficitText = 'Pauwels Tipo II (30°–50°): componente de cizallamiento moderado.';
        }

        return {
          value: acute,
          displayValue: `${acute.toFixed(1)}° (${typeLabel})`,
          normalText: 'I <30° · II 30°–50° · III >50°',
          deficitText,
          status
        };
      },
      draw(ctx, engine, m) {
        const [h1, h2, f1, f2] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.2;
        const auxLw = Math.max(1.2, lw * 0.65);

        drawExtendedAxis(ctx, engine, h1, h2, 30, { color: '#94a3b8', width: auxLw, dashed: true });
        drawExtendedAxis(ctx, engine, f1, f2, 24, { color, width: lw, dashed: false });

        drawPoint(ctx, engine, h1, '#94a3b8', 'H1');
        drawPoint(ctx, engine, h2, '#94a3b8', 'H2');
        drawPoint(ctx, engine, f1, color, 'F1');
        drawPoint(ctx, engine, f2, color, 'F2');

        drawMeasurementBox(ctx, engine, m, midpoint(f1, f2), {
          color,
          title: 'Pauwels'
        });
      }
    },

    /* ============================================================
       6. OFFSET FEMORAL (AP — CALIBRADO mm)
       ============================================================ */
    {
      id: 'hip_femoral_offset',
      name: 'Offset Femoral (mm)',
      shortName: 'Offset',
      fullName: 'Offset femoral — distancia perpendicular cabeza al eje diafisario (mm)',
      icon: '↔️',
      pointsRequired: 3,
      requiresCalibration: true,
      pointLabels: ['D1', 'D2', 'CF'],
      promptSteps: [
        'Paso 1/3: Marque el centro proximal de la diáfisis femoral (D1).',
        'Paso 2/3: Marque el centro distal de la diáfisis femoral (D2).',
        'Paso 3/3: Marque el centro de rotación de la cabeza femoral (CF).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="118" cy="28" r="11" stroke="#64748b" stroke-width="1.8" fill="rgba(148,163,184,0.06)"/>
          <line x1="76" y1="14" x2="76" y2="82" stroke="#38bdf8" stroke-width="1.8" stroke-dasharray="4 3"/>
          <line x1="76" y1="28" x2="118" y2="28" stroke="#10b981" stroke-width="2.4"/>
          <circle cx="76" cy="48" r="3" fill="#38bdf8"/><text x="52" y="51" fill="#38bdf8" font-size="8.5">D1</text>
          <circle cx="76" cy="76" r="3" fill="#38bdf8"/><text x="52" y="79" fill="#38bdf8" font-size="8.5">D2</text>
          <circle cx="118" cy="28" r="3.5" fill="#10b981"/><text x="131" y="31" fill="#10b981" font-size="8.5">CF</text>
        </svg>
      `,
      guideText: 'Normal en adulto: 38–52 mm (media ~44 mm). En artroplastia de cadera se busca restaurar el offset contralateral (±5 mm) para preservar el brazo de palanca abductor.',
      reference: 'Charles MN et al. JBJS Am. 2004;86(5):1078–1088; Lecerf G et al. Orthop Traumatol Surg Res. 2009.',
      calculate(points, calibration) {
        const [d1, d2, cf] = points;
        const { distance: pxDist, projection } = perpendicularDistance(cf, d1, d2);
        const mm = calibration.pxToMm(pxDist);

        const evalRes = evaluateClinicalRange(mm, {
          min: 38,
          max: 52,
          ideal: 44,
          unit: ' mm',
          mildMargin: 6,
          normalLabel: '38 a 52 mm (media 44 mm)',
          lowText: 'Offset femoral disminuido (valorar riesgo de inestabilidad / debilidad abductora)',
          highText: 'Offset femoral aumentado (comparar con cadera contralateral)'
        });

        return {
          value: mm,
          displayValue: `${mm.toFixed(1)} mm`,
          normalText: evalRes.normalText,
          deficitText: evalRes.deficitText,
          status: evalRes.status,
          projection
        };
      },
      draw(ctx, engine, m) {
        const [d1, d2, cf] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.2;
        const proj = m.result.projection || perpendicularDistance(cf, d1, d2).projection;

        drawExtendedAxis(ctx, engine, d1, d2, 40, { color, width: Math.max(1.4, lw * 0.8), dashed: true });
        drawSegment(ctx, engine, proj, cf, { color, width: lw + 0.4 });

        drawPoint(ctx, engine, d1, color, 'D1');
        drawPoint(ctx, engine, d2, color, 'D2');
        drawPoint(ctx, engine, cf, color, 'CF');

        drawMeasurementBox(ctx, engine, m, midpoint(proj, cf), {
          color,
          title: 'Offset'
        });
      }
    },

    /* ============================================================
       7. LLD — DISCREPANCIA DE LONGITUD DE MIEMBROS (AP PELVIS, mm)
       ============================================================ */
    {
      id: 'hip_lld',
      name: 'LLD (Discrepancia Longitud)',
      shortName: 'LLD',
      fullName: 'Discrepancia de longitud de miembros respecto a línea interlágrima (mm)',
      icon: '↕️',
      pointsRequired: 4,
      requiresCalibration: true,
      pointLabels: ['L1', 'L2', 'TM1', 'TM2'],
      promptSteps: [
        'Paso 1/4: Marque la lágrima (o borde inferior isquiático) del lado 1 (L1).',
        'Paso 2/4: Marque la lágrima (o borde inferior isquiático) del lado 2 (L2).',
        'Paso 3/4: Marque el punto más prominente del trocánter menor del lado 1 (TM1).',
        'Paso 4/4: Marque el punto más prominente del trocánter menor del lado 2 (TM2).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <line x1="20" y1="30" x2="160" y2="30" stroke="#38bdf8" stroke-width="1.8" stroke-dasharray="4 3"/>
          <line x1="48" y1="30" x2="48" y2="66" stroke="#10b981" stroke-width="2.2"/>
          <line x1="132" y1="30" x2="132" y2="56" stroke="#f59e0b" stroke-width="2.2"/>
          <circle cx="64" cy="30" r="3" fill="#38bdf8"/><text x="58" y="22" fill="#38bdf8" font-size="8">L1</text>
          <circle cx="116" cy="30" r="3" fill="#38bdf8"/><text x="110" y="22" fill="#38bdf8" font-size="8">L2</text>
          <circle cx="48" cy="66" r="3" fill="#10b981"/><text x="26" y="79" fill="#10b981" font-size="8">TM1</text>
          <circle cx="132" cy="56" r="3" fill="#f59e0b"/><text x="122" y="70" fill="#f59e0b" font-size="8">TM2</text>
        </svg>
      `,
      guideText: 'Diferencia vertical entre ambos trocánteres menores respecto a la línea interlágrima (o interisquiática). Clínicamente bien tolerada ≤10 mm.',
      reference: 'Woolson ST et al. J Arthroplasty. 1999;14(2):159–164; Meermans G et al. Bone Joint J. 2011.',
      calculate(points, calibration) {
        const [l1, l2, tm1, tm2] = points;
        const p1 = perpendicularDistance(tm1, l1, l2);
        const p2 = perpendicularDistance(tm2, l1, l2);
        const mm1 = calibration.pxToMm(p1.distance);
        const mm2 = calibration.pxToMm(p2.distance);
        const diff = Math.abs(mm1 - mm2);

        const evalRes = evaluateClinicalRange(diff, {
          min: 0,
          max: 10,
          ideal: 0,
          unit: ' mm',
          mildMargin: 5,
          normalLabel: '≤ 10.0 mm (simetría ideal < 5 mm)',
          lowText: 'Miembros simétricos',
          highText: 'Discrepancia de longitud significativa (>10 mm)'
        });

        const detail =
          diff < 0.5
            ? 'Ambos lados prácticamente simétricos.'
            : mm1 > mm2
            ? `Lado 1 (${mm1.toFixed(1)} mm) más largo que Lado 2 (${mm2.toFixed(1)} mm).`
            : `Lado 2 (${mm2.toFixed(1)} mm) más largo que Lado 1 (${mm1.toFixed(1)} mm).`;

        return {
          value: diff,
          displayValue: `${diff.toFixed(1)} mm`,
          normalText: evalRes.normalText,
          deficitText: `${detail} ${evalRes.deficitText}`,
          status: evalRes.status,
          proj1: p1.projection,
          proj2: p2.projection
        };
      },
      draw(ctx, engine, m) {
        const [l1, l2, tm1, tm2] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.2;
        const proj1 = m.result.proj1 || projectPointOnLine(tm1, l1, l2);
        const proj2 = m.result.proj2 || projectPointOnLine(tm2, l1, l2);

        drawExtendedAxis(ctx, engine, l1, l2, 45, { color: '#94a3b8', width: Math.max(1.3, lw * 0.7), dashed: true });
        drawSegment(ctx, engine, proj1, tm1, { color, width: lw });
        drawSegment(ctx, engine, proj2, tm2, { color, width: lw });

        drawPoint(ctx, engine, l1, '#94a3b8', 'L1');
        drawPoint(ctx, engine, l2, '#94a3b8', 'L2');
        drawPoint(ctx, engine, tm1, color, 'TM1');
        drawPoint(ctx, engine, tm2, color, 'TM2');

        drawMeasurementBox(ctx, engine, m, midpoint(l1, l2), {
          color,
          title: 'LLD'
        });
      }
    }
  ]
};
