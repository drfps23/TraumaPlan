/**
 * TraumaPlan Pro — Motor Interactivo de Artroplastia (arthroplastyEngine.js)
 * Gestiona la inserción, selección, arrastre, rotación, renderizado y serialización
 * de prótesis de Cadera, Rodilla y Hombro sobre el lienzo radiográfico.
 */

import { HIP_SYSTEMS, describeHipProsthesis } from './hipProsthesisCatalog.js';
import {
  drawHipProsthesis,
  getHipScreenTransform,
  getHipLocalBoundsMm
} from './hipRenderer.js';
import {
  KNEE_SHOULDER_SYSTEMS,
  drawKneeShoulderProsthesis,
  getKneeShoulderLocalBoundsMm,
  describeKneeShoulderProsthesis
} from './kneeShoulderRenderer.js';
import {
  ArthroplastyToolbar,
  isArthroplastyProUnlocked
} from './arthroplastyToolbar.js';

function isHipType(type) {
  return Boolean(HIP_SYSTEMS[type]);
}

function getBoundsMm(item) {
  return isHipType(item.type)
    ? getHipLocalBoundsMm(item)
    : getKneeShoulderLocalBoundsMm(item);
}

function getSpec(type) {
  return HIP_SYSTEMS[type] || KNEE_SHOULDER_SYSTEMS[type] || null;
}

function screenToLocalMm(screenPt, tf) {
  const dx = screenPt.x - tf.origin.x;
  const dy = screenPt.y - tf.origin.y;
  const cos = Math.cos(-tf.totalAngleRad);
  const sin = Math.sin(-tf.totalAngleRad);
  const rx = dx * cos - dy * sin;
  const ry = dx * sin + dy * cos;
  return {
    x: (rx * tf.flip) / tf.pxPerMm,
    y: ry / tf.pxPerMm
  };
}

function localMmToScreen(localPt, tf) {
  const sx = localPt.x * tf.pxPerMm * tf.flip;
  const sy = localPt.y * tf.pxPerMm;
  const cos = Math.cos(tf.totalAngleRad);
  const sin = Math.sin(tf.totalAngleRad);
  return {
    x: tf.origin.x + sx * cos - sy * sin,
    y: tf.origin.y + sx * sin + sy * cos
  };
}

export class ArthroplastyManager {
  constructor(stageEl, callbacks = {}) {
    this.stageEl = stageEl;
    this.onChange = callbacks.onChange || (() => {});
    this.onStatus = callbacks.onStatus || (() => {});

    this.prostheses = [];
    this.nextId = 1;
    this.selectedId = null;
    this.hoveredId = null;
    this.hoverZone = null; // 'body' | 'rotate' | null
    this.dragState = null;

    this.toolbar = new ArthroplastyToolbar(stageEl, {
      onPatch: (patch) => this._patchSelected(patch),
      onDelete: () => this.deleteSelected(),
      onUnlockChange: () => {
        this.onStatus('Acceso Pro (Artroplastia) activado localmente.');
      }
    });
  }

  getCount() {
    return this.prostheses.length;
  }

  getSelected() {
    return this.prostheses.find((p) => p.id === this.selectedId) || null;
  }

  isDragging() {
    return Boolean(this.dragState);
  }

  isProModalOpen() {
    return this.toolbar.isProModalOpen();
  }

  closeProModal() {
    this.toolbar.closeProModal();
  }

  /**
   * Inserta una prótesis en el centro visible del lienzo (verifica compuerta Pro).
   */
  addProsthesis(type, engine, calibration, opts = {}) {
    const spec = getSpec(type);
    if (!spec) return null;

    if (!isArthroplastyProUnlocked()) {
      this.toolbar.openProModal(() => {
        this.addProsthesis(type, engine, calibration, opts);
      });
      return null;
    }

    const rect = engine.canvas?.getBoundingClientRect?.() || { width: 600, height: 500 };
    const centerImg =
      typeof engine.screenToImage === 'function'
        ? engine.screenToImage(rect.width / 2, rect.height / 2)
        : { x: (engine.image?.width || 800) / 2, y: (engine.image?.height || 800) / 2 };

    const item = {
      id: this.nextId++,
      type,
      x: centerImg.x,
      y: centerImg.y,
      angleRad: 0,
      flipped: 1,
      sizeScale: 1.0,
      opacity: typeof opts.defaultOpacity === 'number' ? opts.defaultOpacity : 0.85,
      ...spec.defaults
    };

    this.prostheses.push(item);
    this.selectedId = item.id;
    this.toolbar.sync(item);

    const calNote = calibration?.isCalibrated()
      ? 'Escala real en mm activa.'
      : 'Sin calibrar (use "Escala" para tamaño real en mm).';
    this.onStatus(`${spec.name} insertada. Arrastre para posicionar o use el punto distal para rotar. ${calNote}`);
    this.onChange();
    return item;
  }

  _patchSelected(patch) {
    const item = this.getSelected();
    if (!item) return;
    Object.assign(item, patch);
    this.toolbar.sync(item);
    this.onChange();
  }

  deleteSelected() {
    if (this.selectedId === null) return;
    this.prostheses = this.prostheses.filter((p) => p.id !== this.selectedId);
    this.selectedId = null;
    this.hoveredId = null;
    this.hoverZone = null;
    this.toolbar.hide();
    this.onStatus('Prótesis eliminada.');
    this.onChange();
  }

  deselect() {
    if (this.selectedId === null) return false;
    this.selectedId = null;
    this.toolbar.hide();
    return true;
  }

  clearAll() {
    this.prostheses = [];
    this.selectedId = null;
    this.hoveredId = null;
    this.hoverZone = null;
    this.dragState = null;
    this.toolbar.hide();
  }

  /* ============================================================
     HIT-TESTING, ARRASTRE Y ROTACIÓN
     ============================================================ */

  _hitTest(screenPt, engine, calibration, pointerType = 'mouse') {
    const handleRad = pointerType === 'touch' ? 24 : 13;
    const padMm = pointerType === 'touch' ? 10 : 5;

    // 1. Priorizar manejador de rotación de la prótesis seleccionada
    const sel = this.getSelected();
    if (sel) {
      const tf = getHipScreenTransform(engine, calibration, sel);
      const bounds = getBoundsMm(sel);
      const hScr = localMmToScreen(bounds.handleLocalPt, tf);
      if (Math.hypot(screenPt.x - hScr.x, screenPt.y - hScr.y) <= handleRad) {
        return { item: sel, zone: 'rotate' };
      }
    }

    // 2. Probar cuerpos de arriba hacia abajo (última insertada primero)
    for (let i = this.prostheses.length - 1; i >= 0; i--) {
      const item = this.prostheses[i];
      const tf = getHipScreenTransform(engine, calibration, item);
      const loc = screenToLocalMm(screenPt, tf);
      const b = getBoundsMm(item);

      if (
        loc.x >= b.minX - padMm &&
        loc.x <= b.maxX + padMm &&
        loc.y >= b.minY - padMm &&
        loc.y <= b.maxY + padMm
      ) {
        return { item, zone: 'body' };
      }
    }
    return null;
  }

  tryStartDrag(screenPt, imgPt, engine, calibration, pointerType = 'mouse') {
    const hit = this._hitTest(screenPt, engine, calibration, pointerType);
    if (!hit) return false;

    const { item, zone } = hit;
    this.selectedId = item.id;
    this.toolbar.sync(item);

    if (zone === 'rotate') {
      this.dragState = {
        mode: 'rotate',
        itemId: item.id,
        startMouseAngle: Math.atan2(imgPt.y - item.y, imgPt.x - item.x),
        startItemAngle: item.angleRad || 0,
        moved: false
      };
    } else {
      this.dragState = {
        mode: 'move',
        itemId: item.id,
        offsetX: imgPt.x - item.x,
        offsetY: imgPt.y - item.y,
        moved: false
      };
    }
    return true;
  }

  updateDrag(imgPt) {
    if (!this.dragState) return false;
    const item = this.prostheses.find((p) => p.id === this.dragState.itemId);
    if (!item) return false;

    if (this.dragState.mode === 'rotate') {
      const curAngle = Math.atan2(imgPt.y - item.y, imgPt.x - item.x);
      item.angleRad = this.dragState.startItemAngle + (curAngle - this.dragState.startMouseAngle);
    } else {
      item.x = imgPt.x - this.dragState.offsetX;
      item.y = imgPt.y - this.dragState.offsetY;
    }
    this.dragState.moved = true;
    return true;
  }

  endDrag() {
    if (!this.dragState) return { moved: false };
    const moved = Boolean(this.dragState.moved);
    this.dragState = null;
    if (moved) this.onChange();
    return { moved };
  }

  updateHover(screenPt, engine, calibration, pointerType = 'mouse') {
    const hit = this._hitTest(screenPt, engine, calibration, pointerType);
    const nextId = hit ? hit.item.id : null;
    const nextZone = hit ? hit.zone : null;
    const changed = nextId !== this.hoveredId || nextZone !== this.hoverZone;
    this.hoveredId = nextId;
    this.hoverZone = nextZone;
    return changed;
  }

  getCursor() {
    if (this.dragState?.mode === 'rotate') return 'grabbing';
    if (this.dragState?.mode === 'move') return 'grabbing';
    if (this.hoverZone === 'rotate') return 'alias';
    if (this.hoverZone === 'body') return 'move';
    return null;
  }

  /* ============================================================
     RENDERIZADO Y SERIALIZACIÓN (.TRAUMA / PERFILES / PEDIDOS)
     ============================================================ */

  draw(ctx, engine, calibration) {
    this.prostheses.forEach((item) => {
      const opts = {
        isSelected: item.id === this.selectedId,
        isHovered: item.id === this.hoveredId
      };
      if (isHipType(item.type)) {
        drawHipProsthesis(ctx, engine, calibration, item, opts);
      } else {
        drawKneeShoulderProsthesis(ctx, engine, calibration, item, opts);
      }
    });
  }

  exportData() {
    return this.prostheses.map((p) => ({ ...p }));
  }

  importData(list = []) {
    this.clearAll();
    let maxId = 0;
    (list || []).forEach((saved) => {
      if (!saved || !getSpec(saved.type)) return;
      const id = saved.id || this.nextId++;
      if (id > maxId) maxId = id;
      this.prostheses.push({ ...saved, id });
    });
    this.nextId = Math.max(this.nextId, maxId + 1);
  }

  getClinicalSummaryList() {
    return this.prostheses.map((item) =>
      isHipType(item.type)
        ? describeHipProsthesis(item)
        : describeKneeShoulderProsthesis(item)
    );
  }
}
