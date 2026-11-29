/**
 * TraumaPlan — Registro de Módulos Anatómicos y Herramientas Universales (universalTools.js)
 * Centraliza los 7 módulos anatómicos, herramientas geométricas base (Ángulo Libre,
 * 2 Ejes y Regla Lineal), buscador de herramientas y utilidades de formato/archivos.
 */

import {
  angle3Points,
  angleBetweenLines,
  midpoint,
  drawPoint,
  drawSegment,
  drawExtendedAxis,
  drawMeasurementBox
} from './geometry.js';

import { shoulderModule } from '../modules/shoulder.js';
import { elbowModule } from '../modules/elbow.js';
import { wristModule } from '../modules/wrist.js';
import { hipModule } from '../modules/hip.js';
import { kneeModule } from '../modules/knee.js';
import { diaphysisModule } from '../modules/diaphysis.js';
import { ankleModule } from '../modules/ankle.js';

import { coraTools } from '../surgery/coraEngine.js';
import { annotationTools } from '../surgery/annotationTools.js';

export const MODULE_REGISTRY = {
  shoulder: shoulderModule,
  elbow: elbowModule,
  wrist: wristModule,
  hip: hipModule,
  knee: kneeModule,
  diaphysis: diaphysisModule,
  ankle: ankleModule,
  ankle_foot: ankleModule,
  foot: ankleModule
};

const UNIQUE_MODULES = [
  shoulderModule,
  elbowModule,
  wristModule,
  hipModule,
  kneeModule,
  diaphysisModule,
  ankleModule
];

export function getModuleForRegion(regionId) {
  if (!regionId) return null;
  if (MODULE_REGISTRY[regionId]) return MODULE_REGISTRY[regionId];
  const lower = String(regionId).toLowerCase();
  if (lower.includes('ankle') || lower.includes('foot') || lower.includes('tobillo')) {
    return ankleModule;
  }
  return null;
}

export const UNIVERSAL_TOOLS = [
  {
    id: 'free_angle_3pt',
    name: 'Ángulo Libre (3 pts)',
    shortName: 'Ángulo Libre',
    fullName: 'Medición angular libre con vértice central (3 pts)',
    icon: '∠',
    pointsRequired: 3,
    requiresCalibration: false,
    pointLabels: ['A', 'V', 'B'],
    promptSteps: [
      'Paso 1/3: Marque el primer punto del ángulo (A).',
      'Paso 2/3: Marque el vértice del ángulo (V).',
      'Paso 3/3: Marque el extremo final del ángulo (B).'
    ],
    guideSvg: `
      <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
        <line x1="40" y1="22" x2="86" y2="66" stroke="#38bdf8" stroke-width="2"/>
        <line x1="86" y1="66" x2="146" y2="34" stroke="#38bdf8" stroke-width="2"/>
        <circle cx="40" cy="22" r="3.5" fill="#38bdf8"/><text x="26" y="20" fill="#38bdf8" font-size="9">A</text>
        <circle cx="86" cy="66" r="3.5" fill="#f59e0b"/><text x="82" y="80" fill="#f59e0b" font-size="9">Vértice</text>
        <circle cx="146" cy="34" r="3.5" fill="#38bdf8"/><text x="150" y="34" fill="#38bdf8" font-size="9">B</text>
      </svg>
    `,
    guideText: 'Mide cualquier ángulo anatómico colocando primero un extremo, luego el vértice y finalmente el otro extremo.',
    calculate(points) {
      const [a, v, b] = points;
      const deg = angle3Points(a, v, b);
      return {
        value: deg,
        displayValue: `${deg.toFixed(1)}°`,
        normalText: 'Referencia libre',
        deficitText: `Suplementario: ${(180 - deg).toFixed(1)}°`,
        status: 'info'
      };
    },
    draw(ctx, engine, m) {
      const [a, v, b] = m.points;
      const color = m.color || '#38bdf8';
      const lw = m.lineWidth || 2.2;

      drawSegment(ctx, engine, a, v, { color, width: lw });
      drawSegment(ctx, engine, v, b, { color, width: lw });
      drawPoint(ctx, engine, a, color, 'A');
      drawPoint(ctx, engine, v, color, 'V');
      drawPoint(ctx, engine, b, color, 'B');

      drawMeasurementBox(ctx, engine, m, v, { color, title: 'Ángulo Libre' });
    }
  },
  {
    id: 'free_two_axes',
    name: 'Ángulo entre 2 Ejes (4 pts)',
    shortName: '2 Ejes',
    fullName: 'Ángulo entre dos ejes óseos separados (4 pts)',
    icon: '✕',
    pointsRequired: 4,
    requiresCalibration: false,
    pointLabels: ['A1', 'A2', 'B1', 'B2'],
    promptSteps: [
      'Paso 1/4: Marque el inicio del Eje 1 (A1).',
      'Paso 2/4: Marque el fin del Eje 1 (A2).',
      'Paso 3/4: Marque el inicio del Eje 2 (B1).',
      'Paso 4/4: Marque el fin del Eje 2 (B2).'
    ],
    guideSvg: `
      <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
        <line x1="42" y1="16" x2="112" y2="74" stroke="#38bdf8" stroke-width="2"/>
        <line x1="138" y1="16" x2="64" y2="74" stroke="#f59e0b" stroke-width="2"/>
        <text x="20" y="20" fill="#38bdf8" font-size="9">Eje 1</text>
        <text x="140" y="20" fill="#f59e0b" font-size="9">Eje 2</text>
      </svg>
    `,
    guideText: 'Útil para medir angulaciones de fracturas o intersecciones entre dos ejes óseos separados.',
    calculate(points) {
      const [p1, p2, p3, p4] = points;
      const { acute, obtuse } = angleBetweenLines(p1, p2, p3, p4);
      return {
        value: acute,
        displayValue: `${acute.toFixed(1)}°`,
        normalText: 'Medición libre entre ejes',
        deficitText: `Ángulo agudo: ${acute.toFixed(1)}° | Obtuso: ${obtuse.toFixed(1)}°`,
        status: 'info'
      };
    },
    draw(ctx, engine, m) {
      const [p1, p2, p3, p4] = m.points;
      const color = m.color || '#38bdf8';
      const lw = m.lineWidth || 2.2;

      drawExtendedAxis(ctx, engine, p1, p2, 35, { color, width: lw, dashed: false });
      drawExtendedAxis(ctx, engine, p3, p4, 35, { color, width: lw, dashed: true });
      drawPoint(ctx, engine, p1, color, 'A1');
      drawPoint(ctx, engine, p2, color, 'A2');
      drawPoint(ctx, engine, p3, color, 'B1');
      drawPoint(ctx, engine, p4, color, 'B2');

      drawMeasurementBox(ctx, engine, m, midpoint(p2, p3), { color, title: 'Ángulo 2 Ejes' });
    }
  },
  {
    id: 'free_ruler_mm',
    name: 'Regla Lineal (mm / cm)',
    shortName: 'Regla Lineal',
    fullName: 'Distancia lineal calibrada en milímetros o centímetros',
    icon: '📐',
    pointsRequired: 2,
    requiresCalibration: true,
    pointLabels: ['P1', 'P2'],
    promptSteps: [
      'Paso 1/2: Marque el punto inicial de la distancia.',
      'Paso 2/2: Marque el punto final de la distancia.'
    ],
    guideSvg: `
      <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
        <line x1="36" y1="46" x2="144" y2="46" stroke="#10b981" stroke-width="2.4"/>
        <circle cx="36" cy="46" r="4" fill="#10b981"/>
        <circle cx="144" cy="46" r="4" fill="#10b981"/>
        <text x="58" y="34" fill="#10b981" font-size="10">Distancia (mm/cm)</text>
      </svg>
    `,
    guideText: 'Mide distancias reales calibradas (acortamiento, longitud de tornillo o desplazamiento cortical).',
    calculate(points, calibration) {
      const [p1, p2] = points;
      const mm = calibration.getDistanceMm(p1, p2);
      const isCm = calibration.getUnit() === 'cm';
      return {
        value: mm,
        displayValue: isCm ? `${(mm / 10).toFixed(2)} cm` : `${mm.toFixed(1)} mm`,
        normalText: 'Medición calibrada',
        deficitText: isCm ? `Equivalente: ${mm.toFixed(1)} mm` : `Equivalente: ${(mm / 10).toFixed(2)} cm`,
        status: 'info'
      };
    },
    draw(ctx, engine, m) {
      const [p1, p2] = m.points;
      const color = m.color || '#10b981';
      const lw = m.lineWidth || 2.2;

      drawSegment(ctx, engine, p1, p2, { color, width: lw });
      drawPoint(ctx, engine, p1, color, 'P1');
      drawPoint(ctx, engine, p2, color, 'P2');

      drawMeasurementBox(ctx, engine, m, midpoint(p1, p2), { color, title: 'Distancia' });
    }
  }
];

export function findToolById(toolId) {
  if (!toolId) return null;
  for (const mod of UNIQUE_MODULES) {
    const found = mod.tools?.find((t) => t.id === toolId);
    if (found) return found;
  }
  return (
    UNIVERSAL_TOOLS.find((t) => t.id === toolId) ||
    coraTools.find((t) => t.id === toolId) ||
    annotationTools.find((t) => t.id === toolId) ||
    null
  );
}

export function computeFormattedResult(tool, points, calibration) {
  const raw = tool.calculate(points, calibration);
  if (!raw) return raw;
  if (calibration.getUnit() !== 'cm') return raw;
  return {
    ...raw,
    displayValue: calibration.formatTextUnits(raw.displayValue),
    normalText: calibration.formatTextUnits(raw.normalText),
    deficitText: calibration.formatTextUnits(raw.deficitText)
  };
}

export function dataUrlToFile(dataUrl, fileName = 'radiografia.jpg') {
  const parts = String(dataUrl).split(',');
  const mimeMatch = parts[0].match(/:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
  const binary = atob(parts[1] || '');
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new File([bytes], fileName, { type: mime });
}

export function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}
