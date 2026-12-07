/**
 * TraumaPlan Pro — Motor Interactivo de Artroplastia (arthroplastyEngine.js)
 * Gestiona inserción con escala proporcional, detección exacta sobre silueta
 * (incluso con copa/tibia/glenoide desplazadas), arrastre, rotación, duplicado,
 * tirador directo de tamaño (⤢), lecturas flotantes en vivo (inclinación acetabular,
 * longitud de tornillos en mm/cm y %) y serialización (.trauma / Deshacer).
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
const MIN_SIZE_SCALE = 0.25;
const MAX_SIZE_SCALE = 3.0;

const clamp = (val, min, max) => Math.max(min, Math.min(max, val));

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

function drawPillRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function drawHudPill(ctx, x, y, text, borderColor = '#38bdf8', textColor = '#e0f2fe') {
  ctx.save();
  ctx.font = '800 11px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  const bw = ctx.measureText(text).width + 12;
  const bh = 18;
  const px = x + 14;
  const py = y - bh / 2;
  drawPillRect(ctx, px, py, bw, bh, 5);
  ctx.fillStyle = 'rgba(9, 13, 20, 0.92)';
  ctx.fill();
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 1.25;
  ctx.stroke();
  ctx.fillStyle = textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, px + bw / 2, py + bh / 2 + 0.5);
  ctx.restore();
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
    this.lastEngine = null;
    this.lastCalibration = null;

    this._hitCanvas = null;
    this._hitCtx = null;

    this.toolbar = new ArthroplastyToolbar(stageEl, {
      onPatch: (patch, opts) => this._patchSelected(patch, opts),
      onDelete: () => this.deleteSelected(),
      onDuplicate: () => this.duplicateSelected(),
      getCalibration: () => this.lastCalibration,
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

  _formatLenMm(mmVal) {
    if (this.lastCalibration?.unit === 'cm') return `${(mmVal / 10).toFixed(1)} cm`;
    return `${Math.round(mmVal)} mm`;
  }

  addProsthesis(type, engine, calibration, opts = {}) {
    this.lastEngine = engine;
    this.lastCalibration = calibration;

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
      sizeScale: 1.0,
      opacity: typeof opts.defaultOpacity === 'number' ? opts.defaultOpacity : 0.85,
      ...spec.defaults
    });

    // Si la Rx aún no está calibrada en mm, ajustar la escala inicial para que no tape toda la pantalla
    if (!calibration?.isCalibrated()) {
      const tf1 = getHipScreenTransform(engine, calibration, item);
      const b = getBoundsMm(item);
      const hScr = Math.max(40, b.maxY - b.minY) * tf1.pxPerMm;
      const wScr = Math.max(30, b.maxX - b.minX) * tf1.pxPerMm;
      const targetH = Math.max(150, rect.height * 0.42);
      const targetW = Math.max(120, rect.width * 0.42);
      const fitScale = Math.min(targetH / hScr, targetW / wScr);
      if (Number.isFinite(fitScale) && (fitScale < 0.85 || fitScale > 1.4)) {
        item.sizeScale = clamp(Math.round(fitScale * 20) / 20, MIN_SIZE_SCALE, 2.2);
      }
    }

    this.prostheses.push(item);
    this.selectedId = item.id;
    this.toolbar.sync(item);

    const calNote = calibration?.isCalibrated()
      ? 'Escala real en mm activa.'
      : 'Arrastre ⤢ para ajustar tamaño o calibre la Rx en mm.';
    this.onStatus(
      `${spec.name} insertada. Nodo verde: mover copa/tibia/glenoide · ↻ rotar · ⤢ tamaño. ${calNote}`
    );
    this.onChange();
    return item;
  }

  duplicateSelected() {
    const src = this.getSelected();
    if (!src) return null;
    const basePxPerMm =
      this.lastCalibration?.isCalibrated?.() && this.lastCalibration.pixelsPerMm > 0
        ? this.lastCalibration.pixelsPerMm
        : FALLBACK_PX_PER_MM;
    const offsetPx = 18 * basePxPerMm * (src.sizeScale || 1.0);

    const copy = cloneItem({
      ...src,
      id: this.nextId++,
      x: src.x + offsetPx,
      y: src.y + offsetPx
    });
    this.prostheses.push(copy);
    this.selectedId = copy.id;
    this.toolbar.sync(copy);
    this.onStatus('Prótesis duplicada.');
    this.onChange();
    return copy;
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
     TIRADOR DIRECTO DE ESCALA (⤢) Y DETECCIÓN EXACTA DE SILUETA
     ============================================================ */

  _getScaleHandleLocalMm(item, tf) {
    const b = getBoundsMm(item);
    const h = getHandlesMm(item);
    const cx = (b.minX + b.maxX) / 2;
    const midY = (b.minY + b.maxY) / 2;
    const extraMm = 26 / Math.max(0.1, tf.pxPerMm);

    // Ubicar ⤢ en el extremo opuesto al tirador de rotación (↻) para que nunca se encimen
    const rotIsBottom = h.stemRotate && h.stemRotate.y > midY;
    if (rotIsBottom) {
      return {
        anchor: { x: cx, y: b.minY },
        handle: { x: cx, y: b.minY - extraMm }
      };
    }
    return {
      anchor: { x: cx, y: b.maxY },
      handle: { x: cx, y: b.maxY + extraMm }
    };
  }

  _hitTestSilhouette(item, screenPt, engine, calibration, pointerType) {
    const radius = pointerType === 'touch' ? 14 : 7;
    const size = radius * 2 + 1;

    if (!this._hitCanvas) {
      this._hitCanvas = document.createElement('canvas');
      this._hitCtx = this._hitCanvas.getContext('2d', { willReadFrequently: true });
    }
    const hc = this._hitCanvas;
    const hctx = this._hitCtx;
    if (!hctx) return true;

    if (hc.width !== size || hc.height !== size) {
      hc.width = size;
      hc.height = size;
    }

    try {
      hctx.setTransform(1, 0, 0, 1, 0, 0);
      hctx.clearRect(0, 0, size, size);
      hctx.save();
      hctx.translate(radius - screenPt.x, radius - screenPt.y);

      const hitItem = { ...item, opacity: 1.0 };
      const opts = { isSelected: false, isHovered: false };
      if (isHipType(item.type)) {
        drawHipProsthesis(hctx, engine, calibration, hitItem, opts);
      } else {
        drawKneeShoulderProsthesis(hctx, engine, calibration, hitItem, opts);
      }
      hctx.restore();

      const data = hctx.getImageData(0, 0, size, size).data;
      for (let i = 3; i < data.length; i += 4) {
        if (data[i] > 10) return true;
      }
      return false;
    } catch (_) {
      return true;
    }
  }

  /* ============================================================
     HIT-TESTING, ARRASTRE, COPA INDEPENDIENTE Y TORNILLOS
     ============================================================ */

  _hitTest(screenPt, engine, calibration, pointerType = 'mouse') {
    const rad = pointerType === 'touch' ? 26 : 15;
    const padMm = pointerType === 'touch' ? 12 : 6;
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

      const scaleH = this._getScaleHandleLocalMm(sel, tf);
      if (near(scaleH.handle, tf)) return { item: sel, zone: 'scale' };
    }

    // 2. Probar cuerpos reales de arriba hacia abajo (envolvente segura + verificación exacta de silueta)
    for (let i = this.prostheses.length - 1; i >= 0; i--) {
      const item = this.prostheses[i];
      const tf = getHipScreenTransform(engine, calibration, item);
      const loc = screenToLocalMm(screenPt, tf);
      const b = getBoundsMm(item);

      // Expandir el filtro rápido con cualquier desplazamiento independiente de copa/tibia/glenoide
      const extraX = Math.max(Math.abs(item.cupDx || 0), Math.abs(item.secDx || 0)) + 20;
      const extraY = Math.max(Math.abs(item.cupDy || 0), Math.abs(item.secDy || 0)) + 20;

      if (
        loc.x >= b.minX - padMm - extraX &&
        loc.x <= b.maxX + padMm + extraX &&
        loc.y >= b.minY - padMm - extraY &&
        loc.y <= b.maxY + padMm + extraY
      ) {
        if (this._hitTestSilhouette(item, screenPt, engine, calibration, pointerType)) {
          return { item, zone: 'body' };
        }
      }
    }
    return null;
  }

  tryStartDrag(screenPt, imgPt, engine, calibration, pointerType = 'mouse') {
    this.lastEngine = engine;
    this.lastCalibration = calibration;

    const hit = this._hitTest(screenPt, engine, calibration, pointerType);
    if (!hit) {
      if (this.selectedId !== null) {
        this.deselect();
        this.onChange();
      }
      return false;
    }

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
    } else if (zone === 'scale') {
      this.dragState = {
        mode: 'scale',
        itemId: item.id,
        startDist: Math.max(12, Math.hypot(imgPt.x - item.x, imgPt.y - item.y)),
        initialSizeScale: clamp(item.sizeScale || 1.0, MIN_SIZE_SCALE, MAX_SIZE_SCALE),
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
      this.toolbar.updateLiveReadouts(item);
    } else if (d.mode === 'scale') {
      const curDist = Math.max(6, Math.hypot(imgPt.x - item.x, imgPt.y - item.y));
      const ratio = curDist / Math.max(12, d.startDist);
      item.sizeScale = clamp(
        Math.round(d.initialSizeScale * ratio * 100) / 100,
        MIN_SIZE_SCALE,
        MAX_SIZE_SCALE
      );
      this.toolbar.updateLiveReadouts(item);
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
    const { moved, mode, itemId } = this.dragState;
    this.dragState = null;
    if (moved) {
      if (mode === 'scale' || mode === 'rotate' || mode === 'cupRotate') {
        const item = this.prostheses.find((p) => p.id === itemId);
        if (item) this.toolbar.sync(item);
      }
      this.onChange();
    }
    return { moved: Boolean(moved) };
  }

  updateHover(screenPt, engine, calibration, pointerType = 'mouse') {
    this.lastEngine = engine;
    this.lastCalibration = calibration;
    const hit = this._hitTest(screenPt, engine, calibration, pointerType);
    const nextId = hit ? hit.item.id : null;
    const nextZone = hit ? hit.zone : null;
    const changed = nextId !== this.hoveredId || nextZone !== this.hoverZone;
    this.hoveredId = nextId;
    this.hoverZone = nextZone;
    return changed;
  }

  getCursor() {
    if (this.dragState) {
      return this.dragState.mode === 'scale' ? 'nwse-resize' : 'grabbing';
    }
    if (this.hoverZone === 'scale') return 'nwse-resize';
    if (this.hoverZone === 'hipScrew' || this.hoverZone === 'shoulderScrew') return 'crosshair';
    if (this.hoverZone === 'rotate' || this.hoverZone === 'cupRotate' || this.hoverZone === 'secRotate') return 'alias';
    if (this.hoverZone === 'cupMove' || this.hoverZone === 'secMove' || this.hoverZone === 'body') return 'move';
    return null;
  }

  /* ============================================================
     RENDERIZADO, LECTURAS EN VIVO Y SERIALIZACIÓN
     ============================================================ */

  _drawActiveDragHud(ctx, engine, calibration, item) {
    if (!this.dragState || this.dragState.itemId !== item.id) return;
    const d = this.dragState;
    const tf = getHipScreenTransform(engine, calibration, item);
    const h = getHandlesMm(item);

    if (d.mode === 'cupRotate' && h.cupRotate) {
      const scr = localMmToScreen(h.cupRotate, tf);
      const inc = Math.round(item.cupInclinationDeg ?? 45);
      const inSafeZone = Math.abs(inc) >= 35 && Math.abs(inc) <= 50;
      drawHudPill(ctx, scr.x, scr.y, `${inc}°`, inSafeZone ? '#10b981' : '#fbbf24', inSafeZone ? '#6ee7b7' : '#fde68a');
    } else if (d.mode === 'rotate' && h.stemRotate) {
      const scr = localMmToScreen(h.stemRotate, tf);
      const deg = Math.round(((item.angleRad || 0) * 180) / Math.PI);
      drawHudPill(ctx, scr.x, scr.y, `${deg}°`, '#fbbf24', '#fde68a');
    } else if (d.mode === 'secRotate' && h.secRotate) {
      const scr = localMmToScreen(h.secRotate, tf);
      const deg = Math.round(item.secAngleDeg || 0);
      drawHudPill(ctx, scr.x, scr.y, `${deg > 0 ? '+' : ''}${deg}°`, '#fbbf24', '#fde68a');
    } else if ((d.mode === 'hipScrew' || d.mode === 'shoulderScrew') && Array.isArray(h.screws)) {
      const scHandle = h.screws.find((s) => s.index === d.screwIndex);
      const scList = d.mode === 'hipScrew' ? item.cupScrewsList : item.secScrewsList;
      const scData = scList?.[d.screwIndex];
      if (scHandle && scData) {
        const scr = localMmToScreen(scHandle, tf);
        drawHudPill(ctx, scr.x, scr.y, this._formatLenMm((scData.lengthMm || 25) * (item.sizeScale || 1)), '#00e5ff', '#7dd3fc');
      }
    }
  }

  _drawScaleHandle(ctx, engine, calibration, item) {
    const tf = getHipScreenTransform(engine, calibration, item);
    const { anchor, handle } = this._getScaleHandleLocalMm(item, tf);
    const anchorScr = localMmToScreen(anchor, tf);
    const handleScr = localMmToScreen(handle, tf);

    const isDraggingThis =
      this.dragState && this.dragState.mode === 'scale' && this.dragState.itemId === item.id;
    const isActive = isDraggingThis || (this.hoveredId === item.id && this.hoverZone === 'scale');

    ctx.save();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(anchorScr.x, anchorScr.y);
    ctx.lineTo(handleScr.x, handleScr.y);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = isActive ? '#7dd3fc' : '#0ea5e9';
    ctx.strokeStyle = '#031521';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(handleScr.x, handleScr.y, isActive ? 11.5 : 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#031521';
    ctx.font = '800 12px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('⤢', handleScr.x, handleScr.y + 0.5);

    if (isDraggingThis) {
      drawHudPill(ctx, handleScr.x, handleScr.y, `${Math.round((item.sizeScale || 1) * 100)}%`, '#38bdf8', '#e0f2fe');
    }
    ctx.restore();
  }

  draw(ctx, engine, calibration) {
    this.lastEngine = engine;
    this.lastCalibration = calibration;
    this.prostheses.forEach((item) => {
      const opts = {
        isSelected: item.id === this.selectedId,
        isHovered: item.id === this.hoveredId
      };
      if (isHipType(item.type)) drawHipProsthesis(ctx, engine, calibration, item, opts);
      else drawKneeShoulderProsthesis(ctx, engine, calibration, item, opts);

      if (opts.isSelected) {
        this._drawScaleHandle(ctx, engine, calibration, item);
        this._drawActiveDragHud(ctx, engine, calibration, item);
      }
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
