/**
 * TraumaPlan Pro — Motor Interactivo de Artroplastia (arthroplastyEngine.js)
 * Gestiona inserción, arrastre, rotación, copa/tibia/glenoide independientes,
 * tornillos orientables en mm, color libre y serialización (.trauma / Deshacer).
 */

import {
  HIP_SYSTEMS,
  computeHipGeometryMm,
  describeHipProsthesis,
  createDefaultCupScrews
} from './hipProsthesisCatalog.js';
import {
  drawHipProsthesis,
  getHipScreenTransform,
  getHipHandlesLocalMm,
  getHipLocalBoundsMm
} from './hipRenderer.js';
import {
  KNEE_SHOULDER_SYSTEMS,
  drawKneeShoulderProsthesis,
  getKneeShoulderHandlesLocalMm,
  getKneeShoulderLocalBoundsMm,
  describeKneeShoulderProsthesis
} from './kneeShoulderRenderer.js';
import {
  ArthroplastyToolbar,
  isArthroplastyProUnlocked
} from './arthroplastyToolbar.js';

const FALLBACK_PX_PER_MM = 4.0;

function isHipType(type) {
  return Boolean(HIP_SYSTEMS[type]);
}

function getSpec(type) {
  return HIP_SYSTEMS[type] || KNEE_SHOULDER_SYSTEMS[type] || null;
}

function getBoundsMm(item) {
  return isHipType(item.type)
    ? getHipLocalBoundsMm(item)
    : getKneeShoulderLocalBoundsMm(item);
}

function getHandlesMm(item) {
  return isHipType(item.type)
    ? getHipHandlesLocalMm(item)
    : getKneeShoulderHandlesLocalMm(item);
}

function normalizeDeg(deg) {
  let d = ((deg + 180) % 360 + 360) % 360 - 180;
  return Math.round(d * 10) / 10;
}

function cloneItem(item) {
  return {
    ...item,
    cupScrewsList: Array.isArray(item.cupScrewsList)
      ? item.cupScrewsList.map((s) => ({ ...s }))
      : [],
    secScrewsList: Array.isArray(item.secScrewsList)
      ? item.secScrewsList.map((s) => ({ ...s }))
      : []
  };
}

function screenToLocalMm(screenPt, tf) {
  const dx = screenPt.x - tf.origin.x;
  const dy = screenPt.y - tf.origin.y;
  const cos = Math.cos(-tf.totalAngleRad);
  const sin = Math.sin(-tf.totalAngleRad);
  const rx = dx * cos - dy * sin;
  const ry = dx * sin + dy * cos;
  return { x: (rx * tf.flip) / tf.pxPerMm, y: ry / tf.pxPerMm };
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

function imgToLocalMm(imgPt, item, imgPxPerMm) {
  const dx = imgPt.x - item.x;
  const dy = imgPt.y - item.y;
  const ang = -(item.angleRad || 0);
  const rx = dx * Math.cos(ang) - dy * Math.sin(ang);
  const ry = dx * Math.sin(ang) + dy * Math.cos(ang);
  const flip = item.flipped === -1 ? -1 : 1;
  return { x: (rx * flip) / imgPxPerMm, y: ry / imgPxPerMm };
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
    this.hoverZone = null;
    this.dragState = null;

    this.toolbar = new ArthroplastyToolbar(stageEl, {
      onPatch: (patch, opts) => this._patchSelected(patch, opts),
      onDelete: () => this.deleteSelected(),
      onUnlockChange: () => {
        this.onStatus('Acceso Pro (Artroplastia) activado localmente.');
      }
    });
  }

  getCount() { return this.prostheses.length; }
  getSelected() { return this.prostheses.find((p) => p.id === this.selectedId) || null; }
  isDragging() { return Boolean(this.dragState); }
  isProModalOpen() { return this.toolbar.isProModalOpen(); }
  closeProModal() { this.toolbar.closeProModal(); }

  addProsthesis(type, engine, calibration, opts = {}) {
    const spec = getSpec(type);
    if (!spec) return null;

    if (!isArthroplastyProUnlocked()) {
      this.toolbar.openProModal(() => this.addProsthesis(type, engine, calibration, opts));
      return null;
    }

    const rect = engine.canvas?.getBoundingClientRect?.() || { width: 600, height: 500 };
    const centerImg =
      typeof engine.screenToImage === 'function'
        ? engine.screenToImage(rect.width / 2, rect.height / 2)
        : { x: (engine.image?.width || 800) / 2, y: (engine.image?.height || 800) / 2 };

    const item = cloneItem({
      id: this.nextId++,
      type,
      x: centerImg.x,
      y: centerImg.y,
      angleRad: 0,
      flipped: 1,
      opacity: typeof opts.defaultOpacity === 'number' ? opts.defaultOpacity : 0.85,
      ...spec.defaults
    });

    this.prostheses.push(item);
    this.selectedId = item.id;
    this.toolbar.sync(item);

    const calNote = calibration?.isCalibrated()
      ? 'Escala real en mm activa.'
      : 'Use "Escala", "Grosor" y "Largo" en la barra inferior o calibre en mm.';
    this.onStatus(
      `${spec.name} insertada. Nodo verde: mover copa/tibia/glenoide · Nodos amarillos: rotar y orientar tornillos. ${calNote}`
    );
    this.onChange();
    return item;
  }

  _patchSelected(patch, opts = {}) {
    const item = this.getSelected();
    if (!item) return;
    Object.assign(item, patch);
    if (!opts.silentSync) this.toolbar.sync(item);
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
     HIT-TESTING, ARRASTRE, COPA INDEPENDIENTE Y TORNILLOS
     ============================================================ */

  _hitTest(screenPt, engine, calibration, pointerType = 'mouse') {
    const rad = pointerType === 'touch' ? 24 : 13;
    const padMm = pointerType === 'touch' ? 10 : 5;
    const near = (pt, tf) => {
      if (!pt) return false;
      const scr = localMmToScreen(pt, tf);
      return Math.hypot(screenPt.x - scr.x, screenPt.y - scr.y) <= rad;
    };

    // 1. Priorizar nodos de control de la prótesis seleccionada
    const sel = this.getSelected();
    if (sel) {
      const tf = getHipScreenTransform(engine, calibration, sel);
      const h = getHandlesMm(sel);
      const hip = isHipType(sel.type);

      for (const sc of h.screws || []) {
        if (near(sc, tf)) {
          return { item: sel, zone: hip ? 'hipScrew' : 'shoulderScrew', screwIndex: sc.index };
        }
      }
      if (hip) {
        if (near(h.cupRotate, tf)) return { item: sel, zone: 'cupRotate' };
        if (near(h.cupMove, tf)) return { item: sel, zone: 'cupMove' };
      } else {
        if (near(h.secRotate, tf)) return { item: sel, zone: 'secRotate' };
        if (near(h.secMove, tf)) return { item: sel, zone: 'secMove' };
      }
      if (near(h.stemRotate, tf)) return { item: sel, zone: 'rotate' };
    }

    // 2. Probar cuerpos de arriba hacia abajo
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

    const { item, zone, screwIndex } = hit;
    this.selectedId = item.id;
    this.toolbar.sync(item);

    const basePxPerMm = calibration?.isCalibrated() ? calibration.pixelsPerMm : FALLBACK_PX_PER_MM;
    const imgPxPerMm = basePxPerMm * (item.sizeScale || 1.0);
    const loc = imgToLocalMm(imgPt, item, imgPxPerMm);

    if (zone === 'rotate') {
      this.dragState = {
        mode: 'rotate',
        itemId: item.id,
        startMouseAngle: Math.atan2(imgPt.y - item.y, imgPt.x - item.x),
        startItemAngle: item.angleRad || 0,
        moved: false
      };
    } else if (zone === 'cupMove') {
      this.dragState = {
        mode: 'cupMove',
        itemId: item.id,
        imgPxPerMm,
        offsetX: loc.x - (item.cupDx || 0),
        offsetY: loc.y - (item.cupDy || 0),
        moved: false
      };
    } else if (zone === 'cupRotate') {
      this.dragState = { mode: 'cupRotate', itemId: item.id, imgPxPerMm, moved: false };
    } else if (zone === 'hipScrew') {
      this.dragState = { mode: 'hipScrew', itemId: item.id, imgPxPerMm, screwIndex, moved: false };
    } else if (zone === 'secMove') {
      this.dragState = {
        mode: 'secMove',
        itemId: item.id,
        imgPxPerMm,
        offsetX: loc.x - (item.secDx || 0),
        offsetY: loc.y - (item.secDy || 0),
        moved: false
      };
    } else if (zone === 'secRotate') {
      const pivot = getHandlesMm(item).secMove || { x: 0, y: 0 };
      this.dragState = {
        mode: 'secRotate',
        itemId: item.id,
        imgPxPerMm,
        pivot,
        startAngle: Math.atan2(loc.y - pivot.y, loc.x - pivot.x),
        startDeg: Number(item.secAngleDeg || 0),
        moved: false
      };
    } else if (zone === 'shoulderScrew') {
      this.dragState = { mode: 'shoulderScrew', itemId: item.id, imgPxPerMm, screwIndex, moved: false };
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
    const d = this.dragState;
    const item = this.prostheses.find((p) => p.id === d.itemId);
    if (!item) return false;

    if (d.mode === 'move') {
      item.x = imgPt.x - d.offsetX;
      item.y = imgPt.y - d.offsetY;
    } else if (d.mode === 'rotate') {
      const cur = Math.atan2(imgPt.y - item.y, imgPt.x - item.x);
      item.angleRad = d.startItemAngle + (cur - d.startMouseAngle);
    } else {
      const loc = imgToLocalMm(imgPt, item, d.imgPxPerMm);
      if (d.mode === 'cupMove') {
        item.cupDx = loc.x - d.offsetX;
        item.cupDy = loc.y - d.offsetY;
      } else if (d.mode === 'cupRotate') {
        const a = Math.atan2(loc.y - (item.cupDy || 0), loc.x - (item.cupDx || 0));
        item.cupInclinationDeg = normalizeDeg(((a - Math.PI) * 180) / Math.PI);
        this.toolbar.updateLiveReadouts(item);
      } else if (d.mode === 'hipScrew') {
        const sc = item.cupScrewsList?.[d.screwIndex];
        if (!sc) return false;
        const geo = computeHipGeometryMm(item);
        const rBase = Math.max(2, geo.cupOuterDiameterMm / 2 - 1.5);
        const dx = loc.x - (item.cupDx || 0);
        const dy = loc.y - (item.cupDy || 0);
        sc.angleDeg = normalizeDeg((Math.atan2(dy, dx) * 180) / Math.PI);
        sc.lengthMm = Math.round(Math.max(8, Math.min(75, Math.hypot(dx, dy) - rBase)));
      } else if (d.mode === 'secMove') {
        item.secDx = loc.x - d.offsetX;
        item.secDy = loc.y - d.offsetY;
      } else if (d.mode === 'secRotate') {
        const cur = Math.atan2(loc.y - d.pivot.y, loc.x - d.pivot.x);
        const deltaDeg = ((cur - d.startAngle) * 180) / Math.PI;
        item.secAngleDeg = normalizeDeg(d.startDeg + deltaDeg);
      } else if (d.mode === 'shoulderScrew') {
        const sc = item.secScrewsList?.[d.screwIndex];
        if (!sc) return false;
        const secDeg = Number(item.secAngleDeg || 0);
        const secRad = (secDeg * Math.PI) / 180;
        const bx = (item.secDx || 0) + Math.cos(secRad) * 4.5;
        const by = (item.secDy || 0) + Math.sin(secRad) * 4.5;
        const dx = loc.x - bx;
        const dy = loc.y - by;
        sc.angleDeg = normalizeDeg((Math.atan2(dy, dx) * 180) / Math.PI - secDeg);
        sc.lengthMm = Math.round(Math.max(10, Math.min(60, Math.hypot(dx, dy))));
      }
    }

    d.moved = true;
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
    if (this.dragState) return 'grabbing';
    if (this.hoverZone === 'hipScrew' || this.hoverZone === 'shoulderScrew') return 'crosshair';
    if (this.hoverZone === 'rotate' || this.hoverZone === 'cupRotate' || this.hoverZone === 'secRotate') return 'alias';
    if (this.hoverZone === 'cupMove' || this.hoverZone === 'secMove' || this.hoverZone === 'body') return 'move';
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
      if (isHipType(item.type)) drawHipProsthesis(ctx, engine, calibration, item, opts);
      else drawKneeShoulderProsthesis(ctx, engine, calibration, item, opts);
    });
  }

  exportData() {
    return this.prostheses.map((p) => cloneItem(p));
  }

  importData(list = []) {
    this.clearAll();
    let maxId = 0;
    (list || []).forEach((saved) => {
      const spec = getSpec(saved?.type);
      if (!spec) return;
      const id = saved.id || this.nextId++;
      if (id > maxId) maxId = id;

      const merged = cloneItem({ ...spec.defaults, ...saved, id });
      // Compatibilidad con estudios previos que usaban el booleano cupScrews
      if (isHipType(merged.type) && !Array.isArray(saved.cupScrewsList)) {
        if (saved.cupScrews === false) merged.cupScrewsList = [];
        else if (saved.cupScrews === true && merged.cupScrewsList.length === 0) {
          merged.cupScrewsList = createDefaultCupScrews(merged.type === 'hip_revision' ? 3 : 2);
        }
      }
      this.prostheses.push(merged);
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
