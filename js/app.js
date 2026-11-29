/**
 * TraumaPlan — Controlador Principal de la Aplicación (app.js)
 * Conecta los 7 módulos anatómicos, guías paso a paso en vivo, motores quirúrgicos
 * (Anotaciones y Canal Medular, CORA/Osteotomía, Simulación Visual, Recorte de Fragmentos,
 * Reducción al Implante, Osteosíntesis estándar y especial escalable con tornillos calibrables),
 * Solicitud a Casa Comercial (Plan A / Plan B / Biomaterial),
 * unidades globales mm/cm, Ficha de Paciente, fases Pre-Op / Post-Op con Comparativa,
 * modal unificado "Guardar y Exportar Estudio" (PNG / .trauma / PDF),
 * Perfiles IndexedDB, Configuraciones, Candado de capas, Ventana/Nivel PACS,
 * edición por pulsación larga en móvil e historial secuencial Deshacer / Limpiar / Eliminar.
 */

import { ANATOMY_REGIONS, getRegionById } from './data/anatomyIcons.js';
import { getClinicalGuide, ClinicalGuideModal } from './data/clinicalGuides.js';
import { CanvasEngine } from './core/canvasEngine.js';
import { CalibrationManager } from './core/calibration.js';
import { PointEditor } from './core/pointEditor.js';
import { DockMenuManager } from './core/dockMenu.js';
import { SettingsManager } from './core/settingsManager.js';
import { ProfilesManager, extractImageDataUrl } from './core/profilesManager.js';
import { PatientManager } from './core/patientManager.js';
import { ReportGenerator } from './core/reportGenerator.js';
import { ExportManager } from './core/exportManager.js';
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
  distance,
  drawPoint,
  drawSegment,
  drawExtendedAxis,
  drawMeasurementBox
} from './core/geometry.js';

// 7 módulos anatómicos dedicados
import { shoulderModule } from './modules/shoulder.js';
import { elbowModule } from './modules/elbow.js';
import { wristModule } from './modules/wrist.js';
import { hipModule } from './modules/hip.js';
import { kneeModule } from './modules/knee.js';
import { diaphysisModule } from './modules/diaphysis.js';
import { ankleModule } from './modules/ankle.js';

// Motores de Planificación Quirúrgica
import { annotationTools } from './surgery/annotationTools.js';
import { OrderListManager } from './surgery/orderListManager.js';
import { coraTools } from './surgery/coraEngine.js';
import { FragmentManager, FRAGMENT_CUT_TOOL } from './surgery/fragmentEngine.js';
import { ImplantManager } from './surgery/implantEngine.js';
import {
  findLatestCoraMeasurement,
  simulateOsteotomyFromCora
} from './surgery/osteotomySim.js';
import { reduceFragmentToImplant } from './surgery/implantReduction.js';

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

const MAX_UNDO_STEPS = 40;
const LONG_PRESS_MS = 520;
const PROMPT_AUTO_HIDE_MS = 4200;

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

      drawMeasurementBox(ctx, engine, m, midpoint(p1, p2), {
        color,
        title: 'Distancia'
      });
    }
  }
];

function findToolById(toolId) {
  if (!toolId) return null;
  const uniqueMods = [
    shoulderModule,
    elbowModule,
    wristModule,
    hipModule,
    kneeModule,
    diaphysisModule,
    ankleModule
  ];
  for (const mod of uniqueMods) {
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

function dataUrlToFile(dataUrl, fileName = 'radiografia.jpg') {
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

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

/* ============================================================
   ESTADO GLOBAL DE LA APLICACIÓN
   ============================================================ */
const state = {
  currentRegionId: null,
  activeTool: null,
  draftPoints: [],
  hoverPoint: null,
  measurements: [],
  nextMeasurementId: 1,
  colorCounter: 0,
  currentImageFileName: '',
  currentImageDataUrl: null,
  imageFilters: {
    brightness: 100,
    contrast: 100,
    rotation: 0,
    inverted: false
  },
  pendingPhaseRestore: null,
  pendingReduceImplantId: null,

  // Bloqueo de capa de mediciones y modo Ventana/Nivel PACS
  measurementsLocked: false,
  pacsWindowLevelMode: false,
  pacsDrag: null,

  // Pulsación larga táctil (móvil/tablet) y aviso auto-ocultable
  longPressTimer: null,
  longPressStartPt: null,
  promptHideTimer: null,

  // Historial secuencial paso a paso para Deshacer
  undoStack: [],
  lastCommittedSnapshot: null,
  isRestoringHistory: false,
  historyCommitTimer: null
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
  calibModalUnit: document.getElementById('calib-modal-unit'),
  calibPixelInfo: document.getElementById('calib-pixel-info'),
  calibPresetBtns: document.querySelectorAll('.chip-btn'),

  loadTraumaInput: document.getElementById('load-trauma-input'),

  goHomeBtn: document.getElementById('go-home-btn'),
  activeModulePill: document.getElementById('active-module-pill'),
  activeProfilePill: document.getElementById('active-profile-pill'),
  openPatientBtn: document.getElementById('open-patient-btn'),
  openExportBtn: document.getElementById('open-export-btn'),
  openReportBtn: document.getElementById('open-report-btn'),
  openProfilesBtn: document.getElementById('open-profiles-btn'),
  openSettingsBtn: document.getElementById('open-settings-btn'),

  phasePreopBtn: document.getElementById('phase-preop-btn'),
  phasePreopDot: document.getElementById('phase-preop-dot'),
  phasePostopBtn: document.getElementById('phase-postop-btn'),
  phasePostopDot: document.getElementById('phase-postop-dot'),
  openCompareBtn: document.getElementById('open-compare-btn'),
  toggleUnitBtn: document.getElementById('toggle-unit-btn'),
  openOrderBtn: document.getElementById('open-order-btn'),
  toggleLockBtn: document.getElementById('toggle-lock-btn'),

  changeRegionBtn: document.getElementById('change-region-btn'),
  rxFileInput: document.getElementById('rx-file-input'),
  selectorView: document.getElementById('module-selector-view'),
  anatomyGrid: document.getElementById('anatomy-grid'),
  workspaceView: document.getElementById('workspace-view'),

  startCalibBtn: document.getElementById('start-calib-btn'),
  calibUnitMmBtn: document.getElementById('calib-unit-mm-btn'),
  calibUnitCmBtn: document.getElementById('calib-unit-cm-btn'),
  calibStatusBadge: document.getElementById('calib-status-badge'),
  moduleToolsList: document.getElementById('module-tools-list'),
  pacsWlBtn: document.getElementById('pacs-wl-btn'),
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

  surgeryAnnotBtns: document.querySelectorAll('[data-surgery-annot]'),
  surgeryCoraBtns: document.querySelectorAll('[data-surgery-cora]'),
  surgeryCoraInfoBtns: document.querySelectorAll('[data-surgery-cora-info]'),
  simulateOsteotomyBtn: document.getElementById('btn-simulate-osteotomy'),
  cutFragmentBtn: document.getElementById('btn-cut-fragment'),
  cutFragmentInfoBtn: document.getElementById('btn-cut-fragment-info'),
  reduceToImplantBtn: document.getElementById('btn-reduce-to-implant'),
  addImplantBtns: document.querySelectorAll('[data-add-implant]'),
  surgeryOrderListBtn: document.getElementById('btn-surgery-order-list'),
  surgeryStatusBadge: document.getElementById('surgery-status-badge'),
  clearSurgeryBtn: document.getElementById('btn-clear-surgery'),

  canvasStage: document.getElementById('canvas-stage'),
  canvas: document.getElementById('trauma-canvas'),
  emptyCanvasState: document.getElementById('empty-canvas-state'),
  emptyModuleIcon: document.getElementById('empty-module-icon'),
  emptyModuleTitle: document.getElementById('empty-module-title'),
  emptyPhaseHint: document.getElementById('empty-phase-hint'),
  centerUploadBtn: document.getElementById('center-upload-btn'),
  measurementGuide: document.getElementById('measurement-guide'),
  guideTitle: document.getElementById('guide-title'),
  closeGuideBtn: document.getElementById('close-guide-btn'),
  guideDiagram: document.getElementById('guide-diagram'),
  guideActiveStep: document.getElementById('guide-active-step'),
  guideInstruction: document.getElementById('guide-instruction'),

  promptPill: document.getElementById('prompt-pill'),
  toolPromptText: document.getElementById('tool-prompt-text'),
  zoomIndicator: document.getElementById('zoom-indicator'),
  zoomOutBtn: document.getElementById('zoom-out-btn'),
  zoomInBtn: document.getElementById('zoom-in-btn'),
  undoBtn: document.getElementById('undo-btn'),
  clearAllBtn: document.getElementById('clear-all-btn'),
  deleteRxBtn: document.getElementById('delete-rx-btn'),
  resultsList: document.getElementById('results-list')
};

/* ============================================================
   INSTANCIAS DEL MOTOR
   ============================================================ */
const calibration = new CalibrationManager();
const pointEditor = new PointEditor();
const dockMenu = new DockMenuManager();

const settingsManager = new SettingsManager({
  onChange: (s) => {
    applySettingsToApp(s);
    setPrompt('Configuraciones guardadas localmente.');
    engine.render();
  },
  onShowDisclaimer: () => {
    dom.disclaimerScrollBox.scrollTop = 0;
    dom.acceptDisclaimerBtn.disabled = false;
    dom.scrollHint.textContent = 'Aviso legal informativo — pulse Aceptar para continuar';
    dom.scrollHint.classList.add('ready');
    dom.disclaimerModal.classList.add('active');
  }
});

const patientManager = new PatientManager({
  onPatientChange: (pat) => {
    updatePatientUI(pat);
  },
  onOpenReport: () => {
    openClinicalReportModal();
  },
  onStatus: (msg) => setPrompt(msg)
});

const reportGenerator = new ReportGenerator({
  onSyncData: ({ patient, settings }) => {
    if (patient) {
      patientManager.setPatient(patient);
    }
    if (settings) {
      settingsManager.settings = {
        ...settingsManager.settings,
        surgeonName: settings.surgeonName,
        specialty: settings.specialty,
        institution: settings.institution
      };
      if (typeof settingsManager._save === 'function') {
        settingsManager._save();
      }
    }
  },
  onStatus: (msg) => setPrompt(msg)
});

const exportManager = new ExportManager({
  getContext: () => {
    if (engine.hasImage()) {
      syncActivePhaseSnapshot(true);
    }
    const region = state.currentRegionId ? getRegionById(state.currentRegionId) : null;
    const phases = patientManager.getAllPhases();
    return {
      hasCurrentImage: engine.hasImage(),
      activePhase: patientManager.getActivePhase(),
      regionId: region?.id || state.currentRegionId,
      regionName: region?.name || 'Planificación Traumatológica',
      unit: calibration.getUnit(),
      patient: patientManager.getPatient(),
      settings: settingsManager.get(),
      preSnap: phases.preop,
      postSnap: phases.postop
    };
  },
  onOpenTraumaPicker: () => {
    dom.loadTraumaInput?.click();
  },
  onOpenReportPdf: () => {
    openClinicalReportModal();
  },
  onStatus: (msg) => setPrompt(msg)
});

const orderListManager = new OrderListManager({
  getContext: () => {
    const region = state.currentRegionId ? getRegionById(state.currentRegionId) : null;
    return {
      implants: implantManager.implants || [],
      measurements: state.measurements || [],
      patient: patientManager.getPatient(),
      settings: settingsManager.get(),
      regionName: region?.name || 'Planificación Traumatológica',
      isCalibrated: calibration.isCalibrated()
    };
  },
  onStatus: (msg) => setPrompt(msg)
});

const profilesManager = new ProfilesManager({
  getCurrentState: () => buildCurrentProfileSnapshot(),
  onLoadProfile: (record) => loadProfileIntoWorkspace(record),
  onActiveProfileChange: (profile) => updateActiveProfilePill(profile),
  onStatus: (msg) => setPrompt(msg)
});

const clinicalGuideModal = new ClinicalGuideModal({
  onStartTool: (tool) => {
    if (tool.id === FRAGMENT_CUT_TOOL.id) {
      startFragmentCuttingWorkflow();
    } else {
      selectTool(tool);
    }
  }
});

const contextMenu = new MeasurementContextMenu({
  onChange: () => {
    renderResultsPanel();
    engine.render();
    scheduleHistoryCommit();
  },
  onDelete: (measurement) => {
    state.measurements = state.measurements.filter((item) => item.id !== measurement.id);
    pointEditor.clear();
    renderResultsPanel();
    commitHistoryStep();
    setPrompt('Elemento eliminado.');
    engine.render();
  }
});

const fragmentManager = new FragmentManager(dom.canvasStage, {
  onChange: () => {
    updateSurgeryStatusBadge();
    updateCanvasCursor();
    engine.render();
    if (!state.isRestoringHistory && !fragmentManager.isDragging() && !fragmentManager.isCutting) {
      scheduleHistoryCommit();
    }
  },
  onStatus: (msg) => {
    setPrompt(msg);
  },
  onStepChange: (stepIdx) => {
    if (!dom.measurementGuide.classList.contains('hidden')) {
      updateGuideActiveStep(FRAGMENT_CUT_TOOL, stepIdx);
    }
  },
  onCutFinished: (frag) => {
    if (dom.cutFragmentBtn) dom.cutFragmentBtn.classList.remove('active');
    if (state.pendingReduceImplantId !== null) {
      const targetImp = implantManager.implants.find((i) => i.id === state.pendingReduceImplantId);
      state.pendingReduceImplantId = null;
      if (targetImp && frag) {
        const res = reduceFragmentToImplant(frag, targetImp, engine, calibration, fragmentManager);
        if (res.message) setPrompt(res.message);
      }
    }
    updateSurgeryStatusBadge();
    updateCanvasCursor();
    engine.render();
    commitHistoryStep();
  }
});

const implantManager = new ImplantManager(dom.canvasStage, {
  onChange: () => {
    updateSurgeryStatusBadge();
    updateCanvasCursor();
    engine.render();
    if (!state.isRestoringHistory && !implantManager.isDragging()) {
      scheduleHistoryCommit();
    }
  },
  onStatus: (msg) => {
    setPrompt(msg);
  },
  onReduceToImplant: (imp) => {
    triggerReduceToImplant(imp);
  }
});

const engine = new CanvasEngine(dom.canvas, dom.canvasStage, {
  onImageLoaded: (_img, fileName) => {
    dom.emptyCanvasState.classList.add('hidden');
    state.currentImageFileName = fileName || 'radiografia.jpg';

    if (state.pendingPhaseRestore) {
      const record = state.pendingPhaseRestore;
      state.pendingPhaseRestore = null;
      applyRestoredPhaseState(record);
      return;
    }

    state.currentImageDataUrl = null;
    resetImageControlsUI();
    deactivatePacsMode();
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
    resetUndoHistory();
    syncActivePhaseSnapshot(false);
    updatePhaseUI();

    const phaseLabel = patientManager.getActivePhase() === 'postop' ? 'Posquirúrgica (Post-Op)' : 'Prequirúrgica (Pre-Op)';
    setPrompt(`Radiografía ${phaseLabel} "${fileName}" cargada. Toque "Medir" o "Cirugía" a la izquierda.`);
  },
  onZoomChange: (scale) => {
    dom.zoomIndicator.textContent = `${Math.round(scale * 100)}%`;
  },
  onRotationChange: (deg) => {
    state.imageFilters.rotation = Math.round(deg);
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
   0. HISTORIAL SECUENCIAL PASO A PASO (DESHACER)
   ============================================================ */

function serializeMeasurementsForStorage() {
  return state.measurements.map((m) => {
    const guide = getClinicalGuide(m.tool);
    return {
      id: m.id,
      toolId: m.tool.id,
      shortTitle: guide.shortTitle,
      fullName: guide.fullName,
      points: m.points.map((p) => ({ x: p.x, y: p.y })),
      color: m.color,
      lineWidth: m.lineWidth,
      fontSize: m.fontSize,
      customName: m.customName || '',
      labelPos: m.labelPos ? { x: m.labelPos.x, y: m.labelPos.y } : null,
      value: typeof m.result?.value === 'number' ? m.result.value : null,
      displayValue: m.result?.displayValue || '',
      normalText: m.result?.normalText || '',
      deficitText: m.result?.deficitText || '',
      status: m.result?.status || 'info'
    };
  });
}

function restoreMeasurementsFromSerialized(list = []) {
  state.measurements = [];
  let maxMId = 0;
  const s = settingsManager.get();

  (list || []).forEach((saved) => {
    const tool = findToolById(saved.toolId);
    if (!tool || !Array.isArray(saved.points) || saved.points.length < tool.pointsRequired) return;
    if (tool.requiresCalibration && !calibration.isCalibrated()) return;

    const pts = saved.points.map((p) => ({ x: p.x, y: p.y }));
    const result = computeFormattedResult(tool, pts);
    const mid = saved.id || state.nextMeasurementId++;
    if (mid > maxMId) maxMId = mid;

    state.measurements.push({
      id: mid,
      tool,
      points: pts,
      result,
      color: saved.color || getNextMeasurementColor(state.colorCounter++),
      lineWidth: saved.lineWidth || s.defaultLineWidth,
      fontSize: saved.fontSize || s.defaultFontSize,
      customName: saved.customName || '',
      labelPos: saved.labelPos ? { x: saved.labelPos.x, y: saved.labelPos.y } : null
    });
  });

  state.nextMeasurementId = Math.max(state.nextMeasurementId, maxMId + 1);
}

function captureUndoSnapshot() {
  return JSON.stringify({
    calibrationData: calibration.exportState(),
    measurements: serializeMeasurementsForStorage(),
    fragments: fragmentManager.exportData(),
    implants: implantManager.exportData(),
    colorCounter: state.colorCounter
  });
}

function resetUndoHistory() {
  if (state.historyCommitTimer) {
    clearTimeout(state.historyCommitTimer);
    state.historyCommitTimer = null;
  }
  state.undoStack = [];
  state.lastCommittedSnapshot = engine.hasImage() ? captureUndoSnapshot() : null;
}

function commitHistoryStep() {
  if (state.isRestoringHistory || !engine.hasImage()) return;
  if (state.historyCommitTimer) {
    clearTimeout(state.historyCommitTimer);
    state.historyCommitTimer = null;
  }

  const current = captureUndoSnapshot();
  if (state.lastCommittedSnapshot === null) {
    state.lastCommittedSnapshot = current;
    return;
  }
  if (current === state.lastCommittedSnapshot) return;

  state.undoStack.push(state.lastCommittedSnapshot);
  if (state.undoStack.length > MAX_UNDO_STEPS) {
    state.undoStack.shift();
  }
  state.lastCommittedSnapshot = current;
}

function scheduleHistoryCommit(delayMs = 260) {
  if (state.isRestoringHistory || !engine.hasImage()) return;
  if (state.historyCommitTimer) {
    clearTimeout(state.historyCommitTimer);
  }
  state.historyCommitTimer = setTimeout(() => {
    state.historyCommitTimer = null;
    commitHistoryStep();
  }, delayMs);
}

function performUndo() {
  if (fragmentManager.isCutting && fragmentManager.undoCutPoint()) {
    return;
  }

  if (calibration.isActive && calibration.draftPoints.length > 0) {
    calibration.draftPoints.pop();
    setPrompt('Calibración (1/2): Marque el primer extremo del objeto de referencia.', { persistent: true });
    engine.render();
    return;
  }

  if (state.draftPoints.length > 0) {
    state.draftPoints.pop();
    const idx = state.draftPoints.length;
    if (state.activeTool) {
      updateGuideActiveStep(state.activeTool, idx);
    }
    setPrompt(state.activeTool?.promptSteps?.[idx] || 'Punto deshecho. Continúe marcando.', { persistent: true });
    engine.render();
    return;
  }

  if (state.historyCommitTimer) {
    clearTimeout(state.historyCommitTimer);
    state.historyCommitTimer = null;
    commitHistoryStep();
  }

  if (state.undoStack.length === 0) {
    setPrompt('No hay más acciones anteriores para deshacer.');
    return;
  }

  const prevRaw = state.undoStack.pop();
  try {
    const prev = JSON.parse(prevRaw);
    state.isRestoringHistory = true;

    pointEditor.clear();
    contextMenu.close();
    calibration.importState(prev.calibrationData || null);
    updateCalibrationBadge();
    implantManager.refreshCalibration(calibration);

    restoreMeasurementsFromSerialized(prev.measurements || []);
    state.colorCounter = typeof prev.colorCounter === 'number' ? prev.colorCounter : state.measurements.length;

    fragmentManager.importData(prev.fragments || []);
    implantManager.importData(prev.implants || []);

    state.lastCommittedSnapshot = prevRaw;
  } finally {
    state.isRestoringHistory = false;
  }

  renderResultsPanel();
  updateSurgeryStatusBadge();
  updateCanvasCursor();
  engine.render();

  const rem = state.undoStack.length;
  setPrompt(
    rem > 0
      ? `Última acción deshecha (${rem} paso${rem === 1 ? '' : 's'} más disponible${rem === 1 ? '' : 's'}).`
      : 'Última acción deshecha.'
  );
}

/* ============================================================
   1. EMBLEMA, UNIDADES (mm ↔ cm), CANDADO, PACS Y PACIENTE
   ============================================================ */
function injectBrandLogos() {
  document.querySelectorAll('.brand-logo-slot').forEach((slot) => {
    slot.innerHTML = TRAUMA_LOGO_SVG;
  });
}

function applySettingsToApp(s) {
  implantManager.setOptions({
    defaultOpacity: s.implantOpacity,
    showScrewLabels: s.showScrewLabels
  });
  if (dom.calibMmInput && !dom.calibModal.classList.contains('active')) {
    dom.calibMmInput.value = s.defaultCalibMm;
  }
}

function updateActiveProfilePill(profile) {
  if (!dom.activeProfilePill) return;
  if (profile && profile.name) {
    dom.activeProfilePill.textContent = `📁 ${profile.name}`;
    dom.activeProfilePill.title = `Caso abierto: ${profile.name}`;
    dom.activeProfilePill.classList.remove('hidden');
  } else {
    dom.activeProfilePill.textContent = '';
    dom.activeProfilePill.classList.add('hidden');
  }
}

function updatePatientUI(pat) {
  if (!dom.openPatientBtn) return;
  if (pat && pat.name) {
    dom.openPatientBtn.textContent = `👤 ${pat.name}`;
    dom.openPatientBtn.style.color = '#7dd3fc';
    dom.openPatientBtn.style.borderColor = 'rgba(56,189,248,0.45)';
    dom.openPatientBtn.title = `Paciente: ${pat.name}${pat.age ? ` (${pat.age})` : ''}`;
  } else {
    dom.openPatientBtn.textContent = '👤 Paciente';
    dom.openPatientBtn.style.color = '';
    dom.openPatientBtn.style.borderColor = '';
    dom.openPatientBtn.title = 'Datos del paciente (Nombre, Edad, Cédula, Sexo y Planteamiento)';
  }
}

function updateLockUI() {
  if (!dom.toggleLockBtn) return;
  if (state.measurementsLocked) {
    dom.toggleLockBtn.textContent = '🔒 Mediciones';
    dom.toggleLockBtn.style.color = '#fcd34d';
    dom.toggleLockBtn.style.borderColor = 'rgba(245,158,11,0.55)';
    dom.toggleLockBtn.style.background = 'rgba(245,158,11,0.14)';
  } else {
    dom.toggleLockBtn.textContent = '🔓 Mediciones';
    dom.toggleLockBtn.style.color = '#cbd5e1';
    dom.toggleLockBtn.style.borderColor = '';
    dom.toggleLockBtn.style.background = '';
  }
}

function toggleMeasurementsLock() {
  state.measurementsLocked = !state.measurementsLocked;
  if (state.measurementsLocked) {
    pointEditor.clear();
  }
  updateLockUI();
  updateCanvasCursor();
  engine.render();
  setPrompt(
    state.measurementsLocked
      ? 'Mediciones bloqueadas: ahora puede mover implantes o fragmentos sin desplazar ángulos.'
      : 'Mediciones desbloqueadas: arrastre cualquier punto o cuadro para afinar.'
  );
}

function activatePacsMode() {
  if (!engine.hasImage()) {
    dockMenu.close();
    setPrompt('Cargue primero una radiografía para ajustar Ventana / Nivel (PACS).');
    return;
  }

  deactivateCurrentTool();
  calibration.cancel();
  dom.startCalibBtn.classList.remove('active');
  fragmentManager.cancelCutting();
  state.pendingReduceImplantId = null;
  if (dom.cutFragmentBtn) dom.cutFragmentBtn.classList.remove('active');
  fragmentManager.deselect();
  implantManager.deselect();
  pointEditor.clear();
  contextMenu.close();

  state.pacsWindowLevelMode = true;
  state.pacsDrag = null;
  dom.pacsWlBtn?.classList.add('active');
  dockMenu.close();
  updateCanvasCursor();
  setPrompt('Modo Ventana/Nivel PACS activo: arrastre sobre la Rx (↔ Contraste · ↕ Brillo). Pulse Esc para salir.', {
    persistent: true
  });
}

function deactivatePacsMode() {
  if (!state.pacsWindowLevelMode && !state.pacsDrag) return;
  state.pacsWindowLevelMode = false;
  state.pacsDrag = null;
  dom.pacsWlBtn?.classList.remove('active');
  updateCanvasCursor();
}

function cancelLongPress() {
  if (state.longPressTimer) {
    clearTimeout(state.longPressTimer);
    state.longPressTimer = null;
  }
  state.longPressStartPt = null;
}

function computeFormattedResult(tool, points) {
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

function updateUnitButtonsUI() {
  const unit = calibration.getUnit();
  if (dom.toggleUnitBtn) {
    dom.toggleUnitBtn.textContent = unit === 'cm' ? 'Unidad: cm ⇄ mm' : 'Unidad: mm ⇄ cm';
  }
  if (dom.calibUnitMmBtn && dom.calibUnitCmBtn) {
    dom.calibUnitMmBtn.className = unit === 'mm' ? 'btn btn-primary btn-xs' : 'btn btn-ghost btn-xs';
    dom.calibUnitCmBtn.className = unit === 'cm' ? 'btn btn-primary btn-xs' : 'btn btn-ghost btn-xs';
  }
}

function applyUnitChange(nextUnit) {
  calibration.setUnit(nextUnit);
  updateUnitButtonsUI();
  updateCalibrationBadge();
  implantManager.refreshCalibration(calibration);
  recalculateAllMeasurements(true);
  renderResultsPanel();
  if (engine.hasImage()) {
    engine.render();
  }
}

/* ============================================================
   2. FASES PRE-OP / POST-OP, .TRAUMA, PERFILES E INFORME
   ============================================================ */
function captureCleanCanvasPreview() {
  if (!engine.hasImage() || !dom.canvas || dom.canvas.width === 0) return null;

  const prevFragId = fragmentManager.selectedId;
  const prevImpId = implantManager.selectedId;
  pointEditor.clear();
  fragmentManager.deselect();
  implantManager.deselect();
  engine.render();

  let previewUrl = null;
  try {
    previewUrl = dom.canvas.toDataURL('image/jpeg', 0.9);
  } catch {
    previewUrl = null;
  }

  if (prevFragId !== null) {
    fragmentManager.selectedId = prevFragId;
    fragmentManager._syncToolbar();
  } else if (prevImpId !== null) {
    implantManager.selectedId = prevImpId;
    implantManager._syncToolbar();
  }
  engine.render();
  return previewUrl;
}

function buildCurrentPhaseSnapshot(capturePreview = false) {
  if (!engine.hasImage()) return null;

  const imgEl = engine.image || engine.img;
  if (!state.currentImageDataUrl && imgEl) {
    state.currentImageDataUrl = extractImageDataUrl(imgEl);
  }

  return {
    imageFileName: state.currentImageFileName || 'radiografia.jpg',
    imageDataUrl: state.currentImageDataUrl,
    renderedPreviewDataUrl: capturePreview ? captureCleanCanvasPreview() : null,
    imageFilters: { ...state.imageFilters },
    calibrationData: calibration.exportState(),
    measurements: serializeMeasurementsForStorage(),
    fragments: fragmentManager.exportData(),
    implants: implantManager.exportData(),
    implantsSummary: implantManager.getClinicalSummaryList()
  };
}

function syncActivePhaseSnapshot(capturePreview = false) {
  const phase = patientManager.getActivePhase();
  if (!engine.hasImage()) {
    patientManager.savePhaseSnapshot(phase, null);
    return null;
  }
  const snap = buildCurrentPhaseSnapshot(capturePreview);
  patientManager.savePhaseSnapshot(phase, snap);
  return snap;
}

function clearCanvasForEmptyPhase() {
  if (typeof engine.clearImage === 'function') {
    engine.clearImage();
  } else {
    if ('image' in engine) engine.image = null;
    if ('img' in engine) engine.img = null;
    const ctx = dom.canvas.getContext('2d');
    if (ctx) ctx.clearRect(0, 0, dom.canvas.width, dom.canvas.height);
  }

  state.currentImageFileName = '';
  state.currentImageDataUrl = null;
  state.measurements = [];
  state.colorCounter = 0;
  resetImageControlsUI();
  deactivatePacsMode();
  calibration.reset();
  pointEditor.clear();
  fragmentManager.clearAll();
  implantManager.clearAll();
  contextMenu.close();
  clinicalGuideModal.close();
  deactivateCurrentTool();
  updateCalibrationBadge();
  updateSurgeryStatusBadge();
  renderResultsPanel();
  updateCanvasCursor();
  resetUndoHistory();
  dom.emptyCanvasState.classList.remove('hidden');
}

function updatePhaseUI() {
  const active = patientManager.getActivePhase();
  const hasPre = active === 'preop' ? engine.hasImage() : patientManager.hasPhaseImage('preop');
  const hasPost = active === 'postop' ? engine.hasImage() : patientManager.hasPhaseImage('postop');

  if (dom.phasePreopBtn && dom.phasePostopBtn) {
    dom.phasePreopBtn.className = active === 'preop' ? 'btn btn-primary btn-xs' : 'btn btn-ghost btn-xs';
    dom.phasePostopBtn.className = active === 'postop' ? 'btn btn-primary btn-xs' : 'btn btn-ghost btn-xs';
  }
  if (dom.phasePreopDot) dom.phasePreopDot.style.display = hasPre ? 'inline' : 'none';
  if (dom.phasePostopDot) dom.phasePostopDot.style.display = hasPost ? 'inline' : 'none';

  if (dom.emptyPhaseHint) {
    dom.emptyPhaseHint.textContent =
      active === 'postop'
        ? 'Fase Posquirúrgica (Post-Op): cargue la radiografía postoperatoria para trazar las mediciones y comparar con el Pre-Op.'
        : 'Fase Prequirúrgica (Pre-Op): cargue la radiografía desde su dispositivo o abra un estudio guardado en "Guardar".';
  }
}

function switchClinicalPhase(targetPhase) {
  const next = targetPhase === 'postop' ? 'postop' : 'preop';
  const current = patientManager.getActivePhase();
  if (next === current) return;

  deactivatePacsMode();
  syncActivePhaseSnapshot(true);
  patientManager.setActivePhase(next);
  const targetSnap = patientManager.getPhaseSnapshot(next);

  if (targetSnap && targetSnap.imageDataUrl) {
    state.pendingPhaseRestore = targetSnap;
    state.currentImageDataUrl = targetSnap.imageDataUrl;
    try {
      const file = dataUrlToFile(targetSnap.imageDataUrl, targetSnap.imageFileName || `${next}.jpg`);
      engine.loadFile(file);
    } catch {
      state.pendingPhaseRestore = null;
      clearCanvasForEmptyPhase();
    }
  } else {
    clearCanvasForEmptyPhase();
    setPrompt(
      next === 'postop'
        ? 'Modo Posquirúrgico (Post-Op) listo. Pulse "Cargar Rx" para subir la radiografía postoperatoria.'
        : 'Modo Prequirúrgico (Pre-Op) listo. Pulse "Cargar Rx" para subir la radiografía preoperatoria.'
    );
  }

  updatePhaseUI();
}

function applyRestoredPhaseState(record) {
  state.isRestoringHistory = true;
  try {
    resetImageControlsUI();
    deactivatePacsMode();
    pointEditor.clear();
    contextMenu.close();
    clinicalGuideModal.close();
    dockMenu.close();
    deactivateCurrentTool();

    const f = record.imageFilters || {};
    const b = typeof f.brightness === 'number' ? f.brightness : 100;
    const c = typeof f.contrast === 'number' ? f.contrast : 100;
    const rot = typeof f.rotation === 'number' ? f.rotation : 0;
    const inv = Boolean(f.inverted);

    state.imageFilters = { brightness: b, contrast: c, rotation: rot, inverted: inv };
    dom.brightnessSlider.value = b;
    dom.brightnessVal.textContent = `${b}%`;
    engine.setBrightness(b);

    dom.contrastSlider.value = c;
    dom.contrastVal.textContent = `${c}%`;
    engine.setContrast(c);

    if (dom.rotationSlider) dom.rotationSlider.value = rot;
    if (dom.rotationVal) dom.rotationVal.textContent = `${rot}°`;
    engine.setRotation(rot);

    if (inv) {
      const isInv = engine.toggleInvert();
      dom.invertRxBtn.textContent = isInv ? 'Normal' : 'Invertir';
    }

    calibration.importState(record.calibrationData || null);
    updateCalibrationBadge();
    implantManager.refreshCalibration(calibration);

    restoreMeasurementsFromSerialized(record.measurements || []);
    state.colorCounter = state.measurements.length;

    fragmentManager.importData(record.fragments || []);
    implantManager.importData(record.implants || []);
  } finally {
    state.isRestoringHistory = false;
  }

  resetUndoHistory();
  renderResultsPanel();
  updateSurgeryStatusBadge();
  updateCanvasCursor();
  updatePhaseUI();
  engine.render();

  const phaseName = patientManager.getActivePhase() === 'postop' ? 'Post-Op' : 'Pre-Op';
  setPrompt(`Fase ${phaseName} cargada (${state.measurements.length} med. · ${fragmentManager.fragments.length} frag. · ${implantManager.getCount()} imp.).`);
}

function buildCurrentProfileSnapshot() {
  if (!state.currentRegionId || !engine.hasImage()) {
    return { hasImage: false, regionId: state.currentRegionId };
  }

  syncActivePhaseSnapshot(true);
  const region = getRegionById(state.currentRegionId);
  const imgEl = engine.image || engine.img;
  const currentSnap = patientManager.getPhaseSnapshot(patientManager.getActivePhase());

  return {
    hasImage: true,
    regionId: region.id,
    regionName: region.name,
    regionShortName: region.shortName,
    imageFileName: currentSnap.imageFileName,
    imageElement: imgEl,
    imageDataUrl: currentSnap.imageDataUrl,
    imageFilters: currentSnap.imageFilters,
    calibrationData: currentSnap.calibrationData,
    measurements: currentSnap.measurements,
    fragments: currentSnap.fragments,
    implants: currentSnap.implants,
    unit: calibration.getUnit(),
    activePhase: patientManager.getActivePhase(),
    patient: patientManager.getPatient(),
    phases: patientManager.getAllPhases()
  };
}

function loadProfileIntoWorkspace(record) {
  if (!record || !record.regionId) {
    setPrompt('No se pudo cargar el perfil seleccionado.');
    return;
  }

  openRegionWorkspace(record.regionId, true);

  if (record.patient) {
    patientManager.setPatient(record.patient);
  }
  if (record.unit) {
    applyUnitChange(record.unit);
  }

  if (record.phases) {
    patientManager.savePhaseSnapshot('preop', record.phases.preop || null);
    patientManager.savePhaseSnapshot('postop', record.phases.postop || null);
    const targetPhase =
      record.activePhase === 'postop' && record.phases.postop?.imageDataUrl
        ? 'postop'
        : record.phases.preop?.imageDataUrl
        ? 'preop'
        : 'postop';
    patientManager.setActivePhase(targetPhase);
    const snap = patientManager.getPhaseSnapshot(targetPhase);
    if (snap && snap.imageDataUrl) {
      state.pendingPhaseRestore = snap;
      state.currentImageDataUrl = snap.imageDataUrl;
      engine.loadFile(dataUrlToFile(snap.imageDataUrl, snap.imageFileName || 'radiografia.jpg'));
      return;
    }
  }

  if (record.imageDataUrl) {
    patientManager.setActivePhase('preop');
    patientManager.savePhaseSnapshot('preop', record);
    patientManager.savePhaseSnapshot('postop', null);
    state.pendingPhaseRestore = record;
    state.currentImageDataUrl = record.imageDataUrl;
    engine.loadFile(dataUrlToFile(record.imageDataUrl, record.imageFileName || 'radiografia.jpg'));
  }
}

async function handleOpenTraumaFile(file) {
  try {
    const parsed = await patientManager.parseTraumaFile(file);
    const targetRegionId = parsed.regionId || state.currentRegionId || ANATOMY_REGIONS[0].id;

    openRegionWorkspace(targetRegionId, true);
    profilesManager.clearActiveProfile();
    patientManager.setPatient(parsed.patient);
    applyUnitChange(parsed.unit || 'mm');

    patientManager.savePhaseSnapshot('preop', parsed.phases.preop || null);
    patientManager.savePhaseSnapshot('postop', parsed.phases.postop || null);

    const startPhase =
      parsed.activePhase === 'postop' && parsed.phases.postop?.imageDataUrl
        ? 'postop'
        : parsed.phases.preop?.imageDataUrl
        ? 'preop'
        : parsed.phases.postop?.imageDataUrl
        ? 'postop'
        : 'preop';

    patientManager.setActivePhase(startPhase);
    const snap = patientManager.getPhaseSnapshot(startPhase);

    if (snap && snap.imageDataUrl) {
      state.pendingPhaseRestore = snap;
      state.currentImageDataUrl = snap.imageDataUrl;
      engine.loadFile(dataUrlToFile(snap.imageDataUrl, snap.imageFileName || 'radiografia.jpg'));
    } else {
      clearCanvasForEmptyPhase();
      updatePhaseUI();
      setPrompt('Ficha de paciente cargada desde el archivo .trauma (sin radiografía adjunta).');
    }
  } catch (err) {
    setPrompt(err?.message || 'No se pudo abrir el archivo .trauma.');
  }
}

function openClinicalReportModal() {
  if (engine.hasImage()) {
    syncActivePhaseSnapshot(true);
  }
  const region = state.currentRegionId ? getRegionById(state.currentRegionId) : null;
  const phases = patientManager.getAllPhases();

  reportGenerator.open({
    patient: patientManager.getPatient(),
    settings: settingsManager.get(),
    regionName: region?.name || 'Planificación Traumatológica',
    unit: calibration.getUnit(),
    preSnap: phases.preop,
    postSnap: phases.postop
  });
}

/* ============================================================
   3. AVISO LEGAL CON SCROLL OBLIGATORIO (RECORDABLE EN CONFIG)
   ============================================================ */
function initDisclaimer() {
  if (settingsManager.hasAcceptedDisclaimer()) {
    dom.disclaimerModal.classList.remove('active');
  }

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
    settingsManager.markDisclaimerAccepted();
    dom.disclaimerModal.classList.remove('active');
  });
}

/* ============================================================
   4. SELECTOR ANATÓMICO (7 MÓDULOS ACTIVOS)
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

    card.addEventListener('click', () => openRegionWorkspace(region.id, false));
    dom.anatomyGrid.appendChild(card);
  });
}

function openRegionWorkspace(regionId, preservePhases = false) {
  const region = getRegionById(regionId);
  const changedRegion = state.currentRegionId && state.currentRegionId !== region.id;
  state.currentRegionId = region.id;

  deactivateCurrentTool();
  deactivatePacsMode();
  calibration.cancel();
  fragmentManager.cancelCutting();
  state.pendingReduceImplantId = null;
  if (dom.cutFragmentBtn) dom.cutFragmentBtn.classList.remove('active');
  pointEditor.clear();
  contextMenu.close();
  clinicalGuideModal.close();
  dockMenu.close();

  if (!preservePhases && changedRegion) {
    patientManager.savePhaseSnapshot('preop', null);
    patientManager.savePhaseSnapshot('postop', null);
    patientManager.setActivePhase('preop');
    clearCanvasForEmptyPhase();
  }

  dom.selectorView.classList.add('hidden');
  dom.workspaceView.classList.remove('hidden');

  dom.activeModulePill.textContent = region.shortName;
  dom.activeModulePill.classList.remove('hidden');

  dom.emptyModuleIcon.innerHTML = region.svg;
  dom.emptyModuleTitle.textContent = region.name;

  renderModuleTools(region.id);
  updatePhaseUI();
  updateCanvasCursor();

  requestAnimationFrame(() => {
    engine.resize();
    if (engine.hasImage()) {
      engine.render();
      setPrompt(`Módulo ${region.shortName} activo. Abra "Medir" o "Cirugía" a la izquierda.`);
    } else {
      setPrompt(`Módulo ${region.shortName} listo. Cargue una radiografía o abra un estudio en "Guardar".`);
    }
  });
}

function goHomeSelector() {
  if (engine.hasImage()) {
    syncActivePhaseSnapshot(true);
  }
  deactivateCurrentTool();
  deactivatePacsMode();
  calibration.cancel();
  fragmentManager.cancelCutting();
  state.pendingReduceImplantId = null;
  if (dom.cutFragmentBtn) dom.cutFragmentBtn.classList.remove('active');
  pointEditor.clear();
  contextMenu.close();
  clinicalGuideModal.close();
  dockMenu.close();

  dom.workspaceView.classList.add('hidden');
  dom.selectorView.classList.remove('hidden');
  dom.activeModulePill.classList.add('hidden');
}

/* ============================================================
   5. HERRAMIENTAS DEL MÓDULO Y REDUCCIÓN AL IMPLANTE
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

  deactivatePacsMode();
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
    setPrompt(`"${tool.shortName || tool.name}" requiere calibración. Pulse "Calibrar Escala" primero.`);
    return;
  }

  calibration.cancel();
  dom.startCalibBtn.classList.remove('active');
  fragmentManager.cancelCutting();
  state.pendingReduceImplantId = null;
  if (dom.cutFragmentBtn) dom.cutFragmentBtn.classList.remove('active');
  fragmentManager.deselect();
  implantManager.deselect();
  pointEditor.clear();

  state.activeTool = tool;
  state.draftPoints = [];
  state.hoverPoint = null;

  highlightActiveToolButton(tool.id);
  dockMenu.close();
  if (settingsManager.get().autoShowGuide) {
    showGuide(tool);
  }
  updateCanvasCursor();
  setPrompt(tool.promptSteps?.[0] || `Marque ${tool.pointsRequired} puntos para ${tool.name}.`, {
    persistent: true
  });
  engine.render();
}

function startFragmentCuttingWorkflow() {
  if (!engine.hasImage()) {
    dockMenu.close();
    setPrompt('Cargue primero una radiografía local para recortar un fragmento.');
    return;
  }

  deactivatePacsMode();
  contextMenu.close();
  clinicalGuideModal.close();

  if (fragmentManager.isCutting) {
    fragmentManager.cancelCutting();
    state.pendingReduceImplantId = null;
    if (dom.cutFragmentBtn) dom.cutFragmentBtn.classList.remove('active');
    hideGuide();
    setPrompt('Recorte de fragmento cancelado.');
    return;
  }

  deactivateCurrentTool();
  calibration.cancel();
  dom.startCalibBtn.classList.remove('active');
  implantManager.deselect();
  pointEditor.clear();
  dockMenu.close();

  if (dom.cutFragmentBtn) dom.cutFragmentBtn.classList.add('active');
  if (settingsManager.get().autoShowGuide) {
    showGuide(FRAGMENT_CUT_TOOL);
  }
  fragmentManager.startCutting();
}

function triggerReduceToImplant(targetImp = null) {
  if (!engine.hasImage()) {
    dockMenu.close();
    setPrompt('Cargue primero una radiografía local.');
    return;
  }

  deactivatePacsMode();

  const imp =
    targetImp ||
    implantManager.getSelected() ||
    implantManager.implants[implantManager.implants.length - 1];

  if (!imp) {
    dockMenu.open('surgery');
    setPrompt('Primero coloque una placa, clavo o fijador en la radiografía para usarlo como molde de reducción.');
    return;
  }

  const frag =
    fragmentManager.getSelected() ||
    fragmentManager.fragments[fragmentManager.fragments.length - 1];

  dockMenu.close();

  if (!frag) {
    state.pendingReduceImplantId = imp.id;
    startFragmentCuttingWorkflow();
    setPrompt('Reducción al implante: rodee el fragmento desplazado; al cerrar el recorte se alineará automáticamente contra el implante.', {
      persistent: true
    });
    return;
  }

  const res = reduceFragmentToImplant(frag, imp, engine, calibration, fragmentManager);
  if (res.message) setPrompt(res.message);
  engine.render();
  commitHistoryStep();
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
  dom.surgeryAnnotBtns.forEach((btn) => {
    btn.classList.toggle('active', Boolean(toolId) && btn.dataset.surgeryAnnot === toolId);
  });
}

function updateGuideActiveStep(tool, stepIndex) {
  if (!dom.guideActiveStep || !tool) return;
  const total = tool.promptSteps?.length || tool.pointsRequired || 0;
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

  deactivatePacsMode();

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
  } else {
    commitHistoryStep();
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

  if (state.pacsWindowLevelMode) {
    dom.canvas.style.cursor = state.pacsDrag ? 'grabbing' : 'all-scroll';
    return;
  }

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

  if (!state.measurementsLocked) {
    const editorCursor = pointEditor.getCursor();
    if (editorCursor) {
      dom.canvas.style.cursor = editorCursor;
      return;
    }
  }

  if (calibration.isActive || state.activeTool) {
    dom.canvas.style.cursor = 'crosshair';
    return;
  }

  dom.canvas.style.cursor = engine.hasImage() ? 'grab' : 'default';
}

/* ============================================================
   6. INTERACCIÓN SOBRE EL LIENZO (PC + PULSACIÓN LARGA + PACS)
   ============================================================ */
function handleCanvasPointerDown(screenPt, imgPt, originalEvent) {
  const pointerType = originalEvent?.pointerType || 'mouse';
  cancelLongPress();

  if (contextMenu.isOpen()) {
    contextMenu.close();
  }

  // Modo Ventana / Nivel PACS (arrastre directo brillo/contraste)
  if (state.pacsWindowLevelMode) {
    state.pacsDrag = {
      startScreenPt: { x: screenPt.x, y: screenPt.y },
      startBrightness: state.imageFilters.brightness,
      startContrast: state.imageFilters.contrast
    };
    updateCanvasCursor();
    return;
  }

  if (fragmentManager.isCutting) {
    fragmentManager.handleCutPointerDown(screenPt, imgPt, engine, pointerType);
    updateCanvasCursor();
    engine.render();
    return;
  }

  if (calibration.isActive) {
    const res = calibration.handlePointerDown(imgPt);
    if (res.status === 'first-point') {
      setPrompt('Calibración (2/2): Marque el extremo opuesto del objeto de referencia.', { persistent: true });
    } else if (res.status === 'too-short') {
      setPrompt('Línea demasiado corta. Marque el extremo opuesto con mayor precisión.', { persistent: true });
    } else if (res.status === 'ready-for-input') {
      dom.startCalibBtn.classList.remove('active');
      openCalibrationModal(res.pixelDistance);
    }
    updateCanvasCursor();
    engine.render();
    return;
  }

  if (!state.activeTool) {
    // En móvil/tablet: preparar pulsación larga sobre cualquier medición o anotación
    if (pointerType === 'touch' && state.measurements.length > 0) {
      const targetM = pointEditor.findMeasurementAt(screenPt, state.measurements, engine, 'touch');
      if (targetM) {
        const cx = originalEvent?.clientX ?? screenPt.x;
        const cy = originalEvent?.clientY ?? screenPt.y;
        state.longPressStartPt = { x: screenPt.x, y: screenPt.y };
        state.longPressTimer = setTimeout(() => {
          state.longPressTimer = null;
          state.longPressStartPt = null;
          pointEditor.clear();
          if ('isPanning' in engine) engine.isPanning = false;
          if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
            navigator.vibrate(15);
          }
          dockMenu.close();
          contextMenu.open(targetM, cx, cy);
          engine.render();
        }, LONG_PRESS_MS);
      }
    }

    if (!state.measurementsLocked) {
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
            : 'Arrastre el punto para afinar la posición. Suelte para fijar.';
        setPrompt(msg);
        updateCanvasCursor();
        engine.render();
        return;
      }
    }

    const startedImplantDrag = implantManager.tryStartDrag(
      screenPt,
      imgPt,
      engine,
      calibration,
      pointerType
    );
    if (startedImplantDrag) {
      cancelLongPress();
      fragmentManager.deselect();
      updateCanvasCursor();
      engine.render();
      return;
    }

    const startedFragDrag = fragmentManager.tryStartDrag(
      screenPt,
      imgPt,
      engine,
      pointerType
    );
    if (startedFragDrag) {
      cancelLongPress();
      updateCanvasCursor();
      engine.render();
      return;
    }

    engine.startPan(screenPt);
    return;
  }

  const tool = state.activeTool;
  state.draftPoints.push({ x: imgPt.x, y: imgPt.y });
  const count = state.draftPoints.length;

  if (count < tool.pointsRequired) {
    const nextStep = tool.promptSteps?.[count] || `Paso ${count + 1}/${tool.pointsRequired}: Marque el siguiente punto.`;
    updateGuideActiveStep(tool, count);
    setPrompt(nextStep, { persistent: true });
    engine.render();
    return;
  }

  const s = settingsManager.get();
  const assignedColor = getNextMeasurementColor(state.colorCounter++);
  const result = computeFormattedResult(tool, state.draftPoints);
  const isCora = tool.id === 'surgery_cora_opening' || tool.id === 'surgery_cora_closing';

  const newMeasurement = {
    id: state.nextMeasurementId++,
    tool,
    points: [...state.draftPoints],
    result,
    color: assignedColor,
    lineWidth: s.defaultLineWidth,
    fontSize: s.defaultFontSize,
    customName: '',
    labelPos: null
  };

  state.measurements.push(newMeasurement);

  deactivateCurrentTool();
  renderResultsPanel();
  commitHistoryStep();
  engine.render();

  // Si es Flecha o Nota Libre, abrir de inmediato el editor de texto/estilo
  if (tool.openStyleOnCreate) {
    const rect = dom.canvas.getBoundingClientRect();
    const cx = originalEvent?.clientX ?? rect.left + screenPt.x;
    const cy = originalEvent?.clientY ?? rect.top + screenPt.y;
    setPrompt('Escriba el texto de su anotación y ajuste color o tamaño. También puede arrastrarla libremente.');
    requestAnimationFrame(() => {
      contextMenu.open(newMeasurement, cx + 10, cy + 10);
    });
    return;
  }

  setPrompt(
    isCora
      ? `${tool.shortName}: ${result.displayValue} — Abra "Cirugía" o "Datos" y pulse "⚡ Simular Osteotomía".`
      : `${tool.shortName || tool.name}: ${result.displayValue} — Arrastre puntos/cuadro para afinar.`
  );
}

function handleCanvasPointerMove(screenPt, imgPt, originalEvent) {
  const pointerType = originalEvent?.pointerType || 'mouse';

  if (state.longPressStartPt && distance(screenPt, state.longPressStartPt) > 10) {
    cancelLongPress();
  }

  if (state.pacsDrag) {
    const dx = screenPt.x - state.pacsDrag.startScreenPt.x;
    const dy = state.pacsDrag.startScreenPt.y - screenPt.y;
    const nextContrast = Math.round(clamp(state.pacsDrag.startContrast + dx * 0.45, 40, 220));
    const nextBrightness = Math.round(clamp(state.pacsDrag.startBrightness + dy * 0.45, 40, 200));

    state.imageFilters.contrast = nextContrast;
    state.imageFilters.brightness = nextBrightness;
    dom.contrastSlider.value = nextContrast;
    dom.contrastVal.textContent = `${nextContrast}%`;
    dom.brightnessSlider.value = nextBrightness;
    dom.brightnessVal.textContent = `${nextBrightness}%`;

    engine.setContrast(nextContrast);
    engine.setBrightness(nextBrightness);
    setPrompt(`Ventana/Nivel PACS · Brillo: ${nextBrightness}% · Contraste: ${nextContrast}%`, {
      persistent: true
    });
    return;
  }

  if (pointEditor.isDragging()) {
    const res = pointEditor.updateDrag(screenPt, imgPt, state.measurements, calibration, engine);
    if (res.updated) {
      if (res.recalibrated) {
        updateCalibrationBadge();
        implantManager.refreshCalibration(calibration);
        recalculateAllMeasurements(true);
      } else if (!res.isLabelMove && calibration.getUnit() === 'cm') {
        recalculateAllMeasurements(true);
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

  if (!state.activeTool && !state.pacsWindowLevelMode) {
    const pHover = state.measurementsLocked
      ? false
      : pointEditor.updateHover(screenPt, state.measurements, calibration, engine, pointerType);
    const iHover = implantManager.updateHover(screenPt, imgPt, engine, calibration, pointerType);
    const fHover = fragmentManager.updateHover(screenPt, imgPt, engine, pointerType);
    updateCanvasCursor();
    if (pHover || iHover || fHover) {
      engine.render();
    }
  }
}

function handleCanvasPointerUp() {
  cancelLongPress();

  if (state.pacsDrag) {
    state.pacsDrag = null;
    updateCanvasCursor();
    return;
  }

  if (pointEditor.isDragging()) {
    const { moved, type } = pointEditor.endDrag();
    updateCanvasCursor();
    if (moved) {
      commitHistoryStep();
      setPrompt(
        type === 'label'
          ? 'Cuadro reubicado. Clic derecho (o mantener pulsado en móvil) para editar estilo.'
          : 'Posición afinada correctamente.'
      );
    }
    engine.render();
    return;
  }

  if (implantManager.isDragging()) {
    const { moved } = implantManager.endDrag();
    updateCanvasCursor();
    if (moved) commitHistoryStep();
    engine.render();
    return;
  }

  if (fragmentManager.isDragging()) {
    const { moved } = fragmentManager.endDrag();
    updateCanvasCursor();
    if (moved) commitHistoryStep();
    engine.render();
  }
}

function handleCanvasContextMenu(screenPt, clientX, clientY) {
  if (calibration.isActive || state.activeTool || fragmentManager.isCutting || state.pacsWindowLevelMode) return;

  const targetMeasurement = pointEditor.findMeasurementAt(screenPt, state.measurements, engine);
  if (targetMeasurement) {
    dockMenu.close();
    contextMenu.open(targetMeasurement, clientX, clientY);
  } else {
    contextMenu.close();
  }
}

/* ============================================================
   7. RENDERIZADO DE CAPAS EN EL CANVAS
   ============================================================ */
function renderAllOverlays(ctx, eng) {
  fragmentManager.draw(ctx, eng, calibration);
  calibration.draw(ctx, eng);

  state.measurements.forEach((m) => {
    if (typeof m.tool.draw === 'function') {
      m.tool.draw(ctx, eng, m);
    }
  });

  implantManager.draw(ctx, eng, calibration);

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

  if (!state.measurementsLocked) {
    pointEditor.draw(ctx, eng);
  }
}

/* ============================================================
   8. PANEL DE RESULTADOS
   ============================================================ */
function recalculateAllMeasurements(forceAll = false) {
  state.measurements.forEach((m) => {
    if (forceAll || m.tool.requiresCalibration || m.tool.isSurgical) {
      if (m.tool.requiresCalibration && !calibration.isCalibrated()) return;
      m.result = computeFormattedResult(m.tool, m.points);
    }
  });
}

function renderResultsPanel() {
  dockMenu.setResultsCount(state.measurements.length);

  if (state.measurements.length === 0) {
    dom.resultsList.innerHTML = `
      <div class="results-empty">
        Aún no hay mediciones ni anotaciones trazadas en esta radiografía.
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
          <button type="button" class="result-edit-btn" title="Editar texto, color, grosor y tamaño" style="background:transparent;border:none;color:#94a3b8;cursor:pointer;font-size:13px;padding:2px 5px;border-radius:4px;">✎</button>
          <button type="button" class="result-delete-btn" title="Eliminar">×</button>
        </div>
      </div>
      <div class="result-value-row">
        <span class="result-measured">${m.result.displayValue}</span>
        <span class="result-normal">Ref: ${m.result.normalText}</span>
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
      commitHistoryStep();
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
   9. MODAL DE CALIBRACIÓN (mm / cm)
   ============================================================ */
function openCalibrationModal(pixelDistance) {
  const unit = calibration.getUnit();
  const defMm = settingsManager.get().defaultCalibMm || 25;
  if (dom.calibModalUnit) dom.calibModalUnit.value = unit;
  dom.calibMmInput.value = unit === 'cm' ? (defMm / 10).toFixed(1) : defMm;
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
    dom.calibStatusBadge.textContent = `Calibrado (${calibration.formatMm(ref.realMm)} · ${calibration.pixelsPerMm.toFixed(2)} px/mm)`;
  } else {
    dom.calibStatusBadge.className = 'status-badge status-warn';
    dom.calibStatusBadge.textContent = 'Sin calibrar (solo ángulos)';
  }
}

/* ============================================================
   10. AVISO AUTO-OCULTABLE Y ENLACE DE EVENTOS
   ============================================================ */
function setPrompt(text, opts = {}) {
  dom.toolPromptText.textContent = text;
  if (!dom.promptPill) return;

  if (state.promptHideTimer) {
    clearTimeout(state.promptHideTimer);
    state.promptHideTimer = null;
  }

  dom.promptPill.style.opacity = '1';

  const shouldPersist =
    opts.persistent === true ||
    Boolean(
      state.activeTool ||
        calibration.isActive ||
        fragmentManager.isCutting ||
        state.pacsWindowLevelMode ||
        !engine.hasImage()
    );

  if (!shouldPersist) {
    state.promptHideTimer = setTimeout(() => {
      state.promptHideTimer = null;
      if (
        dom.promptPill &&
        !state.activeTool &&
        !calibration.isActive &&
        !fragmentManager.isCutting &&
        !state.pacsWindowLevelMode &&
        engine.hasImage()
      ) {
        dom.promptPill.style.opacity = '0';
      }
    }, PROMPT_AUTO_HIDE_MS);
  }
}

function resetImageControlsUI() {
  state.imageFilters = { brightness: 100, contrast: 100, rotation: 0, inverted: false };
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

  // Botones globales de barra superior
  dom.openPatientBtn?.addEventListener('click', () => {
    dockMenu.close();
    contextMenu.close();
    patientManager.openPatientModal();
  });

  dom.openExportBtn?.addEventListener('click', () => {
    dockMenu.close();
    contextMenu.close();
    exportManager.open();
  });

  dom.openReportBtn?.addEventListener('click', () => {
    dockMenu.close();
    contextMenu.close();
    openClinicalReportModal();
  });

  dom.openProfilesBtn?.addEventListener('click', () => {
    dockMenu.close();
    contextMenu.close();
    profilesManager.open();
  });

  dom.openSettingsBtn?.addEventListener('click', () => {
    dockMenu.close();
    contextMenu.close();
    settingsManager.open();
  });

  // Franja clínica: Pre-Op / Post-Op, Comparar, mm ↔ cm, Solicitud Casa Comercial y Candado
  dom.phasePreopBtn?.addEventListener('click', () => switchClinicalPhase('preop'));
  dom.phasePostopBtn?.addEventListener('click', () => switchClinicalPhase('postop'));

  dom.openCompareBtn?.addEventListener('click', () => {
    syncActivePhaseSnapshot(true);
    dockMenu.close();
    contextMenu.close();
    patientManager.openCompareModal(calibration.getUnit());
  });

  dom.toggleUnitBtn?.addEventListener('click', () => {
    const next = calibration.getUnit() === 'mm' ? 'cm' : 'mm';
    applyUnitChange(next);
    setPrompt(`Unidad cambiada a ${next === 'cm' ? 'centímetros (cm)' : 'milímetros (mm)'}.`);
  });

  const openOrderModal = () => {
    dockMenu.close();
    contextMenu.close();
    orderListManager.open();
  };
  dom.openOrderBtn?.addEventListener('click', openOrderModal);
  dom.surgeryOrderListBtn?.addEventListener('click', openOrderModal);

  dom.toggleLockBtn?.addEventListener('click', toggleMeasurementsLock);

  dom.calibUnitMmBtn?.addEventListener('click', () => {
    applyUnitChange('mm');
    setPrompt('Unidad establecida en milímetros (mm).');
  });

  dom.calibUnitCmBtn?.addEventListener('click', () => {
    applyUnitChange('cm');
    setPrompt('Unidad establecida en centímetros (cm).');
  });

  dom.loadTraumaInput?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (file) {
      handleOpenTraumaFile(file);
      e.target.value = '';
    }
  });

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

    deactivatePacsMode();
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
    state.pendingReduceImplantId = null;
    if (dom.cutFragmentBtn) dom.cutFragmentBtn.classList.remove('active');
    fragmentManager.deselect();
    implantManager.deselect();
    pointEditor.clear();
    dockMenu.close();

    calibration.start();
    dom.startCalibBtn.classList.add('active');
    updateCanvasCursor();
    setPrompt('Calibración (1/2): Marque un extremo de la esfera (25 mm), regla o implante.', {
      persistent: true
    });
    engine.render();
  });

  dom.calibPresetBtns.forEach((chip) => {
    chip.addEventListener('click', () => {
      const mmVal = parseFloat(chip.dataset.mm);
      const modalUnit = dom.calibModalUnit?.value || 'mm';
      dom.calibMmInput.value = modalUnit === 'cm' ? (mmVal / 10).toFixed(1) : mmVal;
      dom.calibPresetBtns.forEach((c) => c.classList.remove('active'));
      chip.classList.add('active');
    });
  });

  dom.calibModalUnit?.addEventListener('change', () => {
    const cur = parseFloat(dom.calibMmInput.value);
    if (!Number.isFinite(cur) || cur <= 0) return;
    if (dom.calibModalUnit.value === 'cm') {
      dom.calibMmInput.value = (cur / 10).toFixed(2);
    } else {
      dom.calibMmInput.value = (cur * 10).toFixed(1);
    }
  });

  dom.closeCalibModal.addEventListener('click', () => closeCalibrationModal(true));
  dom.cancelCalibBtn.addEventListener('click', () => closeCalibrationModal(true));

  dom.confirmCalibBtn.addEventListener('click', () => {
    const rawVal = parseFloat(dom.calibMmInput.value);
    const inputUnit = dom.calibModalUnit?.value || 'mm';
    const res = calibration.applyCalibration(rawVal, inputUnit);
    if (!res) {
      dom.calibMmInput.focus();
      return;
    }

    closeCalibrationModal(false);
    applyUnitChange(inputUnit);
    updateCanvasCursor();
    commitHistoryStep();
    setPrompt(`Escala calibrada (${calibration.formatMm(res.realMm)}). La línea guía se ocultó automáticamente.`);
    engine.render();
  });

  // Planificación Quirúrgica: Anotaciones y Canal Medular
  dom.surgeryAnnotBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const toolId = btn.dataset.surgeryAnnot;
      const tool = annotationTools.find((t) => t.id === toolId);
      if (tool) selectTool(tool);
    });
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

  dom.simulateOsteotomyBtn?.addEventListener('click', () => runOsteotomySimulation(null));

  dom.cutFragmentBtn?.addEventListener('click', () => {
    state.pendingReduceImplantId = null;
    startFragmentCuttingWorkflow();
  });

  dom.cutFragmentInfoBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    clinicalGuideModal.open(FRAGMENT_CUT_TOOL);
  });

  dom.reduceToImplantBtn?.addEventListener('click', () => triggerReduceToImplant(null));

  dom.addImplantBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!engine.hasImage()) {
        dockMenu.close();
        setPrompt('Cargue primero una radiografía local para insertar plantillas de osteosíntesis.');
        return;
      }

      const type = btn.dataset.addImplant;
      deactivatePacsMode();
      deactivateCurrentTool();
      calibration.cancel();
      dom.startCalibBtn.classList.remove('active');
      fragmentManager.cancelCutting();
      state.pendingReduceImplantId = null;
      if (dom.cutFragmentBtn) dom.cutFragmentBtn.classList.remove('active');
      fragmentManager.deselect();
      contextMenu.close();
      dockMenu.close();

      implantManager.addImplant(type, engine, calibration);
      commitHistoryStep();
    });
  });

  dom.clearSurgeryBtn?.addEventListener('click', () => {
    fragmentManager.clearAll();
    implantManager.clearAll();
    state.pendingReduceImplantId = null;
    if (dom.cutFragmentBtn) dom.cutFragmentBtn.classList.remove('active');
    hideGuide();
    updateSurgeryStatusBadge();
    updateCanvasCursor();
    commitHistoryStep();
    setPrompt('Fragmentos e implantes eliminados. Las mediciones y la calibración se conservan.');
    engine.render();
  });

  // Ajustes de imagen y Ventana/Nivel PACS
  dom.pacsWlBtn?.addEventListener('click', () => {
    if (state.pacsWindowLevelMode) {
      deactivatePacsMode();
      setPrompt('Modo Ventana/Nivel PACS desactivado.');
    } else {
      activatePacsMode();
    }
  });

  dom.brightnessSlider.addEventListener('input', (e) => {
    const val = parseFloat(e.target.value);
    state.imageFilters.brightness = val;
    dom.brightnessVal.textContent = `${val}%`;
    engine.setBrightness(val);
  });

  dom.contrastSlider.addEventListener('input', (e) => {
    const val = parseFloat(e.target.value);
    state.imageFilters.contrast = val;
    dom.contrastVal.textContent = `${val}%`;
    engine.setContrast(val);
  });

  dom.rotationSlider?.addEventListener('input', (e) => {
    const val = parseFloat(e.target.value);
    state.imageFilters.rotation = val;
    engine.setRotation(val);
  });

  dom.rotateLeftBtn?.addEventListener('click', () => engine.rotateBy(-90));
  dom.rotateRightBtn?.addEventListener('click', () => engine.rotateBy(90));
  dom.rotateResetBtn?.addEventListener('click', () => engine.setRotation(0));

  dom.invertRxBtn.addEventListener('click', () => {
    if (!engine.hasImage()) return;
    const isInv = engine.toggleInvert();
    state.imageFilters.inverted = isInv;
    dom.invertRxBtn.textContent = isInv ? 'Normal' : 'Invertir';
  });

  dom.resetViewBtn.addEventListener('click', () => engine.fitToScreen());
  dom.closeGuideBtn.addEventListener('click', hideGuide);

  // Barra inferior: Zoom, Deshacer, Limpiar y Eliminar
  dom.zoomInBtn.addEventListener('click', () => engine.zoomAt(1.2));
  dom.zoomOutBtn.addEventListener('click', () => engine.zoomAt(1 / 1.2));

  dom.undoBtn.addEventListener('click', performUndo);

  dom.clearAllBtn.addEventListener('click', () => {
    if (!engine.hasImage()) return;
    deactivateCurrentTool();
    deactivatePacsMode();
    calibration.cancel();
    dom.startCalibBtn.classList.remove('active');
    fragmentManager.cancelCutting();
    state.pendingReduceImplantId = null;
    if (dom.cutFragmentBtn) dom.cutFragmentBtn.classList.remove('active');
    pointEditor.clear();
    contextMenu.close();

    state.measurements = [];
    state.colorCounter = 0;
    fragmentManager.clearAll();
    implantManager.clearAll();

    renderResultsPanel();
    updateSurgeryStatusBadge();
    updateCanvasCursor();
    commitHistoryStep();
    syncActivePhaseSnapshot(false);
    setPrompt('Mediciones, anotaciones, fragmentos e implantes limpiados. La radiografía y su escala se conservan.');
    engine.render();
  });

  dom.deleteRxBtn?.addEventListener('click', () => {
    if (!engine.hasImage()) {
      setPrompt('No hay ninguna radiografía cargada para eliminar.');
      return;
    }

    const phaseLabel = patientManager.getActivePhase() === 'postop' ? 'Post-Op' : 'Pre-Op';
    if (!window.confirm(`¿Eliminar la radiografía ${phaseLabel} junto con todas sus mediciones e implantes?`)) {
      return;
    }

    clearCanvasForEmptyPhase();
    patientManager.savePhaseSnapshot(patientManager.getActivePhase(), null);
    updatePhaseUI();
    setPrompt(`Radiografía ${phaseLabel} y todos sus trazos eliminados.`);
  });

  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
      const tag = document.activeElement?.tagName;
      if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
        e.preventDefault();
        performUndo();
        return;
      }
    }

    if (e.key === 'Escape') {
      if (orderListManager.isOpen()) {
        orderListManager.close();
        return;
      }
      if (exportManager.isOpen()) {
        exportManager.close();
        return;
      }
      if (reportGenerator.isOpen()) {
        reportGenerator.close();
        return;
      }
      if (patientManager.isAnyModalOpen()) {
        patientManager.closePatientModal();
        patientManager.closeCompareModal();
        return;
      }
      if (settingsManager.isOpen()) {
        settingsManager.close();
        return;
      }
      if (profilesManager.isOpen()) {
        profilesManager.close();
        return;
      }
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
      if (state.pacsWindowLevelMode) {
        deactivatePacsMode();
        setPrompt('Modo Ventana/Nivel PACS desactivado.');
        return;
      }
      if (fragmentManager.isCutting) {
        fragmentManager.cancelCutting();
        state.pendingReduceImplantId = null;
        if (dom.cutFragmentBtn) dom.cutFragmentBtn.classList.remove('active');
        hideGuide();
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
applySettingsToApp(settingsManager.get());
updateUnitButtonsUI();
updatePatientUI(patientManager.getPatient());
updateLockUI();
updatePhaseUI();
initDisclaimer();
renderAnatomySelector();
bindUIEvents();
updateCalibrationBadge();
updateSurgeryStatusBadge();
playSplashIntro();
