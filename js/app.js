/**
 * TraumaPlan — Controlador Principal de la Aplicación (app.js)
 * Conecta los 7 módulos anatómicos completos, fichas clínicas con técnica y bibliografía,
 * guía paso a paso en vivo, motores quirúrgicos (CORA/Osteotomía, Simulación Visual de
 * Osteotomía, Recorte de Fragmentos y Osteosíntesis con tornillos calibrables),
 * visor a pantalla completa, carrusel izquierdo, 32 colores y menú contextual.
 */

import { ANATOMY_REGIONS, getRegionById } from './data/anatomyIcons.js';
import { getClinicalGuide, ClinicalGuideModal } from './data/clinicalGuides.js';
import { CanvasEngine } from './core/canvasEngine.js';
import { CalibrationManager } from './core/calibration.js';
import { PointEditor } from './core/pointEditor.js';
import { DockMenuManager } from './core/dockMenu.js';
import { playSplashIntro } from './core/splashIntro.js';
import {
  TRAUMA_LOGO_SVG,
  getNextMeasurementColor,
  MeasurementContextMenu
} from './core/measurementStyle.js';
import {
  angle3Points,
  angleBetweenLines,
  midpoint,
  drawPoint,
  drawSegment,
  drawExtendedAxis,
  drawMeasurementBox
} from './core/geometry.js';

// Registro completo de los 7 módulos anatómicos dedicados
import { shoulderModule } from './modules/shoulder.js';
import { elbowModule } from './modules/elbow.js';
import { wristModule } from './modules/wrist.js';
import { hipModule } from './modules/hip.js';
import { kneeModule } from './modules/knee.js';
import { diaphysisModule } from './modules/diaphysis.js';
import { ankleModule } from './modules/ankle.js';

// Motores de Planificación Quirúrgica
import { coraTools } from './surgery/coraEngine.js';
import { FragmentManager } from './surgery/fragmentEngine.js';
import { ImplantManager } from './surgery/implantEngine.js';
import {
  findLatestCoraMeasurement,
  simulateOsteotomyFromCora
} from './surgery/osteotomySim.js';

const MODULE_REGISTRY = {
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

function getModuleForRegion(regionId) {
  if (!regionId) return null;
  if (MODULE_REGISTRY[regionId]) return MODULE_REGISTRY[regionId];
  const lower = String(regionId).toLowerCase();
  if (lower.includes('ankle') || lower.includes('foot') || lower.includes('tobillo')) {
    return ankleModule;
  }
  return null;
}

/* ============================================================
   HERRAMIENTAS UNIVERSALES (DISPONIBLES EN TODOS LOS MÓDULOS)
   ============================================================ */
const UNIVERSAL_TOOLS = [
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

      drawMeasurementBox(ctx, engine, m, v, {
        color,
        title: 'Ángulo Libre'
      });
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

      drawMeasurementBox(ctx, engine, m, midpoint(p2, p3), {
        color,
        title: 'Ángulo 2 Ejes'
      });
    }
  },
  {
    id: 'free_ruler_mm',
    name: 'Regla Lineal (mm)',
    shortName: 'Regla (mm)',
    fullName: 'Distancia lineal calibrada en milímetros',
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
        <text x="66" y="34" fill="#10b981" font-size="10">Distancia (mm)</text>
      </svg>
    `,
    guideText: 'Mide distancias reales en milímetros (acortamiento, longitud de tornillo o desplazamiento cortical). Requiere calibración.',
    calculate(points, calibration) {
      const [p1, p2] = points;
      const mm = calibration.getDistanceMm(p1, p2);
      return {
        value: mm,
        displayValue: `${mm.toFixed(1)} mm`,
        normalText: 'Medición calibrada',
        deficitText: `Distancia lineal real: ${(mm / 10).toFixed(2)} cm`,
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

      drawMeasurementBox(ctx, engine, m, midpoint(p1, p2), {
        color,
        title: 'Distancia'
      });
    }
  }
];

/* ============================================================
   ESTADO GLOBAL DE LA APLICACIÓN
   ============================================================ */
const state = {
  currentRegionId: null,
  activeTool: null,
  draftPoints: [],
  hoverPoint: null,
  measurements: [], // { id, tool, points, result, color, lineWidth, fontSize, customName, labelPos }
  nextMeasurementId: 1,
  colorCounter: 0
};

/* ============================================================
   REFERENCIAS DEL DOM
   ============================================================ */
const dom = {
  disclaimerModal: document.getElementById('disclaimer-modal'),
  disclaimerScrollBox: document.getElementById('disclaimer-scroll-box'),
  scrollHint: document.getElementById('scroll-hint'),
  acceptDisclaimerBtn: document.getElementById('accept-disclaimer-btn'),

  calibModal: document.getElementById('calibration-modal'),
  closeCalibModal: document.getElementById('close-calib-modal'),
  cancelCalibBtn: document.getElementById('cancel-calib-btn'),
  confirmCalibBtn: document.getElementById('confirm-calib-btn'),
  calibMmInput: document.getElementById('calib-mm-input'),
  calibPixelInfo: document.getElementById('calib-pixel-info'),
  calibPresetBtns: document.querySelectorAll('.chip-btn'),

  goHomeBtn: document.getElementById('go-home-btn'),
  activeModulePill: document.getElementById('active-module-pill'),
  changeRegionBtn: document.getElementById('change-region-btn'),
  rxFileInput: document.getElementById('rx-file-input'),
  selectorView: document.getElementById('module-selector-view'),
  anatomyGrid: document.getElementById('anatomy-grid'),
  workspaceView: document.getElementById('workspace-view'),

  startCalibBtn: document.getElementById('start-calib-btn'),
  calibStatusBadge: document.getElementById('calib-status-badge'),
  moduleToolsList: document.getElementById('module-tools-list'),
  brightnessSlider: document.getElementById('brightness-slider'),
  brightnessVal: document.getElementById('brightness-val'),
  contrastSlider: document.getElementById('contrast-slider'),
  contrastVal: document.getElementById('contrast-val'),
  rotationSlider: document.getElementById('rotation-slider'),
  rotationVal: document.getElementById('rotation-val'),
  rotateLeftBtn: document.getElementById('rotate-left-btn'),
  rotateResetBtn: document.getElementById('rotate-reset-btn'),
  rotateRightBtn: document.getElementById('rotate-right-btn'),
  invertRxBtn: document.getElementById('invert-rx-btn'),
  resetViewBtn: document.getElementById('reset-view-btn'),

  // Controles de Planificación Quirúrgica
  surgeryCoraBtns: document.querySelectorAll('[data-surgery-cora]'),
  surgeryCoraInfoBtns: document.querySelectorAll('[data-surgery-cora-info]'),
  simulateOsteotomyBtn: document.getElementById('btn-simulate-osteotomy'),
  cutFragmentBtn: document.getElementById('btn-cut-fragment'),
  addImplantBtns: document.querySelectorAll('[data-add-implant]'),
  surgeryStatusBadge: document.getElementById('surgery-status-badge'),
  clearSurgeryBtn: document.getElementById('btn-clear-surgery'),

  canvasStage: document.getElementById('canvas-stage'),
  canvas: document.getElementById('trauma-canvas'),
  emptyCanvasState: document.getElementById('empty-canvas-state'),
  emptyModuleIcon: document.getElementById('empty-module-icon'),
  emptyModuleTitle: document.getElementById('empty-module-title'),
  centerUploadBtn: document.getElementById('center-upload-btn'),
  measurementGuide: document.getElementById('measurement-guide'),
  guideTitle: document.getElementById('guide-title'),
  closeGuideBtn: document.getElementById('close-guide-btn'),
  guideDiagram: document.getElementById('guide-diagram'),
  guideActiveStep: document.getElementById('guide-active-step'),
  guideInstruction: document.getElementById('guide-instruction'),

  toolPromptText: document.getElementById('tool-prompt-text'),
  zoomIndicator: document.getElementById('zoom-indicator'),
  zoomOutBtn: document.getElementById('zoom-out-btn'),
  zoomInBtn: document.getElementById('zoom-in-btn'),
  undoBtn: document.getElementById('undo-btn'),
  clearAllBtn: document.getElementById('clear-all-btn'),
  resultsList: document.getElementById('results-list')
};

/* ============================================================
   INSTANCIAS DEL MOTOR
   ============================================================ */
const calibration = new CalibrationManager();
const pointEditor = new PointEditor();
const dockMenu = new DockMenuManager();

const clinicalGuideModal = new ClinicalGuideModal({
  onStartTool: (tool) => {
    selectTool(tool);
  }
});

const contextMenu = new MeasurementContextMenu({
  onChange: () => {
    renderResultsPanel();
    engine.render();
  },
  onDelete: (measurement) => {
    state.measurements = state.measurements.filter((item) => item.id !== measurement.id);
    pointEditor.clear();
    renderResultsPanel();
    setPrompt('Medición eliminada.');
    engine.render();
  }
});

const fragmentManager = new FragmentManager(dom.canvasStage, {
  onChange: () => {
    updateSurgeryStatusBadge();
    updateCanvasCursor();
    engine.render();
  },
  onStatus: (msg) => {
    setPrompt(msg);
  },
  onCutFinished: () => {
    if (dom.cutFragmentBtn) dom.cutFragmentBtn.classList.remove('active');
    updateSurgeryStatusBadge();
    updateCanvasCursor();
  }
});

const implantManager = new ImplantManager(dom.canvasStage, {
  onChange: () => {
    updateSurgeryStatusBadge();
    updateCanvasCursor();
    engine.render();
  },
  onStatus: (msg) => {
    setPrompt(msg);
  }
});

const engine = new CanvasEngine(dom.canvas, dom.canvasStage, {
  onImageLoaded: (_img, fileName) => {
    dom.emptyCanvasState.classList.add('hidden');
    resetImageControlsUI();
    calibration.reset();
    pointEditor.clear();
    fragmentManager.clearAll();
    implantManager.clearAll();
    contextMenu.close();
    clinicalGuideModal.close();
    dockMenu.close();
    deactivateCurrentTool();
    updateCalibrationBadge();
    updateSurgeryStatusBadge();
    state.measurements = [];
    state.colorCounter = 0;
    renderResultsPanel();
    updateCanvasCursor();
    setPrompt(`Radiografía "${fileName}" cargada. Toque "Medir" o "Cirugía" a la izquierda para empezar.`);
  },
  onZoomChange: (scale) => {
    dom.zoomIndicator.textContent = `${Math.round(scale * 100)}%`;
  },
  onRotationChange: (deg) => {
    if (dom.rotationSlider) dom.rotationSlider.value = Math.round(deg);
    if (dom.rotationVal) dom.rotationVal.textContent = `${Math.round(deg)}°`;
  },
  onRenderOverlay: (ctx, eng) => {
    renderAllOverlays(ctx, eng);
  },
  onPointerDown: ({ screenPt, imgPt, originalEvent }) => {
    handleCanvasPointerDown(screenPt, imgPt, originalEvent);
  },
  onPointerMove: ({ screenPt, imgPt, originalEvent }) => {
    handleCanvasPointerMove(screenPt, imgPt, originalEvent);
  },
  onPointerUp: () => {
    handleCanvasPointerUp();
  },
  onContextMenu: ({ screenPt, clientX, clientY }) => {
    handleCanvasContextMenu(screenPt, clientX, clientY);
  }
});

/* ============================================================
   0. EMBLEMA TRAUMATOLÓGICO EN TODA LA INTERFAZ
   ============================================================ */
function injectBrandLogos() {
  document.querySelectorAll('.brand-logo-slot').forEach((slot) => {
    slot.innerHTML = TRAUMA_LOGO_SVG;
  });
}

/* ============================================================
   1. AVISO LEGAL CON SCROLL OBLIGATORIO
   ============================================================ */
function initDisclaimer() {
  const box = dom.disclaimerScrollBox;
  const checkScroll = () => {
    const reachedBottom = box.scrollTop + box.clientHeight >= box.scrollHeight - 12;
    if (reachedBottom) {
      dom.acceptDisclaimerBtn.disabled = false;
      dom.scrollHint.textContent = 'Documento leído. Ya puede aceptar y continuar ✓';
      dom.scrollHint.classList.add('ready');
    }
  };

  box.addEventListener('scroll', checkScroll);
  requestAnimationFrame(checkScroll);

  dom.acceptDisclaimerBtn.addEventListener('click', () => {
    dom.disclaimerModal.classList.remove('active');
  });
}

/* ============================================================
   2. SELECTOR ANATÓMICO (7 MÓDULOS ACTIVOS)
   ============================================================ */
function renderAnatomySelector() {
  dom.anatomyGrid.innerHTML = '';

  ANATOMY_REGIONS.forEach((region) => {
    const mod = getModuleForRegion(region.id);
    const hasDedicated = Boolean(mod);
    const countLabel = hasDedicated ? `${mod.tools.length} mediciones` : 'Herram. Base';

    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'anatomy-card';

    card.innerHTML = `
      <div class="anatomy-card-icon">${region.svg}</div>
      <div class="anatomy-card-body">
        <div class="anatomy-card-header">
          <span class="anatomy-card-title">${region.name}</span>
          <span class="anatomy-card-badge ${hasDedicated ? '' : 'upcoming'}">
            ${hasDedicated ? countLabel : 'Herram. Base'}
          </span>
        </div>
        <p class="anatomy-card-desc">${region.description}</p>
        <div class="anatomy-card-tags">
          ${region.tags.map((t) => `<span class="anatomy-tag">${t}</span>`).join('')}
        </div>
      </div>
    `;

    card.addEventListener('click', () => openRegionWorkspace(region.id));
    dom.anatomyGrid.appendChild(card);
  });
}

function openRegionWorkspace(regionId) {
  const region = getRegionById(regionId);
  state.currentRegionId = region.id;
  deactivateCurrentTool();
  calibration.cancel();
  fragmentManager.cancelCutting();
  pointEditor.clear();
  contextMenu.close();
  clinicalGuideModal.close();
  dockMenu.close();

  dom.selectorView.classList.add('hidden');
  dom.workspaceView.classList.remove('hidden');

  dom.activeModulePill.textContent = region.shortName;
  dom.activeModulePill.classList.remove('hidden');

  dom.emptyModuleIcon.innerHTML = region.svg;
  dom.emptyModuleTitle.textContent = region.name;

  renderModuleTools(region.id);
  updateCanvasCursor();

  requestAnimationFrame(() => {
    engine.resize();
    if (engine.hasImage()) {
      engine.render();
      setPrompt(`Módulo ${region.shortName} activo. Abra "Medir" o "Cirugía" a la izquierda.`);
    } else {
      setPrompt(`Módulo ${region.shortName} listo. Cargue una radiografía desde su dispositivo.`);
    }
  });
}

function goHomeSelector() {
  deactivateCurrentTool();
  calibration.cancel();
  fragmentManager.cancelCutting();
  pointEditor.clear();
  contextMenu.close();
  clinicalGuideModal.close();
  dockMenu.close();

  dom.workspaceView.classList.add('hidden');
  dom.selectorView.classList.remove('hidden');
  dom.activeModulePill.classList.add('hidden');
}

/* ============================================================
   3. HERRAMIENTAS DEL MÓDULO (SIGLA + SUBTÍTULO + FICHA ⓘ)
   ============================================================ */
function renderModuleTools(regionId) {
  dom.moduleToolsList.innerHTML = '';
  const dedicated = getModuleForRegion(regionId)?.tools || [];

  const appendToolRow = (tool) => {
    const guide = getClinicalGuide(tool);
    const shortTitle = guide.shortTitle;
    const fullSubtitle = guide.fullName !== shortTitle ? guide.fullName : '';

    const row = document.createElement('div');
    row.style.cssText = 'display:flex;align-items:stretch;gap:5px;';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tool-btn';
    btn.dataset.toolId = tool.id;
    btn.style.flex = '1';
    btn.style.minWidth = '0';
    btn.innerHTML = `
      <span class="tool-icon">${tool.icon || '📐'}</span>
      <span class="tool-label" style="display:flex;flex-direction:column;min-width:0;line-height:1.25;">
        <span style="font-weight:700;font-size:12.5px;color:#f1f5f9;">${shortTitle}</span>
        ${fullSubtitle ? `<span style="font-size:10.5px;color:#94a3b8;font-weight:400;white-space:normal;">${fullSubtitle}</span>` : ''}
      </span>
      ${tool.requiresCalibration ? '<span class="soon-tag">mm</span>' : ''}
    `;
    btn.addEventListener('click', () => selectTool(tool));

    const infoBtn = document.createElement('button');
    infoBtn.type = 'button';
    infoBtn.title = `Protocolo, técnica paso a paso y bibliografía de ${shortTitle}`;
    infoBtn.setAttribute('aria-label', `Ver ficha técnica de ${shortTitle}`);
    infoBtn.textContent = 'ⓘ';
    infoBtn.style.cssText =
      'width:32px;flex-shrink:0;border-radius:6px;border:1px solid #253349;background:#111824;color:#38bdf8;font-size:14px;cursor:pointer;display:flex;align-items:center;justify-content:center;';
    infoBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      clinicalGuideModal.open(tool);
    });

    row.appendChild(btn);
    row.appendChild(infoBtn);
    dom.moduleToolsList.appendChild(row);
  };

  dedicated.forEach(appendToolRow);

  if (dedicated.length > 0) {
    const sep = document.createElement('div');
    sep.style.cssText = 'margin: 9px 0 4px; font-size: 10.5px; color: #64748b; text-transform: uppercase; letter-spacing: 0.6px; font-weight: 700;';
    sep.textContent = 'Herramientas Generales';
    dom.moduleToolsList.appendChild(sep);
  }

  UNIVERSAL_TOOLS.forEach(appendToolRow);
}

function selectTool(tool) {
  if (!engine.hasImage()) {
    dockMenu.close();
    setPrompt('Primero cargue una radiografía local para activar las mediciones.');
    return;
  }

  contextMenu.close();
  clinicalGuideModal.close();

  if (state.activeTool && state.activeTool.id === tool.id) {
    deactivateCurrentTool();
    dockMenu.close();
    setPrompt('Modo edición libre: mueva puntos, cuadros, fragmentos o implantes.');
    engine.render();
    return;
  }

  if (tool.requiresCalibration && !calibration.isCalibrated()) {
    dockMenu.open('calibration');
    setPrompt(`"${tool.shortName || tool.name}" requiere calibración. Pulse "Calibrar Escala (mm)" primero.`);
    return;
  }

  calibration.cancel();
  dom.startCalibBtn.classList.remove('active');
  fragmentManager.cancelCutting();
  if (dom.cutFragmentBtn) dom.cutFragmentBtn.classList.remove('active');
  fragmentManager.deselect();
  implantManager.deselect();
  pointEditor.clear();

  state.activeTool = tool;
  state.draftPoints = [];
  state.hoverPoint = null;

  highlightActiveToolButton(tool.id);
  dockMenu.close();
  showGuide(tool);
  updateCanvasCursor();
  setPrompt(tool.promptSteps?.[0] || `Marque ${tool.pointsRequired} puntos para ${tool.name}.`);
  engine.render();
}

function deactivateCurrentTool() {
  state.activeTool = null;
  state.draftPoints = [];
  state.hoverPoint = null;
  highlightActiveToolButton(null);
  hideGuide();
  updateCanvasCursor();
}

function highlightActiveToolButton(toolId) {
  dom.moduleToolsList.querySelectorAll('.tool-btn').forEach((btn) => {
    btn.classList.toggle('active', Boolean(toolId) && btn.dataset.toolId === toolId);
  });
  dom.surgeryCoraBtns.forEach((btn) => {
    btn.classList.toggle('active', Boolean(toolId) && btn.dataset.surgeryCora === toolId);
  });
}

function updateGuideActiveStep(tool, stepIndex) {
  if (!dom.guideActiveStep || !tool) return;
  const total = tool.pointsRequired || 0;
  const idx = Math.min(Math.max(0, stepIndex), Math.max(0, total - 1));
  const stepText =
    tool.promptSteps?.[idx] ||
    `Paso ${idx + 1}/${total}: Marque el siguiente punto anatómico.`;
  dom.guideActiveStep.textContent = stepText;
}

function showGuide(tool) {
  const g = getClinicalGuide(tool);
  dom.guideTitle.textContent = g.shortTitle;
  dom.guideDiagram.innerHTML = g.guideSvg || '';
  updateGuideActiveStep(tool, 0);

  dom.guideInstruction.innerHTML = `
    ${g.fullName && g.fullName !== g.shortTitle ? `<strong style="color:#e2e8f0;display:block;margin-bottom:3px;">${g.fullName}</strong>` : ''}
    <span style="display:block;">${tool.guideText || g.normalRange}</span>
    <button type="button" id="open-full-guide-inline" style="margin-top:6px;width:100%;padding:4px 7px;border-radius:5px;border:1px solid #2b4160;background:#111c2d;color:#38bdf8;font-size:10.5px;font-weight:700;cursor:pointer;">
      Ver técnica y bibliografía ⓘ
    </button>
  `;

  const openFullBtn = dom.guideInstruction.querySelector('#open-full-guide-inline');
  if (openFullBtn) {
    openFullBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      clinicalGuideModal.open(tool);
    });
  }

  dom.measurementGuide.classList.remove('hidden');
}

function hideGuide() {
  dom.measurementGuide.classList.add('hidden');
}

function runOsteotomySimulation(targetMeasurement = null) {
  if (!engine.hasImage()) {
    dockMenu.close();
    setPrompt('Cargue primero una radiografía local para simular la osteotomía.');
    return;
  }

  const coraM = targetMeasurement || findLatestCoraMeasurement(state.measurements);
  if (!coraM) {
    dockMenu.open('surgery');
    setPrompt('Primero trace una medición CORA · Apertura o CORA · Cierre para simular la osteotomía.');
    return;
  }

  deactivateCurrentTool();
  calibration.cancel();
  dom.startCalibBtn.classList.remove('active');
  if (dom.cutFragmentBtn) dom.cutFragmentBtn.classList.remove('active');
  implantManager.deselect();
  pointEditor.clear();
  contextMenu.close();
  clinicalGuideModal.close();
  dockMenu.close();

  const res = simulateOsteotomyFromCora(coraM, engine, fragmentManager);
  if (!res.ok) {
    setPrompt(res.message);
  }
}

function updateSurgeryStatusBadge() {
  const fragCount = fragmentManager.fragments.length;
  const impCount = implantManager.getCount();
  const hasAny = fragCount > 0 || impCount > 0;

  if (dom.surgeryStatusBadge) {
    dom.surgeryStatusBadge.classList.toggle('hidden', !hasAny);
    dom.surgeryStatusBadge.textContent = `${fragCount} fragmento${fragCount === 1 ? '' : 's'} · ${impCount} implante${impCount === 1 ? '' : 's'}`;
  }
  if (dom.clearSurgeryBtn) {
    dom.clearSurgeryBtn.classList.toggle('hidden', !hasAny);
  }
}

function updateCanvasCursor() {
  if (engine.spacePressed) return;

  const fragCursor = fragmentManager.getCursor();
  if (fragCursor) {
    dom.canvas.style.cursor = fragCursor;
    return;
  }

  const impCursor = implantManager.getCursor();
  if (impCursor) {
    dom.canvas.style.cursor = impCursor;
    return;
  }

  const editorCursor = pointEditor.getCursor();
  if (editorCursor) {
    dom.canvas.style.cursor = editorCursor;
    return;
  }

  if (calibration.isActive || state.activeTool) {
    dom.canvas.style.cursor = 'crosshair';
    return;
  }

  dom.canvas.style.cursor = engine.hasImage() ? 'grab' : 'default';
}

/* ============================================================
   4. INTERACCIÓN SOBRE EL LIENZO
   ============================================================ */
function handleCanvasPointerDown(screenPt, imgPt, originalEvent) {
  const pointerType = originalEvent?.pointerType || 'mouse';
  if (contextMenu.isOpen()) {
    contextMenu.close();
  }

  // Prioridad 1: Recorte poligonal de fragmento activo
  if (fragmentManager.isCutting) {
    fragmentManager.handleCutPointerDown(screenPt, imgPt, engine, pointerType);
    updateCanvasCursor();
    engine.render();
    return;
  }

  // Prioridad 2: Modo calibración activo
  if (calibration.isActive) {
    const res = calibration.handlePointerDown(imgPt);
    if (res.status === 'first-point') {
      setPrompt('Calibración (2/2): Marque el extremo opuesto del objeto de referencia.');
    } else if (res.status === 'too-short') {
      setPrompt('Línea demasiado corta. Marque el extremo opuesto con mayor precisión.');
    } else if (res.status === 'ready-for-input') {
      dom.startCalibBtn.classList.remove('active');
      openCalibrationModal(res.pixelDistance);
    }
    updateCanvasCursor();
    engine.render();
    return;
  }

  // Prioridad 3: Modo edición libre (puntos, cuadros, implantes, fragmentos o pan)
  if (!state.activeTool) {
    // 3a. Puntos y cuadros de mediciones
    const startedPointDrag = pointEditor.tryStartDrag(
      screenPt,
      state.measurements,
      calibration,
      engine,
      pointerType
    );
    if (startedPointDrag) {
      fragmentManager.deselect();
      implantManager.deselect();
      const msg =
        pointEditor.draggingTarget?.type === 'label'
          ? 'Arrastre el cuadro de resultado libremente (puede sacarlo fuera de la radiografía).'
          : 'Arrastre el punto para afinar la medición. Suelte para fijar la nueva posición.';
      setPrompt(msg);
      updateCanvasCursor();
      engine.render();
      return;
    }

    // 3b. Plantillas de osteosíntesis y puntas de tornillos calibrables
    const startedImplantDrag = implantManager.tryStartDrag(
      screenPt,
      imgPt,
      engine,
      calibration,
      pointerType
    );
    if (startedImplantDrag) {
      fragmentManager.deselect();
      updateCanvasCursor();
      engine.render();
      return;
    }

    // 3c. Fragmentos óseos recortados y simulaciones de osteotomía
    const startedFragDrag = fragmentManager.tryStartDrag(
      screenPt,
      imgPt,
      engine,
      pointerType
    );
    if (startedFragDrag) {
      updateCanvasCursor();
      engine.render();
      return;
    }

    // 3d. Arrastrar zona libre -> pan de la radiografía
    engine.startPan(screenPt);
    return;
  }

  // Prioridad 4: Herramienta de medición o CORA activa -> registrar punto
  const tool = state.activeTool;
  state.draftPoints.push({ x: imgPt.x, y: imgPt.y });
  const count = state.draftPoints.length;

  if (count < tool.pointsRequired) {
    const nextStep = tool.promptSteps?.[count] || `Paso ${count + 1}/${tool.pointsRequired}: Marque el siguiente punto.`;
    updateGuideActiveStep(tool, count);
    setPrompt(nextStep);
    engine.render();
    return;
  }

  // Medición completada
  const assignedColor = getNextMeasurementColor(state.colorCounter++);
  const result = tool.calculate(state.draftPoints, calibration);
  const isCora = tool.id === 'surgery_cora_opening' || tool.id === 'surgery_cora_closing';

  state.measurements.push({
    id: state.nextMeasurementId++,
    tool,
    points: [...state.draftPoints],
    result,
    color: assignedColor,
    lineWidth: 2.2,
    fontSize: 12,
    customName: '',
    labelPos: null
  });

  deactivateCurrentTool();
  renderResultsPanel();
  setPrompt(
    isCora
      ? `${tool.shortName}: ${result.displayValue} — Abra "Cirugía" o "Datos" y pulse "⚡ Simular Osteotomía" para ver la corrección.`
      : `${tool.shortName || tool.name}: ${result.displayValue} — Arrastre puntos/cuadro o abra "Datos".`
  );
  engine.render();
}

function handleCanvasPointerMove(screenPt, imgPt, originalEvent) {
  const pointerType = originalEvent?.pointerType || 'mouse';

  if (pointEditor.isDragging()) {
    const res = pointEditor.updateDrag(screenPt, imgPt, state.measurements, calibration, engine);
    if (res.updated) {
      if (res.recalibrated) {
        updateCalibrationBadge();
        implantManager.refreshCalibration(calibration);
        recalculateAllMeasurements();
      }
      if (!res.isLabelMove) {
        renderResultsPanel();
      }
      engine.render();
    }
    return;
  }

  if (implantManager.isDragging()) {
    if (implantManager.updateDrag(imgPt)) {
      engine.render();
    }
    return;
  }

  if (fragmentManager.isDragging()) {
    if (fragmentManager.updateDrag(imgPt)) {
      engine.render();
    }
    return;
  }

  if (fragmentManager.isCutting) {
    if (fragmentManager.handleCutPointerMove(screenPt, imgPt, engine, pointerType)) {
      engine.render();
    }
    return;
  }

  if (calibration.isActive) {
    if (calibration.handlePointerMove(imgPt)) {
      engine.render();
    }
    return;
  }

  if (state.activeTool && state.draftPoints.length > 0) {
    state.hoverPoint = { x: imgPt.x, y: imgPt.y };
    engine.render();
    return;
  }

  if (!state.activeTool) {
    const pHover = pointEditor.updateHover(screenPt, state.measurements, calibration, engine, pointerType);
    const iHover = implantManager.updateHover(screenPt, imgPt, engine, calibration, pointerType);
    const fHover = fragmentManager.updateHover(screenPt, imgPt, engine, pointerType);
    updateCanvasCursor();
    if (pHover || iHover || fHover) {
      engine.render();
    }
  }
}

function handleCanvasPointerUp() {
  if (pointEditor.isDragging()) {
    const { moved, type } = pointEditor.endDrag();
    updateCanvasCursor();
    if (moved) {
      setPrompt(
        type === 'label'
          ? 'Cuadro reubicado. Clic derecho o "Datos" → ✎ para cambiar nombre, color o grosor.'
          : 'Medición afinada correctamente.'
      );
    }
    engine.render();
    return;
  }

  if (implantManager.isDragging()) {
    implantManager.endDrag();
    updateCanvasCursor();
    engine.render();
    return;
  }

  if (fragmentManager.isDragging()) {
    fragmentManager.endDrag();
    updateCanvasCursor();
    engine.render();
  }
}

function handleCanvasContextMenu(screenPt, clientX, clientY) {
  if (calibration.isActive || state.activeTool || fragmentManager.isCutting) return;

  const targetMeasurement = pointEditor.findMeasurementAt(screenPt, state.measurements, engine);
  if (targetMeasurement) {
    dockMenu.close();
    contextMenu.open(targetMeasurement, clientX, clientY);
  } else {
    contextMenu.close();
  }
}

/* ============================================================
   5. RENDERIZADO DE CAPAS EN EL CANVAS
   ============================================================ */
function renderAllOverlays(ctx, eng) {
  // 1. Fragmentos óseos recortados y simulaciones de osteotomía
  fragmentManager.draw(ctx, eng, calibration);

  // 2. Línea de calibración
  calibration.draw(ctx, eng);

  // 3. Mediciones anatómicas y CORA/Osteotomías
  state.measurements.forEach((m) => {
    if (typeof m.tool.draw === 'function') {
      m.tool.draw(ctx, eng, m);
    }
  });

  // 4. Plantillas paramétricas de osteosíntesis y tornillos calibrables
  implantManager.draw(ctx, eng, calibration);

  // 5. Trazo en borrador de herramienta activa
  if (state.activeTool && state.draftPoints.length > 0) {
    const pts = state.draftPoints;
    const labels = state.activeTool.pointLabels || [];
    const previewColor = getNextMeasurementColor(state.colorCounter);

    if (typeof state.activeTool.drawDraft === 'function') {
      state.activeTool.drawDraft(ctx, eng, pts, state.hoverPoint, previewColor);
    } else {
      if (state.activeTool.pointsRequired === 4) {
        if (pts.length >= 2) {
          drawSegment(ctx, eng, pts[0], pts[1], { color: previewColor, width: 1.8, dashed: true });
        }
        if (pts.length === 1 && state.hoverPoint) {
          drawSegment(ctx, eng, pts[0], state.hoverPoint, { color: previewColor, width: 1.4, dashed: true });
        }
        if (pts.length === 3 && state.hoverPoint) {
          drawSegment(ctx, eng, pts[2], state.hoverPoint, { color: previewColor, width: 1.4, dashed: true });
        }
      } else {
        for (let i = 0; i < pts.length - 1; i++) {
          drawSegment(ctx, eng, pts[i], pts[i + 1], { color: previewColor, width: 1.8, dashed: true });
        }
        if (state.hoverPoint) {
          drawSegment(ctx, eng, pts[pts.length - 1], state.hoverPoint, { color: previewColor, width: 1.4, dashed: true });
        }
      }

      pts.forEach((pt, idx) => {
        drawPoint(ctx, eng, pt, previewColor, labels[idx] || `P${idx + 1}`);
      });
    }
  }

  // 6. Mira del editor de puntos y cuadros
  pointEditor.draw(ctx, eng);
}

/* ============================================================
   6. PANEL DE RESULTADOS (SIGLA + PROTOCOLO ⓘ + EDICIÓN ✎ + SIMULAR CORA)
   ============================================================ */
function recalculateAllMeasurements() {
  state.measurements.forEach((m) => {
    if (m.tool.requiresCalibration || m.tool.isSurgical) {
      m.result = m.tool.calculate(m.points, calibration);
    }
  });
}

function renderResultsPanel() {
  dockMenu.setResultsCount(state.measurements.length);

  if (state.measurements.length === 0) {
    dom.resultsList.innerHTML = `
      <div class="results-empty">
        Aún no hay mediciones trazadas en esta radiografía.
      </div>
    `;
    return;
  }

  dom.resultsList.innerHTML = '';

  state.measurements.forEach((m) => {
    const card = document.createElement('div');
    const statusClass =
      m.result.status === 'normal'
        ? 'status-normal'
        : m.result.status === 'mild'
        ? 'status-mild'
        : m.result.status === 'severe'
        ? 'status-severe'
        : '';

    const guide = getClinicalGuide(m.tool);
    const displayName = m.customName || guide.shortTitle;
    const subtitle = guide.fullName !== guide.shortTitle ? guide.fullName : '';
    const dotColor = m.color || '#38bdf8';
    const isCora = m.tool.id === 'surgery_cora_opening' || m.tool.id === 'surgery_cora_closing';

    card.className = `result-card ${statusClass}`;
    card.innerHTML = `
      <div class="result-card-top">
        <span class="result-name" style="display:flex;align-items:flex-start;gap:7px;">
          <span style="width:10px;height:10px;margin-top:4px;border-radius:50%;background:${dotColor};display:inline-block;flex-shrink:0;"></span>
          <span style="display:flex;flex-direction:column;">
            <span>${displayName}</span>
            ${subtitle ? `<span style="font-size:10.5px;color:#94a3b8;font-weight:400;">${subtitle}</span>` : ''}
          </span>
        </span>
        <div style="display:flex;align-items:center;gap:3px;flex-shrink:0;">
          <button type="button" class="result-info-btn" title="Ver protocolo clínico y bibliografía" style="background:transparent;border:none;color:#38bdf8;cursor:pointer;font-size:13px;padding:2px 5px;border-radius:4px;">ⓘ</button>
          <button type="button" class="result-edit-btn" title="Editar nombre, color y grosor" style="background:transparent;border:none;color:#94a3b8;cursor:pointer;font-size:13px;padding:2px 5px;border-radius:4px;">✎</button>
          <button type="button" class="result-delete-btn" title="Eliminar medición">×</button>
        </div>
      </div>
      <div class="result-value-row">
        <span class="result-measured">${m.result.displayValue}</span>
        <span class="result-normal">Normal: ${m.result.normalText}</span>
      </div>
      <div class="result-deficit">${m.result.deficitText}</div>
      ${
        isCora
          ? `<button type="button" class="result-sim-btn" style="margin-top:7px;width:100%;padding:5px 8px;border-radius:6px;border:1px solid rgba(16,185,129,0.5);background:rgba(16,185,129,0.14);color:#6ee7b7;font-size:11.5px;font-weight:700;cursor:pointer;">⚡ Simular Osteotomía visualmente</button>`
          : ''
      }
    `;

    card.querySelector('.result-info-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      clinicalGuideModal.open(m.tool);
    });

    card.querySelector('.result-edit-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      const rect = e.currentTarget.getBoundingClientRect();
      contextMenu.open(m, rect.right + 10, rect.top);
    });

    card.querySelector('.result-delete-btn').addEventListener('click', () => {
      state.measurements = state.measurements.filter((item) => item.id !== m.id);
      pointEditor.clear();
      contextMenu.close();
      renderResultsPanel();
      engine.render();
    });

    if (isCora) {
      card.querySelector('.result-sim-btn')?.addEventListener('click', (e) => {
        e.stopPropagation();
        runOsteotomySimulation(m);
      });
    }

    dom.resultsList.appendChild(card);
  });
}

/* ============================================================
   7. FLUJO DEL MODAL DE CALIBRACIÓN
   ============================================================ */
function openCalibrationModal(pixelDistance) {
  dom.calibPixelInfo.textContent = `Distancia medida en la imagen: ${pixelDistance.toFixed(1)} px`;
  dom.calibModal.classList.add('active');
  dom.calibMmInput.focus();
  dom.calibMmInput.select();
}

function closeCalibrationModal(discard = true) {
  dom.calibModal.classList.remove('active');
  if (discard) {
    calibration.discardPending();
    updateCanvasCursor();
    engine.render();
  }
}

function updateCalibrationBadge() {
  const isCalib = calibration.isCalibrated();
  dockMenu.setCalibrationState(isCalib);

  if (isCalib) {
    const ref = calibration.referenceLine;
    dom.calibStatusBadge.className = 'status-badge status-ok';
    dom.calibStatusBadge.textContent = `Calibrado (${ref.realMm} mm · ${calibration.pixelsPerMm.toFixed(2)} px/mm)`;
  } else {
    dom.calibStatusBadge.className = 'status-badge status-warn';
    dom.calibStatusBadge.textContent = 'Sin calibrar (solo ángulos)';
  }
}

/* ============================================================
   8. UTILIDADES Y ENLACE DE EVENTOS DE INTERFAZ
   ============================================================ */
function setPrompt(text) {
  dom.toolPromptText.textContent = text;
}

function resetImageControlsUI() {
  dom.brightnessSlider.value = 100;
  dom.brightnessVal.textContent = '100%';
  dom.contrastSlider.value = 100;
  dom.contrastVal.textContent = '100%';
  if (dom.rotationSlider) dom.rotationSlider.value = 0;
  if (dom.rotationVal) dom.rotationVal.textContent = '0°';
  dom.invertRxBtn.textContent = 'Invertir';
}

function bindUIEvents() {
  dom.goHomeBtn.addEventListener('click', goHomeSelector);
  dom.changeRegionBtn.addEventListener('click', goHomeSelector);

  dom.centerUploadBtn.addEventListener('click', () => dom.rxFileInput.click());
  dom.rxFileInput.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (file) {
      engine.loadFile(file);
      e.target.value = '';
    }
  });

  // Calibración
  dom.startCalibBtn.addEventListener('click', () => {
    if (!engine.hasImage()) {
      dockMenu.close();
      setPrompt('Cargue primero una radiografía local para calibrar la escala.');
      return;
    }

    contextMenu.close();
    clinicalGuideModal.close();

    if (calibration.isActive) {
      calibration.cancel();
      dom.startCalibBtn.classList.remove('active');
      updateCanvasCursor();
      setPrompt('Calibración cancelada.');
      engine.render();
      return;
    }

    deactivateCurrentTool();
    fragmentManager.cancelCutting();
    if (dom.cutFragmentBtn) dom.cutFragmentBtn.classList.remove('active');
    fragmentManager.deselect();
    implantManager.deselect();
    pointEditor.clear();
    dockMenu.close();

    calibration.start();
    dom.startCalibBtn.classList.add('active');
    updateCanvasCursor();
    setPrompt('Calibración (1/2): Marque un extremo de la esfera (25 mm), regla o implante.');
    engine.render();
  });

  dom.calibPresetBtns.forEach((chip) => {
    chip.addEventListener('click', () => {
      dom.calibMmInput.value = chip.dataset.mm;
      dom.calibPresetBtns.forEach((c) => c.classList.remove('active'));
      chip.classList.add('active');
    });
  });

  dom.closeCalibModal.addEventListener('click', () => closeCalibrationModal(true));
  dom.cancelCalibBtn.addEventListener('click', () => closeCalibrationModal(true));

  dom.confirmCalibBtn.addEventListener('click', () => {
    const mmValue = parseFloat(dom.calibMmInput.value);
    const res = calibration.applyCalibration(mmValue);
    if (!res) {
      dom.calibMmInput.focus();
      return;
    }

    closeCalibrationModal(false);
    updateCalibrationBadge();
    updateCanvasCursor();
    implantManager.refreshCalibration(calibration);
    recalculateAllMeasurements();
    renderResultsPanel();
    setPrompt(`Escala calibrada (${res.realMm} mm). Mediciones en mm, CORA y plantillas a escala real.`);
    engine.render();
  });

  // Planificación Quirúrgica: CORA Apertura / Cierre
  dom.surgeryCoraBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const toolId = btn.dataset.surgeryCora;
      const tool = coraTools.find((t) => t.id === toolId);
      if (tool) selectTool(tool);
    });
  });

  dom.surgeryCoraInfoBtns.forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const toolId = btn.dataset.surgeryCoraInfo;
      const tool = coraTools.find((t) => t.id === toolId);
      if (tool) clinicalGuideModal.open(tool);
    });
  });

  // Planificación Quirúrgica: Simular Osteotomía visualmente desde CORA
  if (dom.simulateOsteotomyBtn) {
    dom.simulateOsteotomyBtn.addEventListener('click', () => {
      runOsteotomySimulation(null);
    });
  }

  // Planificación Quirúrgica: Recortar Fragmento
  if (dom.cutFragmentBtn) {
    dom.cutFragmentBtn.addEventListener('click', () => {
      if (!engine.hasImage()) {
        dockMenu.close();
        setPrompt('Cargue primero una radiografía local para recortar un fragmento.');
        return;
      }

      contextMenu.close();
      clinicalGuideModal.close();

      if (fragmentManager.isCutting) {
        fragmentManager.cancelCutting();
        dom.cutFragmentBtn.classList.remove('active');
        setPrompt('Recorte de fragmento cancelado.');
        return;
      }

      deactivateCurrentTool();
      calibration.cancel();
      dom.startCalibBtn.classList.remove('active');
      implantManager.deselect();
      pointEditor.clear();
      dockMenu.close();

      dom.cutFragmentBtn.classList.add('active');
      fragmentManager.startCutting();
    });
  }

  // Planificación Quirúrgica: Plantillas de Osteosíntesis
  dom.addImplantBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!engine.hasImage()) {
        dockMenu.close();
        setPrompt('Cargue primero una radiografía local para insertar plantillas de osteosíntesis.');
        return;
      }

      const type = btn.dataset.addImplant;
      deactivateCurrentTool();
      calibration.cancel();
      dom.startCalibBtn.classList.remove('active');
      fragmentManager.cancelCutting();
      if (dom.cutFragmentBtn) dom.cutFragmentBtn.classList.remove('active');
      fragmentManager.deselect();
      contextMenu.close();
      dockMenu.close();

      implantManager.addImplant(type, engine, calibration);
    });
  });

  // Limpiar solo fragmentos e implantes
  if (dom.clearSurgeryBtn) {
    dom.clearSurgeryBtn.addEventListener('click', () => {
      fragmentManager.clearAll();
      implantManager.clearAll();
      if (dom.cutFragmentBtn) dom.cutFragmentBtn.classList.remove('active');
      updateSurgeryStatusBadge();
      updateCanvasCursor();
      setPrompt('Fragmentos e implantes eliminados. Las mediciones y la calibración se conservan.');
      engine.render();
    });
  }

  // Ajustes de imagen
  dom.brightnessSlider.addEventListener('input', (e) => {
    dom.brightnessVal.textContent = `${e.target.value}%`;
    engine.setBrightness(e.target.value);
  });

  dom.contrastSlider.addEventListener('input', (e) => {
    dom.contrastVal.textContent = `${e.target.value}%`;
    engine.setContrast(e.target.value);
  });

  if (dom.rotationSlider) {
    dom.rotationSlider.addEventListener('input', (e) => {
      engine.setRotation(parseFloat(e.target.value));
    });
  }

  if (dom.rotateLeftBtn) {
    dom.rotateLeftBtn.addEventListener('click', () => engine.rotateBy(-90));
  }

  if (dom.rotateRightBtn) {
    dom.rotateRightBtn.addEventListener('click', () => engine.rotateBy(90));
  }

  if (dom.rotateResetBtn) {
    dom.rotateResetBtn.addEventListener('click', () => engine.setRotation(0));
  }

  dom.invertRxBtn.addEventListener('click', () => {
    if (!engine.hasImage()) return;
    const isInv = engine.toggleInvert();
    dom.invertRxBtn.textContent = isInv ? 'Normal' : 'Invertir';
  });

  dom.resetViewBtn.addEventListener('click', () => engine.fitToScreen());
  dom.closeGuideBtn.addEventListener('click', hideGuide);

  // Barra inferior
  dom.zoomInBtn.addEventListener('click', () => engine.zoomAt(1.2));
  dom.zoomOutBtn.addEventListener('click', () => engine.zoomAt(1 / 1.2));

  dom.undoBtn.addEventListener('click', () => {
    if (fragmentManager.isCutting && fragmentManager.undoCutPoint()) {
      return;
    }

    if (calibration.isActive && calibration.draftPoints.length > 0) {
      calibration.draftPoints.pop();
      setPrompt('Calibración (1/2): Marque el primer extremo del objeto de referencia.');
      engine.render();
      return;
    }

    if (state.draftPoints.length > 0) {
      state.draftPoints.pop();
      const idx = state.draftPoints.length;
      if (state.activeTool) {
        updateGuideActiveStep(state.activeTool, idx);
      }
      setPrompt(state.activeTool?.promptSteps?.[idx] || 'Punto deshecho. Continúe marcando.');
      engine.render();
      return;
    }

    if (state.measurements.length > 0) {
      state.measurements.pop();
      pointEditor.clear();
      contextMenu.close();
      renderResultsPanel();
      setPrompt('Última medición eliminada.');
      engine.render();
    }
  });

  dom.clearAllBtn.addEventListener('click', () => {
    deactivateCurrentTool();
    pointEditor.clear();
    contextMenu.close();
    state.measurements = [];
    state.colorCounter = 0;
    renderResultsPanel();
    setPrompt('Mediciones limpiadas. Calibración, fragmentos e implantes se conservan.');
    engine.render();
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (clinicalGuideModal.isOpen()) {
        clinicalGuideModal.close();
        return;
      }
      if (contextMenu.isOpen()) {
        contextMenu.close();
        return;
      }
      if (dom.calibModal.classList.contains('active')) {
        closeCalibrationModal(true);
        return;
      }
      if (fragmentManager.isCutting) {
        fragmentManager.cancelCutting();
        if (dom.cutFragmentBtn) dom.cutFragmentBtn.classList.remove('active');
        setPrompt('Recorte de fragmento cancelado.');
        return;
      }
      if (calibration.isActive) {
        calibration.cancel();
        dom.startCalibBtn.classList.remove('active');
        updateCanvasCursor();
        setPrompt('Calibración cancelada.');
        engine.render();
        return;
      }
      if (state.activeTool) {
        deactivateCurrentTool();
        setPrompt('Trazo cancelado. Modo edición activo.');
        engine.render();
        return;
      }
      if (implantManager.deselect() || fragmentManager.deselect()) {
        engine.render();
      }
    }
  });
}

/* ============================================================
   INICIALIZACIÓN
   ============================================================ */
injectBrandLogos();
initDisclaimer();
renderAnatomySelector();
bindUIEvents();
updateCalibrationBadge();
updateSurgeryStatusBadge();
playSplashIntro();
