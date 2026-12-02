/**
 * TraumaPlan — Arquitectura Anatómica de Tornillos y Bloqueos por Implante (screwConfig.js)
 * Define posiciones de orificios, trayectorias anatómicas reales, longitudes iniciales en mm,
 * tipo de fijación individual (Bloqueado vs. Cortical), color propio por tornillo
 * y rangos de ángulo variable para cada sistema de osteosíntesis.
 *
 * Convención de ángulos en espacio local del implante (en mm, +y hacia distal/abajo):
 *   0° = derecha (+x) | 90° = abajo/distal (+y) | 180° = izquierda (-x) | 270° = arriba/proximal (-y)
 */

import { DEG, RAD } from '../core/geometry.js';
import { SPECIAL_IMPLANT_TYPES, buildSpecialImplantScrews } from './specialImplants.js';

export const SURGICAL_HIGH_CONTRAST_COLORS = [
  '#00e5ff', // Cian eléctrico
  '#22ff66', // Verde neón
  '#ffee00', // Amarillo flúor
  '#ff6a00', // Naranja vivo
  '#ff2a85', // Magenta quirúrgico
  '#ff3b3b', // Rojo coral
  '#a855f7', // Violeta brillante
  '#ffffff'  // Blanco puro
];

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
  return ((deg + 180) % 360 + 360) % 360 - 180;
}

/**
 * Devuelve el rango angular efectivo permitido para un tornillo.
 * Los tornillos corticales en placas permiten angulación libre (±25°) para reducción/compresión.
 */
export function getScrewMaxAngleDeg(screw) {
  if (!screw) return 0;
  const base = Number(screw.maxVarAngleDeg || 0);
  if (screw.lockType === 'cortical' && screw.supportsLockToggle) {
    return Math.max(25, base);
  }
  return base;
}

/**
 * Aplica patrones AO rápidos de distribución de tornillos sobre el arreglo del implante:
 * - 'all': activa todos los orificios
 * - 'none': vacía todos los orificios
 * - 'bridge': deja libres los orificios centrales (longitud de trabajo sobre foco de fractura)
 * - 'alternating': alterna tornillos en la diáfisis manteniendo cabeza y extremos fijos
 */
export function applyScrewPreset(screws, preset) {
  if (!Array.isArray(screws) || screws.length === 0) return;

  if (preset === 'all') {
    screws.forEach((s) => { s.active = true; });
    return;
  }

  if (preset === 'none') {
    screws.forEach((s) => { s.active = false; });
    return;
  }

  const shaftScrews = screws.filter((s) => s.role === 'shaft');
  const targetList = shaftScrews.length >= 3 ? shaftScrews : screws;
  const n = targetList.length;

  if (preset === 'bridge') {
    screws.forEach((s) => { s.active = true; });
    if (n >= 4) {
      const gapCount = n >= 9 ? 3 : n >= 6 ? 2 : 1;
      const start = Math.floor((n - gapCount) / 2);
      for (let i = start; i < start + gapCount; i++) {
        targetList[i].active = false;
      }
    }
    return;
  }

  if (preset === 'alternating') {
    screws.forEach((s) => { s.active = true; });
    targetList.forEach((s, idx) => {
      if (idx === 0 || idx === n - 1) s.active = true;
      else s.active = idx % 2 === 0;
    });
  }
}

/**
 * Genera el arreglo de tornillos/bloqueos anatómicos correspondientes al implante actual,
 * preservando los ajustes manuales previos (longitud, ángulo, activo, color y bloqueado/cortical) por ID.
 */
export function buildImplantScrews(imp, dims, previousScrews = []) {
  const prevMap = new Map();
  (previousScrews || []).forEach((s) => prevMap.set(s.id, s));

  if (SPECIAL_IMPLANT_TYPES.has(imp.type)) {
    const specialScrews = buildSpecialImplantScrews(imp, dims, prevMap) || [];
    const isPlateSpecial =
      imp.type === 'plate_clavicle' || imp.type === 'plate_hook' || imp.type === 'plate_dhs';

    return specialScrews.map((s, idx) => {
      const prev = prevMap.get(s.id);
      const isLag = s.role === 'lag_screw' || s.role === 'sliding' || s.role === 'dhs_lag';
      const supportsToggle =
        typeof s.supportsLockToggle === 'boolean' ? s.supportsLockToggle : (isPlateSpecial && !isLag);
      const defaultLock = isLag ? 'cortical' : 'locking';
      const lockType =
        prev?.lockType === 'cortical' || prev?.lockType === 'locking'
          ? prev.lockType
          : (s.lockType || defaultLock);
      const customColor = Boolean(prev?.customColor);
      const color = customColor && prev?.color ? prev.color : (s.color || '#ffee00');
      const merged = {
        ...s,
        shortLabel: s.shortLabel || String(idx + 1),
        lockType,
        supportsLockToggle: supportsToggle,
        color,
        customColor
      };
      const maxAng = getScrewMaxAngleDeg(merged);
      if (typeof prev?.angleOffsetDeg === 'number') {
        merged.angleOffsetDeg = clamp(prev.angleOffsetDeg, -maxAng, maxAng);
      }
      return merged;
    });
  }

  const mergePrev = (def) => {
    const base = {
      lockType: 'locking',
      supportsLockToggle: false,
      customColor: false,
      ...def
    };
    const prev = prevMap.get(base.id);
    if (!prev) return base;

    const lockType =
      base.supportsLockToggle && (prev.lockType === 'cortical' || prev.lockType === 'locking')
        ? prev.lockType
        : base.lockType;
    const merged = {
      ...base,
      active: typeof prev.active === 'boolean' ? prev.active : base.active,
      lengthMm: typeof prev.lengthMm === 'number' ? clamp(prev.lengthMm, base.minLenMm, base.maxLenMm) : base.lengthMm,
      lockType,
      customColor: Boolean(prev.customColor),
      color: prev.customColor && prev.color ? prev.color : base.color
    };
    const maxAng = getScrewMaxAngleDeg(merged);
    merged.angleOffsetDeg =
      typeof prev.angleOffsetDeg === 'number'
        ? clamp(prev.angleOffsetDeg, -maxAng, maxAng)
        : base.angleOffsetDeg;
    return merged;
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

    screws.push(
      mergePrev({
        id: 'dvr_dist_1',
        shortLabel: 'D1',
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
        lockType: 'locking',
        supportsLockToggle: true,
        color: '#00e5ff'
      }),
      mergePrev({
        id: 'dvr_dist_2',
        shortLabel: 'D2',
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
        lockType: 'locking',
        supportsLockToggle: true,
        color: '#00e5ff'
      }),
      mergePrev({
        id: 'dvr_prox_1',
        shortLabel: 'P1',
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
        lockType: 'locking',
        supportsLockToggle: true,
        color: '#ffee00'
      }),
      mergePrev({
        id: 'dvr_prox_2',
        shortLabel: 'P2',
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
        lockType: 'locking',
        supportsLockToggle: true,
        color: '#ffee00'
      })
    );

    const startY = -halfL + headH + spec.marginMm;
    for (let i = 0; i < imp.holes; i++) {
      const y = startY + i * spec.pitchMm;
      if (y > halfL - 2) break;
      screws.push(
        mergePrev({
          id: `shaft_${i}`,
          shortLabel: `${i + 1}`,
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
          lockType: i === 0 ? 'cortical' : 'locking',
          supportsLockToggle: true,
          color: i === 0 ? '#ff6a00' : '#ffee00'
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

    const philosRows = [
      { id: 'philos_A', shortLabel: 'A', label: 'Fila A (Cefálico Sup.)', y: -halfL + 8, ang: 174, len: 42, col: '#ffee00' },
      { id: 'philos_B', shortLabel: 'B', label: 'Fila B (Cefálico Central)', y: -halfL + 15.5, ang: 180, len: 46, col: '#ffee00' },
      { id: 'philos_C', shortLabel: 'C', label: 'Fila C (Cefálico Diverg.)', y: -halfL + 23, ang: 186, len: 46, col: '#ffee00' },
      { id: 'philos_D', shortLabel: 'D', label: 'Fila D (Calcar Medial 1)', y: -halfL + 30.5, ang: 202, len: 48, col: '#22ff66' },
      { id: 'philos_E', shortLabel: 'E', label: 'Fila E (Calcar Medial 2)', y: -halfL + 37.5, ang: 212, len: 46, col: '#22ff66' }
    ];

    philosRows.forEach((row) => {
      screws.push(
        mergePrev({
          id: row.id,
          shortLabel: row.shortLabel,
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
          lockType: 'locking',
          supportsLockToggle: true,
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
          shortLabel: `${i + 1}`,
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
          lockType: 'locking',
          supportsLockToggle: true,
          color: '#ffee00'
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

    const condylarRows = [
      { id: 'liss_A', shortLabel: 'A', label: 'Condilar A (Articular)', y: -halfL + 10, ang: 180, len: 68, col: '#00e5ff' },
      { id: 'liss_B', shortLabel: 'B', label: 'Condilar B (Subcondral)', y: -halfL + 19, ang: 178, len: 72, col: '#00e5ff' },
      { id: 'liss_C', shortLabel: 'C', label: 'Condilar C (Central)', y: -halfL + 29, ang: 184, len: 66, col: '#ffee00' },
      { id: 'liss_D', shortLabel: 'D', label: 'Condilar D (Metafisario)', y: -halfL + 39, ang: 190, len: 56, col: '#ffee00' }
    ];

    condylarRows.forEach((row) => {
      screws.push(
        mergePrev({
          id: row.id,
          shortLabel: row.shortLabel,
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
          lockType: 'locking',
          supportsLockToggle: true,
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
          shortLabel: `${i + 1}`,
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
          lockType: 'locking',
          supportsLockToggle: true,
          color: '#ffee00'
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
          shortLabel: 'C1',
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
          lockType: 'locking',
          supportsLockToggle: true,
          color: '#00e5ff'
        }),
        mergePrev({
          id: 'head_2',
          shortLabel: 'C2',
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
          lockType: 'locking',
          supportsLockToggle: true,
          color: '#00e5ff'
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
          shortLabel: `${i + 1}`,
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
          lockType: 'locking',
          supportsLockToggle: true,
          color: '#ffee00'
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

    screws.push(
      mergePrev({
        id: 'fem_prox_oblique120',
        shortLabel: 'P1',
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
        color: '#22ff66'
      }),
      mergePrev({
        id: 'fem_prox_trans',
        shortLabel: 'P2',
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
        color: '#ffee00'
      }),
      mergePrev({
        id: 'fem_dist_ml1',
        shortLabel: 'D1',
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
        color: '#00e5ff'
      }),
      mergePrev({
        id: 'fem_dist_ml2',
        shortLabel: 'D2',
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
        color: '#00e5ff'
      }),
      mergePrev({
        id: 'fem_dist_ap',
        shortLabel: 'AP',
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
        color: '#ff6a00'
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
          shortLabel: 'C1',
          label: 'Tornillo / Lámina Cefálica (130°)',
          role: 'cephalic',
          view: 'front',
          originX: latX,
          originY: -halfL + 42,
          baseAngleDeg: -40,
          angleOffsetDeg: 0,
          maxVarAngleDeg: 6,
          lengthMm: 95,
          minLenMm: 65,
          maxLenMm: 130,
          diameterMm: 10.5,
          active: true,
          color: '#ffee00'
        })
      );
    } else {
      screws.push(
        mergePrev({
          id: 'ceph_antirot',
          shortLabel: 'C1',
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
          color: '#22ff66'
        }),
        mergePrev({
          id: 'ceph_main',
          shortLabel: 'C2',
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
          color: '#ffee00'
        })
      );
    }

    screws.push(
      mergePrev({
        id: 'ceph_dist_1',
        shortLabel: 'D1',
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
        color: '#00e5ff'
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
        shortLabel: 'P1',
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
        color: '#22ff66'
      }),
      mergePrev({
        id: 'tib_prox_ml',
        shortLabel: 'P2',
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
        color: '#ffee00'
      }),
      mergePrev({
        id: 'tib_dist_ml1',
        shortLabel: 'D1',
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
        color: '#00e5ff'
      }),
      mergePrev({
        id: 'tib_dist_ml2',
        shortLabel: 'D2',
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
        color: '#00e5ff'
      }),
      mergePrev({
        id: 'tib_dist_ap',
        shortLabel: 'AP',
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
        color: '#ff6a00'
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
          shortLabel: `${idx + 1}`,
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
          color: '#22ff66'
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

  screw.lengthMm = clamp(Math.round(rawLen), screw.minLenMm, screw.maxLenMm);

  const maxAng = getScrewMaxAngleDeg(screw);
  if (rawLen > 4 && maxAng > 0) {
    const rawAngleDeg = Math.atan2(dy, dx) * DEG;
    const delta = normalizeAngleDiff(rawAngleDeg - screw.baseAngleDeg);
    screw.angleOffsetDeg = clamp(delta, -maxAng, maxAng);
  }
}

/**
 * Indica si un tornillo se despliega longitudinalmente en la vista actual (o se ve de punta/axial).
 */
export function isScrewVisibleInView(screw, viewMode) {
  return screw.view === viewMode;
}
