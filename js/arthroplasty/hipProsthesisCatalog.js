/**
 * TraumaPlan Pro — Catálogo Paramétrico de Artroplastia de Cadera (hipProsthesisCatalog.js)
 * Soporta dimensiones libres (escala, grosor/ancho y longitud), color personalizable,
 * posición y orientación independientes de la copa acetabular y tornillos orientables.
 */

export const PROSTHESIS_COLORS = [
  '#38bdf8', // Celeste PACS
  '#10b981', // Verde esmeralda
  '#f59e0b', // Ámbar
  '#f43f5e', // Rojo coral
  '#a855f7', // Violeta
  '#22d3ee', // Cian brillante
  '#fde047', // Amarillo alto contraste
  '#f8fafc'  // Blanco puro
];

const DEFAULT_SCREW_ANGLES = [-62, -40, -20, -82];

export function createDefaultCupScrews(count = 2, defaultLenMm = 25) {
  const n = Math.max(0, Math.min(4, Number(count) || 0));
  const list = [];
  for (let i = 0; i < n; i++) {
    list.push({
      angleDeg: DEFAULT_SCREW_ANGLES[i] ?? (-50 + i * 15),
      lengthMm: defaultLenMm
    });
  }
  return list;
}

export function ensureHipScrews(item, count) {
  const target = Math.max(0, Math.min(4, Number(count) || 0));
  const current = Array.isArray(item.cupScrewsList)
    ? item.cupScrewsList.map((s) => ({ ...s }))
    : [];
  const defaultLen = item.type === 'hip_revision' ? 30 : 24;

  while (current.length < target) {
    const idx = current.length;
    current.push({
      angleDeg: DEFAULT_SCREW_ANGLES[idx] ?? -45,
      lengthMm: defaultLen
    });
  }
  return current.slice(0, target);
}

const BASE_VISUAL_DEFAULTS = {
  color: '#38bdf8',
  lineWidth: 2.0,
  sizeScale: 1.0,
  widthScale: 1.0,
  lengthScale: 1.0,
  cupDx: 0,
  cupDy: 0
};

export const HIP_SYSTEMS = {
  hip_thompson: {
    id: 'hip_thompson',
    name: 'Prótesis de Thompson',
    shortName: 'Thompson',
    category: 'Hemiartroplastia Monopolar (Cementada)',
    fixation: 'Cementada',
    hasCup: false,
    isBipolar: false,
    isMonoblock: true,
    hasFenestrations: false,
    hasCollar: true,
    isFluted: false,
    cementMantleMm: 2.0,
    ccdOptions: [125, 130, 135],
    headSizesMm: [38, 40, 42, 44, 46, 48, 50, 52, 54, 56],
    stemSizes: [1, 2, 3, 4],
    neckOffsetsMm: [-3.5, 0, 3.5],
    defaults: {
      ...BASE_VISUAL_DEFAULTS,
      headMm: 46,
      cupMm: 0,
      cupInclinationDeg: 45,
      stemSize: 2,
      stemLengthMm: 135,
      ccdDeg: 130,
      neckOffsetMm: 0,
      lateralOffsetMode: 'standard',
      showOsteotomyGuide: true,
      showCorMarker: true,
      cupScrewsList: []
    }
  },

  hip_austin_moore: {
    id: 'hip_austin_moore',
    name: 'Prótesis Austin-Moore (Monopolar)',
    shortName: 'Austin-Moore',
    category: 'Hemiartroplastia Monopolar (No Cementada)',
    fixation: 'No cementada (press-fit fenestrado)',
    hasCup: false,
    isBipolar: false,
    isMonoblock: true,
    hasFenestrations: true,
    hasCollar: true,
    isFluted: false,
    cementMantleMm: 0,
    ccdOptions: [130, 135, 140],
    headSizesMm: [38, 40, 42, 44, 46, 48, 50, 52, 54, 56],
    stemSizes: [1, 2, 3, 4],
    neckOffsetsMm: [-3.5, 0, 3.5],
    defaults: {
      ...BASE_VISUAL_DEFAULTS,
      headMm: 48,
      cupMm: 0,
      cupInclinationDeg: 45,
      stemSize: 2,
      stemLengthMm: 140,
      ccdDeg: 135,
      neckOffsetMm: 0,
      lateralOffsetMode: 'standard',
      showOsteotomyGuide: true,
      showCorMarker: true,
      cupScrewsList: []
    }
  },

  hip_bipolar: {
    id: 'hip_bipolar',
    name: 'Prótesis Bipolar de Cadera',
    shortName: 'Bipolar',
    category: 'Hemiartroplastia Bipolar Modular',
    fixation: 'Cementada o No Cementada',
    hasCup: false,
    isBipolar: true,
    isMonoblock: false,
    hasFenestrations: false,
    hasCollar: false,
    isFluted: false,
    cementMantleMm: 0,
    ccdOptions: [125, 130, 135],
    headSizesMm: [40, 42, 44, 46, 48, 50, 52, 54, 56, 58, 60],
    stemSizes: [1, 2, 3, 4, 5, 6, 7, 8],
    neckOffsetsMm: [-3.5, 0, 3.5, 7, 10.5],
    defaults: {
      ...BASE_VISUAL_DEFAULTS,
      headMm: 48,
      innerHeadMm: 28,
      cupMm: 0,
      cupInclinationDeg: 45,
      stemSize: 3,
      stemLengthMm: 140,
      ccdDeg: 130,
      neckOffsetMm: 0,
      lateralOffsetMode: 'standard',
      cementedVariant: false,
      showOsteotomyGuide: true,
      showCorMarker: true,
      cupScrewsList: []
    }
  },

  hip_tha_uncemented: {
    id: 'hip_tha_uncemented',
    name: 'Prótesis Total No Cementada (ATC)',
    shortName: 'ATC No Cement.',
    category: 'Artroplastia Total Primaria (Press-Fit)',
    fixation: 'No cementada (porosa / press-fit)',
    hasCup: true,
    isBipolar: false,
    isMonoblock: false,
    hasFenestrations: false,
    hasCollar: false,
    isFluted: false,
    cementMantleMm: 0,
    ccdOptions: [125, 130, 135],
    cupSizesMm: [42, 44, 46, 48, 50, 52, 54, 56, 58, 60, 62, 64, 66, 68],
    headSizesMm: [28, 32, 36, 40],
    stemSizes: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    neckOffsetsMm: [-3.5, 0, 3.5, 7, 10.5],
    defaults: {
      ...BASE_VISUAL_DEFAULTS,
      headMm: 32,
      cupMm: 52,
      cupInclinationDeg: 45,
      stemSize: 4,
      stemLengthMm: 145,
      ccdDeg: 130,
      neckOffsetMm: 0,
      lateralOffsetMode: 'standard',
      showOsteotomyGuide: true,
      showCorMarker: true,
      cupScrewsList: createDefaultCupScrews(2, 24)
    }
  },

  hip_tha_cemented: {
    id: 'hip_tha_cemented',
    name: 'Prótesis Total Cementada (ATC)',
    shortName: 'ATC Cementada',
    category: 'Artroplastia Total Primaria (Cementada)',
    fixation: 'Cementada (manto PMMA 2 mm)',
    hasCup: true,
    isBipolar: false,
    isMonoblock: false,
    hasFenestrations: false,
    hasCollar: false,
    isFluted: false,
    cementMantleMm: 2.2,
    ccdOptions: [125, 130, 135],
    cupSizesMm: [42, 44, 46, 48, 50, 52, 54, 56, 58, 60, 62],
    headSizesMm: [28, 32, 36],
    stemSizes: [1, 2, 3, 4, 5, 6, 7, 8],
    neckOffsetsMm: [-3.5, 0, 3.5, 7],
    defaults: {
      ...BASE_VISUAL_DEFAULTS,
      headMm: 28,
      cupMm: 50,
      cupInclinationDeg: 45,
      stemSize: 3,
      stemLengthMm: 140,
      ccdDeg: 130,
      neckOffsetMm: 0,
      lateralOffsetMode: 'standard',
      showOsteotomyGuide: true,
      showCorMarker: true,
      cupScrewsList: []
    }
  },

  hip_revision: {
    id: 'hip_revision',
    name: 'Prótesis de Revisión (Vástago Largo)',
    shortName: 'Revisión Cadera',
    category: 'Artroplastia de Revisión (Fijación Diafisaria)',
    fixation: 'No cementada cónica estriada + Cotilo multiorificio',
    hasCup: true,
    isBipolar: false,
    isMonoblock: false,
    hasFenestrations: false,
    hasCollar: false,
    isFluted: true,
    cementMantleMm: 0,
    ccdOptions: [125, 130, 135],
    cupSizesMm: [48, 50, 52, 54, 56, 58, 60, 62, 64, 66, 68, 70, 72, 74],
    headSizesMm: [28, 32, 36, 40],
    stemSizes: [12, 13, 14, 15, 16, 17, 18, 19, 20, 22, 24],
    stemLengthOptionsMm: [170, 190, 210, 230, 260, 290],
    neckOffsetsMm: [-3.5, 0, 3.5, 7, 10.5],
    defaults: {
      ...BASE_VISUAL_DEFAULTS,
      headMm: 36,
      cupMm: 58,
      cupInclinationDeg: 45,
      stemSize: 16,
      stemLengthMm: 220,
      ccdDeg: 130,
      neckOffsetMm: 0,
      lateralOffsetMode: 'high',
      showOsteotomyGuide: false,
      showCorMarker: true,
      cupScrewsList: createDefaultCupScrews(3, 30)
    }
  }
};

export const HIP_SYSTEM_LIST = Object.values(HIP_SYSTEMS);

/**
 * Calcula cotas geométricas reales en mm aplicando factores libres de grosor y longitud.
 */
export function computeHipGeometryMm(item) {
  const spec = HIP_SYSTEMS[item.type] || HIP_SYSTEMS.hip_tha_uncemented;
  const isRev = spec.id === 'hip_revision';
  const size = Number(item.stemSize || spec.defaults.stemSize);
  const wScale = Number(item.widthScale || 1.0);
  const lScale = Number(item.lengthScale || 1.0);

  const baseProx = isRev
    ? Math.max(19, size + 6)
    : spec.isMonoblock
    ? 17 + size * 2.2
    : 15 + size * 1.9;

  const baseDist = isRev
    ? Math.max(10, size * 0.68)
    : spec.isMonoblock
    ? 8.5 + size * 1.1
    : 7.2 + size * 0.85;

  const baseLen = isRev
    ? Number(item.stemLengthMm || spec.defaults.stemLengthMm)
    : Math.round((spec.defaults.stemLengthMm || 140) + (size - 3) * 6);

  const baseOffsetMm = isRev ? 42 : spec.isMonoblock ? 37 : 38 + (size - 3) * 1.3;
  const highOffsetBonus = item.lateralOffsetMode === 'high' ? 6 : 0;
  const ccdRad = ((item.ccdDeg || spec.defaults.ccdDeg || 130) * Math.PI) / 180;
  const neckDelta = Number(item.neckOffsetMm || 0);
  const lateralOffsetMm = baseOffsetMm + highOffsetBonus + neckDelta * Math.sin(ccdRad);
  const neckVerticalRiseMm = lateralOffsetMm * Math.tan(ccdRad - Math.PI / 2);

  return {
    spec,
    headDiameterMm: Number(item.headMm || spec.defaults.headMm),
    innerHeadMm: Number(item.innerHeadMm || 28),
    cupOuterDiameterMm: spec.hasCup ? Number(item.cupMm || spec.defaults.cupMm) : 0,
    cupInclinationDeg: Number(item.cupInclinationDeg ?? 45),
    cupDx: Number(item.cupDx || 0),
    cupDy: Number(item.cupDy || 0),
    proxWidthMm: baseProx * wScale,
    distalWidthMm: baseDist * wScale,
    stemLengthMm: Math.max(60, baseLen * lScale),
    lateralOffsetMm,
    neckVerticalRiseMm,
    cementMantleMm:
      spec.id === 'hip_bipolar' && item.cementedVariant
        ? 2.0
        : spec.cementMantleMm || 0
  };
}

export function describeHipProsthesis(item) {
  const geo = computeHipGeometryMm(item);
  const side = item.flipped === -1 ? 'Izquierda' : 'Derecha';
  const parts = [`${geo.spec.name} (${side})`];

  if (geo.spec.hasCup) {
    const screws = Array.isArray(item.cupScrewsList) ? item.cupScrewsList : [];
    const screwTxt = screws.length
      ? ` + ${screws.length} torn. (${screws.map((s) => `${Math.round(s.lengthMm)}mm`).join('/')})`
      : '';
    parts.push(`Cotilo Ø${geo.cupOuterDiameterMm} mm (${Math.round(geo.cupInclinationDeg)}°)${screwTxt}`);
  }
  parts.push(
    geo.spec.isBipolar
      ? `Copa bipolar Ø${geo.headDiameterMm} mm`
      : `Cabeza Ø${geo.headDiameterMm} mm`
  );
  parts.push(
    `Vástago T${item.stemSize} · ${Math.round(geo.stemLengthMm)} mm (CCD ${item.ccdDeg}°)`
  );
  if (item.neckOffsetMm) {
    parts.push(`Cuello ${item.neckOffsetMm > 0 ? '+' : ''}${item.neckOffsetMm} mm`);
  }
  return parts.join(' · ');
}
