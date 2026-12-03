/**
 * TraumaPlan — Módulo Anatómico: Diáfisis de Huesos Largos (diaphysis.js)
 * Fémur, Tibia, Húmero y Antebrazo — Incluye 11 mediciones clínicas con bibliografía:
 *  - Reducción y Alineación: Angulación Diafisaria, Traslación Cortical (%), Acortamiento / Distracción (mm),
 *    Diastasis / Brecha Foco (mm)
 *  - Geometría Ósea Específica: Arco Radial Máximo (Schemitsch–Richards, Antebrazo AP),
 *    Arco Anterior Femoral / ROC (Egol, Lateral), Índice Cortical Diafisario (CTI)
 *  - Planificación de Osteosíntesis: Istmo Canal Medular (mm), Longitud Clavo / Placa (mm),
 *    Relación Placa / Fractura (PSR — Gautier & Sommer), Llenado del Canal (%)
 * Cálculos invariantes a lateralidad (izq/der).
 */

import {
  normalize,
  distance,
  midpoint,
  angle3Points,
  angleBetweenLines,
  lineIntersection,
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

export const diaphysisModule = {
  id: 'diaphysis',
  name: 'Diáfisis de Huesos Largos',
  tools: [
    /* ============================================================
       1. ANGULACIÓN DIAFISARIA (AP O LATERAL)
       ============================================================ */
    {
      id: 'diaph_angulation',
      name: 'Angulación Diafisaria (AP/Lat)',
      shortName: 'Ang. Diáf.',
      fullName: 'Angulación entre ejes proximal y distal de fractura diafisaria',
      icon: '📐',
      pointsRequired: 4,
      requiresCalibration: false,
      pointLabels: ['P1', 'P2', 'D1', 'D2'],
      promptSteps: [
        'Paso 1/4: Marque el centro proximal del canal medular del fragmento PROXIMAL (P1).',
        'Paso 2/4: Marque el centro distal del fragmento PROXIMAL cerca del foco (P2).',
        'Paso 3/4: Marque el centro proximal del fragmento DISTAL cerca del foco (D1).',
        'Paso 4/4: Marque el centro distal del canal medular del fragmento DISTAL (D2).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M74 8 L76 44 L92 42 L90 8" stroke="#64748b" stroke-width="1.8" fill="rgba(148,163,184,0.06)"/>
          <path d="M78 46 L94 44 L110 82 L94 84 Z" stroke="#64748b" stroke-width="1.8" fill="rgba(148,163,184,0.06)"/>
          <line x1="82" y1="10" x2="86" y2="54" stroke="#38bdf8" stroke-width="2"/>
          <line x1="84" y1="38" x2="102" y2="82" stroke="#f59e0b" stroke-width="2"/>
          <circle cx="82" cy="18" r="3" fill="#38bdf8"/><text x="58" y="21" fill="#38bdf8" font-size="8.5">P1</text>
          <circle cx="84" cy="36" r="3" fill="#38bdf8"/><text x="58" y="39" fill="#38bdf8" font-size="8.5">P2</text>
          <circle cx="91" cy="54" r="3" fill="#f59e0b"/><text x="100" y="56" fill="#f59e0b" font-size="8.5">D1</text>
          <circle cx="100" cy="76" r="3" fill="#f59e0b"/><text x="110" y="79" fill="#f59e0b" font-size="8.5">D2</text>
        </svg>
      `,
      guideText: 'Tolerancia orientativa en adulto: Tibia ≤5° coronal / ≤10° sagital; Fémur ≤5°–10°; Antebrazo ≤10°; Húmero hasta 20° anterior / 30° varo (manejo funcional de Sarmiento).',
      reference: 'Klenerman L. JBJS Br. 1966; Sarmiento A et al. JBJS Am. 1995; Paley D. Principles of Deformity Correction, 2002; AO Principles of Fracture Management, 3rd ed.',
      calculate(points) {
        const [p1, p2, d1, d2] = points;
        const { acute } = angleBetweenLines(p1, p2, d1, d2);
        const apex = lineIntersection(p1, p2, d1, d2);

        const evalRes = evaluateClinicalRange(acute, {
          min: 0,
          max: 5,
          ideal: 0,
          unit: '°',
          mildMargin: 5,
          normalLabel: '≤ 5° (tibia/fémur coronal ideal)',
          lowText: 'Alineación axial anatómica',
          highText: 'Angulación diafisaria (>5°–10°: valorar corrección según hueso y plano)'
        });

        return {
          value: acute,
          displayValue: `${acute.toFixed(1)}°`,
          normalText: evalRes.normalText,
          deficitText: evalRes.deficitText,
          status: evalRes.status,
          apex
        };
      },
      draw(ctx, engine, m) {
        const [p1, p2, d1, d2] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.2;
        const apex = m.result.apex;

        drawExtendedAxis(ctx, engine, p1, p2, 42, { color, width: lw, dashed: false });
        drawExtendedAxis(ctx, engine, d1, d2, 42, { color, width: lw, dashed: true });

        const refMid = midpoint(p2, d1);
        if (apex && distance(apex, refMid) < distance(p1, d2) * 1.6) {
          drawPoint(ctx, engine, apex, '#f59e0b', 'Ápex', 4.5);
        }

        drawPoint(ctx, engine, p1, color, 'P1');
        drawPoint(ctx, engine, p2, color, 'P2');
        drawPoint(ctx, engine, d1, color, 'D1');
        drawPoint(ctx, engine, d2, color, 'D2');

        drawMeasurementBox(ctx, engine, m, refMid, {
          color,
          title: 'Ang. Diáf.'
        });
      }
    },

    /* ============================================================
       2. TRASLACIÓN / DESPLAZAMIENTO CORTICAL (% SIN CALIBRACIÓN)
       ============================================================ */
    {
      id: 'diaph_translation',
      name: 'Traslación Cortical (%)',
      shortName: 'Traslación',
      fullName: 'Porcentaje de traslación cortical y aposición ósea remanente',
      icon: '⇄',
      pointsRequired: 4,
      requiresCalibration: false,
      pointLabels: ['C1', 'C2', 'T1', 'T2'],
      promptSteps: [
        'Paso 1/4: Marque una cortical del fragmento de referencia (C1 — ancho óseo).',
        'Paso 2/4: Marque la cortical opuesta perpendicular al eje (C2 — 100% del diámetro).',
        'Paso 3/4: Marque la cortical del fragmento proximal en el foco (T1).',
        'Paso 4/4: Marque la cortical HOMÓLOGA del fragmento distal a la misma altura axial (T2).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="64" y="10" width="32" height="34" stroke="#64748b" stroke-width="1.8" fill="rgba(148,163,184,0.06)"/>
          <rect x="82" y="44" width="32" height="36" stroke="#64748b" stroke-width="1.8" fill="rgba(148,163,184,0.06)"/>
          <line x1="64" y1="24" x2="96" y2="24" stroke="#38bdf8" stroke-width="2.2"/>
          <line x1="64" y1="44" x2="82" y2="44" stroke="#f59e0b" stroke-width="2.6"/>
          <circle cx="64" cy="24" r="3" fill="#38bdf8"/><text x="42" y="26" fill="#38bdf8" font-size="8.5">C1</text>
          <circle cx="96" cy="24" r="3" fill="#38bdf8"/><text x="102" y="26" fill="#38bdf8" font-size="8.5">C2</text>
          <circle cx="64" cy="44" r="3" fill="#f59e0b"/><text x="42" y="49" fill="#f59e0b" font-size="8.5">T1</text>
          <circle cx="82" cy="44" r="3" fill="#f59e0b"/><text x="78" y="61" fill="#f59e0b" font-size="8.5">T2</text>
        </svg>
      `,
      guideText: 'Expresa el desplazamiento transversal como porcentaje del diámetro diafisario. Suele considerarse aceptable ≤50% (≥50% de contacto cortical). ≥100% indica pérdida total de contacto (aposición en bayoneta).',
      reference: 'Court-Brown CM et al. Rockwood and Green’s Fractures in Adults; Sarmiento A et al. JBJS Am. 1995.',
      calculate(points) {
        const [c1, c2, t1, t2] = points;
        const shaftWidth = distance(c1, c2);
        const shift = distance(t1, t2);
        const pct = shaftWidth > 1e-4 ? (shift / shaftWidth) * 100 : 0;
        const contactPct = Math.max(0, 100 - pct);

        let status = 'normal';
        let deficitText = `Contacto cortical estimado: ${contactPct.toFixed(0)}% (aposición adecuada ≥50%).`;

        if (pct >= 100) {
          status = 'severe';
          deficitText = 'Traslación ≥100%: pérdida completa de contacto cortical (aposición en bayoneta).';
        } else if (pct > 50) {
          status = 'mild';
          deficitText = `Contacto cortical reducido (${contactPct.toFixed(0)}%): valorar reducción para optimizar estabilidad.`;
        }

        return {
          value: pct,
          displayValue: `${pct.toFixed(0)}%`,
          normalText: '≤ 50% (contacto ≥ 50%)',
          deficitText,
          status
        };
      },
      draw(ctx, engine, m) {
        const [c1, c2, t1, t2] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.2;

        drawSegment(ctx, engine, c1, c2, { color: '#94a3b8', width: Math.max(1.5, lw * 0.8), dashed: true });
        drawSegment(ctx, engine, t1, t2, { color, width: lw + 0.6 });

        drawPoint(ctx, engine, c1, '#94a3b8', 'C1');
        drawPoint(ctx, engine, c2, '#94a3b8', 'C2');
        drawPoint(ctx, engine, t1, color, 'T1');
        drawPoint(ctx, engine, t2, color, 'T2');

        drawMeasurementBox(ctx, engine, m, midpoint(t1, t2), {
          color,
          title: 'Traslación'
        });
      }
    },

    /* ============================================================
       3. ACORTAMIENTO / CABALGAMIENTO AXIAL CON SIGNO (CALIBRADO mm)
       ============================================================ */
    {
      id: 'diaph_shortening',
      name: 'Acortamiento / Cabalgamiento (mm)',
      shortName: 'Acortam.',
      fullName: 'Acortamiento o distracción axial proyectado sobre el eje diafisario (mm)',
      icon: '↕️',
      pointsRequired: 4,
      requiresCalibration: true,
      pointLabels: ['E1', 'E2', 'FP', 'FD'],
      promptSteps: [
        'Paso 1/4: Marque un punto PROXIMAL del eje diafisario de referencia (E1).',
        'Paso 2/4: Marque un punto DISTAL del eje diafisario de referencia (E2).',
        'Paso 3/4: Marque el extremo más distal del fragmento PROXIMAL (FP).',
        'Paso 4/4: Marque el extremo homólogo más proximal del fragmento DISTAL (FD).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="66" y="10" width="22" height="46" stroke="#64748b" stroke-width="1.8" fill="rgba(148,163,184,0.06)"/>
          <rect x="90" y="34" width="22" height="46" stroke="#64748b" stroke-width="1.8" fill="rgba(148,163,184,0.06)"/>
          <line x1="52" y1="12" x2="52" y2="78" stroke="#38bdf8" stroke-width="1.5" stroke-dasharray="4 3"/>
          <line x1="52" y1="34" x2="112" y2="34" stroke="#f59e0b" stroke-width="1.3" stroke-dasharray="3 3"/>
          <line x1="52" y1="56" x2="112" y2="56" stroke="#f59e0b" stroke-width="1.3" stroke-dasharray="3 3"/>
          <line x1="52" y1="34" x2="52" y2="56" stroke="#ef4444" stroke-width="2.8"/>
          <circle cx="77" cy="56" r="3" fill="#f59e0b"/><text x="116" y="59" fill="#f59e0b" font-size="8.5">FP</text>
          <circle cx="101" cy="34" r="3" fill="#f59e0b"/><text x="116" y="37" fill="#f59e0b" font-size="8.5">FD</text>
        </svg>
      `,
      guideText: 'Mide con signo el solapamiento axial sobre el eje E1→E2: positivo (+) = acortamiento/cabalgamiento; negativo (−) = distracción/brecha longitudinal. En tibia/fémur adulto suele tolerarse ≤10 mm (húmero hasta 20–30 mm).',
      reference: 'Winquist RA, Hansen ST Jr. JBJS Am. 1984; Sarmiento A et al. Clin Orthop Relat Res. 1995.',
      calculate(points, calibration) {
        const [e1, e2, fp, fd] = points;
        // Positivo si FP está más distal (a lo largo de E1->E2) que FD = cabalgamiento/acortamiento
        const proj = distanceAlongAxis(fd, fp, e1, e2);
        const signedMm = calibration.pxToMm(proj.signed);

        if (signedMm < -0.5) {
          const gapMm = Math.abs(signedMm);
          let status = 'normal';
          let deficitText = 'Distracción longitudinal mínima (≤2 mm).';
          if (gapMm > 5) {
            status = 'severe';
            deficitText = 'Distracción focal axial (>5 mm): riesgo elevado de retardo de consolidación / pseudoartrosis.';
          } else if (gapMm > 2) {
            status = 'mild';
            deficitText = 'Distracción axial moderada (2–5 mm): valorar compresión interfragmentaria.';
          }
          return {
            value: signedMm,
            displayValue: `−${gapMm.toFixed(1)} mm (distr.)`,
            normalText: 'Acort. ≤10 mm · Distr. ≤2 mm',
            deficitText,
            status,
            projFP: proj.projB,
            projFD: proj.projA
          };
        }

        const mm = Math.max(0, signedMm);
        const evalRes = evaluateClinicalRange(mm, {
          min: 0,
          max: 10,
          ideal: 0,
          unit: ' mm',
          mildMargin: 5,
          normalLabel: '≤ 10.0 mm (miembro inferior)',
          lowText: 'Longitud conservada',
          highText: 'Acortamiento significativo (>10 mm — valorar tracción / restitución de longitud)'
        });

        return {
          value: mm,
          displayValue: `${mm.toFixed(1)} mm`,
          normalText: evalRes.normalText,
          deficitText: evalRes.deficitText,
          status: evalRes.status,
          projFP: proj.projB,
          projFD: proj.projA
        };
      },
      draw(ctx, engine, m) {
        const [e1, e2, fp, fd] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.2;
        const auxLw = Math.max(1.2, lw * 0.65);

        const projFP = m.result.projFP || projectPointOnLine(fp, e1, e2);
        const projFD = m.result.projFD || projectPointOnLine(fd, e1, e2);

        drawExtendedAxis(ctx, engine, e1, e2, 35, { color: '#94a3b8', width: auxLw, dashed: true });
        drawSegment(ctx, engine, fp, projFP, { color: '#94a3b8', width: auxLw, dashed: true });
        drawSegment(ctx, engine, fd, projFD, { color: '#94a3b8', width: auxLw, dashed: true });
        drawSegment(ctx, engine, projFD, projFP, { color, width: lw + 0.7 });

        drawPoint(ctx, engine, e1, '#94a3b8', 'E1');
        drawPoint(ctx, engine, e2, '#94a3b8', 'E2');
        drawPoint(ctx, engine, fp, color, 'FP');
        drawPoint(ctx, engine, fd, color, 'FD');

        drawMeasurementBox(ctx, engine, m, midpoint(projFD, projFP), {
          color,
          title: 'Acortam.'
        });
      }
    },

    /* ============================================================
       4. DIÁMETRO DEL CANAL MEDULAR / ISTMO (CALIBRADO mm)
       ============================================================ */
    {
      id: 'diaph_canal_width',
      name: 'Istmo Canal Medular (mm)',
      shortName: 'Istmo CM',
      fullName: 'Diámetro endocortical mínimo del istmo para selección de clavo (mm)',
      icon: '📏',
      pointsRequired: 2,
      requiresCalibration: true,
      pointLabels: ['Endo1', 'Endo2'],
      promptSteps: [
        'Paso 1/2: Marque la cortical interna (endostio) de un borde del istmo (Endo1).',
        'Paso 2/2: Marque la cortical interna opuesta perpendicular al canal (Endo2).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M62 10 C68 32 68 58 62 80" stroke="#64748b" stroke-width="4" stroke-linecap="round"/>
          <path d="M118 10 C112 32 112 58 118 80" stroke="#64748b" stroke-width="4" stroke-linecap="round"/>
          <line x1="70" y1="45" x2="110" y2="45" stroke="#10b981" stroke-width="2.4"/>
          <circle cx="70" cy="45" r="3.5" fill="#10b981"/><text x="36" y="48" fill="#10b981" font-size="8.5">Endo1</text>
          <circle cx="110" cy="45" r="3.5" fill="#10b981"/><text x="116" y="48" fill="#10b981" font-size="8.5">Endo2</text>
        </svg>
      `,
      guideText: 'Mide el diámetro interno más estrecho del istmo en AP y Lateral (usar el menor). Guía el diámetro del clavo adulto (sin fresar: istmo −1 a −1.5 mm; fresado: ~istmo a +1 mm) y en pediatría el clavo elástico TEN (~40% del istmo por clavo).',
      reference: 'Browner BD et al. Skeletal Trauma; AO Principles of Fracture Management, 3rd ed.; Lascombes P et al. J Pediatr Orthop. 2006.',
      calculate(points, calibration) {
        const [p1, p2] = points;
        const mm = calibration.getDistanceMm(p1, p2);
        const unreamedNail = Math.max(6, Math.floor(mm - 1));
        const reamedNail = Math.max(7, Math.round(mm));
        const tenDia = (mm * 0.4).toFixed(1);

        return {
          value: mm,
          displayValue: `${mm.toFixed(1)} mm`,
          normalText: 'Planificación de clavo endomedular',
          deficitText: `Adulto: ~${unreamedNail} mm (sin fresar) / ${reamedNail}–${reamedNail + 1} mm (fresado) · Pediátrico TEN (40%): ~Ø${tenDia} mm c/u.`,
          status: 'info'
        };
      },
      draw(ctx, engine, m) {
        const [p1, p2] = m.points;
        const color = m.color || '#10b981';
        const lw = m.lineWidth || 2.4;

        drawSegment(ctx, engine, p1, p2, { color, width: lw });
        drawPoint(ctx, engine, p1, color, 'Endo1');
        drawPoint(ctx, engine, p2, color, 'Endo2');

        drawMeasurementBox(ctx, engine, m, midpoint(p1, p2), {
          color,
          title: 'Istmo CM'
        });
      }
    },

    /* ============================================================
       5. LONGITUD DE CLAVO / PLACA PUENTE (CALIBRADO mm)
       ============================================================ */
    {
      id: 'diaph_implant_length',
      name: 'Longitud Clavo / Placa (mm)',
      shortName: 'Long. Imp.',
      fullName: 'Longitud útil planificada para clavo endomedular o placa puente (mm)',
      icon: '🔩',
      pointsRequired: 2,
      requiresCalibration: true,
      pointLabels: ['Prox.', 'Dist.'],
      promptSteps: [
        'Paso 1/2: Marque el punto de entrada proximal (clavo) o extremo proximal de la placa.',
        'Paso 2/2: Marque el límite distal deseado (cicatriz fisaria / metáfisis distal).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M76 12 C72 20 78 26 78 34 L78 58 C78 66 72 72 76 78 L104 78 C108 72 102 66 102 58 L102 34 C102 26 108 20 104 12 Z" stroke="#64748b" stroke-width="1.8" fill="rgba(148,163,184,0.06)"/>
          <line x1="90" y1="16" x2="90" y2="74" stroke="#38bdf8" stroke-width="2.6"/>
          <circle cx="90" cy="16" r="3.5" fill="#38bdf8"/><text x="108" y="19" fill="#38bdf8" font-size="8.5">Prox.</text>
          <circle cx="90" cy="74" r="3.5" fill="#38bdf8"/><text x="108" y="77" fill="#38bdf8" font-size="8.5">Dist.</text>
        </svg>
      `,
      guideText: 'Estima la longitud del implante en mm y cm. Para placas puente AO se suele buscar una longitud de placa 2–3× la zona conminuta con densidad de tornillos ~0.4–0.5.',
      reference: 'Gautier E, Sommer C. Injury. 2003;34(Suppl 2):B63–B76; AO Principles of Fracture Management, 3rd ed.',
      calculate(points, calibration) {
        const [p1, p2] = points;
        const mm = calibration.getDistanceMm(p1, p2);
        const rounded10 = Math.round(mm / 10) * 10;

        return {
          value: mm,
          displayValue: `${mm.toFixed(0)} mm`,
          normalText: `${(mm / 10).toFixed(1)} cm`,
          deficitText: `Medida comercial próxima: ~${rounded10} mm (confirmar intraoperatoriamente con guía calibrada).`,
          status: 'info'
        };
      },
      draw(ctx, engine, m) {
        const [p1, p2] = m.points;
        const color = m.color || '#38bdf8';
        const lw = m.lineWidth || 2.4;

        drawSegment(ctx, engine, p1, p2, { color, width: lw });
        drawPoint(ctx, engine, p1, color, 'Prox.');
        drawPoint(ctx, engine, p2, color, 'Dist.');

        drawMeasurementBox(ctx, engine, m, midpoint(p1, p2), {
          color,
          title: 'Long. Imp.'
        });
      }
    },

    /* ============================================================
       6. BRECHA / DIASTASIS INTERFRAGMENTARIA (CALIBRADO mm)
       ============================================================ */
    {
      id: 'diaph_gap',
      name: 'Diastasis / Brecha Foco (mm)',
      shortName: 'Diastasis',
      fullName: 'Separación o brecha interfragmentaria en foco de fractura (mm)',
      icon: '⚡',
      pointsRequired: 2,
      requiresCalibration: true,
      pointLabels: ['B1', 'B2'],
      promptSteps: [
        'Paso 1/2: Marque un borde cortical del foco de fractura (B1).',
        'Paso 2/2: Marque el borde cortical opuesto a través de la brecha (B2).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="74" y="10" width="32" height="28" stroke="#64748b" stroke-width="1.8" fill="rgba(148,163,184,0.06)"/>
          <rect x="74" y="52" width="32" height="28" stroke="#64748b" stroke-width="1.8" fill="rgba(148,163,184,0.06)"/>
          <line x1="90" y1="38" x2="90" y2="52" stroke="#ef4444" stroke-width="2.8"/>
          <circle cx="90" cy="38" r="3.5" fill="#ef4444"/><text x="112" y="40" fill="#ef4444" font-size="8.5">B1</text>
          <circle cx="90" cy="52" r="3.5" fill="#ef4444"/><text x="112" y="55" fill="#ef4444" font-size="8.5">B2</text>
        </svg>
      `,
      guideText: 'En fracturas simples con fijación rígida (compresión absoluta) la brecha debe ser <2 mm. Una diastasis >3–5 mm eleva el riesgo de retardo de consolidación o pseudoartrosis (teoría de la deformación de Perren).',
      reference: 'Perren SM. JBJS Br. 2002;84(8):1093–1110; Claes LE et al. Clin Orthop Relat Res. 1998.',
      calculate(points, calibration) {
        const [p1, p2] = points;
        const mm = calibration.getDistanceMm(p1, p2);

        const evalRes = evaluateClinicalRange(mm, {
          min: 0,
          max: 2,
          ideal: 0,
          unit: ' mm',
          mildMargin: 2,
          normalLabel: '≤ 2.0 mm (contacto adecuado)',
          lowText: 'Sin diastasis',
          highText: 'Diastasis focal (>2–3 mm: mayor riesgo de retardo de consolidación)'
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
        drawPoint(ctx, engine, p1, color, 'B1');
        drawPoint(ctx, engine, p2, color, 'B2');

        drawMeasurementBox(ctx, engine, m, midpoint(p1, p2), {
          color,
          title: 'Diastasis'
        });
      }
    },

    /* ============================================================
       7. PSR — RELACIÓN LONGITUD DE PLACA / ZONA DE FRACTURA (AO)
       ============================================================ */
    {
      id: 'diaph_plate_span_ratio',
      name: 'PSR (Placa / Fractura AO)',
      shortName: 'PSR',
      fullName: 'Plate Span Ratio — cociente longitud de placa vs. zona de fractura (Gautier–Sommer)',
      icon: '⚖️',
      pointsRequired: 4,
      requiresCalibration: false,
      pointLabels: ['Fx1', 'Fx2', 'Pl1', 'Pl2'],
      promptSteps: [
        'Paso 1/4: Marque el límite PROXIMAL de la zona de fractura/conminución (Fx1).',
        'Paso 2/4: Marque el límite DISTAL de la zona de fractura/conminución (Fx2).',
        'Paso 3/4: Marque el extremo PROXIMAL de la placa planificada o colocada (Pl1).',
        'Paso 4/4: Marque el extremo DISTAL de la placa planificada o colocada (Pl2).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="74" y="8" width="24" height="74" stroke="#64748b" stroke-width="1.6" fill="rgba(148,163,184,0.05)"/>
          <line x1="86" y1="34" x2="86" y2="56" stroke="#ef4444" stroke-width="3"/>
          <line x1="106" y1="12" x2="106" y2="78" stroke="#38bdf8" stroke-width="3"/>
          <circle cx="86" cy="34" r="3" fill="#ef4444"/><text x="48" y="37" fill="#ef4444" font-size="8.5">Fx1</text>
          <circle cx="86" cy="56" r="3" fill="#ef4444"/><text x="48" y="59" fill="#ef4444" font-size="8.5">Fx2</text>
          <circle cx="106" cy="12" r="3" fill="#38bdf8"/><text x="113" y="15" fill="#38bdf8" font-size="8.5">Pl1</text>
          <circle cx="106" cy="78" r="3" fill="#38bdf8"/><text x="113" y="81" fill="#38bdf8" font-size="8.5">Pl2</text>
        </svg>
      `,
      guideText: 'Criterio biomecánico AO para placa puente / MIPO (sin requerir calibración): cociente Longitud Placa / Longitud Fractura. Conminutas: ≥2–3×; Simples: ≥8–10×. Un PSR <2× concentra tensiones y aumenta el riesgo de fatiga/rotura de placa.',
      reference: 'Gautier E, Sommer C. Injury. 2003;34(Suppl 2):B63–B76; Stoffel K et al. Injury. 2003.',
      calculate(points) {
        const [f1, f2, pl1, pl2] = points;
        const fxPx = distance(f1, f2);
        const plPx = distance(pl1, pl2);
        const psr = fxPx > 1e-4 ? plPx / fxPx : 0;

        let status = 'normal';
        let deficitText = 'PSR óptimo (≥3×): longitud de placa adecuada para placa puente en fracturas conminutas.';
        if (psr >= 8) {
          deficitText = 'PSR amplio (≥8×): cumple estándar AO incluso para fracturas simples (baja concentración de estrés).';
        } else if (psr < 2.0) {
          status = 'severe';
          deficitText = 'PSR insuficiente (<2.0×): placa corta respecto al foco — alto riesgo de sobrecarga mecánica y falla.';
        } else if (psr < 3.0) {
          status = 'mild';
          deficitText = 'PSR limítrofe (2.0–2.9×): aceptable como mínimo en fracturas muy conminutas; considere una placa más larga si es factible.';
        }

        return {
          value: psr,
          displayValue: `${psr.toFixed(1)}×`,
          normalText: 'Conminuta ≥2–3× · Simple ≥8–10×',
          deficitText,
          status
        };
      },
      draw(ctx, engine, m) {
        const [f1, f2, pl1, pl2] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.2;

        drawSegment(ctx, engine, f1, f2, { color: '#ef4444', width: lw + 0.4 });
        drawSegment(ctx, engine, pl1, pl2, { color, width: lw + 0.4, dashed: true });

        drawPoint(ctx, engine, f1, '#ef4444', 'Fx1');
        drawPoint(ctx, engine, f2, '#ef4444', 'Fx2');
        drawPoint(ctx, engine, pl1, color, 'Pl1');
        drawPoint(ctx, engine, pl2, color, 'Pl2');

        drawMeasurementBox(ctx, engine, m, midpoint(pl1, pl2), {
          color,
          title: 'PSR'
        });
      }
    },

    /* ============================================================
       8. CTI — ÍNDICE CORTICAL DIAFISARIO (CALIDAD ÓSEA)
       ============================================================ */
    {
      id: 'diaph_cortical_index',
      name: 'CTI (Índice Cortical Óseo)',
      shortName: 'CTI',
      fullName: 'Índice de espesor cortical diafisario — calidad ósea (Barnett–Nordin / Tingart)',
      icon: '🦴',
      pointsRequired: 4,
      requiresCalibration: false,
      pointLabels: ['Ext1', 'Ext2', 'End1', 'End2'],
      promptSteps: [
        'Paso 1/4: Marque la cortical EXTERNA (periostio) de un borde diafisario (Ext1).',
        'Paso 2/4: Marque la cortical EXTERNA opuesta perpendicular al eje (Ext2).',
        'Paso 3/4: Marque la cortical INTERNA (endostio) al mismo nivel (End1).',
        'Paso 4/4: Marque la cortical INTERNA opuesta al mismo nivel (End2).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M56 10 L56 80 M70 10 L70 80 M110 10 L110 80 M124 10 L124 80" stroke="#64748b" stroke-width="1.8"/>
          <line x1="56" y1="34" x2="124" y2="34" stroke="#38bdf8" stroke-width="2.2"/>
          <line x1="70" y1="56" x2="110" y2="56" stroke="#f59e0b" stroke-width="2.2"/>
          <circle cx="56" cy="34" r="3" fill="#38bdf8"/><text x="28" y="37" fill="#38bdf8" font-size="8">Ext1</text>
          <circle cx="124" cy="34" r="3" fill="#38bdf8"/><text x="130" y="37" fill="#38bdf8" font-size="8">Ext2</text>
          <circle cx="70" cy="56" r="3" fill="#f59e0b"/><text x="38" y="59" fill="#f59e0b" font-size="8">End1</text>
          <circle cx="110" cy="56" r="3" fill="#f59e0b"/><text x="116" y="59" fill="#f59e0b" font-size="8">End2</text>
        </svg>
      `,
      guideText: 'Cociente adimensional (D_ext − D_int) / D_ext. Valores ≥0.45–0.50 sugieren buena reserva cortical; <0.40 indica adelgazamiento cortical / osteopenia (favorecer tornillos bloqueados LCP o fijación cementada). Si la placa está calibrada, muestra también el espesor cortical combinado (mm).',
      reference: 'Barnett E, Nordin BEC. Clin Radiol. 1960;11:166–174; Tingart MJ et al. JBJS Br. 2003;85(4):611–617.',
      calculate(points, calibration) {
        const [e1, e2, i1, i2] = points;
        const outerPx = distance(e1, e2);
        const innerPx = distance(i1, i2);
        const cti = outerPx > 1e-4 ? clamp((outerPx - innerPx) / outerPx, 0, 1) : 0;

        let status = 'normal';
        let msg = 'Reserva cortical conservada (≥0.45): adecuada densidad ósea para fijación estándar o bloqueada.';
        if (cti < 0.4) {
          status = 'severe';
          msg = 'Adelgazamiento cortical marcado (<0.40): sugiere osteoporosis — favorecer placas bloqueadas (LCP) y mayor longitud de trabajo.';
        } else if (cti < 0.45) {
          status = 'mild';
          msg = 'Índice cortical limítrofe (0.40–0.44): valorar calidad ósea / osteopenia.';
        }

        let cctNote = '';
        if (calibration && calibration.isCalibrated()) {
          const cctMm = calibration.pxToMm(Math.max(0, outerPx - innerPx));
          cctNote = ` · Cortical combinada: ${cctMm.toFixed(1)} mm`;
        }

        return {
          value: cti,
          displayValue: cti.toFixed(2),
          normalText: '≥ 0.45 (osteopenia < 0.40)',
          deficitText: `${msg}${cctNote}`,
          status
        };
      },
      draw(ctx, engine, m) {
        const [e1, e2, i1, i2] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.2;

        drawSegment(ctx, engine, e1, e2, { color: '#38bdf8', width: lw });
        drawSegment(ctx, engine, i1, i2, { color, width: lw, dashed: true });

        drawPoint(ctx, engine, e1, '#38bdf8', 'Ext1');
        drawPoint(ctx, engine, e2, '#38bdf8', 'Ext2');
        drawPoint(ctx, engine, i1, color, 'End1');
        drawPoint(ctx, engine, i2, color, 'End2');

        drawMeasurementBox(ctx, engine, m, midpoint(midpoint(e1, e2), midpoint(i1, i2)), {
          color,
          title: 'CTI'
        });
      }
    },

    /* ============================================================
       9. ARCO RADIAL MÁXIMO — ANTEBRAZO AP (SCHEMITSCH–RICHARDS)
       ============================================================ */
    {
      id: 'diaph_radial_bow',
      name: 'Arco Radial Máximo (Antebrazo)',
      shortName: 'Arco Rad.',
      fullName: 'Magnitud (mm) y localización (%) del arco radial máximo en antebrazo AP (Schemitsch–Richards)',
      icon: '↪️',
      pointsRequired: 3,
      requiresCalibration: true,
      pointLabels: ['Tub.', 'RD', 'Arco'],
      promptSteps: [
        'Paso 1/3: Marque la TUBEROSIDAD BICIPITAL del radio proximal en AP (Tub.).',
        'Paso 2/3: Marque el borde más CUBITAL del radio distal en la muñeca (RD).',
        'Paso 3/3: Marque el punto de MÁXIMO ARCO en la cortical medial/interósea del radio (Arco).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M24 44 C64 20 116 20 154 44" stroke="#64748b" stroke-width="2.4" fill="none"/>
          <line x1="24" y1="44" x2="154" y2="44" stroke="#38bdf8" stroke-width="1.7" stroke-dasharray="4 3"/>
          <line x1="102" y1="44" x2="102" y2="27" stroke="#f59e0b" stroke-width="2.5"/>
          <circle cx="24" cy="44" r="3" fill="#38bdf8"/><text x="14" y="60" fill="#38bdf8" font-size="8.5">Tub.</text>
          <circle cx="154" cy="44" r="3" fill="#38bdf8"/><text x="146" y="60" fill="#38bdf8" font-size="8.5">RD</text>
          <circle cx="102" cy="27" r="3.4" fill="#f59e0b"/><text x="90" y="18" fill="#f59e0b" font-size="8.5">Arco (~60%)</text>
        </svg>
      `,
      guideText: 'Esencial en fracturas diafisarias de radio/cúbito para preservar la pronosupinación. Normal en adulto: Magnitud ~12–18 mm (media ~15 mm) ubicada al 55%–65% (media ~60%) de la longitud radial. Una pérdida >1.5–2 mm vs. lado sano limita la rotación del antebrazo.',
      reference: 'Schemitsch EH, Richards RR. JBJS Am. 1992;74(7):1068–1078.',
      calculate(points, calibration) {
        const [tub, dr, bow] = points;
        const totalPx = distance(tub, dr);
        const perp = perpendicularDistance(bow, tub, dr);
        const magMm = calibration.pxToMm(perp.distance);

        const dir = normalize(dr.x - tub.x, dr.y - tub.y);
        const alongPx = (perp.projection.x - tub.x) * dir.x + (perp.projection.y - tub.y) * dir.y;
        const locPct = totalPx > 1e-4 ? clamp((alongPx / totalPx) * 100, 0, 100) : 0;

        const evalRes = evaluateClinicalRange(magMm, {
          min: 12,
          max: 18,
          ideal: 15,
          unit: ' mm',
          mildMargin: 3,
          normalLabel: '12–18 mm (media 15 mm) al 55%–65%',
          lowText: 'Aplanamiento del arco radial (<12 mm: riesgo de pérdida de pronosupinación)',
          highText: 'Arco radial aumentado (>18 mm: comparar con antebrazo contralateral)'
        });

        const locNote = locPct >= 55 && locPct <= 65
          ? `Localización normal (${locPct.toFixed(0)}%).`
          : `Localización desplazada (${locPct.toFixed(0)}%; normal 55%–65%).`;

        return {
          value: magMm,
          displayValue: `${magMm.toFixed(1)} mm (${locPct.toFixed(0)}%)`,
          normalText: evalRes.normalText,
          deficitText: `${locNote} ${evalRes.deficitText}`,
          status: evalRes.status,
          projection: perp.projection
        };
      },
      draw(ctx, engine, m) {
        const [tub, dr, bow] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.2;
        const proj = m.result.projection || projectPointOnLine(bow, tub, dr);

        drawSegment(ctx, engine, tub, dr, { color: '#38bdf8', width: Math.max(1.5, lw * 0.8), dashed: true });
        drawSegment(ctx, engine, proj, bow, { color, width: lw + 0.6 });

        drawPoint(ctx, engine, tub, '#38bdf8', 'Tub.');
        drawPoint(ctx, engine, dr, '#38bdf8', 'RD');
        drawPoint(ctx, engine, bow, color, 'Arco');

        drawMeasurementBox(ctx, engine, m, midpoint(proj, bow), {
          color,
          title: 'Arco Rad.'
        });
      }
    },

    /* ============================================================
       10. ARCO ANTERIOR FEMORAL / RADIO DE CURVATURA (ROC — LATERAL)
       ============================================================ */
    {
      id: 'diaph_anterior_bow',
      name: 'Arco Anterior Femoral / ROC (Lat)',
      shortName: 'ROC Fémur',
      fullName: 'Radio de curvatura anterior femoral (ROC en cm) y ángulo de arco en perfil (Egol)',
      icon: '🌙',
      pointsRequired: 3,
      requiresCalibration: true,
      pointLabels: ['Prox.', 'Ápex', 'Dist.'],
      promptSteps: [
        'Paso 1/3: Marque el centro del canal femoral PROXIMAL en perfil (subtrocantérico, Prox.).',
        'Paso 2/3: Marque el centro del canal femoral en el ÁPEX del arco anterior medio (Ápex).',
        'Paso 3/3: Marque el centro del canal femoral DISTAL en perfil (supracondíleo, Dist.).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M84 10 Q106 45 84 80" stroke="#f59e0b" stroke-width="2.4" fill="none"/>
          <line x1="84" y1="10" x2="84" y2="80" stroke="#38bdf8" stroke-width="1.5" stroke-dasharray="4 3"/>
          <line x1="84" y1="45" x2="95" y2="45" stroke="#10b981" stroke-width="2"/>
          <circle cx="84" cy="10" r="3" fill="#38bdf8"/><text x="48" y="13" fill="#38bdf8" font-size="8.5">Prox.</text>
          <circle cx="95" cy="45" r="3.4" fill="#f59e0b"/><text x="103" y="48" fill="#f59e0b" font-size="8.5">Ápex</text>
          <circle cx="84" cy="80" r="3" fill="#38bdf8"/><text x="48" y="83" fill="#38bdf8" font-size="8.5">Dist.</text>
        </svg>
      `,
      guideText: 'Calcula el radio de curvatura anterior del fémur (ROC) para evitar choque o perforación de la cortical anterior distal al elegir un clavo cefalomedular largo o femoral. Adulto normal: ~100–145 cm (media ~120 cm). Un ROC <95–100 cm indica fémur muy curvo (requiere clavo con menor radio / mayor curvatura).',
      reference: 'Egol KA, Chang EY, Cvitkovic J, Kummer FJ, Koval KJ. J Orthop Trauma. 2004;18(7):410–415.',
      calculate(points, calibration) {
        const [prox, mid, dist] = points;
        const a = distance(mid, dist);
        const b = distance(prox, dist);
        const c = distance(prox, mid);
        const area2 = Math.abs((mid.x - prox.x) * (dist.y - prox.y) - (mid.y - prox.y) * (dist.x - prox.x));
        const rPx = area2 > 1e-2 ? (a * b * c) / (2 * area2) : Infinity;
        const rMm = Number.isFinite(rPx) ? calibration.pxToMm(rPx) : Infinity;
        const rCm = rMm / 10;
        const bowDeg = 180 - angle3Points(prox, mid, dist);
        const perp = perpendicularDistance(mid, prox, dist);
        const sagittaMm = calibration.pxToMm(perp.distance);

        if (!Number.isFinite(rCm) || rCm > 400) {
          return {
            value: 400,
            displayValue: `Recto (${bowDeg.toFixed(1)}°)`,
            normalText: 'ROC 100–150 cm (media ~120 cm)',
            deficitText: `Curvatura mínima (flecha ${sagittaMm.toFixed(1)} mm) — compatible con clavo estándar.`,
            status: 'normal',
            projection: perp.projection
          };
        }

        let status = 'normal';
        let msg = `Curvatura fisiológica (flecha ${sagittaMm.toFixed(1)} mm; ángulo ${bowDeg.toFixed(1)}°).`;
        if (rCm < 90) {
          status = 'severe';
          msg = `Arco anterior muy pronunciado (ROC <90 cm · flecha ${sagittaMm.toFixed(1)} mm): alto riesgo de choque cortical anterior distal — preferir clavo curvo (R150–R180) y entrada cuidadosa.`;
        } else if (rCm < 100) {
          status = 'mild';
          msg = `Fémur moderadamente curvo (ROC 90–99 cm · flecha ${sagittaMm.toFixed(1)} mm): verificar radio de curvatura del clavo.`;
        } else if (rCm > 160) {
          status = 'normal';
          msg = `Fémur relativamente recto (ROC >160 cm · flecha ${sagittaMm.toFixed(1)} mm).`;
        }

        return {
          value: rCm,
          displayValue: `ROC ${rCm.toFixed(0)} cm (${bowDeg.toFixed(1)}°)`,
          normalText: 'ROC 100–150 cm (media ~120 cm)',
          deficitText: msg,
          status,
          projection: perp.projection
        };
      },
      draw(ctx, engine, m) {
        const [prox, mid, dist] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.2;
        const proj = m.result.projection || projectPointOnLine(mid, prox, dist);

        drawSegment(ctx, engine, prox, dist, { color: '#38bdf8', width: Math.max(1.4, lw * 0.75), dashed: true });
        drawSegment(ctx, engine, prox, mid, { color, width: lw });
        drawSegment(ctx, engine, mid, dist, { color, width: lw });
        drawSegment(ctx, engine, proj, mid, { color: '#10b981', width: Math.max(1.5, lw * 0.8), dashed: true });

        drawPoint(ctx, engine, prox, '#38bdf8', 'Prox.');
        drawPoint(ctx, engine, mid, color, 'Ápex');
        drawPoint(ctx, engine, dist, '#38bdf8', 'Dist.');

        drawMeasurementBox(ctx, engine, m, mid, {
          color,
          title: 'ROC Fémur'
        });
      }
    },

    /* ============================================================
       11. LLENADO DEL CANAL MEDULAR — CLAVO / ISTMO (%)
       ============================================================ */
    {
      id: 'diaph_canal_fill',
      name: 'Llenado Canal / Clavo (%)',
      shortName: 'Fill Canal',
      fullName: 'Porcentaje de ocupación / ajuste del clavo endomedular en el istmo (%)',
      icon: '🎯',
      pointsRequired: 4,
      requiresCalibration: false,
      pointLabels: ['CM1', 'CM2', 'Cl1', 'Cl2'],
      promptSteps: [
        'Paso 1/4: Marque la cortical ENDÓSTICA de un lado del canal en el istmo (CM1).',
        'Paso 2/4: Marque la cortical ENDÓSTICA opuesta en el istmo (CM2 — 100% canal).',
        'Paso 3/4: Marque un borde externo del CLAVO endomedular a ese mismo nivel (Cl1).',
        'Paso 4/4: Marque el borde opuesto del CLAVO endomedular (Cl2).'
      ],
      guideSvg: `
        <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M62 10 L62 80 M118 10 L118 80" stroke="#64748b" stroke-width="2.2"/>
          <rect x="74" y="10" width="32" height="70" stroke="#f59e0b" stroke-width="1.8" fill="rgba(245,158,11,0.12)"/>
          <line x1="62" y1="34" x2="118" y2="34" stroke="#38bdf8" stroke-width="2.2"/>
          <line x1="74" y1="56" x2="106" y2="56" stroke="#f59e0b" stroke-width="2.4"/>
          <circle cx="62" cy="34" r="3" fill="#38bdf8"/><text x="34" y="37" fill="#38bdf8" font-size="8">CM1</text>
          <circle cx="118" cy="34" r="3" fill="#38bdf8"/><text x="124" y="37" fill="#38bdf8" font-size="8">CM2</text>
          <circle cx="74" cy="56" r="3" fill="#f59e0b"/><text x="46" y="59" fill="#f59e0b" font-size="8">Cl1</text>
          <circle cx="106" cy="56" r="3" fill="#f59e0b"/><text x="112" y="59" fill="#f59e0b" font-size="8">Cl2</text>
        </svg>
      `,
      guideText: 'Cociente adimensional Diámetro Clavo / Diámetro Istmo (control post-op o con plantilla). Clavo rígido adulto: ajuste ístmico habitual 75%–92%. Enclavado elástico pediátrico (TEN/ESIN): ~40% por cada clavo (~80% combinado).',
      reference: 'Millar MJ et al. Injury. 2018; Lascombes P, Haumont T, Journeau P. J Pediatr Orthop. 2006;26(6):827–834.',
      calculate(points) {
        const [c1, c2, n1, n2] = points;
        const canalPx = distance(c1, c2);
        const nailPx = distance(n1, n2);
        const fillPct = canalPx > 1e-4 ? (nailPx / canalPx) * 100 : 0;

        let status = 'normal';
        let msg = 'Ajuste ístmico adecuado para clavo endomedular adulto (75%–95%).';
        if (fillPct > 98) {
          status = 'severe';
          msg = 'Ocupación >98%: ajuste excesivo — riesgo de atasco o fisura cortical durante inserción.';
        } else if (fillPct >= 35 && fillPct <= 45) {
          status = 'info';
          msg = 'Rango ~40% (óptimo para 1 clavo elástico pediátrico TEN; holgado si es clavo rígido único en adulto).';
        } else if (fillPct < 75) {
          status = 'mild';
          msg = 'Llenado <75%: menor estabilidad ístmica en clavo rígido adulto (dependerá más de los pernos de bloqueo).';
        }

        return {
          value: fillPct,
          displayValue: `${fillPct.toFixed(0)}%`,
          normalText: 'Adulto 75–95% · TEN pediátrico ~40% c/u',
          deficitText: msg,
          status
        };
      },
      draw(ctx, engine, m) {
        const [c1, c2, n1, n2] = m.points;
        const color = m.color || getStatusColor(m.result.status);
        const lw = m.lineWidth || 2.2;

        drawSegment(ctx, engine, c1, c2, { color: '#38bdf8', width: lw });
        drawSegment(ctx, engine, n1, n2, { color, width: lw + 0.4, dashed: true });

        drawPoint(ctx, engine, c1, '#38bdf8', 'CM1');
        drawPoint(ctx, engine, c2, '#38bdf8', 'CM2');
        drawPoint(ctx, engine, n1, color, 'Cl1');
        drawPoint(ctx, engine, n2, color, 'Cl2');

        drawMeasurementBox(ctx, engine, m, midpoint(n1, n2), {
          color,
          title: 'Fill Canal'
        });
      }
    }
  ]
};
