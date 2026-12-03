/**
 * TraumaPlan — Controlador Principal Modular (app.js)
 * Orquesta los 7 módulos anatómicos, trauma quirúrgico (clásico y avanzado),
 * Artroplastia Pro (Cadera, Rodilla y Hombro), DICOM local, Visor Dual,
 * atajos de precisión en PC y exportación limpia a PDF / .trauma.
 */

import { ANATOMY_REGIONS, getRegionById } from './data/anatomyIcons.js';
import { getClinicalGuide, ClinicalGuideModal } from './data/clinicalGuides.js';
import { CanvasEngine } from './core/canvasEngine.js';
import { CalibrationManager } from './core/calibration.js';
import { PointEditor } from './core/pointEditor.js';
import { DockMenuManager } from './core/dockMenu.js';
import { SettingsManager } from './core/settingsManager.js';
import { ProfilesManager } from './core/profilesManager.js';
import { PatientManager } from './core/patientManager.js';
import { ReportGenerator } from './core/reportGenerator.js';
import { ExportManager } from './core/exportManager.js';
import { DualViewManager } from './core/dualViewManager.js';
import { HistoryManager } from './core/historyManager.js';
import { StudySessionManager } from './core/studySession.js';
import { WorkspaceStabilityManager } from './core/workspaceStability.js';
import {
  getModuleForRegion,
  UNIVERSAL_TOOLS,
  computeFormattedResult,
  clamp
} from './core/universalTools.js';
import { playSplashIntro } from './core/splashIntro.js';
import {
  TRAUMA_LOGO_SVG,
  getNextMeasurementColor,
  MeasurementContextMenu
} from './core/measurementStyle.js';
import { distance, drawPoint, drawSegment } from './core/geometry.js';

import { annotationTools } from './surgery/annotationTools.js';
import { OrderListManager } from './surgery/orderListManager.js';
import { coraTools } from './surgery/coraEngine.js';
import { FragmentManager, FRAGMENT_CUT_TOOL } from './surgery/fragmentEngine.js';
import { ImplantManager, mountAdvancedTraumaButtons } from './surgery/implantEngine.js';
import {
  findLatestCoraMeasurement,
  simulateOsteotomyFromCora
} from './surgery/osteotomySim.js';
import { reduceFragmentToImplant } from './surgery/implantReduction.js';
import { ArthroplastyManager } from './arthroplasty/arthroplastyEngine.js';
import { mountArthroplastyPanel } from './arthroplasty/arthroplastyPanel.js';

const LONG_PRESS_MS = 520;
const PROMPT_AUTO_HIDE_MS = 4200;

/* ============================================================
   ESTADO Y REFERENCIAS DEL DOM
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
  imageFilters: { brightness: 100, contrast: 100, rotation: 0, inverted: false },
  pendingPhaseRestore: null,
  pendingReduceImplantId: null,
  pendingDicomMeta: null,
  pendingLoadTargetProj: null,
  dicomCalibSource: null,
  measurementsLocked: false,
  pacsWindowLevelMode: false,
  pacsDrag: null,
  longPressTimer: null,
  longPressStartPt: null,
  promptHideTimer: null
};

const $ = (id) => document.getElementById(id);

const dom = {
  disclaimerModal: $('disclaimer-modal'),
  disclaimerScrollBox: $('disclaimer-scroll-box'),
  scrollHint: $('scroll-hint'),
  acceptDisclaimerBtn: $('accept-disclaimer-btn'),
  calibModal: $('calibration-modal'),
  closeCalibModal: $('close-calib-modal'),
  cancelCalibBtn: $('cancel-calib-btn'),
  confirmCalibBtn: $('confirm-calib-btn'),
  calibMmInput: $('calib-mm-input'),
  calibModalUnit: $('calib-modal-unit'),
  calibPixelInfo: $('calib-pixel-info'),
  calibPresetBtns: document.querySelectorAll('.chip-btn'),
  loadTraumaInput: $('load-trauma-input'),
  goHomeBtn: $('go-home-btn'),
  activeModulePill: $('active-module-pill'),
  activeProfilePill: $('active-profile-pill'),
  openPatientBtn: $('open-patient-btn'),
  openExportBtn: $('open-export-btn'),
  openReportBtn: $('open-report-btn'),
  openProfilesBtn: $('open-profiles-btn'),
  openSettingsBtn: $('open-settings-btn'),
  phasePreopBtn: $('phase-preop-btn'),
  phasePreopDot: $('phase-preop-dot'),
  phasePostopBtn: $('phase-postop-btn'),
  phasePostopDot: $('phase-postop-dot'),
  projApBtn: $('proj-ap-btn'),
  projApDot: $('proj-ap-dot'),
  projLatBtn: $('proj-lat-btn'),
  projLatDot: $('proj-lat-dot'),
  toggleSplitBtn: $('toggle-split-btn'),
  openCompareBtn: $('open-compare-btn'),
  toggleUnitBtn: $('toggle-unit-btn'),
  openOrderBtn: $('open-order-btn'),
  toggleLockBtn: $('toggle-lock-btn'),
  changeRegionBtn: $('change-region-btn'),
  rxFileInput: $('rx-file-input'),
  selectorView: $('module-selector-view'),
  anatomyGrid: $('anatomy-grid'),
  workspaceView: $('workspace-view'),
  stageShell: $('stage-shell'),
  startCalibBtn: $('start-calib-btn'),
  calibUnitMmBtn: $('calib-unit-mm-btn'),
  calibUnitCmBtn: $('calib-unit-cm-btn'),
  calibStatusBadge: $('calib-status-badge'),
  moduleToolsList: $('module-tools-list'),
  surgicalToolsList: $('surgical-tools-list'),
  pacsWlBtn: $('pacs-wl-btn'),
  brightnessSlider: $('brightness-slider'),
  brightnessVal: $('brightness-val'),
  contrastSlider: $('contrast-slider'),
  contrastVal: $('contrast-val'),
  rotationSlider: $('rotation-slider'),
  rotationVal: $('rotation-val'),
  rotateLeftBtn: $('rotate-left-btn'),
  rotateResetBtn: $('rotate-reset-btn'),
  rotateRightBtn: $('rotate-right-btn'),
  invertRxBtn: $('invert-rx-btn'),
  resetViewBtn: $('reset-view-btn'),
  surgeryAnnotBtns: document.querySelectorAll('[data-surgery-annot]'),
  surgeryCoraBtns: document.querySelectorAll('[data-surgery-cora]'),
  surgeryCoraInfoBtns: document.querySelectorAll('[data-surgery-cora-info]'),
  simulateOsteotomyBtn: $('btn-simulate-osteotomy'),
  cutFragmentBtn: $('btn-cut-fragment'),
  cutFragmentInfoBtn: $('btn-cut-fragment-info'),
  reduceToImplantBtn: $('btn-reduce-to-implant'),
  addImplantBtns: document.querySelectorAll('[data-add-implant]'),
  surgeryOrderListBtn: $('btn-surgery-order-list'),
  surgeryStatusBadge: $('surgery-status-badge'),
  clearSurgeryBtn: $('btn-clear-surgery'),
  canvasStage: $('canvas-stage'),
  canvas: $('trauma-canvas'),
  emptyCanvasState: $('empty-canvas-state'),
  emptyModuleIcon: $('empty-module-icon'),
  emptyModuleTitle: $('empty-module-title'),
  emptyPhaseHint: $('empty-phase-hint'),
  centerUploadBtn: $('center-upload-btn'),
  measurementGuide: $('measurement-guide'),
  guideTitle: $('guide-title'),
  closeGuideBtn: $('close-guide-btn'),
  guideDiagram: $('guide-diagram'),
  guideActiveStep: $('guide-active-step'),
  guideInstruction: $('guide-instruction'),
  promptPill: $('prompt-pill'),
  toolPromptText: $('tool-prompt-text'),
  zoomIndicator: $('zoom-indicator'),
  zoomOutBtn: $('zoom-out-btn'),
  zoomInBtn: $('zoom-in-btn'),
  undoBtn: $('undo-btn'),
  clearAllBtn: $('clear-all-btn'),
  deleteRxBtn: $('delete-rx-btn'),
  resultsList: $('results-list')
};

/* ============================================================
   INSTANCIAS DEL MOTOR
   ============================================================ */
const calibration = new CalibrationManager();
const pointEditor = new PointEditor();
const dockMenu = new DockMenuManager();
let arthroplastyPanel = null;
let stability = null;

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
    stability?.scheduleAutosave();
  },
  onOpenReport: () => openClinicalReportModal(),
  onStatus: (msg) => setPrompt(msg)
});

const dualView = new DualViewManager(dom.stageShell, {
  onRequestEditProjection: (proj) => studySession.switchProjection(proj),
  onRequestLoadProjection: (proj) => {
    state.pendingLoadTargetProj = proj;
    dom.rxFileInput?.click();
  },
  onLayoutChange: () => {
    studySession.updatePhaseUI();
    requestAnimationFrame(() => {
      engine.resize();
      if (engine.hasImage()) engine.render();
    });
  }
});

const reportGenerator = new ReportGenerator({
  onSyncData: ({ patient, settings }) => {
    if (patient) patientManager.setPatient(patient);
    if (settings) {
      settingsManager.settings = {
        ...settingsManager.settings,
        surgeonName: settings.surgeonName,
        specialty: settings.specialty,
        institution: settings.institution
      };
      if (typeof settingsManager._save === 'function') settingsManager._save();
    }
  },
  onStatus: (msg) => setPrompt(msg)
});

const exportManager = new ExportManager({
  getContext: () => {
    captureCleanActiveSnapshot();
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
      preSnap: enrichSnapshotForReport(phases.preop, 'preop'),
      postSnap: enrichSnapshotForReport(phases.postop, 'postop')
    };
  },
  onOpenTraumaPicker: () => dom.loadTraumaInput?.click(),
  onOpenReportPdf: () => openClinicalReportModal(),
  onStatus: (msg) => setPrompt(msg)
});

const orderListManager = new OrderListManager({
  getContext: () => {
    const region = state.currentRegionId ? getRegionById(state.currentRegionId) : null;
    return {
      implants: implantManager.implants || [],
      prostheses: arthroplastyManager.prostheses || [],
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
  getCurrentState: () => studySession.buildCurrentProfileSnapshot(),
  onLoadProfile: (record) => studySession.loadProfileIntoWorkspace(record),
  onActiveProfileChange: (profile) => updateActiveProfilePill(profile),
  onStatus: (msg) => setPrompt(msg)
});

const clinicalGuideModal = new ClinicalGuideModal({
  onStartTool: (tool) => {
    if (tool.id === FRAGMENT_CUT_TOOL.id) startFragmentCuttingWorkflow();
    else selectTool(tool);
  }
});

const contextMenu = new MeasurementContextMenu({
  onChange: () => {
    renderResultsPanel();
    engine.render();
    historyManager.scheduleCommit();
  },
  onDelete: (measurement) => {
    state.measurements = state.measurements.filter((item) => item.id !== measurement.id);
    pointEditor.clear();
    renderResultsPanel();
    historyManager.commit();
    setPrompt('Elemento eliminado.');
    engine.render();
  }
});

const fragmentManager = new FragmentManager(dom.canvasStage, {
  onChange: () => {
    updateSurgeryStatusBadge();
    updateCanvasCursor();
    engine.render();
    if (!historyManager.isRestoring && !fragmentManager.isDragging() && !fragmentManager.isCutting) {
      historyManager.scheduleCommit();
    }
  },
  onStatus: (msg) => setPrompt(msg),
  onStepChange: (stepIdx) => {
    if (!dom.measurementGuide.classList.contains('hidden')) {
      updateGuideActiveStep(FRAGMENT_CUT_TOOL, stepIdx);
    }
  },
  onCutFinished: (frag) => {
    dom.cutFragmentBtn?.classList.remove('active');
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
    historyManager.commit();
  }
});

const implantManager = new ImplantManager(dom.canvasStage, {
  onChange: () => {
    updateSurgeryStatusBadge();
    updateCanvasCursor();
    engine.render();
    if (!historyManager.isRestoring && !implantManager.isDragging()) {
      historyManager.scheduleCommit();
    }
  },
  onStatus: (msg) => setPrompt(msg),
  onReduceToImplant: (imp) => triggerReduceToImplant(imp)
});

const arthroplastyManager = new ArthroplastyManager(dom.canvasStage, {
  onChange: () => {
    arthroplastyPanel?.refreshBadge();
    updateSurgeryStatusBadge();
    updateCanvasCursor();
    engine.render();
    if (!historyManager.isRestoring && !arthroplastyManager.isDragging()) {
      historyManager.scheduleCommit();
    }
  },
  onStatus: (msg) => setPrompt(msg)
});

function insertTraumaImplant(type) {
  if (!engine.hasImage()) {
    dockMenu.close();
    setPrompt('Cargue primero una radiografía local para insertar plantillas de osteosíntesis.');
    return;
  }
  deactivatePacsMode();
  deactivateCurrentTool();
  calibration.cancel();
  dom.startCalibBtn.classList.remove('active');
  fragmentManager.cancelCutting();
  state.pendingReduceImplantId = null;
  dom.cutFragmentBtn?.classList.remove('active');
  fragmentManager.deselect();
  arthroplastyManager.deselect();
  pointEditor.clear();
  contextMenu.close();
  dockMenu.close();
  stability?.ensureOverlaysVisible();
  implantManager.addImplant(type, engine, calibration);
  historyManager.commit();
}

arthroplastyPanel = mountArthroplastyPanel(dom.surgicalToolsList, {
  onAddProsthesis: (type) => {
    if (!engine.hasImage()) {
      dockMenu.close();
      setPrompt('Cargue primero una radiografía local para insertar plantillas de artroplastia.');
      return;
    }
    deactivatePacsMode();
    deactivateCurrentTool();
    calibration.cancel();
    dom.startCalibBtn.classList.remove('active');
    fragmentManager.cancelCutting();
    state.pendingReduceImplantId = null;
    dom.cutFragmentBtn?.classList.remove('active');
    fragmentManager.deselect();
    implantManager.deselect();
    pointEditor.clear();
    contextMenu.close();
    dockMenu.close();

    stability?.ensureOverlaysVisible();
    const added = arthroplastyManager.addProsthesis(type, engine, calibration, {
      defaultOpacity: settingsManager.get().implantOpacity
    });
    if (added) historyManager.commit();
  }
});

// Inyectar los nuevos implantes de Húmero y Reconstrucción Maleable en Cirugía
mountAdvancedTraumaButtons(dom.surgicalToolsList, (type) => insertTraumaImplant(type));

const engine = new CanvasEngine(dom.canvas, dom.canvasStage, {
  onImageLoaded: (_img, fileName) => studySession.handleEngineImageLoaded(fileName),
  onZoomChange: (scale) => {
    dom.zoomIndicator.textContent = `${Math.round(scale * 100)}%`;
  },
  onRotationChange: (deg) => {
    state.imageFilters.rotation = Math.round(deg);
    if (dom.rotationSlider) dom.rotationSlider.value = Math.round(deg);
    if (dom.rotationVal) dom.rotationVal.textContent = `${Math.round(deg)}°`;
  },
  onRenderOverlay: (ctx, eng) => renderAllOverlays(ctx, eng),
  onPointerDown: ({ screenPt, imgPt, originalEvent }) => handleCanvasPointerDown(screenPt, imgPt, originalEvent),
  onPointerMove: ({ screenPt, imgPt, originalEvent }) => handleCanvasPointerMove(screenPt, imgPt, originalEvent),
  onPointerUp: () => handleCanvasPointerUp(),
  onContextMenu: ({ screenPt, clientX, clientY }) => handleCanvasContextMenu(screenPt, clientX, clientY)
});

const historyManager = new HistoryManager({
  state,
  engine,
  calibration,
  fragmentManager,
  implantManager,
  arthroplastyManager,
  pointEditor,
  contextMenu,
  settingsManager,
  onAfterRestore: () => {
    updateCalibrationBadge();
    renderResultsPanel();
    updateSurgeryStatusBadge();
    updateCanvasCursor();
    engine.render();
  },
  onPrompt: (msg, opts) => setPrompt(msg, opts),
  onUpdateGuideStep: (tool, idx) => updateGuideActiveStep(tool, idx)
});

const studySession = new StudySessionManager({
  dom,
  state,
  engine,
  calibration,
  dualView,
  patientManager,
  profilesManager,
  settingsManager,
  historyManager,
  fragmentManager,
  implantManager,
  arthroplastyManager,
  pointEditor,
  contextMenu,
  clinicalGuideModal,
  dockMenu,
  onResetImageControlsUI: resetImageControlsUI,
  onDeactivatePacs: deactivatePacsMode,
  onDeactivateTool: deactivateCurrentTool,
  onUpdateCalibrationBadge: updateCalibrationBadge,
  onUpdateSurgeryBadge: updateSurgeryStatusBadge,
  onRenderResults: renderResultsPanel,
  onUpdateCursor: updateCanvasCursor,
  onOpenRegion: openRegionWorkspace,
  onApplyUnitChange: applyUnitChange,
  onPrompt: setPrompt
});

stability = new WorkspaceStabilityManager({
  dom,
  state,
  engine,
  calibration,
  historyManager,
  studySession,
  fragmentManager,
  implantManager,
  arthroplastyManager,
  patientManager,
  dualView,
  pointEditor,
  contextMenu,
  onAfterRestore: () => {
    updateCalibrationBadge();
    renderResultsPanel();
    updateSurgeryStatusBadge();
    updateCanvasCursor();
    engine.render();
  },
  onPrompt: (msg, opts) => setPrompt(msg, opts),
  onUpdateGuideStep: (tool, idx) => updateGuideActiveStep(tool, idx)
});

/* ============================================================
   INTERFAZ, UNIDADES, CANDADO, PACS Y SELECTOR ANATÓMICO
   ============================================================ */
function injectBrandLogos() {
  document.querySelectorAll('.brand-logo-slot').forEach((slot) => {
    slot.innerHTML = TRAUMA_LOGO_SVG;
  });
}

function applySettingsToApp(s) {
  implantManager.setOptions({ defaultOpacity: s.implantOpacity, showScrewLabels: s.showScrewLabels });
  if (dom.calibMmInput && !dom.calibModal.classList.contains('active')) {
    dom.calibMmInput.value = s.defaultCalibMm;
  }
}

function updateActiveProfilePill(profile) {
  if (!dom.activeProfilePill) return;
  if (profile?.name) {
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
  if (pat?.name) {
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
  const locked = state.measurementsLocked;
  dom.toggleLockBtn.textContent = locked ? '🔒 Mediciones' : '🔓 Mediciones';
  dom.toggleLockBtn.style.color = locked ? '#fcd34d' : '#cbd5e1';
  dom.toggleLockBtn.style.borderColor = locked ? 'rgba(245,158,11,0.55)' : '';
  dom.toggleLockBtn.style.background = locked ? 'rgba(245,158,11,0.14)' : '';
}

function toggleMeasurementsLock() {
  state.measurementsLocked = !state.measurementsLocked;
  if (state.measurementsLocked) pointEditor.clear();
  updateLockUI();
  updateCanvasCursor();
  engine.render();
  setPrompt(
    state.measurementsLocked
      ? 'Mediciones bloqueadas: mueva implantes, prótesis o fragmentos sin desplazar ángulos.'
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
  dom.cutFragmentBtn?.classList.remove('active');
  fragmentManager.deselect();
  implantManager.deselect();
  arthroplastyManager.deselect();
  pointEditor.clear();
  contextMenu.close();

  state.pacsWindowLevelMode = true;
  state.pacsDrag = null;
  dom.pacsWlBtn?.classList.add('active');
  dockMenu.close();
  updateCanvasCursor();
  setPrompt('Modo Ventana/Nivel PACS activo: arrastre sobre la Rx (↔ Contraste · ↕ Brillo). Esc para salir.', {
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

function updateUnitButtonsUI() {
  const unit = calibration.getUnit();
  if (dom.toggleUnitBtn) dom.toggleUnitBtn.textContent = unit === 'cm' ? 'Unidad: cm ⇄ mm' : 'Unidad: mm ⇄ cm';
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
  if (engine.hasImage()) engine.render();
}

function captureCleanActiveSnapshot() {
  if (!engine.hasImage()) return;
  stability?.ensureOverlaysVisible();
  const d1 = implantManager.deselect();
  const d2 = arthroplastyManager.deselect();
  const d3 = fragmentManager.deselect();
  pointEditor.clear();
  if (d1 || d2 || d3) engine.render();
  studySession.syncActivePhaseSnapshot(true);
}

function enrichSnapshotForReport(snap, phase) {
  if (!snap) return null;
  if (phase !== patientManager.getActivePhase()) return snap;

  const hasImps = Array.isArray(snap.implantsSummary) && snap.implantsSummary.length > 0;
  const hasProsts = Array.isArray(snap.prosthesesSummary) && snap.prosthesesSummary.length > 0;
  return {
    ...snap,
    implantsSummary: hasImps ? snap.implantsSummary : implantManager.getClinicalSummaryList(),
    prosthesesSummary: hasProsts ? snap.prosthesesSummary : arthroplastyManager.getClinicalSummaryList()
  };
}

function getDistinctSecondaryProjectionSnap(phase, mainSnap) {
  const activeProj = typeof dualView.getActiveProjection === 'function' ? dualView.getActiveProjection() : 'ap';
  const otherProj = activeProj === 'lat' ? 'ap' : 'lat';
  const candidate =
    typeof dualView.getSnapshot === 'function'
      ? dualView.getSnapshot(phase, otherProj)
      : dualView.snapshots?.[phase]?.[otherProj] || null;
  if (!candidate) return null;
  const candImg = candidate.renderedPreviewDataUrl || candidate.imageDataUrl;
  const mainImg = mainSnap?.renderedPreviewDataUrl || mainSnap?.imageDataUrl;
  if (!candImg || candImg === mainImg) return null;
  return candidate;
}

function openClinicalReportModal() {
  captureCleanActiveSnapshot();
  const region = state.currentRegionId ? getRegionById(state.currentRegionId) : null;
  const phases = patientManager.getAllPhases();
  const preSnap = enrichSnapshotForReport(phases.preop, 'preop');
  const postSnap = enrichSnapshotForReport(phases.postop, 'postop');

  reportGenerator.open({
    patient: patientManager.getPatient(),
    settings: settingsManager.get(),
    regionName: region?.name || 'Planificación Traumatológica',
    unit: calibration.getUnit(),
    preSnap,
    postSnap,
    preLatSnap: getDistinctSecondaryProjectionSnap('preop', preSnap),
    postLatSnap: getDistinctSecondaryProjectionSnap('postop', postSnap)
  });
}

function initDisclaimer() {
  if (settingsManager.hasAcceptedDisclaimer()) dom.disclaimerModal.classList.remove('active');
  const box = dom.disclaimerScrollBox;
  const checkScroll = () => {
    if (box.scrollTop + box.clientHeight >= box.scrollHeight - 12) {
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

function renderAnatomySelector() {
  dom.anatomyGrid.innerHTML = '';
  ANATOMY_REGIONS.forEach((region) => {
    const mod = getModuleForRegion(region.id);
    const hasDedicated = Boolean(mod);
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'anatomy-card';
    card.innerHTML = `
      <div class="anatomy-card-icon">${region.svg}</div>
      <div class="anatomy-card-body">
        <div class="anatomy-card-header">
          <span class="anatomy-card-title">${region.name}</span>
          <span class="anatomy-card-badge ${hasDedicated ? '' : 'upcoming'}">
            ${hasDedicated ? `${mod.tools.length} mediciones` : 'Herram. Base'}
          </span>
        </div>
        <p class="anatomy-card-desc">${region.description}</p>
        <div class="anatomy-card-tags">
          ${region.tags.map((t) => `<span class="anatomy-tag">${t}</span>`).join('')}
        </div>
      </div>`;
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
  dom.cutFragmentBtn?.classList.remove('active');
  pointEditor.clear();
  contextMenu.close();
  clinicalGuideModal.close();
  dockMenu.close();

  if (!preservePhases && changedRegion) {
    dualView.setSplitMode(false);
    dualView.clearAll();
    patientManager.savePhaseSnapshot('preop', null);
    patientManager.savePhaseSnapshot('postop', null);
    patientManager.setActivePhase('preop');
    studySession.clearCanvasForEmptyPhase();
  }

  dom.selectorView.classList.add('hidden');
  dom.workspaceView.classList.remove('hidden');
  dom.activeModulePill.textContent = region.shortName;
  dom.activeModulePill.classList.remove('hidden');
  dom.emptyModuleIcon.innerHTML = region.svg;
  dom.emptyModuleTitle.textContent = region.name;

  renderModuleTools(region.id);
  arthroplastyPanel?.setJointForRegion(region.id);
  studySession.updatePhaseUI();
  updateCanvasCursor();

  requestAnimationFrame(() => {
    engine.resize();
    if (engine.hasImage()) {
      engine.render();
      setPrompt(`Módulo ${region.shortName} activo. Abra "Medir" o "Cirugía" a la izquierda.`);
    } else {
      setPrompt(`Módulo ${region.shortName} listo. Cargue una radiografía/DICOM o abra un estudio en "Guardar".`);
    }
  });
}

function goHomeSelector() {
  if (engine.hasImage()) studySession.syncActivePhaseSnapshot(true);
  deactivateCurrentTool();
  deactivatePacsMode();
  calibration.cancel();
  fragmentManager.cancelCutting();
  state.pendingReduceImplantId = null;
  dom.cutFragmentBtn?.classList.remove('active');
  pointEditor.clear();
  contextMenu.close();
  clinicalGuideModal.close();
  dockMenu.close();

  dom.workspaceView.classList.add('hidden');
  dom.selectorView.classList.remove('hidden');
  dom.activeModulePill.classList.add('hidden');
}

/* ============================================================
   HERRAMIENTAS DEL MÓDULO, GUÍAS Y CIRUGÍA
   ============================================================ */
function renderModuleTools(regionId) {
  dom.moduleToolsList.innerHTML = '';
  const dedicated = getModuleForRegion(regionId)?.tools || [];

  const appendToolRow = (tool) => {
    const guide = getClinicalGuide(tool);
    const fullSubtitle = guide.fullName !== guide.shortTitle ? guide.fullName : '';
    const row = document.createElement('div');
    row.style.cssText = 'display:flex;align-items:stretch;gap:5px;';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tool-btn';
    btn.dataset.toolId = tool.id;
    btn.style.cssText = 'flex:1;min-width:0;';
    btn.innerHTML = `
      <span class="tool-icon">${tool.icon || '📐'}</span>
      <span class="tool-label" style="display:flex;flex-direction:column;min-width:0;line-height:1.25;">
        <span style="font-weight:700;font-size:12.5px;color:#f1f5f9;">${guide.shortTitle}</span>
        ${fullSubtitle ? `<span style="font-size:10.5px;color:#94a3b8;font-weight:400;white-space:normal;">${fullSubtitle}</span>` : ''}
      </span>
      ${tool.requiresCalibration ? '<span class="soon-tag">mm</span>' : ''}`;
    btn.addEventListener('click', () => selectTool(tool));

    const infoBtn = document.createElement('button');
    infoBtn.type = 'button';
    infoBtn.title = `Protocolo y bibliografía de ${guide.shortTitle}`;
    infoBtn.setAttribute('aria-label', `Ver ficha técnica de ${guide.shortTitle}`);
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
    sep.style.cssText = 'margin:9px 0 4px;font-size:10.5px;color:#64748b;text-transform:uppercase;letter-spacing:0.6px;font-weight:700;';
    sep.textContent = 'Herramientas Generales';
    dom.moduleToolsList.appendChild(sep);
  }
  UNIVERSAL_TOOLS.forEach(appendToolRow);
}

function selectTool(tool) {
  if (!engine.hasImage()) {
    dockMenu.close();
    setPrompt('Primero cargue una radiografía local o DICOM para activar las mediciones.');
    return;
  }
  deactivatePacsMode();
  contextMenu.close();
  clinicalGuideModal.close();

  if (state.activeTool?.id === tool.id) {
    deactivateCurrentTool();
    dockMenu.close();
    setPrompt('Modo edición libre: mueva puntos, cuadros, fragmentos, implantes o prótesis.');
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
  dom.cutFragmentBtn?.classList.remove('active');
  fragmentManager.deselect();
  implantManager.deselect();
  arthroplastyManager.deselect();
  pointEditor.clear();

  stability?.ensureOverlaysVisible();
  state.activeTool = tool;
  state.draftPoints = [];
  state.hoverPoint = null;
  highlightActiveToolButton(tool.id);
  dockMenu.close();
  if (settingsManager.get().autoShowGuide) showGuide(tool);
  updateCanvasCursor();
  setPrompt(tool.promptSteps?.[0] || `Marque ${tool.pointsRequired} puntos para ${tool.name}.`, { persistent: true });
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
    dom.cutFragmentBtn?.classList.remove('active');
    hideGuide();
    setPrompt('Recorte de fragmento cancelado.');
    return;
  }
  deactivateCurrentTool();
  calibration.cancel();
  dom.startCalibBtn.classList.remove('active');
  implantManager.deselect();
  arthroplastyManager.deselect();
  pointEditor.clear();
  dockMenu.close();

  stability?.ensureOverlaysVisible();
  dom.cutFragmentBtn?.classList.add('active');
  if (settingsManager.get().autoShowGuide) showGuide(FRAGMENT_CUT_TOOL);
  fragmentManager.startCutting();
}

function triggerReduceToImplant(targetImp = null) {
  if (!engine.hasImage()) {
    dockMenu.close();
    setPrompt('Cargue primero una radiografía local.');
    return;
  }
  deactivatePacsMode();
  const imp = targetImp || implantManager.getSelected() || implantManager.implants[implantManager.implants.length - 1];
  if (!imp) {
    dockMenu.open('surgery');
    setPrompt('Primero coloque una placa, clavo o fijador en la radiografía para usarlo como molde de reducción.');
    return;
  }
  const frag = fragmentManager.getSelected() || fragmentManager.fragments[fragmentManager.fragments.length - 1];
  dockMenu.close();
  if (!frag) {
    state.pendingReduceImplantId = imp.id;
    startFragmentCuttingWorkflow();
    setPrompt('Reducción al implante: rodee el fragmento desplazado; al cerrar el recorte se alineará contra el implante.', {
      persistent: true
    });
    return;
  }
  stability?.ensureOverlaysVisible();
  const res = reduceFragmentToImplant(frag, imp, engine, calibration, fragmentManager);
  if (res.message) setPrompt(res.message);
  engine.render();
  historyManager.commit();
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
  const idx = clamp(stepIndex, 0, Math.max(0, total - 1));
  dom.guideActiveStep.textContent = tool.promptSteps?.[idx] || `Paso ${idx + 1}/${total}: Marque el siguiente punto.`;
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
    </button>`;
  dom.guideInstruction.querySelector('#open-full-guide-inline')?.addEventListener('click', (e) => {
    e.stopPropagation();
    clinicalGuideModal.open(tool);
  });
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
  dom.cutFragmentBtn?.classList.remove('active');
  implantManager.deselect();
  arthroplastyManager.deselect();
  pointEditor.clear();
  contextMenu.close();
  clinicalGuideModal.close();
  dockMenu.close();

  stability?.ensureOverlaysVisible();
  const res = simulateOsteotomyFromCora(coraM, engine, fragmentManager);
  if (!res.ok) setPrompt(res.message);
  else historyManager.commit();
}

function updateSurgeryStatusBadge() {
  const fragCount = fragmentManager.fragments.length;
  const impCount = implantManager.getCount();
  const artCount = arthroplastyManager.getCount();
  const hasAny = fragCount > 0 || impCount > 0 || artCount > 0;
  if (dom.surgeryStatusBadge) {
    dom.surgeryStatusBadge.classList.toggle('hidden', !hasAny);
    dom.surgeryStatusBadge.textContent =
      artCount > 0
        ? `${fragCount} frag. · ${impCount} imp. · ${artCount} prót.`
        : `${fragCount} fragmento${fragCount === 1 ? '' : 's'} · ${impCount} implante${impCount === 1 ? '' : 's'}`;
  }
  dom.clearSurgeryBtn?.classList.toggle('hidden', !hasAny);
}

function updateCanvasCursor() {
  if (engine.spacePressed) return;
  if (state.pacsWindowLevelMode) {
    dom.canvas.style.cursor = state.pacsDrag ? 'grabbing' : 'all-scroll';
    return;
  }
  if (stability?.areOverlaysHidden()) {
    dom.canvas.style.cursor = engine.hasImage() ? 'grab' : 'default';
    return;
  }
  const c =
    fragmentManager.getCursor() ||
    arthroplastyManager.getCursor() ||
    implantManager.getCursor() ||
    (!state.measurementsLocked ? pointEditor.getCursor() : null);
  if (c) {
    dom.canvas.style.cursor = c;
    return;
  }
  dom.canvas.style.cursor = calibration.isActive || state.activeTool ? 'crosshair' : engine.hasImage() ? 'grab' : 'default';
}

/* ============================================================
   INTERACCIÓN SOBRE EL LIENZO Y RENDERIZADO
   ============================================================ */
function handleCanvasPointerDown(screenPt, imgPt, originalEvent) {
  const pointerType = originalEvent?.pointerType || 'mouse';
  cancelLongPress();
  if (contextMenu.isOpen()) contextMenu.close();

  if (state.pacsWindowLevelMode) {
    state.pacsDrag = {
      startScreenPt: { x: screenPt.x, y: screenPt.y },
      startBrightness: state.imageFilters.brightness,
      startContrast: state.imageFilters.contrast
    };
    updateCanvasCursor();
    return;
  }
  if (stability?.areOverlaysHidden()) {
    engine.startPan(screenPt);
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
          navigator.vibrate?.(15);
          dockMenu.close();
          contextMenu.open(targetM, cx, cy);
          engine.render();
        }, LONG_PRESS_MS);
      }
    }

    if (!state.measurementsLocked && pointEditor.tryStartDrag(screenPt, state.measurements, calibration, engine, pointerType)) {
      fragmentManager.deselect();
      implantManager.deselect();
      arthroplastyManager.deselect();
      setPrompt(
        pointEditor.draggingTarget?.type === 'label'
          ? 'Arrastre el cuadro de resultado libremente (puede sacarlo fuera de la radiografía).'
          : 'Arrastre el punto para afinar la posición. Suelte para fijar.'
      );
      updateCanvasCursor();
      engine.render();
      return;
    }
    if (arthroplastyManager.tryStartDrag(screenPt, imgPt, engine, calibration, pointerType)) {
      cancelLongPress();
      fragmentManager.deselect();
      implantManager.deselect();
      updateCanvasCursor();
      engine.render();
      return;
    }
    if (implantManager.tryStartDrag(screenPt, imgPt, engine, calibration, pointerType)) {
      cancelLongPress();
      fragmentManager.deselect();
      arthroplastyManager.deselect();
      updateCanvasCursor();
      engine.render();
      return;
    }
    if (fragmentManager.tryStartDrag(screenPt, imgPt, engine, pointerType)) {
      cancelLongPress();
      arthroplastyManager.deselect();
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
    updateGuideActiveStep(tool, count);
    setPrompt(tool.promptSteps?.[count] || `Paso ${count + 1}/${tool.pointsRequired}: Marque el siguiente punto.`, {
      persistent: true
    });
    engine.render();
    return;
  }

  const s = settingsManager.get();
  const result = computeFormattedResult(tool, state.draftPoints, calibration);
  const newMeasurement = {
    id: state.nextMeasurementId++,
    tool,
    points: [...state.draftPoints],
    result,
    color: getNextMeasurementColor(state.colorCounter++),
    lineWidth: s.defaultLineWidth,
    fontSize: s.defaultFontSize,
    customName: '',
    labelPos: null
  };
  state.measurements.push(newMeasurement);
  deactivateCurrentTool();
  renderResultsPanel();
  historyManager.commit();
  engine.render();

  if (tool.openStyleOnCreate) {
    const rect = dom.canvas.getBoundingClientRect();
    const cx = originalEvent?.clientX ?? rect.left + screenPt.x;
    const cy = originalEvent?.clientY ?? rect.top + screenPt.y;
    setPrompt('Escriba el texto de su anotación y ajuste color o tamaño. También puede arrastrarla libremente.');
    requestAnimationFrame(() => contextMenu.open(newMeasurement, cx + 10, cy + 10));
    return;
  }

  const isCora = tool.id === 'surgery_cora_opening' || tool.id === 'surgery_cora_closing';
  setPrompt(
    isCora
      ? `${tool.shortName}: ${result.displayValue} — Abra "Cirugía" o "Datos" y pulse "⚡ Simular Osteotomía".`
      : `${tool.shortName || tool.name}: ${result.displayValue} — Arrastre puntos/cuadro para afinar.`
  );
}

function handleCanvasPointerMove(screenPt, imgPt, originalEvent) {
  const pointerType = originalEvent?.pointerType || 'mouse';
  if (state.longPressStartPt && distance(screenPt, state.longPressStartPt) > 10) cancelLongPress();

  if (state.pacsDrag) {
    const dx = screenPt.x - state.pacsDrag.startScreenPt.x;
    const dy = state.pacsDrag.startScreenPt.y - screenPt.y;
    const c = Math.round(clamp(state.pacsDrag.startContrast + dx * 0.45, 40, 220));
    const b = Math.round(clamp(state.pacsDrag.startBrightness + dy * 0.45, 40, 200));
    state.imageFilters.contrast = c;
    state.imageFilters.brightness = b;
    dom.contrastSlider.value = c;
    dom.contrastVal.textContent = `${c}%`;
    dom.brightnessSlider.value = b;
    dom.brightnessVal.textContent = `${b}%`;
    engine.setContrast(c);
    engine.setBrightness(b);
    setPrompt(`Ventana/Nivel PACS · Brillo: ${b}% · Contraste: ${c}%`, { persistent: true });
    return;
  }

  if (stability?.areOverlaysHidden()) return;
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
      if (!res.isLabelMove) renderResultsPanel();
      engine.render();
    }
    return;
  }
  if (arthroplastyManager.isDragging()) {
    if (arthroplastyManager.updateDrag(imgPt)) engine.render();
    return;
  }
  if (implantManager.isDragging()) {
    if (implantManager.updateDrag(imgPt)) engine.render();
    return;
  }
  if (fragmentManager.isDragging()) {
    if (fragmentManager.updateDrag(imgPt)) engine.render();
    return;
  }
  if (fragmentManager.isCutting) {
    if (fragmentManager.handleCutPointerMove(screenPt, imgPt, engine, pointerType)) engine.render();
    return;
  }
  if (calibration.isActive) {
    if (calibration.handlePointerMove(imgPt)) engine.render();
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
    const aHover = arthroplastyManager.updateHover(screenPt, engine, calibration, pointerType);
    const iHover = implantManager.updateHover(screenPt, imgPt, engine, calibration, pointerType);
    const fHover = fragmentManager.updateHover(screenPt, imgPt, engine, pointerType);
    updateCanvasCursor();
    if (pHover || aHover || iHover || fHover) engine.render();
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
      historyManager.commit();
      setPrompt(
        type === 'label'
          ? 'Cuadro reubicado. Clic derecho (o mantener pulsado en móvil) para editar estilo.'
          : 'Posición afinada correctamente.'
      );
    }
    engine.render();
    return;
  }
  if (arthroplastyManager.isDragging()) {
    const { moved } = arthroplastyManager.endDrag();
    updateCanvasCursor();
    if (moved) historyManager.commit();
    engine.render();
    return;
  }
  if (implantManager.isDragging()) {
    const { moved } = implantManager.endDrag();
    updateCanvasCursor();
    if (moved) historyManager.commit();
    engine.render();
    return;
  }
  if (fragmentManager.isDragging()) {
    const { moved } = fragmentManager.endDrag();
    updateCanvasCursor();
    if (moved) historyManager.commit();
    engine.render();
  }
}

function handleCanvasContextMenu(screenPt, clientX, clientY) {
  if (stability?.areOverlaysHidden() || calibration.isActive || state.activeTool || fragmentManager.isCutting || state.pacsWindowLevelMode) return;
  const targetMeasurement = pointEditor.findMeasurementAt(screenPt, state.measurements, engine);
  if (targetMeasurement) {
    dockMenu.close();
    contextMenu.open(targetMeasurement, clientX, clientY);
  } else {
    contextMenu.close();
  }
}

function renderAllOverlays(ctx, eng) {
  if (stability?.areOverlaysHidden()) return;
  fragmentManager.draw(ctx, eng, calibration);
  calibration.draw(ctx, eng);
  state.measurements.forEach((m) => m.tool.draw?.(ctx, eng, m));
  implantManager.draw(ctx, eng, calibration);
  arthroplastyManager.draw(ctx, eng, calibration);

  if (state.activeTool && state.draftPoints.length > 0) {
    const pts = state.draftPoints;
    const labels = state.activeTool.pointLabels || [];
    const color = getNextMeasurementColor(state.colorCounter);
    if (typeof state.activeTool.drawDraft === 'function') {
      state.activeTool.drawDraft(ctx, eng, pts, state.hoverPoint, color);
    } else {
      if (state.activeTool.pointsRequired === 4) {
        if (pts.length >= 2) drawSegment(ctx, eng, pts[0], pts[1], { color, width: 1.8, dashed: true });
        if (pts.length === 1 && state.hoverPoint) drawSegment(ctx, eng, pts[0], state.hoverPoint, { color, width: 1.4, dashed: true });
        if (pts.length === 3 && state.hoverPoint) drawSegment(ctx, eng, pts[2], state.hoverPoint, { color, width: 1.4, dashed: true });
      } else {
        for (let i = 0; i < pts.length - 1; i++) drawSegment(ctx, eng, pts[i], pts[i + 1], { color, width: 1.8, dashed: true });
        if (state.hoverPoint) drawSegment(ctx, eng, pts[pts.length - 1], state.hoverPoint, { color, width: 1.4, dashed: true });
      }
      pts.forEach((pt, idx) => drawPoint(ctx, eng, pt, color, labels[idx] || `P${idx + 1}`));
    }
  }
  if (!state.measurementsLocked) pointEditor.draw(ctx, eng);
}

/* ============================================================
   RESULTADOS, CALIBRACIÓN Y AVISOS
   ============================================================ */
function recalculateAllMeasurements(forceAll = false) {
  state.measurements.forEach((m) => {
    if (forceAll || m.tool.requiresCalibration || m.tool.isSurgical) {
      if (m.tool.requiresCalibration && !calibration.isCalibrated()) return;
      m.result = computeFormattedResult(m.tool, m.points, calibration);
    }
  });
}

function renderResultsPanel() {
  dockMenu.setResultsCount(state.measurements.length);
  if (state.measurements.length === 0) {
    dom.resultsList.innerHTML = '<div class="results-empty">Aún no hay mediciones ni anotaciones trazadas en esta radiografía.</div>';
    return;
  }
  dom.resultsList.innerHTML = '';
  state.measurements.forEach((m) => {
    const card = document.createElement('div');
    const st = m.result.status;
    const statusClass = st === 'normal' ? 'status-normal' : st === 'mild' ? 'status-mild' : st === 'severe' ? 'status-severe' : '';
    const guide = getClinicalGuide(m.tool);
    const displayName = m.customName || guide.shortTitle;
    const subtitle = guide.fullName !== guide.shortTitle ? guide.fullName : '';
    const isCora = m.tool.id === 'surgery_cora_opening' || m.tool.id === 'surgery_cora_closing';

    card.className = `result-card ${statusClass}`;
    card.innerHTML = `
      <div class="result-card-top">
        <span class="result-name" style="display:flex;align-items:flex-start;gap:7px;">
          <span style="width:10px;height:10px;margin-top:4px;border-radius:50%;background:${m.color || '#38bdf8'};display:inline-block;flex-shrink:0;"></span>
          <span style="display:flex;flex-direction:column;">
            <span>${displayName}</span>
            ${subtitle ? `<span style="font-size:10.5px;color:#94a3b8;font-weight:400;">${subtitle}</span>` : ''}
          </span>
        </span>
        <div style="display:flex;align-items:center;gap:3px;flex-shrink:0;">
          <button type="button" class="result-info-btn" title="Ver protocolo y bibliografía" style="background:transparent;border:none;color:#38bdf8;cursor:pointer;font-size:13px;padding:2px 5px;">ⓘ</button>
          <button type="button" class="result-edit-btn" title="Editar estilo" style="background:transparent;border:none;color:#94a3b8;cursor:pointer;font-size:13px;padding:2px 5px;">✎</button>
          <button type="button" class="result-delete-btn" title="Eliminar">×</button>
        </div>
      </div>
      <div class="result-value-row">
        <span class="result-measured">${m.result.displayValue}</span>
        <span class="result-normal">Ref: ${m.result.normalText}</span>
      </div>
      <div class="result-deficit">${m.result.deficitText}</div>
      ${isCora ? '<button type="button" class="result-sim-btn" style="margin-top:7px;width:100%;padding:5px 8px;border-radius:6px;border:1px solid rgba(16,185,129,0.5);background:rgba(16,185,129,0.14);color:#6ee7b7;font-size:11.5px;font-weight:700;cursor:pointer;">⚡ Simular Osteotomía visualmente</button>' : ''}`;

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
      historyManager.commit();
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
    dom.calibStatusBadge.textContent = state.dicomCalibSource
      ? `Auto-DICOM (${calibration.pixelsPerMm.toFixed(2)} px/mm)`
      : `Calibrado (${calibration.formatMm(ref.realMm)} · ${calibration.pixelsPerMm.toFixed(2)} px/mm)`;
  } else {
    dom.calibStatusBadge.className = 'status-badge status-warn';
    dom.calibStatusBadge.textContent = 'Sin calibrar (solo ángulos)';
  }
}

function setPrompt(text, opts = {}) {
  dom.toolPromptText.textContent = text;
  if (!dom.promptPill) return;
  if (state.promptHideTimer) {
    clearTimeout(state.promptHideTimer);
    state.promptHideTimer = null;
  }
  dom.promptPill.style.opacity = '1';
  const keepVisible =
    opts.persistent === true ||
    Boolean(state.activeTool || calibration.isActive || fragmentManager.isCutting || state.pacsWindowLevelMode || !engine.hasImage());

  if (!keepVisible) {
    state.promptHideTimer = setTimeout(() => {
      state.promptHideTimer = null;
      if (dom.promptPill && !state.activeTool && !calibration.isActive && !fragmentManager.isCutting && !state.pacsWindowLevelMode && engine.hasImage()) {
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

/* ============================================================
   ENLACE DE EVENTOS DE INTERFAZ Y ATAJOS DE TECLADO
   ============================================================ */
function bindUIEvents() {
  dom.goHomeBtn.addEventListener('click', goHomeSelector);
  dom.changeRegionBtn.addEventListener('click', goHomeSelector);

  const openModalClean = (fn) => {
    dockMenu.close();
    contextMenu.close();
    fn();
  };

  dom.openPatientBtn?.addEventListener('click', () => openModalClean(() => patientManager.openPatientModal()));
  dom.openExportBtn?.addEventListener('click', () => openModalClean(() => exportManager.open()));
  dom.openReportBtn?.addEventListener('click', () => openModalClean(() => openClinicalReportModal()));
  dom.openProfilesBtn?.addEventListener('click', () => openModalClean(() => profilesManager.open()));
  dom.openSettingsBtn?.addEventListener('click', () => openModalClean(() => settingsManager.open()));
  dom.openOrderBtn?.addEventListener('click', () => openModalClean(() => orderListManager.open()));
  dom.surgeryOrderListBtn?.addEventListener('click', () => openModalClean(() => orderListManager.open()));

  dom.phasePreopBtn?.addEventListener('click', () => studySession.switchClinicalPhase('preop'));
  dom.phasePostopBtn?.addEventListener('click', () => studySession.switchClinicalPhase('postop'));
  dom.projApBtn?.addEventListener('click', () => studySession.switchProjection('ap'));
  dom.projLatBtn?.addEventListener('click', () => studySession.switchProjection('lat'));

  dom.toggleSplitBtn?.addEventListener('click', () => {
    studySession.syncActivePhaseSnapshot(true);
    const active = dualView.toggleSplitMode(patientManager.getActivePhase(), dualView.getActiveProjection());
    studySession.updatePhaseUI();
    setPrompt(active ? 'Pantalla dividida AP | Lateral activada. Use "⇄ Editar" para intercambiar proyecciones.' : 'Vista individual restaurada.');
  });

  dom.openCompareBtn?.addEventListener('click', () => {
    studySession.syncActivePhaseSnapshot(true);
    openModalClean(() => patientManager.openCompareModal(calibration.getUnit()));
  });

  dom.toggleUnitBtn?.addEventListener('click', () => {
    const next = calibration.getUnit() === 'mm' ? 'cm' : 'mm';
    applyUnitChange(next);
    setPrompt(`Unidad cambiada a ${next === 'cm' ? 'centímetros (cm)' : 'milímetros (mm)'}.`);
  });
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
      studySession.handleOpenTraumaFile(file);
      e.target.value = '';
    }
  });
  dom.centerUploadBtn.addEventListener('click', () => {
    state.pendingLoadTargetProj = null;
    dom.rxFileInput.click();
  });
  dom.rxFileInput.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (file) {
      studySession.handleSelectedRxFile(file);
      e.target.value = '';
    } else {
      state.pendingLoadTargetProj = null;
    }
  });

  // Calibración manual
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
    dom.cutFragmentBtn?.classList.remove('active');
    fragmentManager.deselect();
    implantManager.deselect();
    arthroplastyManager.deselect();
    pointEditor.clear();
    dockMenu.close();

    stability?.ensureOverlaysVisible();
    calibration.start();
    dom.startCalibBtn.classList.add('active');
    updateCanvasCursor();
    setPrompt('Calibración (1/2): Marque un extremo de la esfera (25 mm), regla o implante.', { persistent: true });
    engine.render();
  });

  dom.calibPresetBtns.forEach((chip) => {
    chip.addEventListener('click', () => {
      const mmVal = parseFloat(chip.dataset.mm);
      dom.calibMmInput.value = (dom.calibModalUnit?.value || 'mm') === 'cm' ? (mmVal / 10).toFixed(1) : mmVal;
      dom.calibPresetBtns.forEach((c) => c.classList.remove('active'));
      chip.classList.add('active');
    });
  });

  dom.calibModalUnit?.addEventListener('change', () => {
    const cur = parseFloat(dom.calibMmInput.value);
    if (!Number.isFinite(cur) || cur <= 0) return;
    dom.calibMmInput.value = dom.calibModalUnit.value === 'cm' ? (cur / 10).toFixed(2) : (cur * 10).toFixed(1);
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
    state.dicomCalibSource = null;
    closeCalibrationModal(false);
    applyUnitChange(inputUnit);
    updateCanvasCursor();
    historyManager.commit();
    setPrompt(`Escala calibrada (${calibration.formatMm(res.realMm)}). La línea guía se ocultó automáticamente.`);
    engine.render();
  });

  // Panel Cirugía
  dom.surgeryAnnotBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const tool = annotationTools.find((t) => t.id === btn.dataset.surgeryAnnot);
      if (tool) selectTool(tool);
    });
  });
  dom.surgeryCoraBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const tool = coraTools.find((t) => t.id === btn.dataset.surgeryCora);
      if (tool) selectTool(tool);
    });
  });
  dom.surgeryCoraInfoBtns.forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const tool = coraTools.find((t) => t.id === btn.dataset.surgeryCoraInfo);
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
    btn.addEventListener('click', () => insertTraumaImplant(btn.dataset.addImplant));
  });

  dom.clearSurgeryBtn?.addEventListener('click', () => {
    fragmentManager.clearAll();
    implantManager.clearAll();
    arthroplastyManager.clearAll();
    state.pendingReduceImplantId = null;
    dom.cutFragmentBtn?.classList.remove('active');
    hideGuide();
    updateSurgeryStatusBadge();
    updateCanvasCursor();
    historyManager.commit();
    setPrompt('Fragmentos, implantes y prótesis eliminados. Las mediciones y la escala se conservan.');
    engine.render();
  });

  // Imagen y Ventana/Nivel PACS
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

  // Barra inferior
  dom.zoomInBtn.addEventListener('click', () => engine.zoomAt(1.2));
  dom.zoomOutBtn.addEventListener('click', () => engine.zoomAt(1 / 1.2));
  dom.undoBtn.addEventListener('click', () => historyManager.undo());

  dom.clearAllBtn.addEventListener('click', () => {
    if (!engine.hasImage()) return;
    deactivateCurrentTool();
    deactivatePacsMode();
    calibration.cancel();
    dom.startCalibBtn.classList.remove('active');
    fragmentManager.cancelCutting();
    state.pendingReduceImplantId = null;
    dom.cutFragmentBtn?.classList.remove('active');
    pointEditor.clear();
    contextMenu.close();
    state.measurements = [];
    state.colorCounter = 0;
    fragmentManager.clearAll();
    implantManager.clearAll();
    arthroplastyManager.clearAll();
    renderResultsPanel();
    updateSurgeryStatusBadge();
    updateCanvasCursor();
    historyManager.commit();
    studySession.syncActivePhaseSnapshot(true);
    setPrompt('Mediciones, fragmentos, implantes y prótesis limpiados. La radiografía y su escala se conservan.');
    engine.render();
  });

  dom.deleteRxBtn?.addEventListener('click', () => studySession.deleteCurrentRx());

  window.addEventListener('keydown', (e) => {
    const tag = document.activeElement?.tagName;
    const isTyping =
      tag === 'INPUT' ||
      tag === 'TEXTAREA' ||
      tag === 'SELECT' ||
      Boolean(document.activeElement?.isContentEditable);

    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
      if (!isTyping) {
        e.preventDefault();
        historyManager.undo();
        return;
      }
    }

    if (e.key === 'Escape') {
      if (arthroplastyManager.isProModalOpen()) return arthroplastyManager.closeProModal();
      if (orderListManager.isOpen()) return orderListManager.close();
      if (exportManager.isOpen()) return exportManager.close();
      if (reportGenerator.isOpen()) return reportGenerator.close();
      if (patientManager.isAnyModalOpen()) {
        patientManager.closePatientModal();
        return patientManager.closeCompareModal();
      }
      if (settingsManager.isOpen()) return settingsManager.close();
      if (profilesManager.isOpen()) return profilesManager.close();
      if (clinicalGuideModal.isOpen()) return clinicalGuideModal.close();
      if (contextMenu.isOpen()) return contextMenu.close();
      if (dom.calibModal.classList.contains('active')) return closeCalibrationModal(true);
      if (state.pacsWindowLevelMode) {
        deactivatePacsMode();
        return setPrompt('Modo Ventana/Nivel PACS desactivado.');
      }
      if (fragmentManager.isCutting) {
        fragmentManager.cancelCutting();
        state.pendingReduceImplantId = null;
        dom.cutFragmentBtn?.classList.remove('active');
        hideGuide();
        return setPrompt('Recorte de fragmento cancelado.');
      }
      if (calibration.isActive) {
        calibration.cancel();
        dom.startCalibBtn.classList.remove('active');
        updateCanvasCursor();
        setPrompt('Calibración cancelada.');
        return engine.render();
      }
      if (state.activeTool) {
        deactivateCurrentTool();
        setPrompt('Trazo cancelado. Modo edición activo.');
        return engine.render();
      }
      if (implantManager.deselect() || arthroplastyManager.deselect() || fragmentManager.deselect()) {
        engine.render();
      }
      return;
    }

    if (isTyping || !engine.hasImage()) return;

    const anyModalOpen =
      dom.disclaimerModal?.classList.contains('active') ||
      dom.calibModal?.classList.contains('active') ||
      arthroplastyManager.isProModalOpen() ||
      orderListManager.isOpen() ||
      exportManager.isOpen() ||
      reportGenerator.isOpen() ||
      patientManager.isAnyModalOpen() ||
      settingsManager.isOpen() ||
      profilesManager.isOpen() ||
      clinicalGuideModal.isOpen() ||
      contextMenu.isOpen();
    if (anyModalOpen) return;

    // Ctrl + D: duplicar implante seleccionado
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') {
      if (implantManager.hasSelection()) {
        e.preventDefault();
        implantManager.duplicateSelected();
        historyManager.commit();
      }
      return;
    }

    // Supr / Backspace: eliminar elemento seleccionado
    if (e.key === 'Delete' || e.key === 'Backspace') {
      if (implantManager.hasSelection()) {
        e.preventDefault();
        implantManager.deleteSelected();
        historyManager.commit();
        return;
      }
      if (arthroplastyManager.getSelected()) {
        e.preventDefault();
        arthroplastyManager.deleteSelected();
        historyManager.commit();
        return;
      }
      if (typeof fragmentManager.getSelected === 'function' && fragmentManager.getSelected()) {
        e.preventDefault();
        if (typeof fragmentManager.deleteSelected === 'function') {
          fragmentManager.deleteSelected();
          historyManager.commit();
        }
        return;
      }
    }

    // Flechas: micro-ajuste posicional en pantalla (con Shift: pasos amplios)
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
      const selImp = implantManager.getSelected();
      const selProst = arthroplastyManager.getSelected();
      const target = selImp || selProst;
      if (!target) return;

      e.preventDefault();
      const stepPx = e.shiftKey ? 8 : 1.5;
      const dxScr = e.key === 'ArrowRight' ? stepPx : e.key === 'ArrowLeft' ? -stepPx : 0;
      const dyScr = e.key === 'ArrowDown' ? stepPx : e.key === 'ArrowUp' ? -stepPx : 0;
      const p0 = engine.screenToImage(0, 0);
      const p1 = engine.screenToImage(dxScr, dyScr);
      target.x += p1.x - p0.x;
      target.y += p1.y - p0.y;
      engine.render();
      historyManager.scheduleCommit();
      return;
    }

    // Q / E: rotación fina de 1° (5° con Shift)
    if (!e.ctrlKey && !e.metaKey && !e.altKey && (e.key.toLowerCase() === 'q' || e.key.toLowerCase() === 'e')) {
      const selImp = implantManager.getSelected();
      const selProst = arthroplastyManager.getSelected();
      if (!selImp && !selProst) return;

      e.preventDefault();
      const degStep = e.shiftKey ? 5 : 1;
      const deltaRad = (e.key.toLowerCase() === 'q' ? -degStep : degStep) * (Math.PI / 180);
      if (selImp) {
        selImp.rotation = (selImp.rotation || 0) + deltaRad;
        selImp.angleRad = selImp.rotation;
        implantManager._updateStatText?.(selImp);
      } else if (selProst) {
        selProst.angleRad = (selProst.angleRad || 0) + deltaRad;
      }
      engine.render();
      historyManager.scheduleCommit();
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
studySession.updatePhaseUI();
initDisclaimer();
renderAnatomySelector();
bindUIEvents();
updateCalibrationBadge();
updateSurgeryStatusBadge();
playSplashIntro();
