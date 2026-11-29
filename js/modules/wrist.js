/**
 * TraumaPlan — Módulo Anatómico: Antebrazo y Muñeca (Radio Distal)
 * Incluye guías visuales SVG, cálculo invariante a lateralidad (izq/der),
 * cuadros de resultado movibles en 2 líneas, color único y grosor ajustable.
 */

import {
  DEG,
  normalize,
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
       1. INCLINACIÓN RADIAL (AP)
       ============================================================ */
    {
      id: 'radial_inclination',
      name: 'Inclinación Radial (AP)',
      icon: '📐',
      pointsRequired: 4,
      requiresCalibration: false,
      pointLabels: ['P1', 'P2', 'Est.', 'Cub.'],
      promptSteps: [
        'Paso 1/4: Marque el centro proximal de la diáfisis radial (P1).',
        'Paso 2/4: Marque el centro distal de la diáfisis radial (P2, hacia la muñeca).',
        'Paso 3/4: Marque la punta de la estiloides radial.',
        'Paso 4/4: Marque la esquina cubital distal de la superficie articular del radio.'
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
      guideText: 'P1→P2 definen el eje del radio hacia distal. P3 es la estiloides radial y P4 el borde cubital articular.',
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
          normalLabel: '19° a 25° (ideal 22°)',
          lowText: 'Pérdida de inclinación radial',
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
          title: 'Inclinación Radial'
        });
      }
    },

    /* ============================================================
       2. INCLINACIÓN VOLAR / PALMAR (LATERAL)
       ============================================================ */
    {
      id: 'volar_tilt',
      name: 'Inclinación Volar (Lat)',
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
      guideText: 'Valor positivo (+) = inclinación volar normal. Valor negativo (−) = basculación dorsal (ej. Colles).',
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
          mildMargin: 5,
          normalLabel: '+10° a +15° volar (rango 5°–18°)',
          lowText: value < 0 ? 'Basculación dorsal' : 'Pérdida de inclinación volar',
          highText: 'Exceso de inclinación volar'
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
          title: 'Inclinación Volar'
        });
      }
    },

    /* ============================================================
       3. ALTURA RADIAL (AP — REQUIERE CALIBRACIÓN)
       ============================================================ */
    {
      id: 'radial_height',
      name: 'Altura Radial (mm)',
      icon: '↕️',
      pointsRequired: 4,
      requiresCalibration: true,
      pointLabels: ['P1', 'P2', 'Est.', 'Cúb.'],
      promptSteps: [
        'Paso 1/4: Marque el centro proximal de la diáfisis radial (P1).',
        'Paso 2/4: Marque el centro distal de la diáfisis radial (P2, hacia distal).',
        'Paso 3/4: Marque la punta de la estiloides radial.',
        'Paso 4/4: Marque la superficie articular distal de la cabeza del cúbito.'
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
      guideText: 'Mide la distancia paralela al eje del radio entre la punta de la estiloides radial y la superficie distal del cúbito.',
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
          normalLabel: '9 a 14 mm (ideal 11.5 mm)',
          lowText: 'Acortamiento / pérdida de altura radial',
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
          title: 'Altura Radial'
        });
      }
    },

    /* ============================================================
       4. VARIANZA CUBITAL (AP — REQUIERE CALIBRACIÓN)
       ============================================================ */
    {
      id: 'ulnar_variance',
      name: 'Varianza Cubital (mm)',
      icon: '⚖️',
      pointsRequired: 4,
      requiresCalibration: true,
      pointLabels: ['P1', 'P2', 'Radio', 'Cúbito'],
      promptSteps: [
        'Paso 1/4: Marque el centro proximal de la diáfisis radial (P1).',
        'Paso 2/4: Marque el centro distal de la diáfisis radial (P2, hacia distal).',
        'Paso 3/4: Marque la esquina cubital de la fosa semilunar del radio.',
        'Paso 4/4: Marque la superficie articular distal de la cabeza del cúbito.'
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
      guideText: 'Positiva (+) = cúbito más distal que el radio (acortamiento radial). Negativa (−) = cúbito más corto.',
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
          lowText: 'Varianza cubital negativa',
          highText: 'Varianza cubital positiva (impactación / acortamiento radial)'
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
          title: 'Varianza Cubital'
        });
      }
    },

    /* ============================================================
       5. ESCALÓN / BRECHA ARTICULAR (mm)
       ============================================================ */
    {
      id: 'articular_step',
      name: 'Escalón Articular (mm)',
      icon: '⚡',
      pointsRequired: 2,
      requiresCalibration: true,
      pointLabels: ['A', 'B'],
      promptSteps: [
        'Paso 1/2: Marque un extremo del escalón o brecha intraarticular.',
        'Paso 2/2: Marque el extremo opuesto del desplazamiento articular.'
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
      guideText: 'Mide incongruencia o escalón intraarticular en milímetros. Un escalón ≥ 2 mm suele requerir reducción anatómica.',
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
          highText: 'Incongruencia articular significativa (≥ 2 mm)'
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
          title: 'Escalón Articular'
        });
      }
    },

    /* ============================================================
       6. ÁNGULO ESCAFOLUNAR (LATERAL)
       ============================================================ */
    {
      id: 'scapholunate_angle',
      name: 'Ángulo Escafolunar (Lat)',
      icon: '🦴',
      pointsRequired: 4,
      requiresCalibration: false,
      pointLabels: ['E1', 'E2', 'S1', 'S2'],
      promptSteps: [
        'Paso 1/4: Marque el polo proximal del escafoides (tangente volar).',
        'Paso 2/4: Marque el polo distal del escafoides (define el eje del escafoides).',
        'Paso 3/4: Marque el punto proximal del eje del semilunar.',
        'Paso 4/4: Marque el punto distal del eje del semilunar.'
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
      guideText: 'Ángulo entre el eje del escafoides y el eje del semilunar en perfil estricto. Normal: 30°–60° (>60° sugiere DISI).',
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
          lowText: 'Disminución escafolunar (valorar VISI)',
          highText: 'Aumento escafolunar (valorar DISI / lesión SL)'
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
          title: 'Áng. Escafolunar'
        });
      }
    }
  ]
};
