/**
 * TraumaPlan — Módulo Anatómico: Tobillo y Pie
 * Incluye: LDTA, ADTA, Ángulo Talocrural (TCA), Espacio Claro Medial (MCS),
 * Ángulo de Böhler, Ángulo de Gissane, Hallux Valgus (HVA) e Intermetatarsiano (IMA).
 * Cálculos invariantes a lateralidad (izq/der), cuadros abreviados y referencias bibliográficas.
 */

import {
  DEG,
  normalize,
  midpoint,
  angle3Points,
  angleBetweenLines,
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

export const ankleModule = {
  id: 'ankle',
  name: 'Tobillo y Pie',
  tools: [
    /* ============================================================
       1. LDTA — ÁNGULO TIBIAL DISTAL LATERAL (AP — PALEY)
       ============================================================ */
    {
      id: 'ankle_ldta',
      name: 'LDTA (Tibia Distal AP)',
      shortName: 'LDTA',
      fullName: 'Ángulo tibial distal lateral mecánico/anatómico (AP — Paley)',
      icon: '📐',
      pointsRequired: 4,
      requiresCalibration: false,
      pointLabels: ['T1', 'T2', 'Lat.', 'Med.'],
      promptSteps: [
        'Paso 1/4: Marque el centro proximal de la diáfisis tibial (T1).',
        'Paso 2/4: Marque el centro distal de la tibia hacia el tobillo (T2).',
        'Paso 3/4: Marque la esquina LATERAL del plafón tibial.',
        'Paso 4/4: Marque la esquina MEDIAL del plafón tibial.'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M78 8 L78 58 L68 72 L74 72 L76 62 L106 62 L106 8" stroke="#64748b" stroke-width="1.8" fill="rgba(148,163,184,0.06)"/>
          <line x1="92" y1="10" x2="92" y2="70" stroke="#38bdf8" stroke-width="1.8" stroke-dasharray="4 3"/>
          <line x1="68" y1="62" x2="116" y2="62" stroke="#f59e0b" stroke-width="2.2"/>
          <circle cx="92" cy="20" r="3" fill="#38bdf8"/><text x="98" y="23" fill="#38bdf8" font-size="8.5">T1</text>
          <circle cx="92" cy="46" r="3" fill="#38bdf8"/><text x="98" y="49" fill="#38bdf8" font-size="8.5">T2</text>
          <circle cx="106" cy="62" r="3" fill="#f59e0b"/><text x="114" y="65" fill="#f59e0b" font-size="8.5">Lat.</text>
          <circle cx="76" cy="62" r="3" fill="#f59e0b"/><text x="44" y="65" fill="#f59e0b" font-size="8.5">Med.</text>
        </svg>
      `,
      guideText: 'Normal: 86°–92° (ideal 89°). >92° indica deformidad en varo tibial distal; <86° indica deformidad en valgo tibial distal.',
      reference: 'Paley D. Principles of Deformity Correction. Springer, 2002.',
      calculate(points) {
        const [t1, t2, lat, med] = points;
        const upAxis = normalize(t1.x - t2.x, t1.y - t2.y);
        const toLateral = normalize(lat.x - med.x, lat.y - med.y);
        const dot = clamp(upAxis.x * toLateral.x + upAxis.y * toLateral.y, -1, 1);
        const value = Math.acos(dot) * DEG;

        const evalRes = evaluateClinicalRange(value, {
          min: 86,
          max: 92,
          ideal: 89,
          unit: '°',
          mildMargin: 5,
          normalLabel: '86° a 92° (ideal 89°)',
          lowText: 'Deformidad en valgo tibial distal (<86°)',
          highText: 'Deformidad en varo tibial distal (>92°)'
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
        const [t1, t2, lat, med] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.2;

        drawExtendedAxis(ctx, engine, t1, t2, 40, { color, width: Math.max(1.4, lw * 0.8), dashed: true });
        drawExtendedAxis(ctx, engine, lat, med, 30, { color, width: lw, dashed: false });

        drawPoint(ctx, engine, t1, color, 'T1');
        drawPoint(ctx, engine, t2, color, 'T2');
        drawPoint(ctx, engine, lat, color, 'Lat.');
        drawPoint(ctx, engine, med, color, 'Med.');

        drawMeasurementBox(ctx, engine, m, midpoint(lat, med), {
          color,
          title: 'LDTA'
        });
      }
    },

    /* ============================================================
       2. ADTA — ÁNGULO TIBIAL DISTAL ANTERIOR (LATERAL — PALEY)
       ============================================================ */
    {
      id: 'ankle_adta',
      name: 'ADTA (Tibia Distal Lat)',
      shortName: 'ADTA',
      fullName: 'Ángulo tibial distal anterior en perfil lateral (Paley)',
      icon: '↪️',
      pointsRequired: 4,
      requiresCalibration: false,
      pointLabels: ['T1', 'T2', 'Ant.', 'Post.'],
      promptSteps: [
        'Paso 1/4: Marque el centro proximal de la diáfisis tibial en perfil (T1).',
        'Paso 2/4: Marque el centro distal de la diáfisis tibial hacia el tobillo (T2).',
        'Paso 3/4: Marque el borde ANTERIOR del plafón tibial.',
        'Paso 4/4: Marque el borde POSTERIOR del plafón tibial.'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M80 8 L80 56 L72 60 C84 62 96 66 106 68 L100 54 L100 8" stroke="#64748b" stroke-width="1.8" fill="rgba(148,163,184,0.06)"/>
          <line x1="90" y1="10" x2="90" y2="74" stroke="#38bdf8" stroke-width="1.8" stroke-dasharray="4 3"/>
          <line x1="66" y1="58" x2="112" y2="69" stroke="#10b981" stroke-width="2.2"/>
          <circle cx="90" cy="20" r="3" fill="#38bdf8"/><text x="97" y="23" fill="#38bdf8" font-size="8.5">T1</text>
          <circle cx="90" cy="44" r="3" fill="#38bdf8"/><text x="97" y="47" fill="#38bdf8" font-size="8.5">T2</text>
          <circle cx="72" cy="60" r="3" fill="#10b981"/><text x="42" y="61" fill="#10b981" font-size="8.5">Ant.</text>
          <circle cx="106" cy="68" r="3" fill="#10b981"/><text x="112" y="72" fill="#10b981" font-size="8.5">Post.</text>
        </svg>
      `,
      guideText: 'Normal: 78°–82° (ideal 80°). >82° indica deformidad en recurvatum / pérdida de pendiente anterior; <78° indica procurvatum.',
      reference: 'Paley D. Principles of Deformity Correction. Springer, 2002; Magerkurth O et al. Foot Ankle Int. 2006.',
      calculate(points) {
        const [t1, t2, ant, post] = points;
        const upAxis = normalize(t1.x - t2.x, t1.y - t2.y);
        const toAnterior = normalize(ant.x - post.x, ant.y - post.y);
        const dot = clamp(upAxis.x * toAnterior.x + upAxis.y * toAnterior.y, -1, 1);
        const value = Math.acos(dot) * DEG;

        const evalRes = evaluateClinicalRange(value, {
          min: 78,
          max: 82,
          ideal: 80,
          unit: '°',
          mildMargin: 5,
          normalLabel: '78° a 82° (ideal 80°)',
          lowText: 'Deformidad en procurvatum tibial distal (<78°)',
          highText: 'Deformidad en recurvatum tibial distal (>82°)'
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
        const [t1, t2, ant, post] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.2;

        drawExtendedAxis(ctx, engine, t1, t2, 40, { color, width: Math.max(1.4, lw * 0.8), dashed: true });
        drawExtendedAxis(ctx, engine, ant, post, 28, { color, width: lw, dashed: false });

        drawPoint(ctx, engine, t1, color, 'T1');
        drawPoint(ctx, engine, t2, color, 'T2');
        drawPoint(ctx, engine, ant, color, 'Ant.');
        drawPoint(ctx, engine, post, color, 'Post.');

        drawMeasurementBox(ctx, engine, m, midpoint(ant, post), {
          color,
          title: 'ADTA'
        });
      }
    },

    /* ============================================================
       3. TCA — ÁNGULO TALOCRURAL (AP MORTAJA — LONGITUD PERONEA)
       ============================================================ */
    {
      id: 'ankle_tca',
      name: 'TCA (Ángulo Talocrural)',
      shortName: 'TCA',
      fullName: 'Ángulo talocrural en AP mortaja (valoración de longitud del peroné)',
      icon: '⚖️',
      pointsRequired: 4,
      requiresCalibration: false,
      pointLabels: ['P1', 'P2', 'MM', 'ML'],
      promptSteps: [
        'Paso 1/4: Marque el borde medial del plafón tibial (P1).',
        'Paso 2/4: Marque el borde lateral del plafón tibial (P2).',
        'Paso 3/4: Marque la punta del maléolo MEDIAL (MM).',
        'Paso 4/4: Marque la punta del maléolo LATERAL / peroné (ML).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <line x1="60" y1="30" x2="120" y2="30" stroke="#38bdf8" stroke-width="2"/>
          <line x1="90" y1="14" x2="90" y2="78" stroke="#94a3b8" stroke-width="1.4" stroke-dasharray="4 3"/>
          <line x1="56" y1="54" x2="124" y2="72" stroke="#f59e0b" stroke-width="2.2"/>
          <circle cx="68" cy="30" r="3" fill="#38bdf8"/><text x="48" y="26" fill="#38bdf8" font-size="8.5">P1</text>
          <circle cx="112" cy="30" r="3" fill="#38bdf8"/><text x="116" y="26" fill="#38bdf8" font-size="8.5">P2</text>
          <circle cx="62" cy="56" r="3" fill="#f59e0b"/><text x="34" y="60" fill="#f59e0b" font-size="8.5">MM</text>
          <circle cx="118" cy="70" r="3" fill="#f59e0b"/><text x="124" y="75" fill="#f59e0b" font-size="8.5">ML</text>
        </svg>
      `,
      guideText: 'Ángulo entre la perpendicular al plafón tibial y la línea intermaleolar. Normal: 79°–87° (ideal 83°). >87° sugiere acortamiento del peroné (comparar con tobillo sano, diferencia normal ≤2°).',
      reference: 'Sarkisian JS, Cody GW. J Trauma. 1976;16(4):323–326; Rolfe B et al. Foot Ankle. 1989.',
      calculate(points) {
        const [p1, p2, mm, ml] = points;
        const plafDir = normalize(p2.x - p1.x, p2.y - p1.y);
        const midPlaf = midpoint(p1, p2);
        const midMal = midpoint(mm, ml);
        const distalApprox = normalize(midMal.x - midPlaf.x, midMal.y - midPlaf.y);

        // Perpendicular al plafón apuntando hacia distal (hacia los maléolos)
        let downPerp = { x: -plafDir.y, y: plafDir.x };
        if (downPerp.x * distalApprox.x + downPerp.y * distalApprox.y < 0) {
          downPerp = { x: -downPerp.x, y: -downPerp.y };
        }

        const interMal = normalize(ml.x - mm.x, ml.y - mm.y);
        const dot = clamp(downPerp.x * interMal.x + downPerp.y * interMal.y, -1, 1);
        const tca = Math.acos(dot) * DEG;
        const slope = 90 - tca;

        const evalRes = evaluateClinicalRange(tca, {
          min: 79,
          max: 87,
          ideal: 83,
          unit: '°',
          mildMargin: 4,
          normalLabel: '79° a 87° (ideal 83° ± 4°)',
          lowText: 'TCA disminuido (peroné relativamente más largo / valorar valgo)',
          highText: 'TCA aumentado (>87° — sugiere acortamiento peroneo)'
        });

        return {
          value: tca,
          displayValue: `${tca.toFixed(1)}°`,
          normalText: evalRes.normalText,
          deficitText: `Pendiente intermaleolar: ${slope.toFixed(1)}° · ${evalRes.deficitText}`,
          status: evalRes.status,
          downPerp
        };
      },
      draw(ctx, engine, m) {
        const [p1, p2, mm, ml] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.2;
        const auxLw = Math.max(1.2, lw * 0.65);

        const midPlaf = midpoint(p1, p2);
        const downPerp = m.result.downPerp || { x: 0, y: 1 };
        const span = Math.max(55, Math.hypot(ml.x - mm.x, ml.y - mm.y) * 0.9);
        const perpTop = { x: midPlaf.x - downPerp.x * (span * 0.4), y: midPlaf.y - downPerp.y * (span * 0.4) };
        const perpBot = { x: midPlaf.x + downPerp.x * span, y: midPlaf.y + downPerp.y * span };

        drawExtendedAxis(ctx, engine, p1, p2, 22, { color: '#94a3b8', width: auxLw, dashed: true });
        drawSegment(ctx, engine, perpTop, perpBot, { color, width: auxLw, dashed: true });
        drawExtendedAxis(ctx, engine, mm, ml, 22, { color, width: lw, dashed: false });

        drawPoint(ctx, engine, p1, '#94a3b8', 'P1');
        drawPoint(ctx, engine, p2, '#94a3b8', 'P2');
        drawPoint(ctx, engine, mm, color, 'MM');
        drawPoint(ctx, engine, ml, color, 'ML');

        drawMeasurementBox(ctx, engine, m, midpoint(mm, ml), {
          color,
          title: 'TCA'
        });
      }
    },

    /* ============================================================
       4. MCS — ESPACIO CLARO MEDIAL (AP MORTAJA — CALIBRADO mm)
       ============================================================ */
    {
      id: 'ankle_mcs',
      name: 'MCS (Espacio Claro Medial)',
      shortName: 'MCS',
      fullName: 'Espacio claro medial de la mortaja tibioperoneoastragalina (mm)',
      icon: '↔️',
      pointsRequired: 2,
      requiresCalibration: true,
      pointLabels: ['MM', 'Astr.'],
      promptSteps: [
        'Paso 1/2: Marque la cortical lateral del maléolo medial (MM).',
        'Paso 2/2: Marque el borde medial de la cúpula astragalina a nivel de la esquina superomedial (Astr.).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M56 16 L56 68 L68 68 L70 30 L124 30 L124 16" stroke="#64748b" stroke-width="1.8" fill="rgba(148,163,184,0.06)"/>
          <rect x="82" y="38" width="42" height="36" rx="5" stroke="#64748b" stroke-width="1.8" fill="rgba(148,163,184,0.05)"/>
          <line x1="69" y1="44" x2="82" y2="44" stroke="#ef4444" stroke-width="2.8"/>
          <circle cx="69" cy="44" r="3" fill="#ef4444"/><text x="36" y="47" fill="#ef4444" font-size="8.5">MM</text>
          <circle cx="82" cy="44" r="3" fill="#ef4444"/><text x="88" y="47" fill="#ef4444" font-size="8.5">Astr.</text>
        </svg>
      `,
      guideText: 'Normal: ≤ 4.0 mm (y similar al espacio claro superior). Un MCS > 4 mm (o > 5 mm en estrés) indica lesión del ligamento deltoideo profundo e inestabilidad de mortaja.',
      reference: 'Park SS et al. JBJS Am. 2006;88(1):11–18; Egol KA et al. JBJS Am. 2004;86(11):2393–2398.',
      calculate(points, calibration) {
        const [p1, p2] = points;
        const mm = calibration.getDistanceMm(p1, p2);

        const evalRes = evaluateClinicalRange(mm, {
          min: 1.5,
          max: 4.0,
          ideal: 3.0,
          unit: ' mm',
          mildMargin: 1.5,
          normalLabel: '≤ 4.0 mm (congruente)',
          lowText: 'Espacio articular medial estrecho (valorar pinzamiento)',
          highText: 'Apertura del espacio claro medial (>4 mm: valorar lesión deltoidea / inestabilidad)'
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
        drawPoint(ctx, engine, p1, color, 'MM');
        drawPoint(ctx, engine, p2, color, 'Astr.');

        drawMeasurementBox(ctx, engine, m, midpoint(p1, p2), {
          color,
          title: 'MCS'
        });
      }
    },

    /* ============================================================
       5. ÁNGULO DE BÖHLER — CALCÁNEO (LATERAL)
       ============================================================ */
    {
      id: 'ankle_bohler',
      name: 'Böhler (Calcáneo Lat)',
      shortName: 'Böhler',
      fullName: 'Ángulo tuberoarticular de Böhler en fracturas de calcáneo (Lateral)',
      icon: '🦴',
      pointsRequired: 3,
      requiresCalibration: false,
      pointLabels: ['Ant.', 'Fac.', 'Tub.'],
      promptSteps: [
        'Paso 1/3: Marque el punto más superior de la apófisis ANTERIOR del calcáneo (Ant.).',
        'Paso 2/3: Marque el punto más superior de la FACETA posterior / tálamo (Fac. — vértice).',
        'Paso 3/3: Marque el punto posterosuperior de la TUBEROSIDAD calcánea (Tub.).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M36 42 L68 48 L96 30 L146 46 C152 54 148 68 134 72 L46 70 C36 66 32 52 36 42 Z" stroke="#64748b" stroke-width="1.8" fill="rgba(148,163,184,0.06)"/>
          <line x1="36" y1="42" x2="136" y2="22" stroke="#38bdf8" stroke-width="1.8" stroke-dasharray="4 3"/>
          <line x1="36" y1="42" x2="96" y2="30" stroke="#38bdf8" stroke-width="2.2"/>
          <line x1="96" y1="30" x2="146" y2="46" stroke="#f59e0b" stroke-width="2.2"/>
          <circle cx="36" cy="42" r="3" fill="#38bdf8"/><text x="16" y="39" fill="#38bdf8" font-size="8.5">Ant.</text>
          <circle cx="96" cy="30" r="3" fill="#f59e0b"/><text x="86" y="21" fill="#f59e0b" font-size="8.5">Fac.</text>
          <circle cx="146" cy="46" r="3" fill="#f59e0b"/><text x="148" y="41" fill="#f59e0b" font-size="8.5">Tub.</text>
        </svg>
      `,
      guideText: 'Normal: 20° a 40° (ideal 30°). Un ángulo <20° (o negativo) indica colapso/hundimiento de la faceta posterior del calcáneo y peor pronóstico si no se restaura.',
      reference: 'Böhler L. JBJS Am. 1931;13(1):75–89; Loucks C, Buckley R. J Orthop Trauma. 1999;13(8):554–558.',
      calculate(points) {
        const [ant, fac, tub] = points;
        const internal = angle3Points(ant, fac, tub);
        const mag = 180 - internal;

        // Determinar signo respecto a la línea base Ant–Tub (y crece hacia abajo en la imagen)
        const proj = projectPointOnLine(fac, ant, tub);
        const sign = fac.y <= proj.y ? 1 : -1;
        const value = sign * mag;

        const evalRes = evaluateClinicalRange(value, {
          min: 20,
          max: 40,
          ideal: 30,
          unit: '°',
          mildMargin: 10,
          normalLabel: '20° a 40° (ideal 30°)',
          lowText:
            value < 0
              ? 'Böhler negativo: colapso talámico severo del calcáneo'
              : 'Pérdida de ángulo de Böhler (hundimiento de faceta posterior)',
          highText: 'Ángulo de Böhler aumentado (>40°)'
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
        const [ant, fac, tub] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.2;

        // Extender Ant -> Fac más allá de Fac para visualizar el ángulo suplementario de Böhler
        const dir = normalize(fac.x - ant.x, fac.y - ant.y);
        const extLen = Math.max(45, Math.hypot(tub.x - fac.x, tub.y - fac.y) * 0.75);
        const extEnd = { x: fac.x + dir.x * extLen, y: fac.y + dir.y * extLen };

        drawSegment(ctx, engine, ant, fac, { color, width: lw });
        drawSegment(ctx, engine, fac, extEnd, { color, width: Math.max(1.3, lw * 0.7), dashed: true });
        drawSegment(ctx, engine, fac, tub, { color, width: lw });

        drawPoint(ctx, engine, ant, color, 'Ant.');
        drawPoint(ctx, engine, fac, color, 'Fac.');
        drawPoint(ctx, engine, tub, color, 'Tub.');

        drawMeasurementBox(ctx, engine, m, fac, {
          color,
          title: 'Böhler'
        });
      }
    },

    /* ============================================================
       6. ÁNGULO CRUCIAL DE GISSANE — CALCÁNEO (LATERAL)
       ============================================================ */
    {
      id: 'ankle_gissane',
      name: 'Gissane (Calcáneo Lat)',
      shortName: 'Gissane',
      fullName: 'Ángulo crucial de Gissane en seno del tarso (Calcáneo Lateral)',
      icon: '∠',
      pointsRequired: 3,
      requiresCalibration: false,
      pointLabels: ['Ant.', 'Seno', 'Post.'],
      promptSteps: [
        'Paso 1/3: Marque la cortical superior de la apófisis ANTERIOR del calcáneo (Ant.).',
        'Paso 2/3: Marque el vértice inferior del SENO del tarso / ángulo crucial (Seno).',
        'Paso 3/3: Marque la pendiente superior de la faceta POSTERIOR (Post.).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M36 44 L72 52 L100 32 L146 48 C150 58 144 70 130 72 L46 70 C36 66 32 54 36 44 Z" stroke="#64748b" stroke-width="1.8" fill="rgba(148,163,184,0.06)"/>
          <line x1="40" y1="45" x2="72" y2="52" stroke="#38bdf8" stroke-width="2.4"/>
          <line x1="72" y1="52" x2="100" y2="32" stroke="#f59e0b" stroke-width="2.4"/>
          <circle cx="40" cy="45" r="3" fill="#38bdf8"/><text x="20" y="42" fill="#38bdf8" font-size="8.5">Ant.</text>
          <circle cx="72" cy="52" r="3" fill="#f59e0b"/><text x="64" y="65" fill="#f59e0b" font-size="8.5">Seno</text>
          <circle cx="100" cy="32" r="3" fill="#f59e0b"/><text x="98" y="24" fill="#f59e0b" font-size="8.5">Post.</text>
        </svg>
      `,
      guideText: 'Normal: 120° a 145° (ideal 130°). Su apertura (>145°) o cierre (<120°) refleja desplazamiento intraarticular de la faceta subastragalina posterior.',
      reference: 'Essex-Lopresti P. Br J Surg. 1952;39(157):395–419; Knight JR et al. Foot Ankle Int. 2006.',
      calculate(points) {
        const [ant, seno, post] = points;
        const value = angle3Points(ant, seno, post);

        const evalRes = evaluateClinicalRange(value, {
          min: 120,
          max: 145,
          ideal: 130,
          unit: '°',
          mildMargin: 10,
          normalLabel: '120° a 145° (ideal 130°)',
          lowText: 'Ángulo de Gissane cerrado (<120° — impactación subastragalina)',
          highText: 'Ángulo de Gissane abierto (>145° — hundimiento de faceta posterior)'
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
        const [ant, seno, post] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.2;

        drawSegment(ctx, engine, ant, seno, { color, width: lw });
        drawSegment(ctx, engine, seno, post, { color, width: lw });

        drawPoint(ctx, engine, ant, color, 'Ant.');
        drawPoint(ctx, engine, seno, color, 'Seno');
        drawPoint(ctx, engine, post, color, 'Post.');

        drawMeasurementBox(ctx, engine, m, seno, {
          color,
          title: 'Gissane'
        });
      }
    },

    /* ============================================================
       7. HVA — ÁNGULO DE HALLUX VALGUS (AP PIE EN CARGA)
       ============================================================ */
    {
      id: 'ankle_hva',
      name: 'HVA (Hallux Valgus)',
      shortName: 'HVA',
      fullName: 'Ángulo de Hallux Valgus — eje 1er metatarsiano vs. falange proximal (AP)',
      icon: '🦶',
      pointsRequired: 4,
      requiresCalibration: false,
      pointLabels: ['M1', 'M2', 'F1', 'F2'],
      promptSteps: [
        'Paso 1/4: Marque el centro proximal de la diáfisis del 1er metatarsiano (M1).',
        'Paso 2/4: Marque el centro de la cabeza del 1er metatarsiano (M2).',
        'Paso 3/4: Marque el centro proximal de la falange proximal del hallux (F1).',
        'Paso 4/4: Marque el centro distal de la falange proximal del hallux (F2).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <line x1="84" y1="80" x2="78" y2="42" stroke="#38bdf8" stroke-width="2.2"/>
          <line x1="78" y1="42" x2="100" y2="12" stroke="#f59e0b" stroke-width="2.2"/>
          <line x1="78" y1="42" x2="73" y2="12" stroke="#64748b" stroke-width="1.2" stroke-dasharray="3 3"/>
          <circle cx="83" cy="74" r="3" fill="#38bdf8"/><text x="58" y="77" fill="#38bdf8" font-size="8.5">M1</text>
          <circle cx="79" cy="48" r="3" fill="#38bdf8"/><text x="54" y="51" fill="#38bdf8" font-size="8.5">M2</text>
          <circle cx="84" cy="34" r="3" fill="#f59e0b"/><text x="94" y="37" fill="#f59e0b" font-size="8.5">F1</text>
          <circle cx="97" cy="16" r="3" fill="#f59e0b"/><text x="106" y="18" fill="#f59e0b" font-size="8.5">F2</text>
        </svg>
      `,
      guideText: 'Normal: < 15°. Leve: 15°–20°. Moderado: 20°–40°. Severo: > 40°.',
      reference: 'Coughlin MJ, Jones CP. Foot Ankle Int. 2007;28(7):759–777; Robinson AHN, Limbers JP. JBJS Br. 2005.',
      calculate(points) {
        const [m1, m2, f1, f2] = points;
        const { acute } = angleBetweenLines(m1, m2, f1, f2);

        let grade = 'Normal';
        let status = 'normal';
        let deficitText = 'Alineación normal de la 1ª articulación metatarsofalángica (<15°).';

        if (acute > 40) {
          grade = 'Severo';
          status = 'severe';
          deficitText = 'Hallux valgus severo (>40°): considerar osteotomía proximal / Lapidus según congruencia e IMA.';
        } else if (acute > 20) {
          grade = 'Moderado';
          status = 'severe';
          deficitText = 'Hallux valgus moderado (20°–40°): valorar osteotomía de Chevron extendida / Scarf.';
        } else if (acute >= 15) {
          grade = 'Leve';
          status = 'mild';
          deficitText = 'Hallux valgus leve (15°–20°).';
        }

        return {
          value: acute,
          displayValue: `${acute.toFixed(1)}° (${grade})`,
          normalText: '< 15° (Leve 15–20° · Mod 20–40° · Sev >40°)',
          deficitText,
          status
        };
      },
      draw(ctx, engine, m) {
        const [m1, m2, f1, f2] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.2;

        drawExtendedAxis(ctx, engine, m1, m2, 26, { color, width: lw, dashed: false });
        drawExtendedAxis(ctx, engine, f1, f2, 26, { color, width: lw, dashed: true });

        drawPoint(ctx, engine, m1, color, 'M1');
        drawPoint(ctx, engine, m2, color, 'M2');
        drawPoint(ctx, engine, f1, color, 'F1');
        drawPoint(ctx, engine, f2, color, 'F2');

        drawMeasurementBox(ctx, engine, m, midpoint(m2, f1), {
          color,
          title: 'HVA'
        });
      }
    },

    /* ============================================================
       8. IMA — ÁNGULO INTERMETATARSIANO 1–2 (AP PIE EN CARGA)
       ============================================================ */
    {
      id: 'ankle_ima',
      name: 'IMA (Intermetatarsiano 1–2)',
      shortName: 'IMA',
      fullName: 'Ángulo intermetatarsiano entre 1er y 2do metatarsiano (AP en carga)',
      icon: '📏',
      pointsRequired: 4,
      requiresCalibration: false,
      pointLabels: ['1P', '1D', '2P', '2D'],
      promptSteps: [
        'Paso 1/4: Marque el centro proximal del 1er metatarsiano (1P).',
        'Paso 2/4: Marque el centro distal del 1er metatarsiano (1D).',
        'Paso 3/4: Marque el centro proximal del 2do metatarsiano (2P).',
        'Paso 4/4: Marque el centro distal del 2do metatarsiano (2D).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <line x1="84" y1="78" x2="66" y2="18" stroke="#38bdf8" stroke-width="2.2"/>
          <line x1="100" y1="78" x2="100" y2="18" stroke="#f59e0b" stroke-width="2.2"/>
          <circle cx="81" cy="70" r="3" fill="#38bdf8"/><text x="58" y="74" fill="#38bdf8" font-size="8.5">1P</text>
          <circle cx="69" cy="28" r="3" fill="#38bdf8"/><text x="46" y="30" fill="#38bdf8" font-size="8.5">1D</text>
          <circle cx="100" cy="70" r="3" fill="#f59e0b"/><text x="108" y="74" fill="#f59e0b" font-size="8.5">2P</text>
          <circle cx="100" cy="28" r="3" fill="#f59e0b"/><text x="108" y="30" fill="#f59e0b" font-size="8.5">2D</text>
        </svg>
      `,
      guideText: 'Normal: < 9°. Leve: 9°–11°. Moderado: 11°–16°. Severo: > 16° (metatarsus primus varus). Guía la selección de osteotomía distal vs. diafisaria/proximal.',
      reference: 'Coughlin MJ, Jones CP. Foot Ankle Int. 2007;28(7):759–777; Mann RA, Coughlin MJ. JBJS Am. 1981.',
      calculate(points) {
        const [p1, p2, q1, q2] = points;
        const { acute } = angleBetweenLines(p1, p2, q1, q2);

        let grade = 'Normal';
        let status = 'normal';
        let deficitText = 'Ángulo intermetatarsiano 1–2 normal (<9°).';

        if (acute > 16) {
          grade = 'Severo';
          status = 'severe';
          deficitText = 'IMA severo (>16°): metatarso primo varo acentuado (valorar corrección proximal / Lapidus).';
        } else if (acute > 11) {
          grade = 'Moderado';
          status = 'severe';
          deficitText = 'IMA moderado (11°–16°): valorar osteotomía diafisaria (Scarf) o proximal.';
        } else if (acute >= 9) {
          grade = 'Leve';
          status = 'mild';
          deficitText = 'IMA leve (9°–11°): suele corregirse con osteotomía distal (Chevron).';
        }

        return {
          value: acute,
          displayValue: `${acute.toFixed(1)}° (${grade})`,
          normalText: '< 9° (Leve 9–11° · Mod 11–16° · Sev >16°)',
          deficitText,
          status
        };
      },
      draw(ctx, engine, m) {
        const [p1, p2, q1, q2] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.2;

        drawExtendedAxis(ctx, engine, p1, p2, 24, { color, width: lw, dashed: false });
        drawExtendedAxis(ctx, engine, q1, q2, 24, { color, width: lw, dashed: true });

        drawPoint(ctx, engine, p1, color, '1P');
        drawPoint(ctx, engine, p2, color, '1D');
        drawPoint(ctx, engine, q1, color, '2P');
        drawPoint(ctx, engine, q2, color, '2D');

        drawMeasurementBox(ctx, engine, m, midpoint(p2, q2), {
          color,
          title: 'IMA'
        });
      }
    }
  ]
};
