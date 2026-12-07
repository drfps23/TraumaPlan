/**
 * TraumaPlan — Implantes Avanzados de Osteosíntesis con Vistas AP / Lateral (advancedTraumaImplants.js)
 * Incluye Obenque refinado (Rótula ancho libre / Olécranon 2K o 1 Tornillo Ø6.5),
 * Clavo de Húmero, Placa Helicoidal de Húmero (MIPO 90°), Placas Condilares de
 * Húmero Distal (Medial y Dorsolateral), Placa Anatómica de Olécranon (con tornillo Home-Run),
 * Familia de Placas de Reconstrucción Maleables (7 formas), Familia Pilón Tibial y Tobillo
 * (Medial, Anterolateral/Chaput, Posterior/Sostén y Peroné Distal), Clavo Femoral Retrógrado,
 * Tornillo Canulado/Herbert, Cerclaje/Cable Metálico, Placa Dorsal de Radio Distal,
 * Placa Periprotésica de Fémur (con cables), Placa Platillo Tibial Medial/Posteromedial,
 * Clavos Elásticos Pediátricos (TEN) y Fijador Externo Puente/Delta Transarticular
 * con muescas LC-DCP de bajo perfil, Combi-Holes, halo de contraste radiográfico y
 * gestión individual de tornillos (Bloqueado vs. Cortical, color, longitud y ángulo).
 */

import {
  hexToRgba,
  drawHandleNode
} from '../arthroplasty/prosthesisPrimitives.js';
import {
  SPECIALTY_TRAUMA_CATALOG,
  KWIRE_VARIANTS,
  CORTICAL_BUTTON_VARIANTS,
  getCorticalButtonVariantSpec,
  OSTEOTOMY_VARIANTS,
  getOsteotomyVariantSpec,
  getOsteotomyLengthMm,
  PROX_FEMUR_FNS_VARIANTS,
  getProxFemurFnsVariantSpec,
  getProxFemurFnsLengthMm,
  PATELLA_MESH_VARIANTS,
  getPatellaMeshVariantSpec,
  MINI_FRAG_VARIANTS,
  getMiniFragVariantSpec,
  getMiniFragLengthMm,
  PELVIS_QUAD_VARIANTS,
  getPelvisQuadVariantSpec,
  getPelvisQuadLengthMm,
  makePelvisQuadPresetCtrlPts,
  PELVIC_FIXATOR_VARIANTS,
  getPelvicFixatorVariantSpec,
  isSpecialtyTraumaType,
  isSpecialtyNoScrewType,
  buildSpecialtyImplantScrews,
  getSpecialtyScrewsLayoutLocalMm,
  getSpecialtyTraumaHandlesLocalMm,
  getSpecialtyTraumaBoundsMm,
  drawSpecialtyTraumaImplant,
  describeSpecialtyTraumaImplant
} from './specialtyTraumaImplants.js';

export {
  KWIRE_VARIANTS,
  CORTICAL_BUTTON_VARIANTS,
  getCorticalButtonVariantSpec,
  OSTEOTOMY_VARIANTS,
  getOsteotomyVariantSpec,
  getOsteotomyLengthMm,
  PROX_FEMUR_FNS_VARIANTS,
  getProxFemurFnsVariantSpec,
  getProxFemurFnsLengthMm,
  PATELLA_MESH_VARIANTS,
  getPatellaMeshVariantSpec,
  MINI_FRAG_VARIANTS,
  getMiniFragVariantSpec,
  getMiniFragLengthMm,
  PELVIS_QUAD_VARIANTS,
  getPelvisQuadVariantSpec,
  getPelvisQuadLengthMm,
  makePelvisQuadPresetCtrlPts,
  PELVIC_FIXATOR_VARIANTS,
  getPelvicFixatorVariantSpec
};

const FALLBACK_PX_PER_MM = 4.0;
const DEG_PER_RAD = 180 / Math.PI;
const RAD_PER_DEG = Math.PI / 180;

const clamp = (val, min, max) => Math.max(min, Math.min(max, val));

function normalizeAngleDiff(deg) {
  return ((deg + 180) % 360 + 360) % 360 - 180;
}

const BASE_VISUAL = {
  viewMode: 'front', // 'front' (AP / Frente) | 'profile' (Lateral / Perfil)
  lowProfile: true,
  color: '#00e5ff',
  lineWidth: 1.9,
  sizeScale: 1.0,
  widthScale: 1.0,
  lengthScale: 1.0,
  showScrews: true
};

export const RECON_VARIANTS = [
  {
    id: 'straight',
    label: 'Recta 3.5 mm (Moldeo libre)',
    shortLabel: 'Recta',
    holeOptions: [4, 6, 8, 10, 12, 14],
    defaultHoles: 8,
    pitchMm: 14
  },
  {
    id: 'curved_pelvis',
    label: 'Curva Pelvis / Acetábulo (R88)',
    shortLabel: 'Curva Pelvis',
    holeOptions: [6, 8, 10, 12, 14],
    defaultHoles: 10,
    pitchMm: 14
  },
  {
    id: 'j_plate',
    label: 'En J (Pelvis / Columna Post.)',
    shortLabel: 'En J',
    holeOptions: [6, 8, 10, 12],
    defaultHoles: 8,
    pitchMm: 14
  },
  {
    id: 'y_plate',
    label: 'En Y (Húmero Distal / Acetábulo)',
    shortLabel: 'En Y',
    holeOptions: [6, 8, 10],
    defaultHoles: 8,
    pitchMm: 13
  },
  {
    id: 'spring_plate',
    label: 'Spring Plate / Resorte (Pared Post.)',
    shortLabel: 'Spring Plate',
    holeOptions: [3, 4, 5],
    defaultHoles: 4,
    pitchMm: 12
  },
  {
    id: 'symphysis',
    label: 'Sínfisis Púbica (Suprapúbica)',
    shortLabel: 'Sínfisis Púbica',
    holeOptions: [4, 6],
    defaultHoles: 4,
    pitchMm: 15
  },
  {
    id: 'calcaneus',
    label: 'Calcáneo Perimetral (Bajo Perfil)',
    shortLabel: 'Calcáneo',
    holeOptions: [8, 10, 12],
    defaultHoles: 10,
    pitchMm: 11
  }
];

export function getReconVariantSpec(variantId) {
  return RECON_VARIANTS.find((v) => v.id === variantId) || RECON_VARIANTS[0];
}

export const PILON_VARIANTS = [
  {
    id: 'medial_distal_tibia',
    label: 'Tibia Distal Medial (Cuchara 3.5 / 2.7 mm)',
    shortLabel: 'Tibia Dist. Medial',
    holeOptions: [6, 8, 10, 12, 14],
    defaultHoles: 8,
    distalCount: 4,
    baseHeadMm: 44,
    pitchMm: 14
  },
  {
    id: 'anterolateral_distal_tibia',
    label: 'Tibia Distal Anterolateral (Chaput / L)',
    shortLabel: 'Tibia Anterolat.',
    holeOptions: [6, 8, 10, 12, 14],
    defaultHoles: 8,
    distalCount: 4,
    baseHeadMm: 42,
    pitchMm: 14
  },
  {
    id: 'posterior_distal_tibia',
    label: 'Tibia Distal Posterior / Posterolateral (Sostén)',
    shortLabel: 'Tibia Posterior',
    holeOptions: [5, 7, 9, 11],
    defaultHoles: 7,
    distalCount: 3,
    baseHeadMm: 36,
    pitchMm: 14
  },
  {
    id: 'distal_fibula',
    label: 'Peroné Distal Anatómica (2.7 / 3.5 mm)',
    shortLabel: 'Peroné Distal',
    holeOptions: [6, 8, 10, 12],
    defaultHoles: 8,
    distalCount: 4,
    baseHeadMm: 38,
    pitchMm: 12
  }
];

export function getPilonVariantSpec(variantId) {
  return PILON_VARIANTS.find((v) => v.id === variantId) || PILON_VARIANTS[0];
}

export function getPilonLengthMm(variantId, holes) {
  const v = getPilonVariantSpec(variantId);
  const h = Number(holes || v.defaultHoles);
  const shaft = Math.max(2, h - v.distalCount);
  return v.baseHeadMm + shaft * v.pitchMm;
}

export const DORSAL_RADIUS_VARIANTS = [
  {
    id: 'dorsal_intermediate',
    label: 'Columna Intermedia / Dorsal en T (2.4 mm)',
    shortLabel: 'Dorsal Intermedia',
    holeOptions: [5, 7, 9],
    defaultHoles: 7,
    distalCount: 3,
    baseHeadMm: 26,
    pitchMm: 9
  },
  {
    id: 'dorsal_radial',
    label: 'Columna Radial / Estiloides (2.4 mm)',
    shortLabel: 'Columna Radial',
    holeOptions: [5, 7, 9],
    defaultHoles: 7,
    distalCount: 2,
    baseHeadMm: 24,
    pitchMm: 9
  }
];

export function getDorsalRadiusVariantSpec(id) {
  return DORSAL_RADIUS_VARIANTS.find((v) => v.id === id) || DORSAL_RADIUS_VARIANTS[0];
}

export const PERIPROSTHETIC_VARIANTS = [
  {
    id: 'proximal_hook_cable',
    label: 'Fémur Proximal / Trocantérica + Cables (4.5 mm)',
    shortLabel: 'Periprost. Proximal',
    holeOptions: [8, 10, 12, 14, 16],
    defaultHoles: 10,
    proxCount: 4,
    pitchMm: 18
  },
  {
    id: 'shaft_cable',
    label: 'Diafisaria Periprotésica + Cables (4.5 mm)',
    shortLabel: 'Periprost. Diáfisis',
    holeOptions: [8, 10, 12, 14, 16],
    defaultHoles: 10,
    proxCount: 4,
    pitchMm: 18
  }
];

export function getPeriprostheticVariantSpec(id) {
  return PERIPROSTHETIC_VARIANTS.find((v) => v.id === id) || PERIPROSTHETIC_VARIANTS[0];
}

export const TIBIAL_PLATEAU_VARIANTS = [
  {
    id: 'medial_rafting',
    label: 'Platillo Tibial Medial (Sostén / Rafting 3.5 mm)',
    shortLabel: 'Platillo Medial',
    holeOptions: [5, 7, 9, 11],
    defaultHoles: 7,
    proxCount: 3,
    baseHeadMm: 42,
    pitchMm: 14
  },
  {
    id: 'posteromedial_buttress',
    label: 'Platillo Posteromedial Antideslizante (3.5 mm)',
    shortLabel: 'Posteromedial',
    holeOptions: [5, 7, 9, 11],
    defaultHoles: 7,
    proxCount: 3,
    baseHeadMm: 38,
    pitchMm: 14
  }
];

export function getTibialPlateauVariantSpec(id) {
  return TIBIAL_PLATEAU_VARIANTS.find((v) => v.id === id) || TIBIAL_PLATEAU_VARIANTS[0];
}

export const BRIDGING_FIXATOR_VARIANTS = [
  {
    id: 'knee_elbow_bridge',
    label: 'Puente Articular (Rodilla / Codo)',
    shortLabel: 'Puente Articular',
    pinCount: 4
  },
  {
    id: 'ankle_delta',
    label: 'Marco Delta Tobillo / Pilón',
    shortLabel: 'Delta Tobillo',
    pinCount: 4
  }
];

export function getBridgingFixatorVariantSpec(id) {
  return BRIDGING_FIXATOR_VARIANTS.find((v) => v.id === id) || BRIDGING_FIXATOR_VARIANTS[0];
}

export function makeReconPresetCtrlPts(variantId = 'straight', holes = 8) {
  const v = getReconVariantSpec(variantId);
  const h = Number(holes || v.defaultHoles);
  const span = h * (v.pitchMm || 14);
  const half = span / 2;

  switch (v.id) {
    case 'curved_pelvis': {
      // Arco anatómico R88 para línea innominada / pared posterior de acetábulo
      const sag = Math.min(36, Math.max(16, span * 0.22));
      return [
        { x: -sag * 0.35, y: -half * 0.92 },
        { x: sag * 0.95, y: 0 },
        { x: -sag * 0.35, y: half * 0.92 }
      ];
    }
    case 'j_plate': {
      // Tallo proximal recto + curva distal cerrada en "J"
      const hookX = Math.min(44, Math.max(22, span * 0.32));
      return [
        { x: -hookX * 0.22, y: -half },
        { x: -hookX * 0.16, y: half * 0.42 },
        { x: hookX * 0.88, y: half * 0.78 }
      ];
    }
    case 'y_plate': {
      // Tallo proximal + horquilla central + proyección distal entre ramas
      return [
        { x: 0, y: -half },
        { x: 0, y: half * 0.08 },
        { x: 0, y: half * 0.92 }
      ];
    }
    case 'spring_plate': {
      // Placa corta con leve arco de contención hacia el reborde posterior
      return [
        { x: -3, y: -half },
        { x: 5, y: 0 },
        { x: -2, y: half }
      ];
    }
    case 'symphysis': {
      // Arco suprapúbico horizontal (izquierda -> centro convexo -> derecha)
      const wHalf = Math.max(32, (h * 15) / 2);
      const arch = Math.max(11, wHalf * 0.34);
      return [
        { x: -wHalf, y: arch * 0.45 },
        { x: 0, y: -arch },
        { x: wHalf, y: arch * 0.45 }
      ];
    }
    case 'calcaneus': {
      // Eje longitudinal del calcáneo lateral: apófisis anterior -> tálamo -> tuberosidad
      const cHalf = Math.max(30, 24 + h * 1.4);
      return [
        { x: -cHalf, y: 5 },
        { x: 0, y: -7 },
        { x: cHalf, y: 6 }
      ];
    }
    case 'straight':
    default:
      return [
        { x: 0, y: -half },
        { x: 0, y: 0 },
        { x: 0, y: half }
      ];
  }
}

export const ADVANCED_TRAUMA_CATALOG = {
  tension_band: {
    id: 'tension_band',
    name: 'Banda de Tensión (Obenque)',
    shortName: 'Obenque',
    category: 'Rótula (ancho libre) · Olécranon (2K o 1 Tornillo Ø6.5) · AP/Lat',
    viewLabels: { front: 'AP', profile: 'Lateral' },
    variants: [
      { id: 'patella_k', label: 'Rótula (2 Agujas K)' },
      { id: 'olecranon_k', label: 'Olécranon (2 Agujas K)' },
      { id: 'olecranon_screw', label: 'Olécranon (1 Tornillo Ø6.5)' }
    ],
    defaults: {
      ...BASE_VISUAL,
      variant: 'patella_k',
      widthMm: 22,
      lengthMm: 78,
      kWireDiaMm: 2.0,
      screwDiaMm: 6.5
    }
  },
  nail_humerus: {
    id: 'nail_humerus',
    name: 'Clavo Endomedular de Húmero',
    shortName: 'Clavo Húmero',
    category: 'Clavo Humeral Multibloqueo (AP / Lateral)',
    viewLabels: { front: 'AP', profile: 'Lateral' },
    diaOptionsMm: [7, 8, 9, 10],
    lenOptionsMm: [180, 200, 220, 240, 260, 280, 300],
    defaults: {
      ...BASE_VISUAL,
      color: '#ff2a85',
      diameterMm: 8,
      lengthMm: 240,
      proxScrews: 3,
      distScrews: 2
    }
  },
  plate_humeral_helical: {
    id: 'plate_humeral_helical',
    name: 'Placa Helicoidal de Húmero (MIPO)',
    shortName: 'Helicoidal Húmero',
    category: 'Torsión 90° (Lateral proximal → Anterior distal) · AP/Lat',
    viewLabels: { front: 'AP', profile: 'Lateral' },
    holeOptions: [6, 8, 10, 12, 14],
    defaults: {
      ...BASE_VISUAL,
      systemMm: 3.5,
      holes: 10,
      lengthMm: 200
    }
  },
  plate_humerus_distal_medial: {
    id: 'plate_humerus_distal_medial',
    name: 'Placa Condilar Húmero Distal — Medial',
    shortName: 'Húm. Distal Medial',
    category: 'Columna Medial 3.5/2.7 mm (AP / Lateral)',
    viewLabels: { front: 'AP', profile: 'Lateral' },
    holeOptions: [5, 7, 9, 11],
    defaults: {
      ...BASE_VISUAL,
      color: '#00e5ff',
      systemMm: 3.5,
      holes: 7,
      lengthMm: 120
    }
  },
  plate_humerus_distal_lateral: {
    id: 'plate_humerus_distal_lateral',
    name: 'Placa Condilar Húmero Distal — Dorsolateral',
    shortName: 'Húm. Distal Lateral',
    category: 'Columna Lateral 3.5/2.7 mm (AP / Lateral)',
    viewLabels: { front: 'AP', profile: 'Lateral' },
    holeOptions: [5, 7, 9, 11],
    defaults: {
      ...BASE_VISUAL,
      color: '#22ff66',
      systemMm: 3.5,
      holes: 7,
      lengthMm: 120
    }
  },
  plate_recon_malleable: {
    id: 'plate_recon_malleable',
    name: 'Placas de Reconstrucción Maleables',
    shortName: 'Recon. Maleable',
    category: 'Recta · Curva Pelvis · En J · En Y · Spring · Sínfisis · Calcáneo',
    viewLabels: { front: 'Frente', profile: 'Perfil' },
    reconVariants: RECON_VARIANTS,
    holeOptions: [4, 6, 8, 10, 12, 14],
    defaults: {
      ...BASE_VISUAL,
      reconVariant: 'straight',
      systemMm: 3.5,
      holes: 8,
      lengthMm: 112,
      ctrlPts: [
        { x: 0, y: -56 },
        { x: 0, y: 0 },
        { x: 0, y: 56 }
      ]
    }
  },
  plate_pilon_ankle: {
    id: 'plate_pilon_ankle',
    name: 'Placas Pilón Tibial y Tobillo',
    shortName: 'Pilón / Tobillo',
    category: 'Medial · Anterolateral (Chaput) · Posterior · Peroné Distal · AP/Lat',
    viewLabels: { front: 'AP', profile: 'Lateral' },
    pilonVariants: PILON_VARIANTS,
    holeOptions: [6, 8, 10, 12, 14],
    defaults: {
      ...BASE_VISUAL,
      color: '#00e5ff',
      pilonVariant: 'medial_distal_tibia',
      systemMm: 3.5,
      holes: 8,
      lengthMm: 100
    }
  },
  nail_femur_retrograde: {
    id: 'nail_femur_retrograde',
    name: 'Clavo Femoral Retrógrado',
    shortName: 'Clavo Retrógrado',
    category: 'Fémur Distal / Diafisario · Bloq. Condilares + Prox. (AP / Lat)',
    viewLabels: { front: 'AP', profile: 'Lateral' },
    diaOptionsMm: [9, 10, 11, 12, 13],
    lenOptionsMm: [160, 180, 200, 220, 240, 260, 280, 300, 320, 340, 360, 380],
    defaults: {
      ...BASE_VISUAL,
      color: '#ff2a85',
      diameterMm: 11,
      lengthMm: 240,
      proxScrews: 2,
      distScrews: 3
    }
  },
  plate_olecranon: {
    id: 'plate_olecranon',
    name: 'Placa Anatómica de Olécranon',
    shortName: 'Placa Olécranon',
    category: 'Gancho proximal + Tornillo Home-Run + Coronoideo (Lat / AP)',
    viewLabels: { front: 'Lateral', profile: 'AP (Dorsal)' },
    holeOptions: [5, 7, 9, 11],
    defaults: {
      ...BASE_VISUAL,
      color: '#00e5ff',
      systemMm: 3.5,
      holes: 7,
      lengthMm: 102
    }
  },
  screw_cannulated_herbert: {
    id: 'screw_cannulated_herbert',
    name: 'Tornillo Canulado / Herbert (Sin Cabeza)',
    shortName: 'Canulado / Herbert',
    category: 'Canulado c/ Arandela (4.0–7.3) · Herbert Sin Cabeza (2.4–4.5) · Lat/Axial',
    menuGroup: 'screws',
    viewLabels: { front: 'Lateral', profile: 'Axial' },
    variants: [
      { id: 'cannulated_washer', label: 'Canulado con Arandela (Rosca Parcial)' },
      { id: 'herbert_headless', label: 'Herbert / Compresión Sin Cabeza' }
    ],
    diaOptionsMm: [2.4, 3.0, 4.0, 4.5, 6.5, 7.3],
    defaults: {
      ...BASE_VISUAL,
      color: '#ffee00',
      variant: 'cannulated_washer',
      diameterMm: 6.5,
      lengthMm: 75
    }
  },
  cerclage_cable: {
    id: 'cerclage_cable',
    name: 'Cerclaje / Cable Metálico',
    shortName: 'Cerclaje / Cable',
    category: '1–3 Cables c/ Grapa Crimp o Alambre Torsión · Ancho libre · AP/Axial',
    menuGroup: 'screws',
    viewLabels: { front: 'AP / Lat', profile: 'Axial' },
    variants: [
      { id: 'cable_crimp', label: 'Cable Metálico + Grapa (Crimp)' },
      { id: 'wire_twist', label: 'Alambre de Cerclaje (Torsión)' }
    ],
    defaults: {
      ...BASE_VISUAL,
      color: '#ffee00',
      variant: 'cable_crimp',
      cableCount: 2,
      widthMm: 34,
      spacingMm: 18,
      lengthMm: 46
    }
  },
  plate_dorsal_radius: {
    id: 'plate_dorsal_radius',
    name: 'Placa Dorsal de Radio Distal',
    shortName: 'Dorsal Radio',
    category: 'Columna Intermedia / Radial 2.4 mm · Bajo Perfil · AP/Lat',
    menuGroup: 'plates',
    viewLabels: { front: 'AP (Dorsal)', profile: 'Lateral' },
    dorsalVariants: DORSAL_RADIUS_VARIANTS,
    holeOptions: [5, 7, 9],
    defaults: {
      ...BASE_VISUAL,
      color: '#00e5ff',
      dorsalVariant: 'dorsal_intermediate',
      systemMm: 2.4,
      holes: 7,
      lengthMm: 62
    }
  },
  plate_periprosthetic_femur: {
    id: 'plate_periprosthetic_femur',
    name: 'Placa Periprotésica de Fémur (+ Cables)',
    shortName: 'Periprotésica Fémur',
    category: 'Proximal / Diáfisis 4.5 mm · Cables de Cerclaje + Bloqueos · AP/Lat',
    menuGroup: 'plates',
    viewLabels: { front: 'AP', profile: 'Lateral' },
    periprostheticVariants: PERIPROSTHETIC_VARIANTS,
    holeOptions: [8, 10, 12, 14, 16],
    defaults: {
      ...BASE_VISUAL,
      color: '#00e5ff',
      periprostheticVariant: 'proximal_hook_cable',
      systemMm: 4.5,
      holes: 10,
      cableCount: 2,
      lengthMm: 210
    }
  },
  plate_tibial_plateau_medial: {
    id: 'plate_tibial_plateau_medial',
    name: 'Placa Platillo Tibial Medial / Posteromedial',
    shortName: 'Platillo Medial',
    category: 'Sostén Medial / Posteromedial 3.5 mm + Rafting · AP/Lat',
    menuGroup: 'plates',
    viewLabels: { front: 'AP', profile: 'Lateral' },
    plateauVariants: TIBIAL_PLATEAU_VARIANTS,
    holeOptions: [5, 7, 9, 11],
    defaults: {
      ...BASE_VISUAL,
      color: '#22ff66',
      plateauVariant: 'medial_rafting',
      systemMm: 3.5,
      holes: 7,
      lengthMm: 98
    }
  },
  nail_elastic_ten: {
    id: 'nail_elastic_ten',
    name: 'Clavos Elásticos Pediátricos (TEN / Nancy)',
    shortName: 'Clavos TEN',
    category: 'Doble C Opuesta · Ø2.0–4.0 mm · Arco calibrable · AP/Lat',
    menuGroup: 'nails',
    viewLabels: { front: 'AP', profile: 'Lateral' },
    diaOptionsMm: [2.0, 2.5, 3.0, 3.5, 4.0],
    lenOptionsMm: [180, 220, 260, 300, 340, 380, 420],
    defaults: {
      ...BASE_VISUAL,
      color: '#22ff66',
      diameterMm: 3.0,
      lengthMm: 280,
      widthMm: 22
    }
  },
  ext_fixator_bridging: {
    id: 'ext_fixator_bridging',
    name: 'Fijador Externo Puente / Delta Transarticular',
    shortName: 'Fijador Puente/Delta',
    category: 'Puente Rodilla/Codo · Marco Delta Tobillo/Pilón · Pines calibr. · AP/Lat',
    menuGroup: 'fixators',
    viewLabels: { front: 'AP', profile: 'Lateral' },
    fixatorVariants: BRIDGING_FIXATOR_VARIANTS,
    diaOptionsMm: [4.0, 5.0, 6.0],
    lenOptionsMm: [220, 260, 300, 340, 380, 420],
    defaults: {
      ...BASE_VISUAL,
      color: '#f59e0b',
      fixatorVariant: 'knee_elbow_bridge',
      pinDiameterMm: 5.0,
      lengthMm: 300
    }
  },
  ...SPECIALTY_TRAUMA_CATALOG
};

export const ADVANCED_TRAUMA_LIST = Object.values(ADVANCED_TRAUMA_CATALOG);

export function isAdvancedTraumaType(type) {
  return Boolean(ADVANCED_TRAUMA_CATALOG[type]);
}

export function getAdvancedViewLabel(item) {
  const spec = ADVANCED_TRAUMA_CATALOG[item?.type];
  const labels = spec?.viewLabels || { front: 'AP', profile: 'Lateral' };
  return item?.viewMode === 'profile' ? labels.profile : labels.front;
}

function getTransform(engine, calibration, item) {
  const o = engine.imageToScreen(item.x, item.y);
  const ux = engine.imageToScreen(item.x + 1, item.y);
  const screenPxPerImgPx = Math.hypot(ux.x - o.x, ux.y - o.y) || 1;
  const imgRotRad = Math.atan2(ux.y - o.y, ux.x - o.x);
  const imgPxPerMm = calibration?.isCalibrated() ? calibration.pixelsPerMm : FALLBACK_PX_PER_MM;

  return {
    origin: o,
    pxPerMm: imgPxPerMm * screenPxPerImgPx * (item.sizeScale || 1.0),
    totalAngleRad: (item.angleRad || 0) + imgRotRad,
    flip: item.flipped === -1 ? -1 : 1
  };
}

function getReconCtrlPts(item) {
  if (Array.isArray(item.ctrlPts) && item.ctrlPts.length === 3) {
    return item.ctrlPts.map((p) => ({ x: Number(p.x) || 0, y: Number(p.y) || 0 }));
  }
  return makeReconPresetCtrlPts(item.reconVariant || 'straight', item.holes || 8);
}

function evalQuadBezier(p0, p1, p2, t) {
  const u = 1 - t;
  const x = u * u * p0.x + 2 * u * t * p1.x + t * t * p2.x;
  const y = u * u * p0.y + 2 * u * t * p1.y + t * t * p2.y;
  const tx = 2 * u * (p1.x - p0.x) + 2 * t * (p2.x - p1.x);
  const ty = 2 * u * (p1.y - p0.y) + 2 * t * (p2.y - p1.y);
  const mag = Math.hypot(tx, ty) || 1;
  return { x, y, tx: tx / mag, ty: ty / mag, nx: -ty / mag, ny: tx / mag };
}

/**
 * Calcula los centros de los orificios (en mm locales) para las 7 variantes de reconstrucción maleable.
 * Devuelve arreglo de { x, y, tx, ty, nx, ny, branch, role, shortLabel, label }.
 */
function getReconHoleLayoutLocalMm(item) {
  const variant = item.reconVariant || 'straight';
  const pts = getReconCtrlPts(item);
  const holes = Math.max(3, Number(item.holes || 8));

  // 1. Placa en Y: tallo proximal + 2 ramas distales divergentes
  if (variant === 'y_plate') {
    const p0 = pts[0];
    const pMid = pts[1];
    const p2 = pts[2];
    const armHolesEach = holes >= 10 ? 3 : 2;
    const stemHoles = Math.max(2, holes - armHolesEach * 2);

    const dxStem = pMid.x - p0.x;
    const dyStem = pMid.y - p0.y;
    const stemLen = Math.hypot(dxStem, dyStem) || 1;
    const stx = dxStem / stemLen;
    const sty = dyStem / stemLen;
    const snx = -sty;
    const sny = stx;

    const dxDist = p2.x - pMid.x;
    const dyDist = p2.y - pMid.y;
    const distLen = Math.max(24, Math.hypot(dxDist, dyDist));
    const dtx = dxDist / (Math.hypot(dxDist, dyDist) || 1);
    const dty = dyDist / (Math.hypot(dxDist, dyDist) || 1);
    const dnx = -dty;
    const dny = dtx;

    const spreadRad = 29 * RAD_PER_DEG;
    const cosS = Math.cos(spreadRad);
    const sinS = Math.sin(spreadRad);
    const leftDir = { x: dtx * cosS - dty * sinS, y: dtx * sinS + dty * cosS };
    const rightDir = { x: dtx * cosS + dty * sinS, y: -dtx * sinS + dty * cosS };

    const out = [];
    for (let i = 0; i < stemHoles; i++) {
      const t = (i + 0.5) / stemHoles;
      out.push({
        x: p0.x + dxStem * t,
        y: p0.y + dyStem * t,
        tx: stx, ty: sty, nx: snx, ny: sny,
        branch: 'stem', role: 'shaft',
        shortLabel: `${i + 1}`,
        label: `Tallo #${i + 1}`
      });
    }
    for (let i = 0; i < armHolesEach; i++) {
      const frac = (i + 0.85) / (armHolesEach + 0.25);
      out.push({
        x: pMid.x + leftDir.x * distLen * frac,
        y: pMid.y + leftDir.y * distLen * frac,
        tx: leftDir.x, ty: leftDir.y, nx: dnx, ny: dny,
        branch: 'left', role: 'head',
        shortLabel: `A${i + 1}`,
        label: `Rama A #${i + 1}`
      });
    }
    for (let i = 0; i < armHolesEach; i++) {
      const frac = (i + 0.85) / (armHolesEach + 0.25);
      out.push({
        x: pMid.x + rightDir.x * distLen * frac,
        y: pMid.y + rightDir.y * distLen * frac,
        tx: rightDir.x, ty: rightDir.y, nx: dnx, ny: dny,
        branch: 'right', role: 'head',
        shortLabel: `B${i + 1}`,
        label: `Rama B #${i + 1}`
      });
    }
    return out;
  }

  // 2. Calcáneo Perimetral: malla anatómica moldeable sobre p0 (Ant.), p1 (Tálamo), p2 (Tuberosidad)
  if (variant === 'calcaneus') {
    const [pAnt, pTal, pTub] = pts;
    const dx = pTub.x - pAnt.x;
    const dy = pTub.y - pAnt.y;
    const baseLen = Math.max(40, Math.hypot(dx, dy));
    const ux = dx / baseLen;
    const uy = dy / baseLen;
    // Normal orientada hacia plantar (+y aprox.)
    let pxDown = -uy;
    let pyDown = ux;
    if (pyDown < 0) { pxDown = -pxDown; pyDown = -pyDown; }

    const midBase = { x: (pAnt.x + pTub.x) / 2, y: (pAnt.y + pTub.y) / 2 };
    const drop = Math.max(15, baseLen * 0.28);

    // Nodos perimetrales en mm locales
    const antSup = { x: pAnt.x + ux * 3 - pxDown * 2, y: pAnt.y + uy * 3 - pyDown * 2 };
    const antInf = { x: pAnt.x + ux * 9 + pxDown * (drop * 0.72), y: pAnt.y + uy * 9 + pyDown * (drop * 0.72) };
    const talAnt = { x: (pAnt.x + pTal.x) * 0.5 - pxDown * 3, y: (pAnt.y + pTal.y) * 0.5 - pyDown * 3 };
    const talTop = { x: pTal.x - pxDown * 4, y: pTal.y - pyDown * 4 };
    const talPost = { x: (pTal.x + pTub.x) * 0.5 - pxDown * 2, y: (pTal.y + pTub.y) * 0.5 - pyDown * 2 };
    const tubSup = { x: pTub.x - ux * 3 - pxDown * 1, y: pTub.y - uy * 3 - pyDown * 1 };
    const tubMid = { x: pTub.x - ux * 2 + pxDown * (drop * 0.55), y: pTub.y - uy * 2 + pyDown * (drop * 0.55) };
    const tubInf = { x: pTub.x - ux * 11 + pxDown * (drop * 0.96), y: pTub.y - uy * 11 + pyDown * (drop * 0.96) };
    const plantMid = { x: midBase.x + pxDown * (drop * 0.92), y: midBase.y + pyDown * (drop * 0.92) };
    const centBar = { x: pTal.x + pxDown * (drop * 0.42), y: pTal.y + pyDown * (drop * 0.42) };
    const extraAnt = { x: (antInf.x + plantMid.x) * 0.5, y: (antInf.y + plantMid.y) * 0.5 };
    const extraPost = { x: (plantMid.x + tubInf.x) * 0.5, y: (plantMid.y + tubInf.y) * 0.5 };

    const baseList = [
      { pt: antSup, sl: 'A1', lb: 'Apóf. Anterior Sup.', role: 'head' },
      { pt: antInf, sl: 'A2', lb: 'Apóf. Anterior Inf.', role: 'head' },
      { pt: talAnt, sl: 'T1', lb: 'Tálamo Anterior', role: 'head' },
      { pt: talTop, sl: 'T2', lb: 'Tálamo / Sustentáculo', role: 'head' },
      { pt: talPost, sl: 'T3', lb: 'Tálamo Posterior', role: 'head' },
      { pt: tubSup, sl: 'P1', lb: 'Tuberosidad Sup.', role: 'shaft' },
      { pt: tubMid, sl: 'P2', lb: 'Tuberosidad Media', role: 'shaft' },
      { pt: tubInf, sl: 'P3', lb: 'Tuberosidad Plantar', role: 'shaft' }
    ];
    if (holes >= 10) {
      baseList.push(
        { pt: plantMid, sl: 'B1', lb: 'Puente Plantar', role: 'shaft' },
        { pt: centBar, sl: 'C1', lb: 'Barra Subastragalina', role: 'head' }
      );
    }
    if (holes >= 12) {
      baseList.push(
        { pt: extraAnt, sl: 'B2', lb: 'Puente Ant-Plantar', role: 'shaft' },
        { pt: extraPost, sl: 'B3', lb: 'Puente Post-Plantar', role: 'shaft' }
      );
    }

    return baseList.slice(0, holes).map((h) => ({
      x: h.pt.x,
      y: h.pt.y,
      tx: ux, ty: uy,
      nx: pxDown, ny: pyDown,
      branch: 'calcaneus',
      role: h.role,
      shortLabel: h.sl,
      label: h.lb
    }));
  }

  // 3. Sínfisis Púbica: distribución simétrica dejando puente central más amplio sobre la sínfisis
  if (variant === 'symphysis') {
    const ts =
      holes === 4
        ? [0.13, 0.34, 0.66, 0.87]
        : [0.09, 0.24, 0.39, 0.61, 0.76, 0.91];
    return ts.map((t, i) => {
      const s = evalQuadBezier(pts[0], pts[1], pts[2], t);
      // Normal hacia caudal (+y)
      const flipN = s.ny < 0 ? -1 : 1;
      const sideTxt = i < holes / 2 ? 'Izq.' : 'Der.';
      return {
        x: s.x, y: s.y,
        tx: s.tx, ty: s.ty,
        nx: s.nx * flipN, ny: s.ny * flipN,
        branch: 'symphysis',
        role: 'shaft',
        shortLabel: `${i + 1}`,
        label: `Rama ${sideTxt} #${i + 1}`
      };
    });
  }

  // 4. Recta, Curva Pelvis, En J, Spring Plate (curva cuadrática continua)
  const out = [];
  for (let i = 0; i < holes; i++) {
    const t =
      variant === 'spring_plate'
        ? 0.14 + (i / Math.max(1, holes - 1)) * 0.62
        : (i + 0.5) / holes;
    const s = evalQuadBezier(pts[0], pts[1], pts[2], t);
    out.push({
      x: s.x, y: s.y,
      tx: s.tx, ty: s.ty,
      nx: s.nx, ny: s.ny,
      branch: 'main',
      role: 'shaft',
      shortLabel: `${i + 1}`,
      label: `Orificio #${i + 1}`
    });
  }
  return out;
}

/* ============================================================
   PRIMITIVAS DE ALTO CONTRASTE, COMBI-HOLE Y TORNILLO BLOQ/CORT
   ============================================================ */

function fillAndStrokeWithHalo(ctx, stroke, fill, lw) {
  ctx.fillStyle = fill;
  ctx.fill();

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(2, 6, 14, 0.88)';
  ctx.lineWidth = lw + 2.2;
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.stroke();
  ctx.restore();
}

function strokeLineWithHalo(ctx, stroke, lw) {
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(2, 6, 14, 0.85)';
  ctx.lineWidth = lw + 2.2;
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.stroke();
  ctx.restore();
}

function drawAxialScrewHead(ctx, x, y, r, stroke, isLocking = true) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = hexToRgba(stroke, 0.86);
  ctx.fill();
  ctx.strokeStyle = 'rgba(2, 6, 14, 0.92)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    const hx = x + Math.cos(a) * r * 0.45;
    const hy = y + Math.sin(a) * r * 0.45;
    if (i === 0) ctx.moveTo(hx, hy);
    else ctx.lineTo(hx, hy);
  }
  ctx.closePath();
  ctx.fillStyle = 'rgba(3, 8, 16, 0.88)';
  ctx.fill();

  if (isLocking) {
    ctx.beginPath();
    ctx.arc(x, y, r * 1.08, 0, Math.PI * 2);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 0.9;
    ctx.stroke();
  }
  ctx.restore();
}

function drawCombiHolePx(ctx, x, y, rx, ry, angleRad, plateColor, screw, showAxial) {
  ctx.save();
  ctx.translate(x, y);
  if (angleRad) ctx.rotate(angleRad);

  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(3, 8, 16, 0.86)';
  ctx.fill();
  ctx.strokeStyle = plateColor;
  ctx.lineWidth = 1.15;
  ctx.stroke();

  const isHorizontal = rx > ry;
  const lockOff = (isHorizontal ? rx : ry) * 0.28;
  const lockR = Math.min(rx, ry) * 0.72;
  ctx.beginPath();
  ctx.arc(isHorizontal ? -lockOff : 0, isHorizontal ? 0 : -lockOff, lockR, 0, Math.PI * 2);
  ctx.strokeStyle = hexToRgba(plateColor, 0.78);
  ctx.lineWidth = 0.85;
  ctx.setLineDash([2, 1.4]);
  ctx.stroke();
  ctx.setLineDash([]);

  if (showAxial && screw && screw.active) {
    const isLock = screw.lockType !== 'cortical';
    const scCol = screw.color || '#ffee00';
    const headShift = isLock ? -lockOff : lockOff * 0.85;
    drawAxialScrewHead(
      ctx,
      isHorizontal ? headShift : 0,
      isHorizontal ? 0 : headShift,
      Math.min(rx, ry) * 0.88,
      scCol,
      isLock
    );
  }
  ctx.restore();
}

function drawAdvThreadedScrew(ctx, x1, y1, x2, y2, diaPx, opts = {}) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  if (len < 3) return;

  const ang = Math.atan2(y2 - y1, x2 - x1);
  const stroke = opts.stroke || '#ffee00';
  const isSel = Boolean(opts.isSel);
  const isHov = Boolean(opts.isHov);
  const isLocking = opts.lockType === 'locking';
  const isPartial = Boolean(opts.partialThread);
  const lw = (Number(opts.lineWidth) || 1.6) * (isSel || isHov ? 1.25 : 0.92);
  const haloColor = isSel ? 'rgba(255, 255, 255, 0.92)' : 'rgba(2, 6, 14, 0.88)';
  const haloW = lw + (isSel ? 2.8 : 1.9);
  const fill = hexToRgba(stroke, isSel ? 0.5 : 0.36);

  const d = Math.max(3.2, diaPx);
  const rOut = d * (isPartial ? 0.54 : 0.5);
  const rCore = rOut * (isPartial ? 0.56 : 0.66);
  const rHead = rOut * (isLocking ? 1.52 : 1.66);
  const headLen = Math.min(len * 0.18, Math.max(d * (isLocking ? 0.8 : 0.72), 4.2));
  const tipLen = Math.min(len * 0.18, Math.max(d * 0.85, 4.5));
  const bodyEnd = Math.max(headLen + 2, len - tipLen);
  const pitch = Math.max(2.6, d * (isPartial ? 0.48 : 0.38));
  const threadStart = isPartial
    ? Math.max(headLen + 2, bodyEnd - (bodyEnd - headLen) * 0.44)
    : headLen + Math.max(1.2, pitch * 0.5);

  ctx.save();
  ctx.translate(x1, y1);
  ctx.rotate(ang);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  ctx.beginPath();
  if (isLocking) {
    ctx.moveTo(0, -rHead);
    ctx.lineTo(0, rHead);
    ctx.lineTo(headLen * 1.04, rCore * 1.08);
    ctx.lineTo(headLen * 1.04, -rCore * 1.08);
    ctx.closePath();
  } else {
    ctx.moveTo(0, -rHead);
    ctx.quadraticCurveTo(-headLen * 0.68, 0, 0, rHead);
    ctx.lineTo(headLen, rCore);
    ctx.lineTo(headLen, -rCore);
    ctx.closePath();
  }
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = haloColor;
  ctx.lineWidth = haloW;
  ctx.stroke();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.stroke();

  if (isLocking) {
    ctx.beginPath();
    ctx.moveTo(headLen * 0.34, -rHead * 0.82);
    ctx.lineTo(headLen * 0.34, rHead * 0.82);
    ctx.moveTo(headLen * 0.68, -rHead * 0.64);
    ctx.lineTo(headLen * 0.68, rHead * 0.64);
    ctx.strokeStyle = stroke;
    ctx.lineWidth = Math.max(0.8, lw * 0.52);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(-headLen * 0.24, -rCore * 0.52);
    ctx.lineTo(headLen * 0.45, -rCore * 0.52);
    ctx.moveTo(-headLen * 0.24, rCore * 0.52);
    ctx.lineTo(headLen * 0.45, rCore * 0.52);
    ctx.strokeStyle = stroke;
    ctx.lineWidth = Math.max(0.85, lw * 0.55);
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.moveTo(headLen, -rCore);
  if (threadStart > headLen) ctx.lineTo(threadStart, -rCore);

  let x = threadStart;
  while (x + pitch <= bodyEnd) {
    ctx.lineTo(x + pitch * 0.35, -rOut);
    ctx.lineTo(x + pitch * 0.82, -rCore);
    x += pitch;
  }

  ctx.lineTo(bodyEnd, -rCore * 0.9);
  ctx.lineTo(len, 0);
  ctx.lineTo(bodyEnd, rCore * 0.9);

  while (x - pitch >= threadStart - 0.05) {
    const prev = x - pitch;
    ctx.lineTo(prev + pitch * 0.82, rCore);
    ctx.lineTo(prev + pitch * 0.35, rOut);
    x = prev;
  }

  ctx.lineTo(threadStart, rCore);
  ctx.lineTo(headLen, rCore);
  ctx.closePath();

  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = haloColor;
  ctx.lineWidth = haloW;
  ctx.stroke();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.stroke();

  ctx.beginPath();
  for (let tx = threadStart + pitch * 0.35; tx < bodyEnd - pitch * 0.25; tx += pitch) {
    ctx.moveTo(tx, -rOut * 0.9);
    ctx.lineTo(tx + pitch * 0.42, rOut * 0.9);
  }
  ctx.strokeStyle = stroke;
  ctx.globalAlpha *= 0.72;
  ctx.lineWidth = Math.max(0.75, lw * 0.5);
  ctx.stroke();

  ctx.restore();
}

function drawScrewTipNodePx(ctx, x, y, col, isSel, isHov) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, isSel || isHov ? 5.2 : 3.8, 0, Math.PI * 2);
  ctx.fillStyle = isSel ? '#ffffff' : isHov ? '#00e5ff' : col;
  ctx.fill();
  ctx.strokeStyle = '#02060e';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();
}

function drawEmptyHoleHandlePx(ctx, x, y, isHov) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, 4.2, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(9, 13, 20, 0.84)';
  ctx.fill();
  ctx.strokeStyle = isHov ? '#00e5ff' : 'rgba(203, 213, 225, 0.85)';
  ctx.lineWidth = 1.3;
  ctx.setLineDash([2.5, 2]);
  ctx.stroke();
  ctx.restore();
}

/* ============================================================
   GESTIÓN INDIVIDUAL DE TORNILLOS EN IMPLANTES AVANZADOS
   ============================================================ */

function getAdvScrewMaxAngleDeg(screw) {
  if (!screw) return 0;
  const base = Number(screw.maxVarAngleDeg || 0);
  if (screw.lockType === 'cortical' && screw.supportsLockToggle) {
    return Math.max(25, base);
  }
  return base;
}

export function buildAdvancedImplantScrews(item, previousScrews = []) {
  if (!item || !isAdvancedTraumaType(item.type)) return [];
  if (isSpecialtyTraumaType(item.type)) {
    return isSpecialtyNoScrewType(item.type, item) ? [] : buildSpecialtyImplantScrews(item, previousScrews);
  }
  if (
    item.type === 'tension_band' ||
    item.type === 'screw_cannulated_herbert' ||
    item.type === 'cerclage_cable' ||
    item.type === 'nail_elastic_ten'
  ) {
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
    const maxAng = getAdvScrewMaxAngleDeg(merged);
    merged.angleOffsetDeg =
      typeof prev.angleOffsetDeg === 'number'
        ? clamp(prev.angleOffsetDeg, -maxAng, maxAng)
        : base.angleOffsetDeg;
    return merged;
  };

  const out = [];

  if (item.type === 'nail_humerus') {
    const pCount = clamp(Number(item.proxScrews ?? 3), 0, 4);
    const dCount = clamp(Number(item.distScrews ?? 2), 0, 2);
    const proxDefaults = [
      { len: 42, col: '#22ff66' },
      { len: 38, col: '#ffee00' },
      { len: 46, col: '#22ff66' },
      { len: 34, col: '#ffee00' }
    ];
    for (let i = 0; i < pCount; i++) {
      out.push(
        mergePrev({
          id: `nh_prox_${i}`,
          shortLabel: `P${i + 1}`,
          label: `Bloqueo Proximal #${i + 1}`,
          role: 'head',
          active: true,
          lockType: 'cortical',
          supportsLockToggle: false,
          diameterMm: 4.0,
          lengthMm: proxDefaults[i].len,
          minLenMm: 20,
          maxLenMm: 68,
          maxVarAngleDeg: 8,
          color: proxDefaults[i].col
        })
      );
    }
    for (let i = 0; i < dCount; i++) {
      out.push(
        mergePrev({
          id: `nh_dist_${i}`,
          shortLabel: `D${i + 1}`,
          label: `Bloqueo Distal ${i === 0 ? 'AP' : 'ML'}`,
          role: 'dist_ml',
          active: true,
          lockType: 'cortical',
          supportsLockToggle: false,
          diameterMm: 3.5,
          lengthMm: 30,
          minLenMm: 16,
          maxLenMm: 56,
          maxVarAngleDeg: 5,
          color: '#00e5ff'
        })
      );
    }
    return out;
  }

  if (item.type === 'plate_humeral_helical') {
    const holes = Number(item.holes || 10);
    const proxLens = [42, 46, 48];
    for (let i = 0; i < 3; i++) {
      out.push(
        mergePrev({
          id: `hh_p${i}`,
          shortLabel: `P${i + 1}`,
          label: `Cefálico Proximal #${i + 1}`,
          role: 'head',
          active: true,
          lockType: 'locking',
          supportsLockToggle: true,
          diameterMm: 3.5,
          lengthMm: proxLens[i],
          minLenMm: 22,
          maxLenMm: 66,
          maxVarAngleDeg: 15,
          color: '#00e5ff'
        })
      );
    }
    const distCount = Math.max(3, holes - 4);
    for (let i = 0; i < distCount; i++) {
      out.push(
        mergePrev({
          id: `hh_d${i}`,
          shortLabel: `${i + 1}`,
          label: `Diáfisis Distal #${i + 1}`,
          role: 'shaft',
          active: i === 0 || i === distCount - 1 || i % 2 === 0,
          lockType: 'locking',
          supportsLockToggle: true,
          diameterMm: 3.5,
          lengthMm: 28,
          minLenMm: 14,
          maxLenMm: 52,
          maxVarAngleDeg: 15,
          color: '#ffee00'
        })
      );
    }
    return out;
  }

  if (item.type === 'plate_humerus_distal_medial' || item.type === 'plate_humerus_distal_lateral') {
    const holes = Number(item.holes || 7);
    const shaftHoles = Math.max(3, holes - 3);
    for (let i = 0; i < shaftHoles; i++) {
      out.push(
        mergePrev({
          id: `hd_s${i}`,
          shortLabel: `${i + 1}`,
          label: `Diáfisis #${i + 1}`,
          role: 'shaft',
          active: i === 0 || i === shaftHoles - 1 || i % 2 === 0,
          lockType: 'locking',
          supportsLockToggle: true,
          diameterMm: 3.5,
          lengthMm: 26,
          minLenMm: 12,
          maxLenMm: 50,
          maxVarAngleDeg: 15,
          color: '#ffee00'
        })
      );
    }
    const distLens = item.type === 'plate_humerus_distal_medial' ? [42, 48, 44] : [42, 46, 40];
    for (let i = 0; i < 3; i++) {
      out.push(
        mergePrev({
          id: `hd_d${i}`,
          shortLabel: `C${i + 1}`,
          label: `Condilar Distal #${i + 1}`,
          role: 'head',
          active: true,
          lockType: 'locking',
          supportsLockToggle: true,
          diameterMm: 2.7,
          lengthMm: distLens[i],
          minLenMm: 14,
          maxLenMm: 62,
          maxVarAngleDeg: 15,
          color: '#00e5ff'
        })
      );
    }
    return out;
  }

  if (item.type === 'plate_recon_malleable') {
    const variant = item.reconVariant || 'straight';
    const holeLayout = getReconHoleLayoutLocalMm(item);
    const defDia = variant === 'calcaneus' ? 2.7 : 3.5;
    const defLen =
      variant === 'symphysis'
        ? 44
        : variant === 'curved_pelvis' || variant === 'j_plate'
        ? 36
        : variant === 'calcaneus'
        ? 32
        : variant === 'spring_plate'
        ? 28
        : 26;
    const maxLen = variant === 'symphysis' || variant === 'curved_pelvis' || variant === 'j_plate' ? 95 : 75;

    holeLayout.forEach((h, i) => {
      const defActive =
        variant === 'symphysis' || variant === 'spring_plate' || variant === 'calcaneus'
          ? true
          : h.role === 'head'
          ? true
          : i === 0 || i === holeLayout.length - 1 || i % 2 === 0;
      const defCol = h.role === 'head' ? '#00e5ff' : '#ffee00';
      out.push(
        mergePrev({
          id: `rec_${i}`,
          shortLabel: h.shortLabel || `${i + 1}`,
          label: h.label || `Orificio #${i + 1}`,
          role: h.role || 'shaft',
          active: defActive,
          lockType: variant === 'spring_plate' ? 'cortical' : 'locking',
          supportsLockToggle: true,
          diameterMm: defDia,
          lengthMm: defLen,
          minLenMm: 10,
          maxLenMm: maxLen,
          maxVarAngleDeg: 18,
          color: defCol
        })
      );
    });
    return out;
  }

  if (item.type === 'plate_pilon_ankle') {
    const vSpec = getPilonVariantSpec(item.pilonVariant || 'medial_distal_tibia');
    const holes = Number(item.holes || vSpec.defaultHoles);
    const shaftHoles = Math.max(2, holes - vSpec.distalCount);
    const isFibula = vSpec.id === 'distal_fibula';
    const isPost = vSpec.id === 'posterior_distal_tibia';

    for (let i = 0; i < shaftHoles; i++) {
      const isAntiglide = isPost && i === shaftHoles - 1;
      out.push(
        mergePrev({
          id: `pa_s${i}`,
          shortLabel: `${i + 1}`,
          label: isAntiglide ? `Antideslizante #${i + 1}` : `Diáfisis #${i + 1}`,
          role: 'shaft',
          active: i === 0 || i === shaftHoles - 1 || i % 2 === 0,
          lockType: isAntiglide ? 'cortical' : 'locking',
          supportsLockToggle: true,
          diameterMm: 3.5,
          lengthMm: isFibula ? 16 : 32,
          minLenMm: 10,
          maxLenMm: isFibula ? 68 : 62,
          maxVarAngleDeg: 15,
          color: isAntiglide ? '#ff6a00' : '#ffee00'
        })
      );
    }

    const distalDefsByVariant = {
      medial_distal_tibia: [
        { sl: 'R1', lb: 'Supraplafond #1', dia: 3.5, len: 40, col: '#00e5ff' },
        { sl: 'R2', lb: 'Rafting Subcondral #2', dia: 2.7, len: 46, col: '#00e5ff' },
        { sl: 'R3', lb: 'Rafting Subcondral #3', dia: 2.7, len: 44, col: '#00e5ff' },
        { sl: 'M1', lb: 'Maleolar Ascendente', dia: 2.7, len: 38, col: '#22ff66' }
      ],
      anterolateral_distal_tibia: [
        { sl: 'C1', lb: 'Chaput Lateral #1', dia: 2.7, len: 38, col: '#00e5ff' },
        { sl: 'C2', lb: 'Rafting Anterior #2', dia: 2.7, len: 42, col: '#00e5ff' },
        { sl: 'C3', lb: 'Rafting Anterior #3', dia: 2.7, len: 42, col: '#00e5ff' },
        { sl: 'C4', lb: 'Rafting Medial #4', dia: 2.7, len: 36, col: '#22ff66' }
      ],
      posterior_distal_tibia: [
        { sl: 'V1', lb: 'Volkmann Sostén #1', dia: 3.5, len: 38, col: '#00e5ff' },
        { sl: 'V2', lb: 'Volkmann Subcondral #2', dia: 3.5, len: 40, col: '#00e5ff' },
        { sl: 'V3', lb: 'Volkmann Distal #3', dia: 2.7, len: 36, col: '#22ff66' }
      ],
      distal_fibula: [
        { sl: 'F1', lb: 'Maléolo Lat. Prox.', dia: 2.7, len: 16, col: '#00e5ff' },
        { sl: 'F2', lb: 'Maléolo Lat. Ant.', dia: 2.7, len: 15, col: '#00e5ff' },
        { sl: 'F3', lb: 'Maléolo Lat. Post.', dia: 2.7, len: 15, col: '#00e5ff' },
        { sl: 'F4', lb: 'Punta Maleolar', dia: 2.7, len: 14, col: '#22ff66' }
      ]
    };

    const distDefs = distalDefsByVariant[vSpec.id] || distalDefsByVariant.medial_distal_tibia;
    distDefs.forEach((d, i) => {
      out.push(
        mergePrev({
          id: `pa_d${i}`,
          shortLabel: d.sl,
          label: d.lb,
          role: 'head',
          active: true,
          lockType: 'locking',
          supportsLockToggle: true,
          diameterMm: d.dia,
          lengthMm: d.len,
          minLenMm: 10,
          maxLenMm: isFibula ? 44 : 66,
          maxVarAngleDeg: 15,
          color: d.col
        })
      );
    });
    return out;
  }

  if (item.type === 'nail_femur_retrograde') {
    const pCount = clamp(Number(item.proxScrews ?? 2), 0, 2);
    const dCount = clamp(Number(item.distScrews ?? 3), 2, 4);

    for (let i = 0; i < pCount; i++) {
      out.push(
        mergePrev({
          id: `rf_prox_${i}`,
          shortLabel: `P${i + 1}`,
          label: `Bloqueo Proximal AP #${i + 1}`,
          role: 'prox_ap',
          active: true,
          lockType: 'cortical',
          supportsLockToggle: false,
          diameterMm: 5.0,
          lengthMm: 44,
          minLenMm: 22,
          maxLenMm: 80,
          maxVarAngleDeg: 6,
          color: '#00e5ff'
        })
      );
    }

    const distSpecs = [
      { sl: 'D1', lb: 'Condilar Distal ML #1', len: 72, col: '#22ff66' },
      { sl: 'D2', lb: 'Condilar Oblicuo #2', len: 74, col: '#ffee00' },
      { sl: 'D3', lb: 'Condilar Transverso #3', len: 66, col: '#00e5ff' },
      { sl: 'D4', lb: 'Condilar AP #4', len: 58, col: '#ff6a00' }
    ];
    for (let i = 0; i < dCount; i++) {
      const ds = distSpecs[i] || distSpecs[0];
      out.push(
        mergePrev({
          id: `rf_dist_${i}`,
          shortLabel: ds.sl,
          label: ds.lb,
          role: 'head',
          active: true,
          lockType: 'cortical',
          supportsLockToggle: false,
          diameterMm: 5.0,
          lengthMm: ds.len,
          minLenMm: 26,
          maxLenMm: 105,
          maxVarAngleDeg: 10,
          color: ds.col
        })
      );
    }
    return out;
  }

  if (item.type === 'plate_olecranon') {
    const holes = Number(item.holes || 7);
    const shaftHoles = Math.max(2, holes - 3);

    out.push(
      mergePrev({
        id: 'ol_hr',
        shortLabel: 'HR',
        label: 'Tornillo Home-Run (Intramedular)',
        role: 'head',
        active: true,
        lockType: 'locking',
        supportsLockToggle: true,
        diameterMm: 3.5,
        lengthMm: 64,
        minLenMm: 28,
        maxLenMm: 105,
        maxVarAngleDeg: 14,
        color: '#22ff66'
      })
    );
    out.push(
      mergePrev({
        id: 'ol_p0',
        shortLabel: 'P1',
        label: 'Proximal Subcondral #1',
        role: 'head',
        active: true,
        lockType: 'locking',
        supportsLockToggle: true,
        diameterMm: 2.7,
        lengthMm: 28,
        minLenMm: 12,
        maxLenMm: 54,
        maxVarAngleDeg: 15,
        color: '#00e5ff'
      })
    );
    out.push(
      mergePrev({
        id: 'ol_p1',
        shortLabel: 'P2',
        label: 'Sostén Coronoideo #2',
        role: 'head',
        active: true,
        lockType: 'locking',
        supportsLockToggle: true,
        diameterMm: 3.5,
        lengthMm: 36,
        minLenMm: 14,
        maxLenMm: 62,
        maxVarAngleDeg: 15,
        color: '#00e5ff'
      })
    );

    for (let i = 0; i < shaftHoles; i++) {
      out.push(
        mergePrev({
          id: `ol_s${i}`,
          shortLabel: `${i + 1}`,
          label: `Diáfisis Cubital #${i + 1}`,
          role: 'shaft',
          active: i === 0 || i === shaftHoles - 1 || i % 2 === 0,
          lockType: 'locking',
          supportsLockToggle: true,
          diameterMm: 3.5,
          lengthMm: 22,
          minLenMm: 10,
          maxLenMm: 46,
          maxVarAngleDeg: 15,
          color: '#ffee00'
        })
      );
    }
    return out;
  }

  if (item.type === 'plate_dorsal_radius') {
    const dSpec = getDorsalRadiusVariantSpec(item.dorsalVariant || 'dorsal_intermediate');
    const holes = Number(item.holes || dSpec.defaultHoles);
    const shaftHoles = Math.max(2, holes - dSpec.distalCount);

    for (let i = 0; i < dSpec.distalCount; i++) {
      out.push(
        mergePrev({
          id: `dr_d${i}`,
          shortLabel: `D${i + 1}`,
          label: dSpec.id === 'dorsal_radial' ? `Estiloides Radial #${i + 1}` : `Subcondral Dorsal #${i + 1}`,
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
    }
    for (let i = 0; i < shaftHoles; i++) {
      out.push(
        mergePrev({
          id: `dr_s${i}`,
          shortLabel: `${i + 1}`,
          label: `Diáfisis Radio #${i + 1}`,
          role: 'shaft',
          active: i === 0 || i === shaftHoles - 1 || i % 2 === 0,
          lockType: 'locking',
          supportsLockToggle: true,
          diameterMm: 2.4,
          lengthMm: 16,
          minLenMm: 10,
          maxLenMm: 30,
          maxVarAngleDeg: 15,
          color: '#ffee00'
        })
      );
    }
    return out;
  }

  if (item.type === 'plate_periprosthetic_femur') {
    const ppSpec = getPeriprostheticVariantSpec(item.periprostheticVariant || 'proximal_hook_cable');
    const holes = Number(item.holes || ppSpec.defaultHoles);
    const proxCount = Math.min(ppSpec.proxCount, Math.max(2, Math.floor(holes * 0.4)));
    const distCount = Math.max(2, holes - proxCount);

    for (let i = 0; i < proxCount; i++) {
      out.push(
        mergePrev({
          id: `pp_p${i}`,
          shortLabel: `P${i + 1}`,
          label: `Periprotésico Prox. #${i + 1} (Unicort./Vástago)`,
          role: 'head',
          active: true,
          lockType: 'locking',
          supportsLockToggle: true,
          diameterMm: 3.5,
          lengthMm: i === 0 && ppSpec.id === 'proximal_hook_cable' ? 32 : 18,
          minLenMm: 12,
          maxLenMm: 68,
          maxVarAngleDeg: 15,
          color: '#00e5ff'
        })
      );
    }
    for (let i = 0; i < distCount; i++) {
      out.push(
        mergePrev({
          id: `pp_d${i}`,
          shortLabel: `${i + 1}`,
          label: `Diáfisis Femoral #${i + 1}`,
          role: 'shaft',
          active: i === 0 || i === distCount - 1 || i % 2 === 0,
          lockType: 'locking',
          supportsLockToggle: true,
          diameterMm: 4.5,
          lengthMm: 40,
          minLenMm: 18,
          maxLenMm: 80,
          maxVarAngleDeg: 15,
          color: '#ffee00'
        })
      );
    }
    return out;
  }

  if (item.type === 'plate_tibial_plateau_medial') {
    const tpSpec = getTibialPlateauVariantSpec(item.plateauVariant || 'medial_rafting');
    const holes = Number(item.holes || tpSpec.defaultHoles);
    const shaftHoles = Math.max(2, holes - tpSpec.proxCount);
    const isPM = tpSpec.id === 'posteromedial_buttress';

    for (let i = 0; i < tpSpec.proxCount; i++) {
      out.push(
        mergePrev({
          id: `tp_p${i}`,
          shortLabel: `R${i + 1}`,
          label: isPM ? `Posteromedial Subcondral #${i + 1}` : `Rafting Platillo Medial #${i + 1}`,
          role: 'head',
          active: true,
          lockType: 'locking',
          supportsLockToggle: true,
          diameterMm: 3.5,
          lengthMm: isPM ? 48 : 56,
          minLenMm: 22,
          maxLenMm: 85,
          maxVarAngleDeg: 15,
          color: '#00e5ff'
        })
      );
    }
    for (let i = 0; i < shaftHoles; i++) {
      const isAntiglide = isPM && i === 0;
      out.push(
        mergePrev({
          id: `tp_s${i}`,
          shortLabel: `${i + 1}`,
          label: isAntiglide ? `Antideslizante #${i + 1}` : `Diáfisis Tibial #${i + 1}`,
          role: 'shaft',
          active: i === 0 || i === shaftHoles - 1 || i % 2 === 0,
          lockType: isAntiglide ? 'cortical' : 'locking',
          supportsLockToggle: true,
          diameterMm: 3.5,
          lengthMm: 34,
          minLenMm: 16,
          maxLenMm: 64,
          maxVarAngleDeg: 15,
          color: isAntiglide ? '#ff6a00' : '#ffee00'
        })
      );
    }
    return out;
  }

  if (item.type === 'ext_fixator_bridging') {
    const fxSpec = getBridgingFixatorVariantSpec(item.fixatorVariant || 'knee_elbow_bridge');
    const pDia = Number(item.pinDiameterMm || 5.0);
    const pinDefs =
      fxSpec.id === 'ankle_delta'
        ? [
            { id: 'fx_0', sl: 'T1', lb: 'Pin Tibial Proximal #1', len: 52, col: '#00e5ff' },
            { id: 'fx_1', sl: 'T2', lb: 'Pin Tibial Distal #2', len: 50, col: '#00e5ff' },
            { id: 'fx_2', sl: 'C1', lb: 'Pin Transcalcáneo (Steinmann)', len: 68, col: '#22ff66' },
            { id: 'fx_3', sl: 'M1', lb: 'Pin Antepié / Metatarsiano', len: 38, col: '#ffee00' }
          ]
        : [
            { id: 'fx_0', sl: 'P1', lb: 'Pin Proximal #1', len: 58, col: '#00e5ff' },
            { id: 'fx_1', sl: 'P2', lb: 'Pin Proximal #2', len: 58, col: '#00e5ff' },
            { id: 'fx_2', sl: 'D1', lb: 'Pin Distal #1', len: 54, col: '#22ff66' },
            { id: 'fx_3', sl: 'D2', lb: 'Pin Distal #2', len: 54, col: '#22ff66' }
          ];
    pinDefs.forEach((pd) => {
      out.push(
        mergePrev({
          id: pd.id,
          shortLabel: pd.sl,
          label: pd.lb,
          role: 'shaft',
          active: true,
          lockType: 'cortical',
          supportsLockToggle: false,
          diameterMm: pDia,
          lengthMm: pd.len,
          minLenMm: 20,
          maxLenMm: 110,
          maxVarAngleDeg: 18,
          color: pd.col
        })
      );
    });
    return out;
  }

  return out;
}

function getResolvedScrews(item) {
  if (Array.isArray(item.screws) && item.screws.length > 0) return item.screws;
  return buildAdvancedImplantScrews(item, []);
}

export function getAdvancedScrewsLayoutLocalMm(item) {
  if (isSpecialtyTraumaType(item?.type)) {
    return getSpecialtyScrewsLayoutLocalMm(item);
  }
  const screws = getResolvedScrews(item);
  if (screws.length === 0) return [];

  const isProfile = item.viewMode === 'profile';
  const ws = Number(item.widthScale || 1);
  const ls = Number(item.lengthScale || 1);
  const res = [];

  const pushEntry = (screw, origin, baseAngleRad, visibleLongitudinal) => {
    const ang = baseAngleRad + (screw.angleOffsetDeg || 0) * RAD_PER_DEG;
    const len = Number(screw.lengthMm || 26);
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

  if (item.type === 'nail_humerus') {
    const len = Number(item.lengthMm || 240) * ls;
    const halfL = len / 2;
    const proxSpecs = [
      { dy: 12, ang: -16, isAp: false },
      { dy: 24, ang: 14, isAp: true },
      { dy: 38, ang: -24, isAp: false },
      { dy: 50, ang: 0, isAp: true }
    ];
    const distSpecs = [
      { dOff: 18, isAp: true },
      { dOff: 32, isAp: false }
    ];

    screws.forEach((sc) => {
      if (sc.id.startsWith('nh_prox_')) {
        const i = parseInt(sc.id.replace('nh_prox_', ''), 10) || 0;
        const ps = proxSpecs[i] || proxSpecs[0];
        const cy = -halfL + ps.dy;
        const cx = isProfile ? 1.2 : -4.5 * Math.max(0, 1 - ps.dy / (len * 0.28));
        const showLong = isProfile ? ps.isAp : !ps.isAp || i === 1;
        const baseDeg = isProfile ? (ps.ang > 0 ? 12 : -10) : ps.ang;
        const rad = baseDeg * RAD_PER_DEG;
        const origin = showLong
          ? { x: cx - Math.cos(rad) * 14, y: cy - Math.sin(rad) * 14 }
          : { x: cx, y: cy };
        pushEntry(sc, origin, rad, showLong);
      } else if (sc.id.startsWith('nh_dist_')) {
        const i = parseInt(sc.id.replace('nh_dist_', ''), 10) || 0;
        const ds = distSpecs[i] || distSpecs[0];
        const cy = halfL - ds.dOff;
        const showLong = isProfile ? ds.isAp : !ds.isAp;
        const origin = showLong ? { x: -sc.lengthMm / 2, y: cy } : { x: 0, y: cy };
        pushEntry(sc, origin, 0, showLong);
      }
    });
    return res;
  }

  if (item.type === 'plate_humeral_helical') {
    const holes = Number(item.holes || 10);
    const len = Number(item.lengthMm || 80 + holes * 12) * ls;
    const halfL = len / 2;
    const yTwistBot = -halfL + len * 0.64;
    const proxSpecs = [
      { y: -halfL + 11, ang: -12 },
      { y: -halfL + 21, ang: 4 },
      { y: -halfL + 31, ang: -22 }
    ];
    const distCount = Math.max(3, holes - 4);
    const yStart = yTwistBot + 6;
    const yEnd = halfL - 10;

    screws.forEach((sc) => {
      if (sc.id.startsWith('hh_p')) {
        const i = parseInt(sc.id.replace('hh_p', ''), 10) || 0;
        const ps = proxSpecs[i] || proxSpecs[0];
        const origin = { x: !isProfile ? -1.5 : 0, y: ps.y };
        pushEntry(sc, origin, ps.ang * RAD_PER_DEG, !isProfile);
      } else if (sc.id.startsWith('hh_d')) {
        const i = parseInt(sc.id.replace('hh_d', ''), 10) || 0;
        const t = distCount > 1 ? i / (distCount - 1) : 0.5;
        const cy = yStart + (yEnd - yStart) * t;
        const origin = { x: isProfile ? -1.5 : 0, y: cy };
        pushEntry(sc, origin, 0, isProfile);
      }
    });
    return res;
  }

  if (item.type === 'plate_humerus_distal_medial' || item.type === 'plate_humerus_distal_lateral') {
    const isMedial = item.type === 'plate_humerus_distal_medial';
    const holes = Number(item.holes || 7);
    const len = Number(item.lengthMm || 58 + holes * 10) * ls;
    const halfL = len / 2;
    const shaftHoles = Math.max(3, holes - 3);
    const dir = isMedial ? 1 : -1;

    if (isProfile) {
      const thick = 3.2 * ws;
      const halfT = thick / 2;
      const curveY = halfL - 34;
      const antShift = 11;
      const yTop = -halfL + 10;
      const yMid = curveY - 4;
      const distPts = [
        { x: antShift * 0.45, y: halfL - 22 },
        { x: antShift * 0.8, y: halfL - 12 },
        { x: antShift * 0.98, y: halfL - 3 }
      ];

      screws.forEach((sc) => {
        if (sc.id.startsWith('hd_s')) {
          const i = parseInt(sc.id.replace('hd_s', ''), 10) || 0;
          const t = shaftHoles > 1 ? i / (shaftHoles - 1) : 0.5;
          const cy = yTop + (yMid - yTop) * t;
          pushEntry(sc, { x: -halfT * 0.5, y: cy }, 0, true);
        } else if (sc.id.startsWith('hd_d')) {
          const i = parseInt(sc.id.replace('hd_d', ''), 10) || 0;
          const pt = distPts[i] || distPts[0];
          pushEntry(sc, { x: pt.x - (isMedial ? 0 : 1), y: pt.y }, 9 * RAD_PER_DEG, !isMedial);
        }
      });
    } else {
      const yTop = -halfL + 10;
      const yMid = halfL - 40;
      const distSpecs = isMedial
        ? [
            { x: dir * 6, y: halfL - 24, ang: 175 },
            { x: dir * 10, y: halfL - 14, ang: 184 },
            { x: dir * 9, y: halfL - 5, ang: 192 }
          ]
        : [
            { x: dir * 6, y: halfL - 24, ang: 6 },
            { x: dir * 10, y: halfL - 14, ang: -4 },
            { x: dir * 8, y: halfL - 5, ang: -12 }
          ];

      screws.forEach((sc) => {
        if (sc.id.startsWith('hd_s')) {
          const i = parseInt(sc.id.replace('hd_s', ''), 10) || 0;
          const t = shaftHoles > 1 ? i / (shaftHoles - 1) : 0.5;
          const cy = yTop + (yMid - yTop) * t;
          const baseAng = dir > 0 ? Math.PI : 0;
          pushEntry(sc, { x: 0, y: cy }, baseAng, true);
        } else if (sc.id.startsWith('hd_d')) {
          const i = parseInt(sc.id.replace('hd_d', ''), 10) || 0;
          const ds = distSpecs[i] || distSpecs[0];
          pushEntry(sc, { x: ds.x, y: ds.y }, ds.ang * RAD_PER_DEG, true);
        }
      });
    }
    return res;
  }

  if (item.type === 'plate_recon_malleable') {
    const variant = item.reconVariant || 'straight';
    const holeLayout = getReconHoleLayoutLocalMm(item);
    const halfW = (isProfile ? 1.95 : 5.0) * ws;

    if (isProfile && (variant === 'y_plate' || variant === 'calcaneus')) {
      // En vista Perfil (de canto), proyectar cada orificio sobre la curva maestra p0-p1-p2
      const pts = getReconCtrlPts(item);
      const n = holeLayout.length;
      screws.forEach((sc, idx) => {
        const i = sc.id.startsWith('rec_') ? (parseInt(sc.id.replace('rec_', ''), 10) || idx) : idx;
        const t = (i + 0.5) / Math.max(1, n);
        const s = evalQuadBezier(pts[0], pts[1], pts[2], t);
        const flipN = variant === 'calcaneus' && s.ny < 0 ? -1 : 1;
        const nx = s.nx * flipN;
        const ny = s.ny * flipN;
        const baseAng = Math.atan2(ny, nx);
        const origin = { x: s.x - nx * halfW * 0.72, y: s.y - ny * halfW * 0.72 };
        pushEntry(sc, origin, baseAng, true);
      });
      return res;
    }

    screws.forEach((sc, idx) => {
      const i = sc.id.startsWith('rec_') ? (parseInt(sc.id.replace('rec_', ''), 10) || idx) : idx;
      const h = holeLayout[i] || holeLayout[holeLayout.length - 1];
      if (!h) return;
      const baseAng = Math.atan2(h.ny, h.nx);
      const origin = isProfile
        ? { x: h.x - h.nx * halfW * 0.72, y: h.y - h.ny * halfW * 0.72 }
        : { x: h.x, y: h.y };
      pushEntry(sc, origin, baseAng, isProfile);
    });
    return res;
  }

  if (item.type === 'plate_pilon_ankle') {
    const vSpec = getPilonVariantSpec(item.pilonVariant || 'medial_distal_tibia');
    const holes = Number(item.holes || vSpec.defaultHoles);
    const len = getPilonLengthMm(vSpec.id, holes) * ls;
    const halfL = len / 2;
    const shaftHoles = Math.max(2, holes - vSpec.distalCount);
    const halfT = (vSpec.id === 'distal_fibula' ? 1.35 : 1.7) * ws;

    if (vSpec.id === 'medial_distal_tibia') {
      const yTop = -halfL + 10;
      const yMid = halfL - 44;
      const distEdge = [
        { x: -5.0, y: halfL - 28, ang: 4 },
        { x: -8.8, y: halfL - 19, ang: 0 },
        { x: -11.0, y: halfL - 11, ang: -4 },
        { x: -11.5, y: halfL - 3.5, ang: -22 }
      ];
      const distFace = [
        { x: 0, y: halfL - 28 },
        { x: -5.4, y: halfL - 16 },
        { x: 5.4, y: halfL - 16 },
        { x: 0, y: halfL - 6 }
      ];
      screws.forEach((sc) => {
        if (sc.id.startsWith('pa_s')) {
          const i = parseInt(sc.id.replace('pa_s', ''), 10) || 0;
          const t = shaftHoles > 1 ? i / (shaftHoles - 1) : 0.5;
          const cy = yTop + (yMid - yTop) * t;
          pushEntry(sc, { x: !isProfile ? -halfT * 0.6 : 0, y: cy }, 0, !isProfile);
        } else if (sc.id.startsWith('pa_d')) {
          const i = parseInt(sc.id.replace('pa_d', ''), 10) || 0;
          if (!isProfile) {
            const ds = distEdge[i] || distEdge[0];
            pushEntry(sc, { x: ds.x, y: ds.y }, ds.ang * RAD_PER_DEG, true);
          } else {
            const df = distFace[i] || distFace[0];
            pushEntry(sc, { x: df.x, y: df.y }, 0, false);
          }
        }
      });
      return res;
    }

    if (vSpec.id === 'anterolateral_distal_tibia') {
      const yTop = -halfL + 10;
      const yMid = halfL - 38;
      const distEdge = [
        { x: -3.5, y: halfL - 22, ang: 2 },
        { x: -5.8, y: halfL - 15, ang: 0 },
        { x: -7.2, y: halfL - 9, ang: -2 },
        { x: -7.5, y: halfL - 4, ang: -6 }
      ];
      const distFace = [
        { x: -7.5, y: halfL - 9.5 },
        { x: -0.5, y: halfL - 9.5 },
        { x: 6.5, y: halfL - 9.5 },
        { x: 13.0, y: halfL - 9.5 }
      ];
      screws.forEach((sc) => {
        if (sc.id.startsWith('pa_s')) {
          const i = parseInt(sc.id.replace('pa_s', ''), 10) || 0;
          const t = shaftHoles > 1 ? i / (shaftHoles - 1) : 0.5;
          const cy = yTop + (yMid - yTop) * t;
          pushEntry(sc, { x: isProfile ? -halfT * 0.6 : -3, y: cy }, 0, isProfile);
        } else if (sc.id.startsWith('pa_d')) {
          const i = parseInt(sc.id.replace('pa_d', ''), 10) || 0;
          if (isProfile) {
            const ds = distEdge[i] || distEdge[0];
            pushEntry(sc, { x: ds.x, y: ds.y }, ds.ang * RAD_PER_DEG, true);
          } else {
            const df = distFace[i] || distFace[0];
            pushEntry(sc, { x: df.x, y: df.y }, 0, false);
          }
        }
      });
      return res;
    }

    if (vSpec.id === 'posterior_distal_tibia') {
      const yTop = -halfL + 10;
      const yMid = halfL - 32;
      const distEdge = [
        { x: 3.4, y: halfL - 20, ang: 182 },
        { x: 5.4, y: halfL - 12, ang: 180 },
        { x: 6.0, y: halfL - 5, ang: 174 }
      ];
      const distFace = [
        { x: -6.8, y: halfL - 10 },
        { x: 0, y: halfL - 7.5 },
        { x: 6.8, y: halfL - 10 }
      ];
      screws.forEach((sc) => {
        if (sc.id.startsWith('pa_s')) {
          const i = parseInt(sc.id.replace('pa_s', ''), 10) || 0;
          const t = shaftHoles > 1 ? i / (shaftHoles - 1) : 0.5;
          const cy = yTop + (yMid - yTop) * t;
          pushEntry(sc, { x: isProfile ? halfT * 0.6 : 0, y: cy }, Math.PI, isProfile);
        } else if (sc.id.startsWith('pa_d')) {
          const i = parseInt(sc.id.replace('pa_d', ''), 10) || 0;
          if (isProfile) {
            const ds = distEdge[i] || distEdge[0];
            pushEntry(sc, { x: ds.x, y: ds.y }, ds.ang * RAD_PER_DEG, true);
          } else {
            const df = distFace[i] || distFace[0];
            pushEntry(sc, { x: df.x, y: df.y }, Math.PI, false);
          }
        }
      });
      return res;
    }

    // distal_fibula
    const yTop = -halfL + 9;
    const yMid = halfL - 34;
    const distEdge = [
      { x: 2.2, y: halfL - 24, ang: 184 },
      { x: 4.5, y: halfL - 16, ang: 180 },
      { x: 5.5, y: halfL - 9, ang: 174 },
      { x: 5.0, y: halfL - 3.5, ang: 166 }
    ];
    const distFace = [
      { x: 0, y: halfL - 24 },
      { x: -3.2, y: halfL - 15 },
      { x: 3.2, y: halfL - 15 },
      { x: 0, y: halfL - 6 }
    ];
    screws.forEach((sc) => {
      if (sc.id.startsWith('pa_s')) {
        const i = parseInt(sc.id.replace('pa_s', ''), 10) || 0;
        const t = shaftHoles > 1 ? i / (shaftHoles - 1) : 0.5;
        const cy = yTop + (yMid - yTop) * t;
        pushEntry(sc, { x: !isProfile ? halfT * 0.6 : 0, y: cy }, Math.PI, !isProfile);
      } else if (sc.id.startsWith('pa_d')) {
        const i = parseInt(sc.id.replace('pa_d', ''), 10) || 0;
        if (!isProfile) {
          const ds = distEdge[i] || distEdge[0];
          pushEntry(sc, { x: ds.x, y: ds.y }, ds.ang * RAD_PER_DEG, true);
        } else {
          const df = distFace[i] || distFace[0];
          pushEntry(sc, { x: df.x, y: df.y }, Math.PI, false);
        }
      }
    });
    return res;
  }

  if (item.type === 'nail_femur_retrograde') {
    const len = Number(item.lengthMm || 240) * ls;
    const halfL = len / 2;
    const proxYs = [-halfL + 22, -halfL + 38];
    const distSpecs = [
      { dy: 14, ang: 0, isAp: false },
      { dy: 26, ang: 11, isAp: false },
      { dy: 38, ang: 0, isAp: false },
      { dy: 52, ang: 0, isAp: true }
    ];

    screws.forEach((sc) => {
      if (sc.id.startsWith('rf_prox_')) {
        const i = parseInt(sc.id.replace('rf_prox_', ''), 10) || 0;
        const cy = proxYs[i] ?? proxYs[0];
        const cx = isProfile ? -1.4 : 0;
        const showLong = isProfile;
        const origin = showLong ? { x: cx - 22, y: cy } : { x: cx, y: cy };
        pushEntry(sc, origin, 0, showLong);
      } else if (sc.id.startsWith('rf_dist_')) {
        const i = parseInt(sc.id.replace('rf_dist_', ''), 10) || 0;
        const ds = distSpecs[i] || distSpecs[0];
        const cy = halfL - ds.dy;
        const cx = isProfile ? 3.2 * (1 - ds.dy / 70) : 0;
        const showLong = isProfile ? ds.isAp : !ds.isAp;
        const rad = (showLong ? ds.ang : 0) * RAD_PER_DEG;
        const halfSpan = ds.isAp ? 28 : 34;
        const origin = showLong
          ? { x: cx - Math.cos(rad) * halfSpan, y: cy - Math.sin(rad) * halfSpan }
          : { x: cx, y: cy };
        pushEntry(sc, origin, rad, showLong);
      }
    });
    return res;
  }

  if (item.type === 'plate_olecranon') {
    const holes = Number(item.holes || 7);
    const shaftHoles = Math.max(2, holes - 3);
    const len = (46 + shaftHoles * 14) * ls;
    const halfL = len / 2;
    const halfT = 1.65 * ws;
    const yTop = -halfL + 42;
    const yBot = halfL - 10;

    screws.forEach((sc) => {
      if (sc.id === 'ol_hr') {
        if (!isProfile) {
          pushEntry(sc, { x: -6.5, y: -halfL + 4.5 }, 83 * RAD_PER_DEG, true);
        } else {
          pushEntry(sc, { x: 0, y: -halfL + 5.5 }, 90 * RAD_PER_DEG, true);
        }
      } else if (sc.id === 'ol_p0') {
        if (!isProfile) {
          pushEntry(sc, { x: -2.0, y: -halfL + 15.5 }, 172 * RAD_PER_DEG, true);
        } else {
          pushEntry(sc, { x: -3.8, y: -halfL + 18 }, Math.PI, false);
        }
      } else if (sc.id === 'ol_p1') {
        if (!isProfile) {
          pushEntry(sc, { x: 0.4, y: -halfL + 27.5 }, 196 * RAD_PER_DEG, true);
        } else {
          pushEntry(sc, { x: 3.8, y: -halfL + 27 }, Math.PI, false);
        }
      } else if (sc.id.startsWith('ol_s')) {
        const i = parseInt(sc.id.replace('ol_s', ''), 10) || 0;
        const t = shaftHoles > 1 ? i / (shaftHoles - 1) : 0.5;
        const cy = yTop + (yBot - yTop) * t;
        pushEntry(sc, { x: !isProfile ? halfT * 0.6 : 0, y: cy }, Math.PI, !isProfile);
      }
    });
    return res;
  }

  if (item.type === 'plate_dorsal_radius') {
    const dSpec = getDorsalRadiusVariantSpec(item.dorsalVariant || 'dorsal_intermediate');
    const holes = Number(item.holes || dSpec.defaultHoles);
    const shaftHoles = Math.max(2, holes - dSpec.distalCount);
    const len = (dSpec.baseHeadMm + shaftHoles * dSpec.pitchMm) * ls;
    const halfL = len / 2;
    const halfT = 1.2 * ws;
    const yStart = -halfL + 22;
    const yEnd = halfL - 7;

    screws.forEach((sc) => {
      if (sc.id.startsWith('dr_d')) {
        const i = parseInt(sc.id.replace('dr_d', ''), 10) || 0;
        if (isProfile) {
          const dy = -halfL + 5 + i * 4.5;
          pushEntry(sc, { x: -1.5, y: dy }, (185 - i * 4) * RAD_PER_DEG, true);
        } else {
          const xs = dSpec.distalCount === 2 ? [-3.4, 3.4] : [-5.5, 0, 5.5];
          pushEntry(sc, { x: xs[i] ?? 0, y: -halfL + 7.5 }, Math.PI, false);
        }
      } else if (sc.id.startsWith('dr_s')) {
        const i = parseInt(sc.id.replace('dr_s', ''), 10) || 0;
        const t = shaftHoles > 1 ? i / (shaftHoles - 1) : 0.5;
        const cy = yStart + (yEnd - yStart) * t;
        pushEntry(sc, { x: isProfile ? halfT * 0.5 : 0, y: cy }, Math.PI, isProfile);
      }
    });
    return res;
  }

  if (item.type === 'plate_periprosthetic_femur') {
    const ppSpec = getPeriprostheticVariantSpec(item.periprostheticVariant || 'proximal_hook_cable');
    const holes = Number(item.holes || ppSpec.defaultHoles);
    const proxCount = Math.min(ppSpec.proxCount, Math.max(2, Math.floor(holes * 0.4)));
    const distCount = Math.max(2, holes - proxCount);
    const len = (36 + holes * ppSpec.pitchMm) * ls;
    const halfL = len / 2;
    const halfT = 2.4 * ws;
    const yTop = -halfL + 16;
    const ySplit = -halfL + len * 0.42;
    const yBot = halfL - 14;

    screws.forEach((sc) => {
      if (sc.id.startsWith('pp_p')) {
        const i = parseInt(sc.id.replace('pp_p', ''), 10) || 0;
        const t = proxCount > 1 ? i / (proxCount - 1) : 0.5;
        const cy = yTop + (ySplit - yTop) * t;
        const curveX = ppSpec.id === 'proximal_hook_cable' ? -4.5 * Math.pow(1 - t, 1.5) : 0;
        const angDeg = i === 0 && ppSpec.id === 'proximal_hook_cable' ? 14 : 0;
        pushEntry(sc, { x: !isProfile ? curveX - halfT * 0.5 : 0, y: cy }, angDeg * RAD_PER_DEG, !isProfile);
      } else if (sc.id.startsWith('pp_d')) {
        const i = parseInt(sc.id.replace('pp_d', ''), 10) || 0;
        const t = distCount > 1 ? i / (distCount - 1) : 0.5;
        const cy = ySplit + 14 + (yBot - (ySplit + 14)) * t;
        pushEntry(sc, { x: !isProfile ? -halfT * 0.5 : 0, y: cy }, 0, !isProfile);
      }
    });
    return res;
  }

  if (item.type === 'plate_tibial_plateau_medial') {
    const tpSpec = getTibialPlateauVariantSpec(item.plateauVariant || 'medial_rafting');
    const holes = Number(item.holes || tpSpec.defaultHoles);
    const shaftHoles = Math.max(2, holes - tpSpec.proxCount);
    const len = (tpSpec.baseHeadMm + shaftHoles * tpSpec.pitchMm) * ls;
    const halfL = len / 2;
    const halfT = 1.75 * ws;
    const isPM = tpSpec.id === 'posteromedial_buttress';
    const yShaftTop = -halfL + 38;
    const yShaftBot = halfL - 10;

    const showSide = isPM ? isProfile : !isProfile;
    const baseDir = isPM ? Math.PI : 0;

    screws.forEach((sc) => {
      if (sc.id.startsWith('tp_p')) {
        const i = parseInt(sc.id.replace('tp_p', ''), 10) || 0;
        if (showSide) {
          const edgePts = isPM
            ? [
                { x: 5.5, y: -halfL + 7, ang: 178 },
                { x: 4.5, y: -halfL + 15, ang: 182 },
                { x: 2.5, y: -halfL + 23, ang: 186 }
              ]
            : [
                { x: -7.5, y: -halfL + 7, ang: 2 },
                { x: -6.2, y: -halfL + 16, ang: -2 },
                { x: -3.5, y: -halfL + 25, ang: -6 }
              ];
          const ep = edgePts[i] || edgePts[0];
          pushEntry(sc, { x: ep.x, y: ep.y }, ep.ang * RAD_PER_DEG, true);
        } else {
          const facePts = [
            { x: -6.5, y: -halfL + 10 },
            { x: 0, y: -halfL + 8 },
            { x: 6.5, y: -halfL + 10 }
          ];
          const fp = facePts[i] || facePts[0];
          pushEntry(sc, { x: fp.x, y: fp.y }, baseDir, false);
        }
      } else if (sc.id.startsWith('tp_s')) {
        const i = parseInt(sc.id.replace('tp_s', ''), 10) || 0;
        const t = shaftHoles > 1 ? i / (shaftHoles - 1) : 0.5;
        const cy = yShaftTop + (yShaftBot - yShaftTop) * t;
        pushEntry(sc, { x: showSide ? (isPM ? halfT * 0.5 : -halfT * 0.5) : 0, y: cy }, baseDir, showSide);
      }
    });
    return res;
  }

  if (item.type === 'ext_fixator_bridging') {
    const fxSpec = getBridgingFixatorVariantSpec(item.fixatorVariant || 'knee_elbow_bridge');
    const len = Number(item.lengthMm || 300) * ls;
    const halfL = len / 2;

    if (fxSpec.id === 'ankle_delta') {
      const barX = isProfile ? -28 : -32;
      const pinSpecs = [
        { x: barX, y: -halfL + 26, ang: 0 },
        { x: barX, y: -halfL + 66, ang: 0 },
        { x: isProfile ? -26 : -34, y: halfL - 36, ang: 0 },
        { x: isProfile ? 14 : -10, y: halfL - 8, ang: isProfile ? 195 : 15 }
      ];
      screws.forEach((sc, idx) => {
        const i = parseInt(sc.id.replace('fx_', ''), 10);
        const ps = pinSpecs[Number.isFinite(i) ? i : idx] || pinSpecs[0];
        pushEntry(sc, { x: ps.x, y: ps.y }, ps.ang * RAD_PER_DEG, true);
      });
      return res;
    }

    // knee_elbow_bridge
    const barX = -34;
    const ys = [-halfL + 22, -halfL + 62, halfL - 62, halfL - 22];
    screws.forEach((sc, idx) => {
      const i = parseInt(sc.id.replace('fx_', ''), 10);
      const cy = ys[Number.isFinite(i) ? i : idx] ?? ys[0];
      pushEntry(sc, { x: barX, y: cy }, 0, true);
    });
    return res;
  }

  return res;
}

export function updateAdvancedScrewFromTipLocalMm(item, screw, tipLocalMm) {
  const layout = getAdvancedScrewsLayoutLocalMm(item).find((e) => e.screw.id === screw.id);
  if (!layout) return;

  const dx = tipLocalMm.x - layout.origin.x;
  const dy = tipLocalMm.y - layout.origin.y;
  const rawLen = Math.hypot(dx, dy);

  screw.lengthMm = clamp(Math.round(rawLen), screw.minLenMm, screw.maxLenMm);

  const maxAng = getAdvScrewMaxAngleDeg(screw);
  if (rawLen > 4 && maxAng > 0) {
    const rawAngleDeg = Math.atan2(dy, dx) * DEG_PER_RAD;
    const baseDeg = layout.baseAngleRad * DEG_PER_RAD;
    const delta = normalizeAngleDiff(rawAngleDeg - baseDeg);
    screw.angleOffsetDeg = clamp(delta, -maxAng, maxAng);
  }
}

export function getAdvancedTraumaHandlesLocalMm(item) {
  if (isSpecialtyTraumaType(item?.type)) {
    return getSpecialtyTraumaHandlesLocalMm(item);
  }
  const lScale = Number(item.lengthScale || 1.0);
  const len = (Number(item.lengthMm) || 120) * lScale;

  if (item.type === 'plate_recon_malleable') {
    const pts = getReconCtrlPts(item);
    const startTan = evalQuadBezier(pts[0], pts[1], pts[2], 0);
    return {
      rotate: { x: pts[0].x - startTan.tx * 20, y: pts[0].y - startTan.ty * 20 },
      bendNodes: pts.map((p, idx) => ({ idx, x: p.x, y: p.y })),
      widthNode: null
    };
  }

  if (item.type === 'tension_band') {
    const showWidth = item.viewMode !== 'profile' && item.variant !== 'olecranon_screw';
    const halfW = (Number(item.widthMm || 22) * Number(item.widthScale || 1)) / 2;
    return {
      rotate: { x: 0, y: -len / 2 - 18 },
      bendNodes: [],
      widthNode: showWidth ? { x: halfW + 8, y: 0 } : null
    };
  }

  if (item.type === 'cerclage_cable' || item.type === 'nail_elastic_ten') {
    const showWidth = item.viewMode !== 'profile' || item.type === 'cerclage_cable';
    const halfW = (Number(item.widthMm || 28) * Number(item.widthScale || 1)) / 2;
    const effLen = item.type === 'cerclage_cable'
      ? Math.max(36, (Number(item.cableCount || 2) - 1) * Number(item.spacingMm || 18) + 22) * lScale
      : len;
    return {
      rotate: { x: 0, y: -effLen / 2 - 18 },
      bendNodes: [],
      widthNode: showWidth ? { x: halfW + 8, y: 0 } : null
    };
  }

  if (
    item.type === 'plate_pilon_ankle' ||
    item.type === 'nail_femur_retrograde' ||
    item.type === 'plate_olecranon' ||
    item.type === 'screw_cannulated_herbert' ||
    item.type === 'plate_dorsal_radius' ||
    item.type === 'plate_periprosthetic_femur' ||
    item.type === 'plate_tibial_plateau_medial' ||
    item.type === 'ext_fixator_bridging'
  ) {
    return {
      rotate: { x: 0, y: -len / 2 - 18 },
      bendNodes: [],
      widthNode: null
    };
  }

  return {
    rotate: { x: 0, y: -len / 2 - 18 },
    bendNodes: [],
    widthNode: null
  };
}

export function getAdvancedTraumaBoundsMm(item) {
  if (isSpecialtyTraumaType(item?.type)) {
    return getSpecialtyTraumaBoundsMm(item);
  }
  const handles = getAdvancedTraumaHandlesLocalMm(item);
  if (item.type === 'plate_recon_malleable') {
    const pts = getReconCtrlPts(item);
    const holeLayout = getReconHoleLayoutLocalMm(item);
    const allX = [...pts.map((p) => p.x), ...holeLayout.map((h) => h.x)];
    const allY = [...pts.map((p) => p.y), ...holeLayout.map((h) => h.y)];
    return {
      minX: Math.min(...allX) - 16,
      maxX: Math.max(...allX) + 16,
      minY: Math.min(...allY) - 16,
      maxY: Math.max(...allY) + 16,
      handleLocalPt: handles.rotate
    };
  }
  const baseLen = item.type === 'cerclage_cable'
    ? Math.max(36, (Number(item.cableCount || 2) - 1) * Number(item.spacingMm || 18) + 22)
    : (Number(item.lengthMm) || 120);
  const len = baseLen * Number(item.lengthScale || 1);
  const halfW =
    (item.type === 'tension_band' || item.type === 'cerclage_cable' || item.type === 'nail_elastic_ten')
      ? Math.max(18, (Number(item.widthMm || 24) * Number(item.widthScale || 1)) / 2 + 10)
      : item.type === 'ext_fixator_bridging'
      ? 42 * Number(item.widthScale || 1)
      : 22 * Number(item.widthScale || 1);
  return {
    minX: -halfW,
    maxX: halfW,
    minY: -len / 2 - 12,
    maxY: len / 2 + 12,
    handleLocalPt: handles.rotate
  };
}

/* ============================================================
   1. BANDA DE TENSIÓN / OBENQUE (AP Y LATERAL — ALTO CONTRASTE)
   ============================================================ */
function drawFigureOfEightWire(ctx, topY, botY, halfW, px, lw) {
  const wireColor = '#ffee00';
  const yCross = (topY + botY) * 0.5;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-halfW - 2 * px, topY);
  ctx.quadraticCurveTo(0, topY - 4.5 * px, halfW + 2 * px, topY);
  ctx.lineTo(-halfW - 1.5 * px, botY);
  ctx.quadraticCurveTo(0, botY + 4.5 * px, halfW + 1.5 * px, botY);
  ctx.closePath();
  strokeLineWithHalo(ctx, wireColor, Math.max(1.7, lw * 0.95));

  const twistX = halfW + 3.2 * px;
  const twistY = yCross - 4 * px;
  ctx.beginPath();
  ctx.moveTo(twistX - 2.5 * px, twistY);
  ctx.lineTo(twistX + 5.5 * px, twistY - 2.2 * px);
  ctx.moveTo(twistX, twistY - 2 * px);
  ctx.lineTo(twistX + 3.5 * px, twistY + 1.5 * px);
  strokeLineWithHalo(ctx, wireColor, Math.max(1.5, lw * 0.85));
  ctx.restore();
}

function drawTensionBandProfile(ctx, px, item, stroke, fill, lw) {
  const variant = item.variant || 'patella_k';
  const len = Number(item.lengthMm || 78) * Number(item.lengthScale || 1) * px;
  const halfL = len / 2;
  const kR = Math.max(1.3, (Number(item.kWireDiaMm || 2.0) * px) / 2);
  const wireColor = '#ffee00';

  if (variant === 'olecranon_screw') {
    const screwTopY = -halfL + 4 * px;
    const screwTipY = halfL - 4 * px;
    const diaPx = Number(item.screwDiaMm || 6.5) * px;
    const tunnelX = 10 * px;
    const tunnelY = halfL * 0.54;

    ctx.beginPath();
    ctx.rect(-diaPx * 0.95, screwTopY + 1.5 * px, diaPx * 1.9, 2.2 * px);
    fillAndStrokeWithHalo(ctx, stroke, fill, lw * 0.9);

    ctx.beginPath();
    ctx.arc(tunnelX, tunnelY, 2.1 * px, 0, Math.PI * 2);
    ctx.fillStyle = '#030712';
    ctx.fill();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(2 * px, screwTopY + 3.5 * px);
    ctx.quadraticCurveTo(13 * px, screwTopY + 8 * px, 10 * px, 0);
    ctx.quadraticCurveTo(8 * px, tunnelY * 0.7, tunnelX, tunnelY);
    ctx.quadraticCurveTo(14 * px, 2 * px, 5 * px, screwTopY + 3.5 * px);
    strokeLineWithHalo(ctx, wireColor, Math.max(1.7, lw * 0.92));

    drawAdvThreadedScrew(ctx, 0, screwTopY, 0, screwTipY, diaPx, {
      stroke,
      lockType: 'cortical',
      lineWidth: lw,
      partialThread: true
    });
    return;
  }

  if (variant === 'olecranon_k') {
    const tunnelX = 9 * px;
    const tunnelY = halfL * 0.52;

    [-2.2 * px, 1.8 * px].forEach((off) => {
      ctx.beginPath();
      ctx.moveTo(off + 4.5 * px, -halfL + 4 * px);
      ctx.quadraticCurveTo(off + 3.5 * px, -halfL - 2.5 * px, off, -halfL);
      ctx.lineTo(off - 14 * px, halfL);
      strokeLineWithHalo(ctx, stroke, Math.max(2.1, kR * 2));
    });

    ctx.beginPath();
    ctx.arc(tunnelX, tunnelY, 2.1 * px, 0, Math.PI * 2);
    ctx.fillStyle = '#030712';
    ctx.fill();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(1 * px, -halfL + 4 * px);
    ctx.quadraticCurveTo(12 * px, -halfL + 12 * px, 11 * px, 0);
    ctx.lineTo(tunnelX, tunnelY);
    ctx.quadraticCurveTo(15 * px, 4 * px, 4 * px, -halfL + 5 * px);
    strokeLineWithHalo(ctx, wireColor, Math.max(1.7, lw * 0.92));
    return;
  }

  [-2.6 * px, 0.8 * px].forEach((kx) => {
    ctx.beginPath();
    ctx.moveTo(kx + 4 * px, -halfL + 4 * px);
    ctx.quadraticCurveTo(kx + 3.5 * px, -halfL - 2.5 * px, kx, -halfL);
    ctx.lineTo(kx, halfL);
    strokeLineWithHalo(ctx, stroke, Math.max(2.1, kR * 2));
  });

  ctx.beginPath();
  ctx.moveTo(-2.5 * px, -halfL + 5 * px);
  ctx.quadraticCurveTo(11 * px, -halfL + 8 * px, 10 * px, 0);
  ctx.quadraticCurveTo(11 * px, halfL - 10 * px, -2.5 * px, halfL - 7 * px);
  ctx.quadraticCurveTo(7.5 * px, 0, 1 * px, -halfL + 5 * px);
  strokeLineWithHalo(ctx, wireColor, Math.max(1.7, lw * 0.92));
}

function drawTensionBand(ctx, px, item, stroke, fill, lw) {
  if (item.viewMode === 'profile') {
    drawTensionBandProfile(ctx, px, item, stroke, fill, lw);
    return;
  }

  const variant = item.variant || 'patella_k';
  const len = Number(item.lengthMm || 78) * Number(item.lengthScale || 1) * px;
  const halfL = len / 2;
  const halfW = (Number(item.widthMm || 22) * Number(item.widthScale || 1) * px) / 2;

  if (variant === 'olecranon_screw') {
    const screwTopY = -halfL + 4 * px;
    const screwTipY = halfL - 4 * px;
    const diaPx = Number(item.screwDiaMm || 6.5) * px;
    const tunnelY = halfL * 0.56;
    const wireW = Math.max(7 * px, diaPx * 0.95);

    ctx.beginPath();
    ctx.rect(-diaPx * 0.95, screwTopY + 1.5 * px, diaPx * 1.9, 2.2 * px);
    fillAndStrokeWithHalo(ctx, stroke, fill, lw * 0.9);

    ctx.beginPath();
    ctx.arc(0, tunnelY, 2.2 * px, 0, Math.PI * 2);
    ctx.fillStyle = '#030712';
    ctx.fill();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    drawFigureOfEightWire(ctx, screwTopY + 3.5 * px, tunnelY, wireW, px, lw);

    drawAdvThreadedScrew(ctx, 0, screwTopY, 0, screwTipY, diaPx, {
      stroke,
      lockType: 'cortical',
      lineWidth: lw,
      partialThread: true
    });
    return;
  }

  const kR = Math.max(1.3, (Number(item.kWireDiaMm || 2.0) * px) / 2);
  const spread = variant === 'olecranon_k' ? Math.min(halfW, 8.5 * px) : halfW;
  const skew = variant === 'olecranon_k' ? 4.5 * px : 0;

  [-spread, spread].forEach((kx) => {
    const xBot = kx + skew;
    ctx.beginPath();
    ctx.moveTo(kx - kR * 2.4, -halfL + 4 * px);
    ctx.quadraticCurveTo(kx - kR * 2.2, -halfL - 2.5 * px, kx, -halfL);
    ctx.lineTo(xBot, halfL - 5 * px);
    ctx.lineTo(xBot, halfL);
    strokeLineWithHalo(ctx, stroke, Math.max(2.1, kR * 2));
  });

  const wireTop = -halfL + 7 * px;
  const wireBot = variant === 'olecranon_k' ? halfL * 0.58 : halfL - 10 * px;
  drawFigureOfEightWire(ctx, wireTop, wireBot, spread, px, lw);
}

/* ============================================================
   RENDERIZADOR COMÚN DE TORNILLOS INDIVIDUALES PARA AVANZADOS
   ============================================================ */
function renderAdvancedScrews(ctx, px, item, lw, opts = {}) {
  if (item.showScrews === false) return;
  const layout = getAdvancedScrewsLayoutLocalMm(item);
  const isImpSel = Boolean(opts.isSelected);
  const selId = opts.selectedScrewId || null;
  const hovId = opts.hoveredScrewId || null;

  layout.forEach((entry) => {
    const { screw, visibleLongitudinal, origin, tip } = entry;
    const isSel = isImpSel && screw.id === selId;
    const isHov = isImpSel && screw.id === hovId;
    const scCol = screw.color || '#ffee00';

    if (!screw.active) {
      if (isImpSel && visibleLongitudinal) {
        drawEmptyHoleHandlePx(ctx, origin.x * px, origin.y * px, isHov);
      }
      return;
    }

    if (!visibleLongitudinal) {
      if (item.type === 'nail_humerus' || item.type === 'nail_femur_retrograde' || item.type === 'nail_ttc_hindfoot' || (item.type === 'plate_humerus_distal_medial' && item.viewMode === 'profile' && screw.role === 'head')) {
        drawAxialScrewHead(ctx, origin.x * px, origin.y * px, Math.max(2.1 * px, 3.2), scCol, screw.lockType === 'locking');
      }
      return;
    }

    drawAdvThreadedScrew(
      ctx,
      origin.x * px,
      origin.y * px,
      tip.x * px,
      tip.y * px,
      (screw.diameterMm || 3.5) * px,
      {
        stroke: scCol,
        lockType: screw.supportsLockToggle ? (screw.lockType || 'locking') : 'cortical',
        lineWidth: lw,
        isSel,
        isHov
      }
    );

    if (isImpSel) {
      drawScrewTipNodePx(ctx, tip.x * px, tip.y * px, scCol, isSel, isHov);
    }
  });
}

/* ============================================================
   2. CLAVO ENDOMEDULAR DE HÚMERO (AP Y LATERAL)
   ============================================================ */
function drawHumeralNail(ctx, px, item, stroke, fill, lw, opts) {
  const isProfile = item.viewMode === 'profile';
  const len = Number(item.lengthMm || 240) * Number(item.lengthScale || 1) * px;
  const halfL = len / 2;
  const dia = Number(item.diameterMm || 8) * Number(item.widthScale || 1) * px;
  const rProx = Math.max(dia * 0.62, 4.6 * px);
  const rDist = Math.max(dia * 0.48, 3.4 * px);
  const yBend = -halfL + len * 0.24;

  ctx.beginPath();
  if (isProfile) {
    const bow = 3.2 * px;
    ctx.moveTo(-rProx, -halfL);
    ctx.lineTo(rProx, -halfL);
    ctx.quadraticCurveTo(rDist + bow, 0, rDist, halfL - rDist * 1.6);
    ctx.quadraticCurveTo(0, halfL + rDist * 0.8, -rDist, halfL - rDist * 1.6);
    ctx.quadraticCurveTo(-rDist + bow, 0, -rProx, -halfL);
  } else {
    const bendX = -4.5 * px;
    ctx.moveTo(bendX - rProx, -halfL);
    ctx.lineTo(bendX + rProx, -halfL);
    ctx.quadraticCurveTo(rDist * 1.15, yBend, rDist, halfL - rDist * 1.6);
    ctx.quadraticCurveTo(0, halfL + rDist * 0.8, -rDist, halfL - rDist * 1.6);
    ctx.quadraticCurveTo(-rDist * 1.15, yBend, bendX - rProx, -halfL);
  }
  ctx.closePath();
  fillAndStrokeWithHalo(ctx, stroke, fill, lw);

  const layout = getAdvancedScrewsLayoutLocalMm(item);
  layout.forEach((entry) => {
    if (item.showScrews === false || !entry.screw.active) {
      const cy = entry.origin.y * px;
      const cx = entry.visibleLongitudinal ? 0 : entry.origin.x * px;
      ctx.beginPath();
      ctx.arc(cx, cy, 1.8 * px, 0, Math.PI * 2);
      ctx.fillStyle = '#030712';
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }
  });

  renderAdvancedScrews(ctx, px, item, lw, opts);
}

/* ============================================================
   3. PLACA HELICOIDAL DE HÚMERO (MIPO 90° — BAJO PERFIL)
   ============================================================ */
function drawHumeralHelicalPlate(ctx, px, item, stroke, fill, lw, opts) {
  const isProfile = item.viewMode === 'profile';
  const isLowProfile = item.lowProfile !== false;
  const holes = Number(item.holes || 10);
  const len = Number(item.lengthMm || 80 + holes * 12) * Number(item.lengthScale || 1) * px;
  const halfL = len / 2;
  const ws = Number(item.widthScale || 1);

  const yHeadBot = -halfL + 40 * px;
  const yTwistMid = -halfL + len * 0.46;
  const yTwistBot = -halfL + len * 0.64;

  const proxW = (isProfile ? 11.5 : 3.4) * ws * px;
  const distW = (isProfile ? 3.2 : 6.2) * ws * px;
  const twistW = 2.6 * ws * px;

  const distCount = Math.max(3, holes - 4);
  const yStart = yTwistBot + 6 * px;
  const yEnd = halfL - 10 * px;

  ctx.beginPath();
  ctx.moveTo(-proxW * 0.62, -halfL + 2 * px);
  ctx.quadraticCurveTo(0, -halfL - 3.5 * px, proxW * 0.68, -halfL + 3 * px);
  ctx.bezierCurveTo(proxW, -halfL + 16 * px, proxW * 0.9, yHeadBot, proxW * 0.75, yHeadBot + 8 * px);
  ctx.bezierCurveTo(proxW * 0.6, yTwistMid - 10 * px, twistW, yTwistMid, distW, yTwistBot);

  if (isProfile && isLowProfile && distCount >= 2) {
    const notchDepth = distW * 0.72;
    const footHalf = Math.min(2.6 * px, ((yEnd - yStart) / Math.max(1, distCount - 1)) * 0.24);
    for (let i = 0; i < distCount - 1; i++) {
      const y1 = yStart + ((yEnd - yStart) * i) / (distCount - 1) + footHalf;
      const y2 = yStart + ((yEnd - yStart) * (i + 1)) / (distCount - 1) - footHalf;
      ctx.lineTo(distW, y1);
      if (y2 > y1 + 1) {
        const span = y2 - y1;
        ctx.bezierCurveTo(
          distW - notchDepth, y1 + span * 0.18,
          distW - notchDepth, y2 - span * 0.18,
          distW, y2
        );
      }
    }
  }

  ctx.lineTo(distW * 0.88, halfL - 5 * px);
  ctx.quadraticCurveTo(0, halfL + 3 * px, -distW * 0.88, halfL - 5 * px);
  ctx.lineTo(-distW, yTwistBot);
  ctx.bezierCurveTo(-twistW, yTwistMid, -proxW * 0.6, yTwistMid - 10 * px, -proxW * 0.75, yHeadBot + 8 * px);
  ctx.bezierCurveTo(-proxW * 0.9, yHeadBot, -proxW, -halfL + 14 * px, -proxW * 0.62, -halfL + 2 * px);
  ctx.closePath();
  fillAndStrokeWithHalo(ctx, stroke, fill, lw);

  ctx.save();
  ctx.strokeStyle = hexToRgba(stroke, 0.8);
  ctx.lineWidth = 1.15;
  ctx.setLineDash([3, 2]);
  ctx.beginPath();
  ctx.moveTo(-proxW * 0.65, yHeadBot + 12 * px);
  ctx.bezierCurveTo(twistW * 0.7, yTwistMid, -twistW * 0.7, yTwistMid + 8 * px, distW * 0.85, yTwistBot);
  ctx.stroke();
  ctx.restore();

  const screws = getResolvedScrews(item);
  const showAxial = item.showScrews !== false;

  if (isProfile) {
    const proxYs = [-halfL + 11 * px, -halfL + 21 * px, -halfL + 31 * px];
    proxYs.forEach((py, idx) => {
      const sc = screws.find((s) => s.id === `hh_p${idx}`);
      [-4.2 * px, 4.2 * px].forEach((hx) => {
        if (showAxial && sc?.active) {
          drawAxialScrewHead(ctx, hx, py, 2.0 * px, sc.color || '#00e5ff', sc.lockType !== 'cortical');
        } else {
          ctx.beginPath();
          ctx.arc(hx, py, 1.6 * px, 0, Math.PI * 2);
          ctx.fillStyle = '#030712';
          ctx.fill();
          ctx.strokeStyle = stroke;
          ctx.stroke();
        }
      });
    });
  }

  for (let i = 0; i < distCount; i++) {
    const t = distCount > 1 ? i / (distCount - 1) : 0.5;
    const cy = yStart + (yEnd - yStart) * t;
    const sc = screws.find((s) => s.id === `hh_d${i}`);
    if (!isProfile) {
      drawCombiHolePx(ctx, 0, cy, 2.0 * px, 3.0 * px, 0, stroke, sc, showAxial);
    } else if (sc && !sc.active) {
      ctx.fillStyle = 'rgba(2, 6, 14, 0.9)';
      ctx.fillRect(-distW * 0.85, cy - 1.5 * px, distW * 1.7, 3.0 * px);
    }
  }

  renderAdvancedScrews(ctx, px, item, lw, opts);
}

/* ============================================================
   4. PLACAS CONDILARES DE HÚMERO DISTAL (BAJO PERFIL + LC-DCP)
   ============================================================ */
function drawDistalHumerusPlate(ctx, px, item, stroke, fill, lw, isMedial, opts) {
  const isProfile = item.viewMode === 'profile';
  const isLowProfile = item.lowProfile !== false;
  const holes = Number(item.holes || 7);
  const len = Number(item.lengthMm || 58 + holes * 10) * Number(item.lengthScale || 1) * px;
  const halfL = len / 2;
  const ws = Number(item.widthScale || 1);
  const screws = getResolvedScrews(item);
  const shaftHoles = Math.max(3, holes - 3);

  if (isProfile) {
    const thick = 3.2 * ws * px;
    const halfT = thick / 2;
    const curveY = halfL - 34 * px;
    const antShift = 11 * px;
    const yTop = -halfL + 10 * px;
    const yMid = curveY - 4 * px;

    ctx.beginPath();
    ctx.moveTo(-halfT, -halfL + 4 * px);
    ctx.quadraticCurveTo(0, -halfL - 1.5 * px, halfT, -halfL + 4 * px);

    if (isLowProfile && shaftHoles >= 2) {
      const notchDepth = thick * 0.44;
      const footHalf = Math.min(2.4 * px, ((yMid - yTop) / Math.max(1, shaftHoles - 1)) * 0.24);
      for (let i = 0; i < shaftHoles - 1; i++) {
        const y1 = yTop + ((yMid - yTop) * i) / (shaftHoles - 1) + footHalf;
        const y2 = yTop + ((yMid - yTop) * (i + 1)) / (shaftHoles - 1) - footHalf;
        ctx.lineTo(halfT, y1);
        if (y2 > y1 + 1) {
          const span = y2 - y1;
          ctx.bezierCurveTo(
            halfT - notchDepth, y1 + span * 0.18,
            halfT - notchDepth, y2 - span * 0.18,
            halfT, y2
          );
        }
      }
    }

    ctx.lineTo(halfT, curveY);
    ctx.quadraticCurveTo(halfT + antShift * 0.45, halfL - 14 * px, antShift + halfT, halfL - 2 * px);
    ctx.quadraticCurveTo(antShift, halfL + 3 * px, antShift - halfT, halfL - 2 * px);
    ctx.quadraticCurveTo(-halfT + antShift * 0.35, halfL - 14 * px, -halfT, curveY);
    ctx.closePath();
    fillAndStrokeWithHalo(ctx, stroke, fill, lw);

    for (let i = 0; i < shaftHoles; i++) {
      const t = shaftHoles > 1 ? i / (shaftHoles - 1) : 0.5;
      const cy = yTop + (yMid - yTop) * t;
      const sc = screws.find((s) => s.id === `hd_s${i}`);
      if (sc && !sc.active) {
        ctx.fillStyle = 'rgba(2, 6, 14, 0.9)';
        ctx.fillRect(-halfT * 0.85, cy - 1.4 * px, thick * 0.85, 2.8 * px);
      }
    }

    renderAdvancedScrews(ctx, px, item, lw, opts);
    return;
  }

  const sw = 4.6 * ws * px;
  const dir = isMedial ? 1 : -1;

  ctx.beginPath();
  ctx.moveTo(-sw, -halfL + 4 * px);
  ctx.quadraticCurveTo(0, -halfL - 2 * px, sw, -halfL + 4 * px);
  ctx.lineTo(sw, halfL - 36 * px);
  ctx.bezierCurveTo(
    sw + dir * 6 * px, halfL - 20 * px,
    dir * 16 * px + sw, halfL - 8 * px,
    dir * 12 * px + sw * 0.7, halfL - 1 * px
  );
  ctx.quadraticCurveTo(dir * 8 * px, halfL + 4 * px, dir * 4 * px - sw * 0.6, halfL - 2 * px);
  ctx.bezierCurveTo(
    dir * 2 * px - sw, halfL - 14 * px,
    -sw, halfL - 24 * px,
    -sw, halfL - 36 * px
  );
  ctx.closePath();
  fillAndStrokeWithHalo(ctx, stroke, fill, lw);

  const yTop = -halfL + 10 * px;
  const yMid = halfL - 40 * px;
  for (let i = 0; i < shaftHoles; i++) {
    const t = shaftHoles > 1 ? i / (shaftHoles - 1) : 0.5;
    const cy = yTop + (yMid - yTop) * t;
    const sc = screws.find((s) => s.id === `hd_s${i}`);
    drawCombiHolePx(ctx, 0, cy, 1.7 * px, 2.6 * px, 0, stroke, sc, false);
  }

  const distPts = isMedial
    ? [{ x: dir * 6, y: halfL - 24 * px }, { x: dir * 10, y: halfL - 14 * px }, { x: dir * 9, y: halfL - 5 * px }]
    : [{ x: dir * 6, y: halfL - 24 * px }, { x: dir * 10, y: halfL - 14 * px }, { x: dir * 8, y: halfL - 5 * px }];

  distPts.forEach((pt) => {
    ctx.beginPath();
    ctx.arc(pt.x * px, pt.y, 1.5 * px, 0, Math.PI * 2);
    ctx.fillStyle = '#030712';
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.05;
    ctx.stroke();
  });

  renderAdvancedScrews(ctx, px, item, lw, opts);
}

/* ============================================================
   5. FAMILIA DE PLACAS DE RECONSTRUCCIÓN MALEABLES (7 VARIANTES)
   ============================================================ */

function drawReconRibbonStripPx(ctx, pA, pB, halfW, segments, isLowProfile, stroke, fill, lw) {
  const dx = pB.x - pA.x;
  const dy = pB.y - pA.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const steps = Math.max(24, segments * 10);
  const left = [];
  const right = [];

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = pA.x + dx * t;
    const y = pA.y + dy * t;
    const tipTaper = t < 0.08 ? t / 0.08 : t > 0.92 ? (1 - t) / 0.08 : 1;
    const wave = isLowProfile
      ? 0.74 + 0.26 * Math.cos(t * segments * Math.PI * 2 - Math.PI)
      : 0.88 + 0.12 * Math.cos(t * segments * Math.PI * 2 - Math.PI);
    const w = halfW * wave * (0.62 + 0.38 * tipTaper);
    left.push({ x: x + nx * w, y: y + ny * w });
    right.push({ x: x - nx * w, y: y - ny * w });
  }

  ctx.beginPath();
  ctx.moveTo(left[0].x, left[0].y);
  left.forEach((p) => ctx.lineTo(p.x, p.y));
  for (let i = right.length - 1; i >= 0; i--) ctx.lineTo(right[i].x, right[i].y);
  ctx.closePath();
  fillAndStrokeWithHalo(ctx, stroke, fill, lw);
}

function drawReconYPlateFront(ctx, px, item, stroke, fill, lw, opts) {
  const isLowProfile = item.lowProfile !== false;
  const pts = getReconCtrlPts(item);
  const ws = Number(item.widthScale || 1);
  const holes = Number(item.holes || 8);
  const armHolesEach = holes >= 10 ? 3 : 2;
  const stemHoles = Math.max(2, holes - armHolesEach * 2);

  const p0 = { x: pts[0].x * px, y: pts[0].y * px };
  const pMid = { x: pts[1].x * px, y: pts[1].y * px };
  const p2 = { x: pts[2].x * px, y: pts[2].y * px };

  const dxDist = p2.x - pMid.x;
  const dyDist = p2.y - pMid.y;
  const distLen = Math.max(24 * px, Math.hypot(dxDist, dyDist));
  const dtx = dxDist / (Math.hypot(dxDist, dyDist) || 1);
  const dty = dyDist / (Math.hypot(dxDist, dyDist) || 1);

  const spreadRad = 29 * RAD_PER_DEG;
  const cosS = Math.cos(spreadRad);
  const sinS = Math.sin(spreadRad);
  const leftEnd = {
    x: pMid.x + (dtx * cosS - dty * sinS) * distLen,
    y: pMid.y + (dtx * sinS + dty * cosS) * distLen
  };
  const rightEnd = {
    x: pMid.x + (dtx * cosS + dty * sinS) * distLen,
    y: pMid.y + (-dtx * sinS + dty * cosS) * distLen
  };

  const stemHalfW = 4.9 * ws * px;
  const armHalfW = 4.2 * ws * px;

  // Dibujar tallo proximal + dos ramas divergentes en Y
  drawReconRibbonStripPx(ctx, p0, pMid, stemHalfW, stemHoles, isLowProfile, stroke, fill, lw);
  drawReconRibbonStripPx(ctx, pMid, leftEnd, armHalfW, armHolesEach, isLowProfile, stroke, fill, lw);
  drawReconRibbonStripPx(ctx, pMid, rightEnd, armHalfW, armHolesEach, isLowProfile, stroke, fill, lw);

  // Unión reforzada en la horquilla
  ctx.beginPath();
  ctx.arc(pMid.x, pMid.y, stemHalfW * 0.96, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();

  const holeLayout = getReconHoleLayoutLocalMm(item);
  const screws = getResolvedScrews(item);
  const showAxial = item.showScrews !== false;

  holeLayout.forEach((h, i) => {
    const sc = screws.find((s) => s.id === `rec_${i}`);
    const ang = Math.atan2(h.ty, h.tx);
    drawCombiHolePx(ctx, h.x * px, h.y * px, 2.35 * px, 1.65 * px, ang, stroke, sc, showAxial);
  });

  renderAdvancedScrews(ctx, px, item, lw, opts);
}

function drawReconCalcaneusFront(ctx, px, item, stroke, fill, lw, opts) {
  const holeLayout = getReconHoleLayoutLocalMm(item);
  const screws = getResolvedScrews(item);
  const showAxial = item.showScrews !== false;
  const ws = Number(item.widthScale || 1);
  const barW = Math.max(4.4, 5.4 * ws * px);

  // Mapeo por shortLabel para conectar los puentes perimetrales de la placa de calcáneo
  const byLbl = new Map();
  holeLayout.forEach((h) => byLbl.set(h.shortLabel, { x: h.x * px, y: h.y * px }));

  const links = [
    ['A1', 'T1'], ['T1', 'T2'], ['T2', 'T3'], ['T3', 'P1'],
    ['P1', 'P2'], ['P2', 'P3'],
    ['A1', 'A2'],
    ['A2', byLbl.has('B2') ? 'B2' : (byLbl.has('B1') ? 'B1' : 'P3')],
    byLbl.has('B2') ? ['B2', 'B1'] : null,
    byLbl.has('B1') ? ['B1', byLbl.has('B3') ? 'B3' : 'P3'] : null,
    byLbl.has('B3') ? ['B3', 'P3'] : null,
    byLbl.has('C1') ? ['T2', 'C1'] : null,
    byLbl.has('C1') && byLbl.has('B1') ? ['C1', 'B1'] : null,
    byLbl.has('C1') ? ['T1', 'C1'] : null,
    byLbl.has('C1') ? ['C1', 'P2'] : null
  ].filter(Boolean);

  // 1. Halo oscuro y estructura de puentes perimetrales de bajo perfil
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const drawLinksPath = () => {
    ctx.beginPath();
    links.forEach(([k1, k2]) => {
      const a = byLbl.get(k1);
      const b = byLbl.get(k2);
      if (!a || !b) return;
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
    });
  };
  drawLinksPath();
  ctx.strokeStyle = 'rgba(2, 6, 14, 0.88)';
  ctx.lineWidth = barW + 2.8;
  ctx.stroke();

  drawLinksPath();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = barW;
  ctx.stroke();

  drawLinksPath();
  ctx.strokeStyle = hexToRgba('#091322', 0.45);
  ctx.lineWidth = Math.max(1.5, barW - 2.6);
  ctx.stroke();
  ctx.restore();

  // 2. Ojales circulares reforzados en cada nodo + cabezas axiales con color propio
  const ringR = Math.max(3.6, 3.6 * ws * px);
  holeLayout.forEach((h, i) => {
    const cx = h.x * px;
    const cy = h.y * px;
    const sc = screws.find((s) => s.id === `rec_${i}`);

    ctx.beginPath();
    ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
    fillAndStrokeWithHalo(ctx, stroke, fill, Math.max(1.4, lw * 0.85));

    ctx.beginPath();
    ctx.arc(cx, cy, ringR * 0.56, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(3, 8, 16, 0.9)';
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 0.95;
    ctx.stroke();

    if (showAxial && sc && sc.active) {
      drawAxialScrewHead(ctx, cx, cy, ringR * 0.62, sc.color || '#00e5ff', sc.lockType !== 'cortical');
    }
  });

  renderAdvancedScrews(ctx, px, item, lw, opts);
}

function drawSpringPlateProngs(ctx, pEnd, tan, norm, halfW, px, isProfile, stroke, fill, lw) {
  const prongLen = 9.5 * px;
  if (isProfile) {
    // En perfil: gancho distal doblado hacia la cara ósea (+norm) para abrazar el fragmento marginal
    ctx.beginPath();
    ctx.moveTo(pEnd.x - norm.x * halfW * 0.7, pEnd.y - norm.y * halfW * 0.7);
    ctx.quadraticCurveTo(
      pEnd.x + tan.x * prongLen * 0.85 - norm.x * halfW * 0.3,
      pEnd.y + tan.y * prongLen * 0.85 - norm.y * halfW * 0.3,
      pEnd.x + tan.x * prongLen + norm.x * (7.5 * px),
      pEnd.y + tan.y * prongLen + norm.y * (7.5 * px)
    );
    ctx.lineTo(
      pEnd.x + tan.x * (prongLen - 2.4 * px) + norm.x * (7.5 * px),
      pEnd.y + tan.y * (prongLen - 2.4 * px) + norm.y * (7.5 * px)
    );
    ctx.quadraticCurveTo(
      pEnd.x + tan.x * prongLen * 0.55 + norm.x * halfW,
      pEnd.y + tan.y * prongLen * 0.55 + norm.y * halfW,
      pEnd.x + norm.x * halfW * 0.85,
      pEnd.y + norm.y * halfW * 0.85
    );
    ctx.closePath();
    fillAndStrokeWithHalo(ctx, stroke, fill, lw);
    return;
  }

  // En frente: dos uñas/ganchos distales divergentes con escotadura central en V
  const spread = halfW * 0.82;
  [-1, 1].forEach((side) => {
    const baseIn = { x: pEnd.x + norm.x * side * (halfW * 0.16), y: pEnd.y + norm.y * side * (halfW * 0.16) };
    const baseOut = { x: pEnd.x + norm.x * side * halfW * 0.85, y: pEnd.y + norm.y * side * halfW * 0.85 };
    const tip = {
      x: pEnd.x + tan.x * prongLen + norm.x * side * spread,
      y: pEnd.y + tan.y * prongLen + norm.y * side * spread
    };
    ctx.beginPath();
    ctx.moveTo(baseOut.x, baseOut.y);
    ctx.lineTo(tip.x, tip.y);
    ctx.lineTo(baseIn.x, baseIn.y);
    ctx.closePath();
    fillAndStrokeWithHalo(ctx, stroke, fill, lw);
  });
}

function drawMalleableReconPlate(ctx, px, item, stroke, fill, lw, opts) {
  const variant = item.reconVariant || 'straight';
  const isProfile = item.viewMode === 'profile';

  if (!isProfile && variant === 'y_plate') {
    drawReconYPlateFront(ctx, px, item, stroke, fill, lw, opts);
    return;
  }
  if (!isProfile && variant === 'calcaneus') {
    drawReconCalcaneusFront(ctx, px, item, stroke, fill, lw, opts);
    return;
  }

  const isLowProfile = item.lowProfile !== false;
  const pts = getReconCtrlPts(item);
  const p0 = { x: pts[0].x * px, y: pts[0].y * px };
  const p1 = { x: pts[1].x * px, y: pts[1].y * px };
  const p2 = { x: pts[2].x * px, y: pts[2].y * px };

  const holeLayout = getReconHoleLayoutLocalMm(item);
  const holes = Math.max(3, holeLayout.length);
  const ws = Number(item.widthScale || 1);
  const halfW = (isProfile ? 1.95 : (variant === 'symphysis' ? 5.6 : 5.0)) * ws * px;
  const steps = Math.max(68, holes * 14);
  const flipNGlobal = (variant === 'symphysis' || variant === 'calcaneus') ? -1 : 1;

  const boneEdge = [];
  const outerEdge = [];

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const s = evalQuadBezier(p0, p1, p2, t);
    const nSign = flipNGlobal === -1 && s.ny < 0 ? -1 : 1;
    const nx = s.nx * nSign;
    const ny = s.ny * nSign;
    const tipTaper = t < 0.045 ? t / 0.045 : t > 0.955 ? (1 - t) / 0.045 : 1;

    if (isProfile) {
      const outerW = halfW * (0.48 + 0.52 * tipTaper);
      let boneW = halfW * (0.65 + 0.35 * tipTaper);
      if (isLowProfile && t > 0.06 && t < 0.94) {
        const u = t * holes;
        const distFromHole = Math.abs(u - Math.floor(u) - 0.5);
        const notchFactor = Math.max(0, (distFromHole - 0.18) / 0.32);
        const smoothNotch = notchFactor * notchFactor * (3 - 2 * notchFactor);
        boneW -= halfW * 0.82 * smoothNotch;
      }
      boneEdge.push({ x: s.x + nx * boneW, y: s.y + ny * boneW });
      outerEdge.push({ x: s.x - nx * outerW, y: s.y - ny * outerW });
    } else {
      const wave =
        variant === 'symphysis'
          ? (0.86 + 0.14 * Math.cos(t * holes * Math.PI * 2 - Math.PI))
          : isLowProfile
          ? 0.72 + 0.28 * Math.cos(t * holes * Math.PI * 2 - Math.PI)
          : 0.86 + 0.14 * Math.cos(t * holes * Math.PI * 2 - Math.PI);
      const w = halfW * wave * (0.6 + 0.4 * tipTaper);
      boneEdge.push({ x: s.x + nx * w, y: s.y + ny * w });
      outerEdge.push({ x: s.x - nx * w, y: s.y - ny * w });
    }
  }

  ctx.beginPath();
  ctx.moveTo(boneEdge[0].x, boneEdge[0].y);
  boneEdge.forEach((p) => ctx.lineTo(p.x, p.y));
  for (let i = outerEdge.length - 1; i >= 0; i--) ctx.lineTo(outerEdge[i].x, outerEdge[i].y);
  ctx.closePath();
  fillAndStrokeWithHalo(ctx, stroke, fill, lw);

  // Ganchos distales de contención en Spring Plate
  if (variant === 'spring_plate') {
    const sEnd = evalQuadBezier(p0, p1, p2, 1);
    drawSpringPlateProngs(
      ctx,
      { x: sEnd.x, y: sEnd.y },
      { x: sEnd.tx, y: sEnd.ty },
      { x: sEnd.nx, y: sEnd.ny },
      halfW,
      px,
      isProfile,
      stroke,
      fill,
      lw
    );
  }

  // Marca de centro sobre la sínfisis púbica
  if (variant === 'symphysis' && !isProfile) {
    const sMid = evalQuadBezier(p0, p1, p2, 0.5);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(sMid.x - sMid.nx * halfW * 0.55, sMid.y - sMid.ny * halfW * 0.55);
    ctx.lineTo(sMid.x + sMid.nx * halfW * 0.55, sMid.y + sMid.ny * halfW * 0.55);
    ctx.strokeStyle = hexToRgba('#ffffff', 0.72);
    ctx.lineWidth = 1.2;
    ctx.setLineDash([2, 2]);
    ctx.stroke();
    ctx.restore();
  }

  const screws = getResolvedScrews(item);
  const showAxial = item.showScrews !== false;

  if (isProfile) {
    for (let i = 0; i < holes; i++) {
      const t =
        variant === 'symphysis'
          ? (holes === 4 ? [0.13, 0.34, 0.66, 0.87][i] : [0.09, 0.24, 0.39, 0.61, 0.76, 0.91][i])
          : variant === 'spring_plate'
          ? 0.14 + (i / Math.max(1, holes - 1)) * 0.62
          : (i + 0.5) / holes;
      const s = evalQuadBezier(p0, p1, p2, t);
      const sc = screws.find((x) => x.id === `rec_${i}`);
      if (sc && !sc.active) {
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(Math.atan2(s.ty, s.tx));
        ctx.fillStyle = 'rgba(2, 6, 14, 0.92)';
        ctx.fillRect(-1.4 * px, -halfW * 0.92, 2.8 * px, halfW * 1.84);
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.moveTo(s.x - s.nx * halfW, s.y - s.ny * halfW);
        ctx.lineTo(s.x + s.nx * halfW, s.y + s.ny * halfW);
        ctx.strokeStyle = sc?.lockType === 'cortical' ? hexToRgba(stroke, 0.85) : '#ffffff';
        ctx.lineWidth = 1.1;
        ctx.stroke();
      }
    }
  } else {
    holeLayout.forEach((h, i) => {
      const sc = screws.find((x) => x.id === `rec_${i}`);
      const tanAngle = Math.atan2(h.ty, h.tx);
      drawCombiHolePx(ctx, h.x * px, h.y * px, 2.5 * px, 1.75 * px, tanAngle, stroke, sc, showAxial);
    });
  }

  renderAdvancedScrews(ctx, px, item, lw, opts);
}

/* ============================================================
   6. FAMILIA PILÓN TIBIAL Y TOBILLO (4 PLACAS ANATÓMICAS)
   ============================================================ */

function drawLcDcpSideEdge(ctx, xEdge, yStart, yEnd, count, notchDepth, sideDir, px) {
  if (count < 2) {
    ctx.lineTo(xEdge, yEnd);
    return;
  }
  const step = (yEnd - yStart) / (count - 1);
  const footHalf = Math.min(2.5 * px, step * 0.24);
  for (let i = 0; i < count - 1; i++) {
    const y1 = yStart + step * i + footHalf;
    const y2 = yStart + step * (i + 1) - footHalf;
    ctx.lineTo(xEdge, y1);
    if (y2 > y1 + 1) {
      const span = y2 - y1;
      const xIn = xEdge + sideDir * notchDepth;
      ctx.bezierCurveTo(xIn, y1 + span * 0.18, xIn, y2 - span * 0.18, xEdge, y2);
    }
  }
  ctx.lineTo(xEdge, yEnd);
}

function drawPilonAnklePlate(ctx, px, item, stroke, fill, lw, opts) {
  const vSpec = getPilonVariantSpec(item.pilonVariant || 'medial_distal_tibia');
  const isProfile = item.viewMode === 'profile';
  const isLowProfile = item.lowProfile !== false;
  const holes = Number(item.holes || vSpec.defaultHoles);
  const len = getPilonLengthMm(vSpec.id, holes) * Number(item.lengthScale || 1) * px;
  const halfL = len / 2;
  const ws = Number(item.widthScale || 1);
  const shaftHoles = Math.max(2, holes - vSpec.distalCount);
  const screws = getResolvedScrews(item);
  const showAxial = item.showScrews !== false;

  // --- 6A. TIBIA DISTAL MEDIAL (CUCHARA ANATÓMICA) ---
  if (vSpec.id === 'medial_distal_tibia') {
    const yTop = -halfL + 10 * px;
    const yMid = halfL - 44 * px;

    if (!isProfile) {
      // AP: de canto sobre cortical medial curvándose hacia maléolo medial (-x)
      const thick = 3.4 * ws * px;
      const halfT = thick / 2;
      const notchD = thick * 0.42;

      ctx.beginPath();
      ctx.moveTo(-halfT, -halfL + 4 * px);
      ctx.quadraticCurveTo(0, -halfL - 2 * px, halfT, -halfL + 4 * px);
      if (isLowProfile) {
        drawLcDcpSideEdge(ctx, halfT, yTop, yMid + 4 * px, shaftHoles, notchD, -1, px);
      } else {
        ctx.lineTo(halfT, yMid + 4 * px);
      }
      ctx.bezierCurveTo(
        halfT - 1.5 * px, halfL - 30 * px,
        -9.5 * px + halfT, halfL - 18 * px,
        -11.5 * px + halfT * 0.85, halfL - 2 * px
      );
      ctx.quadraticCurveTo(-11.8 * px, halfL + 2.5 * px, -12.0 * px - halfT * 0.85, halfL - 2.5 * px);
      ctx.bezierCurveTo(
        -10.5 * px - halfT, halfL - 18 * px,
        -halfT - 1.5 * px, halfL - 31 * px,
        -halfT, yMid + 4 * px
      );
      ctx.closePath();
      fillAndStrokeWithHalo(ctx, stroke, fill, lw);

      for (let i = 0; i < shaftHoles; i++) {
        const t = shaftHoles > 1 ? i / (shaftHoles - 1) : 0.5;
        const cy = yTop + (yMid - yTop) * t;
        const sc = screws.find((s) => s.id === `pa_s${i}`);
        if (sc && !sc.active) {
          ctx.fillStyle = 'rgba(2, 6, 14, 0.9)';
          ctx.fillRect(-halfT * 0.85, cy - 1.4 * px, thick * 0.85, 2.8 * px);
        }
      }
      renderAdvancedScrews(ctx, px, item, lw, opts);
      return;
    }

    // Lateral: cuchara anatómica de frente sobre la cara medial de la tibia distal
    const sw = 5.4 * ws * px;
    const hw = 11.2 * ws * px;
    ctx.beginPath();
    ctx.moveTo(-sw * 0.72, -halfL + 5 * px);
    ctx.quadraticCurveTo(0, -halfL - 2.5 * px, sw * 0.72, -halfL + 5 * px);
    ctx.lineTo(sw, halfL - 42 * px);
    ctx.bezierCurveTo(sw + 1.5 * px, halfL - 30 * px, hw, halfL - 24 * px, hw * 0.96, halfL - 12 * px);
    ctx.quadraticCurveTo(hw * 0.6, halfL + 1 * px, 0, halfL + 2.5 * px);
    ctx.quadraticCurveTo(-hw * 0.6, halfL + 1 * px, -hw * 0.96, halfL - 12 * px);
    ctx.bezierCurveTo(-hw, halfL - 24 * px, -sw - 1.5 * px, halfL - 30 * px, -sw, halfL - 42 * px);
    ctx.closePath();
    fillAndStrokeWithHalo(ctx, stroke, fill, lw);

    for (let i = 0; i < shaftHoles; i++) {
      const t = shaftHoles > 1 ? i / (shaftHoles - 1) : 0.5;
      const cy = yTop + (yMid - yTop) * t;
      const sc = screws.find((s) => s.id === `pa_s${i}`);
      drawCombiHolePx(ctx, 0, cy, 1.85 * px, 2.75 * px, 0, stroke, sc, showAxial);
    }
    const distFace = [
      { x: 0, y: halfL - 28 * px },
      { x: -5.4 * px, y: halfL - 16 * px },
      { x: 5.4 * px, y: halfL - 16 * px },
      { x: 0, y: halfL - 6 * px }
    ];
    distFace.forEach((pt, i) => {
      const sc = screws.find((s) => s.id === `pa_d${i}`);
      drawCombiHolePx(ctx, pt.x, pt.y, 1.9 * px, 1.9 * px, 0, stroke, sc, showAxial);
    });
    renderAdvancedScrews(ctx, px, item, lw, opts);
    return;
  }

  // --- 6B. TIBIA DISTAL ANTEROLATERAL (CHAPUT / L) ---
  if (vSpec.id === 'anterolateral_distal_tibia') {
    const yTop = -halfL + 10 * px;
    const yMid = halfL - 38 * px;

    if (!isProfile) {
      // AP: silueta en L distal sobre columna anterolateral / tubérculo de Chaput
      const sx = -3 * px;
      const sw = 5.2 * ws * px;
      const footTop = halfL - 17 * px;
      const footBot = halfL - 2 * px;
      const footL = -12.5 * ws * px;
      const footR = 17.5 * ws * px;

      ctx.beginPath();
      ctx.moveTo(sx - sw * 0.72, -halfL + 5 * px);
      ctx.quadraticCurveTo(sx, -halfL - 2.5 * px, sx + sw * 0.72, -halfL + 5 * px);
      ctx.lineTo(sx + sw, halfL - 32 * px);
      ctx.quadraticCurveTo(sx + sw + 2 * px, footTop - 2 * px, footR - 4 * px, footTop);
      ctx.quadraticCurveTo(footR + 2 * px, (footTop + footBot) / 2, footR - 3 * px, footBot);
      ctx.lineTo(footL + 4 * px, footBot);
      ctx.quadraticCurveTo(footL - 2 * px, (footTop + footBot) / 2, footL + 2 * px, footTop - 1 * px);
      ctx.quadraticCurveTo(sx - sw, halfL - 24 * px, sx - sw, halfL - 34 * px);
      ctx.closePath();
      fillAndStrokeWithHalo(ctx, stroke, fill, lw);

      for (let i = 0; i < shaftHoles; i++) {
        const t = shaftHoles > 1 ? i / (shaftHoles - 1) : 0.5;
        const cy = yTop + (yMid - yTop) * t;
        const sc = screws.find((s) => s.id === `pa_s${i}`);
        drawCombiHolePx(ctx, sx, cy, 1.8 * px, 2.65 * px, 0, stroke, sc, showAxial);
      }
      const distXs = [-7.5, -0.5, 6.5, 13.0];
      distXs.forEach((dx, i) => {
        const sc = screws.find((s) => s.id === `pa_d${i}`);
        drawCombiHolePx(ctx, dx * px, halfL - 9.5 * px, 1.85 * px, 1.85 * px, 0, stroke, sc, showAxial);
      });
      renderAdvancedScrews(ctx, px, item, lw, opts);
      return;
    }

    // Lateral: de canto sobre cortical anterior curvándose hacia labio anterior (-x)
    const thick = 3.3 * ws * px;
    const halfT = thick / 2;
    const notchD = thick * 0.42;

    ctx.beginPath();
    ctx.moveTo(-halfT, -halfL + 4 * px);
    ctx.quadraticCurveTo(0, -halfL - 2 * px, halfT, -halfL + 4 * px);
    if (isLowProfile) {
      drawLcDcpSideEdge(ctx, halfT, yTop, yMid + 4 * px, shaftHoles, notchD, -1, px);
    } else {
      ctx.lineTo(halfT, yMid + 4 * px);
    }
    ctx.bezierCurveTo(
      halfT - 1 * px, halfL - 26 * px,
      -6.5 * px + halfT, halfL - 14 * px,
      -7.5 * px + halfT * 0.85, halfL - 2 * px
    );
    ctx.quadraticCurveTo(-7.8 * px, halfL + 2 * px, -7.8 * px - halfT * 0.85, halfL - 2 * px);
    ctx.bezierCurveTo(
      -7.0 * px - halfT, halfL - 15 * px,
      -halfT - 1 * px, halfL - 27 * px,
      -halfT, yMid + 4 * px
    );
    ctx.closePath();
    fillAndStrokeWithHalo(ctx, stroke, fill, lw);

    for (let i = 0; i < shaftHoles; i++) {
      const t = shaftHoles > 1 ? i / (shaftHoles - 1) : 0.5;
      const cy = yTop + (yMid - yTop) * t;
      const sc = screws.find((s) => s.id === `pa_s${i}`);
      if (sc && !sc.active) {
        ctx.fillStyle = 'rgba(2, 6, 14, 0.9)';
        ctx.fillRect(-halfT * 0.85, cy - 1.4 * px, thick * 0.85, 2.8 * px);
      }
    }
    renderAdvancedScrews(ctx, px, item, lw, opts);
    return;
  }

  // --- 6C. TIBIA DISTAL POSTERIOR / POSTEROLATERAL (SOSTÉN / VOLKMANN) ---
  if (vSpec.id === 'posterior_distal_tibia') {
    const yTop = -halfL + 10 * px;
    const yMid = halfL - 32 * px;

    if (!isProfile) {
      // AP: placa de sostén posterior en T/trébol sobre maléolo posterior
      const sw = 4.8 * ws * px;
      const hw = 11.4 * ws * px;
      ctx.beginPath();
      ctx.moveTo(-sw * 0.74, -halfL + 5 * px);
      ctx.quadraticCurveTo(0, -halfL - 2 * px, sw * 0.74, -halfL + 5 * px);
      ctx.lineTo(sw, halfL - 28 * px);
      ctx.quadraticCurveTo(hw, halfL - 22 * px, hw, halfL - 10 * px);
      ctx.quadraticCurveTo(hw * 0.55, halfL + 1.5 * px, 0, halfL + 2 * px);
      ctx.quadraticCurveTo(-hw * 0.55, halfL + 1.5 * px, -hw, halfL - 10 * px);
      ctx.quadraticCurveTo(-hw, halfL - 22 * px, -sw, halfL - 28 * px);
      ctx.closePath();
      fillAndStrokeWithHalo(ctx, stroke, fill, lw);

      for (let i = 0; i < shaftHoles; i++) {
        const t = shaftHoles > 1 ? i / (shaftHoles - 1) : 0.5;
        const cy = yTop + (yMid - yTop) * t;
        const sc = screws.find((s) => s.id === `pa_s${i}`);
        drawCombiHolePx(ctx, 0, cy, 1.75 * px, 2.65 * px, 0, stroke, sc, showAxial);
      }
      const distPts = [
        { x: -6.8 * px, y: halfL - 10 * px },
        { x: 0, y: halfL - 7.5 * px },
        { x: 6.8 * px, y: halfL - 10 * px }
      ];
      distPts.forEach((pt, i) => {
        const sc = screws.find((s) => s.id === `pa_d${i}`);
        drawCombiHolePx(ctx, pt.x, pt.y, 1.9 * px, 1.9 * px, 0, stroke, sc, showAxial);
      });
      renderAdvancedScrews(ctx, px, item, lw, opts);
      return;
    }

    // Lateral: de canto sobre cortical posterior (+x), sosteniendo el maléolo posterior (Volkmann)
    const thick = 3.2 * ws * px;
    const halfT = thick / 2;
    const notchD = thick * 0.42;

    ctx.beginPath();
    ctx.moveTo(halfT, -halfL + 4 * px);
    ctx.quadraticCurveTo(0, -halfL - 2 * px, -halfT, -halfL + 4 * px);
    if (isLowProfile) {
      drawLcDcpSideEdge(ctx, -halfT, yTop, yMid + 4 * px, shaftHoles, notchD, 1, px);
    } else {
      ctx.lineTo(-halfT, yMid + 4 * px);
    }
    ctx.bezierCurveTo(
      -halfT + 1.5 * px, halfL - 22 * px,
      5.5 * px - halfT, halfL - 12 * px,
      6.2 * px - halfT * 0.85, halfL - 2 * px
    );
    ctx.quadraticCurveTo(6.4 * px, halfL + 2 * px, 6.4 * px + halfT * 0.85, halfL - 2 * px);
    ctx.bezierCurveTo(
      5.8 * px + halfT, halfL - 13 * px,
      halfT + 1.5 * px, halfL - 23 * px,
      halfT, yMid + 4 * px
    );
    ctx.closePath();
    fillAndStrokeWithHalo(ctx, stroke, fill, lw);

    for (let i = 0; i < shaftHoles; i++) {
      const t = shaftHoles > 1 ? i / (shaftHoles - 1) : 0.5;
      const cy = yTop + (yMid - yTop) * t;
      const sc = screws.find((s) => s.id === `pa_s${i}`);
      if (sc && !sc.active) {
        ctx.fillStyle = 'rgba(2, 6, 14, 0.9)';
        ctx.fillRect(-halfT * 0.85, cy - 1.4 * px, thick * 0.85, 2.8 * px);
      }
    }
    renderAdvancedScrews(ctx, px, item, lw, opts);
    return;
  }

  // --- 6D. PERONÉ DISTAL ANATÓMICA (2.7 / 3.5 mm) ---
  const yTop = -halfL + 9 * px;
  const yMid = halfL - 34 * px;

  if (!isProfile) {
    // AP: de canto sobre cortical lateral del peroné (+x)
    const thick = 2.7 * ws * px;
    const halfT = thick / 2;
    const notchD = thick * 0.42;

    ctx.beginPath();
    ctx.moveTo(halfT, -halfL + 4 * px);
    ctx.quadraticCurveTo(0, -halfL - 2 * px, -halfT, -halfL + 4 * px);
    if (isLowProfile) {
      drawLcDcpSideEdge(ctx, -halfT, yTop, yMid + 3 * px, shaftHoles, notchD, 1, px);
    } else {
      ctx.lineTo(-halfT, yMid + 3 * px);
    }
    ctx.bezierCurveTo(
      -halfT + 1.5 * px, halfL - 24 * px,
      5.2 * px - halfT, halfL - 13 * px,
      5.2 * px - halfT * 0.85, halfL - 2 * px
    );
    ctx.quadraticCurveTo(5.4 * px, halfL + 2 * px, 5.6 * px + halfT * 0.85, halfL - 2.5 * px);
    ctx.bezierCurveTo(
      5.8 * px + halfT, halfL - 13 * px,
      halfT + 1.5 * px, halfL - 25 * px,
      halfT, yMid + 3 * px
    );
    ctx.closePath();
    fillAndStrokeWithHalo(ctx, stroke, fill, lw);

    for (let i = 0; i < shaftHoles; i++) {
      const t = shaftHoles > 1 ? i / (shaftHoles - 1) : 0.5;
      const cy = yTop + (yMid - yTop) * t;
      const sc = screws.find((s) => s.id === `pa_s${i}`);
      if (sc && !sc.active) {
        ctx.fillStyle = 'rgba(2, 6, 14, 0.9)';
        ctx.fillRect(-halfT * 0.85, cy - 1.2 * px, thick * 0.85, 2.4 * px);
      }
    }
    renderAdvancedScrews(ctx, px, item, lw, opts);
    return;
  }

  // Lateral: silueta anatómica de bajo perfil sobre cara lateral del peroné
  const sw = 4.2 * ws * px;
  const hw = 7.4 * ws * px;
  ctx.beginPath();
  ctx.moveTo(-sw * 0.72, -halfL + 4 * px);
  ctx.quadraticCurveTo(0, -halfL - 2 * px, sw * 0.72, -halfL + 4 * px);
  ctx.lineTo(sw, halfL - 30 * px);
  ctx.bezierCurveTo(sw + 1 * px, halfL - 22 * px, hw, halfL - 19 * px, hw, halfL - 12 * px);
  ctx.quadraticCurveTo(hw * 0.6, halfL + 1 * px, 0, halfL + 2 * px);
  ctx.quadraticCurveTo(-hw * 0.6, halfL + 1 * px, -hw, halfL - 12 * px);
  ctx.bezierCurveTo(-hw, halfL - 19 * px, -sw - 1 * px, halfL - 22 * px, -sw, halfL - 30 * px);
  ctx.closePath();
  fillAndStrokeWithHalo(ctx, stroke, fill, lw);

  for (let i = 0; i < shaftHoles; i++) {
    const t = shaftHoles > 1 ? i / (shaftHoles - 1) : 0.5;
    const cy = yTop + (yMid - yTop) * t;
    const sc = screws.find((s) => s.id === `pa_s${i}`);
    drawCombiHolePx(ctx, 0, cy, 1.55 * px, 2.35 * px, 0, stroke, sc, showAxial);
  }
  const distFace = [
    { x: 0, y: halfL - 24 * px },
    { x: -3.2 * px, y: halfL - 15 * px },
    { x: 3.2 * px, y: halfL - 15 * px },
    { x: 0, y: halfL - 6 * px }
  ];
  distFace.forEach((pt, i) => {
    const sc = screws.find((s) => s.id === `pa_d${i}`);
    drawCombiHolePx(ctx, pt.x, pt.y, 1.55 * px, 1.55 * px, 0, stroke, sc, showAxial);
  });
  renderAdvancedScrews(ctx, px, item, lw, opts);
}

/* ============================================================
   7. CLAVO FEMORAL RETRÓGRADO (AP Y LATERAL CON ARCO ANTERIOR)
   ============================================================ */
function drawRetrogradeFemurNail(ctx, px, item, stroke, fill, lw, opts) {
  const isProfile = item.viewMode === 'profile';
  const len = Number(item.lengthMm || 240) * Number(item.lengthScale || 1) * px;
  const halfL = len / 2;
  const dia = Number(item.diameterMm || 11) * Number(item.widthScale || 1) * px;
  const rProx = Math.max(dia * 0.46, 3.8 * px);
  const rDist = Math.max(dia * 0.56, 5.2 * px);

  ctx.beginPath();
  if (isProfile) {
    // Lateral: arco anterior fisiológico + ligera curva distal hacia escotadura intercondílea
    const bowAnt = -5.5 * px;
    const distShift = 3.5 * px;
    ctx.moveTo(-1.4 * px - rProx, -halfL + rProx * 1.4);
    ctx.quadraticCurveTo(-1.4 * px, -halfL - rProx * 0.6, -1.4 * px + rProx, -halfL + rProx * 1.4);
    ctx.bezierCurveTo(
      bowAnt + rProx, -halfL * 0.25,
      bowAnt + rDist * 0.9, halfL * 0.35,
      distShift + rDist, halfL - 3 * px
    );
    ctx.lineTo(distShift + rDist * 0.85, halfL);
    ctx.lineTo(distShift - rDist * 0.85, halfL);
    ctx.lineTo(distShift - rDist, halfL - 3 * px);
    ctx.bezierCurveTo(
      bowAnt - rDist * 0.9, halfL * 0.35,
      bowAnt - rProx, -halfL * 0.25,
      -1.4 * px - rProx, -halfL + rProx * 1.4
    );
  } else {
    // AP: cuerpo recto con punta proximal roma y extremo distal condilar ligeramente ensanchado
    const yFlare = halfL - 54 * px;
    ctx.moveTo(-rProx, -halfL + rProx * 1.4);
    ctx.quadraticCurveTo(0, -halfL - rProx * 0.6, rProx, -halfL + rProx * 1.4);
    ctx.lineTo(rProx, yFlare);
    ctx.lineTo(rDist, halfL - 3 * px);
    ctx.lineTo(rDist * 0.85, halfL);
    ctx.lineTo(-rDist * 0.85, halfL);
    ctx.lineTo(-rDist, halfL - 3 * px);
    ctx.lineTo(-rProx, yFlare);
  }
  ctx.closePath();
  fillAndStrokeWithHalo(ctx, stroke, fill, lw);

  // Tapón / rosca distal de inserción intercondílea
  ctx.save();
  const capX = isProfile ? 3.5 * px : 0;
  ctx.beginPath();
  ctx.moveTo(capX - rDist * 0.72, halfL - 5 * px);
  ctx.lineTo(capX + rDist * 0.72, halfL - 5 * px);
  ctx.strokeStyle = hexToRgba(stroke, 0.85);
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.restore();

  const layout = getAdvancedScrewsLayoutLocalMm(item);
  layout.forEach((entry) => {
    if (item.showScrews === false || !entry.screw.active) {
      const cy = entry.origin.y * px;
      const cx = entry.visibleLongitudinal ? (isProfile ? 0 : 0) : entry.origin.x * px;
      ctx.beginPath();
      ctx.arc(cx, cy, 2.0 * px, 0, Math.PI * 2);
      ctx.fillStyle = '#030712';
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }
  });

  renderAdvancedScrews(ctx, px, item, lw, opts);
}

/* ============================================================
   8. PLACA ANATÓMICA DE OLÉCRANON (GANCHO + TORNILLO HOME-RUN)
   ============================================================ */
function drawOlecranonPlate(ctx, px, item, stroke, fill, lw, opts) {
  const isProfile = item.viewMode === 'profile'; // front = Lateral, profile = AP (Dorsal)
  const isLowProfile = item.lowProfile !== false;
  const holes = Number(item.holes || 7);
  const shaftHoles = Math.max(2, holes - 3);
  const len = (46 + shaftHoles * 14) * Number(item.lengthScale || 1) * px;
  const halfL = len / 2;
  const ws = Number(item.widthScale || 1);
  const screws = getResolvedScrews(item);
  const showAxial = item.showScrews !== false;
  const yTop = -halfL + 42 * px;
  const yBot = halfL - 10 * px;

  if (!isProfile) {
    // LATERAL (PERFIL): gancho proximal abrazando el vértice del olécranon + cresta dorsal cubital
    const thick = 3.3 * ws * px;
    const halfT = thick / 2;
    const notchD = thick * 0.42;

    ctx.beginPath();
    // Punta anterior del gancho proximal sobre el olécranon
    ctx.moveTo(-17.5 * px, -halfL + 11 * px);
    ctx.quadraticCurveTo(-17 * px, -halfL + 1 * px, -6.5 * px, -halfL + 1.5 * px);
    ctx.bezierCurveTo(
      2.5 * px, -halfL + 2 * px,
      halfT + 1.2 * px, -halfL + 14 * px,
      halfT, -halfL + 34 * px
    );
    ctx.lineTo(halfT, halfL - 5 * px);
    ctx.quadraticCurveTo(0, halfL + 2 * px, -halfT, halfL - 5 * px);

    if (isLowProfile && shaftHoles >= 2) {
      // Muescas LC-DCP en cara volar (-x) ascendiendo hacia proximal
      const step = (yBot - yTop) / (shaftHoles - 1);
      const footHalf = Math.min(2.4 * px, step * 0.24);
      for (let i = shaftHoles - 1; i >= 1; i--) {
        const yLow = yTop + step * i - footHalf;
        const yHigh = yTop + step * (i - 1) + footHalf;
        ctx.lineTo(-halfT, yLow);
        if (yLow > yHigh + 1) {
          const span = yLow - yHigh;
          ctx.bezierCurveTo(
            -halfT + notchD, yLow - span * 0.18,
            -halfT + notchD, yHigh + span * 0.18,
            -halfT, yHigh
          );
        }
      }
    }

    ctx.lineTo(-halfT, -halfL + 32 * px);
    ctx.bezierCurveTo(
      -halfT - 0.5 * px, -halfL + 16 * px,
      -5 * px, -halfL + 6 * px,
      -10 * px, -halfL + 6.5 * px
    );
    ctx.quadraticCurveTo(-14.5 * px, -halfL + 7.5 * px, -15 * px, -halfL + 12.5 * px);
    ctx.closePath();
    fillAndStrokeWithHalo(ctx, stroke, fill, lw);

    for (let i = 0; i < shaftHoles; i++) {
      const t = shaftHoles > 1 ? i / (shaftHoles - 1) : 0.5;
      const cy = yTop + (yBot - yTop) * t;
      const sc = screws.find((s) => s.id === `ol_s${i}`);
      if (sc && !sc.active) {
        ctx.fillStyle = 'rgba(2, 6, 14, 0.9)';
        ctx.fillRect(-halfT * 0.85, cy - 1.3 * px, thick * 0.85, 2.6 * px);
      }
    }

    renderAdvancedScrews(ctx, px, item, lw, opts);
    return;
  }

  // AP (DORSAL): vista posterior/dorsal de la placa sobre el olécranon y cresta cubital
  const sw = 4.6 * ws * px;
  const hw = 8.4 * ws * px;
  ctx.beginPath();
  ctx.moveTo(-hw * 0.45, -halfL + 3 * px);
  ctx.quadraticCurveTo(0, -halfL - 2 * px, hw * 0.45, -halfL + 3 * px);
  ctx.bezierCurveTo(hw, -halfL + 11 * px, hw, -halfL + 26 * px, sw, -halfL + 36 * px);
  ctx.lineTo(sw, halfL - 5 * px);
  ctx.quadraticCurveTo(0, halfL + 2.5 * px, -sw, halfL - 5 * px);
  ctx.lineTo(-sw, -halfL + 36 * px);
  ctx.bezierCurveTo(-hw, -halfL + 26 * px, -hw, -halfL + 11 * px, -hw * 0.45, -halfL + 3 * px);
  ctx.closePath();
  fillAndStrokeWithHalo(ctx, stroke, fill, lw);

  const scP0 = screws.find((s) => s.id === 'ol_p0');
  const scP1 = screws.find((s) => s.id === 'ol_p1');
  drawCombiHolePx(ctx, -3.8 * px, -halfL + 18 * px, 1.7 * px, 1.7 * px, 0, stroke, scP0, showAxial);
  drawCombiHolePx(ctx, 3.8 * px, -halfL + 27 * px, 1.7 * px, 1.7 * px, 0, stroke, scP1, showAxial);

  for (let i = 0; i < shaftHoles; i++) {
    const t = shaftHoles > 1 ? i / (shaftHoles - 1) : 0.5;
    const cy = yTop + (yBot - yTop) * t;
    const sc = screws.find((s) => s.id === `ol_s${i}`);
    drawCombiHolePx(ctx, 0, cy, 1.65 * px, 2.55 * px, 0, stroke, sc, showAxial);
  }

  // Tornillo Home-Run visible longitudinalmente bajando por el canal cubital incluso en AP
  renderAdvancedScrews(ctx, px, item, lw, opts);
}

/* ============================================================
   9. TORNILLO CANULADO c/ ARANDELA Y HERBERT (SIN CABEZA)
   ============================================================ */
function drawCannulatedHerbertScrew(ctx, px, item, stroke, fill, lw) {
  const isAxial = item.viewMode === 'profile';
  const variant = item.variant || 'cannulated_washer';
  const dia = Number(item.diameterMm || (variant === 'herbert_headless' ? 3.0 : 6.5)) * Number(item.widthScale || 1) * px;
  const len = Number(item.lengthMm || (variant === 'herbert_headless' ? 28 : 75)) * Number(item.lengthScale || 1) * px;
  const halfL = len / 2;

  if (isAxial) {
    const rHead = Math.max(4.5, dia * (variant === 'herbert_headless' ? 0.65 : 0.85));
    if (variant === 'cannulated_washer') {
      ctx.beginPath();
      ctx.arc(0, 0, rHead * 1.48, 0, Math.PI * 2);
      fillAndStrokeWithHalo(ctx, stroke, hexToRgba(stroke, 0.16), lw * 0.9);
    }
    drawAxialScrewHead(ctx, 0, 0, rHead, stroke, variant === 'herbert_headless');
    // Orificio central de canulación
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(1.8, rHead * 0.28), 0, Math.PI * 2);
    ctx.fillStyle = '#02060e';
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    return;
  }

  if (variant === 'herbert_headless') {
    // Tornillo de compresión sin cabeza (doble rosca diferencial + cintura lisa + canulación)
    const rCore = Math.max(1.6, dia * 0.34);
    const rTrail = Math.max(2.6, dia * 0.58);
    const rLead = Math.max(2.2, dia * 0.5);
    const yTop = -halfL;
    const yBot = halfL;
    const trailEnd = yTop + len * 0.28;
    const leadStart = yBot - len * 0.36;
    const tipStart = yBot - Math.min(len * 0.12, Math.max(4, dia * 0.8));

    const drawThreadSection = (y1, y2, rOut, pitch) => {
      ctx.beginPath();
      ctx.moveTo(-rCore, y1);
      let y = y1;
      while (y + pitch <= y2) {
        ctx.lineTo(-rOut, y + pitch * 0.35);
        ctx.lineTo(-rCore, y + pitch * 0.82);
        y += pitch;
      }
      ctx.lineTo(-rCore, y2);
      ctx.lineTo(rCore, y2);
      while (y - pitch >= y1 - 0.05) {
        const prev = y - pitch;
        ctx.lineTo(rCore, prev + pitch * 0.82);
        ctx.lineTo(rOut, prev + pitch * 0.35);
        y = prev;
      }
      ctx.lineTo(rCore, y1);
      ctx.closePath();
      fillAndStrokeWithHalo(ctx, stroke, fill, lw * 0.9);
    };

    // Cuerpo liso central + punta roma
    ctx.beginPath();
    ctx.moveTo(-rCore, yTop);
    ctx.lineTo(rCore, yTop);
    ctx.lineTo(rCore, tipStart);
    ctx.lineTo(0, yBot);
    ctx.lineTo(-rCore, tipStart);
    ctx.closePath();
    fillAndStrokeWithHalo(ctx, stroke, fill, lw * 0.9);

    drawThreadSection(yTop + 1.5, trailEnd, rTrail, Math.max(2.6, dia * 0.42));
    drawThreadSection(leadStart, tipStart, rLead, Math.max(2.2, dia * 0.34));

    // Canal central canulado (guía Kirschner)
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, yTop + 1);
    ctx.lineTo(0, yBot - 1);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
    ctx.lineWidth = Math.max(1.0, dia * 0.14);
    ctx.setLineDash([4, 3]);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Tornillo canulado con arandela y rosca parcial esponjosa
  const yTop = -halfL;
  const yBot = halfL;
  const washerY = yTop + Math.max(4.5, dia * 0.78);
  const washerW = dia * 2.15;
  const washerH = Math.max(2.2, dia * 0.34);

  // Arandela radiopaca
  ctx.beginPath();
  ctx.rect(-washerW / 2, washerY, washerW, washerH);
  fillAndStrokeWithHalo(ctx, '#e2e8f0', hexToRgba('#e2e8f0', 0.35), lw * 0.85);

  drawAdvThreadedScrew(ctx, 0, yTop, 0, yBot, dia, {
    stroke,
    lockType: 'cortical',
    lineWidth: lw,
    partialThread: true
  });

  // Canal de canulación central (línea discontinua cian)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, yTop + 1.5);
  ctx.lineTo(0, yBot - 2);
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
  ctx.lineWidth = Math.max(1.1, dia * 0.14);
  ctx.setLineDash([4, 3]);
  ctx.stroke();
  ctx.restore();
}

/* ============================================================
   10. CERCLAJE / CABLE METÁLICO (CON GRAPA CRIMP O TORSIÓN)
   ============================================================ */
function drawSingleCerclageBandPx(ctx, cy, halfW, variant, stroke, fill, lw, px) {
  const curveDrop = Math.min(5.5 * px, halfW * 0.22);

  // Cara posterior (discontinua sutil)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-halfW, cy);
  ctx.quadraticCurveTo(0, cy - curveDrop, halfW, cy);
  ctx.strokeStyle = hexToRgba(stroke, 0.42);
  ctx.lineWidth = Math.max(1.3, lw * 0.78);
  ctx.setLineDash([4, 3]);
  ctx.stroke();
  ctx.restore();

  // Cara anterior (cable trenzado / alambre con halo)
  ctx.beginPath();
  ctx.moveTo(-halfW, cy);
  ctx.quadraticCurveTo(0, cy + curveDrop, halfW, cy);
  strokeLineWithHalo(ctx, stroke, Math.max(2.0, lw * 1.15));

  if (variant === 'cable_crimp') {
    // Grapa/manguito de bloqueo lateral (Crimp)
    const cw = Math.max(5.5, 4.8 * px);
    const ch = Math.max(4.4, 3.6 * px);
    ctx.beginPath();
    ctx.rect(halfW - cw * 0.45, cy - ch / 2, cw, ch);
    fillAndStrokeWithHalo(ctx, stroke, fill, lw * 0.9);
  } else {
    // Torsión de alambre clásico (pigtail)
    const tx = halfW + 1.5 * px;
    ctx.beginPath();
    ctx.moveTo(tx, cy - 1.2 * px);
    ctx.lineTo(tx + 7 * px, cy - 3.2 * px);
    ctx.moveTo(tx, cy + 1.2 * px);
    ctx.lineTo(tx + 6.5 * px, cy - 0.5 * px);
    strokeLineWithHalo(ctx, stroke, Math.max(1.6, lw * 0.85));
  }
}

function drawCerclageCable(ctx, px, item, stroke, fill, lw) {
  const isAxial = item.viewMode === 'profile';
  const variant = item.variant || 'cable_crimp';
  const count = clamp(Number(item.cableCount || 2), 1, 3);
  const halfW = (Number(item.widthMm || 34) * Number(item.widthScale || 1) * px) / 2;
  const spacing = Number(item.spacingMm || 18) * Number(item.lengthScale || 1) * px;

  if (isAxial) {
    ctx.beginPath();
    ctx.arc(0, 0, halfW, 0, Math.PI * 2);
    strokeLineWithHalo(ctx, stroke, Math.max(2.1, lw * 1.15));
    if (variant === 'cable_crimp') {
      const cw = Math.max(5.5, 4.8 * px);
      const ch = Math.max(4.4, 3.6 * px);
      ctx.beginPath();
      ctx.rect(halfW - cw * 0.4, -ch / 2, cw, ch);
      fillAndStrokeWithHalo(ctx, stroke, fill, lw * 0.9);
    } else {
      ctx.beginPath();
      ctx.moveTo(halfW, -1.5 * px);
      ctx.lineTo(halfW + 7 * px, -3.5 * px);
      ctx.moveTo(halfW, 1.5 * px);
      ctx.lineTo(halfW + 6.5 * px, 0);
      strokeLineWithHalo(ctx, stroke, Math.max(1.6, lw * 0.85));
    }
    return;
  }

  const startY = -((count - 1) * spacing) / 2;
  for (let i = 0; i < count; i++) {
    drawSingleCerclageBandPx(ctx, startY + i * spacing, halfW, variant, stroke, fill, lw, px);
  }
}

/* ============================================================
   11. PLACA DORSAL DE RADIO DISTAL (2.4 MM BAJO PERFIL)
   ============================================================ */
function drawDorsalRadiusPlate(ctx, px, item, stroke, fill, lw, opts) {
  const dSpec = getDorsalRadiusVariantSpec(item.dorsalVariant || 'dorsal_intermediate');
  const isProfile = item.viewMode === 'profile';
  const isLowProfile = item.lowProfile !== false;
  const holes = Number(item.holes || dSpec.defaultHoles);
  const shaftHoles = Math.max(2, holes - dSpec.distalCount);
  const len = (dSpec.baseHeadMm + shaftHoles * dSpec.pitchMm) * Number(item.lengthScale || 1) * px;
  const halfL = len / 2;
  const ws = Number(item.widthScale || 1);
  const screws = getResolvedScrews(item);
  const showAxial = item.showScrews !== false;
  const yStart = -halfL + 22 * px;
  const yEnd = halfL - 7 * px;

  if (isProfile) {
    // Lateral: perfil ultrafino dorsal (2.0 mm) con curvatura distal dorsal
    const thick = 2.4 * ws * px;
    const halfT = thick / 2;
    const notchD = thick * 0.42;

    ctx.beginPath();
    ctx.moveTo(-2.5 * px - halfT, -halfL + 3 * px);
    ctx.quadraticCurveTo(-2 * px, -halfL - 1.5 * px, -1.5 * px + halfT, -halfL + 3 * px);
    ctx.quadraticCurveTo(halfT + 0.5 * px, -halfL + 13 * px, halfT, yStart - 2 * px);
    ctx.lineTo(halfT, halfL - 4 * px);
    ctx.quadraticCurveTo(0, halfL + 1.5 * px, -halfT, halfL - 4 * px);
    if (isLowProfile && shaftHoles >= 2) {
      const step = (yEnd - yStart) / (shaftHoles - 1);
      const footHalf = Math.min(2.0 * px, step * 0.24);
      for (let i = shaftHoles - 1; i >= 1; i--) {
        const yLow = yStart + step * i - footHalf;
        const yHigh = yStart + step * (i - 1) + footHalf;
        ctx.lineTo(-halfT, yLow);
        if (yLow > yHigh + 1) {
          const span = yLow - yHigh;
          ctx.bezierCurveTo(-halfT + notchD, yLow - span * 0.18, -halfT + notchD, yHigh + span * 0.18, -halfT, yHigh);
        }
      }
    }
    ctx.lineTo(-halfT, yStart - 2 * px);
    ctx.quadraticCurveTo(-halfT - 1.5 * px, -halfL + 12 * px, -2.5 * px - halfT, -halfL + 3 * px);
    ctx.closePath();
    fillAndStrokeWithHalo(ctx, stroke, fill, lw);

    renderAdvancedScrews(ctx, px, item, lw, opts);
    return;
  }

  // AP (Dorsal): placa en T (intermedia) o estiloides estrecha (radial)
  const sw = (dSpec.id === 'dorsal_radial' ? 3.4 : 4.0) * ws * px;
  const hw = (dSpec.id === 'dorsal_radial' ? 6.2 : 9.4) * ws * px;

  ctx.beginPath();
  ctx.moveTo(-hw + 2 * px, -halfL + 3 * px);
  ctx.quadraticCurveTo(0, -halfL - 1.5 * px, hw - 2 * px, -halfL + 3 * px);
  ctx.quadraticCurveTo(hw + 1 * px, -halfL + 8 * px, hw - 1.5 * px, -halfL + 13 * px);
  ctx.quadraticCurveTo(sw + 1 * px, -halfL + 17 * px, sw, -halfL + 22 * px);
  ctx.lineTo(sw, halfL - 4 * px);
  ctx.quadraticCurveTo(0, halfL + 2 * px, -sw, halfL - 4 * px);
  ctx.lineTo(-sw, -halfL + 22 * px);
  ctx.quadraticCurveTo(-sw - 1 * px, -halfL + 17 * px, -hw + 1.5 * px, -halfL + 13 * px);
  ctx.quadraticCurveTo(-hw - 1 * px, -halfL + 8 * px, -hw + 2 * px, -halfL + 3 * px);
  ctx.closePath();
  fillAndStrokeWithHalo(ctx, stroke, fill, lw);

  const distXs = dSpec.distalCount === 2 ? [-3.4 * px, 3.4 * px] : [-5.5 * px, 0, 5.5 * px];
  distXs.forEach((dx, i) => {
    const sc = screws.find((s) => s.id === `dr_d${i}`);
    drawCombiHolePx(ctx, dx, -halfL + 7.5 * px, 1.45 * px, 1.45 * px, 0, stroke, sc, showAxial);
  });
  for (let i = 0; i < shaftHoles; i++) {
    const t = shaftHoles > 1 ? i / (shaftHoles - 1) : 0.5;
    const cy = yStart + (yEnd - yStart) * t;
    const sc = screws.find((s) => s.id === `dr_s${i}`);
    drawCombiHolePx(ctx, 0, cy, 1.45 * px, 2.2 * px, 0, stroke, sc, showAxial);
  }
  renderAdvancedScrews(ctx, px, item, lw, opts);
}

/* ============================================================
   12. PLACA PERIPROTÉSICA DE FÉMUR (4.5 MM + CABLES CERCLAJE)
   ============================================================ */
function drawPeriprostheticFemurPlate(ctx, px, item, stroke, fill, lw, opts) {
  const ppSpec = getPeriprostheticVariantSpec(item.periprostheticVariant || 'proximal_hook_cable');
  const isProfile = item.viewMode === 'profile';
  const isLowProfile = item.lowProfile !== false;
  const holes = Number(item.holes || ppSpec.defaultHoles);
  const len = (36 + holes * ppSpec.pitchMm) * Number(item.lengthScale || 1) * px;
  const halfL = len / 2;
  const ws = Number(item.widthScale || 1);
  const screws = getResolvedScrews(item);
  const showAxial = item.showScrews !== false;
  const cableCount = clamp(Number(item.cableCount ?? 2), 0, 4);

  // 1. Cables de cerclaje integrados alrededor de la diáfisis femoral (zona proximal/media)
  if (cableCount > 0) {
    const cStart = -halfL + len * 0.16;
    const cEnd = -halfL + len * 0.52;
    const cableSpanW = (isProfile ? 17 : 34) * ws * px;
    const cableXCenter = isProfile ? 0 : cableSpanW * 0.45;
    for (let i = 0; i < cableCount; i++) {
      const t = cableCount > 1 ? i / (cableCount - 1) : 0.5;
      const cy = cStart + (cEnd - cStart) * t;
      ctx.save();
      ctx.translate(cableXCenter, 0);
      drawSingleCerclageBandPx(ctx, cy, cableSpanW * 0.52, 'cable_crimp', '#ffee00', hexToRgba('#ffee00', 0.25), lw * 0.9, px);
      ctx.restore();
    }
  }

  if (!isProfile) {
    // AP: placa ancha lateral de canto (+ gancho/curva trocantérica proximal si aplica)
    const thick = 4.8 * ws * px;
    const halfT = thick / 2;
    const notchD = thick * 0.4;
    const ySplit = -halfL + len * 0.42;
    const yBot = halfL - 14 * px;
    const proxOff = ppSpec.id === 'proximal_hook_cable' ? -4.5 * px : 0;

    ctx.beginPath();
    ctx.moveTo(proxOff - halfT, -halfL + 6 * px);
    ctx.quadraticCurveTo(proxOff, -halfL - 2 * px, proxOff + halfT, -halfL + 6 * px);
    ctx.quadraticCurveTo(halfT + proxOff * 0.35, -halfL + len * 0.22, halfT, ySplit);
    if (isLowProfile) {
      drawLcDcpSideEdge(ctx, halfT, ySplit + 10 * px, yBot, Math.max(2, holes - 4), notchD, -1, px);
    } else {
      ctx.lineTo(halfT, yBot);
    }
    ctx.lineTo(halfT, halfL - 6 * px);
    ctx.quadraticCurveTo(0, halfL + 3 * px, -halfT, halfL - 6 * px);
    ctx.lineTo(-halfT, ySplit);
    ctx.quadraticCurveTo(-halfT + proxOff * 0.35, -halfL + len * 0.22, proxOff - halfT, -halfL + 6 * px);
    ctx.closePath();
    fillAndStrokeWithHalo(ctx, stroke, fill, lw);

    renderAdvancedScrews(ctx, px, item, lw, opts);
    return;
  }

  // Lateral: placa ancha 4.5 mm de frente con cabeza proximal trocantérica y combi-holes
  const sw = 7.4 * ws * px;
  const hw = (ppSpec.id === 'proximal_hook_cable' ? 11.5 : 8.2) * ws * px;
  const yTop = -halfL + 16 * px;
  const ySplit = -halfL + len * 0.42;
  const yBot = halfL - 14 * px;

  ctx.beginPath();
  ctx.moveTo(-hw * 0.72, -halfL + 7 * px);
  ctx.quadraticCurveTo(0, -halfL - 3 * px, hw * 0.72, -halfL + 7 * px);
  ctx.quadraticCurveTo(hw, -halfL + 28 * px, sw, ySplit - 12 * px);
  ctx.lineTo(sw, halfL - 8 * px);
  ctx.quadraticCurveTo(0, halfL + 3.5 * px, -sw, halfL - 8 * px);
  ctx.lineTo(-sw, ySplit - 12 * px);
  ctx.quadraticCurveTo(-hw, -halfL + 28 * px, -hw * 0.72, -halfL + 7 * px);
  ctx.closePath();
  fillAndStrokeWithHalo(ctx, stroke, fill, lw);

  const proxCount = Math.min(ppSpec.proxCount, Math.max(2, Math.floor(holes * 0.4)));
  const distCount = Math.max(2, holes - proxCount);
  for (let i = 0; i < proxCount; i++) {
    const t = proxCount > 1 ? i / (proxCount - 1) : 0.5;
    const cy = yTop + (ySplit - yTop) * t;
    const sc = screws.find((s) => s.id === `pp_p${i}`);
    drawCombiHolePx(ctx, 0, cy, 2.2 * px, 3.1 * px, 0, stroke, sc, showAxial);
  }
  for (let i = 0; i < distCount; i++) {
    const t = distCount > 1 ? i / (distCount - 1) : 0.5;
    const cy = ySplit + 14 * px + (yBot - (ySplit + 14 * px)) * t;
    const sc = screws.find((s) => s.id === `pp_d${i}`);
    drawCombiHolePx(ctx, 0, cy, 2.2 * px, 3.1 * px, 0, stroke, sc, showAxial);
  }
  renderAdvancedScrews(ctx, px, item, lw, opts);
}

/* ============================================================
   13. PLACA PLATILLO TIBIAL MEDIAL / POSTEROMEDIAL (3.5 MM)
   ============================================================ */
function drawTibialPlateauMedialPlate(ctx, px, item, stroke, fill, lw, opts) {
  const tpSpec = getTibialPlateauVariantSpec(item.plateauVariant || 'medial_rafting');
  const isProfile = item.viewMode === 'profile';
  const isLowProfile = item.lowProfile !== false;
  const holes = Number(item.holes || tpSpec.defaultHoles);
  const shaftHoles = Math.max(2, holes - tpSpec.proxCount);
  const len = (tpSpec.baseHeadMm + shaftHoles * tpSpec.pitchMm) * Number(item.lengthScale || 1) * px;
  const halfL = len / 2;
  const ws = Number(item.widthScale || 1);
  const screws = getResolvedScrews(item);
  const showAxial = item.showScrews !== false;
  const isPM = tpSpec.id === 'posteromedial_buttress';
  const showSide = isPM ? isProfile : !isProfile;
  const yShaftTop = -halfL + 38 * px;
  const yShaftBot = halfL - 10 * px;

  if (showSide) {
    // Vista de perfil anatómico (AP para medial, Lateral para posteromedial)
    const thick = 3.5 * ws * px;
    const halfT = thick / 2;
    const notchD = thick * 0.42;
    const flareX = isPM ? 6.2 * px : -8.0 * px;
    const boneSide = isPM ? -1 : 1;

    ctx.beginPath();
    ctx.moveTo(flareX - halfT * 0.85, -halfL + 4 * px);
    ctx.quadraticCurveTo(flareX, -halfL - 2 * px, flareX + halfT * 0.85, -halfL + 4 * px);
    ctx.bezierCurveTo(
      flareX * 0.72 + halfT, -halfL + 18 * px,
      halfT, -halfL + 28 * px,
      halfT, yShaftTop
    );
    if (isLowProfile && boneSide === 1) {
      drawLcDcpSideEdge(ctx, halfT, yShaftTop, yShaftBot, shaftHoles, notchD, -1, px);
    } else {
      ctx.lineTo(halfT, yShaftBot);
    }
    ctx.lineTo(halfT, halfL - 5 * px);
    ctx.quadraticCurveTo(0, halfL + 2.5 * px, -halfT, halfL - 5 * px);
    if (isLowProfile && boneSide === -1 && shaftHoles >= 2) {
      const step = (yShaftBot - yShaftTop) / (shaftHoles - 1);
      const footHalf = Math.min(2.4 * px, step * 0.24);
      for (let i = shaftHoles - 1; i >= 1; i--) {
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
    ctx.bezierCurveTo(
      -halfT, -halfL + 28 * px,
      flareX * 0.72 - halfT, -halfL + 18 * px,
      flareX - halfT * 0.85, -halfL + 4 * px
    );
    ctx.closePath();
    fillAndStrokeWithHalo(ctx, stroke, fill, lw);

    renderAdvancedScrews(ctx, px, item, lw, opts);
    return;
  }

  // Vista de frente (silueta en T anatómica sobre cóndilo medial / posteromedial)
  const sw = 5.0 * ws * px;
  const hw = 12.2 * ws * px;
  ctx.beginPath();
  ctx.moveTo(-hw + 3 * px, -halfL + 4 * px);
  ctx.quadraticCurveTo(0, -halfL - 2.5 * px, hw - 3 * px, -halfL + 4 * px);
  ctx.quadraticCurveTo(hw + 1.5 * px, -halfL + 12 * px, hw - 2 * px, -halfL + 20 * px);
  ctx.bezierCurveTo(sw + 3 * px, -halfL + 26 * px, sw, -halfL + 32 * px, sw, yShaftTop);
  ctx.lineTo(sw, halfL - 5 * px);
  ctx.quadraticCurveTo(0, halfL + 2.5 * px, -sw, halfL - 5 * px);
  ctx.lineTo(-sw, yShaftTop);
  ctx.bezierCurveTo(-sw, -halfL + 32 * px, -sw - 3 * px, -halfL + 26 * px, -hw + 2 * px, -halfL + 20 * px);
  ctx.quadraticCurveTo(-hw - 1.5 * px, -halfL + 12 * px, -hw + 3 * px, -halfL + 4 * px);
  ctx.closePath();
  fillAndStrokeWithHalo(ctx, stroke, fill, lw);

  const facePts = [
    { x: -6.5 * px, y: -halfL + 10 * px },
    { x: 0, y: -halfL + 8 * px },
    { x: 6.5 * px, y: -halfL + 10 * px }
  ];
  facePts.forEach((pt, i) => {
    const sc = screws.find((s) => s.id === `tp_p${i}`);
    drawCombiHolePx(ctx, pt.x, pt.y, 1.85 * px, 1.85 * px, 0, stroke, sc, showAxial);
  });
  for (let i = 0; i < shaftHoles; i++) {
    const t = shaftHoles > 1 ? i / (shaftHoles - 1) : 0.5;
    const cy = yShaftTop + (yShaftBot - yShaftTop) * t;
    const sc = screws.find((s) => s.id === `tp_s${i}`);
    drawCombiHolePx(ctx, 0, cy, 1.8 * px, 2.75 * px, 0, stroke, sc, showAxial);
  }
  renderAdvancedScrews(ctx, px, item, lw, opts);
}

/* ============================================================
   14. CLAVOS ELÁSTICOS PEDIÁTRICOS (TEN / NANCY — DOBLE C)
   ============================================================ */
function drawElasticTenNails(ctx, px, item, stroke, fill, lw) {
  const isProfile = item.viewMode === 'profile';
  const len = Number(item.lengthMm || 280) * Number(item.lengthScale || 1) * px;
  const halfL = len / 2;
  const dia = Math.max(2.2, Number(item.diameterMm || 3.0) * px);
  const spread = (Number(item.widthMm || 22) * Number(item.widthScale || 1) * px) / 2;
  const bow = isProfile ? spread * 0.42 : spread;

  const drawSingleTen = (side, col) => {
    const entryX = side * (bow * 1.15);
    const entryY = halfL - 6 * px;
    const apexX = -side * bow;
    const tipX = side * (bow * 0.85);
    const tipY = -halfL + 6 * px;

    ctx.beginPath();
    // Cola distal doblada de inserción
    ctx.moveTo(entryX + side * 6 * px, halfL + 4 * px);
    ctx.lineTo(entryX, entryY);
    // Curva elástica en C opuesta con ápex en el foco diafisario
    ctx.bezierCurveTo(
      entryX * 0.2, halfL * 0.45,
      apexX * 1.18, halfL * 0.12,
      apexX, 0
    );
    ctx.bezierCurveTo(
      apexX * 1.18, -halfL * 0.16,
      tipX * 0.2, -halfL * 0.55,
      tipX, tipY
    );
    // Punta en esquí / palo de hockey metafisaria
    ctx.quadraticCurveTo(tipX + side * 4.5 * px, tipY - 5 * px, tipX + side * 1.5 * px, -halfL);
    strokeLineWithHalo(ctx, col, dia);
  };

  drawSingleTen(-1, stroke);
  drawSingleTen(1, stroke === '#22ff66' ? '#00e5ff' : '#ffee00');
}

/* ============================================================
   15. FIJADOR EXTERNO PUENTE / DELTA TRANSARTICULAR
   ============================================================ */
function drawBridgingExtFixator(ctx, px, item, stroke, fill, lw, opts) {
  const fxSpec = getBridgingFixatorVariantSpec(item.fixatorVariant || 'knee_elbow_bridge');
  const isProfile = item.viewMode === 'profile';
  const len = Number(item.lengthMm || 300) * Number(item.lengthScale || 1) * px;
  const halfL = len / 2;
  const ws = Number(item.widthScale || 1);
  const barW = Math.max(4.5, 6.2 * ws * px);

  if (fxSpec.id === 'ankle_delta') {
    const barX = (isProfile ? -28 : -32) * px;
    const calcY = halfL - 36 * px;
    const foreX = (isProfile ? 14 : -10) * px;
    const foreY = halfL - 8 * px;
    const oppX = isProfile ? 22 * px : 34 * px;

    // Barra vertical tibial principal
    ctx.beginPath();
    ctx.rect(barX - barW / 2, -halfL + 10 * px, barW, len - 42 * px);
    fillAndStrokeWithHalo(ctx, stroke, fill, lw);

    // Segundo puntal formando el marco Delta / triángulo sobre tobillo y calcáneo
    ctx.beginPath();
    ctx.moveTo(barX, -halfL + 72 * px);
    ctx.lineTo(oppX, calcY);
    ctx.lineTo(foreX, foreY);
    ctx.lineTo(barX, calcY);
    strokeLineWithHalo(ctx, stroke, Math.max(3.6, barW * 0.78));

    // Rótulas / clamps en las uniones del marco Delta
    [
      { x: barX, y: -halfL + 26 * px },
      { x: barX, y: -halfL + 66 * px },
      { x: barX, y: calcY },
      { x: oppX, y: calcY },
      { x: foreX, y: foreY }
    ].forEach((c) => {
      ctx.beginPath();
      ctx.arc(c.x, c.y, barW * 0.92, 0, Math.PI * 2);
      fillAndStrokeWithHalo(ctx, '#e2e8f0', 'rgba(15,23,42,0.9)', lw * 0.8);
    });

    renderAdvancedScrews(ctx, px, item, lw, opts);
    return;
  }

  // Puente Articular (Rodilla / Codo): 2 barras de carbono + rótula tubo-tubo central
  const barX = -34 * px;
  const barTopX = barX - 2.5 * px;
  const barBotX = barX + 2.5 * px;

  ctx.beginPath();
  ctx.rect(barTopX - barW / 2, -halfL + 6 * px, barW, halfL + 10 * px);
  fillAndStrokeWithHalo(ctx, stroke, fill, lw);

  ctx.beginPath();
  ctx.rect(barBotX - barW / 2, -16 * px, barW, halfL + 10 * px);
  fillAndStrokeWithHalo(ctx, stroke, fill, lw);

  // Rótula central tubo-tubo (articulación puente)
  ctx.beginPath();
  ctx.rect(barX - barW * 1.15, -10 * px, barW * 2.3, 20 * px);
  fillAndStrokeWithHalo(ctx, '#e2e8f0', 'rgba(15,23,42,0.92)', lw * 0.9);

  // Rótulas pin-barra
  [-halfL + 22 * px, -halfL + 62 * px, halfL - 62 * px, halfL - 22 * px].forEach((py, idx) => {
    const cx = idx < 2 ? barTopX : barBotX;
    ctx.beginPath();
    ctx.arc(cx, py, barW * 0.85, 0, Math.PI * 2);
    fillAndStrokeWithHalo(ctx, '#e2e8f0', 'rgba(15,23,42,0.9)', lw * 0.78);
  });

  renderAdvancedScrews(ctx, px, item, lw, opts);
}

export function describeAdvancedTraumaImplant(item) {
  const spec = ADVANCED_TRAUMA_CATALOG[item?.type];
  if (!spec) return 'Implante';
  const side = item.flipped === -1 ? 'Izq.' : 'Der.';
  const view = getAdvancedViewLabel(item);
  if (isSpecialtyTraumaType(item.type)) {
    return describeSpecialtyTraumaImplant(item, view) || spec.name;
  }
  const isNail =
    item.type === 'nail_humerus' ||
    item.type === 'nail_femur_retrograde' ||
    item.type === 'nail_elastic_ten';
  const noLp =
    item.type === 'tension_band' ||
    item.type === 'screw_cannulated_herbert' ||
    item.type === 'cerclage_cable' ||
    item.type === 'ext_fixator_bridging' ||
    isNail;
  const lpTag = !noLp && item.lowProfile !== false ? ' Bajo Perfil' : '';

  if (item.type === 'tension_band') {
    const v = spec.variants.find((x) => x.id === item.variant)?.label || 'Obenque';
    const wTxt = item.variant === 'patella_k' && item.viewMode !== 'profile' ? ` (ancho ${Math.round(item.widthMm || 22)} mm)` : '';
    return `${spec.name} · ${v}${wTxt} · ${view}`;
  }
  if (item.type === 'screw_cannulated_herbert') {
    const v = item.variant === 'herbert_headless' ? 'Herbert Sin Cabeza' : 'Canulado c/ Arandela';
    return `Tornillo ${v} (${view}) · Ø${item.diameterMm || 6.5} × ${Math.round((item.lengthMm || 75) * (item.lengthScale || 1))} mm`;
  }
  if (item.type === 'cerclage_cable') {
    const v = item.variant === 'wire_twist' ? 'Alambre Cerclaje' : 'Cable + Grapa';
    const cnt = clamp(Number(item.cableCount || 2), 1, 3);
    return `${cnt}× ${v} (${view}) · Ø hueso ~${Math.round((item.widthMm || 34) * (item.widthScale || 1))} mm`;
  }
  if (isNail) {
    const defDia = item.type === 'nail_femur_retrograde' ? 11 : item.type === 'nail_elastic_ten' ? 3.0 : 8;
    const defLen = item.type === 'nail_elastic_ten' ? 280 : 240;
    return `${spec.name} (${side}, ${view}) · Ø${item.diameterMm || defDia} × ${Math.round((item.lengthMm || defLen) * (item.lengthScale || 1))} mm`;
  }
  const screws = Array.isArray(item.screws) ? item.screws : [];
  const active = screws.filter((s) => s.active);
  const scTag = screws.length ? ` · ${active.length}/${screws.length} ${item.type === 'ext_fixator_bridging' ? 'pines' : 'torn.'}` : '';

  if (item.type === 'plate_recon_malleable') {
    const vSpec = getReconVariantSpec(item.reconVariant || 'straight');
    return `Placa Recon. ${vSpec.shortLabel}${lpTag} (${side}, ${view}) · ${item.holes || vSpec.defaultHoles} orif.${scTag}`;
  }
  if (item.type === 'plate_pilon_ankle') {
    const pSpec = getPilonVariantSpec(item.pilonVariant || 'medial_distal_tibia');
    return `Placa ${pSpec.shortLabel}${lpTag} (${side}, ${view}) · ${item.holes || pSpec.defaultHoles} orif.${scTag}`;
  }
  if (item.type === 'plate_dorsal_radius') {
    const dSpec = getDorsalRadiusVariantSpec(item.dorsalVariant || 'dorsal_intermediate');
    return `Placa Radio ${dSpec.shortLabel}${lpTag} (${side}, ${view}) · ${item.holes || dSpec.defaultHoles} orif.${scTag}`;
  }
  if (item.type === 'plate_periprosthetic_femur') {
    const ppSpec = getPeriprostheticVariantSpec(item.periprostheticVariant || 'proximal_hook_cable');
    const cTag = Number(item.cableCount ?? 2) > 0 ? ` + ${item.cableCount ?? 2} cables` : '';
    return `Placa ${ppSpec.shortLabel}${lpTag} (${side}, ${view}) · ${item.holes || ppSpec.defaultHoles} orif.${cTag}${scTag}`;
  }
  if (item.type === 'plate_tibial_plateau_medial') {
    const tpSpec = getTibialPlateauVariantSpec(item.plateauVariant || 'medial_rafting');
    return `Placa ${tpSpec.shortLabel}${lpTag} (${side}, ${view}) · ${item.holes || tpSpec.defaultHoles} orif.${scTag}`;
  }
  if (item.type === 'ext_fixator_bridging') {
    const fxSpec = getBridgingFixatorVariantSpec(item.fixatorVariant || 'knee_elbow_bridge');
    return `Fijador ${fxSpec.shortLabel} (${side}, ${view}) · Pines Ø${item.pinDiameterMm || 5} mm · ${Math.round((item.lengthMm || 300) * (item.lengthScale || 1))} mm${scTag}`;
  }

  return `${spec.name}${lpTag} (${side}, ${view}) · ${item.holes || 8} orif.${scTag}`;
}

export function drawAdvancedTraumaImplant(ctx, engine, calibration, item, opts = {}) {
  const tf = getTransform(engine, calibration, item);
  const handles = getAdvancedTraumaHandlesLocalMm(item);
  const px = tf.pxPerMm;
  const isSel = Boolean(opts.isSelected);
  const isHov = Boolean(opts.isHovered);
  const alpha = typeof item.opacity === 'number' ? item.opacity : 0.86;
  const stroke = item.color || '#00e5ff';
  const fill = hexToRgba(stroke, isSel ? 0.28 : 0.2);
  const lw = (Number(item.lineWidth) || 1.9) + (isSel ? 0.45 : isHov ? 0.25 : 0);

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(tf.origin.x, tf.origin.y);
  ctx.rotate(tf.totalAngleRad);
  ctx.scale(tf.flip, 1);

  switch (item.type) {
    case 'tension_band':
      drawTensionBand(ctx, px, item, stroke, fill, lw);
      break;
    case 'nail_humerus':
      drawHumeralNail(ctx, px, item, stroke, fill, lw, opts);
      break;
    case 'plate_humeral_helical':
      drawHumeralHelicalPlate(ctx, px, item, stroke, fill, lw, opts);
      break;
    case 'plate_humerus_distal_medial':
      drawDistalHumerusPlate(ctx, px, item, stroke, fill, lw, true, opts);
      break;
    case 'plate_humerus_distal_lateral':
      drawDistalHumerusPlate(ctx, px, item, stroke, fill, lw, false, opts);
      break;
    case 'plate_recon_malleable':
      drawMalleableReconPlate(ctx, px, item, stroke, fill, lw, opts);
      break;
    case 'plate_pilon_ankle':
      drawPilonAnklePlate(ctx, px, item, stroke, fill, lw, opts);
      break;
    case 'nail_femur_retrograde':
      drawRetrogradeFemurNail(ctx, px, item, stroke, fill, lw, opts);
      break;
    case 'plate_olecranon':
      drawOlecranonPlate(ctx, px, item, stroke, fill, lw, opts);
      break;
    case 'screw_cannulated_herbert':
      drawCannulatedHerbertScrew(ctx, px, item, stroke, fill, lw);
      break;
    case 'cerclage_cable':
      drawCerclageCable(ctx, px, item, stroke, fill, lw);
      break;
    case 'plate_dorsal_radius':
      drawDorsalRadiusPlate(ctx, px, item, stroke, fill, lw, opts);
      break;
    case 'plate_periprosthetic_femur':
      drawPeriprostheticFemurPlate(ctx, px, item, stroke, fill, lw, opts);
      break;
    case 'plate_tibial_plateau_medial':
      drawTibialPlateauMedialPlate(ctx, px, item, stroke, fill, lw, opts);
      break;
    case 'nail_elastic_ten':
      drawElasticTenNails(ctx, px, item, stroke, fill, lw);
      break;
    case 'ext_fixator_bridging':
      drawBridgingExtFixator(ctx, px, item, stroke, fill, lw, opts);
      break;
    default:
      if (isSpecialtyTraumaType(item.type)) {
        drawSpecialtyTraumaImplant(ctx, px, item, stroke, fill, lw, opts, {
          fillAndStrokeWithHalo,
          strokeLineWithHalo,
          drawAxialScrewHead,
          drawCombiHolePx,
          drawAdvThreadedScrew,
          drawLcDcpSideEdge,
          renderAdvancedScrews
        });
      }
      break;
  }

  if (isSel) {
    drawHandleNode(ctx, handles.rotate.x * px, handles.rotate.y * px, '#fbbf24', '#0f172a', 7);
    if (handles.widthNode) {
      drawHandleNode(ctx, handles.widthNode.x * px, handles.widthNode.y * px, '#34d399', '#0f172a', 6);
    }
    handles.bendNodes.forEach((bn) => {
      drawHandleNode(ctx, bn.x * px, bn.y * px, '#34d399', 'rgba(15,23,42,0.88)', 6.5);
    });
  }

  ctx.restore();
}
