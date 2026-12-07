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
 *
 * Fase 3:
 *  - Placa Suprapectínea / Lámina Cuadrilátera — Stoppa (Suprapectínea + Ala Cuadrilátera / Infrapectínea · 3.5 mm)
 *  - Fijador Externo Pélvico Control de Daños (Supraacetabular Anterior 2 Pines / Cresta Ilíaca Bilateral 4 Pines)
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

/* --- FASE 3 VARIANTES (PELVIS Y CONTROL DE DAÑOS) --- */

export const PELVIS_QUAD_VARIANTS = [
  {
    id: 'suprapectineal_quad',
    label: 'Suprapectínea + Lámina Cuadrilátera (Stoppa · 3.5 mm)',
    shortLabel: 'Suprapectínea Cuadrilát.',
    holeOptions: [10, 12, 14],
    defaultHoles: 12,
    baseLenMm: 148,
    pitchMm: 12
  },
  {
    id: 'infrapectineal_buttress',
    label: 'Infrapectínea / Sostén Lámina Cuadrilátera (3.5 mm)',
    shortLabel: 'Infrapectínea Stoppa',
    holeOptions: [8, 10, 12],
    defaultHoles: 10,
    baseLenMm: 132,
    pitchMm: 12
  }
];

export function getPelvisQuadVariantSpec(id) {
  return PELVIS_QUAD_VARIANTS.find((v) => v.id === id) || PELVIS_QUAD_VARIANTS[0];
}

export function getPelvisQuadLengthMm(variantId, holes) {
  const v = getPelvisQuadVariantSpec(variantId);
  const h = Number(holes || v.defaultHoles);
  return Math.round(v.baseLenMm + (h - v.defaultHoles) * v.pitchMm);
}

export function makePelvisQuadPresetCtrlPts(variantId = 'suprapectineal_quad', holes = 12, viewMode = 'front') {
  const span = getPelvisQuadLengthMm(variantId, holes);
  const halfS = span / 2;
  const isProfile = viewMode === 'profile';
  if (isProfile) {
    return [
      { x: Math.round(-halfS * 0.86), y: 22 },
      { x: Math.round(-halfS * 0.04), y: -36 },
      { x: Math.round(halfS * 0.86), y: 18 }
    ];
  }
  return [
    { x: Math.round(-halfS * 0.82), y: 34 },
    { x: 4, y: 12 },
    { x: Math.round(halfS * 0.78), y: -42 }
  ];
}

function getPelvisQuadCtrlPts(item) {
  if (Array.isArray(item?.ctrlPts) && item.ctrlPts.length === 3) {
    return item.ctrlPts.map((p) => ({ x: Number(p.x) || 0, y: Number(p.y) || 0 }));
  }
  return makePelvisQuadPresetCtrlPts(
    item?.pelvisVariant || 'suprapectineal_quad',
    item?.holes || 12,
    item?.viewMode || 'front'
  );
}

function evalQuadBezierLocal(p0, p1, p2, t) {
  const u = 1 - t;
  const x = u * u * p0.x + 2 * u * t * p1.x + t * t * p2.x;
  const y = u * u * p0.y + 2 * u * t * p1.y + t * t * p2.y;
  const tx = 2 * u * (p1.x - p0.x) + 2 * t * (p2.x - p1.x);
  const ty = 2 * u * (p1.y - p0.y) + 2 * t * (p2.y - p1.y);
  const mag = Math.hypot(tx, ty) || 1;
  return { x, y, tx: tx / mag, ty: ty / mag, nx: -ty / mag, ny: tx / mag };
}

export const PELVIC_FIXATOR_VARIANTS = [
  {
    id: 'supraacetabular_anterior',
    label: 'Supraacetabular Anterior (2 Pines AIIS + Arco)',
    shortLabel: 'Supraacetabular',
    defaultWidthMm: 210,
    pinCount: 2
  },
  {
    id: 'iliac_crest_dual',
    label: 'Cresta Ilíaca Bilateral (4 Pines + Doble Barra)',
    shortLabel: 'Cresta Ilíaca',
    defaultWidthMm: 230,
    pinCount: 4
  }
];

export function getPelvicFixatorVariantSpec(id) {
  return PELVIC_FIXATOR_VARIANTS.find((v) => v.id === id) || PELVIC_FIXATOR_VARIANTS[0];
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
  },
  plate_pelvis_quadrilateral: {
    id: 'plate_pelvis_quadrilateral',
    name: 'Placa Suprapectínea / Lámina Cuadrilátera (Stoppa)',
    shortName: 'Lámina Cuadrilát.',
    category: 'Acetábulo Columna Ant. · Ala Cuadrilátera · Infraacetabular · AP/Inlet',
    menuGroup: 'plates',
    viewLabels: { front: 'AP Pelvis', profile: 'Inlet / Obt.' },
    pelvisVariants: PELVIS_QUAD_VARIANTS,
    holeOptions: [10, 12, 14],
    defaults: {
      ...BASE_VISUAL,
      color: '#00e5ff',
      pelvisVariant: 'suprapectineal_quad',
      systemMm: 3.5,
      holes: 12,
      lengthMm: 148,
      ctrlPts: [
        { x: -61, y: 34 },
        { x: 4, y: 12 },
        { x: 58, y: -42 }
      ]
    }
  },
  ext_fixator_pelvic: {
    id: 'ext_fixator_pelvic',
    name: 'Fijador Externo Pélvico (Supraacetabular / Cresta)',
    shortName: 'Fijador Pélvico',
    category: 'Control de Daños Pelvis · Pines AIIS / Cresta Ilíaca + Marco Anterior',
    menuGroup: 'fixators',
    viewLabels: { front: 'AP Pelvis', profile: 'Inlet / Outlet' },
    pelvicFixVariants: PELVIC_FIXATOR_VARIANTS,
    diaOptionsMm: [5.0, 6.0],
    defaults: {
      ...BASE_VISUAL,
      color: '#f59e0b',
      pelvicFixVariant: 'supraacetabular_anterior',
      pinDiameterMm: 5.0,
      widthMm: 210,
      lengthMm: 140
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

  /* --- FASE 3: PLACA SUPRAPECTÍNEA / LÁMINA CUADRILÁTERA (STOPPA) --- */
  if (item.type === 'plate_pelvis_quadrilateral') {
    const pSpec = getPelvisQuadVariantSpec(item.pelvisVariant || 'suprapectineal_quad');
    const holes = Number(item.holes || pSpec.defaultHoles);
    const isInfra = pSpec.id === 'infrapectineal_buttress';
    const antCount = isInfra ? 2 : 3;
    const colCount = 2; // Columna Posterior + Infraacetabular / Sostén
    const iliacCount = Math.max(3, holes - antCount - colCount);

    for (let i = 0; i < antCount; i++) {
      out.push(
        mergePrev({
          id: `pq_a${i}`,
          shortLabel: `R${i + 1}`,
          label: `Rama Pubiana Anterior #${i + 1}`,
          role: 'shaft',
          active: true,
          lockType: 'cortical',
          supportsLockToggle: true,
          diameterMm: 3.5,
          lengthMm: 34 + i * 6,
          minLenMm: 18,
          maxLenMm: 85,
          maxVarAngleDeg: 22,
          color: '#00e5ff'
        })
      );
    }

    const colDefs = isInfra
      ? [
          { id: 'pq_q0', sl: 'CP', lb: 'Columna Posterior / Contrafuerte (3.5 mm)', len: 76, col: '#22ff66' },
          { id: 'pq_q1', sl: 'IA', lb: 'Tornillo Infraacetabular (3.5 mm)', len: 84, col: '#22ff66' }
        ]
      : [
          { id: 'pq_q0', sl: 'CP', lb: 'Tornillo Columna Posterior (3.5 mm)', len: 86, col: '#22ff66' },
          { id: 'pq_q1', sl: 'IA', lb: 'Tornillo Infraacetabular (3.5 mm)', len: 82, col: '#22ff66' }
        ];
    colDefs.forEach((cd) => {
      out.push(
        mergePrev({
          id: cd.id,
          shortLabel: cd.sl,
          label: cd.lb,
          role: 'head',
          active: true,
          lockType: 'cortical',
          supportsLockToggle: true,
          diameterMm: 3.5,
          lengthMm: cd.len,
          minLenMm: 36,
          maxLenMm: 120,
          maxVarAngleDeg: 20,
          color: cd.col
        })
      );
    });

    for (let i = 0; i < iliacCount; i++) {
      out.push(
        mergePrev({
          id: `pq_i${i}`,
          shortLabel: `I${i + 1}`,
          label: `Ala Ilíaca / Línea Innominada #${i + 1}`,
          role: 'shaft',
          active: i === 0 || i === iliacCount - 1 || i % 2 === 0,
          lockType: 'cortical',
          supportsLockToggle: true,
          diameterMm: 3.5,
          lengthMm: 42 + (i % 2) * 10,
          minLenMm: 20,
          maxLenMm: 95,
          maxVarAngleDeg: 22,
          color: '#ffee00'
        })
      );
    }
    return out;
  }

  /* --- FASE 3: FIJADOR EXTERNO PÉLVICO (SUPRAACETABULAR / CRESTA) --- */
  if (item.type === 'ext_fixator_pelvic') {
    const fSpec = getPelvicFixatorVariantSpec(item.pelvicFixVariant || 'supraacetabular_anterior');
    const pDia = Number(item.pinDiameterMm || 5.0);

    if (fSpec.id === 'iliac_crest_dual') {
      const defs = [
        { id: 'pf_0', sl: 'D1', lb: 'Pin Cresta Ilíaca Der. #1 (Anterior)', len: 105, col: '#00e5ff' },
        { id: 'pf_1', sl: 'D2', lb: 'Pin Cresta Ilíaca Der. #2 (Posterior)', len: 112, col: '#00e5ff' },
        { id: 'pf_2', sl: 'I1', lb: 'Pin Cresta Ilíaca Izq. #1 (Anterior)', len: 105, col: '#22ff66' },
        { id: 'pf_3', sl: 'I2', lb: 'Pin Cresta Ilíaca Izq. #2 (Posterior)', len: 112, col: '#22ff66' }
      ];
      defs.forEach((d) => {
        out.push(
          mergePrev({
            id: d.id,
            shortLabel: d.sl,
            label: d.lb,
            role: 'shaft',
            active: true,
            lockType: 'cortical',
            supportsLockToggle: false,
            diameterMm: pDia,
            lengthMm: d.len,
            minLenMm: 55,
            maxLenMm: 180,
            maxVarAngleDeg: 22,
            color: d.col
          })
        );
      });
      return out;
    }

    // supraacetabular_anterior
    [
      { id: 'pf_0', sl: 'S1', lb: 'Pin Supraacetabular Der. (AIIS → Contrafuerte)', len: 125, col: '#00e5ff' },
      { id: 'pf_1', sl: 'S2', lb: 'Pin Supraacetabular Izq. (AIIS → Contrafuerte)', len: 125, col: '#22ff66' }
    ].forEach((d) => {
      out.push(
        mergePrev({
          id: d.id,
          shortLabel: d.sl,
          label: d.lb,
          role: 'head',
          active: true,
          lockType: 'cortical',
          supportsLockToggle: false,
          diameterMm: pDia,
          lengthMm: d.len,
          minLenMm: 65,
          maxLenMm: 200,
          maxVarAngleDeg: 22,
          color: d.col
        })
      );
    });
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

  /* --- FASE 3: PLACA SUPRAPECTÍNEA / LÁMINA CUADRILÁTERA (STOPPA · MALEABLE) --- */
  if (item.type === 'plate_pelvis_quadrilateral') {
    const pSpec = getPelvisQuadVariantSpec(item.pelvisVariant || 'suprapectineal_quad');
    const holes = Number(item.holes || pSpec.defaultHoles);
    const isInfra = pSpec.id === 'infrapectineal_buttress';
    const antCount = isInfra ? 2 : 3;
    const iliacCount = Math.max(3, holes - antCount - 2);
    const pts = getPelvisQuadCtrlPts(item);
    const evalBrim = (t) => evalQuadBezierLocal(pts[0], pts[1], pts[2], t);

    // Orientación perpendicular hacia el interior pélvico (+y aprox.) que acompaña el moldeo de la placa
    const inwardAngle = (pt, offsetDeg = 0) => {
      let nx = pt.nx;
      let ny = pt.ny;
      if (ny < 0) { nx = -nx; ny = -ny; }
      return Math.atan2(ny, nx) + offsetDeg * RAD_PER_DEG;
    };

    screws.forEach((sc) => {
      if (sc.id.startsWith('pq_a')) {
        const i = parseInt(sc.id.replace('pq_a', ''), 10) || 0;
        const t = 0.08 + (i / Math.max(1, antCount)) * 0.24;
        const pt = evalBrim(t);
        pushEntry(sc, { x: pt.x, y: pt.y }, inwardAngle(pt, isProfile ? (-6 + i * 5) : (-4 + i * 6)), true);
      } else if (sc.id === 'pq_q0') {
        // Tornillo largo Columna Posterior (cruza detrás de la cavidad acetabular)
        const pt = evalBrim(isInfra ? 0.56 : 0.62);
        pushEntry(sc, { x: pt.x, y: pt.y }, inwardAngle(pt, isProfile ? 14 : 6), true);
      } else if (sc.id === 'pq_q1') {
        // Tornillo Infraacetabular (paralelo a lámina cuadrilátera hacia tuberosidad isquiática)
        const pt = evalBrim(isInfra ? 0.40 : 0.44);
        pushEntry(sc, { x: pt.x, y: pt.y }, inwardAngle(pt, isProfile ? 2 : 14), true);
      } else if (sc.id.startsWith('pq_i')) {
        const i = parseInt(sc.id.replace('pq_i', ''), 10) || 0;
        const t = 0.72 + (i / Math.max(1, iliacCount - 1)) * 0.24;
        const pt = evalBrim(t);
        const outBase = Math.atan2(-pt.ny, -pt.nx);
        const baseRad = isProfile ? inwardAngle(pt, -16 - i * 5) : outBase + (-14 - i * 6) * RAD_PER_DEG;
        pushEntry(sc, { x: pt.x, y: pt.y }, baseRad, true);
      }
    });
    return res;
  }

  /* --- FASE 3: FIJADOR EXTERNO PÉLVICO --- */
  if (item.type === 'ext_fixator_pelvic') {
    const fSpec = getPelvicFixatorVariantSpec(item.pelvicFixVariant || 'supraacetabular_anterior');
    const halfW = (clamp(Number(item.widthMm || fSpec.defaultWidthMm), 110, 320) * ws) / 2;
    const barY = isProfile ? -56 * ls : -38 * ls;

    if (fSpec.id === 'iliac_crest_dual') {
      const pinSpecs = isProfile
        ? [
            { x: -halfW * 0.86, y: barY + 8, ang: 72 },
            { x: -halfW * 0.64, y: barY + 4, ang: 76 },
            { x: halfW * 0.86, y: barY + 8, ang: 108 },
            { x: halfW * 0.64, y: barY + 4, ang: 104 }
          ]
        : [
            { x: -halfW * 0.92, y: barY + 4, ang: 74 },
            { x: -halfW * 0.72, y: barY + 2, ang: 79 },
            { x: halfW * 0.92, y: barY + 4, ang: 106 },
            { x: halfW * 0.72, y: barY + 2, ang: 101 }
          ];
      screws.forEach((sc, idx) => {
        const i = parseInt(sc.id.replace('pf_', ''), 10);
        const ps = pinSpecs[Number.isFinite(i) ? i : idx] || pinSpecs[0];
        pushEntry(sc, { x: ps.x, y: ps.y }, ps.ang * RAD_PER_DEG, true);
      });
      return res;
    }

    // supraacetabular_anterior (2 pines AIIS → contrafuerte ciático)
    const pinSpecs = isProfile
      ? [
          { x: -halfW * 0.72, y: barY + 14, ang: 78 },
          { x: halfW * 0.72, y: barY + 14, ang: 102 }
        ]
      : [
          { x: -halfW * 0.78, y: barY + 12, ang: 80 },
          { x: halfW * 0.78, y: barY + 12, ang: 100 }
        ];
    screws.forEach((sc, idx) => {
      const i = parseInt(sc.id.replace('pf_', ''), 10);
      const ps = pinSpecs[Number.isFinite(i) ? i : idx] || pinSpecs[0];
      pushEntry(sc, { x: ps.x, y: ps.y }, ps.ang * RAD_PER_DEG, true);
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

  if (item.type === 'plate_pelvis_quadrilateral') {
    const pts = getPelvisQuadCtrlPts(item);
    const minY = Math.min(...pts.map((p) => p.y));
    const cx = (Math.min(...pts.map((p) => p.x)) + Math.max(...pts.map((p) => p.x))) / 2;
    return {
      rotate: { x: cx, y: minY - 22 },
      bendNodes: pts.map((p, idx) => ({ idx, x: p.x, y: p.y })),
      widthNode: null
    };
  }

  if (item.type === 'ext_fixator_pelvic') {
    const fSpec = getPelvicFixatorVariantSpec(item.pelvicFixVariant || 'supraacetabular_anterior');
    const halfW = (clamp(Number(item.widthMm || fSpec.defaultWidthMm), 110, 320) * Number(item.widthScale || 1)) / 2;
    const barY = item.viewMode === 'profile' ? -56 * lScale : -38 * lScale;
    return {
      rotate: { x: 0, y: barY - 24 },
      bendNodes: [],
      widthNode: { x: halfW + 8, y: barY + 6 }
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
  if (item.type === 'plate_pelvis_quadrilateral') {
    const pts = getPelvisQuadCtrlPts(item);
    const xs = pts.map((p) => p.x);
    const ys = pts.map((p) => p.y);
    const wingExtra = item.viewMode === 'profile' ? 28 : 42;
    return {
      minX: Math.min(...xs) - 16,
      maxX: Math.max(...xs) + 16,
      minY: Math.min(...ys) - 16,
      maxY: Math.max(...ys) + wingExtra,
      handleLocalPt: handles.rotate
    };
  }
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
      : item.type === 'plate_pelvis_quadrilateral'
      ? (len * 0.48 + 14)
      : item.type === 'ext_fixator_pelvic'
      ? (clamp(Number(item.widthMm || 210), 110, 320) * ws) / 2 + 18
      : 26 * ws;
  const halfH =
    item.type === 'plate_pelvis_quadrilateral'
      ? 62
      : item.type === 'ext_fixator_pelvic'
      ? 110
      : len / 2 + 12;
  return {
    minX: -halfW,
    maxX: halfW,
    minY: -halfH,
    maxY: halfH,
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

/* ============================================================
   FUNCIONES DE DIBUJO EN LIENZO — FASE 3 (PELVIS Y CONTROL DE DAÑOS)
   ============================================================ */

function drawPelvisQuadrilateralPlate(ctx, px, item, stroke, fill, lw, opts, prims) {
  const pSpec = getPelvisQuadVariantSpec(item.pelvisVariant || 'suprapectineal_quad');
  const isProfile = item.viewMode === 'profile';
  const isLowProfile = item.lowProfile !== false;
  const isInfra = pSpec.id === 'infrapectineal_buttress';
  const holes = Number(item.holes || pSpec.defaultHoles);
  const ws = Number(item.widthScale || 1);
  const showAxial = item.showScrews !== false;

  const ctrl = getPelvisQuadCtrlPts(item);
  const p0 = { x: ctrl[0].x * px, y: ctrl[0].y * px };
  const p1 = { x: ctrl[1].x * px, y: ctrl[1].y * px };
  const p2 = { x: ctrl[2].x * px, y: ctrl[2].y * px };
  const evalBrimPx = (t) => evalQuadBezierLocal(p0, p1, p2, t);

  // 1. Ala / Lámina Cuadrilátera de sostén intrapélvico (acompaña el moldeo de los 3 nodos verdes)
  const wingT1 = isInfra ? 0.30 : 0.34;
  const wingT2 = isInfra ? 0.68 : 0.64;
  const wA = evalBrimPx(wingT1);
  const wMid = evalBrimPx((wingT1 + wingT2) / 2);
  const wB = evalBrimPx(wingT2);
  const wingDrop = (isProfile ? (isInfra ? 24 : 20) : (isInfra ? 38 : 34)) * ws * px;

  let dxIn = wMid.nx;
  let dyIn = wMid.ny;
  if (dyIn < 0) { dxIn = -dxIn; dyIn = -dyIn; }
  // Mezcla suave entre normal local y vertical pélvica para que el ala siempre caiga hacia el trasfondo acetabular
  const vx = dxIn * 0.55;
  const vy = dyIn * 0.55 + 0.45;
  const vMag = Math.hypot(vx, vy) || 1;
  const downX = vx / vMag;
  const downY = vy / vMag;
  const tanX = wMid.tx;
  const tanY = wMid.ty;

  ctx.beginPath();
  ctx.moveTo(wA.x, wA.y);
  ctx.quadraticCurveTo(wMid.x, wMid.y, wB.x, wB.y);
  ctx.bezierCurveTo(
    wB.x + downX * wingDrop * 0.62 + tanX * 4 * px, wB.y + downY * wingDrop * 0.62 + tanY * 4 * px,
    wMid.x + downX * wingDrop * 1.05 + tanX * 14 * px, wMid.y + downY * wingDrop * 1.05 + tanY * 14 * px,
    wMid.x + downX * wingDrop, wMid.y + downY * wingDrop
  );
  ctx.bezierCurveTo(
    wMid.x + downX * wingDrop * 0.98 - tanX * 15 * px, wMid.y + downY * wingDrop * 0.98 - tanY * 15 * px,
    wA.x + downX * wingDrop * 0.58 - tanX * 4 * px, wA.y + downY * wingDrop * 0.58 - tanY * 4 * px,
    wA.x, wA.y
  );
  ctx.closePath();
  prims.fillAndStrokeWithHalo(ctx, stroke, hexToRgba(stroke, 0.24), lw * 0.95);

  // Ventana fenestrada central del ala cuadrilátera (reduce peso y permite ver la congruencia articular)
  const winCx = wMid.x + downX * wingDrop * 0.54;
  const winCy = wMid.y + downY * wingDrop * 0.54;
  const winAngle = Math.atan2(tanY, tanX);
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(winCx, winCy, Math.max(4.5, 7.5 * ws * px), Math.max(4.0, (isProfile ? 4.2 : 8.2) * ws * px), winAngle, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(3, 8, 16, 0.68)';
  ctx.fill();
  ctx.strokeStyle = hexToRgba(stroke, 0.85);
  ctx.lineWidth = 1.15;
  ctx.stroke();
  ctx.restore();

  // 2. Placa principal curva sobre la línea innominada (suprapectínea o infrapectínea)
  const halfW = (isInfra ? 4.6 : 5.2) * ws * px;
  const steps = Math.max(64, holes * 8);
  const topEdge = [];
  const botEdge = [];

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const s = evalBrimPx(t);
    const tipT = t < 0.05 ? t / 0.05 : t > 0.95 ? (1 - t) / 0.05 : 1;
    const wave = isLowProfile
      ? 0.78 + 0.22 * Math.cos(t * holes * Math.PI * 2 - Math.PI)
      : 0.92;
    const w = halfW * wave * (0.6 + 0.4 * tipT);
    topEdge.push({ x: s.x + s.nx * w, y: s.y + s.ny * w });
    botEdge.push({ x: s.x - s.nx * w, y: s.y - s.ny * w });
  }

  ctx.beginPath();
  ctx.moveTo(topEdge[0].x, topEdge[0].y);
  topEdge.forEach((pt) => ctx.lineTo(pt.x, pt.y));
  for (let i = botEdge.length - 1; i >= 0; i--) ctx.lineTo(botEdge[i].x, botEdge[i].y);
  ctx.closePath();
  prims.fillAndStrokeWithHalo(ctx, stroke, fill, lw);

  // 3. Combi-Holes a lo largo de la curva pélvica
  const layout = getSpecialtyScrewsLayoutLocalMm(item);
  layout.forEach((entry) => {
    const sc = entry.screw;
    const ox = entry.origin.x * px;
    const oy = entry.origin.y * px;
    prims.drawCombiHolePx(ctx, ox, oy, 2.0 * px, 1.55 * px, 0, stroke, sc, showAxial && !entry.visibleLongitudinal);
  });

  // 4. Trayectorias de tornillos (Rama pubiana, Columna Posterior, Infraacetabular y Ala Ilíaca)
  prims.renderAdvancedScrews(ctx, px, item, lw, opts);
}

function drawPelvicExternalFixator(ctx, px, item, stroke, fill, lw, opts, prims) {
  const fSpec = getPelvicFixatorVariantSpec(item.pelvicFixVariant || 'supraacetabular_anterior');
  const isProfile = item.viewMode === 'profile';
  const ws = Number(item.widthScale || 1);
  const ls = Number(item.lengthScale || 1);
  const halfW = (clamp(Number(item.widthMm || fSpec.defaultWidthMm), 110, 320) * ws * px) / 2;
  const barY = (isProfile ? -56 : -38) * ls * px;
  const barThick = Math.max(4.8, 7.2 * ws * px);
  const archDip = (isProfile ? -28 : -16) * ls * px;

  // 1. Pines Schanz / Supraacetabulares primero (detrás de las rótulas)
  prims.renderAdvancedScrews(ctx, px, item, lw, opts);

  if (fSpec.id === 'iliac_crest_dual') {
    // Doble barra anterior de control de daños (Cresta Ilíaca Bilateral)
    const xL1 = -halfW * 0.92;
    const xL2 = -halfW * 0.72;
    const xR2 = halfW * 0.72;
    const xR1 = halfW * 0.92;

    // Barra superior principal
    ctx.beginPath();
    ctx.moveTo(xL1 - 8 * px, barY + 6 * px);
    ctx.quadraticCurveTo(0, barY + archDip, xR1 + 8 * px, barY + 6 * px);
    prims.strokeLineWithHalo(ctx, stroke, barThick);

    // Segunda barra paralela de compresión/estabilidad rotacional
    ctx.beginPath();
    ctx.moveTo(xL2 - 6 * px, barY + 20 * px);
    ctx.quadraticCurveTo(0, barY + archDip + 16 * px, xR2 + 6 * px, barY + 20 * px);
    prims.strokeLineWithHalo(ctx, stroke, Math.max(3.6, barThick * 0.76));

    // Barras cortas laterales uniendo ambos pines de cada cresta
    [
      [xL1, xL2],
      [xR2, xR1]
    ].forEach(([xa, xb]) => {
      ctx.beginPath();
      ctx.moveTo(xa, barY + 4 * px);
      ctx.lineTo(xb, barY + 18 * px);
      prims.strokeLineWithHalo(ctx, '#e2e8f0', Math.max(3.0, barThick * 0.58));
    });

    // Rótulas / clamps en cada pin + conector central
    [
      { x: xL1, y: barY + 4 * px },
      { x: xL2, y: barY + 2 * px },
      { x: xR2, y: barY + 2 * px },
      { x: xR1, y: barY + 4 * px },
      { x: 0, y: barY + archDip * 0.52 }
    ].forEach((c) => {
      ctx.beginPath();
      ctx.arc(c.x, c.y, barThick * 0.85, 0, Math.PI * 2);
      prims.fillAndStrokeWithHalo(ctx, '#e2e8f0', 'rgba(15,23,42,0.92)', lw * 0.85);
    });
    return;
  }

  // Supraacetabular Anterior: 2 postes cortos + arco de carbono anterior despejado del abdomen
  const xL = -halfW * (isProfile ? 0.72 : 0.78);
  const xR = halfW * (isProfile ? 0.72 : 0.78);
  const pinTopY = barY + (isProfile ? 14 : 12) * px;

  // Postes / barras laterales hacia adelante
  ctx.beginPath();
  ctx.moveTo(xL, pinTopY);
  ctx.lineTo(xL - 6 * px, barY - 2 * px);
  ctx.moveTo(xR, pinTopY);
  ctx.lineTo(xR + 6 * px, barY - 2 * px);
  prims.strokeLineWithHalo(ctx, stroke, Math.max(4.0, barThick * 0.8));

  // Arco anterior de fibra de carbono (barra curva principal)
  ctx.beginPath();
  ctx.moveTo(xL - 12 * px, barY);
  ctx.quadraticCurveTo(0, barY + archDip * 1.15, xR + 12 * px, barY);
  prims.strokeLineWithHalo(ctx, stroke, barThick);

  // Rótulas pin-barra bilaterales + bloque central de compresión pélvica
  [
    { x: xL, y: pinTopY, r: barThick * 0.92 },
    { x: xR, y: pinTopY, r: barThick * 0.92 },
    { x: xL - 6 * px, y: barY - 1 * px, r: barThick * 0.78 },
    { x: xR + 6 * px, y: barY - 1 * px, r: barThick * 0.78 }
  ].forEach((c) => {
    ctx.beginPath();
    ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
    prims.fillAndStrokeWithHalo(ctx, '#e2e8f0', 'rgba(15,23,42,0.92)', lw * 0.85);
  });

  // Conector central de cierre en "libro abierto"
  const midY = barY + archDip * 0.58;
  ctx.beginPath();
  ctx.rect(-barThick * 1.15, midY - barThick * 0.85, barThick * 2.3, barThick * 1.7);
  prims.fillAndStrokeWithHalo(ctx, '#e2e8f0', 'rgba(15,23,42,0.92)', lw * 0.85);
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
    case 'plate_pelvis_quadrilateral':
      drawPelvisQuadrilateralPlate(ctx, px, item, stroke, fill, lw, opts, prims);
      return true;
    case 'ext_fixator_pelvic':
      drawPelvicExternalFixator(ctx, px, item, stroke, fill, lw, opts, prims);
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
  const unitLbl =
    item.type === 'nail_ttc_hindfoot'
      ? 'bloq.'
      : item.type === 'ext_fixator_pelvic'
      ? 'pines'
      : 'torn.';
  const scTag = screws.length ? ` · ${active.length}/${screws.length} ${unitLbl}` : '';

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
  if (item.type === 'plate_pelvis_quadrilateral') {
    const pqSpec = getPelvisQuadVariantSpec(item.pelvisVariant || 'suprapectineal_quad');
    return `Placa ${pqSpec.shortLabel}${lpTag} (${side}, ${viewLabel}) · ${item.holes || pqSpec.defaultHoles} orif.${scTag}`;
  }
  if (item.type === 'ext_fixator_pelvic') {
    const pfSpec = getPelvicFixatorVariantSpec(item.pelvicFixVariant || 'supraacetabular_anterior');
    const w = Math.round(clamp(Number(item.widthMm || pfSpec.defaultWidthMm), 110, 320) * (item.widthScale || 1));
    return `Fijador Pélvico ${pfSpec.shortLabel} (${viewLabel}) · Ø${item.pinDiameterMm || 5} mm · ancho ${w} mm${scTag}`;
  }
  return null;
}
