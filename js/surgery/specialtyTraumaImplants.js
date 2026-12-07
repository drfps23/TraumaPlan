/**
 * TraumaPlan — Implantes Especializados de Osteosíntesis (specialtyTraumaImplants.js)
 * Módulo extensible acoplado a advancedTraumaImplants.js (arquitectura modular sin ciclos).
 *
 * Fase 1:
 *  - Agujas de Kirschner libres (Ø1.2–2.5 mm · Punta Trocar Lisa / Roscada · Cola doblada)
 *  - Sistema de Botón Cortical / Suspensión (Sindesmosis TightRope / AC Dog Bone · 1–2 haces)
 *  - Placa de Osteotomía HTO / DFO (TomoFix Tibia Medial / Fémur Distal · puente sólido)
 *  - FNS 130° (Cuello Femoral) · Placa Fémur Proximal (PFLCP) · Sistema DCS 95°
 *
 * Fase 2:
 *  - Clavo Tibiotalocalcáneo (TTC / Retrógrado de Retropié · Bloqueos Tibiales, Astragalino y Calcáneo PA/ML)
 *  - Placa Anatómica de Rótula (Malla / Estrella 2.7 mm y Canasta / Polo Inferior · AP / Lateral)
 *  - Mini-Fragmentos Mano, Pie y Codo 2.0/2.4 mm (Cabeza Radial · Puente Lisfranc · Gancho 5º MTC · Metacarpiano · Grapa Compresión)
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
   ESPECIFICACIONES DE VARIANTES (FASE 1 + FASE 2)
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

/* --- FASE 2 VARIANTES --- */

export const PATELLA_MESH_VARIANTS = [
  {
    id: 'patella_star',
    label: 'Estrella / Araña Anatómica Rótula (2.7 mm · 8 orif.)',
    shortLabel: 'Rótula Estrella',
    defaultLenMm: 46,
    defaultWidthMm: 38
  },
  {
    id: 'patella_basket',
    label: 'Malla / Canasta con Ganchos Polo Inf. (2.7 mm · 8 orif.)',
    shortLabel: 'Rótula Canasta',
    defaultLenMm: 48,
    defaultWidthMm: 36
  }
];

export function getPatellaMeshVariantSpec(id) {
  return PATELLA_MESH_VARIANTS.find((v) => v.id === id) || PATELLA_MESH_VARIANTS[0];
}

export const MINI_FRAG_VARIANTS = [
  {
    id: 'radial_head_t',
    label: 'Placa Cabeza / Cuello Radial (Zona Segura 2.0 mm)',
    shortLabel: 'Cabeza Radial',
    systemMm: 2.0,
    holeOptions: [5, 6],
    defaultHoles: 5,
    headCount: 3,
    baseLenMm: 34,
    pitchMm: 6.5
  },
  {
    id: 'lisfranc_bridge',
    label: 'Placa Puente Dorsal de Lisfranc (C1–M2 · 2.4 mm)',
    shortLabel: 'Puente Lisfranc',
    systemMm: 2.4,
    holeOptions: [4, 6],
    defaultHoles: 4,
    headCount: 2,
    baseLenMm: 38,
    pitchMm: 7.5
  },
  {
    id: 'fifth_mt_hook',
    label: 'Placa Gancho 5º Metatarsiano (Base / Jones · 2.4 mm)',
    shortLabel: 'Gancho 5º MTC',
    systemMm: 2.4,
    holeOptions: [4, 5],
    defaultHoles: 4,
    headCount: 1,
    baseLenMm: 38,
    pitchMm: 7.5
  },
  {
    id: 'metacarpal_mini',
    label: 'Mini-Placa Recta Mano / Falange (2.0 mm)',
    shortLabel: 'Mano / Falange',
    systemMm: 2.0,
    holeOptions: [4, 5, 6],
    defaultHoles: 4,
    headCount: 0,
    baseLenMm: 30,
    pitchMm: 6.5
  },
  {
    id: 'compression_staple',
    label: 'Grapa de Compresión Nitinol / Acero (Akin / Artrodesis)',
    shortLabel: 'Grapa Compresión',
    systemMm: 2.0,
    holeOptions: [0],
    defaultHoles: 0,
    headCount: 0,
    baseLenMm: 16,
    defaultWidthMm: 14,
    pitchMm: 0
  }
];

export function getMiniFragVariantSpec(id) {
  return MINI_FRAG_VARIANTS.find((v) => v.id === id) || MINI_FRAG_VARIANTS[0];
}

export function getMiniFragLengthMm(variantId, holes) {
  const v = getMiniFragVariantSpec(variantId);
  if (v.id === 'compression_staple') return v.baseLenMm;
  const h = Number(holes || v.defaultHoles);
  return Math.round(v.baseLenMm + (h - v.defaultHoles) * v.pitchMm);
}

/* ============================================================
   CATÁLOGO DE IMPLANTES ESPECIALIZADOS (FASE 1 + FASE 2)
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
  },
  nail_ttc_hindfoot: {
    id: 'nail_ttc_hindfoot',
    name: 'Clavo Tibiotalocalcáneo (TTC Retropié)',
    shortName: 'Clavo TTC',
    category: 'Retrógrado Retropié · Bloq. Tibial, Talar y Calcáneo PA/ML · AP/Lat',
    menuGroup: 'nails',
    viewLabels: { front: 'AP', profile: 'Lateral' },
    diaOptionsMm: [10, 11, 12, 13],
    lenOptionsMm: [150, 180, 200, 250, 300],
    defaults: {
      ...BASE_VISUAL,
      color: '#ff2a85',
      diameterMm: 11,
      lengthMm: 180,
      proxScrews: 2,
      distScrews: 3
    }
  },
  plate_patella_mesh: {
    id: 'plate_patella_mesh',
    name: 'Placa Anatómica de Rótula (Malla / Estrella 2.7)',
    shortName: 'Malla Rótula',
    category: 'Estrella / Canasta Polo Inf. 2.7 mm · Tornillos AP en Perfil · AP/Lat',
    menuGroup: 'plates',
    viewLabels: { front: 'AP', profile: 'Lateral' },
    patellaVariants: PATELLA_MESH_VARIANTS,
    defaults: {
      ...BASE_VISUAL,
      color: '#00e5ff',
      patellaVariant: 'patella_star',
      systemMm: 2.7,
      holes: 8,
      widthMm: 38,
      lengthMm: 46
    }
  },
  plate_mini_frag: {
    id: 'plate_mini_frag',
    name: 'Mini-Fragmentos Mano, Pie y Codo (2.0 / 2.4 mm)',
    shortName: 'Mini-Frag. 2.0/2.4',
    category: 'Cabeza Radial · Lisfranc · Gancho 5º MTC · Metacarpiano · Grapa',
    menuGroup: 'plates',
    viewLabels: { front: 'AP', profile: 'Lateral' },
    miniVariants: MINI_FRAG_VARIANTS,
    holeOptions: [4, 5, 6],
    defaults: {
      ...BASE_VISUAL,
      color: '#22ff66',
      miniVariant: 'radial_head_t',
      systemMm: 2.0,
      holes: 5,
      widthMm: 14,
      lengthMm: 34
    }
  }
};

export function isSpecialtyTraumaType(type) {
  return Boolean(SPECIALTY_TRAUMA_CATALOG[type]);
}

export function isSpecialtyNoScrewType(type, item = null) {
  if (type === 'k_wire_free' || type === 'cortical_button') return true;
  if (type === 'plate_mini_frag' && item?.miniVariant === 'compression_staple') return true;
  return false;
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
  if (!item || !isSpecialtyTraumaType(item.type) || isSpecialtyNoScrewType(item.type, item)) {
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

  /* --- FASE 2: CLAVO TTC RETROPIÉ --- */
  if (item.type === 'nail_ttc_hindfoot') {
    const pCount = clamp(Number(item.proxScrews ?? 2), 1, 2);
    const dCount = clamp(Number(item.distScrews ?? 3), 2, 3);

    for (let i = 0; i < pCount; i++) {
      out.push(
        mergePrev({
          id: `ttc_t${i}`,
          shortLabel: `T${i + 1}`,
          label: `Bloqueo Tibial Proximal ML #${i + 1}`,
          role: 'shaft',
          active: true,
          lockType: 'cortical',
          supportsLockToggle: false,
          diameterMm: 5.0,
          lengthMm: 40,
          minLenMm: 22,
          maxLenMm: 70,
          maxVarAngleDeg: 6,
          color: '#00e5ff'
        })
      );
    }

    const distDefs = [
      { id: 'ttc_a0', sl: 'A1', lb: 'Bloqueo Astragalino (Talar ML)', len: 52, col: '#00e5ff' },
      { id: 'ttc_c0', sl: 'C1', lb: 'Bloqueo Calcáneo Posteroanterior (PA)', len: 68, col: '#22ff66' },
      { id: 'ttc_c1', sl: 'C2', lb: 'Bloqueo Calcáneo Lateral-Medial (ML)', len: 48, col: '#ffee00' }
    ];
    for (let i = 0; i < dCount; i++) {
      const d = distDefs[i];
      out.push(
        mergePrev({
          id: d.id,
          shortLabel: d.sl,
          label: d.lb,
          role: 'head',
          active: true,
          lockType: 'cortical',
          supportsLockToggle: false,
          diameterMm: 5.0,
          lengthMm: d.len,
          minLenMm: 24,
          maxLenMm: 95,
          maxVarAngleDeg: 8,
          color: d.col
        })
      );
    }
    return out;
  }

  /* --- FASE 2: PLACA ANATÓMICA DE RÓTULA (MALLA / ESTRELLA 2.7 MM) --- */
  if (item.type === 'plate_patella_mesh') {
    const isBasket = item.patellaVariant === 'patella_basket';
    const defs = isBasket
      ? [
          { id: 'pm_0', sl: 'S1', lb: 'Polo Superior Lat.', len: 20, col: '#00e5ff' },
          { id: 'pm_1', sl: 'S2', lb: 'Polo Superior Med.', len: 20, col: '#00e5ff' },
          { id: 'pm_2', sl: 'M1', lb: 'Borde Lateral Sup.', len: 22, col: '#ffee00' },
          { id: 'pm_3', sl: 'M2', lb: 'Borde Medial Sup.', len: 22, col: '#ffee00' },
          { id: 'pm_4', sl: 'L1', lb: 'Borde Lateral Inf.', len: 20, col: '#ffee00' },
          { id: 'pm_5', sl: 'L2', lb: 'Borde Medial Inf.', len: 20, col: '#ffee00' },
          { id: 'pm_6', sl: 'I1', lb: 'Polo Inferior / Gancho Lat.', len: 18, col: '#22ff66' },
          { id: 'pm_7', sl: 'I2', lb: 'Polo Inferior / Gancho Med.', len: 18, col: '#22ff66' }
        ]
      : [
          { id: 'pm_0', sl: 'S1', lb: 'Polo Superior Lat.', len: 20, col: '#00e5ff' },
          { id: 'pm_1', sl: 'S2', lb: 'Polo Superior Med.', len: 20, col: '#00e5ff' },
          { id: 'pm_2', sl: 'M1', lb: 'Brazo Lateral', len: 22, col: '#ffee00' },
          { id: 'pm_3', sl: 'M2', lb: 'Brazo Medial', len: 22, col: '#ffee00' },
          { id: 'pm_4', sl: 'C1', lb: 'Anillo Central Sup.', len: 23, col: '#00e5ff' },
          { id: 'pm_5', sl: 'C2', lb: 'Anillo Central Inf.', len: 22, col: '#00e5ff' },
          { id: 'pm_6', sl: 'I1', lb: 'Polo Inferior Lat.', len: 18, col: '#22ff66' },
          { id: 'pm_7', sl: 'I2', lb: 'Polo Inferior Med.', len: 18, col: '#22ff66' }
        ];
    defs.forEach((d) => {
      out.push(
        mergePrev({
          id: d.id,
          shortLabel: d.sl,
          label: d.lb,
          role: 'head',
          active: true,
          lockType: 'locking',
          supportsLockToggle: true,
          diameterMm: 2.7,
          lengthMm: d.len,
          minLenMm: 10,
          maxLenMm: 36,
          maxVarAngleDeg: 15,
          color: d.col
        })
      );
    });
    return out;
  }

  /* --- FASE 2: MINI-FRAGMENTOS MANO, PIE Y CODO (2.0 / 2.4 MM) --- */
  if (item.type === 'plate_mini_frag') {
    const mSpec = getMiniFragVariantSpec(item.miniVariant || 'radial_head_t');
    const holes = Number(item.holes || mSpec.defaultHoles);
    const dia = mSpec.systemMm || 2.0;

    if (mSpec.id === 'radial_head_t') {
      for (let i = 0; i < 3; i++) {
        out.push(
          mergePrev({
            id: `mf_h${i}`,
            shortLabel: `C${i + 1}`,
            label: `Cabeza Radial Subcondral #${i + 1}`,
            role: 'head',
            active: true,
            lockType: 'locking',
            supportsLockToggle: true,
            diameterMm: 2.0,
            lengthMm: 16,
            minLenMm: 8,
            maxLenMm: 28,
            maxVarAngleDeg: 15,
            color: '#00e5ff'
          })
        );
      }
      const shaftCount = Math.max(2, holes - 3);
      for (let i = 0; i < shaftCount; i++) {
        out.push(
          mergePrev({
            id: `mf_s${i}`,
            shortLabel: `${i + 1}`,
            label: `Cuello / Diáfisis Radial #${i + 1}`,
            role: 'shaft',
            active: true,
            lockType: 'locking',
            supportsLockToggle: true,
            diameterMm: 2.0,
            lengthMm: 14,
            minLenMm: 8,
            maxLenMm: 26,
            maxVarAngleDeg: 15,
            color: '#ffee00'
          })
        );
      }
      return out;
    }

    if (mSpec.id === 'lisfranc_bridge') {
      const half = Math.max(2, Math.floor(holes / 2));
      for (let i = 0; i < half; i++) {
        out.push(
          mergePrev({
            id: `mf_p${i}`,
            shortLabel: `C${i + 1}`,
            label: `Cuña Medial (C1) #${i + 1}`,
            role: 'head',
            active: true,
            lockType: 'locking',
            supportsLockToggle: true,
            diameterMm: 2.4,
            lengthMm: 22,
            minLenMm: 10,
            maxLenMm: 36,
            maxVarAngleDeg: 15,
            color: '#00e5ff'
          })
        );
      }
      for (let i = 0; i < half; i++) {
        out.push(
          mergePrev({
            id: `mf_d${i}`,
            shortLabel: `M${i + 1}`,
            label: `Metatarsiano (M1/M2) #${i + 1}`,
            role: 'shaft',
            active: true,
            lockType: 'locking',
            supportsLockToggle: true,
            diameterMm: 2.4,
            lengthMm: 16,
            minLenMm: 10,
            maxLenMm: 32,
            maxVarAngleDeg: 15,
            color: '#ffee00'
          })
        );
      }
      return out;
    }

    if (mSpec.id === 'fifth_mt_hook') {
      out.push(
        mergePrev({
          id: 'mf_h0',
          shortLabel: 'B1',
          label: 'Base / Tuberosidad 5º MTC',
          role: 'head',
          active: true,
          lockType: 'locking',
          supportsLockToggle: true,
          diameterMm: 2.4,
          lengthMm: 20,
          minLenMm: 10,
          maxLenMm: 34,
          maxVarAngleDeg: 15,
          color: '#00e5ff'
        })
      );
      const shaftCount = Math.max(3, holes - 1);
      for (let i = 0; i < shaftCount; i++) {
        out.push(
          mergePrev({
            id: `mf_s${i}`,
            shortLabel: `${i + 1}`,
            label: `Diáfisis 5º MTC #${i + 1}`,
            role: 'shaft',
            active: true,
            lockType: 'locking',
            supportsLockToggle: true,
            diameterMm: 2.4,
            lengthMm: 14,
            minLenMm: 8,
            maxLenMm: 28,
            maxVarAngleDeg: 15,
            color: '#ffee00'
          })
        );
      }
      return out;
    }

    // metacarpal_mini
    for (let i = 0; i < holes; i++) {
      out.push(
        mergePrev({
          id: `mf_s${i}`,
          shortLabel: `${i + 1}`,
          label: `Mini-Orificio Mano/Falange #${i + 1}`,
          role: 'shaft',
          active: true,
          lockType: 'locking',
          supportsLockToggle: true,
          diameterMm: dia,
          lengthMm: 12,
          minLenMm: 6,
          maxLenMm: 24,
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
    const len = Number(screw.lengthMm || 24);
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
      const distCount = clamp(holes, 1, 2);
      const yBarrel = -halfL + 15;
      screws.forEach((sc) => {
        if (sc.id === 'fn_bolt') {
          if (!isProfile) {
            pushEntry(sc, { x: 0, y: yBarrel }, 220 * RAD_PER_DEG, true);
          } else {
            pushEntry(sc, { x: 0, y: yBarrel }, 265 * RAD_PER_DEG, true);
          }
        } else if (sc.id === 'fn_ar') {
          if (!isProfile) {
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
        { x: 5.2, y: -halfL + 11, ang: 186 },
        { x: 4.0, y: -halfL + 26, ang: 210 },
        { x: 1.8, y: -halfL + 42, ang: 225 }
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

  /* --- FASE 2: CLAVO TTC RETROPIÉ --- */
  if (item.type === 'nail_ttc_hindfoot') {
    const len = Number(item.lengthMm || 180) * ls;
    const halfL = len / 2;
    const valgusShift = isProfile ? 0 : 4.2;
    const proxYs = [-halfL + 22, -halfL + 38];

    screws.forEach((sc) => {
      if (sc.id.startsWith('ttc_t')) {
        const i = parseInt(sc.id.replace('ttc_t', ''), 10) || 0;
        const cy = proxYs[i] ?? proxYs[0];
        const showLong = !isProfile;
        const origin = showLong ? { x: -sc.lengthMm / 2, y: cy } : { x: 0, y: cy };
        pushEntry(sc, origin, 0, showLong);
      } else if (sc.id === 'ttc_a0') {
        // Astrágalo ML
        const cy = halfL - 44;
        const cx = valgusShift * 0.55;
        const showLong = !isProfile;
        const origin = showLong ? { x: cx - sc.lengthMm / 2, y: cy } : { x: cx, y: cy };
        pushEntry(sc, origin, 0, showLong);
      } else if (sc.id === 'ttc_c0') {
        // Calcáneo PA (longitudinal en Lateral, axial en AP)
        const cy = halfL - 25;
        const cx = valgusShift * 0.85;
        const showLong = isProfile;
        const rad = 186 * RAD_PER_DEG; // posterior (+x) hacia anterior (-x) ligeramente ascendente
        const origin = showLong ? { x: cx + 26, y: cy + 3 } : { x: cx, y: cy };
        pushEntry(sc, origin, rad, showLong);
      } else if (sc.id === 'ttc_c1') {
        // Calcáneo ML (longitudinal en AP, axial en Lateral)
        const cy = halfL - 13;
        const cx = valgusShift;
        const showLong = !isProfile;
        const origin = showLong ? { x: cx - sc.lengthMm / 2, y: cy } : { x: cx, y: cy };
        pushEntry(sc, origin, 0, showLong);
      }
    });
    return res;
  }

  /* --- FASE 2: PLACA ANATÓMICA DE RÓTULA (MALLA / ESTRELLA 2.7 MM) --- */
  if (item.type === 'plate_patella_mesh') {
    const isBasket = item.patellaVariant === 'patella_basket';
    const pSpec = getPatellaMeshVariantSpec(item.patellaVariant || 'patella_star');
    const len = Number(item.lengthMm || pSpec.defaultLenMm) * ls;
    const wid = Number(item.widthMm || pSpec.defaultWidthMm) * ws;
    const halfL = len / 2;
    const halfW = wid / 2;

    const faceCoords = isBasket
      ? [
          { x: -halfW * 0.42, y: -halfL * 0.72 },
          { x: halfW * 0.42, y: -halfL * 0.72 },
          { x: -halfW * 0.76, y: -halfL * 0.22 },
          { x: halfW * 0.76, y: -halfL * 0.22 },
          { x: -halfW * 0.68, y: halfL * 0.30 },
          { x: halfW * 0.68, y: halfL * 0.30 },
          { x: -halfW * 0.32, y: halfL * 0.72 },
          { x: halfW * 0.32, y: halfL * 0.72 }
        ]
      : [
          { x: -halfW * 0.42, y: -halfL * 0.76 },
          { x: halfW * 0.42, y: -halfL * 0.76 },
          { x: -halfW * 0.82, y: -halfL * 0.04 },
          { x: halfW * 0.82, y: -halfL * 0.04 },
          { x: 0, y: -halfL * 0.24 },
          { x: 0, y: halfL * 0.24 },
          { x: -halfW * 0.40, y: halfL * 0.74 },
          { x: halfW * 0.40, y: halfL * 0.74 }
        ];

    screws.forEach((sc, idx) => {
      const i = parseInt(sc.id.replace('pm_', ''), 10);
      const fc = faceCoords[Number.isFinite(i) ? i : idx] || faceCoords[0];
      if (!isProfile) {
        pushEntry(sc, { x: fc.x, y: fc.y }, 0, false);
      } else {
        // Lateral: placa sobre cortical anterior (-x) con tornillos proyectando hacia posterior (+x)
        const ny = fc.y / Math.max(1, halfL);
        const curveX = -5.2 * (1 - ny * ny * 0.72);
        const angDeg = ny * -8;
        pushEntry(sc, { x: curveX, y: fc.y }, angDeg * RAD_PER_DEG, true);
      }
    });
    return res;
  }

  /* --- FASE 2: MINI-FRAGMENTOS MANO, PIE Y CODO (2.0 / 2.4 MM) --- */
  if (item.type === 'plate_mini_frag') {
    const mSpec = getMiniFragVariantSpec(item.miniVariant || 'radial_head_t');
    const holes = Number(item.holes || mSpec.defaultHoles);
    const len = getMiniFragLengthMm(mSpec.id, holes) * ls;
    const halfL = len / 2;
    const halfT = 0.85 * ws;

    if (mSpec.id === 'radial_head_t') {
      const shaftCount = Math.max(2, holes - 3);
      const yShaftTop = -halfL + 14;
      const yShaftBot = halfL - 5;
      const headXs = [-5.5, 0, 5.5];

      screws.forEach((sc) => {
        if (sc.id.startsWith('mf_h')) {
          const i = parseInt(sc.id.replace('mf_h', ''), 10) || 0;
          if (!isProfile) {
            pushEntry(sc, { x: headXs[i] ?? 0, y: -halfL + 5.5 }, 0, false);
          } else {
            const dy = -halfL + 3.8 + i * 3.0;
            pushEntry(sc, { x: -1.4, y: dy }, (-4 + i * 4) * RAD_PER_DEG, true);
          }
        } else if (sc.id.startsWith('mf_s')) {
          const i = parseInt(sc.id.replace('mf_s', ''), 10) || 0;
          const t = shaftCount > 1 ? i / (shaftCount - 1) : 0.5;
          const cy = yShaftTop + (yShaftBot - yShaftTop) * t;
          pushEntry(sc, { x: isProfile ? -halfT * 0.5 : 0, y: cy }, 0, isProfile);
        }
      });
      return res;
    }

    if (mSpec.id === 'lisfranc_bridge') {
      const half = Math.max(2, Math.floor(holes / 2));
      const proxYs = half === 2 ? [-halfL + 5.5, -halfL + 12.5] : [-halfL + 4.5, -halfL + 10.5, -halfL + 16.5];
      const distYs = half === 2 ? [halfL - 12.5, halfL - 5.5] : [halfL - 16.5, halfL - 10.5, halfL - 4.5];

      screws.forEach((sc) => {
        if (sc.id.startsWith('mf_p')) {
          const i = parseInt(sc.id.replace('mf_p', ''), 10) || 0;
          const cy = proxYs[i] ?? proxYs[0];
          pushEntry(sc, { x: isProfile ? -halfT * 0.5 : 0, y: cy }, 0, isProfile);
        } else if (sc.id.startsWith('mf_d')) {
          const i = parseInt(sc.id.replace('mf_d', ''), 10) || 0;
          const cy = distYs[i] ?? distYs[0];
          pushEntry(sc, { x: isProfile ? -halfT * 0.5 : 0, y: cy }, 0, isProfile);
        }
      });
      return res;
    }

    if (mSpec.id === 'fifth_mt_hook') {
      const shaftCount = Math.max(3, holes - 1);
      const yShaftTop = -halfL + 15.5;
      const yShaftBot = halfL - 5.5;
      screws.forEach((sc) => {
        if (sc.id === 'mf_h0') {
          pushEntry(sc, { x: isProfile ? -1.2 : 0, y: -halfL + 8.5 }, 10 * RAD_PER_DEG, isProfile);
        } else if (sc.id.startsWith('mf_s')) {
          const i = parseInt(sc.id.replace('mf_s', ''), 10) || 0;
          const t = shaftCount > 1 ? i / (shaftCount - 1) : 0.5;
          const cy = yShaftTop + (yShaftBot - yShaftTop) * t;
          pushEntry(sc, { x: isProfile ? -halfT * 0.5 : 0, y: cy }, 0, isProfile);
        }
      });
      return res;
    }

    // metacarpal_mini
    const yTop = -halfL + 5;
    const yBot = halfL - 5;
    screws.forEach((sc, idx) => {
      const i = parseInt(sc.id.replace('mf_s', ''), 10);
      const t = holes > 1 ? (Number.isFinite(i) ? i : idx) / (holes - 1) : 0.5;
      const cy = yTop + (yBot - yTop) * t;
      pushEntry(sc, { x: isProfile ? -halfT * 0.5 : 0, y: cy }, 0, isProfile);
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

  if (item.type === 'plate_mini_frag' && item.miniVariant === 'compression_staple') {
    const halfW = (Number(item.widthMm || 14) * Number(item.widthScale || 1)) / 2;
    return {
      rotate: { x: 0, y: -len / 2 - 14 },
      bendNodes: [],
      widthNode: item.viewMode !== 'profile' ? { x: halfW + 8, y: 0 } : null
    };
  }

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
      : item.type === 'plate_patella_mesh'
      ? (Number(item.widthMm || 38) * ws) / 2 + 10
      : item.type === 'plate_mini_frag'
      ? (item.miniVariant === 'compression_staple' ? (Number(item.widthMm || 14) * ws) / 2 + 10 : 16 * ws)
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
   FUNCIONES DE DIBUJO EN LIENZO — FASE 1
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

  const rHalf = Math.max(1.2, dia * 0.55);
  ctx.beginPath();
  ctx.moveTo(-rHalf, yTipStart);
  ctx.lineTo(rHalf, yTipStart);
  ctx.lineTo(0, halfL);
  ctx.closePath();
  prims.fillAndStrokeWithHalo(ctx, '#ffffff', stroke, Math.max(1.2, lw * 0.72));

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

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx, -halfL + btnH);
  ctx.lineTo(cx, halfL - btnH);
  ctx.strokeStyle = hexToRgba('#38bdf8', 0.42);
  ctx.lineWidth = Math.max(2.4, 2.8 * px);
  ctx.setLineDash([4, 3]);
  ctx.stroke();
  ctx.restore();

  const sOff = Math.max(1.6, 1.3 * px);
  ctx.beginPath();
  ctx.moveTo(cx - sOff, -halfL + btnH * 0.4);
  ctx.lineTo(cx - sOff, halfL - btnH * 0.4);
  ctx.moveTo(cx + sOff, -halfL + btnH * 0.4);
  ctx.lineTo(cx + sOff, halfL - btnH * 0.4);
  prims.strokeLineWithHalo(ctx, '#ffee00', Math.max(1.4, lw * 0.78));

  ctx.beginPath();
  if (isAc) {
    ctx.moveTo(cx - btnW / 2, -halfL + btnH * 0.6);
    ctx.quadraticCurveTo(cx, -halfL - btnH * 0.9, cx + btnW / 2, -halfL + btnH * 0.6);
    ctx.lineTo(cx + btnW / 2, -halfL + btnH * 1.45);
    ctx.quadraticCurveTo(cx, -halfL + btnH * 0.25, cx - btnW / 2, -halfL + btnH * 1.45);
    ctx.closePath();
  } else {
    ctx.rect(cx - btnW / 2, -halfL, btnW, btnH);
  }
  prims.fillAndStrokeWithHalo(ctx, stroke, fill, lw);

  ctx.beginPath();
  if (isAc) {
    ctx.moveTo(cx - botW / 2, halfL - btnH * 0.6);
    ctx.quadraticCurveTo(cx, halfL + btnH * 0.9, cx + botW / 2, halfL - btnH * 0.6);
    ctx.lineTo(cx + botW / 2, halfL - btnH * 1.45);
    ctx.quadraticCurveTo(cx, halfL - btnH * 0.25, cx - botW / 2, halfL - btnH * 1.45);
    ctx.closePath();
  } else {
    ctx.roundRect
      ? ctx.roundRect(cx - botW / 2, halfL - btnH, botW, btnH, btnH * 0.45)
      : ctx.rect(cx - botW / 2, halfL - btnH, botW, btnH);
  }
  prims.fillAndStrokeWithHalo(ctx, stroke, fill, lw);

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

  if (fSpec.id === 'fns_130') {
    const distCount = clamp(holes, 1, 2);
    const yBarrel = -halfL + 15 * px;

    if (!isProfile) {
      const thick = 4.4 * ws * px;
      const halfT = thick / 2;

      ctx.beginPath();
      ctx.moveTo(-halfT, -halfL + 5 * px);
      ctx.quadraticCurveTo(0, -halfL - 2 * px, halfT, -halfL + 5 * px);
      ctx.lineTo(halfT, halfL - 5 * px);
      ctx.quadraticCurveTo(0, halfL + 2.5 * px, -halfT, halfL - 5 * px);
      ctx.closePath();
      prims.fillAndStrokeWithHalo(ctx, stroke, fill, lw);

      const bLen = 19 * px;
      const bRad = 220 * RAD_PER_DEG;
      ctx.beginPath();
      ctx.moveTo(0, yBarrel);
      ctx.lineTo(Math.cos(bRad) * bLen, yBarrel + Math.sin(bRad) * bLen);
      prims.strokeLineWithHalo(ctx, stroke, Math.max(5.0, 6.2 * ws * px));

      prims.renderAdvancedScrews(ctx, px, item, lw, opts);
      return;
    }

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

/* ============================================================
   FUNCIONES DE DIBUJO EN LIENZO — FASE 2
   ============================================================ */

function drawTtcHindfootNail(ctx, px, item, stroke, fill, lw, opts, prims) {
  const isProfile = item.viewMode === 'profile';
  const len = Number(item.lengthMm || 180) * Number(item.lengthScale || 1) * px;
  const halfL = len / 2;
  const dia = Number(item.diameterMm || 11) * Number(item.widthScale || 1) * px;
  const rProx = Math.max(dia * 0.45, 3.8 * px);
  const rDist = Math.max(dia * 0.54, 4.9 * px);
  const yBend = halfL - 62 * px;
  const valgusX = isProfile ? 0 : 4.2 * px;

  ctx.beginPath();
  // Punta proximal roma en canal tibial
  ctx.moveTo(-rProx, -halfL + rProx * 1.4);
  ctx.quadraticCurveTo(0, -halfL - rProx * 0.6, rProx, -halfL + rProx * 1.4);
  // Cuerpo tibial recto hasta curva en valgo 5° (AP) o recto (Lateral)
  ctx.lineTo(rProx, yBend);
  ctx.quadraticCurveTo(rDist + valgusX * 0.45, halfL - 30 * px, valgusX + rDist, halfL - 3 * px);
  ctx.lineTo(valgusX + rDist * 0.85, halfL);
  ctx.lineTo(valgusX - rDist * 0.85, halfL);
  ctx.lineTo(valgusX - rDist, halfL - 3 * px);
  ctx.quadraticCurveTo(-rDist + valgusX * 0.45, halfL - 30 * px, -rProx, yBend);
  ctx.closePath();
  prims.fillAndStrokeWithHalo(ctx, stroke, fill, lw);

  // Tapón de compresión plantar distal
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(valgusX - rDist * 0.72, halfL - 5 * px);
  ctx.lineTo(valgusX + rDist * 0.72, halfL - 5 * px);
  ctx.strokeStyle = hexToRgba('#ffffff', 0.7);
  ctx.lineWidth = 1.25;
  ctx.stroke();
  ctx.restore();

  // Orificios vacíos si están ocultos o inactivos
  const layout = getSpecialtyScrewsLayoutLocalMm(item);
  layout.forEach((entry) => {
    if (item.showScrews === false || !entry.screw.active) {
      const cy = entry.origin.y * px;
      const cx = entry.visibleLongitudinal ? (cy > yBend ? valgusX * 0.7 : 0) : entry.origin.x * px;
      ctx.beginPath();
      ctx.arc(cx, cy, 2.0 * px, 0, Math.PI * 2);
      ctx.fillStyle = '#030712';
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }
  });

  prims.renderAdvancedScrews(ctx, px, item, lw, opts);
}

function drawPatellaMeshPlate(ctx, px, item, stroke, fill, lw, opts, prims) {
  const isProfile = item.viewMode === 'profile';
  const isBasket = item.patellaVariant === 'patella_basket';
  const pSpec = getPatellaMeshVariantSpec(item.patellaVariant || 'patella_star');
  const len = Number(item.lengthMm || pSpec.defaultLenMm) * Number(item.lengthScale || 1) * px;
  const wid = Number(item.widthMm || pSpec.defaultWidthMm) * Number(item.widthScale || 1) * px;
  const halfL = len / 2;
  const halfW = wid / 2;
  const screws = Array.isArray(item.screws) && item.screws.length > 0 ? item.screws : buildSpecialtyImplantScrews(item, []);
  const showAxial = item.showScrews !== false;

  if (isProfile) {
    // LATERAL: arco ultrafino abrazando la cara anterior convexa de la rótula + tornillos AP hacia posterior (+x)
    const thick = Math.max(2.2, 2.0 * Number(item.widthScale || 1) * px);
    const halfT = thick / 2;
    const archX = -5.4 * px;

    ctx.beginPath();
    ctx.moveTo(0 - halfT, -halfL * 0.85);
    ctx.quadraticCurveTo(archX - halfT, 0, 0 - halfT, halfL * 0.85);
    if (isBasket) {
      // Gancho polar inferior abrazando el polo inferior rotuliano
      ctx.quadraticCurveTo(3.5 * px, halfL * 0.98, 9.5 * px, halfL * 0.86);
      ctx.lineTo(9.5 * px, halfL * 0.72);
      ctx.quadraticCurveTo(3.2 * px, halfL * 0.84, halfT, halfL * 0.76);
    } else {
      ctx.quadraticCurveTo(0, halfL * 0.94, halfT, halfL * 0.85);
    }
    ctx.quadraticCurveTo(archX + halfT, 0, halfT, -halfL * 0.85);
    ctx.quadraticCurveTo(0, -halfL * 0.94, -halfT, -halfL * 0.85);
    ctx.closePath();
    prims.fillAndStrokeWithHalo(ctx, stroke, fill, lw);

    prims.renderAdvancedScrews(ctx, px, item, lw, opts);
    return;
  }

  // AP: Estrella / Araña o Malla Canasta con 8 nodos bloqueados 2.7 mm
  const barW = Math.max(3.8, 4.0 * Number(item.widthScale || 1) * px);
  const ringR = Math.max(3.4, 3.2 * Number(item.widthScale || 1) * px);

  const pts = isBasket
    ? [
        { x: -halfW * 0.42, y: -halfL * 0.72 },
        { x: halfW * 0.42, y: -halfL * 0.72 },
        { x: -halfW * 0.76, y: -halfL * 0.22 },
        { x: halfW * 0.76, y: -halfL * 0.22 },
        { x: -halfW * 0.68, y: halfL * 0.30 },
        { x: halfW * 0.68, y: halfL * 0.30 },
        { x: -halfW * 0.32, y: halfL * 0.72 },
        { x: halfW * 0.32, y: halfL * 0.72 }
      ]
    : [
        { x: -halfW * 0.42, y: -halfL * 0.76 },
        { x: halfW * 0.42, y: -halfL * 0.76 },
        { x: -halfW * 0.82, y: -halfL * 0.04 },
        { x: halfW * 0.82, y: -halfL * 0.04 },
        { x: 0, y: -halfL * 0.24 },
        { x: 0, y: halfL * 0.24 },
        { x: -halfW * 0.40, y: halfL * 0.74 },
        { x: halfW * 0.40, y: halfL * 0.74 }
      ];

  const links = isBasket
    ? [
        [0, 1], [0, 2], [1, 3], [2, 4], [3, 5], [4, 6], [5, 7], [6, 7],
        [2, 3], [4, 5], [0, 5], [1, 4]
      ]
    : [
        [0, 4], [1, 4], [2, 4], [3, 4],
        [4, 5], [2, 5], [3, 5], [6, 5], [7, 5],
        [0, 1], [0, 2], [1, 3], [2, 6], [3, 7], [6, 7]
      ];

  const traceLinks = () => {
    ctx.beginPath();
    links.forEach(([a, b]) => {
      ctx.moveTo(pts[a].x, pts[a].y);
      ctx.lineTo(pts[b].x, pts[b].y);
    });
    if (isBasket) {
      // Doble gancho inferior hacia el polo distal
      ctx.moveTo(pts[6].x, pts[6].y);
      ctx.lineTo(pts[6].x + 2 * px, halfL * 0.98);
      ctx.moveTo(pts[7].x, pts[7].y);
      ctx.lineTo(pts[7].x - 2 * px, halfL * 0.98);
    }
  };

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  traceLinks();
  ctx.strokeStyle = 'rgba(2, 6, 14, 0.88)';
  ctx.lineWidth = barW + 2.6;
  ctx.stroke();

  traceLinks();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = barW;
  ctx.stroke();

  traceLinks();
  ctx.strokeStyle = hexToRgba('#091322', 0.42);
  ctx.lineWidth = Math.max(1.4, barW - 2.4);
  ctx.stroke();
  ctx.restore();

  pts.forEach((pt, i) => {
    const sc = screws.find((s) => s.id === `pm_${i}`);
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, ringR, 0, Math.PI * 2);
    prims.fillAndStrokeWithHalo(ctx, stroke, fill, Math.max(1.3, lw * 0.85));

    ctx.beginPath();
    ctx.arc(pt.x, pt.y, ringR * 0.56, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(3, 8, 16, 0.9)';
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 0.9;
    ctx.stroke();

    if (showAxial && sc && sc.active) {
      prims.drawAxialScrewHead(ctx, pt.x, pt.y, ringR * 0.62, sc.color || '#00e5ff', sc.lockType !== 'cortical');
    }
  });
}

function drawMiniFragImplant(ctx, px, item, stroke, fill, lw, opts, prims) {
  const mSpec = getMiniFragVariantSpec(item.miniVariant || 'radial_head_t');
  const isProfile = item.viewMode === 'profile';
  const isLowProfile = item.lowProfile !== false;
  const holes = Number(item.holes || mSpec.defaultHoles);
  const len = getMiniFragLengthMm(mSpec.id, holes) * Number(item.lengthScale || 1) * px;
  const halfL = len / 2;
  const ws = Number(item.widthScale || 1);
  const screws = Array.isArray(item.screws) && item.screws.length > 0 ? item.screws : buildSpecialtyImplantScrews(item, []);
  const showAxial = item.showScrews !== false;

  // --- E. GRAPA DE COMPRESIÓN NITINOL / ACERO ---
  if (mSpec.id === 'compression_staple') {
    const legLen = Number(item.lengthMm || 16) * Number(item.lengthScale || 1) * px;
    const bridgeW = clamp(Number(item.widthMm || 14), 8, 30) * ws * px;
    const halfB = bridgeW / 2;
    const halfH = legLen / 2;
    const barThick = Math.max(2.2, 2.1 * ws * px);

    if (isProfile) {
      // Vista lateral / axial de la grapa: una pata con dientes antirretroceso + puente superior
      ctx.beginPath();
      ctx.moveTo(-barThick * 0.9, -halfH);
      ctx.lineTo(barThick * 0.9, -halfH);
      ctx.lineTo(barThick * 0.7, halfH - 2 * px);
      ctx.lineTo(0, halfH);
      ctx.lineTo(-barThick * 0.7, halfH - 2 * px);
      ctx.closePath();
      prims.fillAndStrokeWithHalo(ctx, stroke, fill, lw);
      return;
    }

    // Vista AP: puente superior con leve arco elástico + 2 patas convergentes con dientes de retención
    const legTipInset = bridgeW * 0.08;
    ctx.beginPath();
    ctx.moveTo(-halfB + legTipInset, halfH);
    ctx.lineTo(-halfB, -halfH + 2 * px);
    ctx.quadraticCurveTo(0, -halfH - 2.6 * px, halfB, -halfH + 2 * px);
    ctx.lineTo(halfB - legTipInset, halfH);
    prims.strokeLineWithHalo(ctx, stroke, barThick);

    // Dientes de retención internos en ambas patas
    const barbs = 3;
    ctx.save();
    ctx.strokeStyle = '#ffee00';
    ctx.lineWidth = Math.max(1.1, lw * 0.65);
    ctx.beginPath();
    for (let i = 1; i <= barbs; i++) {
      const y = -halfH + (legLen * i) / (barbs + 1);
      ctx.moveTo(-halfB + 0.5, y);
      ctx.lineTo(-halfB + 3.2 * px, y - 1.4 * px);
      ctx.moveTo(halfB - 0.5, y);
      ctx.lineTo(halfB - 3.2 * px, y - 1.4 * px);
    }
    ctx.stroke();
    ctx.restore();
    return;
  }

  // --- PERFIL DE CANTO COMPARTIDO PARA LAS 4 MINI-PLACAS ---
  if (isProfile) {
    const thick = Math.max(2.0, (mSpec.systemMm >= 2.4 ? 1.85 : 1.55) * ws * px);
    const halfT = thick / 2;

    ctx.beginPath();
    if (mSpec.id === 'fifth_mt_hook') {
      // Gancho proximal abrazando la base del 5º metatarsiano
      ctx.moveTo(5.5 * px, -halfL + 4 * px);
      ctx.quadraticCurveTo(5.5 * px, -halfL - 1.5 * px, 0, -halfL - 1.5 * px);
      ctx.quadraticCurveTo(-halfT - 1.5 * px, -halfL - 1 * px, -halfT, -halfL + 5 * px);
      ctx.lineTo(-halfT, halfL - 3 * px);
      ctx.quadraticCurveTo(0, halfL + 1.5 * px, halfT, halfL - 3 * px);
      ctx.lineTo(halfT, -halfL + 5 * px);
      ctx.quadraticCurveTo(halfT, -halfL + 1.5 * px, 3.8 * px, -halfL + 1.5 * px);
      ctx.lineTo(3.8 * px, -halfL + 4 * px);
    } else if (mSpec.id === 'radial_head_t') {
      // Leve curva proximal para la cabeza radial
      ctx.moveTo(-1.8 * px - halfT, -halfL + 2 * px);
      ctx.quadraticCurveTo(-1.2 * px, -halfL - 1.5 * px, -0.6 * px + halfT, -halfL + 2 * px);
      ctx.quadraticCurveTo(halfT, -halfL + 10 * px, halfT, -halfL + 15 * px);
      ctx.lineTo(halfT, halfL - 3 * px);
      ctx.quadraticCurveTo(0, halfL + 1.5 * px, -halfT, halfL - 3 * px);
      ctx.lineTo(-halfT, -halfL + 15 * px);
      ctx.quadraticCurveTo(-halfT - 0.8 * px, -halfL + 10 * px, -1.8 * px - halfT, -halfL + 2 * px);
    } else {
      ctx.moveTo(-halfT, -halfL + 3 * px);
      ctx.quadraticCurveTo(0, -halfL - 1.5 * px, halfT, -halfL + 3 * px);
      ctx.lineTo(halfT, halfL - 3 * px);
      ctx.quadraticCurveTo(0, halfL + 1.5 * px, -halfT, halfL - 3 * px);
    }
    ctx.closePath();
    prims.fillAndStrokeWithHalo(ctx, stroke, fill, lw);

    prims.renderAdvancedScrews(ctx, px, item, lw, opts);
    return;
  }

  // --- A. CABEZA / CUELLO RADIAL (EN T 2.0 MM) ---
  if (mSpec.id === 'radial_head_t') {
    const sw = 3.0 * ws * px;
    const hw = 8.4 * ws * px;
    const shaftCount = Math.max(2, holes - 3);
    const yShaftTop = -halfL + 14 * px;
    const yShaftBot = halfL - 5 * px;

    ctx.beginPath();
    ctx.moveTo(-hw + 2 * px, -halfL + 2 * px);
    ctx.quadraticCurveTo(0, -halfL - 1.5 * px, hw - 2 * px, -halfL + 2 * px);
    ctx.quadraticCurveTo(hw + 1 * px, -halfL + 6 * px, hw - 1.5 * px, -halfL + 10 * px);
    ctx.quadraticCurveTo(sw + 1 * px, -halfL + 11 * px, sw, yShaftTop);
    ctx.lineTo(sw, halfL - 3.5 * px);
    ctx.quadraticCurveTo(0, halfL + 1.8 * px, -sw, halfL - 3.5 * px);
    ctx.lineTo(-sw, yShaftTop);
    ctx.quadraticCurveTo(-sw - 1 * px, -halfL + 11 * px, -hw + 1.5 * px, -halfL + 10 * px);
    ctx.quadraticCurveTo(-hw - 1 * px, -halfL + 6 * px, -hw + 2 * px, -halfL + 2 * px);
    ctx.closePath();
    prims.fillAndStrokeWithHalo(ctx, stroke, fill, lw);

    [-5.5 * px, 0, 5.5 * px].forEach((hx, i) => {
      const sc = screws.find((s) => s.id === `mf_h${i}`);
      prims.drawCombiHolePx(ctx, hx, -halfL + 5.5 * px, 1.3 * px, 1.3 * px, 0, stroke, sc, showAxial);
    });
    for (let i = 0; i < shaftCount; i++) {
      const t = shaftCount > 1 ? i / (shaftCount - 1) : 0.5;
      const cy = yShaftTop + (yShaftBot - yShaftTop) * t;
      const sc = screws.find((s) => s.id === `mf_s${i}`);
      prims.drawCombiHolePx(ctx, 0, cy, 1.25 * px, 1.9 * px, 0, stroke, sc, showAxial);
    }
    return;
  }

  // --- B. PUENTE DORSAL DE LISFRANC (C1–M2 · PUENTE SÓLIDO CENTRAL) ---
  if (mSpec.id === 'lisfranc_bridge') {
    const sw = 3.8 * ws * px;
    const bridgeW = 2.6 * ws * px;
    const half = Math.max(2, Math.floor(holes / 2));

    ctx.beginPath();
    ctx.moveTo(-sw * 0.72, -halfL + 3 * px);
    ctx.quadraticCurveTo(0, -halfL - 1.8 * px, sw * 0.72, -halfL + 3 * px);
    ctx.lineTo(sw, -4 * px);
    ctx.quadraticCurveTo(bridgeW, 0, sw, 4 * px);
    ctx.lineTo(sw, halfL - 3 * px);
    ctx.quadraticCurveTo(0, halfL + 1.8 * px, -sw, halfL - 3 * px);
    ctx.lineTo(-sw, 4 * px);
    ctx.quadraticCurveTo(-bridgeW, 0, -sw, -4 * px);
    ctx.closePath();
    prims.fillAndStrokeWithHalo(ctx, stroke, fill, lw);

    // Marca de línea articular TMT C1–M2 en el centro del puente
    ctx.save();
    ctx.strokeStyle = hexToRgba('#ffffff', 0.65);
    ctx.lineWidth = 1.05;
    ctx.setLineDash([2, 2]);
    ctx.beginPath();
    ctx.moveTo(-bridgeW - 1.5 * px, 0);
    ctx.lineTo(bridgeW + 1.5 * px, 0);
    ctx.stroke();
    ctx.restore();

    const proxYs = half === 2 ? [-halfL + 5.5 * px, -halfL + 12.5 * px] : [-halfL + 4.5 * px, -halfL + 10.5 * px, -halfL + 16.5 * px];
    const distYs = half === 2 ? [halfL - 12.5 * px, halfL - 5.5 * px] : [halfL - 16.5 * px, halfL - 10.5 * px, halfL - 4.5 * px];
    proxYs.forEach((cy, i) => {
      const sc = screws.find((s) => s.id === `mf_p${i}`);
      prims.drawCombiHolePx(ctx, 0, cy, 1.45 * px, 1.95 * px, 0, stroke, sc, showAxial);
    });
    distYs.forEach((cy, i) => {
      const sc = screws.find((s) => s.id === `mf_d${i}`);
      prims.drawCombiHolePx(ctx, 0, cy, 1.45 * px, 1.95 * px, 0, stroke, sc, showAxial);
    });
    return;
  }

  // --- C. PLACA GANCHO 5º METATARSIANO (BASE / JONES) ---
  if (mSpec.id === 'fifth_mt_hook') {
    const sw = 3.5 * ws * px;
    const shaftCount = Math.max(3, holes - 1);
    const yShaftTop = -halfL + 15.5 * px;
    const yShaftBot = halfL - 5.5 * px;

    ctx.beginPath();
    // Doble gancho proximal en horquilla sobre la estiloides del 5º MTC
    ctx.moveTo(-sw * 0.95, -halfL - 2.5 * px);
    ctx.lineTo(-sw * 0.25, -halfL + 2.5 * px);
    ctx.lineTo(sw * 0.25, -halfL + 2.5 * px);
    ctx.lineTo(sw * 0.95, -halfL - 2.5 * px);
    ctx.lineTo(sw * 1.15, -halfL + 4 * px);
    ctx.lineTo(sw, halfL - 3.5 * px);
    ctx.quadraticCurveTo(0, halfL + 1.8 * px, -sw, halfL - 3.5 * px);
    ctx.lineTo(-sw * 1.15, -halfL + 4 * px);
    ctx.closePath();
    prims.fillAndStrokeWithHalo(ctx, stroke, fill, lw);

    const scH = screws.find((s) => s.id === 'mf_h0');
    prims.drawCombiHolePx(ctx, 0, -halfL + 8.5 * px, 1.45 * px, 1.65 * px, 0, stroke, scH, showAxial);
    for (let i = 0; i < shaftCount; i++) {
      const t = shaftCount > 1 ? i / (shaftCount - 1) : 0.5;
      const cy = yShaftTop + (yShaftBot - yShaftTop) * t;
      const sc = screws.find((s) => s.id === `mf_s${i}`);
      prims.drawCombiHolePx(ctx, 0, cy, 1.4 * px, 2.0 * px, 0, stroke, sc, showAxial);
    }
    return;
  }

  // --- D. MINI-PLACA RECTA DE MANO / FALANGE (2.0 MM FESTONEADA) ---
  const sw = 2.8 * ws * px;
  const yTop = -halfL + 5 * px;
  const yBot = halfL - 5 * px;
  const steps = Math.max(36, holes * 10);
  const left = [];
  const right = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const y = -halfL + len * t;
    const tipT = t < 0.08 ? t / 0.08 : t > 0.92 ? (1 - t) / 0.08 : 1;
    const wave = isLowProfile ? 0.78 + 0.22 * Math.cos(t * holes * Math.PI * 2 - Math.PI) : 0.92;
    const w = sw * wave * (0.65 + 0.35 * tipT);
    left.push({ x: -w, y });
    right.push({ x: w, y });
  }
  ctx.beginPath();
  ctx.moveTo(left[0].x, left[0].y);
  left.forEach((p) => ctx.lineTo(p.x, p.y));
  for (let i = right.length - 1; i >= 0; i--) ctx.lineTo(right[i].x, right[i].y);
  ctx.closePath();
  prims.fillAndStrokeWithHalo(ctx, stroke, fill, lw);

  for (let i = 0; i < holes; i++) {
    const t = holes > 1 ? i / (holes - 1) : 0.5;
    const cy = yTop + (yBot - yTop) * t;
    const sc = screws.find((s) => s.id === `mf_s${i}`);
    prims.drawCombiHolePx(ctx, 0, cy, 1.25 * px, 1.8 * px, 0, stroke, sc, showAxial);
  }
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
    case 'nail_ttc_hindfoot':
      drawTtcHindfootNail(ctx, px, item, stroke, fill, lw, opts, prims);
      return true;
    case 'plate_patella_mesh':
      drawPatellaMeshPlate(ctx, px, item, stroke, fill, lw, opts, prims);
      return true;
    case 'plate_mini_frag':
      drawMiniFragImplant(ctx, px, item, stroke, fill, lw, opts, prims);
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
  const scTag = screws.length ? ` · ${active.length}/${screws.length} ${item.type === 'nail_ttc_hindfoot' ? 'bloq.' : 'torn.'}` : '';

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
  if (item.type === 'nail_ttc_hindfoot') {
    return `Clavo TTC Retropié (${side}, ${viewLabel}) · Ø${item.diameterMm || 11} × ${Math.round((item.lengthMm || 180) * (item.lengthScale || 1))} mm${scTag}`;
  }
  if (item.type === 'plate_patella_mesh') {
    const pSpec = getPatellaMeshVariantSpec(item.patellaVariant || 'patella_star');
    return `Placa ${pSpec.shortLabel} 2.7 mm (${viewLabel}) · 8 orif.${scTag}`;
  }
  if (item.type === 'plate_mini_frag') {
    const mSpec = getMiniFragVariantSpec(item.miniVariant || 'radial_head_t');
    if (mSpec.id === 'compression_staple') {
      const w = Math.round((item.widthMm || 14) * (item.widthScale || 1));
      const l = Math.round((item.lengthMm || 16) * (item.lengthScale || 1));
      return `Grapa de Compresión (${viewLabel}) · puente ${w} × patas ${l} mm`;
    }
    return `Mini-Placa ${mSpec.shortLabel} ${mSpec.systemMm} mm (${side}, ${viewLabel}) · ${item.holes || mSpec.defaultHoles} orif.${scTag}`;
  }
  return null;
}
