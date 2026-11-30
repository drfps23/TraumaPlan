/**
 * TraumaPlan Pro — Catálogo Paramétrico de Artroplastia de Cadera (hipProsthesisCatalog.js)
 * Define dimensiones geométricas genéricas en milímetros para los 6 sistemas de cadera:
 * 1. Hemiartroplastia Monopolar Thompson (cementada, collarín ancho, vástago curvo sólido)
 * 2. Hemiartroplastia Monopolar Austin-Moore (no cementada, vástago fenestrado)
 * 3. Hemiartroplastia Bipolar (vástago modular + doble copa móvil)
 * 4. Artroplastia Total de Cadera (ATC) No Cementada (cotilo press-fit + vástago cónico)
 * 5. Artroplastia Total de Cadera (ATC) Cementada (cotilo PE + vástago pulido + manto cemento)
 * 6. Sistema de Revisión Femoral / Acetabular (vástago largo estriado diafisario 190–260 mm)
 */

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
    ccdOptions: [130],
    headSizesMm: [40, 42, 44, 46, 48, 50, 52, 54],
    stemSizes: [1, 2, 3], // Estándar, Mediano, Ancho
    neckOffsetsMm: [0],
    defaults: {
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
      cupScrews: false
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
    ccdOptions: [135],
    headSizesMm: [40, 42, 44, 46, 48, 50, 52, 54, 56],
    stemSizes: [1, 2, 3],
    neckOffsetsMm: [0],
    defaults: {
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
      cupScrews: false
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
    headSizesMm: [40, 42, 44, 46, 48, 50, 52, 54, 56, 58], // Diámetro externo copa bipolar
    stemSizes: [1, 2, 3, 4, 5, 6, 7],
    neckOffsetsMm: [-3.5, 0, 3.5, 7],
    defaults: {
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
      cupScrews: false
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
    cupSizesMm: [44, 46, 48, 50, 52, 54, 56, 58, 60, 62, 64],
    headSizesMm: [28, 32, 36],
    stemSizes: [1, 2, 3, 4, 5, 6, 7, 8],
    neckOffsetsMm: [-3.5, 0, 3.5, 7],
    defaults: {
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
      cupScrews: true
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
    cupSizesMm: [44, 46, 48, 50, 52, 54, 56, 58, 60],
    headSizesMm: [28, 32],
    stemSizes: [1, 2, 3, 4, 5, 6],
    neckOffsetsMm: [-3.5, 0, 3.5, 7],
    defaults: {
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
      cupScrews: false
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
    cupSizesMm: [50, 52, 54, 56, 58, 60, 62, 64, 66, 68, 70],
    headSizesMm: [32, 36, 40],
    stemSizes: [14, 15, 16, 17, 18, 19, 20, 22], // Diámetro distal real en mm
    stemLengthOptionsMm: [190, 210, 230, 260],
    neckOffsetsMm: [-3.5, 0, 3.5, 7, 10.5],
    defaults: {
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
      cupScrews: true
    }
  }
};

export const HIP_SYSTEM_LIST = Object.values(HIP_SYSTEMS);

/**
 * Calcula las cotas geométricas reales en mm a partir de la configuración elegida.
 * El origen local (0, 0) es el Centro de Rotación (COR) de la cabeza femoral / cotilo.
 */
export function computeHipGeometryMm(item) {
  const spec = HIP_SYSTEMS[item.type] || HIP_SYSTEMS.hip_tha_uncemented;
  const isRev = spec.id === 'hip_revision';
  const size = Number(item.stemSize || spec.defaults.stemSize);

  // Ancho proximal (hombro-calcar) y distal del vástago en mm
  const proxWidthMm = isRev
    ? Math.max(19, size + 6)
    : spec.isMonoblock
    ? 17 + size * 2.2
    : 15 + size * 1.9;

  const distalWidthMm = isRev
    ? Math.max(10, size * 0.68)
    : spec.isMonoblock
    ? 8.5 + size * 1.1
    : 7.2 + size * 0.85;

  const stemLengthMm = isRev
    ? Number(item.stemLengthMm || spec.defaults.stemLengthMm)
    : Math.round((spec.defaults.stemLengthMm || 140) + (size - 3) * 6);

  // Offset femoral horizontal (distancia del eje diafisario al COR)
  const baseOffsetMm = isRev ? 42 : spec.isMonoblock ? 37 : 38 + (size - 3) * 1.3;
  const highOffsetBonus = item.lateralOffsetMode === 'high' ? 6 : 0;
  const ccdRad = ((item.ccdDeg || spec.defaults.ccdDeg || 130) * Math.PI) / 180;

  // Longitud del cuello desde el hombro-eje del vástago al COR
  const neckDelta = Number(item.neckOffsetMm || 0);
  const lateralOffsetMm = baseOffsetMm + highOffsetBonus + neckDelta * Math.sin(ccdRad);

  // Altura vertical desde la base del cuello (calcar) al COR
  const neckAngleFromHorizontal = ccdRad - Math.PI / 2; // ~35°–45°
  const neckVerticalRiseMm = lateralOffsetMm * Math.tan(neckAngleFromHorizontal);

  return {
    spec,
    headDiameterMm: Number(item.headMm || spec.defaults.headMm),
    innerHeadMm: Number(item.innerHeadMm || 28),
    cupOuterDiameterMm: spec.hasCup ? Number(item.cupMm || spec.defaults.cupMm) : 0,
    cupInclinationDeg: Number(item.cupInclinationDeg ?? 45),
    proxWidthMm,
    distalWidthMm,
    stemLengthMm,
    lateralOffsetMm,
    neckVerticalRiseMm,
    cementMantleMm:
      spec.id === 'hip_bipolar' && item.cementedVariant
        ? 2.0
        : spec.cementMantleMm || 0
  };
}

/**
 * Devuelve resumen clínico limpio para el Informe PDF y la Solicitud a Casa Comercial.
 */
export function describeHipProsthesis(item) {
  const geo = computeHipGeometryMm(item);
  const side = item.flipped === -1 ? 'Izquierda' : 'Derecha';
  const parts = [`${geo.spec.name} (${side})`];

  if (geo.spec.hasCup) {
    parts.push(`Cotilo Ø${geo.cupOuterDiameterMm} mm (${geo.cupInclinationDeg}°)`);
  }
  parts.push(
    geo.spec.isBipolar
      ? `Copa bipolar Ø${geo.headDiameterMm} mm`
      : `Cabeza Ø${geo.headDiameterMm} mm`
  );
  parts.push(
    geo.spec.id === 'hip_revision'
      ? `Vástago Ø${item.stemSize} × ${geo.stemLengthMm} mm`
      : `Vástago Talla ${item.stemSize} (CCD ${item.ccdDeg}°)`
  );
  if (!geo.spec.isMonoblock && item.neckOffsetMm) {
    parts.push(`Cuello ${item.neckOffsetMm > 0 ? '+' : ''}${item.neckOffsetMm} mm`);
  }
  return parts.join(' · ');
}
