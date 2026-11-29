/**
 * TraumaPlan — Motor del Lienzo Radiográfico (CanvasEngine)
 * Carga 100% local, zoom/pan libre, rotación sincronizada (90° y ajuste fino),
 * brillo/contraste/inversión y evento dedicado para menú contextual (clic derecho).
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

    // Estado de navegación (pan / pinch)
    this.isPanning = false;
    this.spacePressed = false;
    this.lastPanX = 0;
    this.lastPanY = 0;
    this.activePointers = new Map();
    this.lastPinchDist = null;
    this.lastPinchCenter = null;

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

    // Mantener centrada la vista si el panel cambia de tamaño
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
    if (!this.image) return;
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
   * cuando el usuario arrastra con clic izquierdo en una zona libre.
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

      // Capa de calibración, mediciones, cuadros movibles y editor de puntos
      ctx.save();
      this.callbacks.onRenderOverlay(ctx, this);
      ctx.restore();
    }
  }

  /* ==================== EVENTOS DE RATÓN, TÁCTIL Y DRAG ==================== */

  _bindEvents() {
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(() => this.resize());
      ro.observe(this.canvas);
    } else {
      window.addEventListener('resize', () => this.resize());
    }

    // Tecla Espacio para mover la imagen en cualquier momento
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Space' && document.activeElement.tagName !== 'INPUT') {
        this.spacePressed = true;
        this.canvas.style.cursor = 'grab';
      }
    });

    window.addEventListener('keyup', (e) => {
      if (e.code === 'Space') {
        this.spacePressed = false;
        this.isPanning = false;
        this.canvas.style.cursor = 'default';
      }
    });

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

      // Clic derecho se maneja exclusivamente en contextmenu
      if (e.button === 2) return;

      this.canvas.setPointerCapture(e.pointerId);
      const screenPt = this.getCanvasCoords(e.clientX, e.clientY);
      this.activePointers.set(e.pointerId, screenPt);

      // Dos dedos en táctil: iniciar pinch-zoom y desplazamiento
      if (this.activePointers.size === 2) {
        this.isPanning = true;
        const pts = Array.from(this.activePointers.values());
        this.lastPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        this.lastPinchCenter = {
          x: (pts[0].x + pts[1].x) / 2,
          y: (pts[0].y + pts[1].y) / 2
        };
        return;
      }

      // Botón central (rueda) o Barra Espaciadora = Pan directo
      if (e.button === 1 || this.spacePressed) {
        this.startPan(screenPt);
        return;
      }

      const imgPt = this.screenToImage(screenPt.x, screenPt.y);
      this.callbacks.onPointerDown({ screenPt, imgPt, originalEvent: e });
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.image) return;
      const screenPt = this.getCanvasCoords(e.clientX, e.clientY);

      if (this.activePointers.has(e.pointerId)) {
        this.activePointers.set(e.pointerId, screenPt);
      }

      // Pinch zoom con 2 dedos
      if (this.activePointers.size === 2) {
        const pts = Array.from(this.activePointers.values());
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        const center = {
          x: (pts[0].x + pts[1].x) / 2,
          y: (pts[0].y + pts[1].y) / 2
        };

        if (this.lastPinchDist && this.lastPinchCenter) {
          this.centerX += center.x - this.lastPinchCenter.x;
          this.centerY += center.y - this.lastPinchCenter.y;
          this.zoomAt(dist / this.lastPinchDist, center.x, center.y);
        }

        this.lastPinchDist = dist;
        this.lastPinchCenter = center;
        return;
      }

      if (this.isPanning) {
        this.centerX += screenPt.x - this.lastPanX;
        this.centerY += screenPt.y - this.lastPanY;
        this.lastPanX = screenPt.x;
        this.lastPanY = screenPt.y;
        this.render();
        return;
      }

      const imgPt = this.screenToImage(screenPt.x, screenPt.y);
      this.callbacks.onPointerMove({ screenPt, imgPt, originalEvent: e });
    });

    const endPointer = (e) => {
      this.activePointers.delete(e.pointerId);
      if (this.activePointers.size < 2) {
        this.lastPinchDist = null;
        this.lastPinchCenter = null;
      }

      if (this.isPanning) {
        this.isPanning = false;
        this.canvas.style.cursor = this.spacePressed ? 'grab' : 'default';
        return;
      }

      if (!this.image) return;
      const screenPt = this.getCanvasCoords(e.clientX, e.clientY);
      const imgPt = this.screenToImage(screenPt.x, screenPt.y);
      this.callbacks.onPointerUp({ screenPt, imgPt, originalEvent: e });
    };

    this.canvas.addEventListener('pointerup', endPointer);
    this.canvas.addEventListener('pointercancel', endPointer);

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
