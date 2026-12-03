/**
 * TraumaPlan — Módulo Anatómico: Cadera y Pelvis (hip.js)
 * Incluye 16 mediciones clínicas estandarizadas con referencias bibliográficas:
 *  - Trauma: NSA Femoral, Pauwels, TAD (Baumgaertner), Diástasis Sínfisis Púbica (Young–Burgess)
 *  - Artroplastia (ATC): Inclinación Cotilo (Lewinnek), Offset Femoral, Offset Acetabular + Altura COR,
 *    Discrepancia de Longitud (LLD), Índice Cortical de Dorr (CCR)
 *  - Displasia, Artrosis y FAI: LCEA (Wiberg), Tönnis, Sharp, Reimers / Extrusión %, Ángulo Alfa (Nötzli),
 *    Espacio Articular de Cadera
 *  - Cadera Pediátrica: Ángulo de Southwick (Epifisiólisis / SCFE)
 * Todos los cálculos son invariantes a lateralidad (izq/der) y basculación pélvica.
 */

import {
  DEG,
  normalize,
  distance,
  midpoint,
  angle3Points,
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

function drawPerpendicularAt(ctx, engine, origin, lineP1, lineP2, halfLen = 45, color = '#94a3b8', width = 1.3) {
  const dir = normalize(lineP2.x - lineP1.x, lineP2.y - lineP1.y);
  const perp = { x: -dir.y, y: dir.x };
  const a = { x: origin.x - perp.x * halfLen, y: origin.y - perp.y * halfLen };
  const b = { x: origin.x + perp.x * halfLen, y: origin.y + perp.y * halfLen };
  drawSegment(ctx, engine, a, b, { color, width, dashed: true });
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
      guideText: 'Normal en adulto: 120°–135° (ideal 128°). <120° indica coxa vara; >135° indica coxa valga. Clave en reducción de fracturas intertrocantéricas y selección del ángulo del DHS / clavo cefalomedular.',
      reference: 'Hoaglund FT, Low WD. Clin Orthop Relat Res. 1980;(152):10–16; Paley D. Principles of Deformity Correction, 2002.',
      calculate(points) {
        const [cf, bc, d1, d2] = points;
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
      reference: 'Wiberg G. Acta Chir Scand. 1939;83(Suppl 58):1–135; Tannast M et al. Clin Orthop Relat Res. 2015;473(4):1234–1246.',
      calculate(points) {
        const [lc, li, cf, ba] = points;
        const toLateral = normalize(li.x - lc.x, li.y - lc.y);
        const vecEdge = normalize(ba.x - cf.x, ba.y - cf.y);

        const sinVal = clamp(vecEdge.x * toLateral.x + vecEdge.y * toLateral.y, -1, 1);
        const value = Math.asin(sinVal) * DEG;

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

        drawExtendedAxis(ctx, engine, lc, li, 35, { color: '#94a3b8', width: auxLw, dashed: true });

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
        'Paso 1/4: Marque la lágrima (o cartílago trirradiado) izquierda (L1 — horizontal pélvica).',
        'Paso 2/4: Marque la lágrima (o cartílago trirradiado) derecha (L2 — horizontal pélvica).',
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
      guideText: 'Normal en adulto: 0° a 10° (ideal 5°). >10° indica techo oblicuo / displasia; <0° indica inclinación descendente (sobrecobertura / coxa profunda). En lactantes con cartílago trirradiado abierto equivale al Índice Acetabular de Hilgenreiner (<30° RN, <25° 1 año, <20° >2 años).',
      reference: 'Tönnis D. Congenital Dysplasia and Dislocation of the Hip, 1987; Clohisy JC et al. JBJS Am. 2008;90(Suppl 4):47–66.',
      calculate(points) {
        const [l1, l2, bm, bl] = points;
        const midRoof = midpoint(bm, bl);
        const proj = projectPointOnLine(midRoof, l1, l2);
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
          normalLabel: '0° a 10° (adulto; ideal 5°)',
          lowText: 'Ángulo de Tönnis negativo (<0° — valorar sobrecobertura / pincer)',
          highText: 'Inclinación acetabular aumentada (>10° — displasia acetabular)'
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
       4. ÁNGULO DE SHARP — INCLINACIÓN ACETABULAR GLOBAL (AP PELVIS)
       ============================================================ */
    {
      id: 'hip_sharp_angle',
      name: 'Sharp (Ángulo Acetabular)',
      shortName: 'Sharp',
      fullName: 'Ángulo acetabular global de Sharp — línea interlágrima a borde lateral (AP)',
      icon: '∠',
      pointsRequired: 3,
      requiresCalibration: false,
      pointLabels: ['LC', 'LI', 'BL'],
      promptSteps: [
        'Paso 1/3: Marque la lágrima inferior del lado CONTRALATERAL (LC).',
        'Paso 2/3: Marque la lágrima inferior de la cadera A MEDIR (LI — vértice).',
        'Paso 3/3: Marque el borde superolateral del techo acetabular (BL).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <line x1="24" y1="68" x2="156" y2="68" stroke="#38bdf8" stroke-width="1.6" stroke-dasharray="4 3"/>
          <line x1="94" y1="68" x2="138" y2="30" stroke="#f59e0b" stroke-width="2.3"/>
          <circle cx="48" cy="68" r="3" fill="#38bdf8"/><text x="40" y="81" fill="#38bdf8" font-size="8">LC</text>
          <circle cx="94" cy="68" r="3.4" fill="#f59e0b"/><text x="88" y="81" fill="#f59e0b" font-size="8">LI</text>
          <circle cx="138" cy="30" r="3.4" fill="#f59e0b"/><text x="143" y="31" fill="#f59e0b" font-size="8">BL</text>
        </svg>
      `,
      guideText: 'Normal en adulto: 33°–38° (≤38°). 39°–42° se considera limítrofe (borderline); >42° indica displasia acetabular global. Útil incluso cuando el sourcil es poco definido o existe artrosis.',
      reference: 'Sharp IK. JBJS Br. 1961;43-B(2):268–272; Tannast M et al. Clin Orthop Relat Res. 2015;473(4):1234–1246.',
      calculate(points) {
        const [lc, li, bl] = points;
        const toLateral = normalize(li.x - lc.x, li.y - lc.y);
        const toEdge = normalize(bl.x - li.x, bl.y - li.y);
        const dot = clamp(toLateral.x * toEdge.x + toLateral.y * toEdge.y, -1, 1);
        const value = Math.acos(dot) * DEG;

        const evalRes = evaluateClinicalRange(value, {
          min: 33,
          max: 38,
          ideal: 36,
          unit: '°',
          mildMargin: 4,
          normalLabel: '33° a 38° (>42° displasia)',
          lowText: 'Ángulo de Sharp disminuido (<33° — sobrecobertura / acetábulo profundo)',
          highText: value > 42
            ? 'Displasia acetabular (>42°)'
            : 'Inclinación acetabular limítrofe (39°–42°)'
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
        const [lc, li, bl] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.2;
        const auxLw = Math.max(1.2, lw * 0.65);

        drawExtendedAxis(ctx, engine, lc, li, 65, { color: '#94a3b8', width: auxLw, dashed: true });
        drawSegment(ctx, engine, li, bl, { color, width: lw });

        drawPoint(ctx, engine, lc, '#94a3b8', 'LC');
        drawPoint(ctx, engine, li, color, 'LI');
        drawPoint(ctx, engine, bl, color, 'BL');

        drawMeasurementBox(ctx, engine, m, midpoint(li, bl), {
          color,
          title: 'Sharp'
        });
      }
    },

    /* ============================================================
       5. TAD — DISTANCIA PUNTA-ÁPEX DE BAUMGAERTNER (CALIBRADO mm)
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
      guideText: 'Mide el componente de TAD en esta proyección (AP o Lateral). Objetivo total (TAD AP + TAD Lat) <25 mm (≤12.5 mm por vista; óptimo ~15–20 mm total) para minimizar el riesgo de cut-out en DHS y clavo cefalomedular.',
      reference: 'Baumgaertner MR, Curtin SL, Lindskog DM, Keggi JM. JBJS Am. 1995;77(7):1058–1064; Kuzyk PRT et al. J Orthop Trauma. 2012.',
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
       6. ÁNGULO DE PAUWELS — FRACTURA DE CUELLO FEMORAL (AP)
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
      guideText: 'Tipo I (<30°): compresión favorable. Tipo II (30°–50°): inestabilidad intermedia. Tipo III (>50°): alto cizallamiento vertical y riesgo de fallo (indicación de DHS / FNS / placa de sostén medial).',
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
       7. INCLINACIÓN DEL COTILO PROTÉSICO — LEWINNEK (AP PELVIS)
       ============================================================ */
    {
      id: 'hip_cup_inclination',
      name: 'Inclinación Cotilo (Lewinnek)',
      shortName: 'Cotilo',
      fullName: 'Ángulo de inclinación / abducción del componente acetabular en ATC (AP pelvis)',
      icon: '🧭',
      pointsRequired: 4,
      requiresCalibration: false,
      pointLabels: ['L1', 'L2', 'CS', 'CI'],
      promptSteps: [
        'Paso 1/4: Marque la lágrima (o borde inferior isquiático) izquierda (L1 — horizontal pélvica).',
        'Paso 2/4: Marque la lágrima (o borde inferior isquiático) derecha (L2 — horizontal pélvica).',
        'Paso 3/4: Marque el borde SUPEROLATERAL de la elipse de apertura del cotilo (CS).',
        'Paso 4/4: Marque el borde INFEROMEDIAL de la elipse de apertura del cotilo (CI).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <line x1="22" y1="68" x2="158" y2="68" stroke="#94a3b8" stroke-width="1.4" stroke-dasharray="4 3"/>
          <path d="M98 48 A20 20 0 0 1 132 24" stroke="#38bdf8" stroke-width="2.2" fill="rgba(56,189,248,0.1)"/>
          <line x1="94" y1="54" x2="136" y2="20" stroke="#f59e0b" stroke-width="2.4"/>
          <circle cx="48" cy="68" r="3" fill="#94a3b8"/><text x="41" y="81" fill="#94a3b8" font-size="8">L1</text>
          <circle cx="132" cy="68" r="3" fill="#94a3b8"/><text x="125" y="81" fill="#94a3b8" font-size="8">L2</text>
          <circle cx="132" cy="24" r="3.2" fill="#f59e0b"/><text x="138" y="25" fill="#f59e0b" font-size="8">CS</text>
          <circle cx="98" cy="48" r="3.2" fill="#f59e0b"/><text x="80" y="54" fill="#f59e0b" font-size="8">CI</text>
        </svg>
      `,
      guideText: 'Zona segura de Lewinnek: 30°–50° (ideal 40° ± 5°; Callanan modificado: 30°–45°). >50° aumenta carga en borde, desgaste de polietileno y riesgo de luxación; <30° limita abducción y produce pinzamiento.',
      reference: 'Lewinnek GE, Lewis JL, Tarr R, Compere CL, Zimmerman JR. JBJS Am. 1978;60(2):217–220; Callanan MC et al. CORR. 2011;469(2):319–329.',
      calculate(points) {
        const [l1, l2, cs, ci] = points;
        const { acute } = angleBetweenLines(l1, l2, cs, ci);

        const evalRes = evaluateClinicalRange(acute, {
          min: 30,
          max: 50,
          ideal: 40,
          unit: '°',
          mildMargin: 5,
          normalLabel: '30° a 50° (Lewinnek; ideal 40°)',
          lowText: 'Cotilo horizontalizado (<30° — riesgo de pinzamiento y limitación ROM)',
          highText: 'Cotilo verticalizado (>50° — riesgo de desgaste acelerado y luxación)'
        });

        const callanan = acute >= 30 && acute <= 45 ? 'Dentro de zona Callanan (30°–45°).' : 'Fuera de zona estricta Callanan (30°–45°).';

        return {
          value: acute,
          displayValue: `${acute.toFixed(1)}°`,
          normalText: evalRes.normalText,
          deficitText: `${callanan} ${evalRes.deficitText}`,
          status: evalRes.status
        };
      },
      draw(ctx, engine, m) {
        const [l1, l2, cs, ci] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.2;
        const auxLw = Math.max(1.2, lw * 0.65);

        drawExtendedAxis(ctx, engine, l1, l2, 30, { color: '#94a3b8', width: auxLw, dashed: true });
        drawExtendedAxis(ctx, engine, ci, cs, 24, { color, width: lw, dashed: false });

        drawPoint(ctx, engine, l1, '#94a3b8', 'L1');
        drawPoint(ctx, engine, l2, '#94a3b8', 'L2');
        drawPoint(ctx, engine, cs, color, 'CS');
        drawPoint(ctx, engine, ci, color, 'CI');

        drawMeasurementBox(ctx, engine, m, midpoint(cs, ci), {
          color,
          title: 'Cotilo'
        });
      }
    },

    /* ============================================================
       8. OFFSET FEMORAL (AP — CALIBRADO mm)
       ============================================================ */
    {
      id: 'hip_femoral_offset',
      name: 'Offset Femoral (mm)',
      shortName: 'Offset Fem.',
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
      guideText: 'Normal en adulto: 38–52 mm (media ~44 mm). En artroplastia de cadera se busca restaurar el offset contralateral (±5 mm) para preservar el brazo de palanca abductor y evitar luxación o trocanteritis.',
      reference: 'Charles MN et al. JBJS Am. 2004;86(5):1078–1088; Lecerf G et al. Orthop Traumatol Surg Res. 2009;95(3):210–219.',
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
          normalLabel: '38.0 a 52.0 mm (media 44 mm)',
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
          title: 'Offset Fem.'
        });
      }
    },

    /* ============================================================
       9. OFFSET ACETABULAR Y ALTURA COR (ATC — AP PELVIS, mm)
       ============================================================ */
    {
      id: 'hip_acetabular_offset_cor',
      name: 'Offset Acetabular + COR (mm)',
      shortName: 'COR / Off.Ac.',
      fullName: 'Offset acetabular horizontal y altura vertical del centro de rotación (ATC, mm)',
      icon: '🎯',
      pointsRequired: 3,
      requiresCalibration: true,
      pointLabels: ['LC', 'LI', 'CF'],
      promptSteps: [
        'Paso 1/3: Marque la lágrima inferior del lado CONTRALATERAL (LC).',
        'Paso 2/3: Marque la lágrima inferior de la cadera A MEDIR (LI — origen de referencia).',
        'Paso 3/3: Marque el centro de rotación de la cabeza femoral o cotilo (CF).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <line x1="22" y1="68" x2="158" y2="68" stroke="#94a3b8" stroke-width="1.5" stroke-dasharray="4 3"/>
          <line x1="94" y1="68" x2="132" y2="68" stroke="#38bdf8" stroke-width="2.4"/>
          <line x1="132" y1="68" x2="132" y2="36" stroke="#10b981" stroke-width="2.4"/>
          <circle cx="48" cy="68" r="3" fill="#94a3b8"/><text x="41" y="81" fill="#94a3b8" font-size="8">LC</text>
          <circle cx="94" cy="68" r="3" fill="#38bdf8"/><text x="88" y="81" fill="#38bdf8" font-size="8">LI</text>
          <circle cx="132" cy="36" r="3.4" fill="#10b981"/><text x="138" y="38" fill="#10b981" font-size="8">CF</text>
          <text x="100" y="62" fill="#38bdf8" font-size="8">AO</text>
          <text x="136" y="55" fill="#10b981" font-size="8">COR</text>
        </svg>
      `,
      guideText: 'Mide simultáneamente el Offset Acetabular horizontal (desde la lágrima LI al COR; normal ~30–38 mm) y la Altura Vertical del COR (normal ~12–24 mm). En ATC, sume Offset Acetabular + Offset Femoral para verificar el Offset Global bilateral (±5 mm).',
      reference: 'Lecerf G et al. Orthop Traumatol Surg Res. 2009;95(3):210–219; Dastane M et al. CORR. 2011;469(2):429–436.',
      calculate(points, calibration) {
        const [lc, li, cf] = points;
        const toLat = normalize(li.x - lc.x, li.y - lc.y);
        const horizPx = (cf.x - li.x) * toLat.x + (cf.y - li.y) * toLat.y;
        const perp = perpendicularDistance(cf, lc, li);

        const aoMm = calibration.pxToMm(horizPx);
        const corMm = calibration.pxToMm(perp.distance);

        const evalRes = evaluateClinicalRange(aoMm, {
          min: 28,
          max: 40,
          ideal: 34,
          unit: ' mm',
          mildMargin: 6,
          normalLabel: 'AO 28–40 mm · Altura COR 12–24 mm',
          lowText: 'Centro de rotación medializado (compensar con vástago high-offset si aplica)',
          highText: 'Centro de rotación lateralizado (valorar sobrecarga o protrusión inversa)'
        });

        return {
          value: aoMm,
          displayValue: `AO ${aoMm.toFixed(1)} · COR ${corMm.toFixed(1)} mm`,
          normalText: evalRes.normalText,
          deficitText: `Offset Acetabular: ${aoMm.toFixed(1)} mm | Altura COR: ${corMm.toFixed(1)} mm · ${evalRes.deficitText}`,
          status: evalRes.status,
          projection: perp.projection
        };
      },
      draw(ctx, engine, m) {
        const [lc, li, cf] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.2;
        const auxLw = Math.max(1.2, lw * 0.65);
        const proj = m.result.projection || projectPointOnLine(cf, lc, li);

        drawExtendedAxis(ctx, engine, lc, li, 55, { color: '#94a3b8', width: auxLw, dashed: true });
        drawSegment(ctx, engine, li, proj, { color, width: lw + 0.3 });
        drawSegment(ctx, engine, proj, cf, { color: '#10b981', width: lw + 0.3, dashed: true });

        drawPoint(ctx, engine, lc, '#94a3b8', 'LC');
        drawPoint(ctx, engine, li, color, 'LI');
        drawPoint(ctx, engine, cf, '#10b981', 'CF');

        drawMeasurementBox(ctx, engine, m, midpoint(li, cf), {
          color,
          title: 'COR / AO'
        });
      }
    },

    /* ============================================================
       10. LLD — DISCREPANCIA DE LONGITUD DE MIEMBROS (AP PELVIS, mm)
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
      guideText: 'Diferencia vertical con signo entre ambos trocánteres menores respecto a la línea interlágrima (o interisquiática), precisa incluso ante migración proximal severa. Clínicamente bien tolerada ≤10 mm (meta ATC <5 mm).',
      reference: 'Woolson ST, Hartford JM, Sawyer A. J Arthroplasty. 1999;14(2):159–164; Meermans G et al. Bone Joint J. 2011;93-B(6):739–743.',
      calculate(points, calibration) {
        const [l1, l2, tm1, tm2] = points;
        const hDir = normalize(l2.x - l1.x, l2.y - l1.y);
        // Normal perpendicular apuntando hacia distal/inferior (+y en radiografía vertical)
        let downNormal = { x: -hDir.y, y: hDir.x };
        if (downNormal.y < 0) downNormal = { x: -downNormal.x, y: -downNormal.y };

        const proj1 = projectPointOnLine(tm1, l1, l2);
        const proj2 = projectPointOnLine(tm2, l1, l2);

        const signed1Px = (tm1.x - proj1.x) * downNormal.x + (tm1.y - proj1.y) * downNormal.y;
        const signed2Px = (tm2.x - proj2.x) * downNormal.x + (tm2.y - proj2.y) * downNormal.y;

        const mm1 = calibration.pxToMm(signed1Px);
        const mm2 = calibration.pxToMm(signed2Px);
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
          proj1,
          proj2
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
    },

    /* ============================================================
       11. ÍNDICE CORTICAL DE DORR — RELACIÓN CANAL / CALCAR (CCR, AP)
       ============================================================ */
    {
      id: 'hip_dorr_ccr',
      name: 'Índice Dorr / CCR (Vástago)',
      shortName: 'Dorr CCR',
      fullName: 'Relación canal-calcar de Dorr para selección de vástago femoral (AP)',
      icon: '🦴',
      pointsRequired: 4,
      requiresCalibration: false,
      pointLabels: ['A1', 'A2', 'B1', 'B2'],
      promptSteps: [
        'Paso 1/4: Marque la cortical ENDÓSTICA MEDIAL a nivel del trocánter menor (calcar, A1).',
        'Paso 2/4: Marque la cortical ENDÓSTICA LATERAL a nivel del trocánter menor (A2).',
        'Paso 3/4: Marque la cortical ENDÓSTICA MEDIAL en el istmo (~10 cm distal al trocánter menor, B1).',
        'Paso 4/4: Marque la cortical ENDÓSTICA LATERAL en el istmo (~10 cm distal, B2).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M70 10 L76 84 M110 10 L104 84" stroke="#64748b" stroke-width="2"/>
          <line x1="72" y1="28" x2="108" y2="28" stroke="#38bdf8" stroke-width="2.4"/>
          <line x1="76" y1="68" x2="104" y2="68" stroke="#f59e0b" stroke-width="2.4"/>
          <circle cx="72" cy="28" r="3" fill="#38bdf8"/><text x="48" y="31" fill="#38bdf8" font-size="8.5">A1</text>
          <circle cx="108" cy="28" r="3" fill="#38bdf8"/><text x="114" y="31" fill="#38bdf8" font-size="8.5">A2</text>
          <circle cx="76" cy="68" r="3" fill="#f59e0b"/><text x="52" y="71" fill="#f59e0b" font-size="8.5">B1</text>
          <circle cx="104" cy="68" r="3" fill="#f59e0b"/><text x="110" y="71" fill="#f59e0b" font-size="8.5">B2</text>
        </svg>
      `,
      guideText: 'Cociente endóstico Istmo / Calcar (sin requerir calibración). Dorr Tipo A (<0.50, copa de champán): excelente hueso, vástago no cementado. Tipo B (0.50–0.75): intermedio. Tipo C (>0.75, tubo de estufa/osteoporótico): valorar vástago cementado.',
      reference: 'Dorr LD, Faugere MC, Mackel AM, Gruen TA, Bognar B, Malluche HH. Bone. 1993;14(3):231–242.',
      calculate(points) {
        const [a1, a2, b1, b2] = points;
        const calcarW = distance(a1, a2);
        const isthmusW = distance(b1, b2);
        const ccr = calcarW > 1e-4 ? isthmusW / calcarW : 0;

        let dorrType = 'Dorr A';
        let status = 'normal';
        let deficitText = 'Dorr Tipo A (<0.50 — "champagne flute"): corticales gruesas, ideal para fijación no cementada.';

        if (ccr > 0.75) {
          dorrType = 'Dorr C';
          status = 'severe';
          deficitText = 'Dorr Tipo C (>0.75 — "stovepipe"): canal cilíndrico y corticales delgadas — favorecer vástago cementado.';
        } else if (ccr >= 0.5) {
          dorrType = 'Dorr B';
          status = 'mild';
          deficitText = 'Dorr Tipo B (0.50–0.75): pérdida ósea moderada — apto para vástago no cementado o cementado según calidad ósea.';
        }

        return {
          value: ccr,
          displayValue: `${ccr.toFixed(2)} (${dorrType})`,
          normalText: 'A <0.50 · B 0.50–0.75 · C >0.75',
          deficitText,
          status
        };
      },
      draw(ctx, engine, m) {
        const [a1, a2, b1, b2] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.2;

        drawSegment(ctx, engine, a1, a2, { color: '#38bdf8', width: lw });
        drawSegment(ctx, engine, b1, b2, { color, width: lw });

        drawPoint(ctx, engine, a1, '#38bdf8', 'A1');
        drawPoint(ctx, engine, a2, '#38bdf8', 'A2');
        drawPoint(ctx, engine, b1, color, 'B1');
        drawPoint(ctx, engine, b2, color, 'B2');

        drawMeasurementBox(ctx, engine, m, midpoint(midpoint(a1, a2), midpoint(b1, b2)), {
          color,
          title: 'Dorr CCR'
        });
      }
    },

    /* ============================================================
       12. ÁNGULO ALFA DE NÖTZLI — PINZAMIENTO CAM (DUNN / RANA)
       ============================================================ */
    {
      id: 'hip_alpha_angle',
      name: 'Ángulo Alfa (Nötzli / CAM)',
      shortName: 'Áng. Alfa',
      fullName: 'Ángulo alfa de esfericidad cabeza–cuello femoral en pinzamiento tipo CAM',
      icon: '⭕',
      pointsRequired: 3,
      requiresCalibration: false,
      pointLabels: ['Cuello', 'CF', 'CAM'],
      promptSteps: [
        'Paso 1/3: Marque el centro del punto más estrecho del cuello femoral (Cuello).',
        'Paso 2/3: Marque el CENTRO de la cabeza femoral (CF — vértice).',
        'Paso 3/3: Marque el punto anterior donde el contorno cabeza–cuello pierde su esfericidad (CAM).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="96" cy="44" r="22" stroke="#38bdf8" stroke-width="1.5" stroke-dasharray="3 3" fill="rgba(56,189,248,0.06)"/>
          <line x1="56" y1="68" x2="96" y2="44" stroke="#38bdf8" stroke-width="2"/>
          <line x1="96" y1="44" x2="77" y2="33" stroke="#ef4444" stroke-width="2.3"/>
          <circle cx="56" cy="68" r="3" fill="#38bdf8"/><text x="24" y="72" fill="#38bdf8" font-size="8.5">Cuello</text>
          <circle cx="96" cy="44" r="3.2" fill="#f59e0b"/><text x="103" y="48" fill="#f59e0b" font-size="8.5">CF</text>
          <circle cx="77" cy="33" r="3.2" fill="#ef4444"/><text x="50" y="30" fill="#ef4444" font-size="8.5">CAM</text>
        </svg>
      `,
      guideText: 'Evalúa la pérdida de concavidad anterior cabeza–cuello en proyección de Dunn (45°/90°) o axial. Normal: <55° (óptimo <50°). ≥60° define deformidad tipo CAM (riesgo de pinzamiento femoroacetabular y lesión labral).',
      reference: 'Nötzli HP et al. JBJS Br. 2002;84(4):556–560; Agricola R et al. Am J Sports Med. 2014;42(4):798–806.',
      calculate(points) {
        const [neck, cf, cam] = points;
        const alpha = angle3Points(neck, cf, cam);

        const evalRes = evaluateClinicalRange(alpha, {
          min: 25,
          max: 55,
          ideal: 42,
          unit: '°',
          mildMargin: 5,
          normalLabel: '< 55° (CAM definitivo si ≥60°)',
          lowText: 'Transición cabeza–cuello altamente esférica',
          highText: alpha >= 60
            ? 'Deformidad tipo CAM definitiva (≥60° — pinzamiento femoroacetabular)'
            : 'Ángulo alfa limítrofe (55°–59° — sospecha de CAM)'
        });

        return {
          value: alpha,
          displayValue: `${alpha.toFixed(1)}°`,
          normalText: evalRes.normalText,
          deficitText: evalRes.deficitText,
          status: evalRes.status
        };
      },
      draw(ctx, engine, m) {
        const [neck, cf, cam] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.2;

        // Círculo guía de esfericidad centrado en CF con radio CF->CAM
        const sCF = engine.imageToScreen(cf.x, cf.y);
        const sCam = engine.imageToScreen(cam.x, cam.y);
        const rScr = distance(sCF, sCam);

        ctx.save();
        ctx.beginPath();
        ctx.arc(sCF.x, sCF.y, rScr, 0, Math.PI * 2);
        ctx.strokeStyle = '#38bdf8';
        ctx.globalAlpha = 0.65;
        ctx.lineWidth = Math.max(1.3, lw * 0.65);
        ctx.setLineDash([4, 3]);
        ctx.stroke();
        ctx.restore();

        drawSegment(ctx, engine, neck, cf, { color: '#38bdf8', width: lw });
        drawSegment(ctx, engine, cf, cam, { color, width: lw });

        drawPoint(ctx, engine, neck, '#38bdf8', 'Cuello');
        drawPoint(ctx, engine, cf, color, 'CF');
        drawPoint(ctx, engine, cam, color, 'CAM');

        drawMeasurementBox(ctx, engine, m, midpoint(cf, cam), {
          color,
          title: 'Áng. Alfa'
        });
      }
    },

    /* ============================================================
       13. ÍNDICE DE MIGRACIÓN DE REIMERS / EXTRUSIÓN CEFÁLICA (AP, %)
       ============================================================ */
    {
      id: 'hip_reimers_mp',
      name: 'Reimers / Extrusión (%)',
      shortName: 'Reimers %',
      fullName: 'Porcentaje de migración / extrusión lateral de cabeza femoral (Reimers, AP)',
      icon: '📊',
      pointsRequired: 3,
      requiresCalibration: false,
      pointLabels: ['BM', 'BL', 'Perkins'],
      promptSteps: [
        'Paso 1/3: Marque el borde más MEDIAL de la cabeza femoral (BM).',
        'Paso 2/3: Marque el borde más LATERAL de la cabeza femoral (BL — ancho horizontal).',
        'Paso 3/3: Marque el borde LATERAL del techo acetabular (línea de Perkins).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="90" cy="52" r="20" stroke="#64748b" stroke-width="1.8" fill="rgba(148,163,184,0.06)"/>
          <line x1="70" y1="52" x2="110" y2="52" stroke="#38bdf8" stroke-width="2.2"/>
          <line x1="100" y1="18" x2="100" y2="78" stroke="#f59e0b" stroke-width="1.8" stroke-dasharray="4 3"/>
          <line x1="100" y1="52" x2="110" y2="52" stroke="#ef4444" stroke-width="3"/>
          <circle cx="70" cy="52" r="3" fill="#38bdf8"/><text x="46" y="55" fill="#38bdf8" font-size="8.5">BM</text>
          <circle cx="110" cy="52" r="3" fill="#ef4444"/><text x="116" y="55" fill="#ef4444" font-size="8.5">BL</text>
          <circle cx="100" cy="28" r="3" fill="#f59e0b"/><text x="106" y="28" fill="#f59e0b" font-size="8.5">Perkins</text>
        </svg>
      `,
      guideText: 'Porcentaje de la cabeza femoral descubierto por fuera de la línea de Perkins (sin requerir calibración). Normal: <25% (adultos <25%, niños <30%). 30%–33% cadera en riesgo; 33%–99% subluxación; ≥100% luxación.',
      reference: 'Reimers J. Acta Orthop Scand Suppl. 1980;184:1–100; Heyman CH, Herndon CH. JBJS Am. 1950;32-A(4):767–778.',
      calculate(points) {
        const [hm, hl, perk] = points;
        const totalPx = distance(hm, hl);
        const projPerk = projectPointOnLine(perk, hm, hl);
        const dir = normalize(hl.x - hm.x, hl.y - hm.y);
        const coveredPx = (projPerk.x - hm.x) * dir.x + (projPerk.y - hm.y) * dir.y;
        const t = totalPx > 1e-4 ? coveredPx / totalPx : 1;
        const mpPct = clamp((1 - t) * 100, 0, 120);
        const covPct = clamp(100 - mpPct, 0, 100);

        let status = 'normal';
        let deficitText = `Cobertura cefálica: ${covPct.toFixed(0)}% — cadera contenida (<30%).`;
        if (mpPct >= 100) {
          status = 'severe';
          deficitText = 'Luxación completa de cadera (MP ≥100% — cabeza totalmente lateral a Perkins).';
        } else if (mpPct >= 33) {
          status = 'severe';
          deficitText = `Subluxación de cadera (MP ≥33%; cobertura ${covPct.toFixed(0)}%) — valorar reconstrucción / osteotomía.`;
        } else if (mpPct >= 25) {
          status = 'mild';
          deficitText = `Cobertura limítrofe / cadera en riesgo (MP 25%–32%; cobertura ${covPct.toFixed(0)}%).`;
        }

        return {
          value: mpPct,
          displayValue: `${mpPct.toFixed(0)}%`,
          normalText: '< 25% (subluxación ≥33% · luxación ≥100%)',
          deficitText,
          status,
          projPerk
        };
      },
      draw(ctx, engine, m) {
        const [hm, hl, perk] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.2;
        const projPerk = m.result.projPerk || projectPointOnLine(perk, hm, hl);

        drawPerpendicularAt(ctx, engine, perk, hm, hl, 65, '#f59e0b', Math.max(1.4, lw * 0.75));
        drawSegment(ctx, engine, hm, projPerk, { color: '#38bdf8', width: lw });
        drawSegment(ctx, engine, projPerk, hl, { color, width: lw + 0.8 });

        drawPoint(ctx, engine, hm, '#38bdf8', 'BM');
        drawPoint(ctx, engine, hl, color, 'BL');
        drawPoint(ctx, engine, perk, '#f59e0b', 'Perkins');

        drawMeasurementBox(ctx, engine, m, midpoint(projPerk, hl), {
          color,
          title: 'Reimers'
        });
      }
    },

    /* ============================================================
       14. ÁNGULO DE SOUTHWICK — EPIFISIÓLISIS / SCFE (RANA / LAT)
       ============================================================ */
    {
      id: 'hip_southwick_scfe',
      name: 'Southwick (SCFE / Epifisiólisis)',
      shortName: 'Southwick',
      fullName: 'Ángulo epifisio-diafisario de Southwick en proyección de rana (SCFE)',
      icon: '📐',
      pointsRequired: 4,
      requiresCalibration: false,
      pointLabels: ['D1', 'D2', 'E1', 'E2'],
      promptSteps: [
        'Paso 1/4: Marque el centro proximal de la diáfisis femoral en proyección de rana (D1).',
        'Paso 2/4: Marque el centro distal de la diáfisis femoral (D2).',
        'Paso 3/4: Marque el borde ANTERIOR de la fisis femoral proximal (E1).',
        'Paso 4/4: Marque el borde POSTERIOR de la fisis femoral proximal (E2).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <line x1="34" y1="60" x2="122" y2="42" stroke="#38bdf8" stroke-width="1.9" stroke-dasharray="4 3"/>
          <line x1="112" y1="18" x2="132" y2="66" stroke="#f59e0b" stroke-width="2.3"/>
          <line x1="122" y1="42" x2="150" y2="30" stroke="#94a3b8" stroke-width="1.4" stroke-dasharray="3 3"/>
          <circle cx="46" cy="58" r="3" fill="#38bdf8"/><text x="36" y="72" fill="#38bdf8" font-size="8.5">D1</text>
          <circle cx="94" cy="48" r="3" fill="#38bdf8"/><text x="86" y="62" fill="#38bdf8" font-size="8.5">D2</text>
          <circle cx="112" cy="18" r="3" fill="#f59e0b"/><text x="118" y="20" fill="#f59e0b" font-size="8.5">E1</text>
          <circle cx="132" cy="66" r="3" fill="#f59e0b"/><text x="138" y="70" fill="#f59e0b" font-size="8.5">E2</text>
        </svg>
      `,
      guideText: 'Ángulo entre el eje diafisario y la perpendicular a la línea fisaria en proyección de rana (Lauenstein). Normal: ≤12°. Clasificación de deslizamiento (restar lado sano): Leve <30°, Moderado 30°–50°, Severo >50°.',
      reference: 'Southwick WO. JBJS Am. 1967;49(5):807–835; Loder RT. J Am Acad Orthop Surg. 1998;6(3):153–161.',
      calculate(points) {
        const [d1, d2, e1, e2] = points;
        const { acute } = angleBetweenLines(d1, d2, e1, e2);
        const slip = 90 - acute;

        let grade = 'Normal (≤12°)';
        let status = 'normal';
        let deficitText = 'Alineación epifisio-diafisaria normal (≤12°). Compare siempre con la cadera sana.';

        if (slip > 50) {
          grade = 'Severa (>50°)';
          status = 'severe';
          deficitText = 'SCFE Severa (>50°): alto riesgo de deformidad residual y pinzamiento — valorar osteotomía / Dunn modificado.';
        } else if (slip >= 30) {
          grade = 'Moderada (30°–50°)';
          status = 'severe';
          deficitText = 'SCFE Moderada (30°–50°): fijación in situ vs. realineación según estabilidad.';
        } else if (slip > 12) {
          grade = 'Leve (<30°)';
          status = 'mild';
          deficitText = 'SCFE Leve (13°–29°): indicación clásica de fijación percutánea in situ con tornillo canulado.';
        }

        return {
          value: slip,
          displayValue: `${slip.toFixed(1)}°`,
          normalText: '≤ 12° (Leve <30° · Mod. 30–50° · Sev. >50°)',
          deficitText: `${grade} · ${deficitText}`,
          status
        };
      },
      draw(ctx, engine, m) {
        const [d1, d2, e1, e2] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.2;
        const midE = midpoint(e1, e2);

        drawExtendedAxis(ctx, engine, d1, d2, 48, { color: '#38bdf8', width: Math.max(1.4, lw * 0.8), dashed: true });
        drawSegment(ctx, engine, e1, e2, { color, width: lw });
        drawPerpendicularAt(ctx, engine, midE, e1, e2, 46, '#94a3b8', Math.max(1.2, lw * 0.65));

        drawPoint(ctx, engine, d1, '#38bdf8', 'D1');
        drawPoint(ctx, engine, d2, '#38bdf8', 'D2');
        drawPoint(ctx, engine, e1, color, 'E1');
        drawPoint(ctx, engine, e2, color, 'E2');

        drawMeasurementBox(ctx, engine, m, midE, {
          color,
          title: 'Southwick'
        });
      }
    },

    /* ============================================================
       15. DIÁSTASIS SÍNFISIS PÚBICA — YOUNG–BURGESS (AP PELVIS, mm)
       ============================================================ */
    {
      id: 'hip_symphysis_diastasis',
      name: 'Sínfisis Púbica (Young–Burgess)',
      shortName: 'Sínfisis',
      fullName: 'Diástasis de sínfisis púbica en trauma de anillo pélvico (AP pelvis, mm)',
      icon: '🚨',
      pointsRequired: 2,
      requiresCalibration: true,
      pointLabels: ['P.Izq', 'P.Der'],
      promptSteps: [
        'Paso 1/2: Marque la cortical articular medial del pubis IZQUIERDO (P.Izq).',
        'Paso 2/2: Marque la cortical articular medial del pubis DERECHO (P.Der).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M24 34 L72 34 L72 60 L24 60" stroke="#64748b" stroke-width="2" fill="rgba(148,163,184,0.06)"/>
          <path d="M156 34 L108 34 L108 60 L156 60" stroke="#64748b" stroke-width="2" fill="rgba(148,163,184,0.06)"/>
          <line x1="72" y1="47" x2="108" y2="47" stroke="#ef4444" stroke-width="2.6"/>
          <circle cx="72" cy="47" r="3.4" fill="#ef4444"/><text x="40" y="27" fill="#ef4444" font-size="8.5">P.Izq</text>
          <circle cx="108" cy="47" r="3.4" fill="#ef4444"/><text x="112" y="27" fill="#ef4444" font-size="8.5">P.Der</text>
        </svg>
      `,
      guideText: 'Normal en adulto: ≤5 mm (≤9 mm en embarazo/postparto). En trauma pélvico (Young–Burgess): 10–25 mm = APC-I (ligamentos posteriores íntegros); >25 mm = APC-II / APC-III ("libro abierto", rotura de ligamentos sacroespinosos y SI anteriores — indicación quirúrgica).',
      reference: 'Burgess AR, Eastridge BJ, Young JW et al. J Trauma. 1990;30(7):848–856; Tile M. Fractures of the Pelvis and Acetabulum.',
      calculate(points, calibration) {
        const [p1, p2] = points;
        const mm = calibration.getDistanceMm(p1, p2);

        let status = 'normal';
        let ybClass = 'Normal (≤5 mm)';
        let deficitText = 'Sínfisis púbica sin diástasis patológica.';

        if (mm > 25) {
          status = 'severe';
          ybClass = 'APC-II / III (>25 mm)';
          deficitText = 'Diástasis >25 mm ("libro abierto"): rotura de ligamentos del piso pélvico y SI anteriores — inestabilidad rotacional/global, fijación quirúrgica indicada.';
        } else if (mm > 10) {
          status = 'mild';
          ybClass = 'APC-I (10–25 mm)';
          deficitText = 'Diástasis 10–25 mm (APC-I): generalmente estable (valorar radiografía de estrés / TC de sacroilíacas).';
        } else if (mm > 5) {
          status = 'mild';
          ybClass = 'Limítrofe (5–10 mm)';
          deficitText = 'Ensanchamiento discreto (5–10 mm): correlacionar con clínica, embarazo o compresión AP leve.';
        }

        return {
          value: mm,
          displayValue: `${mm.toFixed(1)} mm`,
          normalText: '≤ 5.0 mm (APC-II si >25 mm)',
          deficitText: `${ybClass} · ${deficitText}`,
          status
        };
      },
      draw(ctx, engine, m) {
        const [p1, p2] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.4;

        drawSegment(ctx, engine, p1, p2, { color, width: lw });
        drawPoint(ctx, engine, p1, color, 'P.Izq');
        drawPoint(ctx, engine, p2, color, 'P.Der');

        drawMeasurementBox(ctx, engine, m, midpoint(p1, p2), {
          color,
          title: 'Sínfisis'
        });
      }
    },

    /* ============================================================
       16. ESPACIO ARTICULAR DE CADERA — COXARTROSIS (AP, mm)
       ============================================================ */
    {
      id: 'hip_joint_space',
      name: 'Espacio Articular Cadera (mm)',
      shortName: 'Esp. Cadera',
      fullName: 'Espacio articular coxofemoral mínimo en zona de carga (AP pelvis, mm)',
      icon: '🔍',
      pointsRequired: 2,
      requiresCalibration: true,
      pointLabels: ['Techo', 'Cabeza'],
      promptSteps: [
        'Paso 1/2: Marque la cortical subcondral del techo acetabular en la zona de menor espacio (Techo).',
        'Paso 2/2: Marque la cortical subcondral enfrentada de la cabeza femoral (Cabeza).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M56 34 C72 18 108 18 124 34" stroke="#64748b" stroke-width="2.2" stroke-linecap="round"/>
          <path d="M62 66 C62 34 118 34 118 66" stroke="#64748b" stroke-width="2" fill="rgba(148,163,184,0.06)"/>
          <line x1="90" y1="22" x2="90" y2="41" stroke="#10b981" stroke-width="2.4"/>
          <circle cx="90" cy="22" r="3.2" fill="#38bdf8"/><text x="98" y="21" fill="#38bdf8" font-size="8.5">Techo</text>
          <circle cx="90" cy="41" r="3.2" fill="#10b981"/><text x="98" y="45" fill="#10b981" font-size="8.5">Cabeza</text>
        </svg>
      `,
      guideText: 'Normal en zona de carga superolateral: 3.0–5.0 mm (media 4.0 mm). <2.5 mm indica estrechamiento articular significativo; ≤2.0 mm (y especialmente <1.5 mm) sugiere coxartrosis avanzada (Tönnis 2–3).',
      reference: 'Lanyon P, Muir K, Doherty S, Doherty M. Ann Rheum Dis. 2003;62(1):77–81; Tönnis D. 1987.',
      calculate(points, calibration) {
        const [p1, p2] = points;
        const mm = calibration.getDistanceMm(p1, p2);

        const evalRes = evaluateClinicalRange(mm, {
          min: 3.0,
          max: 5.5,
          ideal: 4.0,
          unit: ' mm',
          mildMargin: 1.0,
          normalLabel: '3.0 a 5.5 mm (ideal 4.0 mm)',
          lowText: mm <= 2.0
            ? 'Pinzamiento articular severo (≤2.0 mm — coxartrosis avanzada)'
            : 'Estrechamiento articular moderado (2.1–2.9 mm — coxartrosis incipiente)',
          highText: 'Espacio articular aumentado (valorar derrame / subluxación)'
        });

        return {
          value: mm,
          displayValue: `${mm.toFixed(1)} mm`,
          normalText: evalRes.normalText,
          deficitText: evalRes.deficitText,
          status: evalRes.status
        };
      },
      draw(ctx, engine, m) {
        const [p1, p2] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.4;

        drawSegment(ctx, engine, p1, p2, { color, width: lw });
        drawPoint(ctx, engine, p1, color, 'Techo');
        drawPoint(ctx, engine, p2, color, 'Cabeza');

        drawMeasurementBox(ctx, engine, m, midpoint(p1, p2), {
          color,
          title: 'Esp. Cadera'
        });
      }
    }
  ]
};
