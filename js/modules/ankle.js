/**
 * TraumaPlan — Módulo Anatómico: Tobillo y Pie (ankle.js)
 * Incluye 16 mediciones clínicas estandarizadas con referencias bibliográficas:
 *  - Tibia Distal y Mortaja: LDTA, ADTA, Ángulo Talocrural (TCA), Espacio Claro Medial (MCS),
 *    Talar Tilt, Espacio Claro Tibiofibular (TFCS), Solapamiento Tibiofibular (TFO)
 *  - Calcáneo y Retropié: Böhler, Gissane, Inclinación Calcánea (Calcaneal Pitch), Kite AP
 *  - Mediopié y Arco Longitudinal: Ángulo de Meary (Astrágalo–1er MTC), Espacio de Lisfranc (C1–M2)
 *  - Antepié / Hallux Valgus: HVA, IMA (1–2), DMAA / PASA
 * Cálculos invariantes a lateralidad (izq/der).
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

function drawPerpendicularAt(ctx, engine, origin, lineP1, lineP2, halfLen = 36, color = '#94a3b8', width = 1.3) {
  const dir = normalize(lineP2.x - lineP1.x, lineP2.y - lineP1.y);
  const perp = { x: -dir.y, y: dir.x };
  const a = { x: origin.x - perp.x * halfLen, y: origin.y - perp.y * halfLen };
  const b = { x: origin.x + perp.x * halfLen, y: origin.y + perp.y * halfLen };
  drawSegment(ctx, engine, a, b, { color, width, dashed: true });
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
        'Paso 3/4: Marque la esquina LATERAL del plafón tibial (Lat.).',
        'Paso 4/4: Marque la esquina MEDIAL del plafón tibial (Med.).'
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
        'Paso 3/4: Marque el borde ANTERIOR del plafón tibial (Ant.).',
        'Paso 4/4: Marque el borde POSTERIOR del plafón tibial (Post.).'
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
      guideText: 'Ángulo entre la perpendicular al plafón tibial y la línea intermaleolar. Normal: 79°–87° (ideal 83° ± 4°). >87° sugiere acortamiento del peroné (comparar con tobillo contralateral; diferencia habitual ≤2°).',
      reference: 'Sarkisian JS, Cody GW. J Trauma. 1976;16(4):323–326; Rolfe B et al. Foot Ankle. 1989.',
      calculate(points) {
        const [p1, p2, mm, ml] = points;
        const plafDir = normalize(p2.x - p1.x, p2.y - p1.y);
        const midPlaf = midpoint(p1, p2);
        const midMal = midpoint(mm, ml);
        const distalApprox = normalize(midMal.x - midPlaf.x, midMal.y - midPlaf.y);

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
        'Paso 2/2: Marque el borde medial de la cúpula astragalina a nivel superomedial (Astr.).'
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
      guideText: 'Normal: ≤ 4.0 mm (y similar al espacio claro superior). Un MCS >4 mm (o >5 mm en estrés gravitacional/rotación externa) sugiere lesión del ligamento deltoideo profundo e inestabilidad de mortaja.',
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
       5. TFCS — ESPACIO CLARO TIBIOFIBULAR (SINDESMOSIS, AP/MORTAJA)
       ============================================================ */
    {
      id: 'ankle_tfcs',
      name: 'TFCS (Sindesmosis Espacio Claro)',
      shortName: 'TFCS',
      fullName: 'Espacio claro tibiofibular a 1 cm proximal al plafón — sindesmosis (AP / Mortaja, mm)',
      icon: '🚨',
      pointsRequired: 2,
      requiresCalibration: true,
      pointLabels: ['Incis.', 'Per.'],
      promptSteps: [
        'Paso 1/2: A 1 cm proximal al plafón, marque el borde lateral del tubérculo POSTERIOR tibial / incisura (Incis.).',
        'Paso 2/2: Marque la cortical MEDIAL del peroné al mismo nivel (Per.).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M52 10 L52 68 L108 68 L108 10" stroke="#64748b" stroke-width="1.8" fill="rgba(148,163,184,0.06)"/>
          <path d="M122 10 L122 80 L136 80 L136 10" stroke="#64748b" stroke-width="1.8" fill="rgba(148,163,184,0.06)"/>
          <line x1="100" y1="54" x2="122" y2="54" stroke="#ef4444" stroke-width="2.8"/>
          <circle cx="100" cy="54" r="3" fill="#38bdf8"/><text x="64" y="57" fill="#38bdf8" font-size="8.5">Incis.</text>
          <circle cx="122" cy="54" r="3" fill="#ef4444"/><text x="140" y="57" fill="#ef4444" font-size="8.5">Per.</text>
          <text x="54" y="82" fill="#94a3b8" font-size="8">Medir a 1 cm sobre plafón</text>
        </svg>
      `,
      guideText: 'Parámetro más confiable para evaluar la sindesmosis (se mide 1 cm proximal al plafón tanto en AP como en mortaja). Normal: <6.0 mm. Un valor ≥6.0 mm sugiere diástasis sindesmal.',
      reference: 'Harper MC, Keller TS. Foot Ankle. 1989; Beumer A et al. Acta Orthop Scand. 2004.',
      calculate(points, calibration) {
        const [p1, p2] = points;
        const mm = calibration.getDistanceMm(p1, p2);

        let status = 'normal';
        let deficitText = 'Espacio claro tibiofibular normal (<6.0 mm): sindesmosis congruente.';
        if (mm >= 6.0) {
          status = 'severe';
          deficitText = 'TFCS ≥6.0 mm: alta sospecha de diástasis / lesión de la sindesmosis tibiofibular distal.';
        } else if (mm >= 5.0) {
          status = 'mild';
          deficitText = 'TFCS limítrofe (5.0–5.9 mm): comparar con tobillo contralateral o valorar estrés intraoperatorio.';
        }

        return {
          value: mm,
          displayValue: `${mm.toFixed(1)} mm`,
          normalText: '< 6.0 mm (AP y Mortaja)',
          deficitText,
          status
        };
      },
      draw(ctx, engine, m) {
        const [p1, p2] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.4;

        drawSegment(ctx, engine, p1, p2, { color, width: lw });
        drawPoint(ctx, engine, p1, color, 'Incis.');
        drawPoint(ctx, engine, p2, color, 'Per.');

        drawMeasurementBox(ctx, engine, m, midpoint(p1, p2), {
          color,
          title: 'TFCS'
        });
      }
    },

    /* ============================================================
       6. TFO — SOLAPAMIENTO TIBIOFIBULAR (SINDESMOSIS, AP/MORTAJA)
       ============================================================ */
    {
      id: 'ankle_tfo',
      name: 'TFO (Solapamiento Tibiofibular)',
      shortName: 'TFO',
      fullName: 'Solapamiento tibiofibular a 1 cm proximal al plafón — sindesmosis (mm)',
      icon: '↔️',
      pointsRequired: 2,
      requiresCalibration: true,
      pointLabels: ['Per.M', 'Tub.A'],
      promptSteps: [
        'Paso 1/2: A 1 cm sobre el plafón, marque la cortical MEDIAL del peroné (Per.M).',
        'Paso 2/2: Marque el borde más LATERAL del tubérculo tibial anterior / Chaput (Tub.A).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M52 10 L52 68 L118 68 L118 10" stroke="#64748b" stroke-width="1.8" fill="rgba(148,163,184,0.06)"/>
          <path d="M104 10 L104 80 L124 80 L124 10" stroke="#38bdf8" stroke-width="1.6" stroke-dasharray="3 2" fill="rgba(56,189,248,0.06)"/>
          <line x1="104" y1="54" x2="118" y2="54" stroke="#10b981" stroke-width="2.8"/>
          <circle cx="104" cy="54" r="3" fill="#38bdf8"/><text x="68" y="57" fill="#38bdf8" font-size="8.5">Per.M</text>
          <circle cx="118" cy="54" r="3" fill="#10b981"/><text x="128" y="57" fill="#10b981" font-size="8.5">Tub.A</text>
        </svg>
      `,
      guideText: 'Solapamiento entre peroné medial y tubérculo anterior tibial (1 cm sobre el plafón). En AP estricta: normal ≥6.0 mm (habitual >42% del ancho peroneo). En Mortaja (15°–20° rot. int.): normal ≥1.0 mm.',
      reference: 'Harper MC, Keller TS. Foot Ankle. 1989; Pneumaticos SG et al. Foot Ankle Int. 2002.',
      calculate(points, calibration) {
        const [p1, p2] = points;
        const mm = calibration.getDistanceMm(p1, p2);

        let status = 'normal';
        let deficitText = 'Solapamiento conservado para proyección AP (≥6.0 mm) y Mortaja (≥1.0 mm).';
        if (mm < 1.0) {
          status = 'severe';
          deficitText = 'Ausencia de solapamiento (<1.0 mm): signo de diástasis sindesmal tanto en AP como en Mortaja.';
        } else if (mm < 6.0) {
          status = 'mild';
          deficitText = 'Solapamiento entre 1.0–5.9 mm: normal si es proyección de Mortaja; reducido si es AP estricta (correlacionar con TFCS).';
        }

        return {
          value: mm,
          displayValue: `${mm.toFixed(1)} mm`,
          normalText: 'AP ≥ 6.0 mm · Mortaja ≥ 1.0 mm',
          deficitText,
          status
        };
      },
      draw(ctx, engine, m) {
        const [p1, p2] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.4;

        drawSegment(ctx, engine, p1, p2, { color, width: lw });
        drawPoint(ctx, engine, p1, color, 'Per.M');
        drawPoint(ctx, engine, p2, color, 'Tub.A');

        drawMeasurementBox(ctx, engine, m, midpoint(p1, p2), {
          color,
          title: 'TFO'
        });
      }
    },

    /* ============================================================
       7. TALAR TILT — INCLINACIÓN ASTRAGALINA (AP / MORTAJA / ESTRÉS)
       ============================================================ */
    {
      id: 'ankle_talar_tilt',
      name: 'Talar Tilt (Inclinación Astrágalo)',
      shortName: 'Talar Tilt',
      fullName: 'Ángulo de inclinación astragalina entre plafón tibial y cúpula del astrágalo (AP)',
      icon: '═',
      pointsRequired: 4,
      requiresCalibration: false,
      pointLabels: ['P1', 'P2', 'A1', 'A2'],
      promptSteps: [
        'Paso 1/4: Marque el borde medial del plafón tibial (P1).',
        'Paso 2/4: Marque el borde lateral del plafón tibial (P2).',
        'Paso 3/4: Marque el borde medial de la cúpula del astrágalo (A1).',
        'Paso 4/4: Marque el borde lateral de la cúpula del astrágalo (A2).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <line x1="48" y1="34" x2="132" y2="34" stroke="#38bdf8" stroke-width="2.2"/>
          <line x1="48" y1="54" x2="132" y2="44" stroke="#f59e0b" stroke-width="2.2"/>
          <circle cx="56" cy="34" r="3" fill="#38bdf8"/><text x="34" y="32" fill="#38bdf8" font-size="8.5">P1</text>
          <circle cx="124" cy="34" r="3" fill="#38bdf8"/><text x="130" y="32" fill="#38bdf8" font-size="8.5">P2</text>
          <circle cx="56" cy="53" r="3" fill="#f59e0b"/><text x="34" y="61" fill="#f59e0b" font-size="8.5">A1</text>
          <circle cx="124" cy="45" r="3" fill="#f59e0b"/><text x="130" y="55" fill="#f59e0b" font-size="8.5">A2</text>
        </svg>
      `,
      guideText: 'Normal en AP/Mortaja neutra en carga: ≤2.0° (paralelismo articular). >2° indica incongruencia tibiotalar; en radiografía de estrés en varo >9°–10° (o >5° respecto al tobillo sano) sugiere inestabilidad lateral crónica (LPAA + LPC).',
      reference: 'Karlsson J et al. JBJS Am. 1988; Coughlin MJ, Saltzman CL. Mann’s Surgery of the Foot and Ankle.',
      calculate(points) {
        const [p1, p2, a1, a2] = points;
        const { acute } = angleBetweenLines(p1, p2, a1, a2);

        const evalRes = evaluateClinicalRange(acute, {
          min: 0,
          max: 2,
          ideal: 0,
          unit: '°',
          mildMargin: 3,
          normalLabel: '≤ 2.0° en neutra (estrés: <9°–10°)',
          lowText: 'Mortaja congruente',
          highText: acute >= 5
            ? 'Inclinación astragalina marcada (≥5°: incongruencia / inestabilidad ligamentaria)'
            : 'Inclinación astragalina leve (2.1°–4.9°: valorar desgaste asimétrico o laxitud)'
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
        const [p1, p2, a1, a2] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.2;

        drawExtendedAxis(ctx, engine, p1, p2, 26, { color: '#38bdf8', width: lw, dashed: false });
        drawExtendedAxis(ctx, engine, a1, a2, 26, { color, width: lw, dashed: true });

        drawPoint(ctx, engine, p1, '#38bdf8', 'P1');
        drawPoint(ctx, engine, p2, '#38bdf8', 'P2');
        drawPoint(ctx, engine, a1, color, 'A1');
        drawPoint(ctx, engine, a2, color, 'A2');

        drawMeasurementBox(ctx, engine, m, midpoint(midpoint(p1, p2), midpoint(a1, a2)), {
          color,
          title: 'Talar Tilt'
        });
      }
    },

    /* ============================================================
       8. ÁNGULO DE BÖHLER — CALCÁNEO (LATERAL)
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
      guideText: 'Normal: 20° a 40° (ideal 30°). Un ángulo <20° (o negativo) indica colapso/hundimiento de la faceta posterior del calcáneo y se asocia a peor pronóstico funcional si no se restaura.',
      reference: 'Böhler L. JBJS Am. 1931;13(1):75–89; Loucks C, Buckley R. J Orthop Trauma. 1999;13(8):554–558.',
      calculate(points) {
        const [ant, fac, tub] = points;
        const internal = angle3Points(ant, fac, tub);
        const mag = 180 - internal;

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
       9. ÁNGULO CRUCIAL DE GISSANE — CALCÁNEO (LATERAL)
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
       10. ÁNGULO DE MEARY — ASTRÁGALO–1ER MTC (LATERAL EN CARGA)
       ============================================================ */
    {
      id: 'ankle_meary',
      name: 'Meary (Arco Longitudinal Lat)',
      shortName: 'Meary',
      fullName: 'Ángulo astrágalo–1er metatarsiano de Meary en perfil en carga (Pie Plano / Cavo)',
      icon: '🦶',
      pointsRequired: 4,
      requiresCalibration: false,
      pointLabels: ['A1', 'A2', 'M1', 'M2'],
      promptSteps: [
        'Paso 1/4: Marque el centro POSTERIOR del cuerpo/cuello del astrágalo (A1).',
        'Paso 2/4: Marque el centro ANTERIOR de la cabeza del astrágalo (A2 — hacia distal).',
        'Paso 3/4: Marque el centro de la BASE del 1er metatarsiano (M1).',
        'Paso 4/4: Marque el centro de la CABEZA del 1er metatarsiano (M2 — hacia distal).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <line x1="30" y1="32" x2="96" y2="54" stroke="#38bdf8" stroke-width="2.2"/>
          <line x1="88" y1="52" x2="156" y2="52" stroke="#f59e0b" stroke-width="2.2"/>
          <circle cx="38" cy="35" r="3" fill="#38bdf8"/><text x="24" y="27" fill="#38bdf8" font-size="8">A1</text>
          <circle cx="82" cy="49" r="3" fill="#38bdf8"/><text x="76" y="40" fill="#38bdf8" font-size="8">A2</text>
          <circle cx="98" cy="52" r="3" fill="#f59e0b"/><text x="96" y="66" fill="#f59e0b" font-size="8">M1</text>
          <circle cx="148" cy="52" r="3" fill="#f59e0b"/><text x="142" y="66" fill="#f59e0b" font-size="8">M2</text>
        </svg>
      `,
      guideText: 'Normal en perfil en carga: 0° ± 4° (−4° a +4°, colineal). Negativo (−, ápex plantar) = pie plano (leve 4°–15°, moderado 15°–30°, severo >30°). Positivo (+, ápex dorsal) = pie cavo.',
      reference: 'Meary R. Rev Chir Orthop Reparatrice Appar Mot. 1967; Younger AS et al. Foot Ankle Int. 2005.',
      calculate(points) {
        const [a1, a2, m1, m2] = points;
        const vTalus = normalize(a2.x - a1.x, a2.y - a1.y);
        const vMt = normalize(m2.x - m1.x, m2.y - m1.y);

        // Normal plantar (apuntando hacia abajo, +y en radiografía lateral estándar)
        let downPerp = { x: -vTalus.y, y: vTalus.x };
        if (downPerp.y < 0) downPerp = { x: -downPerp.x, y: -downPerp.y };

        const dot = clamp(vTalus.x * vMt.x + vTalus.y * vMt.y, -1, 1);
        const mag = Math.acos(dot) * DEG;
        // vMt hacia dorsal (-downPerp) = ápex plantar (pie plano, negativo); hacia plantar (+downPerp) = ápex dorsal (pie cavo, positivo)
        const dirSign = vMt.x * downPerp.x + vMt.y * downPerp.y >= 0 ? 1 : -1;
        const signed = dirSign * mag;

        let status = 'normal';
        let labelTag = 'Colineal';
        let deficitText = 'Arco longitudinal medial colineal (−4° a +4°).';

        if (signed < -4) {
          labelTag = 'Plano';
          const absVal = Math.abs(signed);
          if (absVal > 30) {
            status = 'severe';
            deficitText = 'Pie plano severo (>30°, ápex plantar) — colapso severo del arco longitudinal medial.';
          } else if (absVal > 15) {
            status = 'severe';
            deficitText = 'Pie plano moderado (15°–30°, ápex plantar).';
          } else {
            status = 'mild';
            deficitText = 'Pie plano leve (4°–15°, ápex plantar).';
          }
        } else if (signed > 4) {
          labelTag = 'Cavo';
          status = signed > 15 ? 'severe' : 'mild';
          deficitText = signed > 15
            ? 'Pie cavo marcado (>+15°, ápex dorsal) — valorar flexión plantar del 1er radio.'
            : 'Pie cavo leve (+4° a +15°, ápex dorsal).';
        }

        const signStr = signed > 0.05 ? '+' : '';
        return {
          value: signed,
          displayValue: `${signStr}${signed.toFixed(1)}° (${labelTag})`,
          normalText: '−4° a +4° (0° colineal)',
          deficitText,
          status
        };
      },
      draw(ctx, engine, m) {
        const [a1, a2, m1, m2] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.2;

        drawExtendedAxis(ctx, engine, a1, a2, 34, { color: '#38bdf8', width: lw, dashed: false });
        drawExtendedAxis(ctx, engine, m1, m2, 34, { color, width: lw, dashed: true });

        drawPoint(ctx, engine, a1, '#38bdf8', 'A1');
        drawPoint(ctx, engine, a2, '#38bdf8', 'A2');
        drawPoint(ctx, engine, m1, color, 'M1');
        drawPoint(ctx, engine, m2, color, 'M2');

        drawMeasurementBox(ctx, engine, m, midpoint(a2, m1), {
          color,
          title: 'Meary'
        });
      }
    },

    /* ============================================================
       11. INCLINACIÓN CALCÁNEA — CALCANEAL PITCH (LATERAL EN CARGA)
       ============================================================ */
    {
      id: 'ankle_calcaneal_pitch',
      name: 'Calcaneal Pitch (Inclinación Lat)',
      shortName: 'Calc. Pitch',
      fullName: 'Ángulo de inclinación calcánea respecto al plano plantar de apoyo (Lateral en carga)',
      icon: '📐',
      pointsRequired: 3,
      requiresCalibration: false,
      pointLabels: ['Ant.', 'Tub.', '5MTC'],
      promptSteps: [
        'Paso 1/3: Marque el borde plantar ANTERIOR del calcáneo / articulación calcaneocuboidea (Ant.).',
        'Paso 2/3: Marque el punto más inferior de la TUBEROSIDAD plantar del calcáneo (Tub. — vértice).',
        'Paso 3/3: Marque el punto de apoyo plantar de la cabeza del 5º METATARSIANO / suelo (5MTC).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <line x1="36" y1="68" x2="154" y2="68" stroke="#38bdf8" stroke-width="1.8" stroke-dasharray="4 3"/>
          <line x1="48" y1="68" x2="108" y2="44" stroke="#f59e0b" stroke-width="2.4"/>
          <circle cx="108" cy="44" r="3.2" fill="#f59e0b"/><text x="108" y="36" fill="#f59e0b" font-size="8.5">Ant.</text>
          <circle cx="48" cy="68" r="3.2" fill="#38bdf8"/><text x="34" y="81" fill="#38bdf8" font-size="8.5">Tub.</text>
          <circle cx="146" cy="68" r="3.2" fill="#38bdf8"/><text x="134" y="81" fill="#38bdf8" font-size="8.5">5MTC</text>
        </svg>
      `,
      guideText: 'Mide la inclinación del calcáneo respecto al plano de apoyo plantar. Normal: 20°–30° (rango funcional habitual 18°–30°). <18°–20° indica pie plano / aplanamiento del arco; >30° indica pie cavo.',
      reference: 'Coughlin MJ, Saltzman CL, Anderson RB. Mann’s Surgery of the Foot and Ankle; Younger AS et al. Foot Ankle Int. 2005.',
      calculate(points) {
        const [ant, tub, mt5] = points;
        const value = angle3Points(ant, tub, mt5);

        const evalRes = evaluateClinicalRange(value, {
          min: 20,
          max: 30,
          ideal: 24,
          unit: '°',
          mildMargin: 5,
          normalLabel: '20° a 30° (ideal 22°–25°)',
          lowText: 'Inclinación calcánea disminuida (<20° — pie plano / colapso del arco)',
          highText: 'Inclinación calcánea aumentada (>30° — pie cavo)'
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
        const [ant, tub, mt5] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.2;

        drawSegment(ctx, engine, tub, mt5, { color: '#38bdf8', width: Math.max(1.5, lw * 0.8), dashed: true });
        drawSegment(ctx, engine, tub, ant, { color, width: lw });

        drawPoint(ctx, engine, ant, color, 'Ant.');
        drawPoint(ctx, engine, tub, color, 'Tub.');
        drawPoint(ctx, engine, mt5, '#38bdf8', '5MTC');

        drawMeasurementBox(ctx, engine, m, midpoint(tub, ant), {
          color,
          title: 'Calc. Pitch'
        });
      }
    },

    /* ============================================================
       12. ÁNGULO DE KITE — ASTRÁGALO–CALCÁNEO AP (RETROPIÉ)
       ============================================================ */
    {
      id: 'ankle_kite_ap',
      name: 'Kite (Astrágalo–Calcáneo AP)',
      shortName: 'Kite AP',
      fullName: 'Ángulo astrágalo–calcáneo de Kite en proyección AP en carga (Retropié)',
      icon: '📐',
      pointsRequired: 4,
      requiresCalibration: false,
      pointLabels: ['A1', 'A2', 'C1', 'C2'],
      promptSteps: [
        'Paso 1/4: Marque el centro posterior del eje del ASTRÁGALO en AP (A1).',
        'Paso 2/4: Marque el centro de la cabeza del ASTRÁGALO (A2).',
        'Paso 3/4: Marque el extremo posterior del eje/borde lateral del CALCÁNEO (C1).',
        'Paso 4/4: Marque el extremo anterior del eje/borde lateral del CALCÁNEO (C2).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <line x1="94" y1="78" x2="72" y2="18" stroke="#38bdf8" stroke-width="2.2"/>
          <line x1="86" y1="78" x2="112" y2="20" stroke="#f59e0b" stroke-width="2.2"/>
          <circle cx="90" cy="68" r="3" fill="#38bdf8"/><text x="64" y="72" fill="#38bdf8" font-size="8">A1</text>
          <circle cx="76" cy="28" r="3" fill="#38bdf8"/><text x="50" y="30" fill="#38bdf8" font-size="8">A2</text>
          <circle cx="91" cy="68" r="3" fill="#f59e0b"/><text x="102" y="72" fill="#f59e0b" font-size="8">C1</text>
          <circle cx="108" cy="28" r="3" fill="#f59e0b"/><text x="116" y="30" fill="#f59e0b" font-size="8">C2</text>
        </svg>
      `,
      guideText: 'Normal en AP en carga: 20°–40° en niños (~15°–35° en adultos). <15°–20° (ejes paralelos) indica retropié en varo / pie equinovaro; >40° indica retropié en valgo / pie plano valgo.',
      reference: 'Simons GW. JBJS Br. 1977; Vanderwilde R et al. JBJS Am. 1988.',
      calculate(points) {
        const [a1, a2, c1, c2] = points;
        const { acute } = angleBetweenLines(a1, a2, c1, c2);

        const evalRes = evaluateClinicalRange(acute, {
          min: 18,
          max: 38,
          ideal: 28,
          unit: '°',
          mildMargin: 7,
          normalLabel: '18° a 38° (adulto ~15–35° · niño ~20–40°)',
          lowText: 'Kite disminuido (<18°: paralelismo astrágalo-calcáneo — retropié varo / pie equinovaro)',
          highText: 'Kite aumentado (>38°: divergencia — retropié valgo / pie plano valgo)'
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
        const [a1, a2, c1, c2] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.2;

        drawExtendedAxis(ctx, engine, a1, a2, 26, { color: '#38bdf8', width: lw, dashed: false });
        drawExtendedAxis(ctx, engine, c1, c2, 26, { color, width: lw, dashed: true });

        drawPoint(ctx, engine, a1, '#38bdf8', 'A1');
        drawPoint(ctx, engine, a2, '#38bdf8', 'A2');
        drawPoint(ctx, engine, c1, color, 'C1');
        drawPoint(ctx, engine, c2, color, 'C2');

        drawMeasurementBox(ctx, engine, m, midpoint(a2, c2), {
          color,
          title: 'Kite AP'
        });
      }
    },

    /* ============================================================
       13. ESPACIO DE LISFRANC — C1–M2 (AP PIE, CALIBRADO mm)
       ============================================================ */
    {
      id: 'ankle_lisfranc_gap',
      name: 'Lisfranc C1–M2 (AP Pie, mm)',
      shortName: 'Lisfranc',
      fullName: 'Intervalo entre 1ª cuña (C1) y base del 2º metatarsiano (M2) — lesión de Lisfranc (mm)',
      icon: '🚨',
      pointsRequired: 2,
      requiresCalibration: true,
      pointLabels: ['C1', 'M2'],
      promptSteps: [
        'Paso 1/2: Marque la cortical LATERAL de la 1ª cuña / cuneiforme medial (C1).',
        'Paso 2/2: Marque la cortical MEDIAL enfrentada de la base del 2º metatarsiano (M2).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="46" y="34" width="32" height="44" rx="5" stroke="#64748b" stroke-width="1.8" fill="rgba(148,163,184,0.06)"/>
          <rect x="96" y="14" width="26" height="54" rx="5" stroke="#64748b" stroke-width="1.8" fill="rgba(148,163,184,0.06)"/>
          <line x1="78" y1="52" x2="96" y2="52" stroke="#ef4444" stroke-width="2.8"/>
          <circle cx="78" cy="52" r="3.2" fill="#38bdf8"/><text x="52" y="28" fill="#38bdf8" font-size="8.5">C1</text>
          <circle cx="96" cy="52" r="3.2" fill="#ef4444"/><text x="104" y="78" fill="#ef4444" font-size="8.5">M2</text>
        </svg>
      `,
      guideText: 'Normal: ≤2.0 mm (habitual ~1.0–1.5 mm). Una separación >2.0 mm (y especialmente >2.7 mm o asimetría >1–2 mm vs. pie sano) sugiere lesión del ligamento de Lisfranc e inestabilidad tarsometatarsiana.',
      reference: 'Myerson MS et al. Foot Ankle. 1986; Nunley JA, Vertullo CJ. Am J Sports Med. 2002.',
      calculate(points, calibration) {
        const [p1, p2] = points;
        const mm = calibration.getDistanceMm(p1, p2);

        let status = 'normal';
        let deficitText = 'Intervalo C1–M2 normal (≤2.0 mm). Verificar además continuidad del borde medial de M2 con C2.';
        if (mm > 2.7) {
          status = 'severe';
          deficitText = 'Diástasis C1–M2 (>2.7 mm): altamente sugestiva de lesión de Lisfranc / inestabilidad del mediopié — valorar TC y reducción anatómica.';
        } else if (mm > 2.0) {
          status = 'mild';
          deficitText = 'Espacio C1–M2 limítrofe (2.1–2.7 mm): realizar AP bilateral en carga o TC para descartar lesión sutil de Lisfranc.';
        }

        return {
          value: mm,
          displayValue: `${mm.toFixed(1)} mm`,
          normalText: '≤ 2.0 mm (diástasis si >2.7 mm)',
          deficitText,
          status
        };
      },
      draw(ctx, engine, m) {
        const [p1, p2] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.4;

        drawSegment(ctx, engine, p1, p2, { color, width: lw });
        drawPoint(ctx, engine, p1, color, 'C1');
        drawPoint(ctx, engine, p2, color, 'M2');

        drawMeasurementBox(ctx, engine, m, midpoint(p1, p2), {
          color,
          title: 'Lisfranc'
        });
      }
    },

    /* ============================================================
       14. HVA — ÁNGULO DE HALLUX VALGUS (AP PIE EN CARGA)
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
      guideText: 'Normal: <15°. Leve: 15°–20°. Moderado: 20°–40°. Severo: >40°.',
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
       15. IMA — ÁNGULO INTERMETATARSIANO 1–2 (AP PIE EN CARGA)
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
      guideText: 'Normal: <9°. Leve: 9°–11°. Moderado: 11°–16°. Severo: >16° (metatarsus primus varus). Guía la selección de osteotomía distal vs. diafisaria/proximal.',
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
    },

    /* ============================================================
       16. DMAA / PASA — ÁNGULO ARTICULAR METATARSIANO DISTAL (AP)
       ============================================================ */
    {
      id: 'ankle_dmaa',
      name: 'DMAA / PASA (1er MTC AP)',
      shortName: 'DMAA',
      fullName: 'Ángulo articular metatarsiano distal — inclinación de la carilla distal 1er MTC (AP)',
      icon: '📐',
      pointsRequired: 4,
      requiresCalibration: false,
      pointLabels: ['M1', 'M2', 'ArtM', 'ArtL'],
      promptSteps: [
        'Paso 1/4: Marque el centro proximal del 1er metatarsiano (M1).',
        'Paso 2/4: Marque el centro distal del 1er metatarsiano (M2).',
        'Paso 3/4: Marque el borde MEDIAL del cartílago articular de la cabeza del 1er MTC (ArtM).',
        'Paso 4/4: Marque el borde LATERAL del cartílago articular de la cabeza del 1er MTC (ArtL).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <line x1="90" y1="80" x2="90" y2="20" stroke="#38bdf8" stroke-width="1.8" stroke-dasharray="4 3"/>
          <line x1="60" y1="30" x2="120" y2="30" stroke="#94a3b8" stroke-width="1.3" stroke-dasharray="3 3"/>
          <line x1="66" y1="24" x2="114" y2="36" stroke="#f59e0b" stroke-width="2.4"/>
          <circle cx="90" cy="70" r="3" fill="#38bdf8"/><text x="96" y="73" fill="#38bdf8" font-size="8.5">M1</text>
          <circle cx="90" cy="48" r="3" fill="#38bdf8"/><text x="96" y="51" fill="#38bdf8" font-size="8.5">M2</text>
          <circle cx="70" cy="25" r="3" fill="#f59e0b"/><text x="40" y="24" fill="#f59e0b" font-size="8">ArtM</text>
          <circle cx="110" cy="35" r="3" fill="#f59e0b"/><text x="116" y="38" fill="#f59e0b" font-size="8">ArtL</text>
        </svg>
      `,
      guideText: 'Ángulo entre la superficie articular distal del 1er metatarsiano y la perpendicular a su eje longitudinal. Normal: ≤10° (ideal <8°). Un DMAA >10°–15° en Hallux Valgus congruente suele requerir osteotomía biplanar (Chevron biplanar / Akin) para evitar recidiva.',
      reference: 'Coughlin MJ, Jones CP. Foot Ankle Int. 2007;28(7):759–777; Richardson EG et al. Foot Ankle. 1993.',
      calculate(points) {
        const [m1, m2, artM, artL] = points;
        const { acute } = angleBetweenLines(m1, m2, artM, artL);
        const dmaa = 90 - acute;

        const evalRes = evaluateClinicalRange(dmaa, {
          min: 0,
          max: 10,
          ideal: 6,
          unit: '°',
          mildMargin: 5,
          normalLabel: '≤ 10° (ideal < 8°)',
          lowText: 'Superficie articular perpendicular al eje',
          highText: dmaa > 15
            ? 'DMAA muy aumentado (>15°): valorar osteotomía biplanar (Chevron biplanar / Akin)'
            : 'DMAA aumentado (10°–15°): inclinación lateral de la carilla articular'
        });

        return {
          value: dmaa,
          displayValue: `${dmaa.toFixed(1)}°`,
          normalText: evalRes.normalText,
          deficitText: evalRes.deficitText,
          status: evalRes.status
        };
      },
      draw(ctx, engine, m) {
        const [m1, m2, artM, artL] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.2;
        const artMid = midpoint(artM, artL);

        drawExtendedAxis(ctx, engine, m1, m2, 34, { color: '#38bdf8', width: Math.max(1.4, lw * 0.8), dashed: true });
        drawPerpendicularAt(ctx, engine, artMid, m1, m2, 34, '#94a3b8', Math.max(1.2, lw * 0.65));
        drawSegment(ctx, engine, artM, artL, { color, width: lw });

        drawPoint(ctx, engine, m1, '#38bdf8', 'M1');
        drawPoint(ctx, engine, m2, '#38bdf8', 'M2');
        drawPoint(ctx, engine, artM, color, 'ArtM');
        drawPoint(ctx, engine, artL, color, 'ArtL');

        drawMeasurementBox(ctx, engine, m, artMid, {
          color,
          title: 'DMAA'
        });
      }
    }
  ]
};
