/**
 * TraumaPlan — Arquitectura Anatómica de Tornillos y Bloqueos por Implante (screwConfig.js)
 * Define posiciones de orificios, trayectorias anatómicas reales, longitudes iniciales en mm
 * y rangos de ángulo variable para cada sistema de osteosíntesis:
 * - Placas: LCP Recta, LCP-T, LCP-L, DVR (Radio Distal), PHILOS (Húmero Prox.), LISS (Condilar)
 * - Clavos: Tibia (AP/Perfil), Femoral Estándar (120° TM->tm + transverso + distales), Cefalomedular
 * - Fijador Externo Monolateral (pines de Schanz individuales)
 *
 * Convención de ángulos en espacio local del implante (en mm, +y hacia distal/abajo):
 *   0° = derecha (+x) | 90° = abajo/distal (+y) | 180° = izquierda (-x) | 270° = arriba/proximal (-y)
 */

import { DEG, RAD } from '../core/geometry.js';

export const PLATE_SYSTEM_SPECS = [
  { system: 2.4, widthMm: 7.5, pitchMm: 8.5, holeR: 1.5, marginMm: 5.5, thicknessMm: 2.2, defaultShaftScrewMm: 16 },
  { system: 2.7, widthMm: 8.5, pitchMm: 9.5, holeR: 1.7, marginMm: 6.0, thicknessMm: 2.6, defaultShaftScrewMm: 18 },
  { system: 3.5, widthMm: 11.0, pitchMm: 13.0, holeR: 2.2, marginMm: 8.0, thicknessMm: 3.5, defaultShaftScrewMm: 26 },
  { system: 4.5, widthMm: 14.5, pitchMm: 17.0, holeR: 2.8, marginMm: 10.0, thicknessMm: 4.5, defaultShaftScrewMm: 36 }
];

export function getPlateSystemSpec(system) {
  return PLATE_SYSTEM_SPECS.find((s) => s.system === system) || PLATE_SYSTEM_SPECS[2];
}

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function normalizeAngleDiff(deg) {
  let d = ((deg + 180) % 360 + 360) % 360 - 180;
  return d;
}

/**
 * Genera el arreglo de tornillos/bloqueos anatómicos correspondientes al implante actual,
 * preservando los ajustes manuales previos (longitud, ángulo, activo/inactivo) por ID.
 */
export function buildImplantScrews(imp, dims, previousScrews = []) {
  const prevMap = new Map();
  (previousScrews || []).forEach((s) => prevMap.set(s.id, s));

  const mergePrev = (def) => {
    const prev = prevMap.get(def.id);
    if (!prev) return def;
    return {
      ...def,
      active: typeof prev.active === 'boolean' ? prev.active : def.active,
      lengthMm: typeof prev.lengthMm === 'number' ? clamp(prev.lengthMm, def.minLenMm, def.maxLenMm) : def.lengthMm,
      angleOffsetDeg:
        typeof prev.angleOffsetDeg === 'number'
          ? clamp(prev.angleOffsetDeg, -def.maxVarAngleDeg, def.maxVarAngleDeg)
          : def.angleOffsetDeg
    };
  };

  const screws = [];
  const L = dims.lengthMm;
  const halfL = L / 2;
  const spec = dims.spec || getPlateSystemSpec(imp.system || 3.5);

  /* ============================================================
     1. PLACA VOLAR DE RADIO DISTAL (DVR — ÁNGULO VARIABLE)
     ============================================================ */
  if (imp.type === 'plate_dvr') {
    const headH = dims.headHeightMm || 22;
    const halfT = spec.thicknessMm / 2;

    // Fila distal (soporte subcondral volar/central, justo proximal a línea watershed)
    // En perfil lateral, la placa se apoya en cortical volar (x=0) y los tornillos van a dorsal (-x = 180°)
    screws.push(
      mergePrev({
        id: 'dvr_dist_1',
        label: 'Fila Distal (Volar/Central)',
        role: 'subchondral',
        view: 'profile',
        originX: halfT,
        originY: -halfL + 4.5,
        baseAngleDeg: 175,
        angleOffsetDeg: 0,
        maxVarAngleDeg: 15,
        lengthMm: 18,
        minLenMm: 10,
        maxLenMm: 30,
        diameterMm: 2.4,
        active: true,
        color: '#38bdf8'
      }),
      mergePrev({
        id: 'dvr_dist_2',
        label: 'Fila Distal (Estiloides)',
        role: 'subchondral',
        view: 'profile',
        originX: halfT,
        originY: -halfL + 7.5,
        baseAngleDeg: 182,
        angleOffsetDeg: 0,
        maxVarAngleDeg: 20,
        lengthMm: 20,
        minLenMm: 10,
        maxLenMm: 32,
        diameterMm: 2.4,
        active: true,
        color: '#38bdf8'
      }),
      // Fila proximal (abanico ascendente hacia cortical subcondral dorsal — cruzado con fila distal)
      mergePrev({
        id: 'dvr_prox_1',
        label: 'Fila Proximal (Soporte Dorsal 1)',
        role: 'dorsal_support',
        view: 'profile',
        originX: halfT,
        originY: -halfL + 13.5,
        baseAngleDeg: 198,
        angleOffsetDeg: 0,
        maxVarAngleDeg: 20,
        lengthMm: 22,
        minLenMm: 10,
        maxLenMm: 34,
        diameterMm: 2.4,
        active: true,
        color: '#fbbf24'
      }),
      mergePrev({
        id: 'dvr_prox_2',
        label: 'Fila Proximal (Soporte Dorsal 2)',
        role: 'dorsal_support',
        view: 'profile',
        originX: halfT,
        originY: -halfL + 17.5,
        baseAngleDeg: 204,
        angleOffsetDeg: 0,
        maxVarAngleDeg: 20,
        lengthMm: 20,
        minLenMm: 10,
        maxLenMm: 34,
        diameterMm: 2.4,
        active: true,
        color: '#fbbf24'
      })
    );

    // Orificios diafisarios del radio (cortos, ~14 mm bicorticales)
    const startY = -halfL + headH + spec.marginMm;
    for (let i = 0; i < imp.holes; i++) {
      const y = startY + i * spec.pitchMm;
      if (y > halfL - 2) break;
      screws.push(
        mergePrev({
          id: `shaft_${i}`,
          label: `Diáfisis #${i + 1}`,
          role: 'shaft',
          view: 'profile',
          originX: halfT,
          originY: y,
          baseAngleDeg: 180,
          angleOffsetDeg: 0,
          maxVarAngleDeg: 12,
          lengthMm: 14,
          minLenMm: 8,
          maxLenMm: 30,
          diameterMm: 2.7,
          active: true,
          color: '#fde047'
        })
      );
    }
    return screws;
  }

  /* ============================================================
     2. PLACA PHILOS (HÚMERO PROXIMAL — ABANICO + CALCAR D/E)
     ============================================================ */
  if (imp.type === 'plate_philos') {
    const headH = dims.headHeightMm || 42;
    const halfT = spec.thicknessMm / 2;

    // Disposición real PHILOS en perfil lateral de la placa (= vista AP del hombro):
    // Filas A–C divergen/convergen en cabeza humeral; Filas D–E ascienden al calcar inferomedial.
    const philosRows = [
      { id: 'philos_A', label: 'Fila A (Cefálico Sup.)', y: -halfL + 8, ang: 174, len: 42, col: '#fbbf24' },
      { id: 'philos_B', label: 'Fila B (Cefálico Central)', y: -halfL + 15.5, ang: 180, len: 46, col: '#fbbf24' },
      { id: 'philos_C', label: 'Fila C (Cefálico Diverg.)', y: -halfL + 23, ang: 186, len: 46, col: '#fbbf24' },
      { id: 'philos_D', label: 'Fila D (Calcar Medial 1)', y: -halfL + 30.5, ang: 202, len: 48, col: '#34d399' },
      { id: 'philos_E', label: 'Fila E (Calcar Medial 2)', y: -halfL + 37.5, ang: 212, len: 46, col: '#34d399' }
    ];

    philosRows.forEach((row) => {
      screws.push(
        mergePrev({
          id: row.id,
          label: row.label,
          role: 'head',
          view: 'profile',
          originX: halfT,
          originY: row.y,
          baseAngleDeg: row.ang,
          angleOffsetDeg: 0,
          maxVarAngleDeg: 15,
          lengthMm: row.len,
          minLenMm: 22,
          maxLenMm: 65,
          diameterMm: 3.5,
          active: true,
          color: row.col
        })
      );
    });

    const startY = -halfL + headH + spec.marginMm;
    for (let i = 0; i < imp.holes; i++) {
      const y = startY + i * spec.pitchMm;
      if (y > halfL - 2) break;
      screws.push(
        mergePrev({
          id: `shaft_${i}`,
          label: `Diáfisis #${i + 1}`,
          role: 'shaft',
          view: 'profile',
          originX: halfT,
          originY: y,
          baseAngleDeg: 180,
          angleOffsetDeg: 0,
          maxVarAngleDeg: 12,
          lengthMm: 28,
          minLenMm: 14,
          maxLenMm: 50,
          diameterMm: 3.5,
          active: true,
          color: '#fde047'
        })
      );
    }
    return screws;
  }

  /* ============================================================
     3. PLACA CONDILAR / LISS (FÉMUR DISTAL / TIBIA PROXIMAL)
     ============================================================ */
  if (imp.type === 'plate_liss') {
    const headH = dims.headHeightMm || 48;
    const halfT = spec.thicknessMm / 2;

    // Tornillos condilares paralelos a la línea articular + leve convergencia metafisaria
    const condylarRows = [
      { id: 'liss_A', label: 'Condilar A (Articular)', y: -halfL + 10, ang: 180, len: 68, col: '#38bdf8' },
      { id: 'liss_B', label: 'Condilar B (Subcondral)', y: -halfL + 19, ang: 178, len: 72, col: '#38bdf8' },
      { id: 'liss_C', label: 'Condilar C (Central)', y: -halfL + 29, ang: 184, len: 66, col: '#fbbf24' },
      { id: 'liss_D', label: 'Condilar D (Metafisario)', y: -halfL + 39, ang: 190, len: 56, col: '#fbbf24' }
    ];

    condylarRows.forEach((row) => {
      screws.push(
        mergePrev({
          id: row.id,
          label: row.label,
          role: 'head',
          view: 'profile',
          originX: halfT,
          originY: row.y,
          baseAngleDeg: row.ang,
          angleOffsetDeg: 0,
          maxVarAngleDeg: 15,
          lengthMm: row.len,
          minLenMm: 26,
          maxLenMm: 95,
          diameterMm: 5.0,
          active: true,
          color: row.col
        })
      );
    });

    const startY = -halfL + headH + spec.marginMm;
    const midIdx = Math.floor(imp.holes / 2);
    for (let i = 0; i < imp.holes; i++) {
      const y = startY + i * spec.pitchMm;
      if (y > halfL - 2) break;
      screws.push(
        mergePrev({
          id: `shaft_${i}`,
          label: `Diáfisis #${i + 1}`,
          role: 'shaft',
          view: 'profile',
          originX: halfT,
          originY: y,
          baseAngleDeg: 180,
          angleOffsetDeg: 0,
          maxVarAngleDeg: 12,
          lengthMm: 34,
          minLenMm: 16,
          maxLenMm: 65,
          diameterMm: 5.0,
          active: !(imp.holes >= 6 && i === midIdx),
          color: '#fde047'
        })
      );
    }
    return screws;
  }

  /* ============================================================
     4. PLACAS LCP RECTA, EN T Y EN L
     ============================================================ */
  if (imp.type === 'lcp_straight' || imp.type === 'lcp_t' || imp.type === 'lcp_l') {
    const hasHead = imp.type !== 'lcp_straight';
    const headH = hasHead ? (dims.headHeightMm || spec.widthMm * 1.15) : 0;
    const halfT = spec.thicknessMm / 2;

    if (hasHead) {
      const headLen = Math.round(spec.defaultShaftScrewMm * 1.15);
      screws.push(
        mergePrev({
          id: 'head_1',
          label: 'Cabeza Proximal 1',
          role: 'head',
          view: 'profile',
          originX: halfT,
          originY: -halfL + headH * 0.35,
          baseAngleDeg: 175,
          angleOffsetDeg: 0,
          maxVarAngleDeg: 15,
          lengthMm: headLen,
          minLenMm: 10,
          maxLenMm: 75,
          diameterMm: spec.system,
          active: true,
          color: '#38bdf8'
        }),
        mergePrev({
          id: 'head_2',
          label: 'Cabeza Proximal 2',
          role: 'head',
          view: 'profile',
          originX: halfT,
          originY: -halfL + headH * 0.72,
          baseAngleDeg: 186,
          angleOffsetDeg: 0,
          maxVarAngleDeg: 15,
          lengthMm: headLen,
          minLenMm: 10,
          maxLenMm: 75,
          diameterMm: spec.system,
          active: true,
          color: '#38bdf8'
        })
      );
    }

    const startY = -halfL + (hasHead ? headH + spec.marginMm : spec.marginMm);
    const midIdx = Math.floor(imp.holes / 2);
    for (let i = 0; i < imp.holes; i++) {
      const y = startY + i * spec.pitchMm;
      if (y > halfL - 2) break;
      screws.push(
        mergePrev({
          id: `shaft_${i}`,
          label: `Orificio #${i + 1}`,
          role: 'shaft',
          view: 'profile',
          originX: halfT,
          originY: y,
          baseAngleDeg: 180,
          angleOffsetDeg: 0,
          maxVarAngleDeg: 15,
          lengthMm: spec.defaultShaftScrewMm,
          minLenMm: 8,
          maxLenMm: 80,
          diameterMm: spec.system,
          active: !(imp.holes >= 6 && i === midIdx),
          color: '#fbbf24'
        })
      );
    }
    return screws;
  }

  /* ============================================================
     5. CLAVO FEMORAL ESTÁNDAR (EXPERT LFN — PROXIMAL 120° + TRANSV. + DISTAL)
     ============================================================ */
  if (imp.type === 'nail_femur_std') {
    const d = imp.diameterMm || 11;
    const boltD = Math.max(4.5, d * 0.44);
    const proxLatX = -Math.max(16, d * 1.45);
    const distLatX = -Math.max(20, d * 1.9);

    // 1. Bloqueo proximal oblicuo 120° anterógrado: Trocánter mayor (-x, -y) -> Trocánter menor (+x, +y)
    // Ángulo +30° en canvas (+x derecha, +y abajo) = exactamente 120° respecto al eje proximal del clavo
    screws.push(
      mergePrev({
        id: 'fem_prox_oblique120',
        label: 'Prox. 120° (Troc. Mayor → Menor)',
        role: 'prox_oblique',
        view: 'front',
        originX: proxLatX,
        originY: -halfL + Math.min(28, L * 0.09),
        baseAngleDeg: 30,
        angleOffsetDeg: 0,
        maxVarAngleDeg: 5,
        lengthMm: 56,
        minLenMm: 30,
        maxLenMm: 95,
        diameterMm: boltD,
        active: true,
        color: '#34d399'
      }),
      // 2. Bloqueo proximal transverso (estático/dinámico): Cortical lateral -> Trocánter menor
      mergePrev({
        id: 'fem_prox_trans',
        label: 'Prox. Transverso (Cort. Lat. → Troc. Menor)',
        role: 'prox_trans',
        view: 'front',
        originX: proxLatX,
        originY: -halfL + Math.min(54, L * 0.16),
        baseAngleDeg: 0,
        angleOffsetDeg: 0,
        maxVarAngleDeg: 3,
        lengthMm: 46,
        minLenMm: 26,
        maxLenMm: 85,
        diameterMm: boltD,
        active: true,
        color: '#fbbf24'
      }),
      // 3. Bloqueo distal ML superior (Lateromedial)
      mergePrev({
        id: 'fem_dist_ml1',
        label: 'Distal ML 1 (Transverso)',
        role: 'dist_ml',
        view: 'front',
        originX: distLatX,
        originY: halfL - Math.min(48, L * 0.14),
        baseAngleDeg: 0,
        angleOffsetDeg: 0,
        maxVarAngleDeg: 3,
        lengthMm: 48,
        minLenMm: 24,
        maxLenMm: 85,
        diameterMm: boltD,
        active: true,
        color: '#38bdf8'
      }),
      // 4. Bloqueo distal ML inferior (Lateromedial)
      mergePrev({
        id: 'fem_dist_ml2',
        label: 'Distal ML 2 (Transverso)',
        role: 'dist_ml',
        view: 'front',
        originX: distLatX,
        originY: halfL - Math.min(24, L * 0.075),
        baseAngleDeg: 0,
        angleOffsetDeg: 0,
        maxVarAngleDeg: 3,
        lengthMm: 44,
        minLenMm: 24,
        maxLenMm: 85,
        diameterMm: boltD,
        active: true,
        color: '#38bdf8'
      }),
      // 5. Bloqueo distal oblicuo / AP (se despliega en Perfil lateral)
      mergePrev({
        id: 'fem_dist_ap',
        label: 'Distal AP / Oblicuo (Perfil)',
        role: 'dist_ap',
        view: 'profile',
        originX: distLatX,
        originY: halfL - Math.min(36, L * 0.11),
        baseAngleDeg: 0,
        angleOffsetDeg: 0,
        maxVarAngleDeg: 5,
        lengthMm: 44,
        minLenMm: 24,
        maxLenMm: 80,
        diameterMm: boltD,
        active: true,
        color: '#f59e0b'
      })
    );
    return screws;
  }

  /* ============================================================
     6. CLAVO CEFALOMEDULAR (3ª/4ª GEN — 1 O 2 CEFÁLICOS + DISTAL)
     ============================================================ */
  if (imp.type === 'nail_cephalomedullary') {
    const d = imp.diameterMm || 11;
    const boltD = Math.max(4.5, d * 0.44);
    const cephCount = imp.cephalicCount === 2 ? 2 : 1;
    const latX = -Math.max(18, d * 1.65);

    if (cephCount === 1) {
      screws.push(
        mergePrev({
          id: 'ceph_main',
          label: 'Tornillo / Lámina Cefálica (130°)',
          role: 'cephalic',
          view: 'front',
          originX: latX,
          originY: -halfL + 42,
          baseAngleDeg: -40, // +x medial, -y superior (130° cervicodiafisario)
          angleOffsetDeg: 0,
          maxVarAngleDeg: 6,
          lengthMm: 95,
          minLenMm: 65,
          maxLenMm: 130,
          diameterMm: 10.5,
          active: true,
          color: '#fbbf24'
        })
      );
    } else {
      screws.push(
        mergePrev({
          id: 'ceph_antirot',
          label: 'Cefálico Superior (Antirrotacional)',
          role: 'cephalic',
          view: 'front',
          originX: latX,
          originY: -halfL + 29,
          baseAngleDeg: -40,
          angleOffsetDeg: 0,
          maxVarAngleDeg: 6,
          lengthMm: 85,
          minLenMm: 60,
          maxLenMm: 125,
          diameterMm: 6.5,
          active: true,
          color: '#fde047'
        }),
        mergePrev({
          id: 'ceph_main',
          label: 'Cefálico Inferior (Principal)',
          role: 'cephalic',
          view: 'front',
          originX: latX,
          originY: -halfL + 47,
          baseAngleDeg: -40,
          angleOffsetDeg: 0,
          maxVarAngleDeg: 6,
          lengthMm: 95,
          minLenMm: 65,
          maxLenMm: 130,
          diameterMm: 8.5,
          active: true,
          color: '#fbbf24'
        })
      );
    }

    // Bloqueo distal estático/dinámico
    screws.push(
      mergePrev({
        id: 'ceph_dist_1',
        label: 'Bloqueo Distal ML',
        role: 'dist_ml',
        view: 'front',
        originX: -Math.max(18, d * 1.7),
        originY: halfL - Math.min(34, L * 0.14),
        baseAngleDeg: 0,
        angleOffsetDeg: 0,
        maxVarAngleDeg: 3,
        lengthMm: 38,
        minLenMm: 22,
        maxLenMm: 75,
        diameterMm: boltD,
        active: true,
        color: '#38bdf8'
      })
    );
    return screws;
  }

  /* ============================================================
     7. CLAVO DE TIBIA (PROXIMAL OBLICUO/ML + DISTAL ML/AP)
     ============================================================ */
  if (imp.type === 'nail_tibia') {
    const d = imp.diameterMm || 10;
    const boltD = Math.max(4.0, d * 0.42);
    const latX = -Math.max(18, d * 1.8);

    screws.push(
      mergePrev({
        id: 'tib_prox_obl',
        label: 'Proximal Oblicuo',
        role: 'prox_oblique',
        view: 'front',
        originX: latX,
        originY: -halfL + Math.min(30, L * 0.1),
        baseAngleDeg: 18,
        angleOffsetDeg: 0,
        maxVarAngleDeg: 10,
        lengthMm: 46,
        minLenMm: 24,
        maxLenMm: 80,
        diameterMm: boltD,
        active: true,
        color: '#34d399'
      }),
      mergePrev({
        id: 'tib_prox_ml',
        label: 'Proximal Transverso ML',
        role: 'prox_trans',
        view: 'front',
        originX: latX,
        originY: -halfL + Math.min(54, L * 0.17),
        baseAngleDeg: 0,
        angleOffsetDeg: 0,
        maxVarAngleDeg: 5,
        lengthMm: 42,
        minLenMm: 22,
        maxLenMm: 75,
        diameterMm: boltD,
        active: true,
        color: '#fbbf24'
      }),
      mergePrev({
        id: 'tib_dist_ml1',
        label: 'Distal ML 1',
        role: 'dist_ml',
        view: 'front',
        originX: -Math.max(16, d * 1.65),
        originY: halfL - Math.min(44, L * 0.14),
        baseAngleDeg: 0,
        angleOffsetDeg: 0,
        maxVarAngleDeg: 3,
        lengthMm: 36,
        minLenMm: 20,
        maxLenMm: 70,
        diameterMm: boltD,
        active: true,
        color: '#38bdf8'
      }),
      mergePrev({
        id: 'tib_dist_ml2',
        label: 'Distal ML 2',
        role: 'dist_ml',
        view: 'front',
        originX: -Math.max(16, d * 1.65),
        originY: halfL - Math.min(22, L * 0.075),
        baseAngleDeg: 0,
        angleOffsetDeg: 0,
        maxVarAngleDeg: 3,
        lengthMm: 34,
        minLenMm: 20,
        maxLenMm: 70,
        diameterMm: boltD,
        active: true,
        color: '#38bdf8'
      }),
      mergePrev({
        id: 'tib_dist_ap',
        label: 'Distal AP (Perfil)',
        role: 'dist_ap',
        view: 'profile',
        originX: -Math.max(16, d * 1.65),
        originY: halfL - Math.min(33, L * 0.11),
        baseAngleDeg: 0,
        angleOffsetDeg: 0,
        maxVarAngleDeg: 5,
        lengthMm: 34,
        minLenMm: 20,
        maxLenMm: 65,
        diameterMm: boltD,
        active: true,
        color: '#f59e0b'
      })
    );
    return screws;
  }

  /* ============================================================
     8. FIJADOR EXTERNO MONOLATERAL (PINES DE SCHANZ INDIVIDUALES)
     ============================================================ */
  if (imp.type === 'ext_fixator') {
    const pinCount = imp.pinCount || 4;
    const pinD = imp.pinDiameterMm || 5.0;
    const halfPins = Math.floor(pinCount / 2);
    const ys = [];
    const gap = Math.min(24, (L * 0.32) / Math.max(1, halfPins));

    for (let i = 0; i < halfPins; i++) {
      ys.push(-halfL + 22 + i * gap);
    }
    const rem = pinCount - halfPins;
    for (let i = 0; i < rem; i++) {
      ys.push(halfL - 22 - (rem - 1 - i) * gap);
    }

    const barX = -28;
    const barHalf = 5.5;
    ys.forEach((py, idx) => {
      screws.push(
        mergePrev({
          id: `pin_${idx}`,
          label: `Pin Schanz #${idx + 1}`,
          role: 'schanz_pin',
          view: 'front',
          originX: barX + barHalf,
          originY: py,
          baseAngleDeg: 0,
          angleOffsetDeg: 0,
          maxVarAngleDeg: 10,
          lengthMm: 68,
          minLenMm: 30,
          maxLenMm: 140,
          diameterMm: pinD,
          active: true,
          color: '#6ee7b7'
        })
      );
    });
    return screws;
  }

  return screws;
}

/**
 * Calcula las coordenadas locales (mm) de inicio y punta de un tornillo.
 */
export function getScrewEndpointsLocal(screw) {
  const rad = (screw.baseAngleDeg + (screw.angleOffsetDeg || 0)) * RAD;
  return {
    start: { x: screw.originX, y: screw.originY },
    tip: {
      x: screw.originX + Math.cos(rad) * screw.lengthMm,
      y: screw.originY + Math.sin(rad) * screw.lengthMm
    },
    angleRad: rad
  };
}

/**
 * Actualiza longitud (mm) y ángulo variable de un tornillo al arrastrar su punta en coordenadas locales (mm).
 */
export function updateScrewFromTipLocal(screw, tipLocalMm) {
  const dx = tipLocalMm.x - screw.originX;
  const dy = tipLocalMm.y - screw.originY;
  const rawLen = Math.hypot(dx, dy);

  // Redondeo quirúrgico a pasos de 1 mm dentro de límites reales
  screw.lengthMm = clamp(Math.round(rawLen), screw.minLenMm, screw.maxLenMm);

  if (rawLen > 4 && screw.maxVarAngleDeg > 0) {
    const rawAngleDeg = Math.atan2(dy, dx) * DEG;
    const delta = normalizeAngleDiff(rawAngleDeg - screw.baseAngleDeg);
    screw.angleOffsetDeg = clamp(delta, -screw.maxVarAngleDeg, screw.maxVarAngleDeg);
  }
}

/**
 * Indica si un tornillo se despliega longitudinalmente en la vista actual (o se ve de punta/axial).
 */
export function isScrewVisibleInView(screw, viewMode) {
  return screw.view === viewMode;
}
