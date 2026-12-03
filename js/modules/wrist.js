/**
 * TraumaPlan — Módulo Anatómico: Antebrazo, Radio Distal y Carpo (wrist.js)
 * Incluye 13 mediciones clínicas estandarizadas con referencias bibliográficas:
 *  - Radio Distal AP/PA: Inclinación Radial, Altura Radial, Varianza Cubital, Escalón Articular, Espacio ARCD (DRUJ)
 *  - Radio Distal Lateral: Inclinación Volar (Volar Tilt), Ángulo de la Lágrima (Medoff), Distancia AP Articular
 *  - Inestabilidad y Colapso del Carpo: Escafolunar, Radiolunar, Capitolunar, Espacio Escafolunar (Terry-Thomas),
 *    Índice de Altura Carpiana Revisado (Nattrass rCHR)
 * Todos los cálculos son invariantes a lateralidad (izq/der).
 */

import {
  DEG,
  normalize,
  distance,
  midpoint,
  angleBetweenLines,
  projectPointOnLine,
  distanceAlongAxis,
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

function drawPerpendicularAt(ctx, engine, origin, axisP1, axisP2, halfLen = 65, color = '#94a3b8', width = 1.3) {
  const dir = normalize(axisP2.x - axisP1.x, axisP2.y - axisP1.y);
  const perp = { x: -dir.y, y: dir.x };
  const a = { x: origin.x - perp.x * halfLen, y: origin.y - perp.y * halfLen };
  const b = { x: origin.x + perp.x * halfLen, y: origin.y + perp.y * halfLen };
  drawSegment(ctx, engine, a, b, { color, width, dashed: true });
}

export const wristModule = {
  id: 'wrist',
  name: 'Antebrazo y Muñeca',
  tools: [
    /* ============================================================
       1. INCLINACIÓN RADIAL (PA / AP)
       ============================================================ */
    {
      id: 'radial_inclination',
      name: 'Inclinación Radial (AP)',
      shortName: 'Inc. Radial',
      fullName: 'Inclinación radial articular en proyección PA/AP',
      icon: '📐',
      pointsRequired: 4,
      requiresCalibration: false,
      pointLabels: ['P1', 'P2', 'Est.', 'Cub.'],
      promptSteps: [
        'Paso 1/4: Marque el centro proximal de la diáfisis radial (P1).',
        'Paso 2/4: Marque el centro distal de la diáfisis radial (P2, hacia la muñeca).',
        'Paso 3/4: Marque la punta de la estiloides radial (Est.).',
        'Paso 4/4: Marque la esquina cubital distal de la superficie articular del radio (Cub.).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M58 84 L60 44 L52 24 L98 36 L94 48 L92 84" stroke="#64748b" stroke-width="2" fill="rgba(148,163,184,0.08)"/>
          <line x1="76" y1="82" x2="76" y2="18" stroke="#38bdf8" stroke-width="1.6" stroke-dasharray="4 3"/>
          <line x1="42" y1="36" x2="112" y2="36" stroke="#94a3b8" stroke-width="1.2" stroke-dasharray="3 3"/>
          <line x1="52" y1="24" x2="98" y2="36" stroke="#f59e0b" stroke-width="2"/>
          <circle cx="76" cy="74" r="3.5" fill="#38bdf8"/><text x="82" y="77" fill="#38bdf8" font-size="9">P1</text>
          <circle cx="76" cy="48" r="3.5" fill="#38bdf8"/><text x="82" y="51" fill="#38bdf8" font-size="9">P2</text>
          <circle cx="52" cy="24" r="3.5" fill="#f59e0b"/><text x="28" y="22" fill="#f59e0b" font-size="9">P3 Est.</text>
          <circle cx="98" cy="36" r="3.5" fill="#f59e0b"/><text x="103" y="38" fill="#f59e0b" font-size="9">P4 Cub.</text>
        </svg>
      `,
      guideText: 'Normal: 19°–25° (ideal 22°–23°). Una pérdida >5° respecto al lado sano (o <15°) se asocia a pérdida de fuerza de prensión y sobrecarga cubital.',
      reference: 'Mann FA, Wilson AJ, Gilula LA. J Hand Surg Am. 1992;17(1):11–18; Medoff RJ. Hand Clin. 2005;21(3):279–288.',
      calculate(points) {
        const [p1, p2, p3, p4] = points;
        const axisDir = normalize(p2.x - p1.x, p2.y - p1.y);
        const jointVec = normalize(p3.x - p4.x, p3.y - p4.y);
        const sinAngle = clamp(jointVec.x * axisDir.x + jointVec.y * axisDir.y, -1, 1);
        const value = Math.asin(sinAngle) * DEG;

        const evalRes = evaluateClinicalRange(value, {
          min: 19,
          max: 25,
          ideal: 22,
          unit: '°',
          mildMargin: 5,
          normalLabel: '19° a 25° (ideal 22°–23°)',
          lowText: 'Pérdida de inclinación radial (colapso radial)',
          highText: 'Aumento de inclinación radial'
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
        const auxLw = Math.max(1.2, lw * 0.65);

        drawExtendedAxis(ctx, engine, p1, p2, 65, { color, width: auxLw, dashed: true });
        drawPerpendicularAt(ctx, engine, p4, p1, p2, 75, '#94a3b8', auxLw);
        drawSegment(ctx, engine, p3, p4, { color, width: lw });

        drawPoint(ctx, engine, p1, color, 'P1');
        drawPoint(ctx, engine, p2, color, 'P2');
        drawPoint(ctx, engine, p3, color, 'Est.');
        drawPoint(ctx, engine, p4, color, 'Cub.');

        drawMeasurementBox(ctx, engine, m, midpoint(p3, p4), {
          color,
          title: 'Inc. Radial'
        });
      }
    },

    /* ============================================================
       2. INCLINACIÓN VOLAR / PALMAR (LATERAL)
       ============================================================ */
    {
      id: 'volar_tilt',
      name: 'Inclinación Volar (Lat)',
      shortName: 'Tilt Volar',
      fullName: 'Inclinación palmar/volar de la superficie articular radial (Lateral)',
      icon: '↪️',
      pointsRequired: 4,
      requiresCalibration: false,
      pointLabels: ['P1', 'P2', 'Dorsal', 'Volar'],
      promptSteps: [
        'Paso 1/4: Marque el centro proximal de la diáfisis radial en perfil (P1).',
        'Paso 2/4: Marque el centro distal de la diáfisis radial (P2, hacia la muñeca).',
        'Paso 3/4: Marque el labio DORSAL de la superficie articular del radio.',
        'Paso 4/4: Marque el labio VOLAR (palmar) de la superficie articular del radio.'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M68 84 L68 42 L60 22 L106 34 L100 48 L96 84" stroke="#64748b" stroke-width="2" fill="rgba(148,163,184,0.08)"/>
          <line x1="82" y1="82" x2="82" y2="16" stroke="#38bdf8" stroke-width="1.6" stroke-dasharray="4 3"/>
          <line x1="48" y1="28" x2="118" y2="28" stroke="#94a3b8" stroke-width="1.2" stroke-dasharray="3 3"/>
          <line x1="60" y1="22" x2="106" y2="34" stroke="#10b981" stroke-width="2"/>
          <circle cx="82" cy="74" r="3.5" fill="#38bdf8"/><text x="88" y="77" fill="#38bdf8" font-size="9">P1</text>
          <circle cx="82" cy="48" r="3.5" fill="#38bdf8"/><text x="88" y="51" fill="#38bdf8" font-size="9">P2</text>
          <circle cx="60" cy="22" r="3.5" fill="#10b981"/><text x="20" y="21" fill="#10b981" font-size="9">P3 Dorsal</text>
          <circle cx="106" cy="34" r="3.5" fill="#10b981"/><text x="111" y="37" fill="#10b981" font-size="9">P4 Volar</text>
        </svg>
      `,
      guideText: 'Normal: +10° a +15° volar (ideal +11°). Valor negativo (−) indica basculación dorsal (ej. Colles). Una inclinación dorsal >10° (< −10°) es criterio quirúrgico AAOS en pacientes activos.',
      reference: 'Medoff RJ. Hand Clin. 2005;21(3):279–288; Lafontaine M et al. Injury. 1989;20(4):208–210; AAOS Clinical Practice Guideline.',
      calculate(points) {
        const [p1, p2, p3, p4] = points;
        const axisDir = normalize(p2.x - p1.x, p2.y - p1.y);
        const jointVec = normalize(p3.x - p4.x, p3.y - p4.y);
        const sinAngle = clamp(jointVec.x * axisDir.x + jointVec.y * axisDir.y, -1, 1);
        const value = Math.asin(sinAngle) * DEG;

        const evalRes = evaluateClinicalRange(value, {
          min: 5,
          max: 18,
          ideal: 11,
          unit: '°',
          mildMargin: 15,
          normalLabel: '+10° a +15° volar (rango 5°–18°)',
          lowText: value < -10
            ? 'Basculación dorsal >10° (criterio quirúrgico AAOS)'
            : value < 0
            ? 'Basculación dorsal (pérdida de inclinación volar)'
            : 'Pérdida leve de inclinación volar',
          highText: 'Exceso de inclinación volar (valorar fractura de Smith / Barton volar)'
        });

        const sign = value > 0 ? '+' : '';
        const dirTag = value >= 0 ? 'volar' : 'dorsal';

        return {
          value,
          displayValue: `${sign}${value.toFixed(1)}° (${dirTag})`,
          normalText: evalRes.normalText,
          deficitText: evalRes.deficitText,
          status: evalRes.status
        };
      },
      draw(ctx, engine, m) {
        const [p1, p2, p3, p4] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.2;
        const auxLw = Math.max(1.2, lw * 0.65);
        const mid = midpoint(p3, p4);

        drawExtendedAxis(ctx, engine, p1, p2, 65, { color, width: auxLw, dashed: true });
        drawPerpendicularAt(ctx, engine, mid, p1, p2, 70, '#94a3b8', auxLw);
        drawSegment(ctx, engine, p3, p4, { color, width: lw });

        drawPoint(ctx, engine, p1, color, 'P1');
        drawPoint(ctx, engine, p2, color, 'P2');
        drawPoint(ctx, engine, p3, color, 'Dorsal');
        drawPoint(ctx, engine, p4, color, 'Volar');

        drawMeasurementBox(ctx, engine, m, mid, {
          color,
          title: 'Tilt Volar'
        });
      }
    },

    /* ============================================================
       3. ALTURA RADIAL (AP — CALIBRADO mm)
       ============================================================ */
    {
      id: 'radial_height',
      name: 'Altura Radial (mm)',
      shortName: 'Alt. Radial',
      fullName: 'Altura / longitud radial en proyección PA/AP (mm)',
      icon: '↕️',
      pointsRequired: 4,
      requiresCalibration: true,
      pointLabels: ['P1', 'P2', 'Est.', 'Cúb.'],
      promptSteps: [
        'Paso 1/4: Marque el centro proximal de la diáfisis radial (P1).',
        'Paso 2/4: Marque el centro distal de la diáfisis radial (P2, hacia distal).',
        'Paso 3/4: Marque la punta de la estiloides radial (Est.).',
        'Paso 4/4: Marque la superficie articular distal de la cabeza del cúbito (Cúb.).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M50 84 L52 44 L44 20 L86 34 L82 84" stroke="#64748b" stroke-width="2" fill="rgba(148,163,184,0.08)"/>
          <path d="M98 84 L98 38 C98 34 118 34 118 38 L118 84" stroke="#64748b" stroke-width="2" fill="rgba(148,163,184,0.05)"/>
          <line x1="68" y1="82" x2="68" y2="16" stroke="#38bdf8" stroke-width="1.5" stroke-dasharray="4 3"/>
          <line x1="44" y1="20" x2="124" y2="20" stroke="#f59e0b" stroke-width="1.4" stroke-dasharray="3 3"/>
          <line x1="44" y1="36" x2="124" y2="36" stroke="#f59e0b" stroke-width="1.4" stroke-dasharray="3 3"/>
          <line x1="122" y1="20" x2="122" y2="36" stroke="#10b981" stroke-width="2.2"/>
          <circle cx="44" cy="20" r="3.5" fill="#f59e0b"/><text x="16" y="21" fill="#f59e0b" font-size="9">P3 Est.</text>
          <circle cx="108" cy="36" r="3.5" fill="#f59e0b"/><text x="128" y="39" fill="#f59e0b" font-size="9">P4 Cúb.</text>
        </svg>
      `,
      guideText: 'Distancia paralela al eje radial entre la punta de la estiloides radial y la superficie distal del cúbito. Normal: 9–14 mm (ideal 11–12 mm). Acortamiento >3–5 mm es criterio quirúrgico.',
      reference: 'Mann FA, Wilson AJ, Gilula LA. J Hand Surg Am. 1992;17(1):11–18; Medoff RJ. Hand Clin. 2005;21(3):279–288.',
      calculate(points, calibration) {
        const [p1, p2, p3, p4] = points;
        const proj = distanceAlongAxis(p4, p3, p1, p2);
        const mm = calibration.pxToMm(proj.signed);

        const evalRes = evaluateClinicalRange(mm, {
          min: 9,
          max: 14,
          ideal: 11.5,
          unit: ' mm',
          mildMargin: 3,
          normalLabel: '9.0 a 14.0 mm (ideal 11.5 mm)',
          lowText: 'Acortamiento / pérdida de altura radial (valorar lesión CFCT / ARCD)',
          highText: 'Altura radial aumentada'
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
        const [p1, p2, p3, p4] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.2;
        const auxLw = Math.max(1.2, lw * 0.65);

        const projStyloid = projectPointOnLine(p3, p1, p2);
        const projUlna = projectPointOnLine(p4, p1, p2);

        drawExtendedAxis(ctx, engine, p1, p2, 60, { color, width: auxLw, dashed: true });
        drawSegment(ctx, engine, p3, projStyloid, { color, width: auxLw, dashed: true });
        drawSegment(ctx, engine, p4, projUlna, { color, width: auxLw, dashed: true });
        drawSegment(ctx, engine, projUlna, projStyloid, { color, width: lw + 0.6 });

        drawPoint(ctx, engine, p1, color, 'P1');
        drawPoint(ctx, engine, p2, color, 'P2');
        drawPoint(ctx, engine, p3, color, 'Est.');
        drawPoint(ctx, engine, p4, color, 'Cúb.');

        drawMeasurementBox(ctx, engine, m, midpoint(projUlna, projStyloid), {
          color,
          title: 'Alt. Radial'
        });
      }
    },

    /* ============================================================
       4. VARIANZA CUBITAL (AP — CALIBRADO mm)
       ============================================================ */
    {
      id: 'ulnar_variance',
      name: 'Varianza Cubital (mm)',
      shortName: 'Var. Cubital',
      fullName: 'Varianza cubital — método de perpendiculares (PA neutra, mm)',
      icon: '⚖️',
      pointsRequired: 4,
      requiresCalibration: true,
      pointLabels: ['P1', 'P2', 'Radio', 'Cúbito'],
      promptSteps: [
        'Paso 1/4: Marque el centro proximal de la diáfisis radial (P1).',
        'Paso 2/4: Marque el centro distal de la diáfisis radial (P2, hacia distal).',
        'Paso 3/4: Marque la esquina cubital de la fosa semilunar del radio (Radio).',
        'Paso 4/4: Marque la superficie articular distal de la cabeza del cúbito (Cúbito).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M50 84 L52 44 L44 24 L86 36 L82 84" stroke="#64748b" stroke-width="2" fill="rgba(148,163,184,0.08)"/>
          <path d="M98 84 L98 30 C98 26 118 26 118 30 L118 84" stroke="#64748b" stroke-width="2" fill="rgba(148,163,184,0.05)"/>
          <line x1="68" y1="82" x2="68" y2="18" stroke="#38bdf8" stroke-width="1.4" stroke-dasharray="4 3"/>
          <line x1="74" y1="36" x2="126" y2="36" stroke="#f59e0b" stroke-width="1.5" stroke-dasharray="3 3"/>
          <line x1="74" y1="27" x2="126" y2="27" stroke="#ef4444" stroke-width="1.5" stroke-dasharray="3 3"/>
          <circle cx="86" cy="36" r="3.5" fill="#f59e0b"/><text x="48" y="47" fill="#f59e0b" font-size="9">P3 Radio</text>
          <circle cx="108" cy="27" r="3.5" fill="#ef4444"/><text x="122" y="25" fill="#ef4444" font-size="9">P4 Cúbito</text>
        </svg>
      `,
      guideText: 'Positiva (+) = cúbito más distal que el radio (acortamiento radial / impactación cubitocarpiana; criterio quirúrgico si > +2 a +3 mm). Negativa (−) = cúbito más corto (asociado a Kienböck).',
      reference: 'Palmer AK, Glisson RR, Werner FW. J Hand Surg Am. 1982;7(4):376–379; Gelberman RH et al. JBJS Am. 1975.',
      calculate(points, calibration) {
        const [p1, p2, p3, p4] = points;
        const proj = distanceAlongAxis(p3, p4, p1, p2);
        const mm = calibration.pxToMm(proj.signed);

        const evalRes = evaluateClinicalRange(mm, {
          min: -2,
          max: 2,
          ideal: 0,
          unit: ' mm',
          mildMargin: 2,
          normalLabel: '−2.0 a +2.0 mm (neutra 0 mm)',
          lowText: 'Varianza cubital negativa (valorar enfermedad de Kienböck)',
          highText: 'Varianza cubital positiva (acortamiento radial / impactación cubital)'
        });

        const sign = mm > 0 ? '+' : '';
        return {
          value: mm,
          displayValue: `${sign}${mm.toFixed(1)} mm`,
          normalText: evalRes.normalText,
          deficitText: evalRes.deficitText,
          status: evalRes.status
        };
      },
      draw(ctx, engine, m) {
        const [p1, p2, p3, p4] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.2;
        const auxLw = Math.max(1.2, lw * 0.65);

        const projRad = projectPointOnLine(p3, p1, p2);
        const projUln = projectPointOnLine(p4, p1, p2);

        drawExtendedAxis(ctx, engine, p1, p2, 55, { color, width: auxLw, dashed: true });
        drawSegment(ctx, engine, p3, projRad, { color: '#94a3b8', width: auxLw, dashed: true });
        drawSegment(ctx, engine, p4, projUln, { color, width: auxLw, dashed: true });
        drawSegment(ctx, engine, projRad, projUln, { color, width: lw + 0.6 });

        drawPoint(ctx, engine, p1, color, 'P1');
        drawPoint(ctx, engine, p2, color, 'P2');
        drawPoint(ctx, engine, p3, color, 'Rad.');
        drawPoint(ctx, engine, p4, color, 'Cúb.');

        drawMeasurementBox(ctx, engine, m, midpoint(p3, p4), {
          color,
          title: 'Var. Cubital'
        });
      }
    },

    /* ============================================================
       5. ÁNGULO DE LA LÁGRIMA VOLAR — TEARDROP ANGLE (MEDOFF, LAT)
       ============================================================ */
    {
      id: 'wrist_teardrop_angle',
      name: 'Áng. Lágrima / Teardrop (Lat)',
      shortName: 'Teardrop',
      fullName: 'Ángulo de la lágrima volar — faceta semilunar volar (Medoff, Lateral)',
      icon: '💧',
      pointsRequired: 4,
      requiresCalibration: false,
      pointLabels: ['R1', 'R2', 'L1', 'L2'],
      promptSteps: [
        'Paso 1/4: Marque el centro proximal de la diáfisis radial en perfil (R1).',
        'Paso 2/4: Marque el centro distal de la diáfisis radial (R2).',
        'Paso 3/4: Marque el extremo proximal del eje central de la lágrima volar (L1).',
        'Paso 4/4: Marque la punta distal/volar de la lágrima — faceta semilunar volar (L2).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M68 84 L68 42 L62 24 L104 34 C112 36 112 46 102 48 L96 84" stroke="#64748b" stroke-width="1.8" fill="rgba(148,163,184,0.06)"/>
          <ellipse cx="101" cy="40" rx="9" ry="4.5" transform="rotate(-18 101 40)" stroke="#f59e0b" stroke-width="1.6" fill="rgba(245,158,11,0.12)"/>
          <line x1="82" y1="82" x2="82" y2="16" stroke="#38bdf8" stroke-width="1.7" stroke-dasharray="4 3"/>
          <line x1="78" y1="47" x2="116" y2="34" stroke="#f59e0b" stroke-width="2.2"/>
          <circle cx="82" cy="74" r="3" fill="#38bdf8"/><text x="58" y="77" fill="#38bdf8" font-size="8.5">R1</text>
          <circle cx="82" cy="52" r="3" fill="#38bdf8"/><text x="58" y="55" fill="#38bdf8" font-size="8.5">R2</text>
          <circle cx="92" cy="43" r="3" fill="#f59e0b"/><text x="90" y="57" fill="#f59e0b" font-size="8.5">L1</text>
          <circle cx="110" cy="36" r="3" fill="#f59e0b"/><text x="115" y="34" fill="#f59e0b" font-size="8.5">L2</text>
        </svg>
      `,
      guideText: 'Ángulo entre el eje central del radio y el eje de la "lágrima" (reborde volar de la fosa semilunar). Normal: 65°–75° (media 70° ± 4°). Un valor <45°–50° revela depresión/incongruencia de la faceta semilunar volar aunque el Volar Tilt global parezca normal.',
      reference: 'Medoff RJ. Hand Clin. 2005;21(3):279–288; Fujitani R et al. J Hand Surg Am. 2012;37(5):979–984.',
      calculate(points) {
        const [r1, r2, l1, l2] = points;
        const { acute } = angleBetweenLines(r1, r2, l1, l2);

        const evalRes = evaluateClinicalRange(acute, {
          min: 65,
          max: 75,
          ideal: 70,
          unit: '°',
          mildMargin: 15,
          normalLabel: '65° a 75° (media 70° ± 4°)',
          lowText: acute < 50
            ? 'Depresión severa de la lágrima (<50°): incongruencia de faceta semilunar volar'
            : 'Disminución del ángulo de la lágrima (valorar fragmento volar semilunar)',
          highText: 'Ángulo de la lágrima aumentado (>75°: rotación/inclinación volar excesiva)'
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
        const [r1, r2, l1, l2] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.2;

        drawExtendedAxis(ctx, engine, r1, r2, 55, { color, width: Math.max(1.4, lw * 0.75), dashed: true });
        drawExtendedAxis(ctx, engine, l1, l2, 32, { color, width: lw, dashed: false });

        drawPoint(ctx, engine, r1, color, 'R1');
        drawPoint(ctx, engine, r2, color, 'R2');
        drawPoint(ctx, engine, l1, color, 'L1');
        drawPoint(ctx, engine, l2, color, 'L2');

        drawMeasurementBox(ctx, engine, m, midpoint(l1, l2), {
          color,
          title: 'Teardrop'
        });
      }
    },

    /* ============================================================
       6. DISTANCIA AP ARTICULAR — FOSA SEMILUNAR (MEDOFF, LAT mm)
       ============================================================ */
    {
      id: 'wrist_ap_distance',
      name: 'Distancia AP Articular (Lat mm)',
      shortName: 'Dist. AP',
      fullName: 'Distancia anteroposterior entre labio dorsal y volar de la fosa semilunar (Medoff, mm)',
      icon: '↔️',
      pointsRequired: 2,
      requiresCalibration: true,
      pointLabels: ['Dorsal', 'Volar'],
      promptSteps: [
        'Paso 1/2: Marque el labio DORSAL de la fosa semilunar del radio en perfil (Dorsal).',
        'Paso 2/2: Marque el labio VOLAR de la fosa semilunar del radio en perfil (Volar).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M64 84 L64 42 L54 26 L118 36 L108 50 L102 84" stroke="#64748b" stroke-width="1.8" fill="rgba(148,163,184,0.06)"/>
          <line x1="54" y1="26" x2="118" y2="36" stroke="#38bdf8" stroke-width="2.4"/>
          <circle cx="54" cy="26" r="3.4" fill="#38bdf8"/><text x="20" y="24" fill="#38bdf8" font-size="8.5">Dorsal</text>
          <circle cx="118" cy="36" r="3.4" fill="#f59e0b"/><text x="124" y="38" fill="#f59e0b" font-size="8.5">Volar</text>
        </svg>
      `,
      guideText: 'Mide la separación entre los bordes dorsal y volar de la faceta semilunar en perfil. Normal: 17–21 mm (media ~19 mm). Un valor >22 mm indica separación/estallido intraarticular (die-punch o cizallamiento).',
      reference: 'Medoff RJ. Hand Clin. 2005;21(3):279–288.',
      calculate(points, calibration) {
        const [p1, p2] = points;
        const mm = calibration.getDistanceMm(p1, p2);

        const evalRes = evaluateClinicalRange(mm, {
          min: 17,
          max: 21,
          ideal: 19,
          unit: ' mm',
          mildMargin: 2.5,
          normalLabel: '17.0 a 21.0 mm (media 19 mm)',
          lowText: 'Distancia AP disminuida (valorar pérdida ósea o rotación)',
          highText: 'Ensanchamiento AP articular (>21 mm: separación de fragmentos dorsal y volar)'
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
        drawPoint(ctx, engine, p1, color, 'Dorsal');
        drawPoint(ctx, engine, p2, color, 'Volar');

        drawMeasurementBox(ctx, engine, m, midpoint(p1, p2), {
          color,
          title: 'Dist. AP'
        });
      }
    },

    /* ============================================================
       7. ESCALÓN / BRECHA ARTICULAR (mm)
       ============================================================ */
    {
      id: 'articular_step',
      name: 'Escalón Articular (mm)',
      shortName: 'Escalón Art.',
      fullName: 'Incongruencia / escalón intraarticular del radio distal (Knirk–Jupiter, mm)',
      icon: '⚡',
      pointsRequired: 2,
      requiresCalibration: true,
      pointLabels: ['A', 'B'],
      promptSteps: [
        'Paso 1/2: Marque un extremo del escalón o brecha intraarticular (A).',
        'Paso 2/2: Marque el extremo opuesto del desplazamiento articular (B).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M36 52 L84 52 L84 36 L142 36" stroke="#94a3b8" stroke-width="2.4" stroke-linejoin="round"/>
          <line x1="84" y1="36" x2="84" y2="52" stroke="#ef4444" stroke-width="3"/>
          <circle cx="84" cy="36" r="4" fill="#ef4444"/><text x="92" y="33" fill="#ef4444" font-size="9">A</text>
          <circle cx="84" cy="52" r="4" fill="#ef4444"/><text x="92" y="61" fill="#ef4444" font-size="9">B</text>
          <text x="52" y="76" fill="#94a3b8" font-size="9">Criterio quirúrgico: ≥ 2.0 mm</text>
        </svg>
      `,
      guideText: 'Mide incongruencia o escalón intraarticular en milímetros. Un escalón ≥2.0 mm se asocia a artrosis postraumática en adultos jóvenes y es indicación de reducción anatómica.',
      reference: 'Knirk JL, Jupiter JB. JBJS Am. 1986;68(5):647–659; AAOS Clinical Practice Guideline.',
      calculate(points, calibration) {
        const [p1, p2] = points;
        const mm = calibration.getDistanceMm(p1, p2);

        const evalRes = evaluateClinicalRange(mm, {
          min: 0,
          max: 1.9,
          ideal: 0,
          unit: ' mm',
          mildMargin: 1,
          normalLabel: '< 2.0 mm (congruencia articular)',
          lowText: 'Sin escalón',
          highText: 'Incongruencia articular significativa (≥ 2.0 mm — criterio quirúrgico)'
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
        drawPoint(ctx, engine, p1, color, 'A');
        drawPoint(ctx, engine, p2, color, 'B');

        drawMeasurementBox(ctx, engine, m, midpoint(p1, p2), {
          color,
          title: 'Escalón Art.'
        });
      }
    },

    /* ============================================================
       8. ESPACIO RADIOCUBITAL DISTAL — ARCD / DRUJ (PA, mm)
       ============================================================ */
    {
      id: 'wrist_druj_gap',
      name: 'Espacio ARCD / DRUJ (PA mm)',
      shortName: 'ARCD',
      fullName: 'Espacio articular radiocubital distal en PA neutra (mm)',
      icon: '📏',
      pointsRequired: 2,
      requiresCalibration: true,
      pointLabels: ['Rad.', 'Cúb.'],
      promptSteps: [
        'Paso 1/2: Marque la cortical de la escotadura sigmoidea del RADIO distal (Rad.).',
        'Paso 2/2: Marque la cortical enfrentada de la cabeza del CÚBITO distal (Cúb.).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M44 82 L44 36 L84 36 L84 82" stroke="#64748b" stroke-width="1.8" fill="rgba(148,163,184,0.06)"/>
          <path d="M100 82 L100 38 C100 32 126 32 126 38 L126 82" stroke="#64748b" stroke-width="1.8" fill="rgba(148,163,184,0.05)"/>
          <line x1="84" y1="50" x2="100" y2="50" stroke="#ef4444" stroke-width="2.6"/>
          <circle cx="84" cy="50" r="3.2" fill="#38bdf8"/><text x="54" y="53" fill="#38bdf8" font-size="8.5">Rad.</text>
          <circle cx="100" cy="50" r="3.2" fill="#ef4444"/><text x="106" y="53" fill="#ef4444" font-size="8.5">Cúb.</text>
        </svg>
      `,
      guideText: 'Normal en PA neutra: 1.0–2.5 mm (media ~1.7 mm). Una diástasis >3.0 mm sugiere inestabilidad de la ARCD (lesión del CFCT o fractura-luxación de Galeazzi).',
      reference: 'Mino DE, Palmer AK, Levinsohn EM. JBJS Am. 1983;65(2):247–251; Fujitani R et al. J Hand Surg Am. 2011.',
      calculate(points, calibration) {
        const [p1, p2] = points;
        const mm = calibration.getDistanceMm(p1, p2);

        const evalRes = evaluateClinicalRange(mm, {
          min: 1.0,
          max: 2.5,
          ideal: 1.7,
          unit: ' mm',
          mildMargin: 1.0,
          normalLabel: '1.0 a 2.5 mm (diástasis si >3.0 mm)',
          lowText: 'Estrechamiento / artrosis radiocubital distal (o superposición rotacional)',
          highText: mm >= 3.0
            ? 'Diástasis ARCD (≥3.0 mm): alta sospecha de inestabilidad / lesión CFCT'
            : 'Espacio ARCD limítrofe (2.6–2.9 mm): comparar con contralateral'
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
        drawPoint(ctx, engine, p1, color, 'Rad.');
        drawPoint(ctx, engine, p2, color, 'Cúb.');

        drawMeasurementBox(ctx, engine, m, midpoint(p1, p2), {
          color,
          title: 'ARCD'
        });
      }
    },

    /* ============================================================
       9. ÁNGULO ESCAFOLUNAR (LATERAL — DISI / VISI)
       ============================================================ */
    {
      id: 'scapholunate_angle',
      name: 'Ángulo Escafolunar (Lat)',
      shortName: 'Escafolunar',
      fullName: 'Ángulo escafolunar en perfil estricto (DISI / VISI)',
      icon: '🦴',
      pointsRequired: 4,
      requiresCalibration: false,
      pointLabels: ['E1', 'E2', 'S1', 'S2'],
      promptSteps: [
        'Paso 1/4: Marque el polo proximal del escafoides (tangente volar, E1).',
        'Paso 2/4: Marque el polo distal del escafoides (define el eje del escafoides, E2).',
        'Paso 3/4: Marque el punto proximal del eje del semilunar (perpendicular a sus cuernos, S1).',
        'Paso 4/4: Marque el punto distal del eje del semilunar (S2).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <ellipse cx="78" cy="48" rx="18" ry="10" transform="rotate(-48 78 48)" stroke="#38bdf8" stroke-width="1.8" fill="rgba(56,189,248,0.08)"/>
          <path d="M98 34 C112 38, 112 58, 98 62 C104 52, 104 44, 98 34 Z" stroke="#f59e0b" stroke-width="1.8" fill="rgba(245,158,11,0.1)"/>
          <line x1="62" y1="68" x2="96" y2="26" stroke="#38bdf8" stroke-width="2"/>
          <line x1="102" y1="74" x2="102" y2="20" stroke="#f59e0b" stroke-width="2"/>
          <text x="20" y="74" fill="#38bdf8" font-size="9">Eje Escafoides</text>
          <text x="112" y="26" fill="#f59e0b" font-size="9">Eje Semilunar</text>
        </svg>
      `,
      guideText: 'Normal: 30°–60° (media 47°). >60° (definitivo >70°) indica inestabilidad DISI / disociación escafolunar; <30° sugiere inestabilidad VISI (lesión lunopiramidal).',
      reference: 'Linscheid RL, Dobyns JH, Beabout JW, Bryan RS. JBJS Am. 1972;54(8):1612–1632; Larsen CF et al. J Hand Surg Am. 1991.',
      calculate(points) {
        const [p1, p2, p3, p4] = points;
        const { acute } = angleBetweenLines(p1, p2, p3, p4);

        const evalRes = evaluateClinicalRange(acute, {
          min: 30,
          max: 60,
          ideal: 47,
          unit: '°',
          mildMargin: 10,
          normalLabel: '30° a 60° (ideal 47°)',
          lowText: 'Ángulo escafolunar disminuido (<30°: valorar VISI)',
          highText: acute > 70
            ? 'Ángulo escafolunar >70°: DISI / disociación escafolunar definitiva'
            : 'Ángulo escafolunar aumentado (61°–70°: sospecha de DISI / lesión SL)'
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
        const [p1, p2, p3, p4] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.2;

        drawExtendedAxis(ctx, engine, p1, p2, 35, { color, width: lw, dashed: false });
        drawExtendedAxis(ctx, engine, p3, p4, 35, { color, width: lw, dashed: true });

        drawPoint(ctx, engine, p1, color, 'E1');
        drawPoint(ctx, engine, p2, color, 'E2');
        drawPoint(ctx, engine, p3, color, 'S1');
        drawPoint(ctx, engine, p4, color, 'S2');

        drawMeasurementBox(ctx, engine, m, midpoint(p2, p4), {
          color,
          title: 'Escafolunar'
        });
      }
    },

    /* ============================================================
       10. ÁNGULO RADIOLUNAR (LATERAL — DISI / VISI)
       ============================================================ */
    {
      id: 'wrist_radiolunate_angle',
      name: 'Ángulo Radiolunar (Lat)',
      shortName: 'Radiolunar',
      fullName: 'Ángulo radiolunar en perfil estricto — colinealidad del semilunar (DISI / VISI)',
      icon: '📐',
      pointsRequired: 4,
      requiresCalibration: false,
      pointLabels: ['R1', 'R2', 'S1', 'S2'],
      promptSteps: [
        'Paso 1/4: Marque el centro proximal de la diáfisis radial en perfil (R1).',
        'Paso 2/4: Marque el centro distal de la diáfisis radial (R2).',
        'Paso 3/4: Marque el punto proximal del eje del semilunar (perpendicular a ambos cuernos, S1).',
        'Paso 4/4: Marque el punto distal del eje del semilunar (S2).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <line x1="90" y1="84" x2="90" y2="34" stroke="#38bdf8" stroke-width="2" stroke-dasharray="4 3"/>
          <path d="M74 36 C82 26, 98 26, 106 36 C96 34, 84 34, 74 36 Z" stroke="#f59e0b" stroke-width="1.8" fill="rgba(245,158,11,0.12)"/>
          <line x1="90" y1="42" x2="104" y2="14" stroke="#f59e0b" stroke-width="2.2"/>
          <circle cx="90" cy="76" r="3" fill="#38bdf8"/><text x="68" y="79" fill="#38bdf8" font-size="8.5">R1</text>
          <circle cx="90" cy="54" r="3" fill="#38bdf8"/><text x="68" y="57" fill="#38bdf8" font-size="8.5">R2</text>
          <circle cx="92" cy="37" r="3" fill="#f59e0b"/><text x="108" y="42" fill="#f59e0b" font-size="8.5">S1</text>
          <circle cx="102" cy="18" r="3" fill="#f59e0b"/><text x="108" y="20" fill="#f59e0b" font-size="8.5">S2</text>
        </svg>
      `,
      guideText: 'Normal: 0° ± 15° (colineal con el radio). Un ángulo >15° confirma inclinación patológica del semilunar: hacia dorsal = DISI; hacia volar = VISI.',
      reference: 'Linscheid RL, Dobyns JH, Beabout JW, Bryan RS. JBJS Am. 1972;54(8):1612–1632; Larsen CF et al. J Hand Surg Am. 1991.',
      calculate(points) {
        const [r1, r2, s1, s2] = points;
        const { acute } = angleBetweenLines(r1, r2, s1, s2);

        const evalRes = evaluateClinicalRange(acute, {
          min: 0,
          max: 15,
          ideal: 0,
          unit: '°',
          mildMargin: 10,
          normalLabel: '0° a 15° (colineal; ±15°)',
          lowText: 'Alineación colineal',
          highText: 'Pérdida de colinealidad radiolunar (>15°: valorar DISI si extensión dorsal o VISI si flexión volar)'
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
        const [r1, r2, s1, s2] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.2;

        drawExtendedAxis(ctx, engine, r1, r2, 48, { color, width: Math.max(1.4, lw * 0.8), dashed: true });
        drawExtendedAxis(ctx, engine, s1, s2, 30, { color, width: lw, dashed: false });

        drawPoint(ctx, engine, r1, color, 'R1');
        drawPoint(ctx, engine, r2, color, 'R2');
        drawPoint(ctx, engine, s1, color, 'S1');
        drawPoint(ctx, engine, s2, color, 'S2');

        drawMeasurementBox(ctx, engine, m, midpoint(r2, s1), {
          color,
          title: 'Radiolunar'
        });
      }
    },

    /* ============================================================
       11. ÁNGULO CAPITOLUNAR (LATERAL — COLINEALIDAD MEDIOCARPIANA)
       ============================================================ */
    {
      id: 'wrist_capitolunate_angle',
      name: 'Ángulo Capitolunar (Lat)',
      shortName: 'Capitolunar',
      fullName: 'Ángulo capitolunar en perfil estricto — alineación mediocarpiana',
      icon: '📐',
      pointsRequired: 4,
      requiresCalibration: false,
      pointLabels: ['C1', 'C2', 'S1', 'S2'],
      promptSteps: [
        'Paso 1/4: Marque el centro proximal de la cabeza del hueso grande / capitato (C1).',
        'Paso 2/4: Marque el centro distal del cuerpo del hueso grande / base 3er MTC (C2).',
        'Paso 3/4: Marque el punto proximal del eje del semilunar (S1).',
        'Paso 4/4: Marque el punto distal del eje del semilunar (S2).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="81" y="10" width="18" height="32" rx="7" stroke="#38bdf8" stroke-width="1.6" fill="rgba(56,189,248,0.08)"/>
          <path d="M74 58 C82 48, 98 48, 106 58 C96 56, 84 56, 74 58 Z" stroke="#f59e0b" stroke-width="1.8" fill="rgba(245,158,11,0.12)"/>
          <line x1="90" y1="12" x2="90" y2="54" stroke="#38bdf8" stroke-width="2"/>
          <line x1="90" y1="74" x2="104" y2="38" stroke="#f59e0b" stroke-width="2"/>
          <circle cx="90" cy="36" r="3" fill="#38bdf8"/><text x="64" y="38" fill="#38bdf8" font-size="8.5">C1</text>
          <circle cx="90" cy="16" r="3" fill="#38bdf8"/><text x="64" y="18" fill="#38bdf8" font-size="8.5">C2</text>
          <circle cx="93" cy="66" r="3" fill="#f59e0b"/><text x="106" y="70" fill="#f59e0b" font-size="8.5">S1</text>
          <circle cx="100" cy="48" r="3" fill="#f59e0b"/><text x="110" y="50" fill="#f59e0b" font-size="8.5">S2</text>
        </svg>
      `,
      guideText: 'Normal: 0°–15° (colineal; ideal <10°). Un ángulo >15°–20° (y especialmente >30°) confirma inestabilidad carpiana intercalada (DISI o VISI).',
      reference: 'Linscheid RL et al. JBJS Am. 1972;54(8):1612–1632; Garcia-Elias M. Green’s Operative Hand Surgery.',
      calculate(points) {
        const [c1, c2, s1, s2] = points;
        const { acute } = angleBetweenLines(c1, c2, s1, s2);

        const evalRes = evaluateClinicalRange(acute, {
          min: 0,
          max: 15,
          ideal: 0,
          unit: '°',
          mildMargin: 15,
          normalLabel: '0° a 15° (colineal)',
          lowText: 'Alineación mediocarpiana colineal',
          highText: acute > 30
            ? 'Inestabilidad mediocarpiana marcada (>30°: DISI / VISI avanzado)'
            : 'Pérdida de colinealidad capitolunar (>15°: valorar inestabilidad carpiana)'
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
        const [c1, c2, s1, s2] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.2;

        drawExtendedAxis(ctx, engine, c1, c2, 34, { color, width: lw, dashed: false });
        drawExtendedAxis(ctx, engine, s1, s2, 34, { color, width: lw, dashed: true });

        drawPoint(ctx, engine, c1, color, 'C1');
        drawPoint(ctx, engine, c2, color, 'C2');
        drawPoint(ctx, engine, s1, color, 'S1');
        drawPoint(ctx, engine, s2, color, 'S2');

        drawMeasurementBox(ctx, engine, m, midpoint(c1, s2), {
          color,
          title: 'Capitolunar'
        });
      }
    },

    /* ============================================================
       12. ESPACIO ESCAFOLUNAR — SIGNO DE TERRY-THOMAS (PA, mm)
       ============================================================ */
    {
      id: 'wrist_sl_gap',
      name: 'Espacio Escafolunar (PA mm)',
      shortName: 'Espacio SL',
      fullName: 'Intervalo escafolunar en PA / puño cerrado — Signo de Terry-Thomas (mm)',
      icon: '🔍',
      pointsRequired: 2,
      requiresCalibration: true,
      pointLabels: ['Esc.', 'Sem.'],
      promptSteps: [
        'Paso 1/2: Marque el borde cortical medial (cubital) del ESCAFOIDES en su punto medio (Esc.).',
        'Paso 2/2: Marque el borde cortical lateral (radial) enfrentado del SEMILUNAR (Sem.).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <ellipse cx="64" cy="48" rx="20" ry="13" transform="rotate(-18 64 48)" stroke="#64748b" stroke-width="1.8" fill="rgba(148,163,184,0.06)"/>
          <rect x="102" y="34" width="28" height="28" rx="8" stroke="#64748b" stroke-width="1.8" fill="rgba(148,163,184,0.06)"/>
          <line x1="83" y1="48" x2="102" y2="48" stroke="#ef4444" stroke-width="2.6"/>
          <circle cx="83" cy="48" r="3.2" fill="#38bdf8"/><text x="48" y="30" fill="#38bdf8" font-size="8.5">Esc.</text>
          <circle cx="102" cy="48" r="3.2" fill="#ef4444"/><text x="106" y="30" fill="#ef4444" font-size="8.5">Sem.</text>
        </svg>
      `,
      guideText: 'Normal: <2.0 mm. Un espacio de 2.0–2.9 mm es sospechoso (comparar con contralateral o PA con puño cerrado). ≥3.0 mm (Signo de Terry-Thomas) indica disociación escafolunar.',
      reference: 'Kindynis P et al. Radiology. 1990;175(3):769–773; Linscheid RL et al. JBJS Am. 1972;54(8):1612–1632.',
      calculate(points, calibration) {
        const [p1, p2] = points;
        const mm = calibration.getDistanceMm(p1, p2);

        let status = 'normal';
        let deficitText = 'Intervalo escafolunar normal (<2.0 mm).';
        if (mm >= 3.0) {
          status = 'severe';
          deficitText = 'Signo de Terry-Thomas POSITIVO (≥3.0 mm): disociación escafolunar — valorar rotura ligamento SL.';
        } else if (mm >= 2.0) {
          status = 'mild';
          deficitText = 'Intervalo limítrofe (2.0–2.9 mm): comparar con muñeca sana o realizar PA con puño cerrado (clenched fist).';
        }

        return {
          value: mm,
          displayValue: `${mm.toFixed(1)} mm`,
          normalText: '< 2.0 mm (Terry-Thomas si ≥3.0 mm)',
          deficitText,
          status
        };
      },
      draw(ctx, engine, m) {
        const [p1, p2] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.4;

        drawSegment(ctx, engine, p1, p2, { color, width: lw });
        drawPoint(ctx, engine, p1, color, 'Esc.');
        drawPoint(ctx, engine, p2, color, 'Sem.');

        drawMeasurementBox(ctx, engine, m, midpoint(p1, p2), {
          color,
          title: 'Espacio SL'
        });
      }
    },

    /* ============================================================
       13. ÍNDICE DE ALTURA CARPIANA REVISADO — rCHR (NATTRASS, PA)
       ============================================================ */
    {
      id: 'wrist_carpal_height_nattrass',
      name: 'rCHR (Altura Carpiana Nattrass)',
      shortName: 'rCHR',
      fullName: 'Índice de altura carpiana revisado (Altura Carpo / Longitud Grande — Nattrass, PA)',
      icon: '⚖️',
      pointsRequired: 4,
      requiresCalibration: false,
      pointLabels: ['3MTC', 'Rad.', 'CapD', 'CapP'],
      promptSteps: [
        'Paso 1/4: Marque la BASE del 3er metacarpiano (inicio de la altura carpiana, 3MTC).',
        'Paso 2/4: Marque la cortical articular distal del RADIO en línea con el 3er MTC (Rad.).',
        'Paso 3/4: Marque el extremo DISTAL más largo del hueso grande / capitato (CapD).',
        'Paso 4/4: Marque el extremo PROXIMAL más largo del hueso grande / capitato (CapP).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="74" y="6" width="22" height="16" rx="4" stroke="#64748b" stroke-width="1.6"/>
          <rect x="72" y="24" width="26" height="28" rx="7" stroke="#f59e0b" stroke-width="1.8" fill="rgba(245,158,11,0.08)"/>
          <path d="M52 72 L124 72" stroke="#64748b" stroke-width="2"/>
          <line x1="66" y1="22" x2="66" y2="72" stroke="#38bdf8" stroke-width="2.2"/>
          <line x1="104" y1="24" x2="104" y2="52" stroke="#f59e0b" stroke-width="2.2"/>
          <circle cx="66" cy="22" r="3" fill="#38bdf8"/><text x="32" y="24" fill="#38bdf8" font-size="8">3MTC</text>
          <circle cx="66" cy="72" r="3" fill="#38bdf8"/><text x="36" y="75" fill="#38bdf8" font-size="8">Rad.</text>
          <circle cx="104" cy="24" r="3" fill="#f59e0b"/><text x="110" y="26" fill="#f59e0b" font-size="8">CapD</text>
          <circle cx="104" cy="52" r="3" fill="#f59e0b"/><text x="110" y="55" fill="#f59e0b" font-size="8">CapP</text>
        </svg>
      `,
      guideText: 'Cociente adimensional (no requiere calibración ni ver el 3er MTC completo): Altura Carpiana / Longitud del Grande. Normal: 1.52–1.62 (media 1.57 ± 0.05). <1.52 indica colapso carpiano (Kienböck IIIB, SLAC, SNAC).',
      reference: 'Nattrass GR, King GJW, McMurtry RY, Brant RF. JBJS Am. 1994;76(1):88–94; Youm Y et al. JBJS Am. 1978;60(4):423–431.',
      calculate(points) {
        const [c1, c2, cap1, cap2] = points;
        const carpalH = distance(c1, c2);
        const capLen = distance(cap1, cap2);
        const ratio = capLen > 1e-4 ? carpalH / capLen : 0;

        const evalRes = evaluateClinicalRange(ratio, {
          min: 1.52,
          max: 1.62,
          ideal: 1.57,
          unit: '',
          mildMargin: 0.1,
          normalLabel: '1.52 a 1.62 (media 1.57 ± 0.05)',
          lowText: 'Colapso carpiano (<1.52: valorar Kienböck IIIB, SLAC / SNAC o artritis)',
          highText: 'Índice aumentado (>1.62: valorar distracción o variabilidad anatómica del grande)'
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
        const [c1, c2, cap1, cap2] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.2;

        drawSegment(ctx, engine, c1, c2, { color, width: lw });
        drawSegment(ctx, engine, cap1, cap2, { color: '#f59e0b', width: lw, dashed: true });

        drawPoint(ctx, engine, c1, color, '3MTC');
        drawPoint(ctx, engine, c2, color, 'Rad.');
        drawPoint(ctx, engine, cap1, '#f59e0b', 'CapD');
        drawPoint(ctx, engine, cap2, '#f59e0b', 'CapP');

        drawMeasurementBox(ctx, engine, m, midpoint(c1, cap2), {
          color,
          title: 'rCHR'
        });
      }
    }
  ]
};
