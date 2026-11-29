/**
 * TraumaPlan — Módulo Anatómico: Diáfisis de Huesos Largos (Fémur, Tibia, Húmero, Antebrazo)
 * Incluye: Angulación Diafisaria, Traslación Cortical (%), Acortamiento (mm),
 * Diámetro del Canal Medular / Istmo (mm), Longitud de Implante (mm) y Diastasis (mm).
 * Cálculos invariantes a lateralidad, cuadros abreviados y referencias bibliográficas.
 */

import {
  distance,
  midpoint,
  angleBetweenLines,
  lineIntersection,
  projectPointOnLine,
  distanceAlongAxis,
  evaluateClinicalRange,
  drawPoint,
  drawSegment,
  drawExtendedAxis,
  drawMeasurementBox,
  getStatusColor
} from '../core/geometry.js';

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
      guideText: 'Tolerancia típica: Tibia ≤5° coronal / ≤10° sagital; Fémur ≤5°–10°; Húmero hasta 20° anterior / 30° varo (manejo funcional).',
      reference: 'Sarmiento A et al. JBJS Am. 1995; Paley D. Principles of Deformity Correction, 2002; AO Principles of Fracture Management, 3rd ed.',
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
          highText: 'Angulación diafisaria (>5°–10° valorar corrección según hueso/plano)'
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

        // Marcar intersección (ápex de angulación) si cae cerca del foco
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
        'Paso 2/4: Marque la cortical opuesta del mismo fragmento (C2 — 100% del diámetro).',
        'Paso 3/4: Marque la cortical del fragmento proximal en el foco de fractura (T1).',
        'Paso 4/4: Marque la cortical HOMÓLOGA del fragmento distal en el foco (T2).'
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
      guideText: 'Expresa el desplazamiento lateral/AP como porcentaje del diámetro diafisario. Aceptable en general ≤50% (≥50% de contacto cortical). >100% = sin contacto (bayoneta).',
      reference: 'Court-Brown CM et al. Rockwood and Green’s Fractures in Adults, 8th ed.; Sarmiento A et al. JBJS Am. 1995.',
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
       3. ACORTAMIENTO / CABALGAMIENTO AXIAL (CALIBRADO mm)
       ============================================================ */
    {
      id: 'diaph_shortening',
      name: 'Acortamiento / Cabalgamiento (mm)',
      shortName: 'Acortam.',
      fullName: 'Acortamiento axial del foco a lo largo del eje diafisario (mm)',
      icon: '↕️',
      pointsRequired: 4,
      requiresCalibration: true,
      pointLabels: ['E1', 'E2', 'FP', 'FD'],
      promptSteps: [
        'Paso 1/4: Marque un punto proximal del eje diafisario de referencia (E1).',
        'Paso 2/4: Marque un punto distal del eje diafisario de referencia (E2).',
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
      guideText: 'Mide el solapamiento longitudinal proyectado sobre el eje óseo. En tibia/fémur adulto suele tolerarse ≤10 mm (en húmero hasta 20–30 mm).',
      reference: 'Winquist RA, Hansen ST Jr. JBJS Am. 1984; Sarmiento A et al. Clin Orthop Relat Res. 1995.',
      calculate(points, calibration) {
        const [e1, e2, fp, fd] = points;
        const proj = distanceAlongAxis(fd, fp, e1, e2);
        const mm = calibration.pxToMm(proj.distance);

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
      guideText: 'Mide el diámetro interno más estrecho del istmo en AP y Lateral (usar el menor). Guía el diámetro del clavo endomedular (sin fresar: istmo −1 a −1.5 mm; fresado: +1 a +1.5 mm sobre clavo).',
      reference: 'Browner BD et al. Skeletal Trauma, 6th ed.; Buckley RE, Moran CG. AO Principles of Fracture Management, 3rd ed., 2018.',
      calculate(points, calibration) {
        const [p1, p2] = points;
        const mm = calibration.getDistanceMm(p1, p2);
        const unreamedNail = Math.max(6, Math.floor(mm - 1));
        const reamedNail = Math.max(7, Math.round(mm));

        return {
          value: mm,
          displayValue: `${mm.toFixed(1)} mm`,
          normalText: 'Planificación de clavo endomedular',
          deficitText: `Ref. orientativa clavo: ~${unreamedNail} mm (sin fresar) / ${reamedNail}–${reamedNail + 1} mm (fresado). Verifique magnificación.`,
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
      guideText: 'Estima la longitud del implante en mm y cm. Para placas puente AO se recomienda una longitud de placa 2–3× la zona conminuta (densidad de tornillos ~0.4–0.5).',
      reference: 'Gautier E, Sommer C. Injury. 2003;34(Suppl 2):B63–B76; AO Principles of Fracture Management, 3rd ed., 2018.',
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
      guideText: 'En fracturas simples con fijación rígida la brecha debe ser <2 mm. Una diastasis >3–5 mm eleva significativamente el riesgo de retardo de consolidación o pseudoartrosis.',
      reference: 'Perren SM. JBJS Br. 2002;84(8):1093–1110; Claes LE et al. Clin Orthop Relat Res. 1998;(355 Suppl):S132–S147.',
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
    }
  ]
};
