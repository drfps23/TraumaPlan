/**
 * TraumaPlan — Gestor de Historial Secuencial (historyManager.js)
 * Centraliza la serialización de mediciones y la pila paso a paso de Deshacer
 * (puntos en curso, mediciones, calibración, fragmentos, implantes y prótesis).
 */

import { getClinicalGuide } from '../data/clinicalGuides.js';
import { getNextMeasurementColor } from './measurementStyle.js';
import { findToolById, computeFormattedResult } from './universalTools.js';

const MAX_UNDO_STEPS = 40;

/**
 * Convierte las mediciones activas a un arreglo plano serializable
 * (usado por el historial Deshacer, Perfiles IndexedDB y archivos .trauma).
 */
export function serializeMeasurements(measurements = []) {
  return (measurements || []).map((m) => {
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

/**
 * Reconstruye las mediciones desde un arreglo serializado recalculando sus resultados.
 */
export function deserializeMeasurements(list = [], { state, calibration, settingsManager }) {
  const restored = [];
  let maxMId = 0;
  const s = settingsManager.get();

  (list || []).forEach((saved) => {
    const tool = findToolById(saved.toolId);
    if (!tool || !Array.isArray(saved.points) || saved.points.length < tool.pointsRequired) return;
    if (tool.requiresCalibration && !calibration.isCalibrated()) return;

    const pts = saved.points.map((p) => ({ x: p.x, y: p.y }));
    const result = computeFormattedResult(tool, pts, calibration);
    const mid = saved.id || state.nextMeasurementId++;
    if (mid > maxMId) maxMId = mid;

    restored.push({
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

  state.measurements = restored;
  state.nextMeasurementId = Math.max(state.nextMeasurementId, maxMId + 1);
  return restored;
}

export class HistoryManager {
  constructor(deps) {
    this.state = deps.state;
    this.engine = deps.engine;
    this.calibration = deps.calibration;
    this.fragmentManager = deps.fragmentManager;
    this.implantManager = deps.implantManager;
    this.arthroplastyManager = deps.arthroplastyManager || null;
    this.pointEditor = deps.pointEditor;
    this.contextMenu = deps.contextMenu;
    this.settingsManager = deps.settingsManager;
    this.onAfterRestore = deps.onAfterRestore || (() => {});
    this.onPrompt = deps.onPrompt || (() => {});
    this.onUpdateGuideStep = deps.onUpdateGuideStep || (() => {});

    this.undoStack = [];
    this.lastCommittedSnapshot = null;
    this.isRestoring = false;
    this.commitTimer = null;
  }

  captureSnapshot() {
    return JSON.stringify({
      calibrationData: this.calibration.exportState(),
      dicomCalibSource: this.state.dicomCalibSource || null,
      measurements: serializeMeasurements(this.state.measurements),
      fragments: this.fragmentManager.exportData(),
      implants: this.implantManager.exportData(),
      prostheses: this.arthroplastyManager ? this.arthroplastyManager.exportData() : [],
      colorCounter: this.state.colorCounter
    });
  }

  reset() {
    if (this.commitTimer) {
      clearTimeout(this.commitTimer);
      this.commitTimer = null;
    }
    this.undoStack = [];
    this.lastCommittedSnapshot = this.engine.hasImage() ? this.captureSnapshot() : null;
  }

  commit() {
    if (this.isRestoring || !this.engine.hasImage()) return;
    if (this.commitTimer) {
      clearTimeout(this.commitTimer);
      this.commitTimer = null;
    }

    const current = this.captureSnapshot();
    if (this.lastCommittedSnapshot === null) {
      this.lastCommittedSnapshot = current;
      return;
    }
    if (current === this.lastCommittedSnapshot) return;

    this.undoStack.push(this.lastCommittedSnapshot);
    if (this.undoStack.length > MAX_UNDO_STEPS) {
      this.undoStack.shift();
    }
    this.lastCommittedSnapshot = current;
  }

  scheduleCommit(delayMs = 260) {
    if (this.isRestoring || !this.engine.hasImage()) return;
    if (this.commitTimer) {
      clearTimeout(this.commitTimer);
    }
    this.commitTimer = setTimeout(() => {
      this.commitTimer = null;
      this.commit();
    }, delayMs);
  }

  undo() {
    if (this.fragmentManager.isCutting && this.fragmentManager.undoCutPoint()) {
      return;
    }

    if (this.calibration.isActive && this.calibration.draftPoints.length > 0) {
      this.calibration.draftPoints.pop();
      this.onPrompt('Calibración (1/2): Marque el primer extremo del objeto de referencia.', {
        persistent: true
      });
      this.engine.render();
      return;
    }

    if (this.state.draftPoints.length > 0) {
      this.state.draftPoints.pop();
      const idx = this.state.draftPoints.length;
      if (this.state.activeTool) {
        this.onUpdateGuideStep(this.state.activeTool, idx);
      }
      this.onPrompt(
        this.state.activeTool?.promptSteps?.[idx] || 'Punto deshecho. Continúe marcando.',
        { persistent: true }
      );
      this.engine.render();
      return;
    }

    if (this.commitTimer) {
      clearTimeout(this.commitTimer);
      this.commitTimer = null;
      this.commit();
    }

    if (this.undoStack.length === 0) {
      this.onPrompt('No hay más acciones anteriores para deshacer.');
      return;
    }

    const prevRaw = this.undoStack.pop();
    try {
      const prev = JSON.parse(prevRaw);
      this.isRestoring = true;

      this.pointEditor.clear();
      this.contextMenu.close();
      this.state.dicomCalibSource = prev.dicomCalibSource || null;
      this.calibration.importState(prev.calibrationData || null);
      this.implantManager.refreshCalibration(this.calibration);

      deserializeMeasurements(prev.measurements || [], {
        state: this.state,
        calibration: this.calibration,
        settingsManager: this.settingsManager
      });

      this.state.colorCounter =
        typeof prev.colorCounter === 'number'
          ? prev.colorCounter
          : this.state.measurements.length;

      this.fragmentManager.importData(prev.fragments || []);
      this.implantManager.importData(prev.implants || []);
      this.arthroplastyManager?.importData(prev.prostheses || []);

      this.lastCommittedSnapshot = prevRaw;
    } finally {
      this.isRestoring = false;
    }

    this.onAfterRestore();

    const rem = this.undoStack.length;
    this.onPrompt(
      rem > 0
        ? `Última acción deshecha (${rem} paso${rem === 1 ? '' : 's'} más disponible${rem === 1 ? '' : 's'}).`
        : 'Última acción deshecha.'
    );
  }
}
