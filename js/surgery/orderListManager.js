/**
 * TraumaPlan — Generador de Solicitud a Casa Comercial (orderListManager.js)
 * Traduce implantes de osteosíntesis (clásicos y avanzados: Húmero, Olécranon,
 * Pilón Tibial/Tobillo, 7 formas de Reconstrucción Maleable y Clavo Retrógrado)
 * y prótesis de Artroplastia Pro a sets completos, desglose de tornillos
 * (Bloqueados vs. Corticales y longitudes), biomaterial, Plan A y Plan B,
 * listos para copiar, enviar por WhatsApp o imprimir en PDF.
 */

import { mapProsthesisToCommercialSet } from '../arthroplasty/arthroplastyPanel.js';
import {
  getReconVariantSpec,
  getPilonVariantSpec,
  getDorsalRadiusVariantSpec,
  getPeriprostheticVariantSpec,
  getTibialPlateauVariantSpec,
  getBridgingFixatorVariantSpec,
  getCorticalButtonVariantSpec,
  getOsteotomyVariantSpec,
  getProxFemurFnsVariantSpec,
  getPatellaMeshVariantSpec,
  getMiniFragVariantSpec,
  getPelvisQuadVariantSpec,
  getPelvicFixatorVariantSpec
} from './advancedTraumaImplants.js';
import { getCurrentLang, translateText } from '../core/i18n.js';

const PLAN_B_CATALOG = [
  { group: 'Trauma · Tornillos y Cerclaje', items: [
    'Caja de Tornillos Canulados 4.0 / 6.5 / 7.3 mm + arandelas + guías',
    'Caja de Tornillos de Compresión Sin Cabeza / Herbert (2.4 / 3.0 / 4.5 mm)',
    'Set de Agujas de Kirschner Lisas y Roscadas (Ø1.2 / 1.4 / 1.6 / 2.0 / 2.5 mm) + motor',
    'Set de Botón Cortical / Suspensión (TightRope Sindesmosis / Dog Bone AC + guías)',
    'Set de Banda de Tensión (agujas K 1.6/2.0 mm + tornillo esponjoso 6.5 mm/arandela + alambre 1.2 mm)',
    'Set de Cerclaje Metálico (cables multifilamento + grapas crimp + tensor / alambre 1.2–1.5 mm)'
  ]},
  { group: 'Trauma · Placas', items: [
    'Set completo Placas LCP 3.5 mm (pequeños fragmentos) + tornillos',
    'Set completo Placas LCP 4.5 mm (grandes fragmentos) + tornillos',
    'Set completo Placas de Reconstrucción Maleables 3.5 mm (Recta, Curva Pelvis R88, En J, En Y, Spring y Sínfisis) + grifas',
    'Set completo Placa Suprapectínea / Lámina Cuadrilátera de Acetábulo (Stoppa 3.5 mm, Der./Izq. + tornillos largos hasta 120 mm)',
    'Set completo Placa Perimetral de Calcáneo Bajo Perfil (2.7 / 3.5 mm)',
    'Set completo Placa Húmero Proximal (PHILOS)',
    'Set completo Placa Helicoidal de Húmero (MIPO 90° Der./Izq.) + tornillos 3.5 mm',
    'Set completo Placas Condilares de Húmero Distal (Medial + Dorsolateral 3.5/2.7 mm)',
    'Set completo Placa Anatómica de Olécranon con Gancho Proximal (3.5/2.7 mm + tornillo Home-Run)',
    'Set completo Placa Volar Radio Distal (DVR ángulo variable)',
    'Set completo Placas Dorsales de Radio Distal (Columna Intermedia / Radial 2.4 mm)',
    'Set completo Sistema DHS (130°–140°) + placa 4.5 mm',
    'Set completo Sistema de Cuello Femoral (FNS 130°) — pernos, antirrotatorios y placas 1–2 orif.',
    'Set completo Placa Bloqueada de Fémur Proximal (PFLCP 4.5 mm) / Sistema DCS 95°',
    'Set completo Placa Periprotésica de Fémur 4.5 mm + cables de cerclaje + tornillos unicorticales/bloqueados',
    'Set completo Placa Condilar / LISS (fémur distal / tibia proximal lateral)',
    'Set completo Placa Platillo Tibial Medial / Posteromedial (3.5 mm + tornillos rafting)',
    'Set completo Placa de Osteotomía HTO / DFO (TomoFix 4.5 mm + separadores de cuña)',
    'Set completo Placa Anatómica de Rótula (Malla / Estrella / Canasta 2.7 mm + tornillos bloqueados)',
    'Set completo Mini-Fragmentos Mano, Pie y Codo 2.0 / 2.4 mm (Cabeza Radial, Lisfranc, Gancho 5º MTC, Metacarpiano y Grapas)',
    'Set completo Placas Pilón Tibial y Tobillo (Medial, Anterolateral/Chaput, Posterior y Peroné Distal 3.5/2.7 mm)'
  ]},
  { group: 'Trauma · Clavos y Fijación Externa', items: [
    'Set completo Clavo Endomedular de Húmero (Ø7–10 mm, todas las longitudes + bloqueos)',
    'Set completo Clavo Cefalomedular corto y largo (Der./Izq.)',
    'Set completo Clavo Endomedular de Fémur Estándar (todos los Ø y longitudes)',
    'Set completo Clavo Femoral Retrógrado (Ø9–13 mm, 160–380 mm + bloqueos condilares y proximales)',
    'Set completo Clavo Endomedular de Tibia (todos los Ø y longitudes)',
    'Set completo Clavo Tibiotalocalcáneo TTC Retropié (Ø10–13 mm, 150–300 mm + bloqueos tibiales, talar y calcáneos PA/ML)',
    'Set completo Clavos Elásticos Pediátricos de Titanio (TEN / Nancy Ø2.0–4.0 mm)',
    'Set de Fijación Externa Monolateral (barras carbono + pines Schanz)',
    'Set de Fijación Externa Transarticular / Marco Delta (puente rodilla/codo/tobillo + pines Schanz/Steinmann)',
    'Set de Fijación Externa Pélvica (pines supraacetabulares/cresta ilíaca Ø5–6 mm largos + barras curvas carbono + rótulas)'
  ]},
  { group: 'Artroplastia Pro (Prótesis)', items: [
    'Set completo Hemiartroplastia Monopolar Thompson (cementada)',
    'Set completo Hemiartroplastia Monopolar Austin-Moore (no cementada)',
    'Set completo Hemiartroplastia Bipolar de Cadera (todas las copas y tallas)',
    'Set completo ATC No Cementada (cotilos press-fit + cabezas + vástagos)',
    'Set completo ATC Cementada (+ cemento PMMA con antibiótico)',
    'Set completo Revisión de Cadera (vástagos largos estriados + cotilo revisión)',
    'Set completo Prótesis Total de Rodilla (PTR) Primaria / Revisión',
    'Set completo Prótesis de Hombro (Hemi / Total Anatómica / Inversa RSA)'
  ]}
];

const EXTRA_SUPPLIES = [
  { id: 'graft', label: 'Injerto óseo (aloinjerto / chips / matriz o sustituto óseo)' },
  { id: 'pmma', label: 'Cemento óseo PMMA con antibiótico + restrictor/mezclador' },
  { id: 'cerclage', label: 'Alambres de cerclaje / cables metálicos + tensor' },
  { id: 'power', label: 'Motor quirúrgico / sierra oscilante / fresado flexible' },
  { id: 'carm', label: 'Intensificador de imágenes (Arco en C) + mesa radiolúcida' }
];

const ORDER_MODAL_STYLES = `
  #order-list-modal .tp-ord-body {
    overflow-y: auto;
    -webkit-overflow-scrolling: touch;
    padding: 12px 16px;
    display: flex;
    flex-direction: column;
    gap: 12px;
    font-size: 12.5px;
  }
  #order-list-modal .tp-ord-top-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
  }
  @media (max-width: 580px) {
    #order-list-modal .tp-ord-top-grid {
      grid-template-columns: 1fr;
    }
  }
`;

function escHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function isReconBent(imp) {
  if (!Array.isArray(imp?.ctrlPts) || imp.ctrlPts.length !== 3) return false;
  const [p0, p1, p2] = imp.ctrlPts;
  const midX = (p0.x + p2.x) / 2;
  return Math.abs(p1.x - midX) > 3;
}

function buildScrewOrderSummary(imp) {
  if (imp.showScrews === false) return '';
  const allScrews = Array.isArray(imp.screws) ? imp.screws : [];
  const active = allScrews.filter((s) => s && s.active);
  if (active.length === 0) return '';

  const scale = Number(imp.sizeScale || 1.0);
  const isNail =
    imp.type === 'nail_tibia' ||
    imp.type === 'nail_femur_std' ||
    imp.type === 'nail_cephalomedullary' ||
    imp.type === 'nail_humerus' ||
    imp.type === 'nail_femur_retrograde' ||
    imp.type === 'nail_ttc_hindfoot';
  const isFixator = imp.type === 'ext_fixator' || imp.type === 'ext_fixator_bridging' || imp.type === 'ext_fixator_pelvic';

  let lockCount = 0;
  let cortCount = 0;
  const byDia = new Map();

  active.forEach((s) => {
    if (s.supportsLockToggle) {
      if (s.lockType === 'cortical') cortCount++;
      else lockCount++;
    }
    const diaKey = s.diameterMm ? `Ø${s.diameterMm}` : 'Est.';
    const lenMm = Math.round(Number(s.lengthMm || 0) * scale);
    if (!byDia.has(diaKey)) byDia.set(diaKey, []);
    if (lenMm > 0) byDia.get(diaKey).push(lenMm);
  });

  const rangeParts = [];
  byDia.forEach((lens, diaKey) => {
    if (lens.length === 0) {
      rangeParts.push(diaKey);
      return;
    }
    const minL = Math.min(...lens);
    const maxL = Math.max(...lens);
    rangeParts.push(minL === maxL ? `${diaKey}×${minL} mm` : `${diaKey}: ${minL}–${maxL} mm`);
  });

  const unitWord = isFixator ? 'pines' : isNail ? 'bloq.' : 'torn.';
  const countHead = `${active.length}/${allScrews.length} ${unitWord}`;
  const mixPart = lockCount + cortCount > 0 ? `${lockCount} Bloq., ${cortCount} Cort.` : '';
  const inner = [mixPart, rangeParts.join('; ')].filter(Boolean).join(' · ');
  return inner ? `${countHead} (${inner})` : countHead;
}

function mapReconVariantToSet(imp, side, holes, len, screwSummary) {
  const rSpec = getReconVariantSpec(imp.reconVariant || 'straight');
  const lpTag = imp.lowProfile !== false ? 'Bajo Perfil' : '';
  const bendTxt = rSpec.id === 'straight' && isReconBent(imp) ? 'moldeada en curva' : '';
  const det = [side, rSpec.shortLabel, lpTag, holes, len, bendTxt, screwSummary]
    .filter(Boolean)
    .join(' · ');

  const reconMap = {
    straight: [
      'Set completo Placas de Reconstrucción Maleables Rectas 3.5 mm (todas las longitudes) + grifas/pinzas de moldeo',
      'Reconstrucción 3.5 mm (Recta)'
    ],
    curved_pelvis: [
      'Set completo Placas de Reconstrucción Curvas Pelvis / Acetábulo (R88, 3.5 mm) + grifas de moldeo y tornillos largos',
      'Reconstrucción Pelvis / Acetábulo (R88)'
    ],
    j_plate: [
      'Set completo Placa de Reconstrucción en J (Pelvis / Columna Posterior 3.5 mm) + grifas de moldeo',
      'Reconstrucción En J (3.5 mm)'
    ],
    y_plate: [
      'Set completo Placa de Reconstrucción en Y (Húmero Distal / Acetábulo 3.5 mm) + tornillos 3.5 mm',
      'Reconstrucción En Y (3.5 mm)'
    ],
    spring_plate: [
      'Set completo Spring Plate / Placa Resorte 3.5 mm (contención pared posterior) + tornillos corticales',
      'Spring Plate (3.5 mm)'
    ],
    symphysis: [
      'Set completo Placa Suprapúbica de Sínfisis Púbica (4–6 orif., 3.5 mm) + tornillos largos',
      'Sínfisis Púbica (3.5 mm)'
    ],
    calcaneus: [
      'Set completo Placa Perimetral de Calcáneo Bajo Perfil (2.7 / 3.5 mm, Der./Izq.) + tornillos bloqueados/corticales',
      'Calcáneo Perimetral (2.7 / 3.5 mm)'
    ]
  };

  const entry = reconMap[rSpec.id] || reconMap.straight;
  return {
    key: `tr_recon_${rSpec.id}`,
    setName: entry[0],
    system: entry[1],
    detail: det ? `Ref. orientativa: ${det}` : ''
  };
}

function mapPilonVariantToSet(imp, side, holes, len, screwSummary) {
  const pSpec = getPilonVariantSpec(imp.pilonVariant || 'medial_distal_tibia');
  const lpTag = imp.lowProfile !== false ? 'Bajo Perfil' : '';
  const det = [side, pSpec.shortLabel, lpTag, holes, len, screwSummary]
    .filter(Boolean)
    .join(' · ');

  const pilonMap = {
    medial_distal_tibia: [
      'Set completo Placa Anatómica Medial de Tibia Distal en Cuchara (Der./Izq., 3.5/2.7 mm) + tornillos rafting/bloqueados',
      'Pilón · Tibia Distal Medial (3.5 / 2.7 mm)'
    ],
    anterolateral_distal_tibia: [
      'Set completo Placa Anatómica Anterolateral de Tibia Distal / Chaput en L (Der./Izq., 3.5/2.7 mm) + tornillos rafting',
      'Pilón · Tibia Distal Anterolateral (3.5 / 2.7 mm)'
    ],
    posterior_distal_tibia: [
      'Set completo Placa de Sostén Posterior / Posterolateral de Tibia Distal (Volkmann, 3.5/2.7 mm) + tornillos antideslizantes',
      'Pilón · Tibia Distal Posterior (3.5 / 2.7 mm)'
    ],
    distal_fibula: [
      'Set completo Placa Anatómica de Peroné Distal Bajo Perfil (Der./Izq., 2.7/3.5 mm) + tornillos bloqueados/corticales',
      'Tobillo · Peroné Distal (2.7 / 3.5 mm)'
    ]
  };

  const entry = pilonMap[pSpec.id] || pilonMap.medial_distal_tibia;
  return {
    key: `tr_pilon_${pSpec.id}`,
    setName: entry[0],
    system: entry[1],
    detail: det ? `Ref. orientativa: ${det}` : ''
  };
}

function mapTraumaImplantToSet(imp) {
  if (!imp || !imp.type) return null;
  const sysVal = imp.systemMm || imp.system;
  const sys = sysVal ? `${sysVal} mm` : '';
  const side = imp.flipped === -1 ? 'Izq.' : 'Der.';
  const holes = imp.holes ? `${imp.holes} orificios` : '';
  const scaleFactor = (imp.lengthScale || 1) * (imp.sizeScale || 1);
  const effLen = imp.lengthMm ? Math.round(imp.lengthMm * scaleFactor) : 0;
  const len = effLen ? `~${effLen} mm` : '';
  const dia = imp.diameterMm ? `Ø${imp.diameterMm} mm` : '';

  if (imp.type === 'tension_band') {
    const variant = imp.variant || (imp.obenqueMode === 'screw' ? 'olecranon_screw' : 'patella_k');
    if (variant === 'olecranon_screw') {
      return {
        key: 'tr_tension_band_olec_screw',
        setName: 'Set Banda de Tensión Olécranon: Tornillo Esponjoso Rosca Parcial Ø6.5 mm + arandela + alambre cerclaje 1.2 mm',
        system: 'Obenque Olécranon (1 tornillo intramedular + banda en 8)',
        detail: len ? `Ref. orientativa: tornillo Ø${imp.screwDiaMm || 6.5} × ${len}` : ''
      };
    }
    const loc = variant === 'olecranon_k' ? 'Olécranon' : 'Rótula';
    const widthTxt = variant === 'patella_k' && imp.widthMm
      ? ` · ancho ~${Math.round(imp.widthMm * (imp.widthScale || 1) * (imp.sizeScale || 1))} mm`
      : '';
    return {
      key: `tr_tension_band_${variant}`,
      setName: `Set Banda de Tensión (${loc}): 2 Agujas de Kirschner 1.6/2.0 mm + alambre cerclaje 1.0–1.2 mm + pinza tensora`,
      system: `Obenque ${loc} (2 Agujas K + cerclaje en 8)`,
      detail: `Ref. orientativa: ${len || 'estándar'}${widthTxt}`
    };
  }

  const screwSummary = buildScrewOrderSummary(imp);

  if (imp.type === 'plate_recon_malleable') {
    return mapReconVariantToSet(imp, side, holes, len, screwSummary);
  }

  if (imp.type === 'screw_cannulated_herbert') {
    const isHerb = imp.variant === 'herbert_headless';
    const dTxt = dia || (isHerb ? 'Ø3.0 mm' : 'Ø6.5 mm');
    return {
      key: `tr_cann_${imp.variant || 'cannulated_washer'}_${dTxt}`,
      setName: isHerb
        ? 'Caja de Tornillos de Compresión Sin Cabeza / Herbert (Ø2.4 / 3.0 / 4.5 mm + guías y brocas canuladas)'
        : 'Caja de Tornillos Canulados con Arandelas (Ø4.0 / 6.5 / 7.3 mm + agujas guía y brocas canuladas)',
      system: isHerb ? 'Herbert / Sin Cabeza' : 'Canulados c/ Arandela',
      detail: `Ref. orientativa: ${[dTxt, len].filter(Boolean).join(' × ')}`
    };
  }

  if (imp.type === 'k_wire_free') {
    const isThr = imp.variant === 'threaded_tip';
    const dTxt = dia || 'Ø1.6 mm';
    return {
      key: `tr_kwire_${imp.variant || 'trocar_smooth'}_${dTxt}`,
      setName: isThr
        ? 'Set de Agujas de Kirschner Punta Roscada (Ø1.2–2.5 mm, todas las longitudes) + motor y cortaalambres'
        : 'Set de Agujas de Kirschner Punta Trocar Lisas (Ø1.2–2.5 mm, todas las longitudes) + motor y doblador',
      system: isThr ? 'Agujas K Roscadas' : 'Agujas de Kirschner (K-Wires)',
      detail: `Ref. orientativa: ${[dTxt, len, imp.bentTail !== false ? 'cola doblada' : 'recta'].filter(Boolean).join(' · ')}`
    };
  }

  if (imp.type === 'cortical_button') {
    const bSpec = getCorticalButtonVariantSpec(imp.buttonVariant || 'syndesmosis');
    const cnt = Math.max(1, Number(imp.buttonCount || 1));
    const isAc = bSpec.id === 'ac_coracoclavicular';
    return {
      key: `tr_cortical_btn_${bSpec.id}`,
      setName: isAc
        ? 'Set de Suspensión Coracoclavicular AC (Botón Cortical / Dog Bone + cintas de alta resistencia + guía broca canulada)'
        : 'Set de Botón Cortical de Sindesmosis de Tobillo (TightRope + sutura de alta resistencia + guía broca canulada)',
      system: `Suspensión Cortical (${bSpec.shortLabel})`,
      detail: `Ref. orientativa: ${cnt}× haz · túnel ${len || `~${bSpec.defaultLenMm} mm`}`
    };
  }

  if (imp.type === 'plate_osteotomy_tomofix') {
    const oSpec = getOsteotomyVariantSpec(imp.osteotomyVariant || 'hto_medial_tibia');
    const detOs = [side, oSpec.shortLabel, imp.lowProfile !== false ? 'Bajo Perfil' : '', holes, len, screwSummary]
      .filter(Boolean)
      .join(' · ');
    return {
      key: `tr_osteotomy_${oSpec.id}`,
      setName: oSpec.id === 'hto_medial_tibia'
        ? 'Set completo Placa de Osteotomía Tibial Medial HTO (tipo TomoFix 4.5/5.0 mm, Der./Izq.) + cinceles/separadores de cuña'
        : 'Set completo Placa de Osteotomía Femoral Distal DFO (tipo TomoFix 4.5/5.0 mm, Der./Izq.) + instrumental de cuña',
      system: `Osteotomía Rodilla (${oSpec.shortLabel})`,
      detail: detOs ? `Ref. orientativa: ${detOs}` : ''
    };
  }

  if (imp.type === 'plate_prox_femur_fns') {
    const fSpec = getProxFemurFnsVariantSpec(imp.fnsVariant || 'fns_130');
    const detFn = [side, fSpec.shortLabel, holes, len, screwSummary].filter(Boolean).join(' · ');
    const fnMap = {
      fns_130: [
        'Set completo Sistema de Cuello Femoral FNS 130° (pernos 75–130 mm, tornillos antirrotatorios y placas 1–2 orif. + guía)',
        'Sistema Cuello Femoral (FNS 130°)'
      ],
      pflcp_prox_femur: [
        'Set completo Placa Bloqueada de Fémur Proximal PFLCP 4.5 mm (Der./Izq.) + tornillos canulados cefálicos 7.3/5.0 mm y diafisarios',
        'Fémur Proximal Bloqueada (PFLCP)'
      ],
      dcs_95: [
        'Set completo Sistema DCS 95° (tornillo condilar dinámico 55–135 mm + placas 4.5 mm 6–14 orif. + tornillos corticales)',
        'Sistema DCS 95°'
      ]
    };
    const entry = fnMap[fSpec.id] || fnMap.fns_130;
    return {
      key: `tr_prox_femur_${fSpec.id}`,
      setName: entry[0],
      system: entry[1],
      detail: detFn ? `Ref. orientativa: ${detFn}` : ''
    };
  }

  if (imp.type === 'nail_ttc_hindfoot') {
    const detTtc = [side, dia || 'Ø11 mm', len || '~180 mm', screwSummary].filter(Boolean).join(' · ');
    return {
      key: 'tr_nail_ttc_hindfoot',
      setName: 'Set completo Clavo Tibiotalocalcáneo TTC Retrógrado de Retropié (Ø10–13 mm, 150–300 mm + bloqueos tibiales, talar y calcáneo PA/ML + fresas)',
      system: 'Clavo Retropié TTC (Artrodesis / Rescate)',
      detail: detTtc ? `Ref. orientativa: ${detTtc}` : ''
    };
  }

  if (imp.type === 'plate_patella_mesh') {
    const pSpec = getPatellaMeshVariantSpec(imp.patellaVariant || 'patella_star');
    const detPat = [pSpec.shortLabel, '2.7 mm', screwSummary].filter(Boolean).join(' · ');
    return {
      key: `tr_patella_${pSpec.id}`,
      setName: pSpec.id === 'patella_basket'
        ? 'Set completo Placa Canasta / Malla de Rótula con Ganchos Polo Inferior (2.7 mm + tornillos bloqueados/corticales)'
        : 'Set completo Placa Anatómica en Estrella / Malla de Rótula (2.7 mm + tornillos bloqueados/corticales)',
      system: `Rótula Anatómica (${pSpec.shortLabel} 2.7 mm)`,
      detail: detPat ? `Ref. orientativa: ${detPat}` : ''
    };
  }

  if (imp.type === 'plate_mini_frag') {
    const mSpec = getMiniFragVariantSpec(imp.miniVariant || 'radial_head_t');
    if (mSpec.id === 'compression_staple') {
      const wMm = Math.round((imp.widthMm || 14) * (imp.widthScale || 1) * (imp.sizeScale || 1));
      const lMm = Math.round((imp.lengthMm || 16) * (imp.lengthScale || 1) * (imp.sizeScale || 1));
      return {
        key: 'tr_mini_staple',
        setName: 'Set de Grapas de Compresión Nitinol / Acero (puentes 8–22 mm, todas las longitudes de patas + guía de broca)',
        system: 'Grapas de Compresión (Akin / Artrodesis)',
        detail: `Ref. orientativa: puente ~${wMm} mm × patas ~${lMm} mm`
      };
    }
    const detMf = [side, mSpec.shortLabel, `${mSpec.systemMm} mm`, holes, len, screwSummary].filter(Boolean).join(' · ');
    const mfMap = {
      radial_head_t: [
        'Set completo Mini-Placas Anatómicas de Cabeza / Cuello Radial 2.0 mm (Zona Segura, Der./Izq.) + tornillos 2.0 mm',
        'Mini-Frag. · Cabeza Radial (2.0 mm)'
      ],
      lisfranc_bridge: [
        'Set completo Placas Puente Dorsales de Lisfranc 2.4 mm (C1–M2 / Mediopié, 4–6 orif.) + tornillos bloqueados/corticales',
        'Mini-Frag. · Puente Lisfranc (2.4 mm)'
      ],
      fifth_mt_hook: [
        'Set completo Placa Gancho Anatómica de 5º Metatarsiano 2.4 mm (Base / Jones) + tornillos 2.4 mm',
        'Mini-Frag. · Gancho 5º MTC (2.4 mm)'
      ],
      metacarpal_mini: [
        'Set completo Mini-Fragmentos de Mano y Falange 2.0 mm (placas rectas/T/L + tornillos bloqueados y corticales)',
        'Mini-Frag. · Mano / Falange (2.0 mm)'
      ]
    };
    const entry = mfMap[mSpec.id] || mfMap.metacarpal_mini;
    return {
      key: `tr_mini_${mSpec.id}`,
      setName: entry[0],
      system: entry[1],
      detail: detMf ? `Ref. orientativa: ${detMf}` : ''
    };
  }

  if (imp.type === 'plate_pelvis_quadrilateral') {
    const pqSpec = getPelvisQuadVariantSpec(imp.pelvisVariant || 'suprapectineal_quad');
    const detPq = [side, pqSpec.shortLabel, imp.lowProfile !== false ? 'Bajo Perfil' : '', holes, len, screwSummary]
      .filter(Boolean)
      .join(' · ');
    return {
      key: `tr_pelvis_quad_${pqSpec.id}`,
      setName: pqSpec.id === 'infrapectineal_buttress'
        ? 'Set completo Placa Infrapectínea / Sostén Lámina Cuadrilátera 3.5 mm (Stoppa, Der./Izq.) + tornillos largos de pelvis (30–120 mm) e instrumental intrapélvico'
        : 'Set completo Placa Suprapectínea con Ala de Lámina Cuadrilátera 3.5 mm (Stoppa / Columna Anterior, Der./Izq.) + tornillos largos de columna/infraacetabulares (30–120 mm)',
      system: `Pelvis / Acetábulo (${pqSpec.shortLabel} 3.5 mm)`,
      detail: detPq ? `Ref. orientativa: ${detPq}` : ''
    };
  }

  if (imp.type === 'ext_fixator_pelvic') {
    const pfSpec = getPelvicFixatorVariantSpec(imp.pelvicFixVariant || 'supraacetabular_anterior');
    const wMm = Math.round((imp.widthMm || pfSpec.defaultWidthMm) * (imp.widthScale || 1) * (imp.sizeScale || 1));
    const detPf = [pfSpec.shortLabel, `pines Ø${imp.pinDiameterMm || 5} mm`, `ancho ~${wMm} mm`, screwSummary]
      .filter(Boolean)
      .join(' · ');
    return {
      key: `tr_fixator_pelvic_${pfSpec.id}`,
      setName: pfSpec.id === 'iliac_crest_dual'
        ? 'Set completo Fijador Externo Pélvico Cresta Ilíaca (4 pines Schanz Ø5–6 mm × 150–200 mm + barras de carbono + rótulas + compresor)'
        : 'Set completo Fijador Externo Pélvico Supraacetabular (pines Schanz largos Ø5–6 mm × 180–250 mm + arco anterior de carbono + rótulas de compresión)',
      system: `Fijación Externa Pélvica (${pfSpec.shortLabel})`,
      detail: detPf ? `Ref. orientativa: ${detPf}` : ''
    };
  }

  if (imp.type === 'cerclage_cable') {
    const isWire = imp.variant === 'wire_twist';
    const cnt = Math.max(1, Number(imp.cableCount || 2));
    const wDia = Math.round((imp.widthMm || 34) * (imp.widthScale || 1) * (imp.sizeScale || 1));
    return {
      key: `tr_cerclage_${imp.variant || 'cable_crimp'}`,
      setName: isWire
        ? 'Set de Alambres de Cerclaje Quirúrgico (1.0 / 1.2 / 1.5 mm) + pasahilos y pinza tensora'
        : 'Set de Cables Metálicos de Cerclaje + Grapas (Crimp) + tensor dinamométrico y pasacables',
      system: isWire ? 'Cerclaje con Alambre' : 'Cerclaje con Cable + Crimp',
      detail: `Ref. orientativa: ${cnt}× bandas · Ø óseo ~${wDia} mm`
    };
  }

  if (imp.type === 'plate_pilon_ankle') {
    return mapPilonVariantToSet(imp, side, holes, len, screwSummary);
  }

  if (imp.type === 'plate_dorsal_radius') {
    const dSpec = getDorsalRadiusVariantSpec(imp.dorsalVariant || 'dorsal_intermediate');
    const detDr = [side, dSpec.shortLabel, imp.lowProfile !== false ? 'Bajo Perfil' : '', holes, len, screwSummary]
      .filter(Boolean)
      .join(' · ');
    return {
      key: `tr_dorsal_radius_${dSpec.id}`,
      setName: `Set completo Placas Dorsales de Radio Distal 2.4 mm (${dSpec.shortLabel}, Der./Izq.) + tornillos bloqueados/corticales`,
      system: `Radio Distal Dorsal (${dSpec.shortLabel})`,
      detail: detDr ? `Ref. orientativa: ${detDr}` : ''
    };
  }

  if (imp.type === 'plate_periprosthetic_femur') {
    const ppSpec = getPeriprostheticVariantSpec(imp.periprostheticVariant || 'proximal_hook_cable');
    const cCnt = Number(imp.cableCount ?? 2);
    const detPp = [side, ppSpec.shortLabel, holes, len, cCnt > 0 ? `${cCnt} cables cerclaje` : '', screwSummary]
      .filter(Boolean)
      .join(' · ');
    return {
      key: `tr_periprosthetic_${ppSpec.id}`,
      setName: 'Set completo Placa Periprotésica de Fémur 4.5 mm (Der./Izq., todas las longitudes) + cables cerclaje, grapas y tornillos unicorticales/bloqueados',
      system: `Fémur Periprotésico (${ppSpec.shortLabel})`,
      detail: detPp ? `Ref. orientativa: ${detPp}` : ''
    };
  }

  if (imp.type === 'plate_tibial_plateau_medial') {
    const tpSpec = getTibialPlateauVariantSpec(imp.plateauVariant || 'medial_rafting');
    const detTp = [side, tpSpec.shortLabel, imp.lowProfile !== false ? 'Bajo Perfil' : '', holes, len, screwSummary]
      .filter(Boolean)
      .join(' · ');
    return {
      key: `tr_tibial_plateau_${tpSpec.id}`,
      setName: `Set completo Placa Platillo Tibial ${tpSpec.shortLabel} 3.5 mm (Der./Izq.) + tornillos bloqueados rafting y antideslizantes`,
      system: `Tibia Proximal · ${tpSpec.shortLabel} (3.5 mm)`,
      detail: detTp ? `Ref. orientativa: ${detTp}` : ''
    };
  }

  if (imp.type === 'nail_elastic_ten') {
    const detTen = [side, dia || 'Ø3.0 mm', len, 'par de clavos en doble C'].filter(Boolean).join(' · ');
    return {
      key: 'tr_nail_elastic_ten',
      setName: 'Set completo Clavos Elásticos Pediátricos de Titanio (TEN / Nancy, Ø2.0–4.0 mm) + impactor, doblador y cortador',
      system: 'Clavos Elásticos TEN (Pediátrico)',
      detail: detTen ? `Ref. orientativa: ${detTen}` : ''
    };
  }

  if (imp.type === 'ext_fixator_bridging') {
    const fxSpec = getBridgingFixatorVariantSpec(imp.fixatorVariant || 'knee_elbow_bridge');
    const detFx = [side, fxSpec.shortLabel, `pines Ø${imp.pinDiameterMm || 5} mm`, len, screwSummary]
      .filter(Boolean)
      .join(' · ');
    return {
      key: `tr_fixator_bridge_${fxSpec.id}`,
      setName: fxSpec.id === 'ankle_delta'
        ? 'Set completo Fijador Externo Marco Delta de Tobillo / Pilón (barras carbono, rótulas, pines Schanz y pin transcalcáneo Steinmann)'
        : 'Set completo Fijador Externo Puente Transarticular (barras carbono, rótulas tubo-tubo y pines Schanz 4–6 mm)',
      system: `Fijación Externa · ${fxSpec.shortLabel}`,
      detail: detFx ? `Ref. orientativa: ${detFx}` : ''
    };
  }

  const cephTxt = imp.type === 'nail_cephalomedullary' ? `${imp.cephalicCount === 2 ? '2' : '1'} cefál.` : '';
  const pinsTxt = imp.type === 'ext_fixator' && imp.pinCount ? `${imp.pinCount} pines Ø${imp.pinDiameterMm || 5} mm` : '';

  const det = [side, sys, holes, dia, len, cephTxt, pinsTxt, screwSummary]
    .filter(Boolean)
    .join(' · ');

  const map = {
    lcp_straight: ['Set completo Placas Rectas Bloqueadas (LCP) — todas las longitudes y tornillos', sys || 'LCP'],
    plate_clavicle: ['Set completo Placas Anatómicas de Clavícula (Der./Izq.) + tornillos 3.5/2.7 mm', 'Clavícula'],
    plate_hook: ['Set completo Placa Gancho Clavicular (12/15/18 mm, Der./Izq.)', 'Gancho Clavicular'],
    plate_dhs: ['Set completo Sistema DHS (130°–140°, tornillos deslizantes y placas 4.5 mm)', 'Sistema DHS'],
    plate_dvr: ['Set completo Placa Volar Radio Distal (DVR ángulo variable, Der./Izq.)', 'Radio Distal'],
    lcp_t: ['Set completo Placas Bloqueadas en T (LCP-T) + tornillos bloqueados/corticales', sys || 'LCP-T'],
    lcp_l: ['Set completo Placas Bloqueadas en L (LCP-L) + tornillos bloqueados/corticales', sys || 'LCP-L'],
    plate_philos: ['Set completo Placa Húmero Proximal (PHILOS) + tornillos bloqueados y calcar', 'PHILOS'],
    plate_liss: ['Set completo Placa Condilar Bloqueada (LISS) — Der./Izq. y todas las longitudes', 'Condilar / LISS'],
    plate_humeral_helical: ['Set completo Placa Helicoidal de Húmero MIPO (90°, Der./Izq.) + tornillos bloqueados/corticales 3.5 mm', 'Helicoidal Húmero'],
    plate_humerus_distal_medial: ['Set completo Placa Condilar Medial de Húmero Distal (Der./Izq.) + tornillos 3.5/2.7 mm', 'Húmero Distal Medial'],
    plate_humerus_distal_lateral: ['Set completo Placa Condilar Dorsolateral de Húmero Distal (Der./Izq.) + tornillos 3.5/2.7 mm', 'Húmero Distal Lateral'],
    plate_olecranon: ['Set completo Placa Anatómica de Olécranon con Gancho Proximal (Der./Izq., 3.5/2.7 mm + tornillo Home-Run largo)', 'Olécranon Anatómica (3.5 / 2.7 mm)'],
    screw_cortical: ['Caja de Tornillos Corticales (todas las longitudes + brocas y machuelos)', dia || 'Corticales'],
    screw_cancellous_partial: ['Caja de Tornillos Esponjosos Rosca Parcial (canulados/macizos + arandelas)', dia || 'Esponjosos'],
    screw_cancellous_full: ['Caja de Tornillos Esponjosos Rosca Completa (todas las longitudes + arandelas)', dia || 'Esponjosos'],
    nail_humerus: ['Set completo Clavo Endomedular de Húmero (Ø7–10 mm, todas las longitudes + bloqueos proximales/distales)', 'Clavo Húmero'],
    nail_tibia: ['Set completo Clavo Endomedular de Tibia (todos los Ø y longitudes + bloqueos + fresas)', 'Clavo Tibia'],
    nail_femur_std: ['Set completo Clavo Endomedular Femoral Estándar (todos los Ø y longitudes + fresas)', 'Clavo Fémur'],
    nail_femur_retrograde: ['Set completo Clavo Femoral Retrógrado (Ø9–13 mm, 160–380 mm + bloqueos condilares y proximales + fresas)', 'Clavo Femoral Retrógrado'],
    nail_cephalomedullary: ['Set completo Clavo Cefalomedular corto y largo (Der./Izq. + tornillos cefálicos)', 'Cefalomedular'],
    ext_fixator: ['Set completo Fijador Externo Monolateral (barras, rótulas y pines Schanz 4–6 mm)', 'Fijador Externo']
  };

  const entry = map[imp.type] || [`Set completo ${imp.label || imp.type}`, 'Osteosíntesis'];
  return {
    key: `tr_${imp.type}_${sys || 'std'}`,
    setName: entry[0],
    system: entry[1],
    detail: det ? `Ref. orientativa: ${det}` : ''
  };
}

function triggerOrderPrint(html) {
  const win = window.open('', '_blank', 'width=860,height=760');
  if (win) {
    win.document.open();
    win.document.write(html);
    win.document.close();
    win.focus();
    setTimeout(() => {
      try {
        win.print();
      } catch (_) {}
    }, 260);
    return true;
  }

  const iframe = document.createElement('iframe');
  iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;';
  document.body.appendChild(iframe);
  const doc = iframe.contentWindow?.document;
  if (!doc) {
    iframe.remove();
    return false;
  }
  doc.open();
  doc.write(html);
  doc.close();
  setTimeout(() => {
    try {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
    } finally {
      setTimeout(() => iframe.remove(), 2000);
    }
  }, 260);
  return true;
}

export class OrderListManager {
  constructor({ getContext, onStatus } = {}) {
    this.getContext = getContext || (() => ({}));
    this.onStatus = onStatus || (() => {});
    this.planBItems = [];
    this.biomaterial = 'Titanio (Ti-6Al-4V)';
    this.selectedExtras = new Set(['carm']);
    this.notes = '';
    this._injectStyles();
    this._buildModal();
  }

  _injectStyles() {
    if (document.getElementById('tp-ord-styles')) return;
    const style = document.createElement('style');
    style.id = 'tp-ord-styles';
    style.textContent = ORDER_MODAL_STYLES;
    document.head.appendChild(style);
  }

  _buildModal() {
    this.overlay = document.createElement('div');
    this.overlay.className = 'modal-overlay';
    this.overlay.id = 'order-list-modal';
    this.overlay.innerHTML = `
      <div class="modal-card" style="width:min(720px,96vw);max-height:90dvh;display:flex;flex-direction:column;">
        <div class="modal-header">
          <div>
            <h3 style="margin:0;color:#6ee7b7;">📋 Solicitud a Casa Comercial</h3>
            <p class="modal-subtitle">Sets completos por sistema (Trauma y Artroplastia), desglose de tornillos, biomaterial, Plan A y Plan B</p>
          </div>
          <button type="button" class="icon-btn" id="ord-close" aria-label="Cerrar">×</button>
        </div>
        <div class="tp-ord-body">
          <div class="tp-ord-top-grid">
            <label style="display:flex;flex-direction:column;gap:4px;">
              <span style="color:#94a3b8;font-weight:700;">Biomaterial preferido</span>
              <select id="ord-bio" style="background:#131c2b;border:1px solid #2c3e58;border-radius:7px;color:#f1f5f9;padding:7px 8px;">
                <option value="Titanio (Ti-6Al-4V)">Titanio (Ti-6Al-4V)</option>
                <option value="Acero Inoxidable Quirúrgico (316L)">Acero Inoxidable (316L)</option>
                <option value="CoCr / Titanio (Artroplastia)">Aleación CoCr / Titanio (Prótesis)</option>
                <option value="Según disponibilidad de casa comercial">Indistinto / Según disponibilidad</option>
              </select>
            </label>
            <label style="display:flex;flex-direction:column;gap:4px;">
              <span style="color:#94a3b8;font-weight:700;">Añadir Plan B (Respaldo)</span>
              <div style="display:flex;gap:5px;">
                <select id="ord-planb-sel" style="flex:1;min-width:0;background:#131c2b;border:1px solid #2c3e58;border-radius:7px;color:#f1f5f9;padding:7px 6px;"></select>
                <button type="button" id="ord-planb-add" class="btn btn-secondary btn-xs">+ Plan B</button>
              </div>
            </label>
          </div>

          <div id="ord-planb-chips" style="display:flex;flex-wrap:wrap;gap:6px;"></div>

          <div style="background:#0c1320;border:1px solid #1f2e45;border-radius:8px;padding:9px 10px;">
            <div style="color:#7dd3fc;font-weight:700;margin-bottom:6px;">Insumos complementarios e instrumental</div>
            <div id="ord-extras" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:6px;"></div>
          </div>

          <label style="display:flex;flex-direction:column;gap:4px;">
            <span style="color:#94a3b8;font-weight:700;">Observaciones quirúrgicas adicionales</span>
            <textarea id="ord-notes" rows="2" placeholder="Ej.: Paciente osteoporótico, confirmar disponibilidad de tornillos de bloqueo largos y cemento con gentamicina..." style="background:#131c2b;border:1px solid #2c3e58;border-radius:7px;color:#f1f5f9;padding:7px 9px;resize:vertical;font-family:inherit;"></textarea>
          </label>

          <div style="display:flex;flex-direction:column;gap:4px;">
            <span style="color:#94a3b8;font-weight:700;">Vista previa del pedido (editable antes de enviar)</span>
            <textarea id="ord-preview" rows="10" style="background:#070c14;border:1px solid #253650;border-radius:8px;color:#e2e8f0;padding:10px;font-family:ui-monospace,Consolas,monospace;font-size:11.5px;line-height:1.45;resize:vertical;"></textarea>
          </div>
        </div>
        <div class="modal-actions" style="justify-content:space-between;flex-wrap:wrap;gap:6px;">
          <button type="button" id="ord-copy" class="btn btn-ghost btn-sm">📋 Copiar</button>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button type="button" id="ord-wa" class="btn btn-secondary btn-sm" style="border-color:rgba(34,197,94,0.55);color:#86efac;">WhatsApp</button>
            <button type="button" id="ord-pdf" class="btn btn-primary btn-sm">🖨️ Imprimir / PDF</button>
          </div>
        </div>
      </div>`;

    document.body.appendChild(this.overlay);
    this._populateStaticControls();
    this._bindEvents();
  }

  _populateStaticControls() {
    const sel = this.overlay.querySelector('#ord-planb-sel');
    sel.innerHTML = PLAN_B_CATALOG.map((grp) =>
      `<optgroup label="${escHtml(grp.group)}">${grp.items.map((it) => `<option value="${escHtml(it)}">${escHtml(it)}</option>`).join('')}</optgroup>`
    ).join('');

    const extrasBox = this.overlay.querySelector('#ord-extras');
    extrasBox.innerHTML = EXTRA_SUPPLIES.map((ex) => `
      <label style="display:flex;align-items:flex-start;gap:6px;cursor:pointer;color:#cbd5e1;font-size:11.5px;">
        <input type="checkbox" data-extra-id="${ex.id}" ${this.selectedExtras.has(ex.id) ? 'checked' : ''} />
        <span>${escHtml(ex.label)}</span>
      </label>`).join('');
  }

  _bindEvents() {
    this.overlay.addEventListener('click', (e) => { if (e.target === this.overlay) this.close(); });
    this.overlay.querySelector('#ord-close').addEventListener('click', () => this.close());

    this.overlay.querySelector('#ord-bio').addEventListener('change', (e) => {
      this.biomaterial = e.target.value;
      this._refreshPreview();
    });

    this.overlay.querySelector('#ord-planb-add').addEventListener('click', () => {
      const val = this.overlay.querySelector('#ord-planb-sel').value;
      if (val && !this.planBItems.includes(val)) {
        this.planBItems.push(val);
        this._renderPlanBChips();
        this._refreshPreview();
      }
    });

    this.overlay.querySelectorAll('input[data-extra-id]').forEach((cb) => {
      cb.addEventListener('change', () => {
        if (cb.checked) this.selectedExtras.add(cb.dataset.extraId);
        else this.selectedExtras.delete(cb.dataset.extraId);
        this._refreshPreview();
      });
    });

    this.overlay.querySelector('#ord-notes').addEventListener('input', (e) => {
      this.notes = e.target.value;
      this._refreshPreview();
    });

    this.overlay.querySelector('#ord-copy').addEventListener('click', async () => {
      const txt = this.overlay.querySelector('#ord-preview').value;
      try {
        await navigator.clipboard.writeText(txt);
        this.onStatus('Solicitud copiada al portapapeles.');
      } catch {
        this.overlay.querySelector('#ord-preview').select();
        document.execCommand('copy');
        this.onStatus('Solicitud copiada.');
      }
    });

    this.overlay.querySelector('#ord-wa').addEventListener('click', () => {
      const txt = this.overlay.querySelector('#ord-preview').value;
      window.open(`https://wa.me/?text=${encodeURIComponent(txt)}`, '_blank', 'noopener');
    });

    this.overlay.querySelector('#ord-pdf').addEventListener('click', () => this._printPdf());
    window.addEventListener('traumaplan:langchange', () => {
      if (this.isOpen()) this._refreshPreview();
    });
  }

  _renderPlanBChips() {
    const box = this.overlay.querySelector('#ord-planb-chips');
    if (this.planBItems.length === 0) { box.innerHTML = ''; return; }
    box.innerHTML = this.planBItems.map((it, idx) => `
      <span style="display:inline-flex;align-items:center;gap:6px;padding:3px 8px;border-radius:999px;background:rgba(245,158,11,0.14);border:1px solid rgba(245,158,11,0.45);color:#fde68a;font-size:11px;">
        <span>Plan B: ${escHtml(it)}</span>
        <button type="button" data-rm-planb="${idx}" style="background:none;border:none;color:#fca5a5;cursor:pointer;font-weight:800;">×</button>
      </span>`).join('');
    box.querySelectorAll('[data-rm-planb]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.planBItems.splice(Number(btn.dataset.rmPlanb), 1);
        this._renderPlanBChips();
        this._refreshPreview();
      });
    });
  }

  _collectPlanASets(ctx) {
    const grouped = new Map();
    const pushItem = (entry) => {
      if (!entry || !entry.key) return;
      if (!grouped.has(entry.key)) {
        grouped.set(entry.key, { setName: entry.setName, system: entry.system, details: [] });
      }
      if (entry.detail) grouped.get(entry.key).details.push(entry.detail);
    };
    (ctx.implants || []).forEach((imp) => pushItem(mapTraumaImplantToSet(imp)));
    (ctx.prostheses || []).forEach((pr) => {
      try {
        pushItem(mapProsthesisToCommercialSet(pr));
      } catch (err) {
        console.warn('[TraumaPlan] mapProsthesisToCommercialSet:', err);
      }
    });
    return Array.from(grouped.values());
  }

  _buildOrderText() {
    const lang = getCurrentLang();
    const isEn = lang === 'en';
    const tr = (s) => (isEn ? translateText(s, 'en') : s);

    const ctx = this.getContext();
    const pat = ctx.patient || {};
    const set = ctx.settings || {};
    const setsA = this._collectPlanASets(ctx);
    const measurements = ctx.measurements || [];
    const canalM = measurements.find(
      (m) => m.tool?.id === 'surg_canal_diameter' || m.tool?.id === 'diaph_canal_width'
    );
    const implantLenM = measurements.find((m) => m.tool?.id === 'diaph_implant_length');
    const dateStr = new Date().toLocaleDateString(isEn ? 'en-US' : 'es-ES', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });

    const lines = [
      isEn
        ? 'SURGICAL INSTRUMENTATION & IMPLANT REQUEST — MEDICAL SUPPLIER'
        : 'SOLICITUD DE INSTRUMENTAL E IMPLANTES — CASA COMERCIAL',
      `${isEn ? 'Date' : 'Fecha'}: ${dateStr} · ${isEn ? 'Region' : 'Región'}: ${tr(ctx.regionName || (isEn ? 'Orthopedics' : 'Traumatología'))}`,
      set.surgeonName ? `${isEn ? 'Surgeon' : 'Cirujano'}: ${set.surgeonName}${set.institution ? ` · ${set.institution}` : ''}` : null,
      pat.name
        ? `${isEn ? 'Patient' : 'Paciente'}: ${pat.name}${pat.age ? ` (${pat.age})` : ''}${pat.laterality && pat.laterality !== 'N/A' ? ` · ${isEn ? 'Side' : 'Lado'}: ${tr(pat.laterality)}` : ''}`
        : null,
      pat.diagnosis ? `${isEn ? 'Clinical Plan' : 'Planteamiento'}: ${pat.diagnosis}` : null,
      `${isEn ? 'Requested biomaterial' : 'Biomaterial solicitado'}: ${tr(this.biomaterial)}`,
      '',
      isEn
        ? 'PLAN A — PRIMARY SYSTEMS (COMPLETE SETS):'
        : 'PLAN A — SISTEMAS PRINCIPALES (SETS COMPLETOS):'
    ].filter((l) => l !== null);

    if (setsA.length === 0) {
      lines.push(
        isEn
          ? '  • (No implants/prostheses on canvas — add manually or select Plan B)'
          : '  • (Sin implantes/prótesis en el lienzo — añadir manualmente o seleccionar Plan B)'
      );
    } else {
      setsA.forEach((s, i) => {
        lines.push(`  ${i + 1}. ${tr(s.setName)}`);
        if (s.system) lines.push(`     ${isEn ? 'System' : 'Sistema'}: ${tr(s.system)}`);
        if (s.details.length === 1) {
          lines.push(`     ${tr(s.details[0])}`);
        } else if (s.details.length > 1) {
          s.details.forEach((d) => lines.push(`     • ${tr(d)}`));
        }
      });
    }

    if (canalM?.result?.displayValue) {
      lines.push(
        `  • ${isEn ? 'Measured intramedullary canal (isthmus)' : 'Referencia endomedular medida (istmo)'}: ${canalM.result.displayValue}`
      );
    }
    if (implantLenM?.result?.displayValue) {
      lines.push(
        `  • ${isEn ? 'Estimated working implant length' : 'Longitud útil estimada de implante'}: ${implantLenM.result.displayValue}`
      );
    }

    if (this.planBItems.length > 0) {
      lines.push('', isEn ? 'PLAN B — INTRAOPERATIVE BACKUP:' : 'PLAN B — RESPALDO INTRAOPERATORIO:');
      this.planBItems.forEach((it, i) => lines.push(`  ${i + 1}. ${tr(it)}`));
    }

    const extras = EXTRA_SUPPLIES.filter((ex) => this.selectedExtras.has(ex.id));
    if (extras.length > 0) {
      lines.push('', isEn ? 'COMPLEMENTARY SUPPLIES & INSTRUMENTATION:' : 'INSUMOS COMPLEMENTARIOS E INSTRUMENTAL:');
      extras.forEach((ex) => lines.push(`  • ${tr(ex.label)}`));
    }

    if (this.notes.trim()) {
      lines.push('', `${isEn ? 'NOTES' : 'OBSERVACIONES'}: ${this.notes.trim()}`);
    }

    lines.push(
      '',
      isEn
        ? 'Note: All dimensions are 2D surgical planning estimates; please supply the complete set with full size and length ranges.'
        : 'Nota: Todas las dimensiones son orientativas de planificación 2D; favor proveer set completo con rangos de tallas y longitudes.'
    );
    return lines.join('\n');
  }

  _refreshPreview() {
    this.overlay.querySelector('#ord-preview').value = this._buildOrderText();
  }

  _printPdf() {
    const lang = getCurrentLang();
    const isEn = lang === 'en';
    const txt = this.overlay.querySelector('#ord-preview').value;
    const html = `<!DOCTYPE html>
<html lang="${lang}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${isEn ? 'Medical Supplier Order — TraumaPlan' : 'Solicitud Casa Comercial — TraumaPlan'}</title>
  <style>
    @page { size: A4; margin: 14mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif; padding: 18px; color: #0f172a; max-width: 780px; margin: auto; }
    .no-print { position: sticky; top: 0; background: #0f172a; color: #f8fafc; padding: 10px 14px; border-radius: 8px; display: flex; justify-content: space-between; align-items: center; gap: 10px; margin-bottom: 14px; flex-wrap: wrap; }
    .no-print button { background: #0ea5e9; color: #031521; border: none; border-radius: 6px; padding: 7px 14px; font-weight: 800; cursor: pointer; font-size: 12.5px; }
    h2 { margin: 0 0 12px; border-bottom: 2px solid #0284c7; padding-bottom: 6px; color: #0369a1; font-size: 17px; }
    pre { white-space: pre-wrap; word-break: break-word; font-family: inherit; font-size: 12.5px; line-height: 1.6; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 16px; }
    @media print { .no-print { display: none !important; } body { padding: 0; } }
  </style>
</head>
<body>
  <div class="no-print">
    <span>${isEn ? 'Request ready to print or save as PDF' : 'Solicitud lista para imprimir o guardar como PDF'}</span>
    <button onclick="window.print()">${isEn ? '🖨️ Print / Save PDF' : '🖨️ Imprimir / Guardar PDF'}</button>
  </div>
  <h2>${isEn ? 'TraumaPlan · Medical Supplier Request' : 'TraumaPlan · Solicitud a Casa Comercial'}</h2>
  <pre>${escHtml(txt)}</pre>
</body>
</html>`;

    const ok = triggerOrderPrint(html);
    this.onStatus(
      ok
        ? 'Solicitud generada. Seleccione "Guardar como PDF" o imprima directamente.'
        : 'No se pudo abrir la ventana de impresión. Verifique los permisos del navegador.'
    );
  }

  open() {
    const ctx = this.getContext();
    const hasCemented = (ctx.prostheses || []).some(
      (p) => p.type === 'hip_thompson' || p.type === 'hip_tha_cemented' || p.type === 'knee_tka' || p.cementedVariant
    );
    if (hasCemented) {
      this.selectedExtras.add('pmma');
      const cb = this.overlay.querySelector('input[data-extra-id="pmma"]');
      if (cb) cb.checked = true;
    }
    const hasTension = (ctx.implants || []).some(
      (i) =>
        i.type === 'tension_band' ||
        i.type === 'cerclage_cable' ||
        (i.type === 'plate_periprosthetic_femur' && Number(i.cableCount ?? 2) > 0)
    );
    if (hasTension) {
      this.selectedExtras.add('cerclage');
      const cb = this.overlay.querySelector('input[data-extra-id="cerclage"]');
      if (cb) cb.checked = true;
    }
    this._renderPlanBChips();
    this._refreshPreview();
    this.overlay.classList.add('active');
  }

  close() { this.overlay.classList.remove('active'); }
  isOpen() { return this.overlay.classList.contains('active'); }
}
