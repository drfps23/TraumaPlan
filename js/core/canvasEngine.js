/**
 * TraumaPlan — Motor del Lienzo Radiográfico (CanvasEngine)
 * Carga 100% local, zoom/pan libre, rotación sincronizada (90° y ajuste fino),
 * brillo/contraste/inversión, menú contextual y gestión táctil blindada para iOS/Android.
 */

const DEG_TO_RAD = Math.PI / 180;

export class CanvasEngine {
  constructor(canvasEl, stageEl, callbacks = {}) {
    this.canvas = canvasEl;
    this.stage = stageEl;
    this.ctx = canvasEl.getContext('2d');

    this.callbacks = {
      onImageLoaded: callbacks.onImageLoaded || (() => {}),
      onZoomChange: callbacks.onZoomChange || (() => {}),
      onRotationChange: callbacks.onRotationChange || (() => {}),
      onRenderOverlay: callbacks.onRenderOverlay || (() => {}),
      onPointerDown: callbacks.onPointerDown || (() => {}),
      onPointerMove: callbacks.onPointerMove || (() => {}),
      onPointerUp: callbacks.onPointerUp || (() => {}),
      onContextMenu: callbacks.onContextMenu || (() => {})
    };

    // Imagen cargada localmente
    this.image = null;
    this.imageName = '';

    // Transformación de vista (centrada en el punto medio de la imagen)
    this.scale = 1;
    this.minScale = 0.08;
    this.maxScale = 14;
    this.centerX = 0;
    this.centerY = 0;
    this.rotationDeg = 0;

    // Ajustes radiográficos
    this.brightness = 100;
    this.contrast = 100;
    this.inverted = false;

    // Estado de navegación y gestos táctiles (pan / pinch / selección)
    this.isPanning = false;
    this.isPinching = false;
    this.spacePressed = false;
    this.panPointerId = null;
    this.primaryDragPointerId = null;
    this.lastPanX = 0;
    this.lastPanY = 0;
    this.activePointers = new Map();
    this.lastPinchDist = null;
    this.lastPinchCenter = null;

    if (this.canvas) {
      this.canvas.style.touchAction = 'none';
    }

    this._bindEvents();
    this.resize();
  }

  /* ==================== CARGA DE RADIOGRAFÍA ==================== */

  loadFile(file) {
    if (!file || !file.type.startsWith('image/')) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        this.image = img;
        this.imageName = file.name;
        this.brightness = 100;
        this.contrast = 100;
        this.inverted = false;
        this.rotationDeg = 0;
        this._resetPointerState();
        this.resize();
        this.fitToScreen();
        this.callbacks.onRotationChange(this.rotationDeg);
        this.callbacks.onImageLoaded(img, file.name);
        this.render();
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }

  hasImage() {
    return Boolean(this.image);
  }

  /* ==================== DIMENSIONES, AJUSTE Y ROTACIÓN ==================== */

  resize() {
    if (!this.stage || !this.canvas) return;
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const prevW = this.width;
    const prevH = this.height;
    const dpr = window.devicePixelRatio || 1;

    this.width = rect.width;
    this.height = rect.height;

    this.canvas.width = Math.round(rect.width * dpr);
    this.canvas.height = Math.round(rect.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (this.image && prevW && prevH) {
      this.centerX += (this.width - prevW) / 2;
      this.centerY += (this.height - prevH) / 2;
    }

    this.render();
  }

  fitToScreen() {
    if (!this.image || !this.width || !this.height) return;
    const pad = 28;
    const availW = Math.max(50, this.width - pad * 2);
    const availH = Math.max(50, this.height - pad * 2);

    const rad = this.rotationDeg * DEG_TO_RAD;
    const cos = Math.abs(Math.cos(rad));
    const sin = Math.abs(Math.sin(rad));
    const rotW = this.image.width * cos + this.image.height * sin;
    const rotH = this.image.width * sin + this.image.height * cos;

    this.scale = Math.min(availW / rotW, availH / rotH);
    this.centerX = this.width / 2;
    this.centerY = this.height / 2;

    this.callbacks.onZoomChange(this.scale);
    this.render();
  }

  zoomAt(factor, screenX = this.width / 2, screenY = this.height / 2) {
    if (!this.image || !Number.isFinite(factor) || factor <= 0) return;
    const nextScale = Math.min(this.maxScale, Math.max(this.minScale, this.scale * factor));
    if (nextScale === this.scale) return;

    const ratio = nextScale / this.scale;
    this.centerX = screenX - (screenX - this.centerX) * ratio;
    this.centerY = screenY - (screenY - this.centerY) * ratio;
    this.scale = nextScale;

    this.callbacks.onZoomChange(this.scale);
    this.render();
  }

  setRotation(deg) {
    if (!this.image) return;
    let normalized = ((Number(deg) + 180) % 360 + 360) % 360 - 180;
    if (normalized === -180) normalized = 180;
    this.rotationDeg = normalized;
    this.callbacks.onRotationChange(this.rotationDeg);
    this.render();
  }

  rotateBy(deltaDeg) {
    if (!this.image) return;
    this.setRotation(this.rotationDeg + deltaDeg);
  }

  setBrightness(val) {
    this.brightness = Number(val);
    this.render();
  }

  setContrast(val) {
    this.contrast = Number(val);
    this.render();
  }

  toggleInvert() {
    this.inverted = !this.inverted;
    this.render();
    return this.inverted;
  }

  /**
   * Permite a app.js iniciar un desplazamiento fluido de la radiografía
   * cuando el usuario arrastra en una zona libre sin implantes ni puntos.
   */
  startPan(screenPt) {
    this.isPanning = true;
    this.lastPanX = screenPt.x;
    this.lastPanY = screenPt.y;
    this.canvas.style.cursor = 'grabbing';
  }

  /* ==================== COORDENADAS EXACTAS (CON ROTACIÓN) ==================== */

  screenToImage(sx, sy) {
    if (!this.image) return { x: sx, y: sy };
    const rx = (sx - this.centerX) / this.scale;
    const ry = (sy - this.centerY) / this.scale;

    const rad = this.rotationDeg * DEG_TO_RAD;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);

    const dx = rx * cos + ry * sin;
    const dy = -rx * sin + ry * cos;

    return {
      x: dx + this.image.width / 2,
      y: dy + this.image.height / 2
    };
  }

  imageToScreen(ix, iy) {
    if (!this.image) return { x: ix, y: iy };
    const dx = ix - this.image.width / 2;
    const dy = iy - this.image.height / 2;

    const rad = this.rotationDeg * DEG_TO_RAD;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);

    const rx = dx * cos - dy * sin;
    const ry = dx * sin + dy * cos;

    return {
      x: this.centerX + rx * this.scale,
      y: this.centerY + ry * this.scale
    };
  }

  getCanvasCoords(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: clientX - rect.left,
      y: clientY - rect.top
    };
  }

  /* ==================== RENDERIZADO ==================== */

  render() {
    const ctx = this.ctx;
    if (!ctx || !this.width || !this.height) return;

    ctx.clearRect(0, 0, this.width, this.height);

    if (this.image) {
      ctx.save();
      const inv = this.inverted ? 'invert(100%)' : 'invert(0%)';
      ctx.filter = `brightness(${this.brightness}%) contrast(${this.contrast}%) ${inv}`;

      ctx.translate(this.centerX, this.centerY);
      ctx.rotate(this.rotationDeg * DEG_TO_RAD);
      ctx.scale(this.scale, this.scale);
      ctx.drawImage(
        this.image,
        -this.image.width / 2,
        -this.image.height / 2,
        this.image.width,
        this.image.height
      );
      ctx.restore();

      // Capa de calibración, mediciones, implantes, prótesis y editor de puntos
      ctx.save();
      this.callbacks.onRenderOverlay(ctx, this);
      ctx.restore();
    }
  }

  /* ==================== EVENTOS DE RATÓN, TÁCTIL Y DRAG ==================== */

  _resetPointerState() {
    this.activePointers.clear();
    this.isPanning = false;
    this.isPinching = false;
    this.panPointerId = null;
    this.primaryDragPointerId = null;
    this.lastPinchDist = null;
    this.lastPinchCenter = null;
  }

  _bindEvents() {
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(() => this.resize());
      ro.observe(this.canvas);
    } else {
      window.addEventListener('resize', () => this.resize());
    }

    window.addEventListener('blur', () => {
      this.spacePressed = false;
      this._resetPointerState();
    });

    // Tecla Espacio para mover la imagen en PC
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Space' && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
        this.spacePressed = true;
        this.canvas.style.cursor = 'grab';
      }
    });

    window.addEventListener('keyup', (e) => {
      if (e.code === 'Space') {
        this.spacePressed = false;
        this.isPanning = false;
        this.panPointerId = null;
        this.canvas.style.cursor = 'default';
      }
    });

    // Evita que iOS Safari / Android Chrome secuestren el gesto táctil para hacer scroll o zoom de página
    this.canvas.addEventListener(
      'touchstart',
      (e) => {
        if (this.image && e.cancelable) e.preventDefault();
      },
      { passive: false }
    );

    this.canvas.addEventListener(
      'touchmove',
      (e) => {
        if (this.image && e.cancelable) e.preventDefault();
      },
      { passive: false }
    );

    // Clic derecho dedicado al menú contextual de mediciones
    this.canvas.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      if (!this.image) return;
      const screenPt = this.getCanvasCoords(e.clientX, e.clientY);
      const imgPt = this.screenToImage(screenPt.x, screenPt.y);
      this.callbacks.onContextMenu({
        screenPt,
        imgPt,
        clientX: e.clientX,
        clientY: e.clientY,
        originalEvent: e
      });
    });

    // Zoom con rueda del ratón centrado en el cursor
    this.canvas.addEventListener(
      'wheel',
      (e) => {
        if (!this.image) return;
        e.preventDefault();
        const pt = this.getCanvasCoords(e.clientX, e.clientY);
        const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
        this.zoomAt(factor, pt.x, pt.y);
      },
      { passive: false }
    );

    // Punteros unificados (ratón y táctil)
    this.canvas.addEventListener('pointerdown', (e) => {
      if (!this.image) return;
      if (e.button === 2) return;

      // Limpia punteros incompatibles (evita mezclar ratón/táctil o punteros atascados)
      if (e.pointerType === 'mouse') {
        this.activePointers.clear();
        this.isPinching = false;
      } else {
        for (const [pid, info] of this.activePointers.entries()) {
          if (info.type !== e.pointerType) this.activePointers.delete(pid);
        }
      }

      try {
        this.canvas.setPointerCapture(e.pointerId);
      } catch (_) {}

      const screenPt = this.getCanvasCoords(e.clientX, e.clientY);
      this.activePointers.set(e.pointerId, { x: screenPt.x, y: screenPt.y, type: e.pointerType });

      // Dos dedos en táctil: iniciar pinch-zoom y cancelar cualquier arrastre previo de 1 dedo
      if (this.activePointers.size === 2) {
        if (!this.isPinching && this.primaryDragPointerId !== null) {
          const imgPt = this.screenToImage(screenPt.x, screenPt.y);
          this.callbacks.onPointerUp({ screenPt, imgPt, originalEvent: e });
        }
        this.isPinching = true;
        this.isPanning = false;
        this.panPointerId = null;
        this.primaryDragPointerId = null;

        const pts = Array.from(this.activePointers.values());
        this.lastPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        this.lastPinchCenter = {
          x: (pts[0].x + pts[1].x) / 2,
          y: (pts[0].y + pts[1].y) / 2
        };
        return;
      }

      if (this.activePointers.size > 2) return;

      this.isPinching = false;
      this.isPanning = false;
      this.panPointerId = null;

      // Botón central (rueda) o Barra Espaciadora = Pan directo
      if (e.button === 1 || this.spacePressed) {
        this.panPointerId = e.pointerId;
        this.startPan(screenPt);
        return;
      }

      this.primaryDragPointerId = e.pointerId;
      const imgPt = this.screenToImage(screenPt.x, screenPt.y);
      this.callbacks.onPointerDown({ screenPt, imgPt, originalEvent: e });

      // Si app.js decidió hacer pan de la radiografía (zona libre), asociar este puntero al pan
      if (this.isPanning) {
        this.panPointerId = e.pointerId;
        this.primaryDragPointerId = null;
      }
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.image) return;
      const screenPt = this.getCanvasCoords(e.clientX, e.clientY);

      if (this.activePointers.has(e.pointerId)) {
        this.activePointers.set(e.pointerId, { x: screenPt.x, y: screenPt.y, type: e.pointerType });
      }

      // Pinch zoom con 2 dedos
      if (this.isPinching) {
        if (this.activePointers.size < 2) return;
        const pts = Array.from(this.activePointers.values());
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        const center = {
          x: (pts[0].x + pts[1].x) / 2,
          y: (pts[0].y + pts[1].y) / 2
        };

        if (this.lastPinchDist && this.lastPinchDist > 4 && dist > 4 && this.lastPinchCenter) {
          this.centerX += center.x - this.lastPinchCenter.x;
          this.centerY += center.y - this.lastPinchCenter.y;
          this.zoomAt(dist / this.lastPinchDist, center.x, center.y);
        }

        this.lastPinchDist = dist;
        this.lastPinchCenter = center;
        return;
      }

      if (this.isPanning) {
        if (this.panPointerId !== null && e.pointerId !== this.panPointerId) return;
        this.centerX += screenPt.x - this.lastPanX;
        this.centerY += screenPt.y - this.lastPanY;
        this.lastPanX = screenPt.x;
        this.lastPanY = screenPt.y;
        this.render();
        return;
      }

      if (e.pointerType === 'touch' && this.primaryDragPointerId !== null && e.pointerId !== this.primaryDragPointerId) {
        return;
      }

      const imgPt = this.screenToImage(screenPt.x, screenPt.y);
      this.callbacks.onPointerMove({ screenPt, imgPt, originalEvent: e });
    });

    const endPointer = (e) => {
      if (e.type === 'lostpointercapture' && !this.activePointers.has(e.pointerId)) {
        return;
      }

      try {
        if (this.canvas.hasPointerCapture && this.canvas.hasPointerCapture(e.pointerId)) {
          this.canvas.releasePointerCapture(e.pointerId);
        }
      } catch (_) {}

      this.activePointers.delete(e.pointerId);

      if (this.activePointers.size < 2) {
        this.lastPinchDist = null;
        this.lastPinchCenter = null;
      }

      if (this.isPinching) {
        if (this.activePointers.size === 0) {
          this.isPinching = false;
          this.isPanning = false;
          this.panPointerId = null;
          this.canvas.style.cursor = this.spacePressed ? 'grab' : 'default';
        }
        return;
      }

      if (this.isPanning) {
        if (this.panPointerId === null || e.pointerId === this.panPointerId || this.activePointers.size === 0) {
          this.isPanning = false;
          this.panPointerId = null;
          this.canvas.style.cursor = this.spacePressed ? 'grab' : 'default';
        }
        return;
      }

      if (this.primaryDragPointerId === e.pointerId || e.pointerType === 'mouse') {
        this.primaryDragPointerId = null;
        if (!this.image) return;
        const screenPt = this.getCanvasCoords(e.clientX, e.clientY);
        const imgPt = this.screenToImage(screenPt.x, screenPt.y);
        this.callbacks.onPointerUp({ screenPt, imgPt, originalEvent: e });
      }
    };

    this.canvas.addEventListener('pointerup', endPointer);
    this.canvas.addEventListener('pointercancel', endPointer);
    this.canvas.addEventListener('lostpointercapture', endPointer);

    // Arrastrar y soltar (Drag & Drop) radiografía al lienzo
    if (this.stage) {
      ['dragenter', 'dragover'].forEach((ev) => {
        this.stage.addEventListener(ev, (e) => {
          e.preventDefault();
          this.stage.classList.add('drag-over');
        });
      });

      ['dragleave', 'drop'].forEach((ev) => {
        this.stage.addEventListener(ev, (e) => {
          e.preventDefault();
          this.stage.classList.remove('drag-over');
        });
      });

      this.stage.addEventListener('drop', (e) => {
        const file = e.dataTransfer?.files?.[0];
        if (file) this.loadFile(file);
      });
    }
  }
}
