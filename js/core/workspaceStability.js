/**
 * TraumaPlan — Estabilidad del Espacio de Trabajo (workspaceStability.js)
 * Módulo independiente para mantener app.js compacto y estable:
 *  1. Botón "Ojo" (ocultar/mostrar trazos en 1 toque/clic para inspeccionar la Rx limpia).
 *  2. Botón "Rehacer" junto a Deshacer (1 toque/clic en móvil/tablet/PC + Ctrl+Y silencioso).
 *  3. Autoguardado automático local en IndexedDB con banner de recuperación ante recargas.
 */

import { getRegionById } from '../data/anatomyIcons.js';

const IDB_NAME = 'TraumaPlan_AutoSave_v1';
const IDB_STORE = 'sessions';
const IDB_KEY = 'autosave_latest';
const AUTOSAVE_DEBOUNCE_MS = 1800;
const AUTOSAVE_MAX_AGE_MS = 14 * 24 * 60 * 60 * 1000; // 14 días
const MAX_REDO_STEPS = 40;

const STABILITY_STYLES = `
  #canvas-stage.tp-overlays-hidden .tp-imp-panel,
  #canvas-stage.tp-overlays-hidden .tp-frag-panel,
  #canvas-stage.tp-overlays-hidden .tp-art-panel,
  #canvas-stage.tp-overlays-hidden .measurement-guide {
    opacity: 0 !important;
    pointer-events: none !important;
    transition: opacity 0.16s ease;
  }
  .tp-eye-btn-hidden {
    color: #7dd3fc !important;
    border-color: rgba(56, 189, 248, 0.65) !important;
    background: rgba(14, 165, 233, 0.2) !important;
  }
  .tp-redo-btn:disabled {
    opacity: 0.42;
    cursor: default;
  }
  .tp-redo-btn:not(:disabled) {
    border-color: rgba(56, 189, 248, 0.45);
    color: #bae6fd;
  }
  .tp-recovery-banner {
    position: fixed;
    left: 50%;
    top: 56px;
    transform: translateX(-50%);
    z-index: 950;
    width: min(560px, calc(100vw - 20px));
    background: rgba(11, 18, 32, 0.96);
    border: 1px solid rgba(56, 189, 248, 0.55);
    border-radius: 11px;
    box-shadow: 0 14px 36px rgba(0, 0, 0, 0.72);
    backdrop-filter: blur(10px);
    padding: 9px 12px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    flex-wrap: wrap;
    color: #e2e8f0;
    font-size: 12px;
  }
  .tp-recovery-banner.hidden {
    display: none;
  }
  .tp-recovery-info {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
    flex: 1 1 220px;
  }
  .tp-recovery-title {
    font-weight: 800;
    color: #7dd3fc;
    font-size: 12px;
  }
  .tp-recovery-sub {
    color: #94a3b8;
    font-size: 11px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .tp-recovery-actions {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-shrink: 0;
  }
`;

function safeClonePlain(val) {
  if (val === null || val === undefined) return val;
  if (typeof val !== 'object') return val;
  if (typeof structuredClone === 'function') {
    try {
      return structuredClone(val);
    } catch (_) {
      // fallback JSON
    }
  }
  try {
    return JSON.parse(JSON.stringify(val));
  } catch (_) {
    return val;
  }
}

function cloneFragmentPreservingCanvas(frag) {
  if (!frag || typeof frag !== 'object') return frag;
  const copy = {};
  for (const key of Object.keys(frag)) {
    const v = frag[key];
    const isMediaNode =
      (typeof HTMLCanvasElement !== 'undefined' && v instanceof HTMLCanvasElement) ||
      (typeof HTMLImageElement !== 'undefined' && v instanceof HTMLImageElement) ||
      (typeof ImageBitmap !== 'undefined' && v instanceof ImageBitmap) ||
      (typeof OffscreenCanvas !== 'undefined' && v instanceof OffscreenCanvas);
    if (isMediaNode || typeof v === 'function') {
      copy[key] = v;
    } else {
      copy[key] = safeClonePlain(v);
    }
  }
  return copy;
}

function formatRelativeTime(ts) {
  const diffSec = Math.max(0, Math.round((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'hace unos segundos';
  const min = Math.round(diffSec / 60);
  if (min < 60) return `hace ${min} min`;
  const hrs = Math.round(min / 60);
  if (hrs < 24) return `hace ${hrs} h`;
  const days = Math.round(hrs / 24);
  return `hace ${days} día${days === 1 ? '' : 's'}`;
}

/* ============================================================
   ALMACENAMIENTO INDEXEDDB LOCAL (CON TOLERANCIA A ERRORES)
   ============================================================ */
function openAutoSaveDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB no disponible'));
      return;
    }
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Error abriendo IndexedDB'));
  });
}

async function idbPut(key, value) {
  const db = await openAutoSaveDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).put(value, key);
    tx.oncomplete = () => {
      db.close();
      resolve(true);
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

async function idbGet(key) {
  const db = await openAutoSaveDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readonly');
    const req = tx.objectStore(IDB_STORE).get(key);
    req.onsuccess = () => {
      db.close();
      resolve(req.result || null);
    };
    req.onerror = () => {
      db.close();
      reject(req.error);
    };
  });
}

async function idbDelete(key) {
  const db = await openAutoSaveDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).delete(key);
    tx.oncomplete = () => {
      db.close();
      resolve(true);
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

/* ============================================================
   CONTROLADOR PRINCIPAL DE ESTABILIDAD
   ============================================================ */
export class WorkspaceStabilityManager {
  constructor(deps) {
    this.dom = deps.dom;
    this.state = deps.state;
    this.engine = deps.engine;
    this.calibration = deps.calibration;
    this.historyManager = deps.historyManager;
    this.studySession = deps.studySession;
    this.fragmentManager = deps.fragmentManager;
    this.implantManager = deps.implantManager;
    this.arthroplastyManager = deps.arthroplastyManager;
    this.patientManager = deps.patientManager;
    this.dualView = deps.dualView;
    this.pointEditor = deps.pointEditor;
    this.contextMenu = deps.contextMenu;
    this.onAfterRestore = deps.onAfterRestore || (() => {});
    this.onPrompt = deps.onPrompt || (() => {});
    this.onUpdateGuideStep = deps.onUpdateGuideStep || (() => {});

    this.overlaysHidden = false;
    this.redoStack = [];
    this.isRedoing = false;
    this.isSavingIdb = false;
    this.autosaveTimer = null;
    this.autosaveDirty = false;
    this.eyeBtn = null;
    this.redoBtn = null;
    this.recoveryBanner = null;
    this.pendingRecoveryRecord = null;
    this._origCommit = null;
    this._origUndo = null;
    this._origNativeRedo = null;

    this._injectStyles();
    this._mountEyeButton();
    this._mountRedoButton();
    this._hookHistoryManager();
    this._hookStudySession();
    this._bindGlobalEvents();
    this._checkRecoverableSession();
  }

  _injectStyles() {
    if (document.getElementById('tp-stability-styles')) return;
    const style = document.createElement('style');
    style.id = 'tp-stability-styles';
    style.textContent = STABILITY_STYLES;
    document.head.appendChild(style);
  }

  /* ============================================================
     1. BOTÓN "OJO" (OCULTAR / MOSTRAR TRAZOS EN 1 TOQUE/CLIC)
     ============================================================ */
  _mountEyeButton() {
    const anchor = this.dom.toggleLockBtn;
    if (!anchor || !anchor.parentElement) return;
    if (document.getElementById('toggle-overlays-btn')) {
      this.eyeBtn = document.getElementById('toggle-overlays-btn');
      return;
    }

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'toggle-overlays-btn';
    btn.className = 'btn btn-ghost btn-xs';
    btn.style.color = '#cbd5e1';
    btn.title = 'Ocultar o mostrar mediciones, fragmentos e implantes para ver la radiografía limpia';
    btn.textContent = '👁️ Trazos';
    btn.addEventListener('click', () => this.toggleOverlaysHidden());

    anchor.parentElement.insertBefore(btn, anchor);
    this.eyeBtn = btn;
    this._updateEyeUI();
  }

  areOverlaysHidden() {
    return this.overlaysHidden;
  }

  toggleOverlaysHidden() {
    if (!this.engine?.hasImage()) {
      this.onPrompt('Cargue primero una radiografía para ocultar o mostrar los trazos.');
      return;
    }
    this.setOverlaysHidden(!this.overlaysHidden, false);
  }

  ensureOverlaysVisible() {
    if (this.overlaysHidden) {
      this.setOverlaysHidden(false, true);
    }
  }

  setOverlaysHidden(hidden, silent = false) {
    const next = Boolean(hidden);
    if (this.overlaysHidden === next) return;
    this.overlaysHidden = next;

    if (next) {
      this.contextMenu?.close?.();
      this.pointEditor?.clear?.();
    }

    this.dom.canvasStage?.classList.toggle('tp-overlays-hidden', next);
    this._updateEyeUI();
    this.engine?.render?.();

    if (!silent) {
      this.onPrompt(
        next
          ? 'Trazos ocultos temporalmente (Rx limpia). Pulse el ojo nuevamente para mostrarlos.'
          : 'Trazos visibles nuevamente.'
      );
    }
  }

  _updateEyeUI() {
    if (!this.eyeBtn) return;
    if (this.overlaysHidden) {
      this.eyeBtn.textContent = '🙈 Ocultos';
      this.eyeBtn.classList.add('tp-eye-btn-hidden');
      this.eyeBtn.title = 'Mostrar nuevamente mediciones, fragmentos e implantes';
    } else {
      this.eyeBtn.textContent = '👁️ Trazos';
      this.eyeBtn.classList.remove('tp-eye-btn-hidden');
      this.eyeBtn.title = 'Ocultar temporalmente mediciones, fragmentos e implantes (ver Rx limpia)';
    }
  }

  /* ============================================================
     2. BOTÓN "REHACER" (1 TOQUE/CLIC + CTRL+Y SILENCIOSO)
     ============================================================ */
  _mountRedoButton() {
    const undoBtn = this.dom.undoBtn;
    if (!undoBtn || !undoBtn.parentElement) return;
    if (document.getElementById('redo-btn')) {
      this.redoBtn = document.getElementById('redo-btn');
      return;
    }

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'redo-btn';
    btn.className = 'btn btn-ghost btn-xs tp-redo-btn';
    btn.title = 'Rehacer la última acción deshecha';
    btn.textContent = 'Rehacer';
    btn.disabled = true;
    btn.addEventListener('click', () => this.redo());

    undoBtn.insertAdjacentElement('afterend', btn);
    this.redoBtn = btn;
    this._updateRedoUI();
  }

  _updateRedoUI() {
    if (!this.redoBtn) return;
    const canRedo = this.redoStack.length > 0;
    this.redoBtn.disabled = !canRedo;
  }

  clearRedoStack() {
    if (this.redoStack.length === 0) return;
    this.redoStack = [];
    this._updateRedoUI();
  }

  _captureCanvasSnapshot() {
    const measurements = (this.state.measurements || []).map((m) => ({
      id: m.id,
      tool: m.tool,
      points: safeClonePlain(m.points),
      result: safeClonePlain(m.result),
      color: m.color,
      lineWidth: m.lineWidth,
      fontSize: m.fontSize,
      customName: m.customName || '',
      labelPos: safeClonePlain(m.labelPos)
    }));

    const calData =
      typeof this.calibration.exportData === 'function'
        ? safeClonePlain(this.calibration.exportData())
        : {
            referenceLine: safeClonePlain(this.calibration.referenceLine),
            pixelsPerMm: this.calibration.pixelsPerMm,
            unit: typeof this.calibration.getUnit === 'function' ? this.calibration.getUnit() : 'mm'
          };

    const implantsData =
      typeof this.implantManager.exportData === 'function'
        ? safeClonePlain(this.implantManager.exportData())
        : safeClonePlain(this.implantManager.implants || []);

    const prosthesesData =
      typeof this.arthroplastyManager.exportData === 'function'
        ? safeClonePlain(this.arthroplastyManager.exportData())
        : safeClonePlain(this.arthroplastyManager.prostheses || []);

    const fragmentsData = (this.fragmentManager.fragments || []).map(cloneFragmentPreservingCanvas);

    return {
      kind: 'canvas_state',
      measurements,
      nextMeasurementId: this.state.nextMeasurementId,
      colorCounter: this.state.colorCounter,
      dicomCalibSource: this.state.dicomCalibSource,
      calData,
      hasCalExport: typeof this.calibration.exportData === 'function',
      implantsData,
      hasImpExport: typeof this.implantManager.exportData === 'function',
      prosthesesData,
      hasArtExport: typeof this.arthroplastyManager.exportData === 'function',
      fragmentsData
    };
  }

  _buildFingerprint() {
    const mSig = (this.state.measurements || [])
      .map((m) => `${m.id}:${m.tool?.id}:${m.customName}:${m.color}:${m.lineWidth}:${m.fontSize}:${JSON.stringify(m.points)}:${JSON.stringify(m.labelPos)}`)
      .join('|');
    const iSig = JSON.stringify(
      (this.implantManager.implants || []).map((i) => ({
        id: i.id, t: i.type, x: i.x, y: i.y, r: i.rotation, a: i.angleRad,
        h: i.holes, v: i.viewMode, rv: i.reconVariant, pv: i.pilonVariant,
        var: i.variant, drv: i.dorsalVariant, ppv: i.periprostheticVariant, tpv: i.plateauVariant,
        fxv: i.fixatorVariant, bv: i.buttonVariant, bc: i.buttonCount, bt: i.bentTail, ov: i.osteotomyVariant, fnv: i.fnsVariant, patv: i.patellaVariant, mnv: i.miniVariant, pqv: i.pelvisVariant, pfv: i.pelvicFixVariant, cc: i.cableCount, wm: i.widthMm, sp: i.spacingMm, dm: i.diameterMm, lm: i.lengthMm,
        ps: i.proxScrews, ds: i.distScrews, f: i.flipped, s: i.sizeScale,
        ws: i.widthScale, ls: i.lengthScale, c: i.color, lp: i.lowProfile,
        cp: i.ctrlPts, sc: (i.screws || []).map((s) => [s.id, s.active, s.lengthMm, s.angleOffsetDeg, s.lockType, s.color])
      }))
    );
    const aSig = JSON.stringify(
      (this.arthroplastyManager.prostheses || []).map((p) => ({
        id: p.id, t: p.type, x: p.x, y: p.y, a: p.angleRad, f: p.flipped,
        s: p.sizeScale, ws: p.widthScale, ls: p.lengthScale, c: p.color, op: p.opacity,
        vm: p.viewMode, sz: p.size, pm: p.polyMm, cm: p.cupMm, hm: p.headMm, ss: p.stemSize,
        cdx: p.cupDx, cdy: p.cupDy, ci: p.cupInclinationDeg,
        sdx: p.secDx, sdy: p.secDy, sa: p.secAngleDeg,
        cs: p.cupScrewsList, scs: p.secScrewsList
      }))
    );
    const fSig = (this.fragmentManager.fragments || [])
      .map((f) => `${f.id}:${Math.round(f.offsetX || 0)},${Math.round(f.offsetY || 0)},${(f.rotation || 0).toFixed(3)}`)
      .join('|');
    const cSig = `${this.calibration.pixelsPerMm || 0}:${JSON.stringify(this.calibration.referenceLine || null)}`;
    return `${mSig}##${iSig}##${aSig}##${fSig}##${cSig}`;
  }

  _restoreCanvasSnapshot(snap) {
    if (!snap || snap.kind !== 'canvas_state') return;

    this.historyManager.isRestoring = true;
    try {
      this.pointEditor?.clear?.();
      this.contextMenu?.close?.();

      this.state.measurements = snap.measurements.map((m) => ({
        id: m.id,
        tool: m.tool,
        points: safeClonePlain(m.points),
        result: safeClonePlain(m.result),
        color: m.color,
        lineWidth: m.lineWidth,
        fontSize: m.fontSize,
        customName: m.customName || '',
        labelPos: safeClonePlain(m.labelPos)
      }));
      this.state.nextMeasurementId = snap.nextMeasurementId;
      this.state.colorCounter = snap.colorCounter;
      this.state.dicomCalibSource = snap.dicomCalibSource;

      if (snap.hasCalExport && typeof this.calibration.importData === 'function') {
        this.calibration.importData(safeClonePlain(snap.calData));
      } else if (snap.calData) {
        this.calibration.referenceLine = safeClonePlain(snap.calData.referenceLine);
        this.calibration.pixelsPerMm = snap.calData.pixelsPerMm;
        if (snap.calData.unit && typeof this.calibration.setUnit === 'function') {
          this.calibration.setUnit(snap.calData.unit);
        }
      }

      this.implantManager.deselect?.();
      if (snap.hasImpExport && typeof this.implantManager.importData === 'function') {
        this.implantManager.importData(safeClonePlain(snap.implantsData));
      } else {
        this.implantManager.implants = safeClonePlain(snap.implantsData || []);
      }
      this.implantManager.refreshCalibration?.(this.calibration);

      this.arthroplastyManager.deselect?.();
      if (snap.hasArtExport && typeof this.arthroplastyManager.importData === 'function') {
        this.arthroplastyManager.importData(safeClonePlain(snap.prosthesesData));
      } else {
        this.arthroplastyManager.prostheses = safeClonePlain(snap.prosthesesData || []);
      }

      this.fragmentManager.deselect?.();
      this.fragmentManager.fragments = (snap.fragmentsData || []).map(cloneFragmentPreservingCanvas);

      this.onAfterRestore();
    } finally {
      this.historyManager.isRestoring = false;
    }
  }

  _hookHistoryManager() {
    const hm = this.historyManager;
    if (!hm || hm._tpStabilityHooked) return;
    hm._tpStabilityHooked = true;

    this._origCommit = hm.commit.bind(hm);
    this._origUndo = hm.undo.bind(hm);
    const origSchedule = typeof hm.scheduleCommit === 'function' ? hm.scheduleCommit.bind(hm) : null;
    this._origNativeRedo = typeof hm.redo === 'function' ? hm.redo.bind(hm) : null;

    hm.commit = (...args) => {
      if (!this.isRedoing && !hm.isRestoring) {
        this.clearRedoStack();
      }
      const res = this._origCommit(...args);
      if (!hm.isRestoring) this.scheduleAutosave();
      return res;
    };

    if (origSchedule) {
      hm.scheduleCommit = (...args) => {
        if (!this.isRedoing && !hm.isRestoring) {
          this.clearRedoStack();
        }
        const res = origSchedule(...args);
        if (!hm.isRestoring) this.scheduleAutosave();
        return res;
      };
    }

    hm.undo = (...args) => {
      const hadDraft = Boolean(this.state.activeTool && this.state.draftPoints.length > 0);
      const draftToolId = this.state.activeTool?.id || null;
      const lastDraftPt = hadDraft ? { ...this.state.draftPoints[this.state.draftPoints.length - 1] } : null;
      const draftLenBefore = this.state.draftPoints.length;

      const preFp = !hadDraft ? this._buildFingerprint() : null;
      const preSnap = !hadDraft ? this._captureCanvasSnapshot() : null;

      const res = this._origUndo(...args);

      if (hadDraft && this.state.draftPoints.length === draftLenBefore - 1 && lastDraftPt) {
        this.redoStack.push({ kind: 'draft_point', toolId: draftToolId, point: lastDraftPt });
        if (this.redoStack.length > MAX_REDO_STEPS) this.redoStack.shift();
        this._updateRedoUI();
      } else if (!hadDraft && preSnap) {
        const postFp = this._buildFingerprint();
        if (postFp !== preFp) {
          this.redoStack.push(preSnap);
          if (this.redoStack.length > MAX_REDO_STEPS) this.redoStack.shift();
          this._updateRedoUI();
          this.scheduleAutosave();
        }
      }
      return res;
    };

    // Exponer también historyManager.redo() por conveniencia
    hm.redo = () => this.redo();
  }

  redo() {
    if (!this.engine?.hasImage()) return false;
    if (this.redoStack.length === 0) {
      if (this._origNativeRedo) return this._origNativeRedo();
      this.onPrompt('No hay acciones para rehacer.');
      return false;
    }

    this.ensureOverlaysVisible();
    const entry = this.redoStack.pop();
    this._updateRedoUI();

    if (entry.kind === 'draft_point') {
      if (this.state.activeTool && this.state.activeTool.id === entry.toolId) {
        this.state.draftPoints.push({ ...entry.point });
        this.onUpdateGuideStep(this.state.activeTool, this.state.draftPoints.length);
        this.engine.render();
        this.onPrompt('Punto restaurado.');
        return true;
      }
      return false;
    }

    this.isRedoing = true;
    try {
      this._restoreCanvasSnapshot(entry);
      if (this._origCommit) this._origCommit();
      this.scheduleAutosave();
      this.onPrompt('Acción rehecha.');
      return true;
    } finally {
      this.isRedoing = false;
    }
  }

  /* ============================================================
     3. AUTOGUARDADO LOCAL EN INDEXEDDB + RECUPERACIÓN
     ============================================================ */
  _hookStudySession() {
    const ss = this.studySession;
    if (!ss || ss._tpStabilityHooked) return;
    ss._tpStabilityHooked = true;

    const wrap = (name, afterFn) => {
      if (typeof ss[name] !== 'function') return;
      const orig = ss[name].bind(ss);
      ss[name] = (...args) => {
        const res = orig(...args);
        afterFn(res, args);
        return res;
      };
    };

    wrap('handleEngineImageLoaded', () => {
      this.clearRedoStack();
      this.ensureOverlaysVisible();
      this.dismissRecoveryBanner(false);
      this.scheduleAutosave(900);
    });

    wrap('switchClinicalPhase', () => {
      this.clearRedoStack();
      this.scheduleAutosave();
    });

    wrap('switchProjection', () => {
      this.clearRedoStack();
      this.scheduleAutosave();
    });

    wrap('loadProfileIntoWorkspace', () => {
      this.clearRedoStack();
      this.ensureOverlaysVisible();
      this.dismissRecoveryBanner(false);
      this.scheduleAutosave(1500);
    });

    wrap('syncActivePhaseSnapshot', () => {
      this.scheduleAutosave();
    });

    wrap('deleteCurrentRx', () => {
      this.clearRedoStack();
      this.ensureOverlaysVisible();
      const phases = this.patientManager?.getAllPhases?.();
      const hasOther = Boolean(phases?.preop?.imageDataUrl || phases?.postop?.imageDataUrl || this.engine?.hasImage?.());
      if (!hasOther) {
        this.clearAutosave();
      } else {
        this.scheduleAutosave();
      }
    });
  }

  scheduleAutosave(delayMs = AUTOSAVE_DEBOUNCE_MS) {
    if (this.isSavingIdb) return;
    this.autosaveDirty = true;
    if (this.autosaveTimer) clearTimeout(this.autosaveTimer);
    this.autosaveTimer = setTimeout(() => {
      this.autosaveTimer = null;
      this.saveNow();
    }, delayMs);
  }

  _hasMeaningfulWork(snapshot) {
    if (!snapshot) return false;
    if (snapshot.imageDataUrl) return true;
    if (snapshot.phases?.preop?.imageDataUrl || snapshot.phases?.postop?.imageDataUrl) return true;
    if (Array.isArray(snapshot.measurements) && snapshot.measurements.length > 0) return true;
    if (Array.isArray(snapshot.implants) && snapshot.implants.length > 0) return true;
    if (Array.isArray(snapshot.prostheses) && snapshot.prostheses.length > 0) return true;
    const dv = snapshot.dualSnapshots || snapshot.dualView;
    if (dv && (dv.preop?.ap?.imageDataUrl || dv.preop?.lat?.imageDataUrl || dv.postop?.ap?.imageDataUrl || dv.postop?.lat?.imageDataUrl)) {
      return true;
    }
    return false;
  }

  async saveNow() {
    if (this.isSavingIdb || !this.studySession?.buildCurrentProfileSnapshot) return;
    if (!this.state.currentRegionId && !this.engine?.hasImage?.()) return;

    this.isSavingIdb = true;
    this.autosaveDirty = false;
    try {
      const rawSnap = this.studySession.buildCurrentProfileSnapshot({
        capturePreview: false,
        includeDomRefs: false
      });
      if (!this._hasMeaningfulWork(rawSnap)) return;
      const snapshot = { ...rawSnap };
      delete snapshot.imageElement;

      const region = this.state.currentRegionId ? getRegionById(this.state.currentRegionId) : null;
      const pat = this.patientManager?.getPatient?.() || {};
      const record = {
        savedAt: Date.now(),
        regionId: this.state.currentRegionId || snapshot.regionId || null,
        regionName: region?.shortName || region?.name || 'Planificación',
        patientName: pat.name || '',
        fileName: this.state.currentImageFileName || '',
        snapshot
      };
      await idbPut(IDB_KEY, record);
    } catch (_) {
      // Silencioso en navegación privada o almacenamiento restringido
    } finally {
      this.isSavingIdb = false;
    }
  }

  async clearAutosave() {
    if (this.autosaveTimer) {
      clearTimeout(this.autosaveTimer);
      this.autosaveTimer = null;
    }
    this.autosaveDirty = false;
    try {
      await idbDelete(IDB_KEY);
    } catch (_) {
      // ignorar
    }
  }

  async _checkRecoverableSession() {
    try {
      const saved = await idbGet(IDB_KEY);
      if (!saved || !saved.snapshot || !this._hasMeaningfulWork(saved.snapshot)) return;
      if (Date.now() - (saved.savedAt || 0) > AUTOSAVE_MAX_AGE_MS) {
        await this.clearAutosave();
        return;
      }
      this.pendingRecoveryRecord = saved;
      // Mostrar tras un breve instante para no interferir con la animación inicial
      setTimeout(() => {
        if (!this.engine?.hasImage?.() && this.pendingRecoveryRecord) {
          this._showRecoveryBanner(this.pendingRecoveryRecord);
        }
      }, 950);
    } catch (_) {
      // IndexedDB no disponible
    }
  }

  _showRecoveryBanner(record) {
    if (this.recoveryBanner) this.recoveryBanner.remove();

    const parts = [record.regionName || 'TraumaPlan'];
    if (record.patientName) parts.push(record.patientName);
    else if (record.fileName) parts.push(record.fileName);
    parts.push(formatRelativeTime(record.savedAt || Date.now()));

    const el = document.createElement('div');
    el.className = 'tp-recovery-banner';
    el.setAttribute('role', 'status');
    el.innerHTML = `
      <div class="tp-recovery-info">
        <span class="tp-recovery-title">🔄 Planificación guardada automáticamente</span>
        <span class="tp-recovery-sub">${parts.join(' · ')}</span>
      </div>
      <div class="tp-recovery-actions">
        <button type="button" class="btn btn-primary btn-xs" id="tp-recover-restore">Restaurar</button>
        <button type="button" class="btn btn-ghost btn-xs" id="tp-recover-discard">Descartar</button>
      </div>
    `;

    el.querySelector('#tp-recover-restore')?.addEventListener('click', () => {
      const snap = this.pendingRecoveryRecord?.snapshot;
      this.dismissRecoveryBanner(false);
      if (snap && typeof this.studySession?.loadProfileIntoWorkspace === 'function') {
        this.studySession.loadProfileIntoWorkspace(snap);
        this.onPrompt('Planificación anterior recuperada automáticamente.');
      }
    });

    el.querySelector('#tp-recover-discard')?.addEventListener('click', () => {
      this.dismissRecoveryBanner(true);
      this.onPrompt('Borrador anterior descartado.');
    });

    document.body.appendChild(el);
    this.recoveryBanner = el;
  }

  dismissRecoveryBanner(clearStorage = false) {
    this.pendingRecoveryRecord = null;
    if (this.recoveryBanner) {
      this.recoveryBanner.remove();
      this.recoveryBanner = null;
    }
    if (clearStorage) this.clearAutosave();
  }

  _bindGlobalEvents() {
    // Atajo silencioso en PC para Rehacer (Ctrl+Y / Ctrl+Shift+Z)
    window.addEventListener('keydown', (e) => {
      const tag = document.activeElement?.tagName;
      const isTyping =
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        Boolean(document.activeElement?.isContentEditable);
      if (isTyping) return;

      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();
      if (mod && (key === 'y' || (key === 'z' && e.shiftKey))) {
        e.preventDefault();
        this.redo();
      }
    });

    // Volcado rápido de autoguardado al minimizar o cambiar de pestaña en móvil/PC
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden' && this.autosaveDirty) {
        this.saveNow();
      }
    });
    window.addEventListener('pagehide', () => {
      if (this.autosaveDirty) this.saveNow();
    });
  }
}
