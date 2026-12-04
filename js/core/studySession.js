/**
 * TraumaPlan — Gestor de Sesión Clínica, DICOM y Proyecciones (studySession.js)
 * Centraliza la carga de radiografías y estudios DICOM (.dcm / CD hospitalario),
 * fases Pre-Op / Post-Op, proyecciones AP / Lateral, Perfiles, .trauma y prótesis.
 */

import { ANATOMY_REGIONS, getRegionById } from '../data/anatomyIcons.js';
import { extractImageDataUrl } from './profilesManager.js';
import { isDicomFile, parseDicomFile } from './dicomLoader.js';
import { projectionLabel } from './dualViewManager.js';
import { dataUrlToFile } from './universalTools.js';
import { serializeMeasurements, deserializeMeasurements } from './historyManager.js';

const IMAGE_EXT_MIME = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  bmp: 'image/bmp',
  gif: 'image/gif'
};

function normalizeImageFile(file) {
  if (!file) return null;
  if (file.type && file.type.startsWith('image/')) return file;
  const ext = (file.name || '').split('.').pop()?.toLowerCase() || '';
  const mime = IMAGE_EXT_MIME[ext];
  if (!mime) return null;
  try {
    return new File([file], file.name, { type: mime, lastModified: file.lastModified });
  } catch {
    return file;
  }
}

export class StudySessionManager {
  constructor(deps) {
    this.dom = deps.dom;
    this.state = deps.state;
    this.engine = deps.engine;
    this.calibration = deps.calibration;
    this.dualView = deps.dualView;
    this.patientManager = deps.patientManager;
    this.profilesManager = deps.profilesManager;
    this.settingsManager = deps.settingsManager;
    this.historyManager = deps.historyManager;
    this.fragmentManager = deps.fragmentManager;
    this.implantManager = deps.implantManager;
    this.arthroplastyManager = deps.arthroplastyManager || null;
    this.pointEditor = deps.pointEditor;
    this.contextMenu = deps.contextMenu;
    this.clinicalGuideModal = deps.clinicalGuideModal;
    this.dockMenu = deps.dockMenu;

    this.onResetImageControlsUI = deps.onResetImageControlsUI || (() => {});
    this.onDeactivatePacs = deps.onDeactivatePacs || (() => {});
    this.onDeactivateTool = deps.onDeactivateTool || (() => {});
    this.onUpdateCalibrationBadge = deps.onUpdateCalibrationBadge || (() => {});
    this.onUpdateSurgeryBadge = deps.onUpdateSurgeryBadge || (() => {});
    this.onRenderResults = deps.onRenderResults || (() => {});
    this.onUpdateCursor = deps.onUpdateCursor || (() => {});
    this.onOpenRegion = deps.onOpenRegion || (() => {});
    this.onApplyUnitChange = deps.onApplyUnitChange || (() => {});
    this.onPrompt = deps.onPrompt || (() => {});
  }

  /* ============================================================
     1. CARGA UNIFICADA DE RADIOGRAFÍAS Y ARCHIVOS DICOM (CD / LOCAL)
     ============================================================ */

  mergeDicomPatientMetadata(meta) {
    if (!meta) return;
    const updated = { ...this.patientManager.getPatient() };
    let changed = false;

    if (!updated.name && meta.patientName) { updated.name = meta.patientName; changed = true; }
    if (!updated.idNumber && meta.patientId) { updated.idNumber = meta.patientId; changed = true; }
    if (!updated.age && meta.patientAge) { updated.age = meta.patientAge; changed = true; }
    if ((!updated.sex || updated.sex === 'No especificado') && meta.patientSex) {
      updated.sex = meta.patientSex;
      changed = true;
    }
    if ((!updated.laterality || updated.laterality === 'N/A') && meta.laterality) {
      updated.laterality = meta.laterality;
      changed = true;
    }

    if (changed) this.patientManager.setPatient(updated);
  }

  async handleSelectedRxFile(file) {
    if (!file) return;

    if (this.state.pendingLoadTargetProj) {
      const targetProj = this.state.pendingLoadTargetProj;
      this.state.pendingLoadTargetProj = null;
      if (targetProj !== this.dualView.getActiveProjection()) {
        this.switchProjection(targetProj);
      }
    }

    try {
      const dicom = await isDicomFile(file);
      if (dicom) {
        this.onPrompt(`Leyendo estudio DICOM "${file.name}" localmente...`, { persistent: true });
        const parsed = await parseDicomFile(file);
        this.state.pendingDicomMeta = parsed;
        const pngFile = dataUrlToFile(parsed.dataUrl, parsed.fileName || 'estudio.dcm');
        this.engine.loadFile(pngFile);
        return;
      }

      const imgFile = normalizeImageFile(file);
      if (!imgFile) {
        this.state.pendingDicomMeta = null;
        this.onPrompt('Formato no compatible. Seleccione una radiografía JPG, PNG, WEBP o un archivo DICOM (.dcm).');
        return;
      }

      this.state.pendingDicomMeta = null;
      this.engine.loadFile(imgFile);
    } catch (err) {
      this.state.pendingDicomMeta = null;
      this.onPrompt(
        err?.message || 'No se pudo leer el archivo seleccionado. Verifique que sea una imagen o DICOM válido.'
      );
    }
  }

  handleEngineImageLoaded(fileName) {
    this.dom.emptyCanvasState.classList.add('hidden');
    this.state.currentImageFileName = fileName || 'radiografia.jpg';

    if (this.state.pendingPhaseRestore) {
      const record = this.state.pendingPhaseRestore;
      this.state.pendingPhaseRestore = null;
      this.applyRestoredPhaseState(record);
      return;
    }

    const dcm = this.state.pendingDicomMeta;
    this.state.pendingDicomMeta = null;

    this.state.currentImageDataUrl = dcm?.dataUrl || null;
    this.state.dicomCalibSource = null;
    this.onResetImageControlsUI();
    this.onDeactivatePacs();
    this.calibration.reset();
    this.pointEditor.clear();
    this.fragmentManager.clearAll();
    this.implantManager.clearAll();
    this.arthroplastyManager?.clearAll();
    this.contextMenu.close();
    this.clinicalGuideModal.close();
    this.dockMenu.close();
    this.onDeactivateTool();
    this.state.measurements = [];
    this.state.colorCounter = 0;

    if (dcm) {
      if (dcm.pixelsPerMm && dcm.pixelsPerMm > 0) {
        this.calibration.importState({
          realMm: 100,
          pixelDistance: dcm.pixelsPerMm * 100,
          pixelsPerMm: dcm.pixelsPerMm
        });
        this.state.dicomCalibSource = dcm.spacingSource || 'DICOM PixelSpacing';
        this.implantManager.refreshCalibration(this.calibration);
      }
      this.mergeDicomPatientMetadata(dcm.metadata);
    }

    this.onUpdateCalibrationBadge();
    this.onUpdateSurgeryBadge();
    this.onRenderResults();
    this.onUpdateCursor();
    this.historyManager.reset();
    this.syncActivePhaseSnapshot(true);
    this.updatePhaseUI();

    const activePhase = this.patientManager.getActivePhase();
    const activeProj = this.dualView.getActiveProjection();
    if (this.dualView.isSplitMode()) {
      this.dualView.refreshReferencePane(activePhase, activeProj);
    }

    const phaseLabel = activePhase === 'postop' ? 'Post-Op' : 'Pre-Op';
    const projText = projectionLabel(activeProj);

    if (dcm) {
      const autoText = dcm.pixelsPerMm
        ? `Autocalibrado (${dcm.spacingSource})`
        : 'Sin PixelSpacing — calibre manualmente en "Escala"';
      this.onPrompt(`DICOM "${dcm.fileName}" cargado en ${projText} ${phaseLabel} · ${autoText}.`);
    } else {
      this.onPrompt(`Radiografía ${projText} ${phaseLabel} "${fileName}" cargada. Toque "Medir" o "Cirugía".`);
    }
  }

  /* ============================================================
     2. CAPTURAS, SINCRONIZACIÓN Y LIMPIEZA DE FASES
     ============================================================ */

  captureCleanCanvasPreview() {
    if (!this.engine.hasImage() || !this.dom.canvas || this.dom.canvas.width === 0) return null;

    const prevFragId = this.fragmentManager.selectedId;
    const prevImpId = this.implantManager.selectedId;
    const prevScrewId = this.implantManager.selectedScrewId;
    const prevArtId = this.arthroplastyManager ? this.arthroplastyManager.selectedId : null;

    this.pointEditor.clear();
    this.fragmentManager.deselect();
    this.implantManager.deselect();
    this.arthroplastyManager?.deselect();
    this.engine.render();

    let previewUrl = null;
    try {
      previewUrl = this.dom.canvas.toDataURL('image/jpeg', 0.9);
    } catch {
      previewUrl = null;
    }

    if (prevFragId !== null) {
      this.fragmentManager.selectedId = prevFragId;
      this.fragmentManager._syncToolbar?.();
    } else if (prevImpId !== null) {
      this.implantManager.selectedId = prevImpId;
      this.implantManager.selectedScrewId = prevScrewId ?? null;
      this.implantManager._syncToolbar?.();
    } else if (prevArtId !== null && this.arthroplastyManager) {
      this.arthroplastyManager.selectedId = prevArtId;
      const selArt = this.arthroplastyManager.getSelected();
      if (selArt) this.arthroplastyManager.toolbar.sync(selArt);
    }
    this.engine.render();
    return previewUrl;
  }

  buildCurrentPhaseSnapshot(capturePreview = false) {
    if (!this.engine.hasImage()) return null;

    const imgEl = this.engine.image || this.engine.img;
    if (!this.state.currentImageDataUrl && imgEl) {
      this.state.currentImageDataUrl = extractImageDataUrl(imgEl);
    }

    const phase = this.patientManager.getActivePhase();
    const proj = this.dualView.getActiveProjection();
    const prevPreview = this.dualView.getSlot(phase, proj)?.renderedPreviewDataUrl || null;

    const traumaSummary = this.implantManager.getClinicalSummaryList();
    const arthroSummary = this.arthroplastyManager
      ? this.arthroplastyManager.getClinicalSummaryList()
      : [];

    return {
      imageFileName: this.state.currentImageFileName || 'radiografia.jpg',
      imageDataUrl: this.state.currentImageDataUrl,
      renderedPreviewDataUrl: capturePreview ? this.captureCleanCanvasPreview() : prevPreview,
      imageFilters: { ...this.state.imageFilters },
      calibrationData: this.calibration.exportState(),
      dicomCalibSource: this.state.dicomCalibSource || null,
      measurements: serializeMeasurements(this.state.measurements),
      fragments: this.fragmentManager.exportData(),
      implants: this.implantManager.exportData(),
      prostheses: this.arthroplastyManager ? this.arthroplastyManager.exportData() : [],
      implantsSummary: traumaSummary,
      prosthesesSummary: arthroSummary
    };
  }

  syncPhaseRecordToPatientManager(phase) {
    const ph = phase === 'postop' ? 'postop' : 'preop';
    const activeProj = this.dualView.getActiveProjection();
    const apSnap = this.dualView.getSlot(ph, 'ap');
    const latSnap = this.dualView.getSlot(ph, 'lat');

    const primary = (activeProj === 'lat' ? latSnap : apSnap) || apSnap || latSnap || null;
    if (!primary) {
      this.patientManager.savePhaseSnapshot(ph, null);
      return null;
    }

    const record = {
      ...primary,
      activeProjection: activeProj,
      projections: this.dualView.exportPhaseProjections(ph)
    };
    this.patientManager.savePhaseSnapshot(ph, record);
    return record;
  }

  syncActivePhaseSnapshot(capturePreview = false) {
    const phase = this.patientManager.getActivePhase();
    const proj = this.dualView.getActiveProjection();

    if (!this.engine.hasImage()) {
      this.dualView.clearSlot(phase, proj);
    } else {
      const snap = this.buildCurrentPhaseSnapshot(capturePreview);
      this.dualView.saveSlot(phase, proj, snap);
    }
    return this.syncPhaseRecordToPatientManager(phase);
  }

  clearCanvasForEmptyPhase() {
    if (typeof this.engine.clearImage === 'function') {
      this.engine.clearImage();
    } else {
      if ('image' in this.engine) this.engine.image = null;
      if ('img' in this.engine) this.engine.img = null;
      const ctx = this.dom.canvas.getContext('2d');
      if (ctx) ctx.clearRect(0, 0, this.dom.canvas.width, this.dom.canvas.height);
    }

    this.state.currentImageFileName = '';
    this.state.currentImageDataUrl = null;
    this.state.dicomCalibSource = null;
    this.state.measurements = [];
    this.state.colorCounter = 0;
    this.onResetImageControlsUI();
    this.onDeactivatePacs();
    this.calibration.reset();
    this.pointEditor.clear();
    this.fragmentManager.clearAll();
    this.implantManager.clearAll();
    this.arthroplastyManager?.clearAll();
    this.contextMenu.close();
    this.clinicalGuideModal.close();
    this.onDeactivateTool();
    this.onUpdateCalibrationBadge();
    this.onUpdateSurgeryBadge();
    this.onRenderResults();
    this.onUpdateCursor();
    this.historyManager.reset();
    this.dom.emptyCanvasState.classList.remove('hidden');
  }

  /* ============================================================
     3. INTERFAZ Y CAMBIO DE FASES / PROYECCIONES (AP / LATERAL)
     ============================================================ */

  updatePhaseUI() {
    const activePhase = this.patientManager.getActivePhase();
    const activeProj = this.dualView.getActiveProjection();

    const hasPre = (activePhase === 'preop' && this.engine.hasImage()) || this.dualView.hasAnyInPhase('preop');
    const hasPost = (activePhase === 'postop' && this.engine.hasImage()) || this.dualView.hasAnyInPhase('postop');
    const hasAp = (activeProj === 'ap' && this.engine.hasImage()) || this.dualView.hasSlotImage(activePhase, 'ap');
    const hasLat = (activeProj === 'lat' && this.engine.hasImage()) || this.dualView.hasSlotImage(activePhase, 'lat');

    if (this.dom.phasePreopBtn && this.dom.phasePostopBtn) {
      this.dom.phasePreopBtn.className = activePhase === 'preop' ? 'btn btn-primary btn-xs' : 'btn btn-ghost btn-xs';
      this.dom.phasePostopBtn.className = activePhase === 'postop' ? 'btn btn-primary btn-xs' : 'btn btn-ghost btn-xs';
    }
    if (this.dom.phasePreopDot) this.dom.phasePreopDot.style.display = hasPre ? 'inline' : 'none';
    if (this.dom.phasePostopDot) this.dom.phasePostopDot.style.display = hasPost ? 'inline' : 'none';

    if (this.dom.projApBtn && this.dom.projLatBtn) {
      this.dom.projApBtn.className = activeProj === 'ap' ? 'btn btn-secondary btn-xs' : 'btn btn-ghost btn-xs';
      this.dom.projLatBtn.className = activeProj === 'lat' ? 'btn btn-secondary btn-xs' : 'btn btn-ghost btn-xs';
    }
    if (this.dom.projApDot) this.dom.projApDot.style.display = hasAp ? 'inline' : 'none';
    if (this.dom.projLatDot) this.dom.projLatDot.style.display = hasLat ? 'inline' : 'none';

    if (this.dom.toggleSplitBtn) {
      const isSplit = this.dualView.isSplitMode();
      this.dom.toggleSplitBtn.style.background = isSplit ? 'rgba(14,165,233,0.22)' : '';
      this.dom.toggleSplitBtn.style.borderColor = isSplit ? 'rgba(56,189,248,0.8)' : 'rgba(56,189,248,0.4)';
      this.dom.toggleSplitBtn.style.color = isSplit ? '#e0f2fe' : '#bae6fd';
    }

    if (this.dom.emptyPhaseHint) {
      const projName = projectionLabel(activeProj);
      this.dom.emptyPhaseHint.textContent =
        activePhase === 'postop'
          ? `Fase Posquirúrgica · Proyección ${projName}: cargue la radiografía (JPG, PNG o DICOM .dcm) para medir y comparar con el Pre-Op.`
          : `Fase Prequirúrgica · Proyección ${projName}: cargue la radiografía (JPG, PNG o DICOM .dcm desde CD) o abra un estudio guardado en "Guardar".`;
    }
  }

  loadSlotIntoMainCanvas(phase, proj) {
    const snap = this.dualView.getSlot(phase, proj);
    if (snap && snap.imageDataUrl) {
      this.state.pendingPhaseRestore = snap;
      this.state.currentImageDataUrl = snap.imageDataUrl;
      try {
        const file = dataUrlToFile(snap.imageDataUrl, snap.imageFileName || `${phase}_${proj}.jpg`);
        this.engine.loadFile(file);
      } catch {
        this.state.pendingPhaseRestore = null;
        this.clearCanvasForEmptyPhase();
      }
    } else {
      this.clearCanvasForEmptyPhase();
      const phaseText = phase === 'postop' ? 'Post-Op' : 'Pre-Op';
      this.onPrompt(`Vista ${projectionLabel(proj)} (${phaseText}) lista. Pulse "Cargar Rx / DCM" para subir la proyección.`);
    }
  }

  switchProjection(targetProj) {
    const next = targetProj === 'lat' ? 'lat' : 'ap';
    if (next === this.dualView.getActiveProjection()) return;

    this.onDeactivatePacs();
    this.syncActivePhaseSnapshot(true);

    const phase = this.patientManager.getActivePhase();
    this.dualView.setActiveProjection(next);
    this.loadSlotIntoMainCanvas(phase, next);

    this.updatePhaseUI();
    if (this.dualView.isSplitMode()) {
      this.dualView.refreshReferencePane(phase, next);
    }
  }

  switchClinicalPhase(targetPhase) {
    const next = targetPhase === 'postop' ? 'postop' : 'preop';
    if (next === this.patientManager.getActivePhase()) return;

    this.onDeactivatePacs();
    this.syncActivePhaseSnapshot(true);
    this.patientManager.setActivePhase(next);

    const curProj = this.dualView.getActiveProjection();
    let nextProj = curProj;
    if (!this.dualView.hasSlotImage(next, curProj)) {
      if (this.dualView.hasSlotImage(next, 'ap')) nextProj = 'ap';
      else if (this.dualView.hasSlotImage(next, 'lat')) nextProj = 'lat';
    }
    this.dualView.setActiveProjection(nextProj);
    this.loadSlotIntoMainCanvas(next, nextProj);

    this.updatePhaseUI();
    if (this.dualView.isSplitMode()) {
      this.dualView.refreshReferencePane(next, nextProj);
    }
  }

  applyRestoredPhaseState(record) {
    this.historyManager.isRestoring = true;
    try {
      this.onResetImageControlsUI();
      this.onDeactivatePacs();
      this.pointEditor.clear();
      this.contextMenu.close();
      this.clinicalGuideModal.close();
      this.dockMenu.close();
      this.onDeactivateTool();

      const f = record.imageFilters || {};
      const b = typeof f.brightness === 'number' ? f.brightness : 100;
      const c = typeof f.contrast === 'number' ? f.contrast : 100;
      const rot = typeof f.rotation === 'number' ? f.rotation : 0;
      const inv = Boolean(f.inverted);

      this.state.imageFilters = { brightness: b, contrast: c, rotation: rot, inverted: inv };
      this.dom.brightnessSlider.value = b;
      this.dom.brightnessVal.textContent = `${b}%`;
      this.engine.setBrightness(b);

      this.dom.contrastSlider.value = c;
      this.dom.contrastVal.textContent = `${c}%`;
      this.engine.setContrast(c);

      if (this.dom.rotationSlider) this.dom.rotationSlider.value = rot;
      if (this.dom.rotationVal) this.dom.rotationVal.textContent = `${rot}°`;
      this.engine.setRotation(rot);
      if (rot !== 0) this.engine.fitToScreen();

      if (inv) {
        const isInv = this.engine.toggleInvert();
        this.dom.invertRxBtn.textContent = isInv ? 'Normal' : 'Invertir';
      }

      this.state.dicomCalibSource = record.dicomCalibSource || null;
      this.calibration.importState(record.calibrationData || null);
      this.onUpdateCalibrationBadge();
      this.implantManager.refreshCalibration(this.calibration);

      deserializeMeasurements(record.measurements || [], {
        state: this.state,
        calibration: this.calibration,
        settingsManager: this.settingsManager
      });
      const maxMeasId = this.state.measurements.reduce((mx, m) => Math.max(mx, Number(m.id) || 0), 0);
      this.state.nextMeasurementId = Math.max(this.state.nextMeasurementId || 1, maxMeasId + 1);
      this.state.colorCounter = this.state.measurements.length;

      this.fragmentManager.importData(record.fragments || []);
      this.implantManager.importData(record.implants || []);
      this.arthroplastyManager?.importData(record.prostheses || []);
    } finally {
      this.historyManager.isRestoring = false;
    }

    this.historyManager.reset();
    this.onRenderResults();
    this.onUpdateSurgeryBadge();
    this.onUpdateCursor();
    this.updatePhaseUI();
    this.engine.render();

    if (!record.renderedPreviewDataUrl) {
      this.syncActivePhaseSnapshot(true);
    }

    const phase = this.patientManager.getActivePhase();
    const proj = this.dualView.getActiveProjection();
    if (this.dualView.isSplitMode()) {
      this.dualView.refreshReferencePane(phase, proj);
    }

    const totalImp = this.implantManager.getCount() + (this.arthroplastyManager?.getCount() || 0);
    const phaseName = phase === 'postop' ? 'Post-Op' : 'Pre-Op';
    this.onPrompt(
      `${projectionLabel(proj)} ${phaseName} cargada (${this.state.measurements.length} med. · ${this.fragmentManager.fragments.length} frag. · ${totalImp} imp.).`
    );
  }

  /* ============================================================
     4. PERFILES, ARCHIVOS .TRAUMA Y ELIMINACIÓN DE PLACA
     ============================================================ */

  buildCurrentProfileSnapshot(opts = {}) {
    const capturePreview = opts.capturePreview !== false;
    const includeDomRefs = opts.includeDomRefs !== false;

    this.syncActivePhaseSnapshot(capturePreview);
    const hasAny =
      this.engine.hasImage() || this.dualView.hasAnyInPhase('preop') || this.dualView.hasAnyInPhase('postop');

    if (!this.state.currentRegionId || !hasAny) {
      return { hasImage: false, regionId: this.state.currentRegionId };
    }

    const region = getRegionById(this.state.currentRegionId);
    const imgEl = includeDomRefs ? (this.engine.image || this.engine.img) : null;
    const activePhase = this.patientManager.getActivePhase();
    const currentSnap =
      this.patientManager.getPhaseSnapshot(activePhase) ||
      this.patientManager.getPhaseSnapshot('preop') ||
      this.patientManager.getPhaseSnapshot('postop');

    if (!currentSnap) {
      return { hasImage: false, regionId: this.state.currentRegionId };
    }

    const snapshot = {
      hasImage: true,
      regionId: region.id,
      regionName: region.name,
      regionShortName: region.shortName,
      imageFileName: currentSnap.imageFileName,
      imageDataUrl: currentSnap.imageDataUrl,
      imageFilters: currentSnap.imageFilters,
      calibrationData: currentSnap.calibrationData,
      measurements: currentSnap.measurements,
      fragments: currentSnap.fragments,
      implants: currentSnap.implants,
      prostheses: currentSnap.prostheses || [],
      unit: this.calibration.getUnit(),
      activePhase,
      activeProjection: this.dualView.getActiveProjection(),
      patient: this.patientManager.getPatient(),
      phases: this.patientManager.getAllPhases()
    };

    if (includeDomRefs && imgEl) {
      snapshot.imageElement = imgEl;
    }
    return snapshot;
  }

  restoreFullStudyIntoWorkspace(studyData) {
    this.dualView.clearAll();

    if (studyData.phases) {
      this.dualView.importPhaseSnapshot('preop', studyData.phases.preop || null);
      this.dualView.importPhaseSnapshot('postop', studyData.phases.postop || null);
    } else if (studyData.imageDataUrl) {
      this.dualView.importPhaseSnapshot('preop', studyData);
      this.dualView.importPhaseSnapshot('postop', null);
    }

    this.syncPhaseRecordToPatientManager('preop');
    this.syncPhaseRecordToPatientManager('postop');

    const requestedPhase = studyData.activePhase === 'postop' ? 'postop' : 'preop';
    const startPhase = this.dualView.hasAnyInPhase(requestedPhase)
      ? requestedPhase
      : this.dualView.hasAnyInPhase('preop')
      ? 'preop'
      : this.dualView.hasAnyInPhase('postop')
      ? 'postop'
      : 'preop';

    const preferredProj =
      studyData.activeProjection || studyData.phases?.[startPhase]?.activeProjection || 'ap';
    const startProj = this.dualView.hasSlotImage(startPhase, preferredProj)
      ? preferredProj
      : this.dualView.hasSlotImage(startPhase, 'ap')
      ? 'ap'
      : this.dualView.hasSlotImage(startPhase, 'lat')
      ? 'lat'
      : 'ap';

    this.patientManager.setActivePhase(startPhase);
    this.dualView.setActiveProjection(startProj);

    if (this.dualView.hasSlotImage(startPhase, startProj)) {
      this.loadSlotIntoMainCanvas(startPhase, startProj);
    } else {
      this.clearCanvasForEmptyPhase();
      this.updatePhaseUI();
      this.onPrompt('Ficha clínica cargada (sin radiografía adjunta).');
    }
  }

  loadProfileIntoWorkspace(record) {
    if (!record || !record.regionId) {
      this.onPrompt('No se pudo cargar el perfil seleccionado.');
      return;
    }

    this.onOpenRegion(record.regionId, true);
    if (record.patient) this.patientManager.setPatient(record.patient);
    if (record.unit) this.onApplyUnitChange(record.unit);
    this.restoreFullStudyIntoWorkspace(record);
  }

  async handleOpenTraumaFile(file) {
    try {
      const parsed = await this.patientManager.parseTraumaFile(file);
      const targetRegionId = parsed.regionId || this.state.currentRegionId || ANATOMY_REGIONS[0].id;

      this.onOpenRegion(targetRegionId, true);
      this.profilesManager.clearActiveProfile();
      if (parsed.patient) this.patientManager.setPatient(parsed.patient);
      this.onApplyUnitChange(parsed.unit || 'mm');
      this.restoreFullStudyIntoWorkspace(parsed);
    } catch (err) {
      this.onPrompt(err?.message || 'No se pudo abrir el archivo .trauma.');
    }
  }

  deleteCurrentRx() {
    if (!this.engine.hasImage()) {
      this.onPrompt('No hay ninguna radiografía cargada para eliminar.');
      return;
    }

    const phase = this.patientManager.getActivePhase();
    const proj = this.dualView.getActiveProjection();
    const phaseLabel = phase === 'postop' ? 'Post-Op' : 'Pre-Op';
    const projLabel = projectionLabel(proj);

    if (!window.confirm(`¿Eliminar la radiografía ${projLabel} (${phaseLabel}) junto con todas sus mediciones, implantes y prótesis?`)) {
      return;
    }

    this.clearCanvasForEmptyPhase();
    this.dualView.clearSlot(phase, proj);
    this.syncPhaseRecordToPatientManager(phase);
    this.updatePhaseUI();
    if (this.dualView.isSplitMode()) {
      this.dualView.refreshReferencePane(phase, proj);
    }
    this.onPrompt(`Radiografía ${projLabel} (${phaseLabel}) y todos sus trazos eliminados.`);
  }
}
