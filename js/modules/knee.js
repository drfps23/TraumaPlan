/**
 * TraumaPlan — Módulo Anatómico: Rodilla y Eje de Miembro Inferior (knee.js)
 * Incluye 17 mediciones clínicas estandarizadas con referencias bibliográficas:
 *  - Eje Mecánico de Paley (Telemetría AP): mLDFA, mMPTA, mLPFA, HKA, MAD, JLCA, AMA (valgo PTR)
 *  - Eje Anatómico (Rx Corta AP): aLDFA, aFTA (Femorotibial Anatómico)
 *  - Plano Sagital (Lateral): Slope Tibial / PPTA, PDFA (Fémur Distal)
 *  - Patela y Femororrotuliana: Insall–Salvati, Caton–Deschamps, Surco Troclear, Congruencia (Merchant)
 *  - Trauma y Artrosis: Hundimiento Meseta Tibial (Schatzker), Espacio Articular Femorotibial
 * Todos los cálculos son invariantes a lateralidad (izq/der).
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

export const kneeModule = {
  id: 'knee',
  name: 'Rodilla (Fémur Distal / Tibia Prox.)',
  tools: [
    /* ============================================================
       1. mLDFA — ÁNGULO FEMORAL DISTAL LATERAL MECÁNICO (AP)
       ============================================================ */
    {
      id: 'knee_mldfa',
      name: 'mLDFA (Fémur Distal Mec.)',
      shortName: 'mLDFA',
      fullName: 'Ángulo femoral distal lateral mecánico (Paley, telemetría AP)',
      icon: '📐',
      pointsRequired: 4,
      requiresCalibration: false,
      pointLabels: ['CF', 'CR', 'Lat.', 'Med.'],
      promptSteps: [
        'Paso 1/4: Marque el centro de la cabeza femoral (CF).',
        'Paso 2/4: Marque el centro de la rodilla / escotadura intercondílea (CR).',
        'Paso 3/4: Marque el punto más distal del cóndilo femoral LATERAL (Lat.).',
        'Paso 4/4: Marque el punto más distal del cóndilo femoral MEDIAL (Med.).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="72" cy="14" r="7" stroke="#64748b" stroke-width="1.8"/>
          <path d="M78 18 L86 24 L84 62 C78 65 78 72 84 73 C88 73 90 70 92 70 C94 70 96 73 100 73 C106 72 106 65 100 62 L98 22" stroke="#64748b" stroke-width="1.8" fill="rgba(148,163,184,0.06)"/>
          <line x1="72" y1="14" x2="92" y2="70" stroke="#38bdf8" stroke-width="1.8" stroke-dasharray="4 3"/>
          <line x1="72" y1="73" x2="112" y2="71" stroke="#f59e0b" stroke-width="2"/>
          <circle cx="72" cy="14" r="3" fill="#38bdf8"/><text x="45" y="16" fill="#38bdf8" font-size="8.5">P1 CF</text>
          <circle cx="92" cy="70" r="3" fill="#38bdf8"/><text x="97" y="64" fill="#38bdf8" font-size="8.5">P2 CR</text>
          <circle cx="80" cy="73" r="3" fill="#f59e0b"/><text x="44" y="83" fill="#f59e0b" font-size="8.5">P3 Lat.</text>
          <circle cx="104" cy="72" r="3" fill="#f59e0b"/><text x="112" y="83" fill="#f59e0b" font-size="8.5">P4 Med.</text>
        </svg>
      `,
      guideText: 'Normal: 85°–90° (media 87.5°–88°). >90° indica varo femoral distal; <85° indica valgo femoral distal. En radiografía corta sin cadera, utilice aLDFA.',
      reference: 'Paley D. Principles of Deformity Correction. Springer, 2002; Paley D et al. Orthop Clin North Am. 1994;25(3):425–465.',
      calculate(points) {
        const [p1, p2, p3, p4] = points;
        const upAxis = normalize(p1.x - p2.x, p1.y - p2.y);
        const toLateral = normalize(p3.x - p4.x, p3.y - p4.y);
        const dot = clamp(upAxis.x * toLateral.x + upAxis.y * toLateral.y, -1, 1);
        const value = Math.acos(dot) * DEG;

        const evalRes = evaluateClinicalRange(value, {
          min: 85,
          max: 90,
          ideal: 87.5,
          unit: '°',
          mildMargin: 4,
          normalLabel: '85° a 90° (ideal 87.5°)',
          lowText: 'Deformidad en valgo femoral distal (<85°)',
          highText: 'Deformidad en varo femoral distal (>90°)'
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
        const [p1, p2, p3, p4] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.2;

        drawExtendedAxis(ctx, engine, p1, p2, 35, { color, width: Math.max(1.4, lw * 0.8), dashed: true });
        drawExtendedAxis(ctx, engine, p3, p4, 35, { color, width: lw, dashed: false });

        drawPoint(ctx, engine, p1, color, 'CF');
        drawPoint(ctx, engine, p2, color, 'CR');
        drawPoint(ctx, engine, p3, color, 'Lat.');
        drawPoint(ctx, engine, p4, color, 'Med.');

        drawMeasurementBox(ctx, engine, m, midpoint(p3, p4), {
          color,
          title: 'mLDFA'
        });
      }
    },

    /* ============================================================
       2. aLDFA — ÁNGULO FEMORAL DISTAL LATERAL ANATÓMICO (Rx CORTA AP)
       ============================================================ */
    {
      id: 'knee_aldfa',
      name: 'aLDFA (Fémur Distal Anat.)',
      shortName: 'aLDFA',
      fullName: 'Ángulo femoral distal lateral anatómico (Paley, Rx corta AP rodilla)',
      icon: '📐',
      pointsRequired: 4,
      requiresCalibration: false,
      pointLabels: ['D1', 'D2', 'Lat.', 'Med.'],
      promptSteps: [
        'Paso 1/4: Marque el centro proximal de la diáfisis femoral visible (D1).',
        'Paso 2/4: Marque el centro distal de la diáfisis femoral (D2).',
        'Paso 3/4: Marque el punto más distal del cóndilo femoral LATERAL (Lat.).',
        'Paso 4/4: Marque el punto más distal del cóndilo femoral MEDIAL (Med.).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M80 10 L82 60 C74 64 74 72 82 74 C88 74 90 70 92 70 C94 70 96 74 102 74 C110 72 110 64 102 60 L100 10" stroke="#64748b" stroke-width="1.8" fill="rgba(148,163,184,0.06)"/>
          <line x1="90" y1="10" x2="92" y2="74" stroke="#38bdf8" stroke-width="1.8" stroke-dasharray="4 3"/>
          <line x1="70" y1="74" x2="114" y2="68" stroke="#f59e0b" stroke-width="2.2"/>
          <circle cx="90" cy="20" r="3" fill="#38bdf8"/><text x="64" y="23" fill="#38bdf8" font-size="8.5">D1</text>
          <circle cx="91" cy="48" r="3" fill="#38bdf8"/><text x="64" y="51" fill="#38bdf8" font-size="8.5">D2</text>
          <circle cx="80" cy="73" r="3" fill="#f59e0b"/><text x="48" y="84" fill="#f59e0b" font-size="8.5">Lat.</text>
          <circle cx="104" cy="70" r="3" fill="#f59e0b"/><text x="112" y="82" fill="#f59e0b" font-size="8.5">Med.</text>
        </svg>
      `,
      guideText: 'Ideal en radiografía AP de rodilla corta (sin cabeza femoral) y control de osteosíntesis de fémur distal. Normal (Paley): 79°–83° (media 81°). >83° indica varo; <79° indica valgo.',
      reference: 'Paley D. Principles of Deformity Correction. Springer, 2002.',
      calculate(points) {
        const [d1, d2, lat, med] = points;
        const upAxis = normalize(d1.x - d2.x, d1.y - d2.y);
        const toLateral = normalize(lat.x - med.x, lat.y - med.y);
        const dot = clamp(upAxis.x * toLateral.x + upAxis.y * toLateral.y, -1, 1);
        const value = Math.acos(dot) * DEG;

        const evalRes = evaluateClinicalRange(value, {
          min: 79,
          max: 83,
          ideal: 81,
          unit: '°',
          mildMargin: 4,
          normalLabel: '79° a 83° (ideal 81°)',
          lowText: 'Deformidad en valgo femoral distal (<79°)',
          highText: 'Deformidad en varo femoral distal (>83°)'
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
        const [d1, d2, lat, med] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.2;

        drawExtendedAxis(ctx, engine, d1, d2, 42, { color, width: Math.max(1.4, lw * 0.8), dashed: true });
        drawExtendedAxis(ctx, engine, lat, med, 35, { color, width: lw, dashed: false });

        drawPoint(ctx, engine, d1, color, 'D1');
        drawPoint(ctx, engine, d2, color, 'D2');
        drawPoint(ctx, engine, lat, color, 'Lat.');
        drawPoint(ctx, engine, med, color, 'Med.');

        drawMeasurementBox(ctx, engine, m, midpoint(lat, med), {
          color,
          title: 'aLDFA'
        });
      }
    },

    /* ============================================================
       3. mMPTA — ÁNGULO TIBIAL PROXIMAL MEDIAL MECÁNICO (AP)
       ============================================================ */
    {
      id: 'knee_mmpta',
      name: 'mMPTA (Tibia Proximal)',
      shortName: 'mMPTA',
      fullName: 'Ángulo tibial proximal medial mecánico/anatómico (Paley, AP)',
      icon: '📏',
      pointsRequired: 4,
      requiresCalibration: false,
      pointLabels: ['CR', 'CT', 'Med.', 'Lat.'],
      promptSteps: [
        'Paso 1/4: Marque el centro de la rodilla / espinas tibiales (CR).',
        'Paso 2/4: Marque el centro del tobillo o centro diafisario distal tibial (CT).',
        'Paso 3/4: Marque el borde MEDIAL del platillo tibial (Med.).',
        'Paso 4/4: Marque el borde LATERAL del platillo tibial (Lat.).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M74 20 C74 18 106 18 106 20 C106 25 99 30 98 36 L96 76 L84 76 L82 36 C81 30 74 25 74 20 Z" stroke="#64748b" stroke-width="1.8" fill="rgba(148,163,184,0.06)"/>
          <line x1="90" y1="19" x2="90" y2="78" stroke="#38bdf8" stroke-width="1.8" stroke-dasharray="4 3"/>
          <line x1="68" y1="21" x2="112" y2="18" stroke="#10b981" stroke-width="2"/>
          <circle cx="90" cy="20" r="3" fill="#38bdf8"/><text x="95" y="13" fill="#38bdf8" font-size="8.5">P1 CR</text>
          <circle cx="90" cy="76" r="3" fill="#38bdf8"/><text x="97" y="79" fill="#38bdf8" font-size="8.5">P2 CT</text>
          <circle cx="74" cy="21" r="3" fill="#10b981"/><text x="36" y="23" fill="#10b981" font-size="8.5">P3 Med.</text>
          <circle cx="106" cy="18" r="3" fill="#10b981"/><text x="114" y="21" fill="#10b981" font-size="8.5">P4 Lat.</text>
        </svg>
      `,
      guideText: 'Normal: 85°–90° (media 87°–87.5°). <85° indica varo tibial proximal (ej. tibia vara / colapso meseta medial); >90° indica valgo tibial proximal. (En la tibia, eje mecánico y anatómico son prácticamente colineales).',
      reference: 'Paley D. Principles of Deformity Correction. Springer, 2002.',
      calculate(points) {
        const [p1, p2, p3, p4] = points;
        const downAxis = normalize(p2.x - p1.x, p2.y - p1.y);
        const toMedial = normalize(p3.x - p4.x, p3.y - p4.y);
        const dot = clamp(downAxis.x * toMedial.x + downAxis.y * toMedial.y, -1, 1);
        const value = Math.acos(dot) * DEG;

        const evalRes = evaluateClinicalRange(value, {
          min: 85,
          max: 90,
          ideal: 87.5,
          unit: '°',
          mildMargin: 4,
          normalLabel: '85° a 90° (ideal 87°–87.5°)',
          lowText: 'Deformidad en varo tibial proximal (<85°)',
          highText: 'Deformidad en valgo tibial proximal (>90°)'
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
        const [p1, p2, p3, p4] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.2;

        drawExtendedAxis(ctx, engine, p1, p2, 35, { color, width: Math.max(1.4, lw * 0.8), dashed: true });
        drawExtendedAxis(ctx, engine, p3, p4, 35, { color, width: lw, dashed: false });

        drawPoint(ctx, engine, p1, color, 'CR');
        drawPoint(ctx, engine, p2, color, 'CT');
        drawPoint(ctx, engine, p3, color, 'Med.');
        drawPoint(ctx, engine, p4, color, 'Lat.');

        drawMeasurementBox(ctx, engine, m, midpoint(p3, p4), {
          color,
          title: 'mMPTA'
        });
      }
    },

    /* ============================================================
       4. mLPFA — ÁNGULO FEMORAL PROXIMAL LATERAL MECÁNICO (PALEY, AP)
       ============================================================ */
    {
      id: 'knee_mlpfa',
      name: 'mLPFA (Fémur Proximal Paley)',
      shortName: 'mLPFA',
      fullName: 'Ángulo femoral proximal lateral mecánico en telemetría (Paley, AP)',
      icon: '📐',
      pointsRequired: 3,
      requiresCalibration: false,
      pointLabels: ['TM', 'CF', 'CR'],
      promptSteps: [
        'Paso 1/3: Marque la punta superior del TROCÁNTER MAYOR (TM).',
        'Paso 2/3: Marque el centro de la CABEZA FEMORAL (CF — vértice).',
        'Paso 3/3: Marque el centro de la RODILLA / escotadura intercondílea (CR).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="102" cy="24" r="9" stroke="#64748b" stroke-width="1.8" fill="rgba(148,163,184,0.06)"/>
          <line x1="68" y1="24" x2="102" y2="24" stroke="#f59e0b" stroke-width="2.2"/>
          <line x1="102" y1="24" x2="96" y2="80" stroke="#38bdf8" stroke-width="2" stroke-dasharray="4 3"/>
          <circle cx="68" cy="24" r="3.2" fill="#f59e0b"/><text x="44" y="26" fill="#f59e0b" font-size="8.5">TM</text>
          <circle cx="102" cy="24" r="3.2" fill="#38bdf8"/><text x="114" y="27" fill="#38bdf8" font-size="8.5">CF</text>
          <circle cx="96" cy="80" r="3.2" fill="#38bdf8"/><text x="104" y="82" fill="#38bdf8" font-size="8.5">CR</text>
        </svg>
      `,
      guideText: 'Completa el test de malalineamiento de Paley en fémur proximal. Normal: 85°–95° (media 90°). >95° indica coxa vara / ascenso del trocánter mayor; <85° indica coxa valga.',
      reference: 'Paley D. Principles of Deformity Correction. Springer, 2002.',
      calculate(points) {
        const [tm, cf, cr] = points;
        const value = angle3Points(tm, cf, cr);

        const evalRes = evaluateClinicalRange(value, {
          min: 85,
          max: 95,
          ideal: 90,
          unit: '°',
          mildMargin: 6,
          normalLabel: '85° a 95° (ideal 90°)',
          lowText: 'mLPFA disminuido (<85°: coxa valga / cabeza alta)',
          highText: 'mLPFA aumentado (>95°: coxa vara / trocánter mayor ascendido)'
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
        const [tm, cf, cr] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.2;

        drawSegment(ctx, engine, tm, cf, { color, width: lw });
        drawSegment(ctx, engine, cf, cr, { color, width: Math.max(1.5, lw * 0.85), dashed: true });

        drawPoint(ctx, engine, tm, color, 'TM');
        drawPoint(ctx, engine, cf, color, 'CF');
        drawPoint(ctx, engine, cr, color, 'CR');

        drawMeasurementBox(ctx, engine, m, cf, {
          color,
          title: 'mLPFA'
        });
      }
    },

    /* ============================================================
       5. AMA — ÁNGULO ANATÓMICO–MECÁNICO FEMORAL / VALGO PTR (AP)
       ============================================================ */
    {
      id: 'knee_ama',
      name: 'AMA (Valgo Corte PTR)',
      shortName: 'AMA',
      fullName: 'Ángulo anatómico–mecánico femoral para corte femoral distal en PTR (telemetría AP)',
      icon: '🎯',
      pointsRequired: 4,
      requiresCalibration: false,
      pointLabels: ['CF', 'CR', 'D1', 'D2'],
      promptSteps: [
        'Paso 1/4: Marque el centro de la CABEZA FEMORAL (CF — eje mecánico).',
        'Paso 2/4: Marque el centro de la RODILLA / escotadura intercondílea (CR).',
        'Paso 3/4: Marque el centro del canal femoral PROXIMAL (D1 — eje anatómico).',
        'Paso 4/4: Marque el centro del canal femoral DISTAL (D2 — eje anatómico).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="76" cy="14" r="6.5" stroke="#64748b" stroke-width="1.6"/>
          <line x1="76" y1="14" x2="94" y2="78" stroke="#38bdf8" stroke-width="2"/>
          <line x1="102" y1="22" x2="94" y2="78" stroke="#f59e0b" stroke-width="2" stroke-dasharray="4 3"/>
          <circle cx="76" cy="14" r="3" fill="#38bdf8"/><text x="48" y="16" fill="#38bdf8" font-size="8.5">CF</text>
          <circle cx="94" cy="78" r="3" fill="#38bdf8"/><text x="102" y="81" fill="#38bdf8" font-size="8.5">CR</text>
          <circle cx="101" cy="28" r="3" fill="#f59e0b"/><text x="108" y="30" fill="#f59e0b" font-size="8.5">D1</text>
          <circle cx="97" cy="56" r="3" fill="#f59e0b"/><text x="104" y="59" fill="#f59e0b" font-size="8.5">D2</text>
        </svg>
      `,
      guideText: 'Define el ángulo exacto de la guía intramedular de corte femoral distal en PTR para lograr un corte perpendicular al eje mecánico. Normal: 5°–7° (media 6°). En fémur arqueado o coxa vara puede superar 7°–9°.',
      reference: 'Paley D. Principles of Deformity Correction. Springer, 2002; Mullaji AB et al. J Arthroplasty. 2013;28(1):20–27.',
      calculate(points) {
        const [cf, cr, d1, d2] = points;
        const { acute } = angleBetweenLines(cf, cr, d1, d2);

        const evalRes = evaluateClinicalRange(acute, {
          min: 5,
          max: 7,
          ideal: 6,
          unit: '°',
          mildMargin: 2.5,
          normalLabel: '5° a 7° (corte PTR estándar: 6°)',
          lowText: 'AMA disminuido (<5°: valorar coxa valga — ajustar guía de corte PTR a menor valgo)',
          highText: 'AMA aumentado (>7°: valorar fémur arqueado / coxa vara — ajustar guía PTR >6°)'
        });

        return {
          value: acute,
          displayValue: `${acute.toFixed(1)}°`,
          normalText: evalRes.normalText,
          deficitText: `Guía valgo femoral PTR sugerida: ${Math.round(acute)}° · ${evalRes.deficitText}`,
          status: evalRes.status
        };
      },
      draw(ctx, engine, m) {
        const [cf, cr, d1, d2] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.2;

        drawSegment(ctx, engine, cf, cr, { color: '#38bdf8', width: lw });
        drawExtendedAxis(ctx, engine, d1, d2, 35, { color, width: lw, dashed: true });

        drawPoint(ctx, engine, cf, '#38bdf8', 'CF');
        drawPoint(ctx, engine, cr, '#38bdf8', 'CR');
        drawPoint(ctx, engine, d1, color, 'D1');
        drawPoint(ctx, engine, d2, color, 'D2');

        drawMeasurementBox(ctx, engine, m, midpoint(cr, d2), {
          color,
          title: 'AMA'
        });
      }
    },

    /* ============================================================
       6. HKA — ÁNGULO CADERA-RODILLA-TOBILLO (AP TELEMETRÍA)
       ============================================================ */
    {
      id: 'knee_hka',
      name: 'HKA (Eje Mecánico Global)',
      shortName: 'HKA',
      fullName: 'Ángulo cadera–rodilla–tobillo de alineación mecánica global (telemetría AP)',
      icon: '🦵',
      pointsRequired: 3,
      requiresCalibration: false,
      pointLabels: ['Cad.', 'Rod.', 'Tob.'],
      promptSteps: [
        'Paso 1/3: Marque el centro de la cabeza femoral (Cadera).',
        'Paso 2/3: Marque el centro de la rodilla (Vértice).',
        'Paso 3/3: Marque el centro del tobillo / plafón tibial.'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <line x1="88" y1="12" x2="98" y2="46" stroke="#38bdf8" stroke-width="2.2"/>
          <line x1="98" y1="46" x2="88" y2="80" stroke="#38bdf8" stroke-width="2.2"/>
          <line x1="88" y1="12" x2="88" y2="80" stroke="#64748b" stroke-width="1.2" stroke-dasharray="3 3"/>
          <circle cx="88" cy="12" r="3.5" fill="#38bdf8"/><text x="100" y="15" fill="#38bdf8" font-size="8.5">P1 Cadera</text>
          <circle cx="98" cy="46" r="3.5" fill="#f59e0b"/><text x="108" y="49" fill="#f59e0b" font-size="8.5">P2 Rodilla</text>
          <circle cx="88" cy="80" r="3.5" fill="#38bdf8"/><text x="100" y="82" fill="#38bdf8" font-size="8.5">P3 Tobillo</text>
        </svg>
      `,
      guideText: 'Ángulo global entre el eje mecánico femoral y tibial en telemetría en carga. Normal: 180° ± 3° (177°–180°). Complemente con mLDFA/mMPTA para identificar si el origen del varo o valgo es femoral o tibial.',
      reference: 'Cooke TDV, Sled EA, Scudamore RA. JBJS Br. 2007;89(12):1573–1579; Paley D. 2002.',
      calculate(points) {
        const [hip, knee, ankle] = points;
        const value = angle3Points(hip, knee, ankle);
        const dev = 180 - value;

        const evalRes = evaluateClinicalRange(value, {
          min: 177,
          max: 180,
          ideal: 180,
          unit: '°',
          mildMargin: 4,
          normalLabel: '177° a 180° (±3°)',
          lowText: `Desviación del eje mecánico (${dev.toFixed(1)}° de angulación)`,
          highText: 'Alineación neutra'
        });

        return {
          value,
          displayValue: `${value.toFixed(1)}°`,
          normalText: evalRes.normalText,
          deficitText:
            dev <= 3
              ? `Alineación mecánica neutra (desviación ${dev.toFixed(1)}°).`
              : `Desviación de ${dev.toFixed(1)}° respecto al eje neutro (180°).`,
          status: evalRes.status
        };
      },
      draw(ctx, engine, m) {
        const [hip, knee, ankle] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.2;

        drawSegment(ctx, engine, hip, knee, { color, width: lw });
        drawSegment(ctx, engine, knee, ankle, { color, width: lw });
        drawSegment(ctx, engine, hip, ankle, { color: '#94a3b8', width: 1.2, dashed: true });

        drawPoint(ctx, engine, hip, color, 'Cad.');
        drawPoint(ctx, engine, knee, color, 'Rod.');
        drawPoint(ctx, engine, ankle, color, 'Tob.');

        drawMeasurementBox(ctx, engine, m, knee, {
          color,
          title: 'HKA'
        });
      }
    },

    /* ============================================================
       7. aFTA — ÁNGULO FEMOROTIBIAL ANATÓMICO (Rx CORTA AP)
       ============================================================ */
    {
      id: 'knee_afta',
      name: 'aFTA (Eje Anatómico AP)',
      shortName: 'aFTA',
      fullName: 'Ángulo femorotibial anatómico en radiografía AP de rodilla en carga',
      icon: '🦵',
      pointsRequired: 4,
      requiresCalibration: false,
      pointLabels: ['F1', 'F2', 'T1', 'T2'],
      promptSteps: [
        'Paso 1/4: Marque el centro proximal de la diáfisis femoral (F1).',
        'Paso 2/4: Marque el centro distal de la diáfisis femoral (F2).',
        'Paso 3/4: Marque el centro proximal de la diáfisis tibial (T1).',
        'Paso 4/4: Marque el centro distal de la diáfisis tibial (T2).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <line x1="84" y1="10" x2="92" y2="46" stroke="#38bdf8" stroke-width="2.2"/>
          <line x1="92" y1="46" x2="92" y2="82" stroke="#f59e0b" stroke-width="2.2" stroke-dasharray="4 3"/>
          <circle cx="85" cy="16" r="3" fill="#38bdf8"/><text x="60" y="19" fill="#38bdf8" font-size="8.5">F1</text>
          <circle cx="90" cy="38" r="3" fill="#38bdf8"/><text x="65" y="40" fill="#38bdf8" font-size="8.5">F2</text>
          <circle cx="92" cy="54" r="3" fill="#f59e0b"/><text x="100" y="57" fill="#f59e0b" font-size="8.5">T1</text>
          <circle cx="92" cy="76" r="3" fill="#f59e0b"/><text x="100" y="79" fill="#f59e0b" font-size="8.5">T2</text>
        </svg>
      `,
      guideText: 'Ángulo entre los ejes diafisarios anatómicos de fémur y tibia en Rx corta en carga. Normal: 5°–7° de valgo fisiológico (ángulo lateral 173°–175°; rango 4°–8°).',
      reference: 'Kraus VB et al. Arthritis Rheum. 2005;52(6):1730–1735; Paley D. 2002.',
      calculate(points) {
        const [f1, f2, t1, t2] = points;
        const { acute, obtuse } = angleBetweenLines(f1, f2, t1, t2);

        const evalRes = evaluateClinicalRange(acute, {
          min: 4,
          max: 8,
          ideal: 6,
          unit: '°',
          mildMargin: 4,
          normalLabel: '4° a 8° valgo (lateral 172°–176°)',
          lowText: 'Pérdida de valgo anatómico (<4°: eje recto o inicio de genu varo)',
          highText: 'Angulación femorotibial aumentada (>8°: valorar genu valgo o varo según dirección)'
        });

        return {
          value: acute,
          displayValue: `${acute.toFixed(1)}° (${obtuse.toFixed(1)}°)`,
          normalText: evalRes.normalText,
          deficitText: evalRes.deficitText,
          status: evalRes.status
        };
      },
      draw(ctx, engine, m) {
        const [f1, f2, t1, t2] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.2;

        drawExtendedAxis(ctx, engine, f1, f2, 35, { color, width: lw, dashed: false });
        drawExtendedAxis(ctx, engine, t1, t2, 35, { color, width: lw, dashed: true });

        drawPoint(ctx, engine, f1, color, 'F1');
        drawPoint(ctx, engine, f2, color, 'F2');
        drawPoint(ctx, engine, t1, color, 'T1');
        drawPoint(ctx, engine, t2, color, 'T2');

        drawMeasurementBox(ctx, engine, m, midpoint(f2, t1), {
          color,
          title: 'aFTA'
        });
      }
    },

    /* ============================================================
       8. MAD — DESVIACIÓN DEL EJE MECÁNICO (AP — CALIBRADO mm)
       ============================================================ */
    {
      id: 'knee_mad',
      name: 'MAD (Desviación Eje Mec.)',
      shortName: 'MAD',
      fullName: 'Desviación del eje mecánico / Línea de Mikulicz al centro de rodilla (mm)',
      icon: '↔️',
      pointsRequired: 3,
      requiresCalibration: true,
      pointLabels: ['Cad.', 'Tob.', 'Rod.'],
      promptSteps: [
        'Paso 1/3: Marque el centro de la cabeza femoral (Cadera).',
        'Paso 2/3: Marque el centro del tobillo (define la línea de Mikulicz).',
        'Paso 3/3: Marque el centro de la rodilla (espinas tibiales).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <line x1="80" y1="12" x2="80" y2="80" stroke="#38bdf8" stroke-width="2"/>
          <line x1="80" y1="46" x2="104" y2="46" stroke="#ef4444" stroke-width="2.4"/>
          <circle cx="80" cy="12" r="3.5" fill="#38bdf8"/><text x="90" y="15" fill="#38bdf8" font-size="8.5">P1 Cadera</text>
          <circle cx="80" cy="80" r="3.5" fill="#38bdf8"/><text x="90" y="82" fill="#38bdf8" font-size="8.5">P2 Tobillo</text>
          <circle cx="104" cy="46" r="3.5" fill="#ef4444"/><text x="110" y="49" fill="#ef4444" font-size="8.5">P3 Rodilla</text>
        </svg>
      `,
      guideText: 'Distancia perpendicular desde el centro de la rodilla al eje mecánico (línea de Mikulicz). Normal (Paley): 8 ± 7 mm medial (rango 0–15 mm). >15 mm medial = genu varo; desplazamiento lateral = genu valgo.',
      reference: 'Paley D. Principles of Deformity Correction. Springer, 2002.',
      calculate(points, calibration) {
        const [hip, ankle, knee] = points;
        const { distance: pxDist, projection } = perpendicularDistance(knee, hip, ankle);
        const mm = calibration.pxToMm(pxDist);

        const evalRes = evaluateClinicalRange(mm, {
          min: 0,
          max: 15,
          ideal: 8,
          unit: ' mm',
          mildMargin: 10,
          normalLabel: '0 a 15 mm (ideal 8 mm medial)',
          lowText: 'Centrado',
          highText: 'Malalineamiento mecánico significativo (MAD > 15 mm)'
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
        const [hip, ankle, knee] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.2;
        const proj = m.result.projection || perpendicularDistance(knee, hip, ankle).projection;

        drawSegment(ctx, engine, hip, ankle, { color, width: Math.max(1.5, lw * 0.8), dashed: true });
        drawSegment(ctx, engine, knee, proj, { color, width: lw + 0.6 });

        drawPoint(ctx, engine, hip, color, 'Cad.');
        drawPoint(ctx, engine, ankle, color, 'Tob.');
        drawPoint(ctx, engine, knee, color, 'Rod.');

        drawMeasurementBox(ctx, engine, m, midpoint(knee, proj), {
          color,
          title: 'MAD'
        });
      }
    },

    /* ============================================================
       9. JLCA — ÁNGULO DE CONVERGENCIA ARTICULAR (AP)
       ============================================================ */
    {
      id: 'knee_jlca',
      name: 'JLCA (Convergencia Articular)',
      shortName: 'JLCA',
      fullName: 'Ángulo de convergencia de la interlínea articular (Paley, AP)',
      icon: '═',
      pointsRequired: 4,
      requiresCalibration: false,
      pointLabels: ['F1', 'F2', 'T1', 'T2'],
      promptSteps: [
        'Paso 1/4: Marque el cóndilo femoral distal externo (F1).',
        'Paso 2/4: Marque el cóndilo femoral distal interno (F2).',
        'Paso 3/4: Marque el platillo tibial proximal externo (T1).',
        'Paso 4/4: Marque el platillo tibial proximal interno (T2).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <line x1="42" y1="34" x2="138" y2="39" stroke="#38bdf8" stroke-width="2.2"/>
          <line x1="42" y1="54" x2="138" y2="49" stroke="#f59e0b" stroke-width="2.2"/>
          <text x="58" y="25" fill="#38bdf8" font-size="8.5">Línea Femoral Distal</text>
          <text x="58" y="70" fill="#f59e0b" font-size="8.5">Línea Platillo Tibial</text>
        </svg>
      `,
      guideText: 'Ángulo entre las superficies articulares femoral distal y tibial proximal. Normal: 0°–2° (>2° indica desgaste condral asimétrico o bostezo ligamentario — clave para evitar hipercorrección en osteotomía tibial alta).',
      reference: 'Paley D. Principles of Deformity Correction. Springer, 2002; Lee DH et al. Knee Surg Sports Traumatol Arthrosc. 2016.',
      calculate(points) {
        const [f1, f2, t1, t2] = points;
        const { acute } = angleBetweenLines(f1, f2, t1, t2);

        const evalRes = evaluateClinicalRange(acute, {
          min: 0,
          max: 2,
          ideal: 1,
          unit: '°',
          mildMargin: 2.5,
          normalLabel: '0° a 2° (ideal ≤ 2°)',
          lowText: 'Paralelismo articular normal',
          highText: 'Convergencia articular aumentada (>2°: desgaste o bostezo intraarticular)'
        });

        return {
          value: acute,
          displayValue: `${acute.toFixed(1)}°`,
          normalText: evalRes.normalText,
          deficitText: evalRes.deficitText,
          status: evalRes.status
        };
      },
      draw(ctx, engine, m) {
        const [f1, f2, t1, t2] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.2;

        drawExtendedAxis(ctx, engine, f1, f2, 30, { color, width: lw, dashed: false });
        drawExtendedAxis(ctx, engine, t1, t2, 30, { color, width: lw, dashed: true });

        drawPoint(ctx, engine, f1, color, 'F1');
        drawPoint(ctx, engine, f2, color, 'F2');
        drawPoint(ctx, engine, t1, color, 'T1');
        drawPoint(ctx, engine, t2, color, 'T2');

        const center = midpoint(midpoint(f1, f2), midpoint(t1, t2));
        drawMeasurementBox(ctx, engine, m, center, {
          color,
          title: 'JLCA'
        });
      }
    },

    /* ============================================================
       10. SLOPE TIBIAL / PPTA (LATERAL)
       ============================================================ */
    {
      id: 'knee_tibial_slope',
      name: 'Slope Tibial / PPTA (Lat)',
      shortName: 'Slope / PPTA',
      fullName: 'Pendiente tibial posterior (PTS) y ángulo tibial proximal posterior (PPTA, Lat)',
      icon: '📐',
      pointsRequired: 4,
      requiresCalibration: false,
      pointLabels: ['P1', 'P2', 'Ant.', 'Post.'],
      promptSteps: [
        'Paso 1/4: Marque el centro proximal de la diáfisis tibial en perfil (P1).',
        'Paso 2/4: Marque el centro distal de la diáfisis tibial hacia el tobillo (P2).',
        'Paso 3/4: Marque el borde ANTERIOR del platillo tibial (Ant.).',
        'Paso 4/4: Marque el borde POSTERIOR del platillo tibial (Post.).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M72 24 L108 32 L100 44 L96 84 L80 84 L78 44 Z" stroke="#64748b" stroke-width="1.8" fill="rgba(148,163,184,0.06)"/>
          <line x1="88" y1="22" x2="88" y2="84" stroke="#38bdf8" stroke-width="1.6" stroke-dasharray="4 3"/>
          <line x1="66" y1="22" x2="114" y2="33" stroke="#f59e0b" stroke-width="2.2"/>
          <circle cx="72" cy="24" r="3" fill="#f59e0b"/><text x="36" y="24" fill="#f59e0b" font-size="8.5">P3 Ant.</text>
          <circle cx="108" cy="32" r="3" fill="#f59e0b"/><text x="115" y="35" fill="#f59e0b" font-size="8.5">P4 Post.</text>
        </svg>
      `,
      guideText: 'Pendiente posterior del platillo tibial (Slope = 90° − PPTA). Normal: Slope 5°–12° (PPTA 78°–85°; media Paley PPTA 81° / Slope 9°). Un Slope ≥12° aumenta la traslación tibial anterior y riesgo de re-rotura de LCA.',
      reference: 'Paley D. Principles of Deformity Correction, 2002; Dejour H, Bonnin M. JBJS Br. 1994;76(5):745–749; Webb JM et al. AJSM. 2013.',
      calculate(points) {
        const [p1, p2, p3, p4] = points;
        const downAxis = normalize(p2.x - p1.x, p2.y - p1.y);
        const toPosterior = normalize(p4.x - p3.x, p4.y - p3.y);
        const dot = clamp(downAxis.x * toPosterior.x + downAxis.y * toPosterior.y, -1, 1);
        const ppta = Math.acos(dot) * DEG;
        const slope = 90 - ppta;

        const evalRes = evaluateClinicalRange(slope, {
          min: 5,
          max: 12,
          ideal: 9,
          unit: '°',
          mildMargin: 4,
          normalLabel: '5° a 12° (PPTA 78°–85°)',
          lowText: slope < 0 ? 'Slope invertido / recurvatum tibial' : 'Slope tibial disminuido (<5°)',
          highText: 'Slope tibial posterior aumentado (>12° — mayor tensión sobre LCA)'
        });

        return {
          value: slope,
          ppta,
          displayValue: `${slope.toFixed(1)}°`,
          normalText: evalRes.normalText,
          deficitText: `PPTA: ${ppta.toFixed(1)}° · ${evalRes.deficitText}`,
          status: evalRes.status
        };
      },
      draw(ctx, engine, m) {
        const [p1, p2, p3, p4] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.2;

        drawExtendedAxis(ctx, engine, p1, p2, 40, { color, width: Math.max(1.4, lw * 0.75), dashed: true });
        drawExtendedAxis(ctx, engine, p3, p4, 30, { color, width: lw, dashed: false });

        drawPoint(ctx, engine, p1, color, 'P1');
        drawPoint(ctx, engine, p2, color, 'P2');
        drawPoint(ctx, engine, p3, color, 'Ant.');
        drawPoint(ctx, engine, p4, color, 'Post.');

        drawMeasurementBox(ctx, engine, m, midpoint(p3, p4), {
          color,
          title: 'Slope Tibial'
        });
      }
    },

    /* ============================================================
       11. PDFA — ÁNGULO FEMORAL DISTAL POSTERIOR (LATERAL)
       ============================================================ */
    {
      id: 'knee_pdfa',
      name: 'PDFA (Fémur Distal Lat.)',
      shortName: 'PDFA',
      fullName: 'Ángulo femoral distal posterior anatómico en perfil (Paley aPDFA)',
      icon: '↪️',
      pointsRequired: 4,
      requiresCalibration: false,
      pointLabels: ['P1', 'P2', 'Ant.', 'Post.'],
      promptSteps: [
        'Paso 1/4: Marque el centro proximal de la diáfisis femoral en perfil (P1).',
        'Paso 2/4: Marque el centro distal de la diáfisis femoral hacia rodilla (P2).',
        'Paso 3/4: Marque la unión ANTERIOR de los cóndilos / línea fisaria (Ant.).',
        'Paso 4/4: Marque la unión POSTERIOR de los cóndilos femorales (Post.).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M78 8 L78 58 C74 68 82 78 96 78 C110 78 114 66 106 54 L98 44 L98 8" stroke="#64748b" stroke-width="1.8" fill="rgba(148,163,184,0.06)"/>
          <line x1="88" y1="10" x2="88" y2="76" stroke="#38bdf8" stroke-width="1.6" stroke-dasharray="4 3"/>
          <line x1="72" y1="62" x2="112" y2="54" stroke="#f59e0b" stroke-width="2.2"/>
          <circle cx="76" cy="61" r="3" fill="#f59e0b"/><text x="38" y="64" fill="#f59e0b" font-size="8.5">P3 Ant.</text>
          <circle cx="106" cy="55" r="3" fill="#f59e0b"/><text x="114" y="56" fill="#f59e0b" font-size="8.5">P4 Post.</text>
        </svg>
      `,
      guideText: 'Orientación sagital del fémur distal (aPDFA de Paley). Normal: 79°–87° (ideal 83°). <79° = deformidad en flexión / procurvatum; >87° = deformidad en recurvatum / extensión.',
      reference: 'Paley D. Principles of Deformity Correction. Springer, 2002.',
      calculate(points) {
        const [p1, p2, p3, p4] = points;
        const upAxis = normalize(p1.x - p2.x, p1.y - p2.y);
        const toPosterior = normalize(p4.x - p3.x, p4.y - p3.y);
        const dot = clamp(upAxis.x * toPosterior.x + upAxis.y * toPosterior.y, -1, 1);
        const value = Math.acos(dot) * DEG;

        const evalRes = evaluateClinicalRange(value, {
          min: 79,
          max: 87,
          ideal: 83,
          unit: '°',
          mildMargin: 4,
          normalLabel: '79° a 87° (ideal 83°)',
          lowText: 'Deformidad en flexión / procurvatum femoral distal (<79°)',
          highText: 'Deformidad en recurvatum / extensión femoral distal (>87°)'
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
        const [p1, p2, p3, p4] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.2;

        drawExtendedAxis(ctx, engine, p1, p2, 35, { color, width: Math.max(1.4, lw * 0.75), dashed: true });
        drawExtendedAxis(ctx, engine, p3, p4, 30, { color, width: lw, dashed: false });

        drawPoint(ctx, engine, p1, color, 'P1');
        drawPoint(ctx, engine, p2, color, 'P2');
        drawPoint(ctx, engine, p3, color, 'Ant.');
        drawPoint(ctx, engine, p4, color, 'Post.');

        drawMeasurementBox(ctx, engine, m, midpoint(p3, p4), {
          color,
          title: 'PDFA'
        });
      }
    },

    /* ============================================================
       12. ÍNDICE DE INSALL-SALVATI (LATERAL — COCIENTE SIN CALIBRAR)
       ============================================================ */
    {
      id: 'knee_insall_salvati',
      name: 'Insall-Salvati (Altura Rótula)',
      shortName: 'Insall-Salvati',
      fullName: 'Índice de Insall–Salvati de altura rotuliana (LT / LP en lateral a 30°)',
      icon: '🦴',
      pointsRequired: 3,
      requiresCalibration: false,
      pointLabels: ['Sup.', 'Inf.', 'TAT'],
      promptSteps: [
        'Paso 1/3: Marque el polo SUPERIOR de la rótula (Sup.).',
        'Paso 2/3: Marque el polo INFERIOR de la rótula (Inf.).',
        'Paso 3/3: Marque la tuberosidad anterior de la tibia (TAT).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <ellipse cx="76" cy="28" rx="9" ry="15" stroke="#38bdf8" stroke-width="2" fill="rgba(56,189,248,0.08)"/>
          <line x1="76" y1="14" x2="76" y2="42" stroke="#38bdf8" stroke-width="2"/>
          <line x1="76" y1="42" x2="80" y2="74" stroke="#f59e0b" stroke-width="2.2"/>
          <circle cx="76" cy="14" r="3" fill="#38bdf8"/><text x="90" y="17" fill="#38bdf8" font-size="8.5">P1 Polo Sup.</text>
          <circle cx="76" cy="42" r="3" fill="#38bdf8"/><text x="90" y="44" fill="#38bdf8" font-size="8.5">P2 Polo Inf.</text>
          <circle cx="80" cy="74" r="3" fill="#f59e0b"/><text x="90" y="76" fill="#f59e0b" font-size="8.5">P3 TAT</text>
        </svg>
      `,
      guideText: 'Cociente LT / LP (tendón rotuliano dividido entre longitud rotuliana). Normal: 0.80–1.20 (media 1.02). <0.80 = patella baja; >1.20 = patella alta. En PTR o tras osteotomía de TAT prefiera Caton–Deschamps.',
      reference: 'Insall J, Salvati E. Radiology. 1971;101(1):101–104.',
      calculate(points) {
        const [sup, inf, tat] = points;
        const patellaLen = distance(sup, inf);
        const tendonLen = distance(inf, tat);
        const ratio = patellaLen > 1e-4 ? tendonLen / patellaLen : 0;

        const evalRes = evaluateClinicalRange(ratio, {
          min: 0.8,
          max: 1.2,
          ideal: 1.0,
          unit: '',
          mildMargin: 0.2,
          normalLabel: '0.80 a 1.20 (ideal 1.00)',
          lowText: 'Rótula baja (Patella baja <0.80)',
          highText: 'Rótula alta (Patella alta >1.20)'
        });

        return {
          value: ratio,
          displayValue: ratio.toFixed(2),
          normalText: evalRes.normalText,
          deficitText: evalRes.deficitText,
          status: evalRes.status
        };
      },
      draw(ctx, engine, m) {
        const [sup, inf, tat] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.2;

        drawSegment(ctx, engine, sup, inf, { color, width: lw });
        drawSegment(ctx, engine, inf, tat, { color, width: lw, dashed: true });

        drawPoint(ctx, engine, sup, color, 'Sup.');
        drawPoint(ctx, engine, inf, color, 'Inf.');
        drawPoint(ctx, engine, tat, color, 'TAT');

        drawMeasurementBox(ctx, engine, m, inf, {
          color,
          title: 'Insall-Salvati'
        });
      }
    },

    /* ============================================================
       13. ÍNDICE DE CATON–DESCHAMPS (LATERAL — ESTÁNDAR EN PTR)
       ============================================================ */
    {
      id: 'knee_caton_deschamps',
      name: 'Caton-Deschamps (PTR / Rótula)',
      shortName: 'Caton-Desch.',
      fullName: 'Índice de Caton–Deschamps de altura rotuliana (AT / AP en lateral a 30°)',
      icon: '🦴',
      pointsRequired: 3,
      requiresCalibration: false,
      pointLabels: ['AS', 'AI', 'TP'],
      promptSteps: [
        'Paso 1/3: Marque el borde SUPERIOR de la superficie articular posterior de la rótula (AS).',
        'Paso 2/3: Marque el borde INFERIOR de la superficie articular de la rótula (AI).',
        'Paso 3/3: Marque el ángulo ANTEROSUPERIOR del platillo tibial (TP).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <ellipse cx="74" cy="28" rx="9" ry="15" stroke="#64748b" stroke-width="1.8" fill="rgba(148,163,184,0.06)"/>
          <path d="M84 62 L126 66 L122 84 L86 84 Z" stroke="#64748b" stroke-width="1.8" fill="rgba(148,163,184,0.05)"/>
          <line x1="82" y1="16" x2="82" y2="39" stroke="#38bdf8" stroke-width="2.3"/>
          <line x1="82" y1="39" x2="86" y2="62" stroke="#f59e0b" stroke-width="2.3"/>
          <circle cx="82" cy="16" r="3" fill="#38bdf8"/><text x="90" y="18" fill="#38bdf8" font-size="8.5">AS</text>
          <circle cx="82" cy="39" r="3" fill="#38bdf8"/><text x="90" y="42" fill="#38bdf8" font-size="8.5">AI</text>
          <circle cx="86" cy="62" r="3" fill="#f59e0b"/><text x="94" y="61" fill="#f59e0b" font-size="8.5">TP</text>
        </svg>
      `,
      guideText: 'Independiente de la morfología del polo inferior rotuliano y de la TAT (estándar en PTR, osteotomía tibial alta e inestabilidad patelofemoral). Normal: 0.60–1.20 (ideal 0.80–1.00). <0.60 = patella baja (o elevación de interlínea en PTR); >1.20 = patella alta.',
      reference: 'Caton J, Deschamps G, Chambat P, Lerat JL, Dejour H. Rev Chir Orthop Reparatrice Appar Mot. 1982;68(5):317–325.',
      calculate(points) {
        const [as, ai, tp] = points;
        const artLen = distance(as, ai);
        const distTib = distance(ai, tp);
        const ratio = artLen > 1e-4 ? distTib / artLen : 0;

        const evalRes = evaluateClinicalRange(ratio, {
          min: 0.6,
          max: 1.2,
          ideal: 0.9,
          unit: '',
          mildMargin: 0.2,
          normalLabel: '0.60 a 1.20 (ideal 0.80–1.00)',
          lowText: 'Patella baja (<0.60 — valorar pseudo-patella baja / interlínea elevada en PTR)',
          highText: 'Patella alta (>1.20 — factor de riesgo de inestabilidad rotuliana)'
        });

        return {
          value: ratio,
          displayValue: ratio.toFixed(2),
          normalText: evalRes.normalText,
          deficitText: evalRes.deficitText,
          status: evalRes.status
        };
      },
      draw(ctx, engine, m) {
        const [as, ai, tp] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.2;

        drawSegment(ctx, engine, as, ai, { color: '#38bdf8', width: lw });
        drawSegment(ctx, engine, ai, tp, { color, width: lw, dashed: true });

        drawPoint(ctx, engine, as, '#38bdf8', 'AS');
        drawPoint(ctx, engine, ai, color, 'AI');
        drawPoint(ctx, engine, tp, color, 'TP');

        drawMeasurementBox(ctx, engine, m, ai, {
          color,
          title: 'Caton-Desch.'
        });
      }
    },

    /* ============================================================
       14. ÁNGULO DEL SURCO TROCLEAR — SULCUS ANGLE (AXIAL / MERCHANT)
       ============================================================ */
    {
      id: 'knee_sulcus_angle',
      name: 'Surco Troclear (Axial)',
      shortName: 'Surco Troc.',
      fullName: 'Ángulo del surco troclear en proyección axial de rótula (Merchant)',
      icon: '∠',
      pointsRequired: 3,
      requiresCalibration: false,
      pointLabels: ['CL', 'Surco', 'CM'],
      promptSteps: [
        'Paso 1/3: Marque el punto más prominente del cóndilo femoral LATERAL (CL).',
        'Paso 2/3: Marque el punto más profundo del SURCO TROCLEAR (vértice).',
        'Paso 3/3: Marque el punto más prominente del cóndilo femoral MEDIAL (CM).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M36 62 C52 44 74 62 90 66 C106 62 128 48 144 62" stroke="#64748b" stroke-width="2" fill="none"/>
          <line x1="50" y1="50" x2="90" y2="66" stroke="#38bdf8" stroke-width="2.2"/>
          <line x1="90" y1="66" x2="130" y2="52" stroke="#38bdf8" stroke-width="2.2"/>
          <circle cx="50" cy="50" r="3.2" fill="#f59e0b"/><text x="34" y="43" fill="#f59e0b" font-size="8.5">CL</text>
          <circle cx="90" cy="66" r="3.2" fill="#38bdf8"/><text x="76" y="81" fill="#38bdf8" font-size="8.5">Surco</text>
          <circle cx="130" cy="52" r="3.2" fill="#f59e0b"/><text x="134" y="45" fill="#f59e0b" font-size="8.5">CM</text>
        </svg>
      `,
      guideText: 'Evalúa la profundidad de la tróclea femoral en proyección axial (Merchant a 45°). Normal: 130°–142° (media 138° ± 6°). >145° indica displasia troclear (tróclea plana — alto riesgo de luxación rotuliana).',
      reference: 'Merchant AC, Mercer RL, Jacobsen RH, Cool CR. JBJS Am. 1974;56(7):1391–1396; Dejour H et al. KSSTA. 1994.',
      calculate(points) {
        const [cl, sulcus, cm] = points;
        const value = angle3Points(cl, sulcus, cm);

        const evalRes = evaluateClinicalRange(value, {
          min: 126,
          max: 145,
          ideal: 138,
          unit: '°',
          mildMargin: 7,
          normalLabel: '130° a 142° (displasia si >145°)',
          lowText: 'Surco troclear profundo (<126°)',
          highText: 'Displasia troclear / tróclea aplanada (>145° — riesgo de inestabilidad rotuliana)'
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
        const [cl, sulcus, cm] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.2;

        drawSegment(ctx, engine, cl, sulcus, { color, width: lw });
        drawSegment(ctx, engine, sulcus, cm, { color, width: lw });

        drawPoint(ctx, engine, cl, color, 'CL');
        drawPoint(ctx, engine, sulcus, color, 'Surco');
        drawPoint(ctx, engine, cm, color, 'CM');

        drawMeasurementBox(ctx, engine, m, sulcus, {
          color,
          title: 'Surco Troc.'
        });
      }
    },

    /* ============================================================
       15. ÁNGULO DE CONGRUENCIA DE MERCHANT (AXIAL DE RÓTULA)
       ============================================================ */
    {
      id: 'knee_congruence_angle',
      name: 'Congruencia Merchant (Axial)',
      shortName: 'Merchant',
      fullName: 'Ángulo de congruencia patelofemoral en proyección axial (Merchant)',
      icon: '🎯',
      pointsRequired: 4,
      requiresCalibration: false,
      pointLabels: ['CL', 'Surco', 'CM', 'Cresta'],
      promptSteps: [
        'Paso 1/4: Marque el punto más prominente del cóndilo femoral LATERAL (CL).',
        'Paso 2/4: Marque el fondo del SURCO TROCLEAR (Surco — vértice).',
        'Paso 3/4: Marque el punto más prominente del cóndilo femoral MEDIAL (CM).',
        'Paso 4/4: Marque el vértice inferior de la CRESTA ARTICULAR ROTULIANA (Cresta).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <line x1="48" y1="54" x2="90" y2="70" stroke="#64748b" stroke-width="1.8"/>
          <line x1="90" y1="70" x2="132" y2="56" stroke="#64748b" stroke-width="1.8"/>
          <line x1="90" y1="70" x2="90" y2="20" stroke="#38bdf8" stroke-width="1.7" stroke-dasharray="4 3"/>
          <line x1="90" y1="70" x2="76" y2="30" stroke="#f59e0b" stroke-width="2.2"/>
          <circle cx="48" cy="54" r="3" fill="#94a3b8"/><text x="32" y="50" fill="#94a3b8" font-size="8">CL</text>
          <circle cx="90" cy="70" r="3" fill="#38bdf8"/><text x="80" y="83" fill="#38bdf8" font-size="8">Surco</text>
          <circle cx="132" cy="56" r="3" fill="#94a3b8"/><text x="136" y="52" fill="#94a3b8" font-size="8">CM</text>
          <circle cx="76" cy="30" r="3.2" fill="#f59e0b"/><text x="38" y="29" fill="#f59e0b" font-size="8">Cresta</text>
        </svg>
      `,
      guideText: 'Ángulo entre la bisectriz del surco troclear y la línea del surco a la cresta rotuliana. Negativo (−) = medial (normal); Positivo (+) = lateral. Normal: −6° ± 11° (límite superior normal ≤ +16°; > +16° = subluxación lateral).',
      reference: 'Merchant AC, Mercer RL, Jacobsen RH, Cool CR. JBJS Am. 1974;56(7):1391–1396.',
      calculate(points) {
        const [cl, sulcus, cm, ridge] = points;
        const dirL = normalize(cl.x - sulcus.x, cl.y - sulcus.y);
        const dirM = normalize(cm.x - sulcus.x, cm.y - sulcus.y);
        const bisector = normalize(dirL.x + dirM.x, dirL.y + dirM.y);
        // (dirL - dirM) es estrictamente perpendicular a la bisectriz y apunta hacia LATERAL (invariante a izq/der)
        const latPerp = normalize(dirL.x - dirM.x, dirL.y - dirM.y);
        const vRidge = normalize(ridge.x - sulcus.x, ridge.y - sulcus.y);

        const dot = clamp(bisector.x * vRidge.x + bisector.y * vRidge.y, -1, 1);
        const mag = Math.acos(dot) * DEG;
        const sideSign = vRidge.x * latPerp.x + vRidge.y * latPerp.y >= 0 ? 1 : -1;
        const value = sideSign * mag;

        const evalRes = evaluateClinicalRange(value, {
          min: -20,
          max: 16,
          ideal: -6,
          unit: '°',
          mildMargin: 8,
          normalLabel: '−6° ± 11° (normal ≤ +16°)',
          lowText: 'Desplazamiento medial acentuado (<−20°)',
          highText: 'Subluxación lateral de rótula (>+16° — inestabilidad patelofemoral)'
        });

        const sign = value > 0 ? '+' : '';
        const dirTag = value > 0.5 ? 'lat.' : value < -0.5 ? 'med.' : 'centrada';

        return {
          value,
          displayValue: `${sign}${value.toFixed(1)}° (${dirTag})`,
          normalText: evalRes.normalText,
          deficitText: evalRes.deficitText,
          status: evalRes.status,
          bisector
        };
      },
      draw(ctx, engine, m) {
        const [cl, sulcus, cm, ridge] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.2;
        const auxLw = Math.max(1.2, lw * 0.65);

        drawSegment(ctx, engine, cl, sulcus, { color: '#94a3b8', width: auxLw });
        drawSegment(ctx, engine, sulcus, cm, { color: '#94a3b8', width: auxLw });

        const bis = m.result.bisector || { x: 0, y: -1 };
        const span = Math.max(55, distance(sulcus, ridge) * 1.25);
        const bisEnd = { x: sulcus.x + bis.x * span, y: sulcus.y + bis.y * span };

        drawSegment(ctx, engine, sulcus, bisEnd, { color: '#38bdf8', width: auxLw, dashed: true });
        drawSegment(ctx, engine, sulcus, ridge, { color, width: lw });

        drawPoint(ctx, engine, cl, '#94a3b8', 'CL');
        drawPoint(ctx, engine, sulcus, '#38bdf8', 'Surco');
        drawPoint(ctx, engine, cm, '#94a3b8', 'CM');
        drawPoint(ctx, engine, ridge, color, 'Cresta');

        drawMeasurementBox(ctx, engine, m, midpoint(sulcus, ridge), {
          color,
          title: 'Merchant'
        });
      }
    },

    /* ============================================================
       16. HUNDIMIENTO DE MESETA TIBIAL — SCHATZKER (AP, mm)
       ============================================================ */
    {
      id: 'knee_plateau_depression',
      name: 'Hundimiento Meseta (Schatzker)',
      shortName: 'Hundimiento',
      fullName: 'Depresión / hundimiento articular de meseta tibial respecto al platillo intacto (mm)',
      icon: '⚡',
      pointsRequired: 3,
      requiresCalibration: true,
      pointLabels: ['B1', 'B2', 'Hund.'],
      promptSteps: [
        'Paso 1/3: Marque un extremo de la línea articular intacta del platillo tibial (B1).',
        'Paso 2/3: Marque el otro extremo de la línea articular intacta (B2 — define el nivel anatómico).',
        'Paso 3/3: Marque el fondo más distal del fragmento articular hundido (Hund.).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M40 34 L94 34 L98 54 L132 54 L138 34 L144 82 L44 82 Z" stroke="#64748b" stroke-width="1.8" fill="rgba(148,163,184,0.06)"/>
          <line x1="34" y1="34" x2="146" y2="34" stroke="#38bdf8" stroke-width="1.7" stroke-dasharray="4 3"/>
          <line x1="114" y1="34" x2="114" y2="54" stroke="#ef4444" stroke-width="2.6"/>
          <circle cx="48" cy="34" r="3" fill="#38bdf8"/><text x="36" y="25" fill="#38bdf8" font-size="8.5">B1</text>
          <circle cx="88" cy="34" r="3" fill="#38bdf8"/><text x="80" y="25" fill="#38bdf8" font-size="8.5">B2</text>
          <circle cx="114" cy="54" r="3.4" fill="#ef4444"/><text x="122" y="61" fill="#ef4444" font-size="8.5">Hund.</text>
        </svg>
      `,
      guideText: 'Mide el hundimiento articular perpendicular a la línea del platillo intacto en fracturas de meseta tibial (Schatzker II–VI). <2–3 mm = congruente; ≥3 mm (y especialmente ≥5 mm) indica elevación articular, injerto y osteosíntesis.',
      reference: 'Schatzker J, McBroom R, Bruce D. Clin Orthop Relat Res. 1979;(138):94–104; Honkonen SE. J Orthop Trauma. 1994;8(4):330–337.',
      calculate(points, calibration) {
        const [b1, b2, dep] = points;
        const { distance: pxDist, projection } = perpendicularDistance(dep, b1, b2);
        const mm = calibration.pxToMm(pxDist);

        let status = 'normal';
        let deficitText = 'Congruencia articular preservada (<2.0 mm).';
        if (mm >= 5.0) {
          status = 'severe';
          deficitText = 'Hundimiento severo (≥5.0 mm): indicación clara de elevación articular, aporte de injerto y fijación.';
        } else if (mm >= 3.0) {
          status = 'severe';
          deficitText = 'Hundimiento significativo (3.0–4.9 mm): supera umbral quirúrgico habitual en pacientes activos (valorar inestabilidad en valgo/varo).';
        } else if (mm >= 2.0) {
          status = 'mild';
          deficitText = 'Hundimiento limítrofe (2.0–2.9 mm): valorar TC 3D y estabilidad bajo estrés.';
        }

        return {
          value: mm,
          displayValue: `${mm.toFixed(1)} mm`,
          normalText: '< 2.0–3.0 mm (quirúrgico si ≥3–5 mm)',
          deficitText,
          status,
          projection
        };
      },
      draw(ctx, engine, m) {
        const [b1, b2, dep] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.2;
        const proj = m.result.projection || projectPointOnLine(dep, b1, b2);

        drawExtendedAxis(ctx, engine, b1, b2, 70, { color: '#38bdf8', width: Math.max(1.4, lw * 0.75), dashed: true });
        drawSegment(ctx, engine, proj, dep, { color, width: lw + 0.6 });

        drawPoint(ctx, engine, b1, '#38bdf8', 'B1');
        drawPoint(ctx, engine, b2, '#38bdf8', 'B2');
        drawPoint(ctx, engine, dep, color, 'Hund.');

        drawMeasurementBox(ctx, engine, m, midpoint(proj, dep), {
          color,
          title: 'Hundimiento'
        });
      }
    },

    /* ============================================================
       17. ESPACIO ARTICULAR FEMOROTIBIAL — GONARTROSIS (AP CARGA, mm)
       ============================================================ */
    {
      id: 'knee_joint_space',
      name: 'Espacio Articular Rodilla (mm)',
      shortName: 'Esp. Rodilla',
      fullName: 'Espacio articular femorotibial mínimo en AP en carga / Rosenberg (mm)',
      icon: '🔍',
      pointsRequired: 2,
      requiresCalibration: true,
      pointLabels: ['Fém.', 'Tib.'],
      promptSteps: [
        'Paso 1/2: Marque la cortical subcondral del cóndilo FEMORAL en el punto de menor espacio (Fém.).',
        'Paso 2/2: Marque la cortical subcondral enfrentada del platillo TIBIAL (Tib.).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M46 22 C60 40 80 40 90 32 C100 40 120 40 134 22" stroke="#64748b" stroke-width="2"/>
          <path d="M46 56 L134 56" stroke="#64748b" stroke-width="2"/>
          <line x1="68" y1="36" x2="68" y2="56" stroke="#10b981" stroke-width="2.5"/>
          <circle cx="68" cy="36" r="3.2" fill="#38bdf8"/><text x="38" y="34" fill="#38bdf8" font-size="8.5">Fém.</text>
          <circle cx="68" cy="56" r="3.2" fill="#10b981"/><text x="38" y="69" fill="#10b981" font-size="8.5">Tib.</text>
        </svg>
      `,
      guideText: 'Normal en AP en carga: 4.0–6.0 mm (medial ~4–5 mm, lateral ~5–6 mm). <3.0 mm indica estrechamiento moderado; <2.0 mm indica pinzamiento severo (gonartrosis avanzada Kellgren–Lawrence III–IV / Ahlbäck).',
      reference: 'Kellgren JH, Lawrence JS. Ann Rheum Dis. 1957;16(4):494–502; Ahlbäck S. Acta Radiol Diagn. 1968;277:7–72.',
      calculate(points, calibration) {
        const [p1, p2] = points;
        const mm = calibration.getDistanceMm(p1, p2);

        const evalRes = evaluateClinicalRange(mm, {
          min: 4.0,
          max: 6.5,
          ideal: 5.0,
          unit: ' mm',
          mildMargin: 1.5,
          normalLabel: '4.0 a 6.5 mm (medial ~4–5 · lat. ~5–6 mm)',
          lowText: mm < 2.0
            ? 'Pinzamiento articular severo (<2.0 mm — gonartrosis avanzada KL III–IV)'
            : 'Estrechamiento articular moderado (2.0–3.9 mm — gonartrosis incipiente/moderada)',
          highText: 'Espacio articular aumentado (valorar bostezo contralateral o magnificación)'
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
        drawPoint(ctx, engine, p1, color, 'Fém.');
        drawPoint(ctx, engine, p2, color, 'Tib.');

        drawMeasurementBox(ctx, engine, m, midpoint(p1, p2), {
          color,
          title: 'Esp. Rodilla'
        });
      }
    }
  ]
};
