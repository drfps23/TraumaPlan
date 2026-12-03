/**
 * TraumaPlan — Módulo Anatómico: Hombro y Húmero Proximal (shoulder.js)
 * Incluye 12 mediciones clínicas estandarizadas con referencias bibliográficas:
 *  - Trauma y Alineación: NSA, GT–HH, Calcar de Hertel, CCD, ACJS
 *  - Manguito y Artrosis: CSA, AHD, Índice Acromial (AI), Espacio Glenohumeral (GHJS)
 *  - Planificación de Artroplastia: Ángulo β (Maurer), Ángulo RSA (Boileau), Diámetro Cabeza Humeral
 * Todos los cálculos son invariantes a lateralidad (izq/der).
 */

import {
  DEG,
  normalize,
  midpoint,
  angle3Points,
  angleBetweenLines,
  perpendicularDistance,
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

function drawPerpendicularSegment(ctx, engine, origin, lineP1, lineP2, halfLen = 40, color = '#94a3b8', width = 1.4) {
  const dir = normalize(lineP2.x - lineP1.x, lineP2.y - lineP1.y);
  const perp = { x: -dir.y, y: dir.x };
  const a = { x: origin.x - perp.x * halfLen, y: origin.y - perp.y * halfLen };
  const b = { x: origin.x + perp.x * halfLen, y: origin.y + perp.y * halfLen };
  drawSegment(ctx, engine, a, b, { color, width, dashed: true });
}

export const shoulderModule = {
  id: 'shoulder',
  name: 'Hombro y Húmero Proximal',
  tools: [
    /* ============================================================
       1. NSA — ÁNGULO CERVICODIAFISARIO HUMERAL (AP)
       ============================================================ */
    {
      id: 'shoulder_nsa',
      name: 'NSA (Cervicodiafisario)',
      shortName: 'NSA',
      fullName: 'Ángulo cervicodiafisario humeral (AP)',
      icon: '📐',
      pointsRequired: 4,
      requiresCalibration: false,
      pointLabels: ['D1', 'D2', 'CS', 'CI'],
      promptSteps: [
        'Paso 1/4: Marque el centro proximal de la diáfisis humeral (D1).',
        'Paso 2/4: Marque el centro distal de la diáfisis humeral (D2).',
        'Paso 3/4: Marque el borde SUPERIOR del cuello anatómico humeral (CS).',
        'Paso 4/4: Marque el borde INFERIOR del cuello anatómico / calcar medial (CI).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M74 84 L74 42 C66 36 66 24 76 20 C84 12 104 12 108 24 C112 34 104 44 94 46 L94 84" stroke="#64748b" stroke-width="1.8" fill="rgba(148,163,184,0.06)"/>
          <line x1="84" y1="84" x2="84" y2="18" stroke="#38bdf8" stroke-width="1.6" stroke-dasharray="4 3"/>
          <line x1="76" y1="20" x2="96" y2="44" stroke="#f59e0b" stroke-width="2.2"/>
          <line x1="86" y1="32" x2="108" y2="16" stroke="#94a3b8" stroke-width="1.3" stroke-dasharray="3 3"/>
          <circle cx="84" cy="48" r="3" fill="#38bdf8"/><text x="54" y="51" fill="#38bdf8" font-size="8.5">D1</text>
          <circle cx="84" cy="76" r="3" fill="#38bdf8"/><text x="54" y="79" fill="#38bdf8" font-size="8.5">D2</text>
          <circle cx="76" cy="20" r="3" fill="#f59e0b"/><text x="48" y="20" fill="#f59e0b" font-size="8.5">CS</text>
          <circle cx="96" cy="44" r="3" fill="#f59e0b"/><text x="102" y="48" fill="#f59e0b" font-size="8.5">CI</text>
        </svg>
      `,
      guideText: 'Ángulo entre el eje diafisario humeral y la perpendicular al plano del cuello anatómico. Normal: 130°–140° (ideal 135°). <120° aumenta significativamente el riesgo de colapso en varo y cut-out. (Para colapsos extremos <90°, utilice Ángulo Libre).',
      reference: 'Boileau P, Walch G. JBJS Br. 1997;79(5):857–865; Agudelo J et al. J Orthop Trauma. 2007;21(10):676–681.',
      calculate(points) {
        const [p1, p2, p3, p4] = points;
        const { acute } = angleBetweenLines(p1, p2, p3, p4);
        const value = 90 + acute;

        const evalRes = evaluateClinicalRange(value, {
          min: 130,
          max: 140,
          ideal: 135,
          unit: '°',
          mildMargin: 10,
          normalLabel: '130° a 140° (ideal 135°)',
          lowText: 'Colapso / consolidación en varo (riesgo de fallo si <120°)',
          highText: 'Impactación / desviación en valgo humeral'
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
        const midNeck = midpoint(p3, p4);

        drawExtendedAxis(ctx, engine, p1, p2, 45, { color, width: Math.max(1.4, lw * 0.75), dashed: true });
        drawSegment(ctx, engine, p3, p4, { color, width: lw });
        drawPerpendicularSegment(ctx, engine, midNeck, p3, p4, 48, '#94a3b8', Math.max(1.2, lw * 0.6));

        drawPoint(ctx, engine, p1, color, 'D1');
        drawPoint(ctx, engine, p2, color, 'D2');
        drawPoint(ctx, engine, p3, color, 'CS');
        drawPoint(ctx, engine, p4, color, 'CI');

        drawMeasurementBox(ctx, engine, m, midNeck, {
          color,
          title: 'NSA'
        });
      }
    },

    /* ============================================================
       2. CSA — ÁNGULO CRÍTICO DEL HOMBRO (AP VERDADERA / GRASHEY)
       ============================================================ */
    {
      id: 'shoulder_csa',
      name: 'CSA (Ángulo Crítico Hombro)',
      shortName: 'CSA',
      fullName: 'Ángulo crítico del hombro en AP verdadera (Grashey)',
      icon: '∠',
      pointsRequired: 3,
      requiresCalibration: false,
      pointLabels: ['GS', 'GI', 'Acr.'],
      promptSteps: [
        'Paso 1/3: Marque el borde SUPERIOR de la fosa glenoidea (GS).',
        'Paso 2/3: Marque el borde INFERIOR de la fosa glenoidea (GI — vértice).',
        'Paso 3/3: Marque el borde inferolateral más externo del acromion (Acr.).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M52 24 C66 18 98 16 118 24" stroke="#64748b" stroke-width="2.4" stroke-linecap="round"/>
          <path d="M78 34 C84 44 84 60 78 70" stroke="#64748b" stroke-width="2.2" stroke-linecap="round"/>
          <line x1="78" y1="34" x2="78" y2="70" stroke="#38bdf8" stroke-width="2"/>
          <line x1="78" y1="70" x2="118" y2="24" stroke="#f59e0b" stroke-width="2"/>
          <circle cx="78" cy="34" r="3" fill="#38bdf8"/><text x="50" y="37" fill="#38bdf8" font-size="8.5">P1 GS</text>
          <circle cx="78" cy="70" r="3" fill="#38bdf8"/><text x="50" y="74" fill="#38bdf8" font-size="8.5">P2 GI</text>
          <circle cx="118" cy="24" r="3" fill="#f59e0b"/><text x="122" y="25" fill="#f59e0b" font-size="8.5">P3 Acr.</text>
        </svg>
      `,
      guideText: 'Normal: 30°–35° (ideal 33°). >35° se asocia a rotura del manguito rotador por sobrecarga de cizallamiento del deltoides; <30° a artrosis glenohumeral concéntrica.',
      reference: 'Moor BK, Bouaicha S, Rothenfluh DA, Sukthankar A, Gerber C. Bone Joint J. 2013;95-B(7):935–941.',
      calculate(points) {
        const [gs, gi, acr] = points;
        const value = angle3Points(gs, gi, acr);

        const evalRes = evaluateClinicalRange(value, {
          min: 30,
          max: 35,
          ideal: 33,
          unit: '°',
          mildMargin: 4,
          normalLabel: '30° a 35° (ideal 33°)',
          lowText: 'CSA disminuido (asociado a artrosis glenohumeral)',
          highText: 'CSA aumentado (asociado a rotura del manguito rotador)'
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
        const [gs, gi, acr] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.2;

        drawSegment(ctx, engine, gs, gi, { color, width: lw });
        drawSegment(ctx, engine, gi, acr, { color, width: lw });

        drawPoint(ctx, engine, gs, color, 'GS');
        drawPoint(ctx, engine, gi, color, 'GI');
        drawPoint(ctx, engine, acr, color, 'Acr.');

        drawMeasurementBox(ctx, engine, m, gi, {
          color,
          title: 'CSA'
        });
      }
    },

    /* ============================================================
       3. AHD — DISTANCIA ACROMIOHUMERAL (AP — CALIBRADO mm)
       ============================================================ */
    {
      id: 'shoulder_ahd',
      name: 'AHD (Distancia Acromiohumeral)',
      shortName: 'AHD',
      fullName: 'Espacio subacromial / distancia acromiohumeral (mm)',
      icon: '↕️',
      pointsRequired: 2,
      requiresCalibration: true,
      pointLabels: ['Acr.', 'CH'],
      promptSteps: [
        'Paso 1/2: Marque la cortical inferior del acromion (Acr.).',
        'Paso 2/2: Marque el punto más superior de la cabeza humeral (CH).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M52 26 C74 22 106 22 128 28" stroke="#64748b" stroke-width="2.4" stroke-linecap="round"/>
          <path d="M68 72 C68 50 112 50 112 72" stroke="#64748b" stroke-width="2" fill="rgba(148,163,184,0.06)"/>
          <line x1="90" y1="25" x2="90" y2="54" stroke="#10b981" stroke-width="2.4"/>
          <circle cx="90" cy="25" r="3.5" fill="#10b981"/><text x="98" y="21" fill="#10b981" font-size="8.5">P1 Acr.</text>
          <circle cx="90" cy="54" r="3.5" fill="#10b981"/><text x="98" y="58" fill="#10b981" font-size="8.5">P2 CH</text>
        </svg>
      `,
      guideText: 'Normal: 7 a 14 mm (ideal 10 mm). Un espacio <7 mm (<6 mm en artropatía de Hamada) indica ascenso cefálico y alta probabilidad de rotura masiva del manguito.',
      reference: 'Weiner DS, Macnab I. JBJS Br. 1970;52(3):524–527; Saupe N et al. Radiology. 2006;238(2):614–621.',
      calculate(points, calibration) {
        const [p1, p2] = points;
        const mm = calibration.getDistanceMm(p1, p2);

        const evalRes = evaluateClinicalRange(mm, {
          min: 7,
          max: 14,
          ideal: 10,
          unit: ' mm',
          mildMargin: 2,
          normalLabel: '7.0 a 14.0 mm (ideal 10 mm)',
          lowText: 'Disminución del espacio subacromial (<7 mm: valorar manguito)',
          highText: 'Espacio subacromial aumentado (valorar subluxación inferior)'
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
        drawPoint(ctx, engine, p1, color, 'Acr.');
        drawPoint(ctx, engine, p2, color, 'CH');

        drawMeasurementBox(ctx, engine, m, midpoint(p1, p2), {
          color,
          title: 'AHD'
        });
      }
    },

    /* ============================================================
       4. AI — ÍNDICE ACROMIAL DE NYFFELER (AP — SIN CALIBRACIÓN)
       ============================================================ */
    {
      id: 'shoulder_acromion_index',
      name: 'AI (Índice Acromial)',
      shortName: 'AI',
      fullName: 'Índice acromial de Nyffeler (cociente GA / GH)',
      icon: '⚖️',
      pointsRequired: 4,
      requiresCalibration: false,
      pointLabels: ['GS', 'GI', 'Acr.', 'Húm.'],
      promptSteps: [
        'Paso 1/4: Marque el borde SUPERIOR de la glena (GS).',
        'Paso 2/4: Marque el borde INFERIOR de la glena (GI — define el plano glenoideo).',
        'Paso 3/4: Marque el borde más LATERAL del acromion (Acr.).',
        'Paso 4/4: Marque el borde más LATERAL de la cabeza humeral / troquíter (Húm.).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <line x1="64" y1="14" x2="64" y2="78" stroke="#38bdf8" stroke-width="1.8" stroke-dasharray="4 3"/>
          <line x1="64" y1="26" x2="108" y2="26" stroke="#f59e0b" stroke-width="2.2"/>
          <line x1="64" y1="54" x2="128" y2="54" stroke="#10b981" stroke-width="2.2"/>
          <circle cx="64" cy="24" r="3" fill="#38bdf8"/><text x="38" y="26" fill="#38bdf8" font-size="8.5">GS</text>
          <circle cx="64" cy="64" r="3" fill="#38bdf8"/><text x="38" y="67" fill="#38bdf8" font-size="8.5">GI</text>
          <circle cx="108" cy="26" r="3" fill="#f59e0b"/><text x="112" y="24" fill="#f59e0b" font-size="8.5">GA</text>
          <circle cx="128" cy="54" r="3" fill="#10b981"/><text x="132" y="57" fill="#10b981" font-size="8.5">GH</text>
        </svg>
      `,
      guideText: 'Cociente entre la extensión lateral del acromion (GA) y del húmero proximal (GH) desde el plano glenoideo. Normal: 0.60–0.73 (>0.73 se asocia a rotura del manguito).',
      reference: 'Nyffeler RW, Werner CML, Sukthankar A, Schmid MR, Gerber C. JBJS Am. 2006;88(4):800–805.',
      calculate(points) {
        const [gs, gi, acr, hum] = points;
        const ga = perpendicularDistance(acr, gs, gi);
        const gh = perpendicularDistance(hum, gs, gi);
        const ratio = gh.distance > 1e-4 ? ga.distance / gh.distance : 0;

        const evalRes = evaluateClinicalRange(ratio, {
          min: 0.6,
          max: 0.73,
          ideal: 0.64,
          unit: '',
          mildMargin: 0.08,
          normalLabel: '0.60 a 0.73 (ideal 0.64)',
          lowText: 'Índice acromial bajo (asociado a artrosis glenohumeral)',
          highText: 'Extensión acromial aumentada (riesgo de rotura del manguito)'
        });

        return {
          value: ratio,
          displayValue: ratio.toFixed(2),
          normalText: evalRes.normalText,
          deficitText: evalRes.deficitText,
          status: evalRes.status,
          projAcr: ga.projection,
          projHum: gh.projection
        };
      },
      draw(ctx, engine, m) {
        const [gs, gi, acr, hum] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.2;

        const projAcr = m.result.projAcr || projectPointOnLine(acr, gs, gi);
        const projHum = m.result.projHum || projectPointOnLine(hum, gs, gi);

        drawExtendedAxis(ctx, engine, gs, gi, 40, { color, width: Math.max(1.4, lw * 0.75), dashed: true });
        drawSegment(ctx, engine, projAcr, acr, { color, width: lw });
        drawSegment(ctx, engine, projHum, hum, { color, width: lw, dashed: true });

        drawPoint(ctx, engine, gs, color, 'GS');
        drawPoint(ctx, engine, gi, color, 'GI');
        drawPoint(ctx, engine, acr, color, 'Acr.');
        drawPoint(ctx, engine, hum, color, 'Húm.');

        drawMeasurementBox(ctx, engine, m, midpoint(acr, hum), {
          color,
          title: 'AI'
        });
      }
    },

    /* ============================================================
       5. ÁNGULO β DE MAURER — INCLINACIÓN GLENOIDEA GLOBAL (AP)
       ============================================================ */
    {
      id: 'shoulder_beta_angle',
      name: 'Ángulo β (Inclinación Glena)',
      shortName: 'Ángulo β',
      fullName: 'Inclinación glenoidea global respecto a fosa supraespinosa (Maurer)',
      icon: '🧭',
      pointsRequired: 4,
      requiresCalibration: false,
      pointLabels: ['FM', 'FL', 'GS', 'GI'],
      promptSteps: [
        'Paso 1/4: Marque el extremo MEDIAL del piso de la fosa supraespinosa (FM).',
        'Paso 2/4: Marque el extremo LATERAL del piso de la fosa supraespinosa (FL).',
        'Paso 3/4: Marque el borde SUPERIOR de la fosa glenoidea (GS).',
        'Paso 4/4: Marque el borde INFERIOR de la fosa glenoidea (GI).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <line x1="34" y1="36" x2="108" y2="36" stroke="#38bdf8" stroke-width="2"/>
          <line x1="106" y1="22" x2="114" y2="70" stroke="#f59e0b" stroke-width="2.2"/>
          <circle cx="42" cy="36" r="3" fill="#38bdf8"/><text x="24" y="28" fill="#38bdf8" font-size="8.5">P1 FM</text>
          <circle cx="96" cy="36" r="3" fill="#38bdf8"/><text x="78" y="28" fill="#38bdf8" font-size="8.5">P2 FL</text>
          <circle cx="106" cy="22" r="3" fill="#f59e0b"/><text x="114" y="23" fill="#f59e0b" font-size="8.5">P3 GS</text>
          <circle cx="114" cy="70" r="3" fill="#f59e0b"/><text x="120" y="72" fill="#f59e0b" font-size="8.5">P4 GI</text>
        </svg>
      `,
      guideText: 'Normal: 75°–85° (media 79.6° ± 3.9°). Un ángulo β <75° indica inclinación glenoidea superior aumentada. Para planificar baseplate de prótesis reversa, complemente con el Ángulo RSA de Boileau.',
      reference: 'Maurer A, Fucentese SF, Pfirrmann CWA, Wirth SH, Djahangiri A, Jost B, Gerber C. J Shoulder Elbow Surg. 2012;21(8):1096–1103.',
      calculate(points) {
        const [fm, fl, gs, gi] = points;
        const fossaMedial = normalize(fm.x - fl.x, fm.y - fl.y);
        const glenoidUp = normalize(gs.x - gi.x, gs.y - gi.y);
        const dot = clamp(fossaMedial.x * glenoidUp.x + fossaMedial.y * glenoidUp.y, -1, 1);
        const beta = Math.acos(dot) * DEG;
        const globalTilt = 90 - beta;

        const evalRes = evaluateClinicalRange(beta, {
          min: 75,
          max: 85,
          ideal: 80,
          unit: '°',
          mildMargin: 6,
          normalLabel: '75° a 85° (media 80°)',
          lowText: 'Inclinación glenoidea superior aumentada',
          highText: 'Inclinación glenoidea neutra / inferior'
        });

        const tiltLabel = globalTilt >= 0 ? `+${globalTilt.toFixed(1)}° sup.` : `${globalTilt.toFixed(1)}° inf.`;

        return {
          value: beta,
          displayValue: `${beta.toFixed(1)}°`,
          normalText: evalRes.normalText,
          deficitText: `Inclinación global (90°−β): ${tiltLabel} · ${evalRes.deficitText}`,
          status: evalRes.status
        };
      },
      draw(ctx, engine, m) {
        const [fm, fl, gs, gi] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.2;

        drawExtendedAxis(ctx, engine, fm, fl, 35, { color, width: Math.max(1.4, lw * 0.8), dashed: true });
        drawExtendedAxis(ctx, engine, gs, gi, 25, { color, width: lw, dashed: false });

        drawPoint(ctx, engine, fm, color, 'FM');
        drawPoint(ctx, engine, fl, color, 'FL');
        drawPoint(ctx, engine, gs, color, 'GS');
        drawPoint(ctx, engine, gi, color, 'GI');

        drawMeasurementBox(ctx, engine, m, midpoint(fl, gs), {
          color,
          title: 'Ángulo β'
        });
      }
    },

    /* ============================================================
       6. ÁNGULO RSA DE BOILEAU — INCLINACIÓN GLENA INFERIOR (AP)
       ============================================================ */
    {
      id: 'shoulder_rsa_angle',
      name: 'Ángulo RSA (Boileau)',
      shortName: 'RSA',
      fullName: 'Ángulo de inclinación de la glena inferior para prótesis reversa (Boileau)',
      icon: '📐',
      pointsRequired: 4,
      requiresCalibration: false,
      pointLabels: ['FM', 'FL', 'GM', 'GI'],
      promptSteps: [
        'Paso 1/4: Marque el extremo MEDIAL del piso de la fosa supraespinosa (FM).',
        'Paso 2/4: Marque el extremo LATERAL del piso de la fosa supraespinosa (FL).',
        'Paso 3/4: Marque el punto donde el piso de la fosa cruza la fosa glenoidea (GM — glena media).',
        'Paso 4/4: Marque el borde INFERIOR de la fosa glenoidea (GI).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <line x1="30" y1="38" x2="112" y2="38" stroke="#38bdf8" stroke-width="1.9"/>
          <line x1="112" y1="38" x2="112" y2="74" stroke="#94a3b8" stroke-width="1.5" stroke-dasharray="3 3"/>
          <line x1="108" y1="38" x2="122" y2="72" stroke="#f59e0b" stroke-width="2.3"/>
          <circle cx="38" cy="38" r="3" fill="#38bdf8"/><text x="22" y="30" fill="#38bdf8" font-size="8.5">FM</text>
          <circle cx="92" cy="38" r="3" fill="#38bdf8"/><text x="80" y="30" fill="#38bdf8" font-size="8.5">FL</text>
          <circle cx="108" cy="38" r="3" fill="#f59e0b"/><text x="115" y="35" fill="#f59e0b" font-size="8.5">GM</text>
          <circle cx="122" cy="72" r="3" fill="#f59e0b"/><text x="128" y="75" fill="#f59e0b" font-size="8.5">GI</text>
        </svg>
      `,
      guideText: 'Mide la inclinación específica de la glena inferior (asiento de la metaglena) frente a la perpendicular al piso supraespinoso. Normal nativo: ~10°–22° (media ~16°–20°). La meta en prótesis reversa (RSA) es corregir a 0° (o ligera inclinación inferior) para prevenir el notching escapular.',
      reference: 'Boileau P, Gauci MO, Wagner ER, Clowez G, Chaoui J, Chelli M, Walch G. J Shoulder Elbow Surg. 2019;28(11):2139–2147.',
      calculate(points) {
        const [fm, fl, gm, gi] = points;
        const fossaMedial = normalize(fm.x - fl.x, fm.y - fl.y);
        const infGlenoidUp = normalize(gm.x - gi.x, gm.y - gi.y);
        const dot = clamp(fossaMedial.x * infGlenoidUp.x + fossaMedial.y * infGlenoidUp.y, -1, 1);
        const betaInf = Math.acos(dot) * DEG;
        const rsa = 90 - betaInf;

        const evalRes = evaluateClinicalRange(rsa, {
          min: 10,
          max: 22,
          ideal: 16,
          unit: '°',
          mildMargin: 8,
          normalLabel: 'Nativo 10°–22° (meta baseplate RSA: 0°)',
          lowText: rsa <= 2
            ? 'Inclinación neutra/inferior (favorable para baseplate RSA)'
            : 'Inclinación superior leve de glena inferior',
          highText: 'Inclinación superior severa de glena inferior (>22°: valorar BIO-RSA / baseplate aumentada)'
        });

        const sign = rsa > 0 ? '+' : '';
        return {
          value: rsa,
          displayValue: `${sign}${rsa.toFixed(1)}°`,
          normalText: evalRes.normalText,
          deficitText: `Corrección a 0°: ${Math.abs(rsa).toFixed(1)}° · ${evalRes.deficitText}`,
          status: evalRes.status
        };
      },
      draw(ctx, engine, m) {
        const [fm, fl, gm, gi] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.2;

        drawExtendedAxis(ctx, engine, fm, fl, 35, { color, width: Math.max(1.4, lw * 0.75), dashed: true });
        drawPerpendicularSegment(ctx, engine, gm, fm, fl, 55, '#94a3b8', Math.max(1.2, lw * 0.65));
        drawSegment(ctx, engine, gm, gi, { color, width: lw + 0.3 });

        drawPoint(ctx, engine, fm, color, 'FM');
        drawPoint(ctx, engine, fl, color, 'FL');
        drawPoint(ctx, engine, gm, color, 'GM');
        drawPoint(ctx, engine, gi, color, 'GI');

        drawMeasurementBox(ctx, engine, m, midpoint(gm, gi), {
          color,
          title: 'RSA'
        });
      }
    },

    /* ============================================================
       7. CALCAR DE HERTEL — EXTENSIÓN METAFISARIA MEDIAL (AP, mm)
       ============================================================ */
    {
      id: 'shoulder_hertel_calcar',
      name: 'Calcar Hertel (Isquemia)',
      shortName: 'Hertel',
      fullName: 'Extensión metafisaria medial del calcar — predictor de necrosis avascular (mm)',
      icon: '🩸',
      pointsRequired: 2,
      requiresCalibration: true,
      pointLabels: ['Cuello', 'Calcar'],
      promptSteps: [
        'Paso 1/2: Marque el límite inferior del cartílago / cuello anatómico medial (Cuello).',
        'Paso 2/2: Marque la punta más distal del espolón metafisario medial unido a la cabeza (Calcar).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M68 38 C70 16 108 14 114 34 C118 46 108 54 102 62 L92 50" stroke="#64748b" stroke-width="2" fill="rgba(148,163,184,0.08)"/>
          <path d="M70 52 L98 70 L98 84 L68 84 Z" stroke="#475569" stroke-width="1.5" stroke-dasharray="3 2"/>
          <line x1="108" y1="42" x2="102" y2="62" stroke="#ef4444" stroke-width="2.5"/>
          <circle cx="108" cy="42" r="3.5" fill="#ef4444"/><text x="115" y="42" fill="#ef4444" font-size="8.5">Cuello</text>
          <circle cx="102" cy="62" r="3.5" fill="#f59e0b"/><text x="110" y="66" fill="#f59e0b" font-size="8.5">Calcar</text>
        </svg>
      `,
      guideText: 'Criterios de Hertel en fracturas de húmero proximal: un espolón metafisario posteromedial <8 mm (sobre todo con disrupción de bisagra medial >2 mm) predice alto riesgo de isquemia / necrosis avascular cefálica (VPP hasta 97% combinado).',
      reference: 'Hertel R, Hempfing A, Stiehler M, Leunig M. J Shoulder Elbow Surg. 2004;13(4):427–433.',
      calculate(points, calibration) {
        const [p1, p2] = points;
        const mm = calibration.getDistanceMm(p1, p2);

        let status = 'normal';
        let deficitText = 'Extensión metafisaria preservada (≥8 mm): bajo riesgo de isquemia cefálica';
        if (mm < 5) {
          status = 'severe';
          deficitText = 'Calcar crítico (<5 mm): criterio de Hertel positivo — muy alto riesgo de NAV';
        } else if (mm < 8) {
          status = 'mild';
          deficitText = 'Calcar corto (<8 mm): criterio de Hertel positivo — riesgo elevado de isquemia cefálica';
        }

        return {
          value: mm,
          displayValue: `${mm.toFixed(1)} mm`,
          normalText: '≥ 8.0 mm (criterio de perfusión de Hertel)',
          deficitText,
          status
        };
      },
      draw(ctx, engine, m) {
        const [p1, p2] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.4;

        drawSegment(ctx, engine, p1, p2, { color, width: lw });
        drawPoint(ctx, engine, p1, color, 'Cuello');
        drawPoint(ctx, engine, p2, color, 'Calcar');

        drawMeasurementBox(ctx, engine, m, midpoint(p1, p2), {
          color,
          title: 'Hertel'
        });
      }
    },

    /* ============================================================
       8. CCD — DISTANCIA CORACOCLAVICULAR (AP — CALIBRADO mm)
       ============================================================ */
    {
      id: 'shoulder_ccd',
      name: 'CCD (Coracoclavicular)',
      shortName: 'CCD',
      fullName: 'Distancia coracoclavicular en luxación acromioclavicular (mm)',
      icon: '📏',
      pointsRequired: 2,
      requiresCalibration: true,
      pointLabels: ['Cor.', 'Clav.'],
      promptSteps: [
        'Paso 1/2: Marque el borde SUPERIOR de la apófisis coracoides (Cor.).',
        'Paso 2/2: Marque el borde INFERIOR de la clavícula directamente encima (Clav.).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M36 28 C72 24 110 24 144 30" stroke="#64748b" stroke-width="3" stroke-linecap="round"/>
          <path d="M76 64 C76 54 102 54 102 64 C102 72 76 72 76 64 Z" stroke="#64748b" stroke-width="2" fill="rgba(148,163,184,0.08)"/>
          <line x1="89" y1="27" x2="89" y2="56" stroke="#ef4444" stroke-width="2.4"/>
          <circle cx="89" cy="56" r="3.5" fill="#ef4444"/><text x="98" y="61" fill="#ef4444" font-size="8.5">P1 Cor.</text>
          <circle cx="89" cy="27" r="3.5" fill="#ef4444"/><text x="98" y="23" fill="#ef4444" font-size="8.5">P2 Clav.</text>
        </svg>
      `,
      guideText: 'Normal: 11–13 mm. Un aumento >25–50% respecto al lado contralateral (o >14 mm) indica rotura de ligamentos coracoclaviculares (Rockwood III–V).',
      reference: 'Rockwood CA Jr. Fractures in Adults, 1984; Bearden JM, Hughston JC, Whatley GS. Am J Sports Med. 1973;1(4):5–17.',
      calculate(points, calibration) {
        const [p1, p2] = points;
        const mm = calibration.getDistanceMm(p1, p2);

        const evalRes = evaluateClinicalRange(mm, {
          min: 10,
          max: 13,
          ideal: 11.5,
          unit: ' mm',
          mildMargin: 3,
          normalLabel: '11.0 a 13.0 mm (rango 10–13 mm)',
          lowText: 'Distancia coracoclavicular disminuida',
          highText: 'Aumento coracoclavicular (valorar lesión ligamentos CC / Rockwood)'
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
        drawPoint(ctx, engine, p1, color, 'Cor.');
        drawPoint(ctx, engine, p2, color, 'Clav.');

        drawMeasurementBox(ctx, engine, m, midpoint(p1, p2), {
          color,
          title: 'CCD'
        });
      }
    },

    /* ============================================================
       9. ACJS — ESPACIO ARTICULAR ACROMIOCLAVICULAR (AP / ZANCA, mm)
       ============================================================ */
    {
      id: 'shoulder_acjs',
      name: 'ACJS (Espacio Acromioclav.)',
      shortName: 'ACJS',
      fullName: 'Espacio articular acromioclavicular en AP / Zanca (mm)',
      icon: '↔️',
      pointsRequired: 2,
      requiresCalibration: true,
      pointLabels: ['Clav.', 'Acr.'],
      promptSteps: [
        'Paso 1/2: Marque la cortical lateral del extremo distal de la clavícula (Clav.).',
        'Paso 2/2: Marque la cortical medial del acromion enfrentada (Acr.).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M24 44 L80 44 L80 56 L24 56" stroke="#64748b" stroke-width="2" fill="rgba(148,163,184,0.08)"/>
          <path d="M100 44 L156 44 L156 56 L100 56" stroke="#64748b" stroke-width="2" fill="rgba(148,163,184,0.08)"/>
          <line x1="80" y1="50" x2="100" y2="50" stroke="#38bdf8" stroke-width="2.4"/>
          <circle cx="80" cy="50" r="3.2" fill="#38bdf8"/><text x="48" y="37" fill="#38bdf8" font-size="8.5">Clav.</text>
          <circle cx="100" cy="50" r="3.2" fill="#f59e0b"/><text x="104" y="37" fill="#f59e0b" font-size="8.5">Acr.</text>
        </svg>
      `,
      guideText: 'Normal en adulto: 1.0–4.0 mm (media ~2.5–3.0 mm; disminuye con la edad). Un espacio >5–7 mm sugiere diástasis AC (Rockwood II+) u osteólisis distal de clavícula.',
      reference: 'Petersson CJ, Redlund-Johnell I. Acta Orthop Scand. 1983;54(3):431–433; Zanca P. AJR. 1971;112(3):493–506.',
      calculate(points, calibration) {
        const [p1, p2] = points;
        const mm = calibration.getDistanceMm(p1, p2);

        const evalRes = evaluateClinicalRange(mm, {
          min: 1.0,
          max: 4.0,
          ideal: 2.5,
          unit: ' mm',
          mildMargin: 2.0,
          normalLabel: '1.0 a 4.0 mm (media 2.5–3.0 mm)',
          lowText: 'Estrechamiento articular AC (cambios degenerativos / artrosis AC)',
          highText: 'Diástasis acromioclavicular (valorar lesión lig. AC / osteólisis)'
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
        drawPoint(ctx, engine, p1, color, 'Clav.');
        drawPoint(ctx, engine, p2, color, 'Acr.');

        drawMeasurementBox(ctx, engine, m, midpoint(p1, p2), {
          color,
          title: 'ACJS'
        });
      }
    },

    /* ============================================================
       10. GHJS — ESPACIO ARTICULAR GLENOHUMERAL (GRASHEY, mm)
       ============================================================ */
    {
      id: 'shoulder_ghjs',
      name: 'GHJS (Espacio Glenohumeral)',
      shortName: 'GHJS',
      fullName: 'Espacio articular glenohumeral en AP verdadera / Grashey (mm)',
      icon: '🔍',
      pointsRequired: 2,
      requiresCalibration: true,
      pointLabels: ['Glena', 'CH'],
      promptSteps: [
        'Paso 1/2: Marque la cortical subcondral de la glena en el punto de menor espacio (Glena).',
        'Paso 2/2: Marque la cortical subcondral enfrentada de la cabeza humeral (CH).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M62 22 C74 34 74 56 62 68" stroke="#64748b" stroke-width="2.2" stroke-linecap="round"/>
          <path d="M108 20 C84 26 84 64 108 70" stroke="#64748b" stroke-width="2.2" fill="rgba(148,163,184,0.06)"/>
          <line x1="70" y1="45" x2="90" y2="45" stroke="#10b981" stroke-width="2.4"/>
          <circle cx="70" cy="45" r="3.2" fill="#10b981"/><text x="34" y="48" fill="#10b981" font-size="8.5">Glena</text>
          <circle cx="90" cy="45" r="3.2" fill="#10b981"/><text x="96" y="48" fill="#10b981" font-size="8.5">CH</text>
        </svg>
      `,
      guideText: 'Normal en AP verdadera (Grashey): 4.0–5.5 mm. Un espacio <2.0 mm indica pinzamiento articular severo (artrosis glenohumeral avanzada).',
      reference: 'Petersson CJ, Redlund-Johnell I. Acta Orthop Scand. 1983;54(2):274–276; Samilson RL, Prieto V. JBJS Am. 1983;65(4):456–460.',
      calculate(points, calibration) {
        const [p1, p2] = points;
        const mm = calibration.getDistanceMm(p1, p2);

        const evalRes = evaluateClinicalRange(mm, {
          min: 4.0,
          max: 5.5,
          ideal: 4.5,
          unit: ' mm',
          mildMargin: 2.0,
          normalLabel: '4.0 a 5.5 mm (ideal 4.5 mm)',
          lowText: mm < 2.0
            ? 'Pinzamiento articular severo (<2 mm: artrosis glenohumeral avanzada)'
            : 'Estrechamiento articular moderado (artrosis incipiente)',
          highText: 'Espacio articular aumentado (valorar derrame o subluxación)'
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
        drawPoint(ctx, engine, p1, color, 'Gl.');
        drawPoint(ctx, engine, p2, color, 'CH');

        drawMeasurementBox(ctx, engine, m, midpoint(p1, p2), {
          color,
          title: 'GHJS'
        });
      }
    },

    /* ============================================================
       11. GT–HH — ALTURA CABEZA HUMERAL VS. TROQUÍTER (AP, mm)
       ============================================================ */
    {
      id: 'shoulder_gt_hh',
      name: 'GT–HH (Altura Troquíter)',
      shortName: 'GT–HH',
      fullName: 'Distancia vertical cabeza humeral respecto al troquíter (mm)',
      icon: '🦴',
      pointsRequired: 4,
      requiresCalibration: true,
      pointLabels: ['D1', 'D2', 'CH', 'Troq.'],
      promptSteps: [
        'Paso 1/4: Marque el centro proximal de la diáfisis humeral (D1).',
        'Paso 2/4: Marque el centro distal de la diáfisis humeral (D2).',
        'Paso 3/4: Marque el vértice más SUPERIOR de la cabeza humeral (CH).',
        'Paso 4/4: Marque el punto más SUPERIOR del troquíter / tuberosidad mayor (Troq.).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M74 84 L74 44 C64 40 64 26 76 26 C84 14 106 14 108 28 C110 38 102 46 94 48 L94 84" stroke="#64748b" stroke-width="1.8" fill="rgba(148,163,184,0.06)"/>
          <line x1="84" y1="84" x2="84" y2="14" stroke="#38bdf8" stroke-width="1.5" stroke-dasharray="4 3"/>
          <line x1="60" y1="16" x2="112" y2="16" stroke="#10b981" stroke-width="1.4" stroke-dasharray="3 3"/>
          <line x1="60" y1="27" x2="112" y2="27" stroke="#f59e0b" stroke-width="1.4" stroke-dasharray="3 3"/>
          <circle cx="94" cy="16" r="3" fill="#10b981"/><text x="115" y="19" fill="#10b981" font-size="8.5">CH</text>
          <circle cx="70" cy="27" r="3" fill="#f59e0b"/><text x="34" y="30" fill="#f59e0b" font-size="8.5">Troq.</text>
        </svg>
      `,
      guideText: 'La cabeza humeral debe situarse 5–10 mm (ideal 8 mm) por encima del troquíter. Un valor <5 mm o negativo sugiere ascenso del troquíter (riesgo de pinzamiento subacromial y pérdida de abducción).',
      reference: 'Iannotti JP et al. JBJS Am. 1992;74(4):491–500; Bono CM et al. JBJS Am. 2001;83(7):1056–1062.',
      calculate(points, calibration) {
        const [p1, p2, p3, p4] = points;
        // Eje dirigido hacia proximal (D2 -> D1): positivo si CH está más arriba que el troquíter
        const proj = distanceAlongAxis(p4, p3, p2, p1);
        const mm = calibration.pxToMm(proj.signed);

        const evalRes = evaluateClinicalRange(mm, {
          min: 5,
          max: 10,
          ideal: 8,
          unit: ' mm',
          mildMargin: 3,
          normalLabel: '+5.0 a +10.0 mm (ideal +8 mm)',
          lowText: mm < 0
            ? 'Troquíter por encima de la cabeza humeral (ascenso severo)'
            : 'Ascenso del troquíter / pérdida de altura cabeza–troquíter',
          highText: 'Troquíter descendido respecto a la cabeza humeral'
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

        const projHead = projectPointOnLine(p3, p1, p2);
        const projGt = projectPointOnLine(p4, p1, p2);

        drawExtendedAxis(ctx, engine, p1, p2, 45, { color, width: auxLw, dashed: true });
        drawSegment(ctx, engine, p3, projHead, { color: '#94a3b8', width: auxLw, dashed: true });
        drawSegment(ctx, engine, p4, projGt, { color: '#94a3b8', width: auxLw, dashed: true });
        drawSegment(ctx, engine, projGt, projHead, { color, width: lw + 0.6 });

        drawPoint(ctx, engine, p1, color, 'D1');
        drawPoint(ctx, engine, p2, color, 'D2');
        drawPoint(ctx, engine, p3, color, 'CH');
        drawPoint(ctx, engine, p4, color, 'Troq.');

        drawMeasurementBox(ctx, engine, m, midpoint(projHead, projGt), {
          color,
          title: 'GT–HH'
        });
      }
    },

    /* ============================================================
       12. DIÁMETRO DE CABEZA HUMERAL — TALLAJE PROTÉSICO (AP, mm)
       ============================================================ */
    {
      id: 'shoulder_head_diameter',
      name: 'Ø Cabeza Humeral (Tallaje)',
      shortName: 'Ø Cabeza',
      fullName: 'Diámetro articular superoinferior de la cabeza humeral (mm)',
      icon: '⭕',
      pointsRequired: 2,
      requiresCalibration: true,
      pointLabels: ['Sup.', 'Inf.'],
      promptSteps: [
        'Paso 1/2: Marque el borde articular SUPERIOR del cuello anatómico humeral (Sup.).',
        'Paso 2/2: Marque el borde articular INFERIOR del cuello anatómico / calcar (Inf.).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="92" cy="45" r="24" stroke="#38bdf8" stroke-width="1.6" stroke-dasharray="4 3" fill="rgba(56,189,248,0.06)"/>
          <line x1="78" y1="25" x2="106" y2="65" stroke="#f59e0b" stroke-width="2.3"/>
          <circle cx="78" cy="25" r="3.4" fill="#f59e0b"/><text x="48" y="24" fill="#f59e0b" font-size="8.5">Sup.</text>
          <circle cx="106" cy="65" r="3.4" fill="#f59e0b"/><text x="112" y="68" fill="#f59e0b" font-size="8.5">Inf.</text>
        </svg>
      `,
      guideText: 'Diámetro superoinferior de la cabeza humeral para tallaje de hemiartroplastia o prótesis anatómica. Adulto normal: 40–54 mm (media 46 mm; mujeres ~43 mm, hombres ~49 mm).',
      reference: 'Iannotti JP, Gabriel JP, Schneck SL, Evans BG, Misra S. JBJS Am. 1992;74(4):491–500; Boileau P, Walch G. JBJS Br. 1997.',
      calculate(points, calibration) {
        const [p1, p2] = points;
        const mm = calibration.getDistanceMm(p1, p2);
        const radius = mm / 2;

        const evalRes = evaluateClinicalRange(mm, {
          min: 40,
          max: 54,
          ideal: 46,
          unit: ' mm',
          mildMargin: 5,
          normalLabel: '40.0 a 54.0 mm (media 46 mm)',
          lowText: 'Cabeza humeral pequeña / valorar colapso o talla pequeña',
          highText: 'Cabeza humeral grande (valorar talla grande o magnificación)'
        });

        return {
          value: mm,
          displayValue: `Ø ${mm.toFixed(1)} mm`,
          normalText: evalRes.normalText,
          deficitText: `Radio estimado: ${radius.toFixed(1)} mm · ${evalRes.deficitText}`,
          status: evalRes.status
        };
      },
      draw(ctx, engine, m) {
        const [p1, p2] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.2;
        const center = midpoint(p1, p2);

        // Círculo de referencia sobre la esfera articular de la cabeza humeral
        const cScr = engine.imageToScreen(center.x, center.y);
        const p1Scr = engine.imageToScreen(p1.x, p1.y);
        const rScr = Math.hypot(p1Scr.x - cScr.x, p1Scr.y - cScr.y);

        ctx.save();
        ctx.beginPath();
        ctx.arc(cScr.x, cScr.y, rScr, 0, Math.PI * 2);
        ctx.strokeStyle = color;
        ctx.globalAlpha = 0.6;
        ctx.lineWidth = Math.max(1.3, lw * 0.7);
        ctx.setLineDash([5, 4]);
        ctx.stroke();
        ctx.restore();

        drawSegment(ctx, engine, p1, p2, { color, width: lw });
        drawPoint(ctx, engine, p1, color, 'Sup.');
        drawPoint(ctx, engine, p2, color, 'Inf.');

        drawMeasurementBox(ctx, engine, m, center, {
          color,
          title: 'Ø Cabeza'
        });
      }
    }
  ]
};
