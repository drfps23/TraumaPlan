/**
 * TraumaPlan — Implantes Especializados de Osteosíntesis (specialtyTraumaImplants.js)
 * Módulo extensible acoplado a advancedTraumaImplants.js (arquitectura modular sin ciclos).
 *
 * Fase 1:
 *  - Agujas de Kirschner libres (Ø1.2–2.5 mm · Punta Trocar Lisa / Roscada · Cola doblada)
 *  - Sistema de Botón Cortical / Suspensión (Sindesmosis TightRope / AC Dog Bone · 1–2 haces)
 *  - Placa de Osteotomía HTO / DFO (TomoFix Tibia Medial / Fémur Distal · puente sólido)
 *  - FNS 130° (Cuello Femoral) · Placa Fémur Proximal (PFLCP) · Sistema DCS 95°
 */

import { hexToRgba } from '../arthroplasty/prosthesisPrimitives.js';

const RAD_PER_DEG = Math.PI / 180;
const clamp = (val, min, max) => Math.max(min, Math.min(max, val));

const BASE_VISUAL = {
  viewMode: 'front',
  lowProfile: true,
  color: '#00e5ff',
  lineWidth: 1.9,
  sizeScale: 1.0,
  widthScale: 1.0,
  lengthScale: 1.0,
  showScrews: true
};

/* ============================================================
   ESPECIFICACIONES DE VARIANTES (FASE 1)
   ============================================================ */

export const KWIRE_VARIANTS = [
  { id: 'trocar_smooth', label: 'Aguja K Lisa (Punta Trocar)' },
  { id: 'threaded_tip', label: 'Aguja K Punta Roscada' }
];

export const CORTICAL_BUTTON_VARIANTS = [
  {
    id: 'syndesmosis',
    label: 'Sindesmosis Tobillo (TightRope)',
    shortLabel: 'Sindesmosis',
    defaultLenMm: 48
  },
  {
    id: 'ac_coracoclavicular',
    label: 'Coracoclavicular AC (Dog Bone)',
    shortLabel: 'Coracoclavicular AC',
    defaultLenMm: 28
  }
];

export function getCorticalButtonVariantSpec(id) {
  return CORTICAL_BUTTON_VARIANTS.find((v) => v.id === id) || CORTICAL_BUTTON_VARIANTS[0];
}

export const OSTEOTOMY_VARIANTS = [
  {
    id: 'hto_medial_tibia',
    label: 'HTO Tibia Medial (TomoFix Apertura 4.5 mm)',
    shortLabel: 'HTO Tibia Medial',
    holeOptions: [7, 8, 9],
    defaultHoles: 8,
    headCount: 4,
    baseLenMm: 118
  },
  {
    id: 'dfo_distal_femur',
    label: 'DFO Fémur Distal (Medial / Lateral 4.5 mm)',
    shortLabel: 'DFO Fémur Distal',
    holeOptions: [7, 8, 9],
    defaultHoles: 8,
    headCount: 4,
    baseLenMm: 132
  }
];

export function getOsteotomyVariantSpec(id) {
  return OSTEOTOMY_VARIANTS.find((v) => v.id === id) || OSTEOTOMY_VARIANTS[0];
}

export function getOsteotomyLengthMm(variantId, holes) {
  const v = getOsteotomyVariantSpec(variantId);
  const h = Number(holes || v.defaultHoles);
  return v.baseLenMm + (h - v.defaultHoles) * 16;
}

export const PROX_FEMUR_FNS_VARIANTS = [
  {
    id: 'fns_130',
    label: 'FNS — Sistema de Cuello Femoral (130°)',
    shortLabel: 'FNS 130°',
    holeOptions: [1, 2],
    defaultHoles: 1,
    baseLenMm: 62,
    pitchMm: 18
  },
  {
    id: 'pflcp_prox_femur',
    label: 'Placa Bloqueada Fémur Proximal (PFLCP 4.5 mm)',
    shortLabel: 'PFLCP Fémur Prox.',
    holeOptions: [6, 8, 10, 12],
    defaultHoles: 8,
    baseLenMm: 78,
    pitchMm: 18
  },
  {
    id: 'dcs_95',
    label: 'Sistema DCS 95° (Tornillo Condilar Dinámico)',
    shortLabel: 'Sistema DCS 95°',
    holeOptions: [6, 8, 10, 12, 14],
    defaultHoles: 8,
    baseLenMm: 64,
    pitchMm: 16
  }
];

export function getProxFemurFnsVariantSpec(id) {
  return PROX_FEMUR_FNS_VARIANTS.find((v) => v.id === id) || PROX_FEMUR_FNS_VARIANTS[0];
}

export function getProxFemurFnsLengthMm(variantId, holes) {
  const v = getProxFemurFnsVariantSpec(variantId);
  const h = Number(holes || v.defaultHoles);
  if (v.id === 'fns_130') return v.baseLenMm + (h - 1) * v.pitchMm;
  const shaft = Math.max(3, h - (v.id === 'pflcp_prox_femur' ? 3 : 2));
  return v.baseLenMm + shaft * v.pitchMm;
}

/* ============================================================
   CATÁLOGO DE IMPLANTES ESPECIALIZADOS
   ============================================================ */

export const SPECIALTY_TRAUMA_CATALOG = {
  k_wire_free: {
    id: 'k_wire_free',
    name: 'Aguja de Kirschner Libre (K-Wire)',
    shortName: 'Aguja K',
    category: 'Lisa o Punta Roscada · Ø1.2–2.5 mm · Cola doblada · Lat/Axial',
    menuGroup: 'screws',
    viewLabels: { front: 'Lateral', profile: 'Axial' },
    variants: KWIRE_VARIANTS,
    diaOptionsMm: [1.2, 1.4, 1.6, 1.8, 2.0, 2.5],
    defaults: {
      ...BASE_VISUAL,
      color: '#00e5ff',
      variant: 'trocar_smooth',
      diameterMm: 1.6,
      lengthMm: 110,
      bentTail: true
    }
  },
  cortical_button: {
    id: 'cortical_button',
    name: 'Botón Cortical / Suspensión (TightRope / Dog Bone)',
    shortName: 'Botón Cortical',
    category: 'Sindesmosis Tobillo · Coracoclavicular AC · 1–2 Haces · AP/Axial',
    menuGroup: 'screws',
    viewLabels: { front: 'AP / Lat', profile: 'Axial' },
    buttonVariants: CORTICAL_BUTTON_VARIANTS,
    defaults: {
      ...BASE_VISUAL,
      color: '#00e5ff',
      buttonVariant: 'syndesmosis',
      buttonCount: 1,
      lengthMm: 48
    }
  },
  plate_osteotomy_tomofix: {
    id: 'plate_osteotomy_tomofix',
    name: 'Placa de Osteotomía HTO / DFO (TomoFix)',
    shortName: 'Placa HTO / DFO',
    category: 'HTO Tibia Medial · DFO Fémur Distal 4.5 mm · Puente sólido · AP/Lat',
    menuGroup: 'plates',
    viewLabels: { front: 'AP', profile: 'Lateral' },
    osteotomyVariants: OSTEOTOMY_VARIANTS,
    holeOptions: [7, 8, 9],
    defaults: {
      ...BASE_VISUAL,
      color: '#22ff66',
      osteotomyVariant: 'hto_medial_tibia',
      systemMm: 4.5,
      holes: 8,
      lengthMm: 118
    }
  },
  plate_prox_femur_fns: {
    id: 'plate_prox_femur_fns',
    name: 'FNS Cuello Femoral · PFLCP · DCS 95°',
    shortName: 'FNS / PFLCP / DCS',
    category: 'FNS 130° · Placa Fémur Proximal Bloqueada · DCS 95° · AP/Lat',
    menuGroup: 'plates',
    viewLabels: { front: 'AP', profile: 'Lateral' },
    fnsVariants: PROX_FEMUR_FNS_VARIANTS,
    holeOptions: [1, 2],
    defaults: {
      ...BASE_VISUAL,
      color: '#00e5ff',
      fnsVariant: 'fns_130',
      systemMm: 4.5,
      holes: 1,
      lengthMm: 62
    }
  }
};

export function isSpecialtyTraumaType(type) {
  return Boolean(SPECIALTY_TRAUMA_CATALOG[type]);
}

export function isSpecialtyNoScrewType(type) {
  return type === 'k_wire_free' || type === 'cortical_button';
}

/* ============================================================
   CONSTRUCTOR DE TORNILLOS INDIVIDUALES
   ============================================================ */

function getMaxAngleDeg(screw) {
  const base = Number(screw.maxVarAngleDeg || 0);
  if (screw.lockType === 'cortical' && screw.supportsLockToggle) return Math.max(25, base);
  return base;
}

export function buildSpecialtyImplantScrews(item, previousScrews = []) {
  if (!item || !isSpecialtyTraumaType(item.type) || isSpecialtyNoScrewType(item.type)) {
    return [];
  }

  const prevMap = new Map();
  (previousScrews || []).forEach((s) => prevMap.set(s.id, s));

  const mergePrev = (def) => {
    const base = {
      lockType: 'locking',
      supportsLockToggle: true,
      customColor: false,
      angleOffsetDeg: 0,
      maxVarAngleDeg: 15,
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
    const maxAng = getMaxAngleDeg(merged);
    merged.angleOffsetDeg =
      typeof prev.angleOffsetDeg === 'number'
        ? clamp(prev.angleOffsetDeg, -maxAng, maxAng)
        : base.angleOffsetDeg;
    return merged;
  };

  const out = [];

  if (item.type === 'plate_osteotomy_tomofix') {
    const oSpec = getOsteotomyVariantSpec(item.osteotomyVariant || 'hto_medial_tibia');
    const holes = Number(item.holes || oSpec.defaultHoles);
    const shaftCount = Math.max(3, holes - oSpec.headCount);
    const isHto = oSpec.id === 'hto_medial_tibia';

    const headDefs = isHto
      ? [
          { sl: 'A', lb: 'Epifisario Subcondral A', len: 62, col: '#00e5ff' },
          { sl: 'B', lb: 'Epifisario Subcondral B', len: 66, col: '#00e5ff' },
          { sl: 'C', lb: 'Epifisario Subcondral C', len: 60, col: '#00e5ff' },
          { sl: 'D', lb: 'Sostén Metafisario D', len: 56, col: '#22ff66' }
        ]
      : [
          { sl: 'C1', lb: 'Condilar Epifisario #1', len: 68, col: '#00e5ff' },
          { sl: 'C2', lb: 'Condilar Epifisario #2', len: 72, col: '#00e5ff' },
          { sl: 'C3', lb: 'Condilar Epifisario #3', len: 66, col: '#00e5ff' },
          { sl: 'C4', lb: 'Metafisario Distal #4', len: 58, col: '#22ff66' }
        ];

    headDefs.forEach((hd, i) => {
      out.push(
        mergePrev({
          id: `os_h${i}`,
          shortLabel: hd.sl,
          label: hd.lb,
          role: 'head',
          active: true,
          lockType: 'locking',
          supportsLockToggle: true,
          diameterMm: 5.0,
          lengthMm: hd.len,
          minLenMm: 26,
          maxLenMm: 95,
          maxVarAngleDeg: 10,
          color: hd.col
        })
      );
    });

    for (let i = 0; i < shaftCount; i++) {
      const isLag = i === 0;
      out.push(
        mergePrev({
          id: `os_s${i}`,
          shortLabel: `${i + 1}`,
          label: isLag ? 'Compresión / Puente #1' : `Diáfisis #${i + 1}`,
          role: 'shaft',
          active: true,
          lockType: isLag ? 'cortical' : 'locking',
          supportsLockToggle: true,
          diameterMm: 4.5,
          lengthMm: 36,
          minLenMm: 18,
          maxLenMm: 72,
          maxVarAngleDeg: 15,
          color: isLag ? '#ff6a00' : '#ffee00'
        })
      );
    }
    return out;
  }

  if (item.type === 'plate_prox_femur_fns') {
    const fSpec = getProxFemurFnsVariantSpec(item.fnsVariant || 'fns_130');
    const holes = Number(item.holes || fSpec.defaultHoles);

    if (fSpec.id === 'fns_130') {
      out.push(
        mergePrev({
          id: 'fn_bolt',
          shortLabel: 'Perno',
          label: 'Perno Cervical FNS (Ø10 mm · 130°)',
          role: 'head',
          active: true,
          lockType: 'cortical',
          supportsLockToggle: false,
          diameterMm: 10.0,
          lengthMm: 95,
          minLenMm: 70,
          maxLenMm: 130,
          maxVarAngleDeg: 5,
          color: '#00e5ff'
        })
      );
      out.push(
        mergePrev({
          id: 'fn_ar',
          shortLabel: 'AR',
          label: 'Tornillo Antirrotatorio FNS (Ø6.4 mm)',
          role: 'head',
          active: true,
          lockType: 'locking',
          supportsLockToggle: false,
          diameterMm: 6.4,
          lengthMm: 88,
          minLenMm: 60,
          maxLenMm: 120,
          maxVarAngleDeg: 6,
          color: '#22ff66'
        })
      );
      const distCount = clamp(holes, 1, 2);
      for (let i = 0; i < distCount; i++) {
        out.push(
          mergePrev({
            id: `fn_s${i}`,
            shortLabel: `${i + 1}`,
            label: `Bloqueo Diafisario #${i + 1}`,
            role: 'shaft',
            active: true,
            lockType: 'locking',
            supportsLockToggle: true,
            diameterMm: 5.0,
            lengthMm: 38,
            minLenMm: 20,
            maxLenMm: 70,
            maxVarAngleDeg: 12,
            color: '#ffee00'
          })
        );
      }
      return out;
    }

    if (fSpec.id === 'pflcp_prox_femur') {
      const proxDefs = [
        { id: 'fn_p0', sl: 'C1', lb: 'Cefálico Superior (95°)', dia: 7.3, len: 92, col: '#00e5ff' },
        { id: 'fn_p1', sl: 'C2', lb: 'Cefálico Central (120°)', dia: 7.3, len: 96, col: '#00e5ff' },
        { id: 'fn_p2', sl: 'C3', lb: 'Calcar Inferior (135°)', dia: 5.0, len: 88, col: '#22ff66' }
      ];
      proxDefs.forEach((pd) => {
        out.push(
          mergePrev({
            id: pd.id,
            shortLabel: pd.sl,
            label: pd.lb,
            role: 'head',
            active: true,
            lockType: 'locking',
            supportsLockToggle: true,
            diameterMm: pd.dia,
            lengthMm: pd.len,
            minLenMm: 45,
            maxLenMm: 130,
            maxVarAngleDeg: 10,
            color: pd.col
          })
        );
      });
      const shaftCount = Math.max(3, holes - 3);
      for (let i = 0; i < shaftCount; i++) {
        out.push(
          mergePrev({
            id: `fn_s${i}`,
            shortLabel: `${i + 1}`,
            label: `Diáfisis Femoral #${i + 1}`,
            role: 'shaft',
            active: i === 0 || i === shaftCount - 1 || i % 2 === 0,
            lockType: 'locking',
            supportsLockToggle: true,
            diameterMm: 4.5,
            lengthMm: 40,
            minLenMm: 20,
            maxLenMm: 76,
            maxVarAngleDeg: 15,
            color: '#ffee00'
          })
        );
      }
      return out;
    }

    // dcs_95
    out.push(
      mergePrev({
        id: 'fn_lag',
        shortLabel: 'DCS',
        label: 'Tornillo Deslizante DCS 95° (Ø12.5 mm)',
        role: 'head',
        active: true,
        lockType: 'cortical',
        supportsLockToggle: false,
        diameterMm: 12.5,
        lengthMm: 90,
        minLenMm: 55,
        maxLenMm: 135,
        maxVarAngleDeg: 4,
        color: '#00e5ff'
      })
    );
    out.push(
      mergePrev({
        id: 'fn_ar',
        shortLabel: 'AR',
        label: 'Tornillo Antirrotatorio Proximal (Ø6.5 mm)',
        role: 'head',
        active: true,
        lockType: 'cortical',
        supportsLockToggle: true,
        diameterMm: 6.5,
        lengthMm: 72,
        minLenMm: 35,
        maxLenMm: 115,
        maxVarAngleDeg: 14,
        color: '#22ff66'
      })
    );
    const shaftCount = Math.max(4, holes - 2);
    for (let i = 0; i < shaftCount; i++) {
      out.push(
        mergePrev({
          id: `fn_s${i}`,
          shortLabel: `${i + 1}`,
          label: `Diáfisis 4.5 mm #${i + 1}`,
          role: 'shaft',
          active: i === 0 || i === shaftCount - 1 || i % 2 === 0,
          lockType: 'cortical',
          supportsLockToggle: true,
          diameterMm: 4.5,
          lengthMm: 40,
          minLenMm: 20,
          maxLenMm: 76,
          maxVarAngleDeg: 15,
          color: '#ffee00'
        })
      );
    }
    return out;
  }

  return out;
}

/* ============================================================
   LAYOUT DE TORNILLOS EN MM LOCALES (AP Y LATERAL)
   ============================================================ */

export function getSpecialtyScrewsLayoutLocalMm(item) {
  const screws = Array.isArray(item.screws) && item.screws.length > 0
    ? item.screws
    : buildSpecialtyImplantScrews(item, []);
  if (screws.length === 0) return [];

  const isProfile = item.viewMode === 'profile';
  const ws = Number(item.widthScale || 1);
  const ls = Number(item.lengthScale || 1);
  const res = [];

  const pushEntry = (screw, origin, baseAngleRad, visibleLongitudinal) => {
    const ang = baseAngleRad + (screw.angleOffsetDeg || 0) * RAD_PER_DEG;
    const len = Number(screw.lengthMm || 36);
    res.push({
      screw,
      visibleLongitudinal,
      origin,
      baseAngleRad,
      angleRad: ang,
      tip: {
        x: origin.x + Math.cos(ang) * len,
        y: origin.y + Math.sin(ang) * len
      }
    });
  };

  if (item.type === 'plate_osteotomy_tomofix') {
    const oSpec = getOsteotomyVariantSpec(item.osteotomyVariant || 'hto_medial_tibia');
    const holes = Number(item.holes || oSpec.defaultHoles);
    const shaftCount = Math.max(3, holes - oSpec.headCount);
    const len = getOsteotomyLengthMm(oSpec.id, holes) * ls;
    const halfL = len / 2;
    const halfT = 1.9 * ws;
    const isHto = oSpec.id === 'hto_medial_tibia';

    if (isHto) {
      // HTO Tibia Medial: cabeza proximal arriba (-halfL), puente sólido en centro, diáfisis abajo (+halfL)
      const yShaftTop = -halfL + 58;
      const yShaftBot = halfL - 10;
      const headEdge = [
        { x: -7.2, y: -halfL + 7.5, ang: 2 },
        { x: -6.8, y: -halfL + 13.5, ang: 0 },
        { x: -5.8, y: -halfL + 19.5, ang: -3 },
        { x: -3.6, y: -halfL + 29.0, ang: 10 }
      ];
      const headFace = [
        { x: -9.5, y: -halfL + 9.5 },
        { x: 0, y: -halfL + 8.5 },
        { x: 9.5, y: -halfL + 9.5 },
        { x: 0, y: -halfL + 23.0 }
      ];
      screws.forEach((sc) => {
        if (sc.id.startsWith('os_h')) {
          const i = parseInt(sc.id.replace('os_h', ''), 10) || 0;
          if (!isProfile) {
            const he = headEdge[i] || headEdge[0];
            pushEntry(sc, { x: he.x, y: he.y }, he.ang * RAD_PER_DEG, true);
          } else {
            const hf = headFace[i] || headFace[0];
            pushEntry(sc, { x: hf.x, y: hf.y }, 0, false);
          }
        } else if (sc.id.startsWith('os_s')) {
          const i = parseInt(sc.id.replace('os_s', ''), 10) || 0;
          const t = shaftCount > 1 ? i / (shaftCount - 1) : 0.5;
          const cy = yShaftTop + (yShaftBot - yShaftTop) * t;
          pushEntry(sc, { x: !isProfile ? -halfT * 0.5 : 0, y: cy }, 0, !isProfile);
        }
      });
      return res;
    }

    // DFO Fémur Distal: diáfisis arriba (-halfL), puente sólido medio-distal, cabeza condilar abajo (+halfL)
    const yShaftTop = -halfL + 10;
    const yShaftBot = halfL - 62;
    const headEdge = [
      { x: -3.5, y: halfL - 30.0, ang: -8 },
      { x: -6.2, y: halfL - 21.0, ang: -2 },
      { x: -7.5, y: halfL - 13.0, ang: 2 },
      { x: -7.2, y: halfL - 5.5, ang: 5 }
    ];
    const headFace = [
      { x: 0, y: halfL - 28.0 },
      { x: -8.5, y: halfL - 14.0 },
      { x: 0, y: halfL - 11.5 },
      { x: 8.5, y: halfL - 14.0 }
    ];
    screws.forEach((sc) => {
      if (sc.id.startsWith('os_h')) {
        const i = parseInt(sc.id.replace('os_h', ''), 10) || 0;
        if (!isProfile) {
          const he = headEdge[i] || headEdge[0];
          pushEntry(sc, { x: he.x, y: he.y }, he.ang * RAD_PER_DEG, true);
        } else {
          const hf = headFace[i] || headFace[0];
          pushEntry(sc, { x: hf.x, y: hf.y }, 0, false);
        }
      } else if (sc.id.startsWith('os_s')) {
        const i = parseInt(sc.id.replace('os_s', ''), 10) || 0;
        const t = shaftCount > 1 ? i / (shaftCount - 1) : 0.5;
        const cy = yShaftTop + (yShaftBot - yShaftTop) * t;
        pushEntry(sc, { x: !isProfile ? -halfT * 0.5 : 0, y: cy }, 0, !isProfile);
      }
    });
    return res;
  }

  if (item.type === 'plate_prox_femur_fns') {
    const fSpec = getProxFemurFnsVariantSpec(item.fnsVariant || 'fns_130');
    const holes = Number(item.holes || fSpec.defaultHoles);
    const len = getProxFemurFnsLengthMm(fSpec.id, holes) * ls;
    const halfL = len / 2;
    const halfT = 2.2 * ws;

    if (fSpec.id === 'fns_130') {
      // Placa lateral sobre cortical lateral derecha (+x) dirigiendo perno 130° hacia medial-superior (-x, -y)
      const distCount = clamp(holes, 1, 2);
      const yBarrel = -halfL + 15;
      screws.forEach((sc) => {
        if (sc.id === 'fn_bolt') {
          if (!isProfile) {
            // 130° cuello-diáfisis: desde lateral (+x) hacia medial-superior (-140° en coord. pantalla: 180 + 40 = 220°)
            pushEntry(sc, { x: 0, y: yBarrel }, 220 * RAD_PER_DEG, true);
          } else {
            // Lateral axial: perno dirigido ligeramente anterior o recto hacia cabeza femoral
            pushEntry(sc, { x: 0, y: yBarrel }, 265 * RAD_PER_DEG, true);
          }
        } else if (sc.id === 'fn_ar') {
          if (!isProfile) {
            // Tornillo antirrotatorio sale ligeramente distal y converge/diverge 7.5° superior hacia cabeza
            pushEntry(sc, { x: 0, y: yBarrel + 10 }, 227.5 * RAD_PER_DEG, true);
          } else {
            pushEntry(sc, { x: 2.5, y: yBarrel + 8 }, 272 * RAD_PER_DEG, true);
          }
        } else if (sc.id.startsWith('fn_s')) {
          const i = parseInt(sc.id.replace('fn_s', ''), 10) || 0;
          const cy = distCount === 1 ? halfL - 12 : (i === 0 ? halfL - 26 : halfL - 10);
          pushEntry(sc, { x: !isProfile ? halfT * 0.5 : 0, y: cy }, Math.PI, !isProfile);
        }
      });
      return res;
    }

    if (fSpec.id === 'pflcp_prox_femur') {
      const shaftCount = Math.max(3, holes - 3);
      const yShaftTop = -halfL + 64;
      const yShaftBot = halfL - 12;
      const proxSpecs = [
        { x: 5.2, y: -halfL + 11, ang: 186 }, // 95° superior
        { x: 4.0, y: -halfL + 26, ang: 210 }, // 120° cuello
        { x: 1.8, y: -halfL + 42, ang: 225 }  // 135° calcar
      ];
      screws.forEach((sc) => {
        if (sc.id.startsWith('fn_p')) {
          const i = parseInt(sc.id.replace('fn_p', ''), 10) || 0;
          const ps = proxSpecs[i] || proxSpecs[0];
          if (!isProfile) {
            pushEntry(sc, { x: ps.x, y: ps.y }, ps.ang * RAD_PER_DEG, true);
          } else {
            pushEntry(sc, { x: (i - 1) * 4.5, y: ps.y }, Math.PI, false);
          }
        } else if (sc.id.startsWith('fn_s')) {
          const i = parseInt(sc.id.replace('fn_s', ''), 10) || 0;
          const t = shaftCount > 1 ? i / (shaftCount - 1) : 0.5;
          const cy = yShaftTop + (yShaftBot - yShaftTop) * t;
          pushEntry(sc, { x: !isProfile ? halfT * 0.5 : 0, y: cy }, Math.PI, !isProfile);
        }
      });
      return res;
    }

    // dcs_95
    const shaftCount = Math.max(4, holes - 2);
    const yShaftTop = -halfL + 48;
    const yShaftBot = halfL - 11;
    screws.forEach((sc) => {
      if (sc.id === 'fn_lag') {
        pushEntry(sc, { x: !isProfile ? 1.5 : 0, y: -halfL + 16 }, 185 * RAD_PER_DEG, !isProfile);
      } else if (sc.id === 'fn_ar') {
        pushEntry(sc, { x: !isProfile ? 1.0 : 0, y: -halfL + 32 }, 196 * RAD_PER_DEG, !isProfile);
      } else if (sc.id.startsWith('fn_s')) {
        const i = parseInt(sc.id.replace('fn_s', ''), 10) || 0;
        const t = shaftCount > 1 ? i / (shaftCount - 1) : 0.5;
        const cy = yShaftTop + (yShaftBot - yShaftTop) * t;
        pushEntry(sc, { x: !isProfile ? halfT * 0.5 : 0, y: cy }, Math.PI, !isProfile);
      }
    });
    return res;
  }

  return res;
}

/* ============================================================
   TIRADORES Y LÍMITES EN MM LOCALES
   ============================================================ */

export function getSpecialtyTraumaHandlesLocalMm(item) {
  const lScale = Number(item.lengthScale || 1.0);
  const len = (Number(item.lengthMm) || 100) * lScale;
  return {
    rotate: { x: 0, y: -len / 2 - 18 },
    bendNodes: [],
    widthNode: null
  };
}

export function getSpecialtyTraumaBoundsMm(item) {
  const handles = getSpecialtyTraumaHandlesLocalMm(item);
  const len = (Number(item.lengthMm) || 100) * Number(item.lengthScale || 1);
  const ws = Number(item.widthScale || 1);
  const halfW =
    item.type === 'k_wire_free'
      ? 14 * ws
      : item.type === 'cortical_button'
      ? (Number(item.buttonCount || 1) > 1 ? 22 : 16) * ws
      : 26 * ws;
  return {
    minX: -halfW,
    maxX: halfW,
    minY: -len / 2 - 12,
    maxY: len / 2 + 12,
    handleLocalPt: handles.rotate
  };
}

/* ============================================================
   FUNCIONES DE DIBUJO EN LIENZO (ALTO CONTRASTE + HALO)
   ============================================================ */

function drawKWireFree(ctx, px, item, stroke, fill, lw, prims) {
  const isAxial = item.viewMode === 'profile';
  const isThreaded = item.variant === 'threaded_tip';
  const bentTail = item.bentTail !== false;
  const dia = Math.max(1.8, Number(item.diameterMm || 1.6) * Number(item.widthScale || 1) * px);
  const len = Number(item.lengthMm || 110) * Number(item.lengthScale || 1) * px;
  const halfL = len / 2;

  if (isAxial) {
    const r = Math.max(3.2, dia * 0.9);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    prims.fillAndStrokeWithHalo(ctx, stroke, hexToRgba(stroke, 0.72), lw);
    if (bentTail) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(r * 3.2, -r * 1.4);
      prims.strokeLineWithHalo(ctx, stroke, Math.max(1.8, dia * 0.85));
    }
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(1.2, r * 0.35), 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    return;
  }

  const tipLen = Math.min(len * 0.12, Math.max(5.5, dia * 3.2));
  const yTop = -halfL;
  const yTipStart = halfL - tipLen;

  // Cuerpo de la aguja K + cola doblada antirretroceso opcional
  ctx.beginPath();
  if (bentTail) {
    const hookSpan = Math.max(6 * px, dia * 4.5);
    ctx.moveTo(-hookSpan, yTop + hookSpan * 0.75);
    ctx.quadraticCurveTo(-hookSpan * 0.9, yTop - hookSpan * 0.35, 0, yTop);
  } else {
    ctx.moveTo(0, yTop);
  }
  ctx.lineTo(0, yTipStart);
  prims.strokeLineWithHalo(ctx, stroke, Math.max(2.0, dia));

  // Punta trocar en diamante (afilada)
  const rHalf = Math.max(1.2, dia * 0.55);
  ctx.beginPath();
  ctx.moveTo(-rHalf, yTipStart);
  ctx.lineTo(rHalf, yTipStart);
  ctx.lineTo(0, halfL);
  ctx.closePath();
  prims.fillAndStrokeWithHalo(ctx, '#ffffff', stroke, Math.max(1.2, lw * 0.72));

  // Rosca distal fina si es Punta Roscada
  if (isThreaded) {
    const threadTop = yTipStart - Math.min(len * 0.28, 26 * px);
    const pitch = Math.max(2.6, dia * 1.15);
    ctx.save();
    ctx.beginPath();
    for (let y = threadTop; y < yTipStart - pitch * 0.4; y += pitch) {
      ctx.moveTo(-rHalf * 1.45, y);
      ctx.lineTo(rHalf * 1.45, y + pitch * 0.45);
    }
    ctx.strokeStyle = '#ffee00';
    ctx.lineWidth = Math.max(1.1, lw * 0.65);
    ctx.stroke();
    ctx.restore();
  }
}

function drawSingleCorticalButtonConstruct(ctx, cx, halfL, px, isAc, stroke, fill, lw, prims) {
  const btnW = (isAc ? 11.5 : 10.5) * px;
  const btnH = (isAc ? 2.6 : 2.3) * px;
  const botW = (isAc ? 11.5 : 8.2) * px;

  // Túnel óseo guía (discontinuo cian)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx, -halfL + btnH);
  ctx.lineTo(cx, halfL - btnH);
  ctx.strokeStyle = hexToRgba('#38bdf8', 0.42);
  ctx.lineWidth = Math.max(2.4, 2.8 * px);
  ctx.setLineDash([4, 3]);
  ctx.stroke();
  ctx.restore();

  // Doble hebra de sutura de alta resistencia (FiberWire / Tape)
  const sOff = Math.max(1.6, 1.3 * px);
  ctx.beginPath();
  ctx.moveTo(cx - sOff, -halfL + btnH * 0.4);
  ctx.lineTo(cx - sOff, halfL - btnH * 0.4);
  ctx.moveTo(cx + sOff, -halfL + btnH * 0.4);
  ctx.lineTo(cx + sOff, halfL - btnH * 0.4);
  prims.strokeLineWithHalo(ctx, '#ffee00', Math.max(1.4, lw * 0.78));

  // Botón cortical superior (clavícula o peroné)
  ctx.beginPath();
  if (isAc) {
    // Dog Bone curvo superior
    ctx.moveTo(cx - btnW / 2, -halfL + btnH * 0.6);
    ctx.quadraticCurveTo(cx, -halfL - btnH * 0.9, cx + btnW / 2, -halfL + btnH * 0.6);
    ctx.lineTo(cx + btnW / 2, -halfL + btnH * 1.45);
    ctx.quadraticCurveTo(cx, -halfL + btnH * 0.25, cx - btnW / 2, -halfL + btnH * 1.45);
    ctx.closePath();
  } else {
    ctx.rect(cx - btnW / 2, -halfL, btnW, btnH);
  }
  prims.fillAndStrokeWithHalo(ctx, stroke, fill, lw);

  // Botón cortical inferior (coracoides o tibia medial)
  ctx.beginPath();
  if (isAc) {
    ctx.moveTo(cx - botW / 2, halfL - btnH * 0.6);
    ctx.quadraticCurveTo(cx, halfL + btnH * 0.9, cx + botW / 2, halfL - btnH * 0.6);
    ctx.lineTo(cx + botW / 2, halfL - btnH * 1.45);
    ctx.quadraticCurveTo(cx, halfL - btnH * 0.25, cx - botW / 2, halfL - btnH * 1.45);
    ctx.closePath();
  } else {
    // Botón oblongo flip
    ctx.roundRect
      ? ctx.roundRect(cx - botW / 2, halfL - btnH, botW, btnH, btnH * 0.45)
      : ctx.rect(cx - botW / 2, halfL - btnH, botW, btnH);
  }
  prims.fillAndStrokeWithHalo(ctx, stroke, fill, lw);

  // Nudo de bloqueo superior
  ctx.beginPath();
  ctx.arc(cx, -halfL - 1.2 * px, Math.max(2.0, 1.4 * px), 0, Math.PI * 2);
  ctx.fillStyle = '#ffee00';
  ctx.fill();
  ctx.strokeStyle = '#02060e';
  ctx.lineWidth = 1.1;
  ctx.stroke();
}

function drawCorticalButton(ctx, px, item, stroke, fill, lw, prims) {
  const isAxial = item.viewMode === 'profile';
  const isAc = item.buttonVariant === 'ac_coracoclavicular';
  const count = clamp(Number(item.buttonCount || 1), 1, 2);
  const len = Number(item.lengthMm || (isAc ? 28 : 48)) * Number(item.lengthScale || 1) * px;
  const halfL = len / 2;
  const spread = 11.5 * Number(item.widthScale || 1) * px;

  if (isAxial) {
    const xs = count === 2 ? [-spread / 2, spread / 2] : [0];
    xs.forEach((cx) => {
      const rx = (isAc ? 5.6 : 5.0) * px;
      const ry = (isAc ? 3.2 : 2.3) * px;
      ctx.beginPath();
      ctx.ellipse(cx, 0, rx, ry, 0, 0, Math.PI * 2);
      prims.fillAndStrokeWithHalo(ctx, stroke, fill, lw);
      [-rx * 0.38, rx * 0.38].forEach((hx) => {
        ctx.beginPath();
        ctx.arc(cx + hx, 0, Math.max(1.5, 1.0 * px), 0, Math.PI * 2);
        ctx.fillStyle = '#ffee00';
        ctx.fill();
      });
    });
    return;
  }

  const xs = count === 2 ? [-spread / 2, spread / 2] : [0];
  xs.forEach((cx) => {
    drawSingleCorticalButtonConstruct(ctx, cx, halfL, px, isAc, stroke, fill, lw, prims);
  });
}

function drawOsteotomyTomofixPlate(ctx, px, item, stroke, fill, lw, opts, prims) {
  const oSpec = getOsteotomyVariantSpec(item.osteotomyVariant || 'hto_medial_tibia');
  const isProfile = item.viewMode === 'profile';
  const isLowProfile = item.lowProfile !== false;
  const holes = Number(item.holes || oSpec.defaultHoles);
  const shaftCount = Math.max(3, holes - oSpec.headCount);
  const len = getOsteotomyLengthMm(oSpec.id, holes) * Number(item.lengthScale || 1) * px;
  const halfL = len / 2;
  const ws = Number(item.widthScale || 1);
  const isHto = oSpec.id === 'hto_medial_tibia';
  const screws = Array.isArray(item.screws) && item.screws.length > 0 ? item.screws : buildSpecialtyImplantScrews(item, []);
  const showAxial = item.showScrews !== false;

  if (!isProfile) {
    // AP: perfil anatómico de canto con puente sólido reforzado sobre la cuña de osteotomía
    const thick = 3.8 * ws * px;
    const halfT = thick / 2;
    const notchD = thick * 0.42;

    if (isHto) {
      const yShaftTop = -halfL + 58 * px;
      const yShaftBot = halfL - 10 * px;
      const flareX = -7.6 * px;

      ctx.beginPath();
      ctx.moveTo(flareX - halfT * 0.85, -halfL + 4 * px);
      ctx.quadraticCurveTo(flareX, -halfL - 2 * px, flareX + halfT * 0.85, -halfL + 4 * px);
      ctx.bezierCurveTo(flareX * 0.75 + halfT, -halfL + 22 * px, halfT, -halfL + 38 * px, halfT, yShaftTop);
      if (isLowProfile) {
        prims.drawLcDcpSideEdge(ctx, halfT, yShaftTop, yShaftBot, shaftCount, notchD, -1, px);
      } else {
        ctx.lineTo(halfT, yShaftBot);
      }
      ctx.lineTo(halfT, halfL - 5 * px);
      ctx.quadraticCurveTo(0, halfL + 2.5 * px, -halfT, halfL - 5 * px);
      ctx.lineTo(-halfT, yShaftTop);
      ctx.bezierCurveTo(-halfT, -halfL + 38 * px, flareX * 0.75 - halfT, -halfL + 22 * px, flareX - halfT * 0.85, -halfL + 4 * px);
      ctx.closePath();
      prims.fillAndStrokeWithHalo(ctx, stroke, fill, lw);

      // Marca sutil del puente sólido sobre el foco de osteotomía
      ctx.save();
      ctx.strokeStyle = hexToRgba('#ffffff', 0.48);
      ctx.lineWidth = 1.1;
      ctx.setLineDash([3, 2]);
      ctx.beginPath();
      ctx.moveTo(-halfT - 2 * px, -halfL + 42 * px);
      ctx.lineTo(halfT + 3 * px, -halfL + 42 * px);
      ctx.stroke();
      ctx.restore();
    } else {
      // DFO Fémur Distal: tallo proximal arriba, puente sólido y flare distal abajo
      const yShaftTop = -halfL + 10 * px;
      const yShaftBot = halfL - 62 * px;
      const flareX = -7.6 * px;

      ctx.beginPath();
      ctx.moveTo(-halfT, -halfL + 5 * px);
      ctx.quadraticCurveTo(0, -halfL - 2.5 * px, halfT, -halfL + 5 * px);
      if (isLowProfile) {
        prims.drawLcDcpSideEdge(ctx, halfT, yShaftTop, yShaftBot, shaftCount, notchD, -1, px);
      } else {
        ctx.lineTo(halfT, yShaftBot);
      }
      ctx.bezierCurveTo(halfT, halfL - 40 * px, flareX * 0.75 + halfT, halfL - 22 * px, flareX + halfT * 0.85, halfL - 4 * px);
      ctx.quadraticCurveTo(flareX, halfL + 2 * px, flareX - halfT * 0.85, halfL - 4 * px);
      ctx.bezierCurveTo(flareX * 0.75 - halfT, halfL - 22 * px, -halfT, halfL - 40 * px, -halfT, yShaftBot);
      ctx.closePath();
      prims.fillAndStrokeWithHalo(ctx, stroke, fill, lw);
    }

    prims.renderAdvancedScrews(ctx, px, item, lw, opts);
    return;
  }

  // LATERAL: silueta ancha en T (HTO) o paleta distal (DFO) con puente sólido reforzado
  const sw = 6.2 * ws * px;
  const hw = 15.0 * ws * px;

  if (isHto) {
    const yShaftTop = -halfL + 58 * px;
    const yShaftBot = halfL - 10 * px;

    ctx.beginPath();
    ctx.moveTo(-hw + 3 * px, -halfL + 3 * px);
    ctx.quadraticCurveTo(0, -halfL - 2.5 * px, hw - 3 * px, -halfL + 3 * px);
    ctx.quadraticCurveTo(hw + 1.5 * px, -halfL + 10 * px, hw - 2 * px, -halfL + 17 * px);
    ctx.bezierCurveTo(sw + 4 * px, -halfL + 22 * px, sw + 1 * px, -halfL + 34 * px, sw, yShaftTop);
    ctx.lineTo(sw, halfL - 5 * px);
    ctx.quadraticCurveTo(0, halfL + 3 * px, -sw, halfL - 5 * px);
    ctx.lineTo(-sw, yShaftTop);
    ctx.bezierCurveTo(-sw - 1 * px, -halfL + 34 * px, -sw - 4 * px, -halfL + 22 * px, -hw + 2 * px, -halfL + 17 * px);
    ctx.quadraticCurveTo(-hw - 1.5 * px, -halfL + 10 * px, -hw + 3 * px, -halfL + 3 * px);
    ctx.closePath();
    prims.fillAndStrokeWithHalo(ctx, stroke, fill, lw);

    const headFace = [
      { x: -9.5 * px, y: -halfL + 9.5 * px },
      { x: 0, y: -halfL + 8.5 * px },
      { x: 9.5 * px, y: -halfL + 9.5 * px },
      { x: 0, y: -halfL + 23.0 * px }
    ];
    headFace.forEach((pt, i) => {
      const sc = screws.find((s) => s.id === `os_h${i}`);
      prims.drawCombiHolePx(ctx, pt.x, pt.y, 2.2 * px, 2.2 * px, 0, stroke, sc, showAxial);
    });
    for (let i = 0; i < shaftCount; i++) {
      const t = shaftCount > 1 ? i / (shaftCount - 1) : 0.5;
      const cy = yShaftTop + (yShaftBot - yShaftTop) * t;
      const sc = screws.find((s) => s.id === `os_s${i}`);
      prims.drawCombiHolePx(ctx, 0, cy, 2.1 * px, 3.1 * px, 0, stroke, sc, showAxial);
    }
  } else {
    const yShaftTop = -halfL + 10 * px;
    const yShaftBot = halfL - 62 * px;

    ctx.beginPath();
    ctx.moveTo(-sw * 0.78, -halfL + 5 * px);
    ctx.quadraticCurveTo(0, -halfL - 2.5 * px, sw * 0.78, -halfL + 5 * px);
    ctx.lineTo(sw, yShaftBot);
    ctx.bezierCurveTo(sw + 1 * px, halfL - 36 * px, hw, halfL - 26 * px, hw - 1.5 * px, halfL - 12 * px);
    ctx.quadraticCurveTo(hw * 0.6, halfL + 1.5 * px, 0, halfL + 2.5 * px);
    ctx.quadraticCurveTo(-hw * 0.6, halfL + 1.5 * px, -hw + 1.5 * px, halfL - 12 * px);
    ctx.bezierCurveTo(-hw, halfL - 26 * px, -sw - 1 * px, halfL - 36 * px, -sw, yShaftBot);
    ctx.closePath();
    prims.fillAndStrokeWithHalo(ctx, stroke, fill, lw);

    for (let i = 0; i < shaftCount; i++) {
      const t = shaftCount > 1 ? i / (shaftCount - 1) : 0.5;
      const cy = yShaftTop + (yShaftBot - yShaftTop) * t;
      const sc = screws.find((s) => s.id === `os_s${i}`);
      prims.drawCombiHolePx(ctx, 0, cy, 2.1 * px, 3.1 * px, 0, stroke, sc, showAxial);
    }
    const headFace = [
      { x: 0, y: halfL - 28.0 * px },
      { x: -8.5 * px, y: halfL - 14.0 * px },
      { x: 0, y: halfL - 11.5 * px },
      { x: 8.5 * px, y: halfL - 14.0 * px }
    ];
    headFace.forEach((pt, i) => {
      const sc = screws.find((s) => s.id === `os_h${i}`);
      prims.drawCombiHolePx(ctx, pt.x, pt.y, 2.2 * px, 2.2 * px, 0, stroke, sc, showAxial);
    });
  }

  prims.renderAdvancedScrews(ctx, px, item, lw, opts);
}

function drawProxFemurFnsPlate(ctx, px, item, stroke, fill, lw, opts, prims) {
  const fSpec = getProxFemurFnsVariantSpec(item.fnsVariant || 'fns_130');
  const isProfile = item.viewMode === 'profile';
  const isLowProfile = item.lowProfile !== false;
  const holes = Number(item.holes || fSpec.defaultHoles);
  const len = getProxFemurFnsLengthMm(fSpec.id, holes) * Number(item.lengthScale || 1) * px;
  const halfL = len / 2;
  const ws = Number(item.widthScale || 1);
  const screws = Array.isArray(item.screws) && item.screws.length > 0 ? item.screws : buildSpecialtyImplantScrews(item, []);
  const showAxial = item.showScrews !== false;

  // --- A. FNS 130° (FEMORAL NECK SYSTEM) ---
  if (fSpec.id === 'fns_130') {
    const distCount = clamp(holes, 1, 2);
    const yBarrel = -halfL + 15 * px;

    if (!isProfile) {
      // AP: placa compacta lateral sobre cortical lateral + cilindro/barril 130°
      const thick = 4.4 * ws * px;
      const halfT = thick / 2;

      ctx.beginPath();
      ctx.moveTo(-halfT, -halfL + 5 * px);
      ctx.quadraticCurveTo(0, -halfL - 2 * px, halfT, -halfL + 5 * px);
      ctx.lineTo(halfT, halfL - 5 * px);
      ctx.quadraticCurveTo(0, halfL + 2.5 * px, -halfT, halfL - 5 * px);
      ctx.closePath();
      prims.fillAndStrokeWithHalo(ctx, stroke, fill, lw);

      // Barril guía 130° sobresaliendo medialmente hacia el cuello femoral
      const bLen = 19 * px;
      const bRad = 220 * RAD_PER_DEG;
      const bx2 = Math.cos(bRad) * bLen;
      const by2 = yBarrel + Math.sin(bRad) * bLen;
      ctx.beginPath();
      ctx.moveTo(0, yBarrel);
      ctx.lineTo(bx2, by2);
      prims.strokeLineWithHalo(ctx, stroke, Math.max(5.0, 6.2 * ws * px));

      prims.renderAdvancedScrews(ctx, px, item, lw, opts);
      return;
    }

    // Lateral: vista de frente de la placa compacta + perno y AR proyectándose hacia el cuello
    const sw = 6.6 * ws * px;
    ctx.beginPath();
    ctx.moveTo(-sw * 0.72, -halfL + 5 * px);
    ctx.quadraticCurveTo(0, -halfL - 2 * px, sw * 0.72, -halfL + 5 * px);
    ctx.lineTo(sw, halfL - 5 * px);
    ctx.quadraticCurveTo(0, halfL + 2.5 * px, -sw, halfL - 5 * px);
    ctx.closePath();
    prims.fillAndStrokeWithHalo(ctx, stroke, fill, lw);

    for (let i = 0; i < distCount; i++) {
      const cy = distCount === 1 ? halfL - 12 * px : (i === 0 ? halfL - 26 * px : halfL - 10 * px);
      const sc = screws.find((s) => s.id === `fn_s${i}`);
      prims.drawCombiHolePx(ctx, 0, cy, 2.2 * px, 2.2 * px, 0, stroke, sc, showAxial);
    }

    prims.renderAdvancedScrews(ctx, px, item, lw, opts);
    return;
  }

  // --- B. PFLCP (PLACA BLOQUEADA FÉMUR PROXIMAL 4.5 MM) ---
  if (fSpec.id === 'pflcp_prox_femur') {
    const shaftCount = Math.max(3, holes - 3);
    const yShaftTop = -halfL + 64 * px;
    const yShaftBot = halfL - 12 * px;

    if (!isProfile) {
      const thick = 4.5 * ws * px;
      const halfT = thick / 2;
      const notchD = thick * 0.42;
      const flareX = 5.6 * px;

      ctx.beginPath();
      ctx.moveTo(flareX - halfT, -halfL + 5 * px);
      ctx.quadraticCurveTo(flareX, -halfL - 2.5 * px, flareX + halfT, -halfL + 5 * px);
      ctx.bezierCurveTo(flareX + halfT, -halfL + 26 * px, halfT, -halfL + 46 * px, halfT, yShaftTop);
      ctx.lineTo(halfT, halfL - 6 * px);
      ctx.quadraticCurveTo(0, halfL + 3 * px, -halfT, halfL - 6 * px);
      if (isLowProfile && shaftCount >= 2) {
        const step = (yShaftBot - yShaftTop) / (shaftCount - 1);
        const footHalf = Math.min(2.6 * px, step * 0.24);
        for (let i = shaftCount - 1; i >= 1; i--) {
          const yLow = yShaftTop + step * i - footHalf;
          const yHigh = yShaftTop + step * (i - 1) + footHalf;
          ctx.lineTo(-halfT, yLow);
          if (yLow > yHigh + 1) {
            const span = yLow - yHigh;
            ctx.bezierCurveTo(-halfT + notchD, yLow - span * 0.18, -halfT + notchD, yHigh + span * 0.18, -halfT, yHigh);
          }
        }
      }
      ctx.lineTo(-halfT, yShaftTop);
      ctx.bezierCurveTo(-halfT, -halfL + 46 * px, flareX - halfT, -halfL + 26 * px, flareX - halfT, -halfL + 5 * px);
      ctx.closePath();
      prims.fillAndStrokeWithHalo(ctx, stroke, fill, lw);

      prims.renderAdvancedScrews(ctx, px, item, lw, opts);
      return;
    }

    // Lateral: cabeza trocantérica en triángulo invertido + cuerpo diafisario
    const sw = 7.2 * ws * px;
    const hw = 14.5 * ws * px;
    ctx.beginPath();
    ctx.moveTo(-hw * 0.72, -halfL + 5 * px);
    ctx.quadraticCurveTo(0, -halfL - 3 * px, hw * 0.72, -halfL + 5 * px);
    ctx.bezierCurveTo(hw, -halfL + 22 * px, sw + 2 * px, -halfL + 46 * px, sw, yShaftTop);
    ctx.lineTo(sw, halfL - 6 * px);
    ctx.quadraticCurveTo(0, halfL + 3 * px, -sw, halfL - 6 * px);
    ctx.lineTo(-sw, yShaftTop);
    ctx.bezierCurveTo(-sw - 2 * px, -halfL + 46 * px, -hw, -halfL + 22 * px, -hw * 0.72, -halfL + 5 * px);
    ctx.closePath();
    prims.fillAndStrokeWithHalo(ctx, stroke, fill, lw);

    const pYs = [-halfL + 11 * px, -halfL + 26 * px, -halfL + 42 * px];
    pYs.forEach((py, i) => {
      const sc = screws.find((s) => s.id === `fn_p${i}`);
      prims.drawCombiHolePx(ctx, (i - 1) * 4.5 * px, py, 2.6 * px, 2.6 * px, 0, stroke, sc, showAxial);
    });
    for (let i = 0; i < shaftCount; i++) {
      const t = shaftCount > 1 ? i / (shaftCount - 1) : 0.5;
      const cy = yShaftTop + (yShaftBot - yShaftTop) * t;
      const sc = screws.find((s) => s.id === `fn_s${i}`);
      prims.drawCombiHolePx(ctx, 0, cy, 2.2 * px, 3.1 * px, 0, stroke, sc, showAxial);
    }
    prims.renderAdvancedScrews(ctx, px, item, lw, opts);
    return;
  }

  // --- C. SISTEMA DCS 95° (DYNAMIC CONDYLAR SCREW) ---
  const shaftCount = Math.max(4, holes - 2);
  const yShaftTop = -halfL + 48 * px;
  const yShaftBot = halfL - 11 * px;

  if (!isProfile) {
    const thick = 4.8 * ws * px;
    const halfT = thick / 2;
    const notchD = thick * 0.4;

    ctx.beginPath();
    ctx.moveTo(-halfT, -halfL + 5 * px);
    ctx.quadraticCurveTo(0, -halfL - 2.5 * px, halfT, -halfL + 5 * px);
    ctx.lineTo(halfT, halfL - 6 * px);
    ctx.quadraticCurveTo(0, halfL + 3 * px, -halfT, halfL - 6 * px);
    if (isLowProfile && shaftCount >= 2) {
      const step = (yShaftBot - yShaftTop) / (shaftCount - 1);
      const footHalf = Math.min(2.5 * px, step * 0.24);
      for (let i = shaftCount - 1; i >= 1; i--) {
        const yLow = yShaftTop + step * i - footHalf;
        const yHigh = yShaftTop + step * (i - 1) + footHalf;
        ctx.lineTo(-halfT, yLow);
        if (yLow > yHigh + 1) {
          const span = yLow - yHigh;
          ctx.bezierCurveTo(-halfT + notchD, yLow - span * 0.18, -halfT + notchD, yHigh + span * 0.18, -halfT, yHigh);
        }
      }
    }
    ctx.closePath();
    prims.fillAndStrokeWithHalo(ctx, stroke, fill, lw);

    // Barril DCS 95° (25 mm)
    const bLen = 25 * px;
    const bRad = 185 * RAD_PER_DEG;
    const yLag = -halfL + 16 * px;
    ctx.beginPath();
    ctx.moveTo(0, yLag);
    ctx.lineTo(Math.cos(bRad) * bLen, yLag + Math.sin(bRad) * bLen);
    prims.strokeLineWithHalo(ctx, stroke, Math.max(6.0, 8.2 * ws * px));

    prims.renderAdvancedScrews(ctx, px, item, lw, opts);
    return;
  }

  // Lateral DCS 95°
  const sw = 7.6 * ws * px;
  ctx.beginPath();
  ctx.moveTo(-sw * 0.82, -halfL + 5 * px);
  ctx.quadraticCurveTo(0, -halfL - 2.5 * px, sw * 0.82, -halfL + 5 * px);
  ctx.lineTo(sw, halfL - 6 * px);
  ctx.quadraticCurveTo(0, halfL + 3 * px, -sw, halfL - 6 * px);
  ctx.closePath();
  prims.fillAndStrokeWithHalo(ctx, stroke, fill, lw);

  const scLag = screws.find((s) => s.id === 'fn_lag');
  const scAr = screws.find((s) => s.id === 'fn_ar');
  prims.drawCombiHolePx(ctx, 0, -halfL + 16 * px, 4.0 * px, 4.0 * px, 0, stroke, scLag, showAxial);
  prims.drawCombiHolePx(ctx, 0, -halfL + 32 * px, 2.5 * px, 2.5 * px, 0, stroke, scAr, showAxial);
  for (let i = 0; i < shaftCount; i++) {
    const t = shaftCount > 1 ? i / (shaftCount - 1) : 0.5;
    const cy = yShaftTop + (yShaftBot - yShaftTop) * t;
    const sc = screws.find((s) => s.id === `fn_s${i}`);
    prims.drawCombiHolePx(ctx, 0, cy, 2.2 * px, 3.1 * px, 0, stroke, sc, showAxial);
  }
  prims.renderAdvancedScrews(ctx, px, item, lw, opts);
}

export function drawSpecialtyTraumaImplant(ctx, px, item, stroke, fill, lw, opts, prims) {
  switch (item.type) {
    case 'k_wire_free':
      drawKWireFree(ctx, px, item, stroke, fill, lw, prims);
      return true;
    case 'cortical_button':
      drawCorticalButton(ctx, px, item, stroke, fill, lw, prims);
      return true;
    case 'plate_osteotomy_tomofix':
      drawOsteotomyTomofixPlate(ctx, px, item, stroke, fill, lw, opts, prims);
      return true;
    case 'plate_prox_femur_fns':
      drawProxFemurFnsPlate(ctx, px, item, stroke, fill, lw, opts, prims);
      return true;
    default:
      return false;
  }
}

export function describeSpecialtyTraumaImplant(item, viewLabel) {
  const side = item.flipped === -1 ? 'Izq.' : 'Der.';
  const lpTag = item.lowProfile !== false ? ' Bajo Perfil' : '';
  const screws = Array.isArray(item.screws) ? item.screws : [];
  const active = screws.filter((s) => s.active);
  const scTag = screws.length ? ` · ${active.length}/${screws.length} torn.` : '';

  if (item.type === 'k_wire_free') {
    const v = item.variant === 'threaded_tip' ? 'Roscada' : 'Lisa';
    return `Aguja K ${v} (${viewLabel}) · Ø${item.diameterMm || 1.6} × ${Math.round((item.lengthMm || 110) * (item.lengthScale || 1))} mm`;
  }
  if (item.type === 'cortical_button') {
    const bSpec = getCorticalButtonVariantSpec(item.buttonVariant || 'syndesmosis');
    const cnt = clamp(Number(item.buttonCount || 1), 1, 2);
    return `${cnt}× Botón Cortical ${bSpec.shortLabel} (${viewLabel}) · ${Math.round((item.lengthMm || bSpec.defaultLenMm) * (item.lengthScale || 1))} mm`;
  }
  if (item.type === 'plate_osteotomy_tomofix') {
    const oSpec = getOsteotomyVariantSpec(item.osteotomyVariant || 'hto_medial_tibia');
    return `Placa ${oSpec.shortLabel}${lpTag} (${side}, ${viewLabel}) · ${item.holes || oSpec.defaultHoles} orif.${scTag}`;
  }
  if (item.type === 'plate_prox_femur_fns') {
    const fSpec = getProxFemurFnsVariantSpec(item.fnsVariant || 'fns_130');
    return `${fSpec.shortLabel}${lpTag} (${side}, ${viewLabel}) · ${item.holes || fSpec.defaultHoles} orif.${scTag}`;
  }
  return null;
}
