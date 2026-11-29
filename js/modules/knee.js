/**
 * TraumaPlan — Módulo Anatómico: Rodilla (Fémur Distal, Tibia Proximal y Ejes de Paley)
 * Incluye: mLDFA, mMPTA, HKA, MAD, JLCA, Slope Tibial (PPTA), PDFA e Insall-Salvati.
 * Cálculos invariantes a lateralidad (izq/der) y cuadros con nombre abreviado + resultado.
 */

import {
  DEG,
  normalize,
  distance,
  midpoint,
  angle3Points,
  angleBetweenLines,
  perpendicularDistance,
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
      name: 'mLDFA (Fémur Distal)',
      shortName: 'mLDFA',
      icon: '📐',
      pointsRequired: 4,
      requiresCalibration: false,
      pointLabels: ['CF', 'CR', 'Lat.', 'Med.'],
      promptSteps: [
        'Paso 1/4: Marque el centro de la cabeza femoral (CF).',
        'Paso 2/4: Marque el centro de la rodilla / escotadura intercondílea (CR).',
        'Paso 3/4: Marque el punto más distal del cóndilo femoral LATERAL.',
        'Paso 4/4: Marque el punto más distal del cóndilo femoral MEDIAL.'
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
      guideText: 'Normal: 85°–90° (ideal 87.5°). >90° indica varo femoral distal; <85° indica valgo femoral distal.',
      calculate(points) {
        const [p1, p2, p3, p4] = points;
        // Eje mecánico hacia proximal (rodilla -> cabeza femoral)
        const upAxis = normalize(p1.x - p2.x, p1.y - p2.y);
        // Línea articular hacia lateral (medial -> lateral)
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
          lowText: 'Deformidad en valgo femoral distal',
          highText: 'Deformidad en varo femoral distal'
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
       2. mMPTA — ÁNGULO TIBIAL PROXIMAL MEDIAL MECÁNICO (AP)
       ============================================================ */
    {
      id: 'knee_mmpta',
      name: 'mMPTA (Tibia Proximal)',
      shortName: 'mMPTA',
      icon: '📏',
      pointsRequired: 4,
      requiresCalibration: false,
      pointLabels: ['CR', 'CT', 'Med.', 'Lat.'],
      promptSteps: [
        'Paso 1/4: Marque el centro de la rodilla / espinas tibiales (CR).',
        'Paso 2/4: Marque el centro del tobillo / plafón tibial (CT).',
        'Paso 3/4: Marque el borde MEDIAL del platillo tibial.',
        'Paso 4/4: Marque el borde LATERAL del platillo tibial.'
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
      guideText: 'Normal: 85°–90° (ideal 87.5°). <85° indica varo tibial proximal; >90° indica valgo tibial proximal.',
      calculate(points) {
        const [p1, p2, p3, p4] = points;
        // Eje mecánico tibial hacia distal (rodilla -> tobillo)
        const downAxis = normalize(p2.x - p1.x, p2.y - p1.y);
        // Línea del platillo hacia medial (lateral -> medial)
        const toMedial = normalize(p3.x - p4.x, p3.y - p4.y);
        const dot = clamp(downAxis.x * toMedial.x + downAxis.y * toMedial.y, -1, 1);
        const value = Math.acos(dot) * DEG;

        const evalRes = evaluateClinicalRange(value, {
          min: 85,
          max: 90,
          ideal: 87.5,
          unit: '°',
          mildMargin: 4,
          normalLabel: '85° a 90° (ideal 87.5°)',
          lowText: 'Deformidad en varo tibial proximal',
          highText: 'Deformidad en valgo tibial proximal'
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
       3. HKA — ÁNGULO CADERA-RODILLA-TOBILLO (AP)
       ============================================================ */
    {
      id: 'knee_hka',
      name: 'HKA (Eje Mecánico Global)',
      shortName: 'HKA',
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
      guideText: 'Ángulo global entre el eje mecánico femoral y tibial. Normal: 180° ± 3° (177°–180°).',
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
       4. MAD — DESVIACIÓN DEL EJE MECÁNICO (AP — CALIBRADO mm)
       ============================================================ */
    {
      id: 'knee_mad',
      name: 'MAD (Desviación Eje Mec.)',
      shortName: 'MAD',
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
      guideText: 'Distancia perpendicular desde el centro de la rodilla al eje mecánico (Mikulicz). Normal: 0–15 mm (ideal 8 mm medial).',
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
          normalLabel: '0 a 15 mm (ideal 8 mm)',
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
       5. JLCA — ÁNGULO DE CONVERGENCIA ARTICULAR (AP)
       ============================================================ */
    {
      id: 'knee_jlca',
      name: 'JLCA (Convergencia Articular)',
      shortName: 'JLCA',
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
      guideText: 'Ángulo entre las superficies articulares femoral distal y tibial proximal. Normal: 0°–2° (>2° indica desgaste o bostezo).',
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
          highText: 'Convergencia articular aumentada (bostezo / colapso intraarticular)'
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
       6. SLOPE TIBIAL / PPTA (LATERAL)
       ============================================================ */
    {
      id: 'knee_tibial_slope',
      name: 'Slope Tibial / PPTA (Lat)',
      shortName: 'Slope / PPTA',
      icon: '📐',
      pointsRequired: 4,
      requiresCalibration: false,
      pointLabels: ['P1', 'P2', 'Ant.', 'Post.'],
      promptSteps: [
        'Paso 1/4: Marque el centro proximal de la diáfisis tibial en perfil (P1).',
        'Paso 2/4: Marque el centro distal de la diáfisis tibial hacia el tobillo (P2).',
        'Paso 3/4: Marque el borde ANTERIOR del platillo tibial.',
        'Paso 4/4: Marque el borde POSTERIOR del platillo tibial.'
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
      guideText: 'Pendiente posterior del platillo tibial (Slope = 90° − PPTA). Normal: Slope 6°–13° (PPTA 77°–84°).',
      calculate(points) {
        const [p1, p2, p3, p4] = points;
        const downAxis = normalize(p2.x - p1.x, p2.y - p1.y);
        const toPosterior = normalize(p4.x - p3.x, p4.y - p3.y);
        const dot = clamp(downAxis.x * toPosterior.x + downAxis.y * toPosterior.y, -1, 1);
        const ppta = Math.acos(dot) * DEG;
        const slope = 90 - ppta;

        const evalRes = evaluateClinicalRange(slope, {
          min: 5,
          max: 13,
          ideal: 9,
          unit: '°',
          mildMargin: 4,
          normalLabel: '5° a 13° (PPTA 77°–85°)',
          lowText: slope < 0 ? 'Slope invertido / recurvatum tibial' : 'Slope tibial disminuido',
          highText: 'Slope tibial posterior aumentado'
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
       7. PDFA — ÁNGULO FEMORAL DISTAL POSTERIOR (LATERAL)
       ============================================================ */
    {
      id: 'knee_pdfa',
      name: 'PDFA (Fémur Distal Lat.)',
      shortName: 'PDFA',
      icon: '↪️',
      pointsRequired: 4,
      requiresCalibration: false,
      pointLabels: ['P1', 'P2', 'Ant.', 'Post.'],
      promptSteps: [
        'Paso 1/4: Marque el centro proximal de la diáfisis femoral en perfil (P1).',
        'Paso 2/4: Marque el centro distal de la diáfisis femoral hacia rodilla (P2).',
        'Paso 3/4: Marque la unión ANTERIOR de los cóndilos / línea fisaria.',
        'Paso 4/4: Marque la unión POSTERIOR de los cóndilos femorales.'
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
      guideText: 'Orientación sagital del fémur distal (aPDFA). Normal: 79°–87° (ideal 83°). >87° = recurvatum; <79° = flexum.',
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
          lowText: 'Deformidad en flexión / procurvatum femoral distal',
          highText: 'Deformidad en recurvatum / extensión femoral distal'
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
       8. ÍNDICE DE INSALL-SALVATI (LATERAL — COCIENTE SIN CALIBRAR)
       ============================================================ */
    {
      id: 'knee_insall_salvati',
      name: 'Insall-Salvati (Altura Rótula)',
      shortName: 'Insall-Salvati',
      icon: '🦴',
      pointsRequired: 3,
      requiresCalibration: false,
      pointLabels: ['Sup.', 'Inf.', 'TAT'],
      promptSteps: [
        'Paso 1/3: Marque el polo SUPERIOR de la rótula.',
        'Paso 2/3: Marque el polo INFERIOR de la rótula.',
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
      guideText: 'Cociente LT / LP (tendón rotuliano dividido entre longitud rotuliana). Normal: 0.80–1.20.',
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
          lowText: 'Rótula baja (Patella baja)',
          highText: 'Rótula alta (Patella alta)'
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
    }
  ]
};
