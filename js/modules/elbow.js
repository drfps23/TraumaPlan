/**
 * TraumaPlan — Módulo Anatómico: Codo y Húmero Distal (elbow.js)
 * Incluye 13 mediciones clínicas estandarizadas con referencias bibliográficas:
 *  - Húmero Distal AP: Baumann, Ángulo de Carga (HUA), Ángulo Articular Distal
 *  - Húmero Distal Lateral: HSCA (Diáfisis–Cóndilo), LCHA (Capitelo-Humeral), Línea Humeral Anterior (LHA)
 *  - Radio y Cúbito Proximal: RCR (Monteggia), PUDA (dorsal), PUVA (varo), Cuello Radial (Judet)
 *  - Inestabilidad y Artroplastia: Coronoides % (Regan–Morrey), Signo de Caída / UHJS, Ø Cabeza Radial
 * Todos los cálculos son invariantes a lateralidad (izq/der).
 */

import {
  DEG,
  normalize,
  distance,
  midpoint,
  angle3Points,
  angleBetweenLines,
  lineIntersection,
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

function drawPerpendicularSegment(ctx, engine, origin, lineP1, lineP2, halfLen = 40, color = '#94a3b8', width = 1.4) {
  const dir = normalize(lineP2.x - lineP1.x, lineP2.y - lineP1.y);
  const perp = { x: -dir.y, y: dir.x };
  const a = { x: origin.x - perp.x * halfLen, y: origin.y - perp.y * halfLen };
  const b = { x: origin.x + perp.x * halfLen, y: origin.y + perp.y * halfLen };
  drawSegment(ctx, engine, a, b, { color, width, dashed: true });
}

export const elbowModule = {
  id: 'elbow',
  name: 'Húmero Distal y Codo',
  tools: [
    /* ============================================================
       1. ÁNGULO DE BAUMANN (AP — SUPRACONDÍLEAS / ALINEACIÓN CORONAL)
       ============================================================ */
    {
      id: 'elbow_baumann',
      name: 'Baumann (Húmero Distal AP)',
      shortName: 'Baumann',
      fullName: 'Ángulo de Baumann — eje humeral vs. fisis del cóndilo lateral (AP)',
      icon: '📐',
      pointsRequired: 4,
      requiresCalibration: false,
      pointLabels: ['H1', 'H2', 'FM', 'FL'],
      promptSteps: [
        'Paso 1/4: Marque el centro proximal de la diáfisis humeral (H1).',
        'Paso 2/4: Marque el centro distal de la diáfisis humeral hacia el codo (H2).',
        'Paso 3/4: Marque el extremo MEDIAL de la fisis del cóndilo lateral / capitellum (FM).',
        'Paso 4/4: Marque el extremo LATERAL de la fisis del cóndilo lateral (FL).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M78 8 L78 52 C68 58 64 68 72 74 L108 74 C114 68 112 58 102 52 L102 8" stroke="#64748b" stroke-width="1.8" fill="rgba(148,163,184,0.06)"/>
          <line x1="90" y1="10" x2="90" y2="78" stroke="#38bdf8" stroke-width="1.7" stroke-dasharray="4 3"/>
          <line x1="62" y1="60" x2="104" y2="72" stroke="#f59e0b" stroke-width="2.2"/>
          <circle cx="90" cy="22" r="3" fill="#38bdf8"/><text x="96" y="25" fill="#38bdf8" font-size="8.5">H1</text>
          <circle cx="90" cy="48" r="3" fill="#38bdf8"/><text x="96" y="51" fill="#38bdf8" font-size="8.5">H2</text>
          <circle cx="96" cy="70" r="3" fill="#f59e0b"/><text x="104" y="75" fill="#f59e0b" font-size="8.5">FM</text>
          <circle cx="68" cy="62" r="3" fill="#f59e0b"/><text x="44" y="61" fill="#f59e0b" font-size="8.5">FL</text>
        </svg>
      `,
      guideText: 'Normal: 64°–81° (media 72°). >81° sugiere cúbito varo; <64° sugiere cúbito valgo. Compare siempre con el codo contralateral (diferencia aceptable ≤5°).',
      reference: 'Baumann E. Beitr Klin Chir. 1929;146:1–50; Williamson DM et al. J Pediatr Orthop. 1992;12(5):636–639; Silva M et al. J Pediatr Orthop. 2010.',
      calculate(points) {
        const [h1, h2, fm, fl] = points;
        const upAxis = normalize(h1.x - h2.x, h1.y - h2.y);
        const toLateral = normalize(fl.x - fm.x, fl.y - fm.y);
        const dot = clamp(upAxis.x * toLateral.x + upAxis.y * toLateral.y, -1, 1);
        const value = Math.acos(dot) * DEG;
        const comp = 90 - value;

        const evalRes = evaluateClinicalRange(value, {
          min: 64,
          max: 81,
          ideal: 72,
          unit: '°',
          mildMargin: 6,
          normalLabel: '64° a 81° (media 72°)',
          lowText: 'Disminución de Baumann (desviación en cúbito valgo)',
          highText: 'Aumento de Baumann (desviación en cúbito varo)'
        });

        return {
          value,
          displayValue: `${value.toFixed(1)}°`,
          normalText: evalRes.normalText,
          deficitText: `Complementario (90°−α): ${comp.toFixed(1)}° · ${evalRes.deficitText}`,
          status: evalRes.status
        };
      },
      draw(ctx, engine, m) {
        const [h1, h2, fm, fl] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.2;

        drawExtendedAxis(ctx, engine, h1, h2, 45, { color, width: Math.max(1.4, lw * 0.8), dashed: true });
        drawExtendedAxis(ctx, engine, fm, fl, 30, { color, width: lw, dashed: false });

        drawPoint(ctx, engine, h1, color, 'H1');
        drawPoint(ctx, engine, h2, color, 'H2');
        drawPoint(ctx, engine, fm, color, 'FM');
        drawPoint(ctx, engine, fl, color, 'FL');

        drawMeasurementBox(ctx, engine, m, midpoint(fm, fl), {
          color,
          title: 'Baumann'
        });
      }
    },

    /* ============================================================
       2. ÁNGULO DE CARGA / HUMEROCUBITAL (AP EN EXTENSIÓN)
       ============================================================ */
    {
      id: 'elbow_carrying_angle',
      name: 'Áng. Carga / HUA (AP)',
      shortName: 'HUA',
      fullName: 'Ángulo de carga / humerocubital en extensión completa (AP)',
      icon: '📏',
      pointsRequired: 4,
      requiresCalibration: false,
      pointLabels: ['H1', 'H2', 'C1', 'C2'],
      promptSteps: [
        'Paso 1/4: Marque el centro proximal de la diáfisis humeral (H1).',
        'Paso 2/4: Marque el centro distal de la diáfisis humeral (H2).',
        'Paso 3/4: Marque el centro proximal del cúbito / olécranon (C1).',
        'Paso 4/4: Marque el centro de la diáfisis cubital distal (C2).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <line x1="88" y1="10" x2="88" y2="52" stroke="#38bdf8" stroke-width="2"/>
          <line x1="88" y1="44" x2="104" y2="82" stroke="#f59e0b" stroke-width="2"/>
          <line x1="88" y1="44" x2="88" y2="82" stroke="#64748b" stroke-width="1.2" stroke-dasharray="3 3"/>
          <circle cx="88" cy="16" r="3" fill="#38bdf8"/><text x="64" y="19" fill="#38bdf8" font-size="8.5">H1</text>
          <circle cx="88" cy="40" r="3" fill="#38bdf8"/><text x="64" y="43" fill="#38bdf8" font-size="8.5">H2</text>
          <circle cx="92" cy="54" r="3" fill="#f59e0b"/><text x="100" y="56" fill="#f59e0b" font-size="8.5">C1</text>
          <circle cx="101" cy="76" r="3" fill="#f59e0b"/><text x="109" y="79" fill="#f59e0b" font-size="8.5">C2</text>
        </svg>
      `,
      guideText: 'Ángulo entre el eje longitudinal del húmero y del cúbito en AP en extensión completa y supinación. Normal: 5°–15° de valgo fisiológico (hombres ~10°–12°, mujeres ~13°–15°).',
      reference: 'Beals RK. Clin Orthop Relat Res. 1976;(119):194–196; Goldfarb CA et al. JBJS Am. 2012;94(11):e74.',
      calculate(points) {
        const [h1, h2, c1, c2] = points;
        const { acute } = angleBetweenLines(h1, h2, c1, c2);

        const evalRes = evaluateClinicalRange(acute, {
          min: 5,
          max: 15,
          ideal: 12,
          unit: '°',
          mildMargin: 5,
          normalLabel: '5° a 15° (valgo fisiológico)',
          lowText: 'Pérdida de valgo fisiológico (valorar cúbito recto o varo)',
          highText: 'Angulación aumentada (valorar cúbito valgo o varo severo según dirección)'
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
        const [h1, h2, c1, c2] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.2;

        drawExtendedAxis(ctx, engine, h1, h2, 35, { color, width: lw, dashed: false });
        drawExtendedAxis(ctx, engine, c1, c2, 35, { color, width: lw, dashed: true });

        drawPoint(ctx, engine, h1, color, 'H1');
        drawPoint(ctx, engine, h2, color, 'H2');
        drawPoint(ctx, engine, c1, color, 'C1');
        drawPoint(ctx, engine, c2, color, 'C2');

        drawMeasurementBox(ctx, engine, m, midpoint(h2, c1), {
          color,
          title: 'HUA'
        });
      }
    },

    /* ============================================================
       3. ÁNGULO ARTICULAR HUMERAL DISTAL (AP — ADULTO)
       ============================================================ */
    {
      id: 'elbow_articular_angle',
      name: 'Áng. Articular Distal (AP)',
      shortName: 'Art. Distal',
      fullName: 'Ángulo de la superficie articular humeral distal (AP adulto)',
      icon: '⚖️',
      pointsRequired: 4,
      requiresCalibration: false,
      pointLabels: ['H1', 'H2', 'Med.', 'Lat.'],
      promptSteps: [
        'Paso 1/4: Marque el centro proximal de la diáfisis humeral (H1).',
        'Paso 2/4: Marque el centro distal de la diáfisis humeral (H2).',
        'Paso 3/4: Marque el borde más distal de la TRÓCLEA (Medial).',
        'Paso 4/4: Marque el borde más distal del CAPITELLUM (Lateral).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M78 8 L78 52 C68 58 66 68 74 71 C84 74 96 76 106 74 C114 70 112 58 102 52 L102 8" stroke="#64748b" stroke-width="1.8" fill="rgba(148,163,184,0.06)"/>
          <line x1="90" y1="10" x2="90" y2="78" stroke="#38bdf8" stroke-width="1.7" stroke-dasharray="4 3"/>
          <line x1="66" y1="69" x2="114" y2="75" stroke="#10b981" stroke-width="2.2"/>
          <circle cx="106" cy="74" r="3" fill="#10b981"/><text x="114" y="79" fill="#10b981" font-size="8.5">Med.</text>
          <circle cx="72" cy="70" r="3" fill="#10b981"/><text x="42" y="72" fill="#10b981" font-size="8.5">Lat.</text>
        </svg>
      `,
      guideText: 'Normal: 82°–85° (valgo articular fisiológico de ~5°–8° respecto a la perpendicular). Referencia clave en reducción anatómica de fracturas AO 13-C del adulto.',
      reference: 'Goldfarb CA, Patterson JMM, Sutter M et al. JBJS Am. 2012;94(11):e74; Morrey BF. The Elbow and Its Disorders, 4th ed.',
      calculate(points) {
        const [h1, h2, med, lat] = points;
        const upAxis = normalize(h1.x - h2.x, h1.y - h2.y);
        const toLateral = normalize(lat.x - med.x, lat.y - med.y);
        const dot = clamp(upAxis.x * toLateral.x + upAxis.y * toLateral.y, -1, 1);
        const value = Math.acos(dot) * DEG;

        const evalRes = evaluateClinicalRange(value, {
          min: 81,
          max: 86,
          ideal: 84,
          unit: '°',
          mildMargin: 5,
          normalLabel: '82° a 85° (rango 81°–86°)',
          lowText: 'Aumento de inclinación en valgo articular distal',
          highText: 'Pérdida de valgo / tendencia a varo articular distal'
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
        const [h1, h2, med, lat] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.2;

        drawExtendedAxis(ctx, engine, h1, h2, 40, { color, width: Math.max(1.4, lw * 0.8), dashed: true });
        drawExtendedAxis(ctx, engine, med, lat, 30, { color, width: lw, dashed: false });

        drawPoint(ctx, engine, h1, color, 'H1');
        drawPoint(ctx, engine, h2, color, 'H2');
        drawPoint(ctx, engine, med, color, 'Med.');
        drawPoint(ctx, engine, lat, color, 'Lat.');

        drawMeasurementBox(ctx, engine, m, midpoint(med, lat), {
          color,
          title: 'Art. Distal'
        });
      }
    },

    /* ============================================================
       4. HSCA — ÁNGULO DIÁFISIS–CÓNDILO HUMERAL (LATERAL)
       ============================================================ */
    {
      id: 'elbow_shaft_condylar',
      name: 'HSCA (Diáfisis–Cóndilo Lat)',
      shortName: 'HSCA',
      fullName: 'Ángulo diáfisis–cóndilo humeral / inclinación anterior (Lateral)',
      icon: '↪️',
      pointsRequired: 4,
      requiresCalibration: false,
      pointLabels: ['H1', 'H2', 'C1', 'C2'],
      promptSteps: [
        'Paso 1/4: Marque el centro proximal de la diáfisis humeral en perfil (H1).',
        'Paso 2/4: Marque el centro distal de la diáfisis humeral (H2).',
        'Paso 3/4: Marque el eje proximal del cóndilo lateral / paleta humeral (C1).',
        'Paso 4/4: Marque el polo distal-anterior del capitellum (C2).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M84 8 L84 48 C76 58 72 68 82 74 C92 78 102 70 100 56 L98 8" stroke="#64748b" stroke-width="1.8" fill="rgba(148,163,184,0.06)"/>
          <line x1="91" y1="10" x2="91" y2="74" stroke="#38bdf8" stroke-width="1.7" stroke-dasharray="4 3"/>
          <line x1="94" y1="48" x2="72" y2="78" stroke="#f59e0b" stroke-width="2.2"/>
          <circle cx="91" cy="20" r="3" fill="#38bdf8"/><text x="98" y="23" fill="#38bdf8" font-size="8.5">H1</text>
          <circle cx="91" cy="42" r="3" fill="#38bdf8"/><text x="98" y="44" fill="#38bdf8" font-size="8.5">H2</text>
          <circle cx="92" cy="52" r="3" fill="#f59e0b"/><text x="102" y="57" fill="#f59e0b" font-size="8.5">C1</text>
          <circle cx="78" cy="70" r="3" fill="#f59e0b"/><text x="52" y="75" fill="#f59e0b" font-size="8.5">C2</text>
        </svg>
      `,
      guideText: 'Inclinación anterior fisiológica del cóndilo humeral respecto al eje diafisario. Normal: 30°–40° (ideal 35°). Disminuye en fracturas supracondíleas en extensión.',
      reference: 'Skaggs DL, Flynn JM. Rockwood and Wilkins Fractures in Children; Morrey BF. The Elbow and Its Disorders.',
      calculate(points) {
        const [h1, h2, c1, c2] = points;
        const { acute } = angleBetweenLines(h1, h2, c1, c2);

        const evalRes = evaluateClinicalRange(acute, {
          min: 30,
          max: 40,
          ideal: 35,
          unit: '°',
          mildMargin: 8,
          normalLabel: '30° a 40° (ideal 35°)',
          lowText: 'Pérdida de inclinación anterior (desplazamiento en extensión)',
          highText: 'Aumento de inclinación anterior (valorar desplazamiento en flexión)'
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
        const [h1, h2, c1, c2] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.2;

        drawExtendedAxis(ctx, engine, h1, h2, 35, { color, width: Math.max(1.4, lw * 0.8), dashed: true });
        drawExtendedAxis(ctx, engine, c1, c2, 25, { color, width: lw, dashed: false });

        drawPoint(ctx, engine, h1, color, 'H1');
        drawPoint(ctx, engine, h2, color, 'H2');
        drawPoint(ctx, engine, c1, color, 'C1');
        drawPoint(ctx, engine, c2, color, 'C2');

        drawMeasurementBox(ctx, engine, m, midpoint(c1, c2), {
          color,
          title: 'HSCA'
        });
      }
    },

    /* ============================================================
       5. LCHA — ÁNGULO CAPITELO-HUMERAL LATERAL (PEDIÁTRICO / LAT)
       ============================================================ */
    {
      id: 'elbow_lcha',
      name: 'LCHA (Capitelo-Humeral Lat)',
      shortName: 'LCHA',
      fullName: 'Ángulo capitelo-humeral lateral — cortical anterior vs. fisis del capitellum (Shank)',
      icon: '📐',
      pointsRequired: 4,
      requiresCalibration: false,
      pointLabels: ['CA1', 'CA2', 'FP1', 'FP2'],
      promptSteps: [
        'Paso 1/4: Marque un punto proximal sobre la cortical ANTERIOR del húmero (CA1).',
        'Paso 2/4: Marque un punto distal sobre la cortical ANTERIOR del húmero (CA2).',
        'Paso 3/4: Marque el borde ANTERO-INFERIOR de la fisis del capitellum (FP1).',
        'Paso 4/4: Marque el borde POSTERO-SUPERIOR de la fisis del capitellum (FP2).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M78 8 L78 46 C72 54 70 66 80 74 C90 78 100 70 100 58 L96 8" stroke="#64748b" stroke-width="1.8" fill="rgba(148,163,184,0.06)"/>
          <line x1="78" y1="10" x2="78" y2="80" stroke="#38bdf8" stroke-width="2"/>
          <line x1="68" y1="68" x2="104" y2="42" stroke="#f59e0b" stroke-width="2.2"/>
          <circle cx="78" cy="18" r="3" fill="#38bdf8"/><text x="48" y="21" fill="#38bdf8" font-size="8.5">CA1</text>
          <circle cx="78" cy="40" r="3" fill="#38bdf8"/><text x="48" y="43" fill="#38bdf8" font-size="8.5">CA2</text>
          <circle cx="72" cy="65" r="3" fill="#f59e0b"/><text x="42" y="70" fill="#f59e0b" font-size="8.5">FP1</text>
          <circle cx="98" cy="46" r="3" fill="#f59e0b"/><text x="104" y="47" fill="#f59e0b" font-size="8.5">FP2</text>
        </svg>
      `,
      guideText: 'Contraparte sagital del ángulo de Baumann en fracturas supracondíleas pediátricas. Normal: 45°–57° (media 51° ± 6°). <45° indica extensión residual; >57° indica hiperflexión del fragmento distal.',
      reference: 'Shank CF, Wiater BP, Pace JL, Jinguji TM, Schmale GA, Bittner RC, Bompadre V, Stults JK, Krengel WF. J Pediatr Orthop. 2011;31(3):266–271.',
      calculate(points) {
        const [ca1, ca2, fp1, fp2] = points;
        const { acute } = angleBetweenLines(ca1, ca2, fp1, fp2);

        const evalRes = evaluateClinicalRange(acute, {
          min: 45,
          max: 57,
          ideal: 51,
          unit: '°',
          mildMargin: 8,
          normalLabel: '45° a 57° (media 51° ± 6°)',
          lowText: 'LCHA disminuido (<45°: desplazamiento/extensión residual del capitellum)',
          highText: 'LCHA aumentado (>57°: angulación en flexión del fragmento distal)'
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
        const [ca1, ca2, fp1, fp2] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.2;

        drawExtendedAxis(ctx, engine, ca1, ca2, 55, { color, width: Math.max(1.4, lw * 0.8), dashed: true });
        drawExtendedAxis(ctx, engine, fp1, fp2, 28, { color, width: lw, dashed: false });

        drawPoint(ctx, engine, ca1, color, 'CA1');
        drawPoint(ctx, engine, ca2, color, 'CA2');
        drawPoint(ctx, engine, fp1, color, 'FP1');
        drawPoint(ctx, engine, fp2, color, 'FP2');

        drawMeasurementBox(ctx, engine, m, midpoint(fp1, fp2), {
          color,
          title: 'LCHA'
        });
      }
    },

    /* ============================================================
       6. LÍNEA HUMERAL ANTERIOR — LHA (LATERAL)
       ============================================================ */
    {
      id: 'elbow_ahl',
      name: 'LHA (Línea Humeral Ant.)',
      shortName: 'LHA',
      fullName: 'Línea humeral anterior e intersección sobre el capitellum (Lateral)',
      icon: '┃',
      pointsRequired: 4,
      requiresCalibration: false,
      pointLabels: ['CA1', 'CA2', 'Ant.', 'Post.'],
      promptSteps: [
        'Paso 1/4: Marque un punto proximal sobre la cortical ANTERIOR del húmero (CA1).',
        'Paso 2/4: Marque un punto distal sobre la cortical ANTERIOR del húmero (CA2).',
        'Paso 3/4: Marque el borde ANTERIOR del capitellum (Ant.).',
        'Paso 4/4: Marque el borde POSTERIOR del capitellum (Post.).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M78 8 L78 46 C72 54 70 64 78 72 C88 78 100 72 100 58 L96 8" stroke="#64748b" stroke-width="1.8" fill="rgba(148,163,184,0.06)"/>
          <line x1="78" y1="10" x2="78" y2="80" stroke="#38bdf8" stroke-width="2"/>
          <line x1="66" y1="64" x2="98" y2="64" stroke="#f59e0b" stroke-width="2"/>
          <circle cx="78" cy="18" r="3" fill="#38bdf8"/><text x="48" y="21" fill="#38bdf8" font-size="8.5">CA1</text>
          <circle cx="78" cy="40" r="3" fill="#38bdf8"/><text x="48" y="43" fill="#38bdf8" font-size="8.5">CA2</text>
          <circle cx="66" cy="64" r="3" fill="#f59e0b"/><text x="38" y="67" fill="#f59e0b" font-size="8.5">Ant.</text>
          <circle cx="98" cy="64" r="3" fill="#f59e0b"/><text x="104" y="67" fill="#f59e0b" font-size="8.5">Post.</text>
        </svg>
      `,
      guideText: 'Debe cruzar el tercio medio del capitellum (33%–67%). Si pasa por delante (<0%) indica desplazamiento posterior (fractura supracondílea en extensión). En niños <4 años puede cruzar el tercio anterior.',
      reference: 'Rogers LF et al. Radiology. 1978;128(1):145–150; Herman MJ et al. JBJS Am. 2009;91(7):1722–1727.',
      calculate(points) {
        const [ca1, ca2, ant, post] = points;
        const inter = lineIntersection(ca1, ca2, ant, post);
        const capDx = post.x - ant.x;
        const capDy = post.y - ant.y;
        const capLenSq = capDx * capDx + capDy * capDy;

        if (!inter || capLenSq < 1e-4) {
          return {
            value: 0,
            displayValue: 'Paralela',
            normalText: 'Tercio medio (33%–67%)',
            deficitText: 'Líneas casi paralelas: ajuste el eje cortical anterior y el diámetro AP del capitellum.',
            status: 'mild',
            inter: null,
            t: null
          };
        }

        const t = ((inter.x - ant.x) * capDx + (inter.y - ant.y) * capDy) / capLenSq;
        const pct = t * 100;

        let zoneText = '';
        let status = 'normal';
        let deficitText = '';

        if (pct >= 33 && pct <= 67) {
          zoneText = 'Tercio medio';
          status = 'normal';
          deficitText = 'Intersección normal en el tercio medio del capitellum.';
        } else if (pct >= 0 && pct < 33) {
          zoneText = 'Tercio anterior';
          status = 'mild';
          deficitText = 'Cruza el tercio anterior (aceptable en <4 años; valorar leve desplazamiento posterior en mayores).';
        } else if (pct > 67 && pct <= 100) {
          zoneText = 'Tercio posterior';
          status = 'mild';
          deficitText = 'Cruza el tercio posterior del capitellum (valorar leve angulación en flexión).';
        } else if (pct < 0) {
          zoneText = 'Anterior (fuera)';
          status = 'severe';
          deficitText = 'La LHA pasa por delante del capitellum: desplazamiento posterior (fractura supracondílea en extensión).';
        } else {
          zoneText = 'Posterior (fuera)';
          status = 'severe';
          deficitText = 'La LHA pasa por detrás del capitellum: desplazamiento anterior (fractura en flexión).';
        }

        return {
          value: pct,
          displayValue: `${zoneText} (${pct.toFixed(0)}%)`,
          normalText: 'Tercio medio (33%–67%)',
          deficitText,
          status,
          inter,
          t
        };
      },
      draw(ctx, engine, m) {
        const [ca1, ca2, ant, post] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.2;
        const inter = m.result.inter;

        if (inter && Math.abs(m.result.t ?? 0) < 4) {
          drawSegment(ctx, engine, ca1, inter, { color, width: lw });
          drawExtendedAxis(ctx, engine, ca2, inter, 24, { color, width: Math.max(1.2, lw * 0.7), dashed: true });
        } else {
          drawExtendedAxis(ctx, engine, ca1, ca2, 90, { color, width: lw, dashed: false });
        }

        drawSegment(ctx, engine, ant, post, { color, width: lw, dashed: true });

        [1 / 3, 2 / 3].forEach((frac) => {
          const tickPt = {
            x: ant.x + (post.x - ant.x) * frac,
            y: ant.y + (post.y - ant.y) * frac
          };
          drawPoint(ctx, engine, tickPt, '#94a3b8', '', 2.8);
        });

        if (inter && Math.abs(m.result.t ?? 0) < 3) {
          drawPoint(ctx, engine, inter, '#f59e0b', '', 5);
        }

        drawPoint(ctx, engine, ca1, color, 'CA1');
        drawPoint(ctx, engine, ca2, color, 'CA2');
        drawPoint(ctx, engine, ant, color, 'Ant.');
        drawPoint(ctx, engine, post, color, 'Post.');

        drawMeasurementBox(ctx, engine, m, midpoint(ant, post), {
          color,
          title: 'LHA'
        });
      }
    },

    /* ============================================================
       7. LÍNEA RADIOCAPITELAR / RCR (LATERAL O AP — MONTEGGIA)
       ============================================================ */
    {
      id: 'elbow_rcl',
      name: 'RCR (Línea Radiocapitelar)',
      shortName: 'RCR',
      fullName: 'Alineación radiocapitelar e índice RCR (descartar luxación / Monteggia)',
      icon: '🎯',
      pointsRequired: 4,
      requiresCalibration: false,
      pointLabels: ['R1', 'R2', 'CC', 'BC'],
      promptSteps: [
        'Paso 1/4: Marque el centro distal del cuello/diáfisis proximal del radio (R1).',
        'Paso 2/4: Marque el centro proximal del cuello/cabeza radial (R2).',
        'Paso 3/4: Marque el CENTRO del capitellum (CC).',
        'Paso 4/4: Marque el BORDE externo del capitellum para definir su radio (BC).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="114" cy="44" r="16" stroke="#f59e0b" stroke-width="1.8" stroke-dasharray="3 2" fill="rgba(245,158,11,0.08)"/>
          <path d="M26 38 L78 38 L82 34 L82 54 L78 50 L26 50" stroke="#64748b" stroke-width="1.8" fill="rgba(148,163,184,0.06)"/>
          <line x1="26" y1="44" x2="136" y2="44" stroke="#38bdf8" stroke-width="2"/>
          <circle cx="38" cy="44" r="3" fill="#38bdf8"/><text x="32" y="34" fill="#38bdf8" font-size="8.5">R1</text>
          <circle cx="72" cy="44" r="3" fill="#38bdf8"/><text x="66" y="34" fill="#38bdf8" font-size="8.5">R2</text>
          <circle cx="114" cy="44" r="3" fill="#f59e0b"/><text x="108" y="36" fill="#f59e0b" font-size="8.5">CC</text>
          <circle cx="130" cy="44" r="3" fill="#f59e0b"/><text x="134" y="48" fill="#f59e0b" font-size="8.5">BC</text>
        </svg>
      `,
      guideText: 'La línea del eje radial debe cruzar el centro del capitellum en TODA proyección. RCR normal ≤15% del diámetro; ≥50% indica luxación de cabeza radial (Monteggia).',
      reference: 'Storen G. Acta Chir Scand. 1959;116:144–147; Rouleau DM et al. J Am Acad Orthop Surg. 2014;22(10):615–624.',
      calculate(points) {
        const [r1, r2, cc, bc] = points;
        const radius = distance(cc, bc);
        const diameter = radius * 2;
        const perp = perpendicularDistance(cc, r1, r2);
        const rcrPct = diameter > 1e-4 ? (perp.distance / diameter) * 100 : 0;

        let status = 'normal';
        let deficitText = 'Alineación radiocapitelar congruente (cruza el centro del capitellum).';

        if (rcrPct >= 50) {
          status = 'severe';
          deficitText = 'La línea NO intersecta el capitellum (≥50%): luxación de cabeza radial (descartar fractura-luxación de Monteggia).';
        } else if (rcrPct > 15) {
          status = 'mild';
          deficitText = `Desviación excéntrica del eje radial (${rcrPct.toFixed(1)}% del diámetro): valorar subluxación radiocapitelar o mala reducción cubital.`;
        }

        return {
          value: rcrPct,
          displayValue: `${rcrPct.toFixed(1)}%`,
          normalText: '≤ 15% del diámetro (centrada)',
          deficitText,
          status,
          projection: perp.projection
        };
      },
      draw(ctx, engine, m) {
        const [r1, r2, cc, bc] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.2;
        const proj = m.result.projection || perpendicularDistance(cc, r1, r2).projection;

        const sCC = engine.imageToScreen(cc.x, cc.y);
        const sBC = engine.imageToScreen(bc.x, bc.y);
        const screenR = distance(sCC, sBC);

        ctx.save();
        ctx.strokeStyle = color;
        ctx.globalAlpha = 0.65;
        ctx.lineWidth = Math.max(1.3, lw * 0.7);
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.arc(sCC.x, sCC.y, screenR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        drawSegment(ctx, engine, r1, proj, { color, width: lw });
        drawExtendedAxis(ctx, engine, r2, proj, 22, { color, width: Math.max(1.2, lw * 0.7), dashed: true });
        drawSegment(ctx, engine, cc, proj, { color: '#f59e0b', width: Math.max(1.5, lw * 0.8), dashed: true });

        drawPoint(ctx, engine, r1, color, 'R1');
        drawPoint(ctx, engine, r2, color, 'R2');
        drawPoint(ctx, engine, cc, color, 'CC');
        drawPoint(ctx, engine, bc, color, 'BC');

        drawMeasurementBox(ctx, engine, m, cc, {
          color,
          title: 'RCR'
        });
      }
    },

    /* ============================================================
       8. PUDA — ANGULACIÓN DORSAL DEL CÚBITO PROXIMAL (LATERAL)
       ============================================================ */
    {
      id: 'elbow_puda',
      name: 'PUDA (Cúbito Proximal Lat)',
      shortName: 'PUDA',
      fullName: 'Angulación dorsal del cúbito proximal (Lateral)',
      icon: '🦴',
      pointsRequired: 3,
      requiresCalibration: false,
      pointLabels: ['Oléc.', 'Ápex', 'Diáf.'],
      promptSteps: [
        'Paso 1/3: Marque el borde dorsal plano proximal del olécranon (Oléc.).',
        'Paso 2/3: Marque el ápex de la angulación dorsal (~4.5–5 cm distal al olécranon).',
        'Paso 3/3: Marque el borde dorsal de la diáfisis cubital distal (Diáf.).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M24 38 C36 32 48 34 52 44 L152 54 L152 66 L52 62 C36 60 22 52 24 38 Z" stroke="#64748b" stroke-width="1.8" fill="rgba(148,163,184,0.06)"/>
          <line x1="34" y1="60" x2="88" y2="63" stroke="#38bdf8" stroke-width="2.2"/>
          <line x1="88" y1="63" x2="152" y2="57" stroke="#f59e0b" stroke-width="2.2"/>
          <circle cx="34" cy="60" r="3" fill="#38bdf8"/><text x="20" y="75" fill="#38bdf8" font-size="8.5">Oléc.</text>
          <circle cx="88" cy="63" r="3" fill="#f59e0b"/><text x="76" y="78" fill="#f59e0b" font-size="8.5">Ápex</text>
          <circle cx="146" cy="58" r="3" fill="#38bdf8"/><text x="136" y="74" fill="#38bdf8" font-size="8.5">Diáf.</text>
        </svg>
      `,
      guideText: 'Angulación dorsal fisiológica de la cortical posterior del cúbito proximal. Normal: 0°–14° (media 5.7°). Clave para premoldeado de placas y evitar subluxación radial en fracturas de Monteggia.',
      reference: 'Rouleau DM, Faber KJ, Athwal GS. J Shoulder Elbow Surg. 2010;19(1):26–30.',
      calculate(points) {
        const [olec, apex, shaft] = points;
        const internal = angle3Points(olec, apex, shaft);
        const puda = 180 - internal;

        const evalRes = evaluateClinicalRange(puda, {
          min: 0,
          max: 14,
          ideal: 5.7,
          unit: '°',
          mildMargin: 5,
          normalLabel: '0° a 14° (media 5.7°)',
          lowText: 'Sin angulación dorsal',
          highText: 'Angulación dorsal excesiva (>14° — riesgo de incongruencia radiocapitelar)'
        });

        return {
          value: puda,
          displayValue: `${puda.toFixed(1)}°`,
          normalText: evalRes.normalText,
          deficitText: evalRes.deficitText,
          status: evalRes.status
        };
      },
      draw(ctx, engine, m) {
        const [olec, apex, shaft] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.2;

        drawSegment(ctx, engine, olec, apex, { color, width: lw });
        drawSegment(ctx, engine, apex, shaft, { color, width: lw });
        drawExtendedAxis(ctx, engine, olec, apex, 28, { color: '#94a3b8', width: Math.max(1.2, lw * 0.6), dashed: true });

        drawPoint(ctx, engine, olec, color, 'Oléc.');
        drawPoint(ctx, engine, apex, color, 'Ápex');
        drawPoint(ctx, engine, shaft, color, 'Diáf.');

        drawMeasurementBox(ctx, engine, m, apex, {
          color,
          title: 'PUDA'
        });
      }
    },

    /* ============================================================
       9. PUVA — ANGULACIÓN EN VARO DEL CÚBITO PROXIMAL (AP)
       ============================================================ */
    {
      id: 'elbow_puva',
      name: 'PUVA (Varo Cúbito Prox. AP)',
      shortName: 'PUVA',
      fullName: 'Angulación fisiológica en varo del cúbito proximal (AP)',
      icon: '🦴',
      pointsRequired: 3,
      requiresCalibration: false,
      pointLabels: ['Oléc.', 'Ápex', 'Diáf.'],
      promptSteps: [
        'Paso 1/3: Marque el eje proximal del olécranon / cúbito proximal en AP (Oléc.).',
        'Paso 2/3: Marque el ápex de la curvatura en varo (~7–8 cm distal al olécranon).',
        'Paso 3/3: Marque el centro de la diáfisis cubital distal en AP (Diáf.).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M84 10 L98 10 L102 44 L88 82 L76 82 L88 44 Z" stroke="#64748b" stroke-width="1.8" fill="rgba(148,163,184,0.06)"/>
          <line x1="91" y1="14" x2="95" y2="44" stroke="#38bdf8" stroke-width="2.2"/>
          <line x1="95" y1="44" x2="82" y2="80" stroke="#f59e0b" stroke-width="2.2"/>
          <circle cx="91" cy="14" r="3" fill="#38bdf8"/><text x="58" y="17" fill="#38bdf8" font-size="8.5">Oléc.</text>
          <circle cx="95" cy="44" r="3" fill="#f59e0b"/><text x="103" y="47" fill="#f59e0b" font-size="8.5">Ápex</text>
          <circle cx="82" cy="80" r="3" fill="#38bdf8"/><text x="52" y="82" fill="#38bdf8" font-size="8.5">Diáf.</text>
        </svg>
      `,
      guideText: 'Curvatura fisiológica en varo del cúbito proximal en proyección AP. Normal: 11°–20° (media ~14°–17.5°). Imprescindible respetar al reducir fracturas proximales del cúbito o Monteggia para mantener congruencia de la cabeza radial.',
      reference: 'Grechenig W et al. JBJS Br. 2007;89(6):836–838; Rouleau DM, Faber KJ, Athwal GS. J Shoulder Elbow Surg. 2010;19(1):26–30.',
      calculate(points) {
        const [olec, apex, shaft] = points;
        const internal = angle3Points(olec, apex, shaft);
        const puva = 180 - internal;

        const evalRes = evaluateClinicalRange(puva, {
          min: 11,
          max: 20,
          ideal: 15,
          unit: '°',
          mildMargin: 5,
          normalLabel: '11° a 20° (media 14°–17.5°)',
          lowText: 'Rectificación del varo fisiológico cubital (<11° — valorar malreducción en valgo)',
          highText: 'Varo cubital proximal excesivo (>20° — riesgo de subluxación lateral de cabeza radial)'
        });

        return {
          value: puva,
          displayValue: `${puva.toFixed(1)}°`,
          normalText: evalRes.normalText,
          deficitText: evalRes.deficitText,
          status: evalRes.status
        };
      },
      draw(ctx, engine, m) {
        const [olec, apex, shaft] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.2;

        drawSegment(ctx, engine, olec, apex, { color, width: lw });
        drawSegment(ctx, engine, apex, shaft, { color, width: lw });
        drawExtendedAxis(ctx, engine, olec, apex, 28, { color: '#94a3b8', width: Math.max(1.2, lw * 0.6), dashed: true });

        drawPoint(ctx, engine, olec, color, 'Oléc.');
        drawPoint(ctx, engine, apex, color, 'Ápex');
        drawPoint(ctx, engine, shaft, color, 'Diáf.');

        drawMeasurementBox(ctx, engine, m, apex, {
          color,
          title: 'PUVA'
        });
      }
    },

    /* ============================================================
       10. ANGULACIÓN DE CUELLO RADIAL — JUDET / METAIZEAU (AP / LAT)
       ============================================================ */
    {
      id: 'elbow_radial_neck',
      name: 'Cuello Radial (Judet)',
      shortName: 'Cuello Rad.',
      fullName: 'Angulación / inclinación de cabeza y cuello radial (Clasificación de Judet)',
      icon: '📐',
      pointsRequired: 4,
      requiresCalibration: false,
      pointLabels: ['R1', 'R2', 'B1', 'B2'],
      promptSteps: [
        'Paso 1/4: Marque el centro distal de la diáfisis radial proximal (R1).',
        'Paso 2/4: Marque el centro proximal del cuello/metáfisis radial (R2).',
        'Paso 3/4: Marque un borde de la superficie articular de la cabeza radial (B1).',
        'Paso 4/4: Marque el borde opuesto de la superficie articular de la cabeza radial (B2).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M78 82 L78 44 L98 44 L98 82" stroke="#64748b" stroke-width="1.8" fill="rgba(148,163,184,0.06)"/>
          <line x1="88" y1="82" x2="88" y2="20" stroke="#38bdf8" stroke-width="1.7" stroke-dasharray="4 3"/>
          <line x1="68" y1="24" x2="112" y2="38" stroke="#f59e0b" stroke-width="2.4"/>
          <circle cx="88" cy="72" r="3" fill="#38bdf8"/><text x="64" y="75" fill="#38bdf8" font-size="8.5">R1</text>
          <circle cx="88" cy="50" r="3" fill="#38bdf8"/><text x="64" y="53" fill="#38bdf8" font-size="8.5">R2</text>
          <circle cx="72" cy="25" r="3" fill="#f59e0b"/><text x="50" y="24" fill="#f59e0b" font-size="8.5">B1</text>
          <circle cx="108" cy="36" r="3" fill="#f59e0b"/><text x="114" y="39" fill="#f59e0b" font-size="8.5">B2</text>
        </svg>
      `,
      guideText: 'Inclinación de la cabeza radial respecto a la perpendicular al eje radial. Normal fisiológico: ≤15°. En fracturas de cuello radial (Judet): <30° (Tipo II), 30°–60° (Tipo III, reducción cerrada/ESIN), >60° (Tipo IV, quirúrgico).',
      reference: 'Judet J, Judet R, Lefranc J. Presse Med. 1962;70:2685; O’Brien PI. JBJS Am. 1965;47:999–1005; Metaizeau JP et al. J Pediatr Orthop. 1993.',
      calculate(points) {
        const [r1, r2, b1, b2] = points;
        const { acute } = angleBetweenLines(r1, r2, b1, b2);
        const tilt = 90 - acute;

        let status = 'normal';
        let judet = 'Fisiológico (≤15°)';
        let deficitText = 'Inclinación fisiológica de la cabeza radial (valgo normal ~10°–15°).';

        if (tilt > 60) {
          status = 'severe';
          judet = 'Judet IV (>60°)';
          deficitText = 'Angulación severa >60° (Judet IV): indicación quirúrgica (reducción percutánea / Metaizeau o abierta).';
        } else if (tilt >= 30) {
          status = 'severe';
          judet = 'Judet III (30°–60°)';
          deficitText = 'Angulación 30°–60° (Judet III): supera umbral conservador; valorar reducción cerrada / enclavado elástico.';
        } else if (tilt > 15) {
          status = 'mild';
          judet = 'Judet II (<30°)';
          deficitText = 'Angulación leve 15°–30° (Judet II): generalmente tolerable en niños <10 años; valorar limitación pronosupinación en adultos.';
        }

        return {
          value: tilt,
          displayValue: `${tilt.toFixed(1)}°`,
          normalText: '≤ 15° (umbral quirúrgico ≥30°)',
          deficitText: `${judet} · ${deficitText}`,
          status
        };
      },
      draw(ctx, engine, m) {
        const [r1, r2, b1, b2] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.2;
        const headMid = midpoint(b1, b2);

        drawExtendedAxis(ctx, engine, r1, r2, 42, { color, width: Math.max(1.4, lw * 0.8), dashed: true });
        drawSegment(ctx, engine, b1, b2, { color, width: lw });
        drawPerpendicularSegment(ctx, engine, headMid, b1, b2, 34, '#94a3b8', Math.max(1.2, lw * 0.6));

        drawPoint(ctx, engine, r1, color, 'R1');
        drawPoint(ctx, engine, r2, color, 'R2');
        drawPoint(ctx, engine, b1, color, 'B1');
        drawPoint(ctx, engine, b2, color, 'B2');

        drawMeasurementBox(ctx, engine, m, headMid, {
          color,
          title: 'Cuello Rad.'
        });
      }
    },

    /* ============================================================
       11. CORONOIDES % — CLASIFICACIÓN REGAN–MORREY (LATERAL)
       ============================================================ */
    {
      id: 'elbow_coronoid_pct',
      name: 'Coronoides % (Regan–Morrey)',
      shortName: 'Coronoides %',
      fullName: 'Porcentaje de altura coronoidea fracturada en perfil (Regan–Morrey)',
      icon: '🧩',
      pointsRequired: 3,
      requiresCalibration: false,
      pointLabels: ['Base', 'Fx', 'Punta'],
      promptSteps: [
        'Paso 1/3: Marque la BASE de la apófisis coronoides (unión con la cortical anterior cubital).',
        'Paso 2/3: Marque el NIVEL DEL TRAZO DE FRACTURA sobre el eje de la coronoides (Fx).',
        'Paso 3/3: Marque la PUNTA anatómica (o proyectada) de la apófisis coronoides (Punta).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M40 24 C56 38 66 56 96 52 L114 34 L126 52 L154 62 L154 74 L60 72 C42 66 36 44 40 24 Z" stroke="#64748b" stroke-width="1.8" fill="rgba(148,163,184,0.06)"/>
          <line x1="112" y1="62" x2="114" y2="34" stroke="#38bdf8" stroke-width="2.2"/>
          <line x1="100" y1="45" x2="128" y2="45" stroke="#ef4444" stroke-width="1.8" stroke-dasharray="3 2"/>
          <circle cx="112" cy="62" r="3" fill="#38bdf8"/><text x="118" y="67" fill="#38bdf8" font-size="8.5">Base</text>
          <circle cx="113" cy="45" r="3" fill="#ef4444"/><text x="130" y="48" fill="#ef4444" font-size="8.5">Fx</text>
          <circle cx="114" cy="34" r="3" fill="#f59e0b"/><text x="118" y="30" fill="#f59e0b" font-size="8.5">Punta</text>
        </svg>
      `,
      guideText: 'Calcula el % de altura coronoidea involucrado sin requerir calibración. Tipo I: ≤10% (punta); Tipo II: 11%–50%; Tipo III: >50% (inestabilidad severa, requiere fijación obligatoria).',
      reference: 'Regan W, Morrey BF. JBJS Am. 1989;71(9):1348–1354; O’Driscoll SW et al. Instr Course Lect. 2003;52:113–134.',
      calculate(points) {
        const [base, fx, tip] = points;
        const totalPx = distance(base, tip);
        const projFx = projectPointOnLine(fx, base, tip);
        const ax = normalize(tip.x - base.x, tip.y - base.y);
        const fxFromBase = (projFx.x - base.x) * ax.x + (projFx.y - base.y) * ax.y;
        const fragPx = clamp(totalPx - fxFromBase, 0, totalPx);
        const pct = totalPx > 1e-4 ? (fragPx / totalPx) * 100 : 0;

        let status = 'normal';
        let rmClass = 'Regan–Morrey Tipo I (≤10%)';
        let deficitText = 'Avulsión de la punta (≤10%): generalmente estable si no existe tríada terrible.';

        if (pct > 50) {
          status = 'severe';
          rmClass = 'Regan–Morrey Tipo III (>50%)';
          deficitText = 'Compromiso >50% de altura coronoidea: inestabilidad ulnohumeral severa — fijación interna indicada.';
        } else if (pct > 10) {
          status = 'mild';
          rmClass = 'Regan–Morrey Tipo II (11%–50%)';
          deficitText = 'Compromiso 11%–50%: valorar estabilidad bajo fluoroscopia (fijar si hay inestabilidad o tríada terrible).';
        }

        return {
          value: pct,
          displayValue: `${pct.toFixed(0)}%`,
          normalText: 'Tipo I ≤10% · II 11–50% · III >50%',
          deficitText: `${rmClass} · ${deficitText}`,
          status,
          projFx
        };
      },
      draw(ctx, engine, m) {
        const [base, fx, tip] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.2;
        const projFx = m.result.projFx || projectPointOnLine(fx, base, tip);

        drawSegment(ctx, engine, base, projFx, { color: '#94a3b8', width: Math.max(1.5, lw * 0.75), dashed: true });
        drawSegment(ctx, engine, projFx, tip, { color, width: lw + 0.5 });
        drawPerpendicularSegment(ctx, engine, projFx, base, tip, 18, '#ef4444', Math.max(1.4, lw * 0.75));

        drawPoint(ctx, engine, base, '#94a3b8', 'Base');
        drawPoint(ctx, engine, fx, '#ef4444', 'Fx');
        drawPoint(ctx, engine, tip, color, 'Punta');

        drawMeasurementBox(ctx, engine, m, midpoint(projFx, tip), {
          color,
          title: 'Coronoides'
        });
      }
    },

    /* ============================================================
       12. UHJS / SIGNO DE CAÍDA ("DROP SIGN" — LATERAL, mm)
       ============================================================ */
    {
      id: 'elbow_uhjs_drop',
      name: 'UHJS / Drop Sign (Lat mm)',
      shortName: 'UHJS',
      fullName: 'Espacio articular ulnohumeral / Signo de caída post-reducción (Coonrad, mm)',
      icon: '↕️',
      pointsRequired: 2,
      requiresCalibration: true,
      pointLabels: ['Tróc.', 'Cúb.'],
      promptSteps: [
        'Paso 1/2: Marque la cortical subcondral inferior de la TRÓCLEA en perfil (Tróc.).',
        'Paso 2/2: Marque la cortical enfrentada de la escotadura sigmoidea mayor del CÚBITO (Cúb.).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="88" cy="36" r="18" stroke="#64748b" stroke-width="2" fill="rgba(148,163,184,0.06)"/>
          <path d="M62 42 C66 64 106 68 118 46" stroke="#64748b" stroke-width="2.2" stroke-linecap="round"/>
          <line x1="88" y1="54" x2="88" y2="63" stroke="#ef4444" stroke-width="2.6"/>
          <circle cx="88" cy="54" r="3.2" fill="#38bdf8"/><text x="96" y="53" fill="#38bdf8" font-size="8.5">Tróc.</text>
          <circle cx="88" cy="63" r="3.2" fill="#ef4444"/><text x="96" y="70" fill="#ef4444" font-size="8.5">Cúb.</text>
        </svg>
      `,
      guideText: 'Evalúa la congruencia ulnohumeral tras reducción de luxación o fractura-luxación. Normal: ≤3.0 mm. Un espacio ≥4.0 mm corresponde a un "Drop Sign" positivo (inestabilidad residual / insuficiencia ligamentaria).',
      reference: 'Coonrad RW, Roush TF, Major NM, Basamania CJ. JBJS Am. 2005;87(12):2679–2684.',
      calculate(points, calibration) {
        const [p1, p2] = points;
        const mm = calibration.getDistanceMm(p1, p2);

        let status = 'normal';
        let deficitText = 'Articulación ulnohumeral congruente (≤3.0 mm; sin signo de caída).';
        if (mm >= 4.0) {
          status = 'severe';
          deficitText = 'Drop Sign POSITIVO (≥4.0 mm): subluxación / inestabilidad ulnohumeral residual — valorar reparación ligamentaria.';
        } else if (mm > 3.0) {
          status = 'mild';
          deficitText = 'Espacio limítrofe (3.1–3.9 mm): valorar derrame articular o laxitud ligamentaria leve.';
        }

        return {
          value: mm,
          displayValue: `${mm.toFixed(1)} mm`,
          normalText: '≤ 3.0 mm (Drop Sign si ≥4.0 mm)',
          deficitText,
          status
        };
      },
      draw(ctx, engine, m) {
        const [p1, p2] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.4;

        drawSegment(ctx, engine, p1, p2, { color, width: lw });
        drawPoint(ctx, engine, p1, color, 'Tróc.');
        drawPoint(ctx, engine, p2, color, 'Cúb.');

        drawMeasurementBox(ctx, engine, m, midpoint(p1, p2), {
          color,
          title: 'UHJS'
        });
      }
    },

    /* ============================================================
       13. DIÁMETRO DE CABEZA RADIAL — TALLAJE PROTÉSICO (AP, mm)
       ============================================================ */
    {
      id: 'elbow_radial_head_dia',
      name: 'Ø Cabeza Radial (Tallaje)',
      shortName: 'Ø Cab. Rad.',
      fullName: 'Diámetro transverso de la cabeza radial para tallaje de prótesis (AP, mm)',
      icon: '⭕',
      pointsRequired: 2,
      requiresCalibration: true,
      pointLabels: ['Med.', 'Lat.'],
      promptSteps: [
        'Paso 1/2: Marque el borde MEDIAL de la cabeza radial en AP (Med.).',
        'Paso 2/2: Marque el borde LATERAL de la cabeza radial en AP (Lat.).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M68 32 L112 32 L108 46 L102 52 L102 78 L78 78 L78 52 L72 46 Z" stroke="#64748b" stroke-width="1.8" fill="rgba(148,163,184,0.06)"/>
          <line x1="70" y1="38" x2="110" y2="38" stroke="#f59e0b" stroke-width="2.4"/>
          <circle cx="70" cy="38" r="3.2" fill="#f59e0b"/><text x="42" y="41" fill="#f59e0b" font-size="8.5">Med.</text>
          <circle cx="110" cy="38" r="3.2" fill="#f59e0b"/><text x="116" y="41" fill="#f59e0b" font-size="8.5">Lat.</text>
        </svg>
      `,
      guideText: 'Referencia para tallaje de artroplastia de cabeza radial (Mason III/IV). Adulto normal: 18–26 mm (media ~22 mm). Para evitar sobrellenado ("overstuffing"), mida también el lado contralateral sano.',
      reference: 'King GJW, Zarzour ZDS, Patterson SD, Johnson JA. JBJS Am. 2001;83(4):527–533; van Riet RP et al. JBJS Am. 2003;85(10):1961–1967.',
      calculate(points, calibration) {
        const [p1, p2] = points;
        const mm = calibration.getDistanceMm(p1, p2);

        const evalRes = evaluateClinicalRange(mm, {
          min: 18,
          max: 26,
          ideal: 22,
          unit: ' mm',
          mildMargin: 3,
          normalLabel: '18.0 a 26.0 mm (media 22 mm)',
          lowText: 'Diámetro pequeño (valorar talla 18–20 mm o rotación)',
          highText: 'Diámetro aumentado (valorar conminución o magnificación — evitar overstuffing)'
        });

        return {
          value: mm,
          displayValue: `Ø ${mm.toFixed(1)} mm`,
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
        drawPoint(ctx, engine, p1, color, 'Med.');
        drawPoint(ctx, engine, p2, color, 'Lat.');

        drawMeasurementBox(ctx, engine, m, midpoint(p1, p2), {
          color,
          title: 'Ø Cab. Rad.'
        });
      }
    }
  ]
};
