/**
 * TraumaPlan — Motor del Lienzo Radiográfico (CanvasEngine)
 * Carga 100% local en memoria, zoom/pan suave, brillo/contraste/inversión
 * y transformación exacta entre coordenadas de pantalla y píxeles de la radiografía.
 */

export class CanvasEngine {
  constructor(canvasEl, stageEl, callbacks = {}) {
    this.canvas = canvasEl;
    this.stage = stageEl;
    this.ctx = canvasEl.getContext('2d');

    this.callbacks = {
      onImageLoaded: callbacks.onImageLoaded || (() => {}),
      onZoomChange: callbacks.onZoomChange || (() => {}),
      onRenderOverlay: callbacks.onRenderOverlay || (() => {}),
      onPointerDown: callbacks.onPointerDown || (() => {}),
      onPointerMove: callbacks.onPointerMove || (() => {}),
      onPointerUp: callbacks.onPointerUp || (() => {})
    };

    // Imagen cargada localmente
    this.image = null;
    this.imageName = '';

    // Transformación de vista
    this.scale = 1;
    this.minScale = 0.1;
    this.maxScale = 12;
    this.offsetX = 0;
    this.offsetY = 0;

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
        this.resize();
        this.fitToScreen();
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

  /* ==================== DIMENSIONES Y AJUSTE ==================== */

  resize() {
    if (!this.stage || !this.canvas) return;
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const dpr = window.devicePixelRatio || 1;
    this.width = rect.width;
    this.height = rect.height;

    this.canvas.width = Math.round(rect.width * dpr);
    this.canvas.height = Math.round(rect.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.render();
  }

  fitToScreen() {
    if (!this.image || !this.width || !this.height) return;
    const pad = 28;
    const availW = Math.max(50, this.width - pad * 2);
    const availH = Math.max(50, this.height - pad * 2);

    this.scale = Math.min(availW / this.image.width, availH / this.image.height);
    this.offsetX = (this.width - this.image.width * this.scale) / 2;
    this.offsetY = (this.height - this.image.height * this.scale) / 2;

    this.callbacks.onZoomChange(this.scale);
    this.render();
  }

  zoomAt(factor, screenX = this.width / 2, screenY = this.height / 2) {
    if (!this.image) return;
    const imgPt = this.screenToImage(screenX, screenY);
    const nextScale = Math.min(this.maxScale, Math.max(this.minScale, this.scale * factor));
    if (nextScale === this.scale) return;

    this.scale = nextScale;
    this.offsetX = screenX - imgPt.x * this.scale;
    this.offsetY = screenY - imgPt.y * this.scale;

    this.callbacks.onZoomChange(this.scale);
    this.render();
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

  /* ==================== COORDENADAS EXACTAS ==================== */

  screenToImage(sx, sy) {
    return {
      x: (sx - this.offsetX) / this.scale,
      y: (sy - this.offsetY) / this.scale
    };
  }

  imageToScreen(ix, iy) {
    return {
      x: ix * this.scale + this.offsetX,
      y: iy * this.scale + this.offsetY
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
      ctx.drawImage(
        this.image,
        this.offsetX,
        this.offsetY,
        this.image.width * this.scale,
        this.image.height * this.scale
      );
      ctx.restore();

      // Capa de mediciones, calibración, CORA e implantes
      ctx.save();
      this.callbacks.onRenderOverlay(ctx, this);
      ctx.restore();
    }
  }

  /* ==================== EVENTOS DE RATÓN, TÁCTIL Y DRAG ==================== */

  _bindEvents() {
    // Observador de tamaño automático (escritorio, móvil y cambio de vista)
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(() => this.resize());
      ro.observe(this.canvas);
    } else {
      window.addEventListener('resize', () => this.resize());
    }

    // Tecla Espacio para desplazar radiografía con clic izquierdo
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
        this.canvas.style.cursor = 'crosshair';
      }
    });

    // Evitar menú contextual en el lienzo para permitir pan con clic derecho
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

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

    // Punteros unificados (ratón y pantalla táctil)
    this.canvas.addEventListener('pointerdown', (e) => {
      if (!this.image) return;
      this.canvas.setPointerCapture(e.pointerId);
      const screenPt = this.getCanvasCoords(e.clientX, e.clientY);
      this.activePointers.set(e.pointerId, screenPt);

      // Dos dedos en pantalla táctil: iniciar pinch-zoom y pan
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

      // Clic derecho, rueda central o Barra Espaciadora = Pan
      if (e.button === 1 || e.button === 2 || this.spacePressed) {
        this.isPanning = true;
        this.lastPanX = screenPt.x;
        this.lastPanY = screenPt.y;
        this.canvas.style.cursor = 'grabbing';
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
          this.offsetX += center.x - this.lastPinchCenter.x;
          this.offsetY += center.y - this.lastPinchCenter.y;
          this.zoomAt(dist / this.lastPinchDist, center.x, center.y);
        }

        this.lastPinchDist = dist;
        this.lastPinchCenter = center;
        return;
      }

      if (this.isPanning) {
        this.offsetX += screenPt.x - this.lastPanX;
        this.offsetY += screenPt.y - this.lastPanY;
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
        this.canvas.style.cursor = this.spacePressed ? 'grab' : 'crosshair';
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
