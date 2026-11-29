/**
 * TraumaPlan — Gestor de Proyecciones AP / Lateral y Pantalla Dividida (dualViewManager.js)
 * Administra de forma independiente las proyecciones AP y Lateral para Pre-Op y Post-Op,
 * y renderiza un panel de referencia interactivo (zoom/pan independiente) en modo Pantalla Dividida.
 */

const DUAL_STYLES = `
  .tp-stage-shell {
    position: relative;
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: row;
    overflow: hidden;
    background: #06090f;
  }

  .tp-stage-shell > .canvas-stage {
    flex: 1 1 auto;
    min-width: 0;
    min-height: 0;
  }

  .tp-dual-ref-pane {
    display: none;
    position: relative;
    flex: 0 0 46%;
    min-width: 260px;
    min-height: 0;
    background: #070b12;
    border-left: 2px solid #1e324d;
    flex-direction: column;
    overflow: hidden;
    user-select: none;
    touch-action: none;
  }

  .tp-stage-shell.split-active .tp-dual-ref-pane {
    display: flex;
  }

  .tp-dual-ref-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    padding: 6px 10px;
    background: #0c1422;
    border-bottom: 1px solid #1e2d45;
    flex-shrink: 0;
    z-index: 4;
  }

  .tp-dual-ref-title {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 11.5px;
    font-weight: 800;
    color: #7dd3fc;
    min-width: 0;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .tp-dual-ref-badge {
    display: inline-block;
    padding: 2px 6px;
    border-radius: 999px;
    font-size: 10px;
    font-weight: 800;
    background: rgba(56, 189, 248, 0.16);
    border: 1px solid rgba(56, 189, 248, 0.4);
    color: #bae6fd;
  }

  .tp-dual-ref-actions {
    display: flex;
    align-items: center;
    gap: 4px;
    flex-shrink: 0;
  }

  .tp-dual-btn {
    border: 1px solid #2b3f5e;
    background: #131e30;
    color: #e2e8f0;
    border-radius: 6px;
    padding: 4px 8px;
    font-size: 11px;
    font-weight: 700;
    cursor: pointer;
    line-height: 1.2;
  }

  .tp-dual-btn:hover {
    background: #1d2d47;
    border-color: #38bdf8;
    color: #ffffff;
  }

  .tp-dual-btn.primary {
    background: rgba(14, 165, 233, 0.18);
    border-color: rgba(56, 189, 248, 0.55);
    color: #7dd3fc;
  }

  .tp-dual-ref-viewport {
    position: relative;
    flex: 1;
    min-height: 0;
    overflow: hidden;
    background: radial-gradient(circle at center, #0c121e 0%, #05080f 100%);
  }

  .tp-dual-ref-canvas {
    width: 100%;
    height: 100%;
    display: block;
    cursor: grab;
  }

  .tp-dual-ref-canvas.dragging {
    cursor: grabbing;
  }

  .tp-dual-ref-empty {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    padding: 20px;
    gap: 10px;
    color: #94a3b8;
    background: #070b12;
  }

  .tp-dual-ref-empty.hidden {
    display: none;
  }

  .tp-dual-ref-empty h4 {
    margin: 0;
    font-size: 14px;
    font-weight: 800;
    color: #e2e8f0;
  }

  .tp-dual-ref-empty p {
    margin: 0;
    max-width: 280px;
    font-size: 12px;
    line-height: 1.45;
  }

  .tp-dual-ref-foot {
    position: absolute;
    left: 10px;
    right: 10px;
    bottom: 10px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    pointer-events: none;
    z-index: 3;
  }

  .tp-dual-ref-chip {
    pointer-events: auto;
    background: rgba(9, 13, 20, 0.85);
    border: 1px solid #263752;
    border-radius: 7px;
    padding: 4px 8px;
    font-size: 11px;
    color: #cbd5e1;
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }

  @media (max-width: 820px) {
    .tp-stage-shell.split-active {
      flex-direction: column;
    }

    .tp-dual-ref-pane {
      flex: 0 0 42%;
      min-width: 0;
      border-left: none;
      border-top: 2px solid #1e324d;
    }
  }
`;

export function projectionLabel(proj) {
  return proj === 'lat' ? 'Lateral' : 'AP';
}

export function oppositeProjection(proj) {
  return proj === 'lat' ? 'ap' : 'lat';
}

export class DualViewManager {
  constructor(shellEl, callbacks = {}) {
    this.shellEl = shellEl;
    this.onRequestEditProjection = callbacks.onRequestEditProjection || (() => {});
    this.onRequestLoadProjection = callbacks.onRequestLoadProjection || (() => {});
    this.onLayoutChange = callbacks.onLayoutChange || (() => {});

    this.activeProjection = 'ap'; // 'ap' | 'lat'
    this.splitMode = false;

    // 4 ranuras independientes: Pre-Op (AP / Lat) y Post-Op (AP / Lat)
    this.slots = {
      preop: { ap: null, lat: null },
      postop: { ap: null, lat: null }
    };

    // Estado interno del visor de referencia (zoom / pan propios)
    this.refImage = null;
    this.refImageSrc = null;
    this.refPhase = 'preop';
    this.refProj = 'lat';
    this.refMeta = null;
    this.view = {
      scale: 1,
      offsetX: 0,
      offsetY: 0,
      dragging: false,
      lastX: 0,
      lastY: 0
    };

    this._injectStyles();
    this._buildRefPane();
    this._bindEvents();
  }

  /* ============================================================
     GESTIÓN DE PROYECCIONES (AP / LATERAL POR FASE)
     ============================================================ */

  getActiveProjection() {
    return this.activeProjection;
  }

  setActiveProjection(proj) {
    this.activeProjection = proj === 'lat' ? 'lat' : 'ap';
    return this.activeProjection;
  }

  saveSlot(phase, proj, snapshot) {
    const ph = phase === 'postop' ? 'postop' : 'preop';
    const pr = proj === 'lat' ? 'lat' : 'ap';
    this.slots[ph][pr] = snapshot ? { ...snapshot } : null;
  }

  getSlot(phase, proj) {
    const ph = phase === 'postop' ? 'postop' : 'preop';
    const pr = proj === 'lat' ? 'lat' : 'ap';
    return this.slots[ph][pr] || null;
  }

  hasSlotImage(phase, proj) {
    const s = this.getSlot(phase, proj);
    return Boolean(s && (s.renderedPreviewDataUrl || s.imageDataUrl));
  }

  hasAnyInPhase(phase) {
    return this.hasSlotImage(phase, 'ap') || this.hasSlotImage(phase, 'lat');
  }

  clearSlot(phase, proj) {
    const ph = phase === 'postop' ? 'postop' : 'preop';
    const pr = proj === 'lat' ? 'lat' : 'ap';
    this.slots[ph][pr] = null;
  }

  clearPhase(phase) {
    const ph = phase === 'postop' ? 'postop' : 'preop';
    this.slots[ph] = { ap: null, lat: null };
  }

  clearAll() {
    this.slots = {
      preop: { ap: null, lat: null },
      postop: { ap: null, lat: null }
    };
    this.activeProjection = 'ap';
    this.refImage = null;
    this.refImageSrc = null;
  }

  exportPhaseProjections(phase) {
    const ph = phase === 'postop' ? 'postop' : 'preop';
    return {
      ap: this.slots[ph].ap || null,
      lat: this.slots[ph].lat || null
    };
  }

  /**
   * Restaura las proyecciones de una fase desde un archivo .trauma o Perfil.
   * Si el archivo es anterior a la versión Dual (sin .projections), lo coloca en AP.
   */
  importPhaseSnapshot(phase, snap) {
    const ph = phase === 'postop' ? 'postop' : 'preop';
    if (!snap) {
      this.slots[ph] = { ap: null, lat: null };
      return;
    }

    if (snap.projections && (snap.projections.ap || snap.projections.lat)) {
      this.slots[ph] = {
        ap: snap.projections.ap ? { ...snap.projections.ap } : null,
        lat: snap.projections.lat ? { ...snap.projections.lat } : null
      };
      return;
    }

    // Compatibilidad retroactiva: placa única se asigna a AP
    this.slots[ph] = {
      ap: snap.imageDataUrl ? { ...snap } : null,
      lat: null
    };
  }

  /* ============================================================
     PANTALLA DIVIDIDA (AP | LATERAL)
     ============================================================ */

  isSplitMode() {
    return this.splitMode;
  }

  setSplitMode(enabled, activePhase = 'preop', activeProj = this.activeProjection) {
    const next = Boolean(enabled);
    if (this.splitMode === next) {
      if (next) this.refreshReferencePane(activePhase, activeProj);
      return;
    }

    this.splitMode = next;
    if (this.shellEl) {
      this.shellEl.classList.toggle('split-active', next);
    }

    if (next) {
      this.refreshReferencePane(activePhase, activeProj);
      requestAnimationFrame(() => {
        this._resizeCanvas();
        this._fitReferenceImage();
        this.onLayoutChange(true);
      });
    } else {
      requestAnimationFrame(() => {
        this.onLayoutChange(false);
      });
    }
  }

  toggleSplitMode(activePhase = 'preop', activeProj = this.activeProjection) {
    this.setSplitMode(!this.splitMode, activePhase, activeProj);
    return this.splitMode;
  }

  /**
   * Actualiza el panel derecho con la proyección complementaria de la fase activa.
   */
  refreshReferencePane(activePhase = 'preop', activeProj = this.activeProjection) {
    this.refPhase = activePhase === 'postop' ? 'postop' : 'preop';
    this.refProj = oppositeProjection(activeProj);

    const phaseText = this.refPhase === 'postop' ? 'Post-Op' : 'Pre-Op';
    const projText = projectionLabel(this.refProj);
    const snap = this.getSlot(this.refPhase, this.refProj);

    this.el.titleText.textContent = `Referencia ${projText}`;
    this.el.phaseBadge.textContent = phaseText;
    this.el.swapBtn.textContent = `⇄ Editar ${projText}`;
    this.el.emptyTitle.textContent = `Proyección ${projText} (${phaseText})`;
    this.el.emptyLoadBtn.textContent = `Cargar Rx ${projText} (JPG / PNG / DICOM)`;

    const imgSrc = snap?.renderedPreviewDataUrl || snap?.imageDataUrl || null;
    this.refMeta = snap
      ? {
          measCount: snap.measurements?.length || 0,
          impCount: snap.implantsSummary?.length || 0,
          calibrated: Boolean(snap.calibrationData?.pixelsPerMm)
        }
      : null;

    if (!imgSrc) {
      this.refImage = null;
      this.refImageSrc = null;
      this.el.emptyState.classList.remove('hidden');
      this.el.infoChip.textContent = 'Sin imagen';
      this._renderRefCanvas();
      return;
    }

    this.el.emptyState.classList.add('hidden');
    this.el.infoChip.textContent = `${this.refMeta.measCount} med. · ${this.refMeta.impCount} imp.${this.refMeta.calibrated ? ' · Calibrada' : ''}`;

    if (imgSrc === this.refImageSrc && this.refImage) {
      this._renderRefCanvas();
      return;
    }

    this.refImageSrc = imgSrc;
    const img = new Image();
    img.onload = () => {
      if (this.refImageSrc !== imgSrc) return;
      this.refImage = img;
      this._resizeCanvas();
      this._fitReferenceImage();
    };
    img.src = imgSrc;
  }

  /* ============================================================
     CONSTRUCCIÓN DEL DOM Y EVENTOS DEL PANEL DE REFERENCIA
     ============================================================ */

  _injectStyles() {
    if (document.getElementById('tp-dual-styles')) return;
    const style = document.createElement('style');
    style.id = 'tp-dual-styles';
    style.textContent = DUAL_STYLES;
    document.head.appendChild(style);
  }

  _buildRefPane() {
    if (!this.shellEl) return;

    this.paneEl = document.createElement('aside');
    this.paneEl.id = 'dual-ref-pane';
    this.paneEl.className = 'tp-dual-ref-pane';
    this.paneEl.setAttribute('aria-label', 'Proyección ortogonal de referencia');

    this.paneEl.innerHTML = `
      <div class="tp-dual-ref-bar">
        <div class="tp-dual-ref-title">
          <span id="tp-dual-title-text">Referencia Lateral</span>
          <span id="tp-dual-phase-badge" class="tp-dual-ref-badge">Pre-Op</span>
        </div>
        <div class="tp-dual-ref-actions">
          <button type="button" class="tp-dual-btn primary" id="tp-dual-swap-btn" title="Pasar esta proyección al editor principal">⇄ Editar Lateral</button>
          <button type="button" class="tp-dual-btn" id="tp-dual-close-btn" title="Cerrar pantalla dividida">✕</button>
        </div>
      </div>

      <div class="tp-dual-ref-viewport" id="tp-dual-viewport">
        <canvas id="tp-dual-canvas" class="tp-dual-ref-canvas"></canvas>

        <div id="tp-dual-empty" class="tp-dual-ref-empty">
          <h4 id="tp-dual-empty-title">Proyección Lateral (Pre-Op)</h4>
          <p>Cargue la proyección complementaria (JPG, PNG o DICOM .dcm desde CD) para visualizar AP y Lateral simultáneamente.</p>
          <button type="button" class="btn btn-primary btn-sm" id="tp-dual-load-btn">
            Cargar Rx Lateral (JPG / PNG / DICOM)
          </button>
        </div>

        <div class="tp-dual-ref-foot">
          <span class="tp-dual-ref-chip" id="tp-dual-info-chip">Sin imagen</span>
          <span class="tp-dual-ref-chip">
            <button type="button" class="tp-dual-btn" id="tp-dual-zout" style="padding:2px 6px;">−</button>
            <span id="tp-dual-zoom-lbl">100%</span>
            <button type="button" class="tp-dual-btn" id="tp-dual-zin" style="padding:2px 6px;">+</button>
            <button type="button" class="tp-dual-btn" id="tp-dual-fit" style="padding:2px 6px;">Centrar</button>
          </span>
        </div>
      </div>
    `;

    this.shellEl.appendChild(this.paneEl);

    this.el = {
      titleText: this.paneEl.querySelector('#tp-dual-title-text'),
      phaseBadge: this.paneEl.querySelector('#tp-dual-phase-badge'),
      swapBtn: this.paneEl.querySelector('#tp-dual-swap-btn'),
      closeBtn: this.paneEl.querySelector('#tp-dual-close-btn'),
      viewport: this.paneEl.querySelector('#tp-dual-viewport'),
      canvas: this.paneEl.querySelector('#tp-dual-canvas'),
      emptyState: this.paneEl.querySelector('#tp-dual-empty'),
      emptyTitle: this.paneEl.querySelector('#tp-dual-empty-title'),
      emptyLoadBtn: this.paneEl.querySelector('#tp-dual-load-btn'),
      infoChip: this.paneEl.querySelector('#tp-dual-info-chip'),
      zOut: this.paneEl.querySelector('#tp-dual-zout'),
      zIn: this.paneEl.querySelector('#tp-dual-zin'),
      fitBtn: this.paneEl.querySelector('#tp-dual-fit'),
      zoomLbl: this.paneEl.querySelector('#tp-dual-zoom-lbl')
    };

    this.ctx = this.el.canvas.getContext('2d');
  }

  _bindEvents() {
    if (!this.el) return;

    this.el.swapBtn.addEventListener('click', () => {
      this.onRequestEditProjection(this.refProj);
    });

    this.el.closeBtn.addEventListener('click', () => {
      this.setSplitMode(false);
    });

    this.el.emptyLoadBtn.addEventListener('click', () => {
      this.onRequestLoadProjection(this.refProj);
    });

    this.el.zIn.addEventListener('click', () => this._zoomRef(1.22));
    this.el.zOut.addEventListener('click', () => this._zoomRef(1 / 1.22));
    this.el.fitBtn.addEventListener('click', () => this._fitReferenceImage());

    // Zoom con rueda del ratón en el visor de referencia
    this.el.canvas.addEventListener(
      'wheel',
      (e) => {
        if (!this.refImage) return;
        e.preventDefault();
        const factor = e.deltaY < 0 ? 1.14 : 1 / 1.14;
        const rect = this.el.canvas.getBoundingClientRect();
        this._zoomRef(factor, e.clientX - rect.left, e.clientY - rect.top);
      },
      { passive: false }
    );

    // Arrastre (pan) independiente con ratón o dedo
    this.el.canvas.addEventListener('pointerdown', (e) => {
      if (!this.refImage) return;
      this.view.dragging = true;
      this.view.lastX = e.clientX;
      this.view.lastY = e.clientY;
      this.el.canvas.classList.add('dragging');
      try {
        this.el.canvas.setPointerCapture(e.pointerId);
      } catch {
        // Ignorar si el navegador no soporta captura
      }
    });

    this.el.canvas.addEventListener('pointermove', (e) => {
      if (!this.view.dragging) return;
      const dx = e.clientX - this.view.lastX;
      const dy = e.clientY - this.view.lastY;
      this.view.lastX = e.clientX;
      this.view.lastY = e.clientY;
      this.view.offsetX += dx;
      this.view.offsetY += dy;
      this._renderRefCanvas();
    });

    const endDrag = () => {
      this.view.dragging = false;
      this.el.canvas.classList.remove('dragging');
    };
    this.el.canvas.addEventListener('pointerup', endDrag);
    this.el.canvas.addEventListener('pointercancel', endDrag);

    window.addEventListener('resize', () => {
      if (this.splitMode) {
        this._resizeCanvas();
        this._renderRefCanvas();
      }
    });
  }

  _resizeCanvas() {
    if (!this.el || !this.el.viewport) return;
    const rect = this.el.viewport.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.floor(rect.width));
    const h = Math.max(1, Math.floor(rect.height));

    this.el.canvas.width = Math.floor(w * dpr);
    this.el.canvas.height = Math.floor(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.cssWidth = w;
    this.cssHeight = h;
  }

  _fitReferenceImage() {
    if (!this.refImage) {
      this._renderRefCanvas();
      return;
    }
    const w = this.cssWidth || this.el.viewport.clientWidth || 300;
    const h = this.cssHeight || this.el.viewport.clientHeight || 300;
    const pad = 16;
    const scale = Math.min((w - pad * 2) / this.refImage.width, (h - pad * 2) / this.refImage.height);
    this.view.scale = Math.max(0.1, Math.min(scale, 4));
    this.view.offsetX = (w - this.refImage.width * this.view.scale) / 2;
    this.view.offsetY = (h - this.refImage.height * this.view.scale) / 2;
    this._renderRefCanvas();
  }

  _zoomRef(factor, cx = null, cy = null) {
    if (!this.refImage) return;
    const w = this.cssWidth || 300;
    const h = this.cssHeight || 300;
    const px = cx === null ? w / 2 : cx;
    const py = cy === null ? h / 2 : cy;

    const prevScale = this.view.scale;
    const nextScale = Math.max(0.15, Math.min(8, prevScale * factor));
    const ratio = nextScale / prevScale;

    this.view.offsetX = px - (px - this.view.offsetX) * ratio;
    this.view.offsetY = py - (py - this.view.offsetY) * ratio;
    this.view.scale = nextScale;
    this._renderRefCanvas();
  }

  _renderRefCanvas() {
    if (!this.ctx) return;
    const w = this.cssWidth || this.el.viewport.clientWidth || 300;
    const h = this.cssHeight || this.el.viewport.clientHeight || 300;
    this.ctx.clearRect(0, 0, w, h);

    if (!this.refImage) {
      this.el.zoomLbl.textContent = '100%';
      return;
    }

    this.ctx.save();
    this.ctx.imageSmoothingEnabled = true;
    this.ctx.imageSmoothingQuality = 'high';
    this.ctx.drawImage(
      this.refImage,
      this.view.offsetX,
      this.view.offsetY,
      this.refImage.width * this.view.scale,
      this.refImage.height * this.view.scale
    );
    this.ctx.restore();

    this.el.zoomLbl.textContent = `${Math.round(this.view.scale * 100)}%`;
  }
}
