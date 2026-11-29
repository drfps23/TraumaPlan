/**
 * TraumaPlan — Catálogo de Regiones Anatómicas e Ilustraciones SVG
 * Cada región corresponde a su propio módulo independiente en js/modules/
 */

export const ANATOMY_REGIONS = [
  {
    id: 'shoulder',
    name: 'Hombro y Húmero Proximal',
    shortName: 'Hombro',
    description: 'Cabeza humeral, tuberosidades, clavícula y articulación glenohumeral.',
    tags: ['CCD', 'Ángulo Crítico', 'Neer', 'Subacromial'],
    status: 'base',
    svg: `
      <svg viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg">
        <!-- Clavícula -->
        <path d="M10 18 C24 14, 38 14, 52 21" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/>
        <!-- Acromion y Escápula -->
        <path d="M52 21 L59 24 C54 27, 46 28, 39 27 L24 54 C20 46, 20 34, 29 26" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" opacity="0.65"/>
        <!-- Cabeza humeral y diáfisis proximal -->
        <circle cx="52" cy="36" r="10.5" fill="rgba(14,165,233,0.14)" stroke="currentColor" stroke-width="2.6"/>
        <path d="M44 43 L45 72 M60 44 L57 72" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>
        <!-- Referencia angular CCD -->
        <line x1="52" y1="36" x2="51" y2="68" stroke="#38bdf8" stroke-width="1.4" stroke-dasharray="3 3"/>
        <line x1="40" y1="29" x2="52" y2="36" stroke="#f59e0b" stroke-width="1.6"/>
        <circle cx="52" cy="36" r="2.2" fill="#f59e0b"/>
      </svg>
    `
  },
  {
    id: 'elbow',
    name: 'Húmero Distal y Codo',
    shortName: 'Codo',
    description: 'Paleta humeral, cóndilos, olécranon y cabeza radial.',
    tags: ['Baumann', 'Áng. Carga', 'Línea Humeral Ant.', 'Radiocapitelar'],
    status: 'base',
    svg: `
      <svg viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg">
        <!-- Húmero distal -->
        <path d="M32 8 L33 34 C29 37, 27 42, 31 45 C35 47, 45 47, 49 45 C53 42, 51 37, 47 34 L48 8" fill="rgba(14,165,233,0.12)" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/>
        <!-- Cúbito y radio proximal -->
        <path d="M30 49 L27 72 M38 49 L36 72" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/>
        <path d="M44 50 L49 72 M52 49 L58 72" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/>
        <!-- Línea articular y eje -->
        <line x1="40" y1="10" x2="40" y2="45" stroke="#38bdf8" stroke-width="1.4" stroke-dasharray="3 3"/>
        <line x1="25" y1="45" x2="55" y2="41" stroke="#f59e0b" stroke-width="1.6"/>
        <circle cx="40" cy="43" r="2.2" fill="#f59e0b"/>
      </svg>
    `
  },
  {
    id: 'wrist',
    name: 'Antebrazo y Muñeca',
    shortName: 'Muñeca',
    description: 'Radio distal, cúbito distal, carpo y pérdidas de inclinación post-fractura.',
    tags: ['Inclinación Radial', 'Inclinación Volar', 'Altura Radial', 'Varianza Cubital'],
    status: 'ready',
    svg: `
      <svg viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg">
        <!-- Radio distal -->
        <path d="M22 72 L24 44 C22 39, 19 34, 21 29 L41 35 C41 41, 39 45, 39 72" fill="rgba(14,165,233,0.14)" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/>
        <!-- Cúbito distal -->
        <path d="M47 72 L47 39 C47 35, 56 35, 56 39 L56 72" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round" opacity="0.75"/>
        <!-- Carpo esquemático -->
        <rect x="23" y="16" width="13" height="10" rx="4" stroke="currentColor" stroke-width="2" opacity="0.6"/>
        <rect x="38" y="18" width="12" height="10" rx="4" stroke="currentColor" stroke-width="2" opacity="0.6"/>
        <!-- Inclinación radial -->
        <line x1="18" y1="28" x2="44" y2="36" stroke="#f59e0b" stroke-width="1.8"/>
        <line x1="31" y1="32" x2="31" y2="70" stroke="#38bdf8" stroke-width="1.4" stroke-dasharray="3 3"/>
        <circle cx="31" cy="32" r="2.2" fill="#f59e0b"/>
      </svg>
    `
  },
  {
    id: 'diaphysis',
    name: 'Diáfisis (Huesos Largos)',
    shortName: 'Diáfisis',
    description: 'Fracturas diafisarias de fémur, tibia, húmero y cálculo de CORA.',
    tags: ['Varo/Valgo', 'Antecurvatum', 'Acortamiento', 'CORA'],
    status: 'base',
    svg: `
      <svg viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg">
        <!-- Segmento proximal -->
        <path d="M31 8 L33 36 L45 40 L45 8" fill="rgba(14,165,233,0.12)" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/>
        <!-- Segmento distal angulado -->
        <path d="M35 42 L47 45 L56 72 L43 72 Z" fill="rgba(14,165,233,0.12)" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/>
        <!-- Ejes y punto CORA -->
        <line x1="39" y1="8" x2="39" y2="54" stroke="#38bdf8" stroke-width="1.5" stroke-dasharray="3 3"/>
        <line x1="50" y1="72" x2="36" y2="32" stroke="#f59e0b" stroke-width="1.5" stroke-dasharray="3 3"/>
        <circle cx="39" cy="40" r="3" fill="#ef4444" stroke="#090d14" stroke-width="1"/>
      </svg>
    `
  },
  {
    id: 'hip',
    name: 'Cadera y Pelvis',
    shortName: 'Cadera',
    description: 'Acetábulo, cuello femoral, región trocantérea y planificación de clavos/DHS.',
    tags: ['CCD', 'Pauwels', 'Wiberg', 'TAD', 'Offset'],
    status: 'base',
    svg: `
      <svg viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg">
        <!-- Techo acetabular -->
        <path d="M12 18 C22 14, 38 15, 44 26 C35 24, 24 27, 20 38" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" opacity="0.7"/>
        <!-- Cabeza, cuello y fémur proximal -->
        <circle cx="32" cy="34" r="9.5" fill="rgba(14,165,233,0.14)" stroke="currentColor" stroke-width="2.5"/>
        <path d="M39 39 L51 45 C56 42, 60 46, 59 53 L58 72 M31 43 L44 53 L44 72" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
        <!-- Ángulo cervicodiafisario -->
        <line x1="32" y1="34" x2="51" y2="49" stroke="#f59e0b" stroke-width="1.6"/>
        <line x1="51" y1="49" x2="51" y2="72" stroke="#38bdf8" stroke-width="1.5" stroke-dasharray="3 3"/>
        <circle cx="51" cy="49" r="2.2" fill="#f59e0b"/>
      </svg>
    `
  },
  {
    id: 'knee',
    name: 'Rodilla (Fémur Distal / Tibia Prox.)',
    shortName: 'Rodilla',
    description: 'Ejes de Paley, platillos tibiales, CORA y osteotomías de apertura/cierre.',
    tags: ['mLDFA', 'mMPTA', 'HKA / MAD', 'Slope Tibial', 'CORA'],
    status: 'ready',
    svg: `
      <svg viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg">
        <!-- Fémur distal -->
        <path d="M30 8 L30 27 C24 31, 24 38, 31 39 C36 40, 38 36, 40 36 C42 36, 44 40, 49 39 C56 38, 56 31, 50 27 L50 8" fill="rgba(14,165,233,0.14)" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/>
        <!-- Tibia proximal -->
        <path d="M25 45 C25 43, 55 43, 55 45 C55 49, 49 52, 48 56 L47 72 M32 56 L33 72 M25 45 C25 49, 31 52, 32 56" fill="rgba(14,165,233,0.1)" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/>
        <!-- Eje mecánico y línea articular -->
        <line x1="40" y1="8" x2="40" y2="72" stroke="#38bdf8" stroke-width="1.5" stroke-dasharray="3 3"/>
        <line x1="22" y1="44" x2="58" y2="44" stroke="#f59e0b" stroke-width="1.6"/>
        <circle cx="40" cy="44" r="2.2" fill="#f59e0b"/>
      </svg>
    `
  },
  {
    id: 'ankleFoot',
    name: 'Tobillo y Pie',
    shortName: 'Tobillo / Pie',
    description: 'Mortaja tibioperonea, calcáneo, retropié y deformidades del antepié.',
    tags: ['LDTA', 'Talocrural', 'Böhler', 'Gissane', 'HVA / IMA'],
    status: 'base',
    svg: `
      <svg viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg">
        <!-- Tibia distal y maléolo medial -->
        <path d="M27 8 L27 42 L25 49 C25 51, 30 51, 31 46 L49 46 L49 8" fill="rgba(14,165,233,0.13)" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/>
        <!-- Peroné distal -->
        <path d="M55 8 L55 54 C55 57, 60 56, 60 52 L60 8" stroke="currentColor" stroke-width="2.2" opacity="0.75"/>
        <!-- Astrágalo -->
        <path d="M32 51 L50 51 L52 63 C45 66, 36 66, 30 63 Z" fill="rgba(14,165,233,0.1)" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round"/>
        <!-- Referencia LDTA -->
        <line x1="39" y1="8" x2="39" y2="46" stroke="#38bdf8" stroke-width="1.4" stroke-dasharray="3 3"/>
        <line x1="25" y1="46" x2="54" y2="46" stroke="#f59e0b" stroke-width="1.6"/>
        <circle cx="39" cy="46" r="2.2" fill="#f59e0b"/>
      </svg>
    `
  }
];

export function getRegionById(regionId) {
  return ANATOMY_REGIONS.find((r) => r.id === regionId) || ANATOMY_REGIONS[0];
}
