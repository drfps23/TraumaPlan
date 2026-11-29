/**
 * TraumaPlan — Identidad Visual, Paleta de 32 Colores y Menú Contextual de Mediciones
 * - Emblema SVG traumatológico (hueso + placa bloqueada + mira) 100% compatible con móvil
 * - Paleta automática de 32 colores clínicos de alto contraste sobre radiografía
 * - Menú flotante con clic derecho: nombre, color, grosor de línea, tamaño y reset
 */

/* ============================================================
   1. EMBLEMA TRAUMATOLÓGICO SVG (SIN GRADIENTES FRÁGILES EN MÓVIL)
   ============================================================ */
export const TRAUMA_LOGO_SVG = `
  <svg viewBox="0 0 64 64" width="100%" height="100%" style="display:block;width:100%;height:100%;" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <!-- Fondo circular oscuro sutil -->
    <circle cx="32" cy="32" r="30" fill="#0b1524" stroke="#38bdf8" stroke-opacity="0.45" stroke-width="1.8"/>
    <!-- Anillo angular discontinuo -->
    <circle cx="32" cy="32" r="24" stroke="#38bdf8" stroke-opacity="0.3" stroke-width="1.4" stroke-dasharray="4 4"/>
    <path d="M9 32 H15 M49 32 H55 M32 9 V15 M32 49 V55" stroke="#38bdf8" stroke-opacity="0.65" stroke-width="1.8" stroke-linecap="round"/>

    <!-- Hueso largo anatómico en diagonal -->
    <path
      d="M17.5 14 C14 14 11.5 17 12.8 20.3 C13.5 22 15.2 22.8 16.5 23.5 L40.5 47.5 C41.2 48.8 42 50.5 43.7 51.2 C47 52.5 50 50 50 46.5 C50 44.8 49.1 43.4 47.8 42.6 C49.6 41.2 50.2 38.5 48.6 36.5 C46.8 34.4 43.5 34.8 41.8 36.8 L27.2 22.2 C29.2 20.5 29.6 17.2 27.5 15.4 C25.5 13.8 22.8 14.4 21.4 16.2 C20.6 14.9 19.2 14 17.5 14 Z"
      fill="#e2e8f0"
      stroke="#090d14"
      stroke-width="1.6"
      stroke-linejoin="round"
    />

    <!-- Trazo de fractura en ámbar -->
    <path d="M27 33 L35 29" stroke="#f59e0b" stroke-width="2.4" stroke-linecap="round"/>

    <!-- Placa bloqueada de osteosíntesis -->
    <g transform="rotate(-45 32 32)">
      <rect x="11" y="26.5" width="42" height="11" rx="5.5" fill="#0ea5e9" stroke="#031521" stroke-width="1.8"/>
      <rect x="13" y="28" width="38" height="3" rx="1.5" fill="#7dd3fc" fill-opacity="0.45"/>
      <circle cx="18.5" cy="32" r="2.2" fill="#031521"/>
      <circle cx="27.5" cy="32" r="2.2" fill="#031521"/>
      <circle cx="36.5" cy="32" r="2.2" fill="#031521"/>
      <circle cx="45.5" cy="32" r="2.2" fill="#031521"/>
    </g>

    <!-- Punto focal de medición -->
    <circle cx="32" cy="32" r="2.8" fill="#f59e0b" stroke="#031521" stroke-width="1.2"/>
  </svg>
`;

/* ============================================================
   2. PALETA DE 32 COLORES CLÍNICOS DE ALTO CONTRASTE
   ============================================================ */
export const MEASUREMENT_COLORS = [
  '#38bdf8', '#f59e0b', '#10b981', '#f43f5e',
  '#a855f7', '#22d3ee', '#fb923c', '#84cc16',
  '#ec4899', '#60a5fa', '#facc15', '#34d399',
  '#f87171', '#c084fc', '#2dd4bf', '#fdba74',
  '#a3e635', '#f472b6', '#818cf8', '#fde047',
  '#4ade80', '#fb7185', '#e879f9', '#67e8f9',
  '#ff6b6b', '#00e5ff', '#ffd166', '#06d6a0',
  '#93c5fd', '#fca5a5', '#d8b4fe', '#ffffff'
];

export function getNextMeasurementColor(index = 0) {
  return MEASUREMENT_COLORS[index % MEASUREMENT_COLORS.length];
}

/* ============================================================
   3. ESTILOS INYECTADOS PARA EL MENÚ CONTEXTUAL FLOTANTE
   ============================================================ */
const CONTEXT_MENU_STYLES = `
  .tp-ctx-menu {
    position: fixed;
    z-index: 2000;
    width: min(280px, calc(100vw - 24px));
    background: rgba(15, 23, 36, 0.98);
    border: 1px solid #38bdf8;
    border-radius: 12px;
    box-shadow: 0 20px 48px rgba(0, 0, 0, 0.72);
    padding: 12px;
    color: #f1f5f9;
    backdrop-filter: blur(8px);
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    user-select: none;
  }

  .tp-ctx-menu.hidden {
    display: none;
  }

  .tp-ctx-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-bottom: 8px;
    margin-bottom: 10px;
    border-bottom: 1px solid #253349;
  }

  .tp-ctx-title {
    font-size: 12px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.6px;
    color: #38bdf8;
  }

  .tp-ctx-close {
    background: transparent;
    border: none;
    color: #94a3b8;
    font-size: 18px;
    line-height: 1;
    cursor: pointer;
    padding: 2px 6px;
    border-radius: 5px;
  }

  .tp-ctx-close:hover {
    background: #1e293b;
    color: #f8fafc;
  }

  .tp-ctx-group {
    margin-bottom: 11px;
  }

  .tp-ctx-label {
    display: flex;
    justify-content: space-between;
    font-size: 11.5px;
    font-weight: 600;
    color: #94a3b8;
    margin-bottom: 5px;
  }

  .tp-ctx-label strong {
    color: #f8fafc;
  }

  .tp-ctx-input {
    width: 100%;
    background: #090d14;
    border: 1px solid #364b6b;
    border-radius: 6px;
    padding: 7px 9px;
    color: #f8fafc;
    font-size: 13px;
    font-weight: 600;
  }

  .tp-ctx-input:focus {
    outline: none;
    border-color: #38bdf8;
  }

  .tp-ctx-range {
    width: 100%;
    accent-color: #38bdf8;
    cursor: pointer;
  }

  .tp-ctx-swatches {
    display: grid;
    grid-template-columns: repeat(8, 1fr);
    gap: 5px;
    margin-top: 4px;
  }

  .tp-ctx-swatch {
    width: 100%;
    aspect-ratio: 1 / 1;
    border-radius: 5px;
    border: 2px solid transparent;
    cursor: pointer;
    padding: 0;
    transition: transform 0.12s ease, border-color 0.12s ease;
  }

  .tp-ctx-swatch:hover {
    transform: scale(1.14);
  }

  .tp-ctx-swatch.active {
    border-color: #ffffff;
    box-shadow: 0 0 0 1px #090d14;
    transform: scale(1.12);
  }

  .tp-ctx-custom-color {
    margin-top: 7px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 11.5px;
    color: #94a3b8;
  }

  .tp-ctx-custom-color input[type="color"] {
    width: 34px;
    height: 22px;
    border: 1px solid #364b6b;
    border-radius: 4px;
    background: transparent;
    cursor: pointer;
    padding: 0;
  }

  .tp-ctx-actions {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 7px;
    padding-top: 8px;
    border-top: 1px solid #253349;
  }

  .tp-ctx-btn {
    padding: 7px 8px;
    border-radius: 6px;
    border: 1px solid #364b6b;
    background: #182233;
    color: #e2e8f0;
    font-size: 11.5px;
    font-weight: 600;
    cursor: pointer;
  }

  .tp-ctx-btn:hover {
    background: #24344d;
  }

  .tp-ctx-btn.danger {
    border-color: rgba(239, 68, 68, 0.45);
    color: #fca5a5;
    background: rgba(239, 68, 68, 0.12);
  }

  .tp-ctx-btn.danger:hover {
    background: rgba(239, 68, 68, 0.24);
    color: #ffffff;
  }
`;

/* ============================================================
   4. CLASE DEL MENÚ CONTEXTUAL (CLIC DERECHO EN MEDICIÓN)
   ============================================================ */
export class MeasurementContextMenu {
  constructor(callbacks = {}) {
    this.onChange = callbacks.onChange || (() => {});
    this.onDelete = callbacks.onDelete || (() => {});
    this.currentMeasurement = null;

    this._injectStyles();
    this._buildDOM();
    this._bindEvents();
  }

  _injectStyles() {
    if (document.getElementById('tp-ctx-menu-styles')) return;
    const style = document.createElement('style');
    style.id = 'tp-ctx-menu-styles';
    style.textContent = CONTEXT_MENU_STYLES;
    document.head.appendChild(style);
  }

  _buildDOM() {
    this.el = document.createElement('div');
    this.el.className = 'tp-ctx-menu hidden';
    this.el.innerHTML = `
      <div class="tp-ctx-header">
        <span class="tp-ctx-title">Editar Medición</span>
        <button type="button" class="tp-ctx-close" aria-label="Cerrar">×</button>
      </div>

      <div class="tp-ctx-group">
        <label class="tp-ctx-label" for="tp-ctx-name">
          <span>Nombre de la medición</span>
        </label>
        <input type="text" id="tp-ctx-name" class="tp-ctx-input" maxlength="40" placeholder="Ej. Ángulo de fractura" />
      </div>

      <div class="tp-ctx-group">
        <label class="tp-ctx-label" for="tp-ctx-width">
          <span>Grosor de línea</span>
          <strong id="tp-ctx-width-val">2.2 px</strong>
        </label>
        <input type="range" id="tp-ctx-width" class="tp-ctx-range" min="1" max="6" step="0.5" value="2.2" />
      </div>

      <div class="tp-ctx-group">
        <label class="tp-ctx-label" for="tp-ctx-font">
          <span>Tamaño de etiqueta</span>
          <strong id="tp-ctx-font-val">12 px</strong>
        </label>
        <input type="range" id="tp-ctx-font" class="tp-ctx-range" min="10" max="18" step="1" value="12" />
      </div>

      <div class="tp-ctx-group">
        <span class="tp-ctx-label"><span>Color de línea y cuadro (32 tonos)</span></span>
        <div class="tp-ctx-swatches" id="tp-ctx-swatches"></div>
        <div class="tp-ctx-custom-color">
          <span>Color personalizado:</span>
          <input type="color" id="tp-ctx-color-picker" value="#38bdf8" />
        </div>
      </div>

      <div class="tp-ctx-actions">
        <button type="button" id="tp-ctx-reset-pos" class="tp-ctx-btn">Centrar cuadro</button>
        <button type="button" id="tp-ctx-delete" class="tp-ctx-btn danger">Eliminar</button>
      </div>
    `;

    document.body.appendChild(this.el);

    this.nameInput = this.el.querySelector('#tp-ctx-name');
    this.widthInput = this.el.querySelector('#tp-ctx-width');
    this.widthVal = this.el.querySelector('#tp-ctx-width-val');
    this.fontInput = this.el.querySelector('#tp-ctx-font');
    this.fontVal = this.el.querySelector('#tp-ctx-font-val');
    this.swatchesContainer = this.el.querySelector('#tp-ctx-swatches');
    this.colorPicker = this.el.querySelector('#tp-ctx-color-picker');
    this.resetPosBtn = this.el.querySelector('#tp-ctx-reset-pos');
    this.deleteBtn = this.el.querySelector('#tp-ctx-delete');
    this.closeBtn = this.el.querySelector('.tp-ctx-close');

    MEASUREMENT_COLORS.forEach((hex) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tp-ctx-swatch';
      btn.style.backgroundColor = hex;
      btn.dataset.color = hex.toLowerCase();
      btn.title = hex;
      btn.addEventListener('click', () => {
        if (!this.currentMeasurement) return;
        this.currentMeasurement.color = hex;
        this.colorPicker.value = hex;
        this._syncActiveSwatch(hex);
        this.onChange(this.currentMeasurement);
      });
      this.swatchesContainer.appendChild(btn);
    });
  }

  _bindEvents() {
    this.closeBtn.addEventListener('click', () => this.close());

    this.nameInput.addEventListener('input', () => {
      if (!this.currentMeasurement) return;
      this.currentMeasurement.customName = this.nameInput.value.trim();
      this.onChange(this.currentMeasurement);
    });

    this.nameInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') this.close();
    });

    this.widthInput.addEventListener('input', () => {
      if (!this.currentMeasurement) return;
      const val = parseFloat(this.widthInput.value);
      this.currentMeasurement.lineWidth = val;
      this.widthVal.textContent = `${val.toFixed(1)} px`;
      this.onChange(this.currentMeasurement);
    });

    this.fontInput.addEventListener('input', () => {
      if (!this.currentMeasurement) return;
      const val = parseInt(this.fontInput.value, 10);
      this.currentMeasurement.fontSize = val;
      this.fontVal.textContent = `${val} px`;
      this.onChange(this.currentMeasurement);
    });

    this.colorPicker.addEventListener('input', () => {
      if (!this.currentMeasurement) return;
      this.currentMeasurement.color = this.colorPicker.value;
      this._syncActiveSwatch(this.colorPicker.value);
      this.onChange(this.currentMeasurement);
    });

    this.resetPosBtn.addEventListener('click', () => {
      if (!this.currentMeasurement) return;
      this.currentMeasurement.labelPos = null;
      this.onChange(this.currentMeasurement);
    });

    this.deleteBtn.addEventListener('click', () => {
      if (!this.currentMeasurement) return;
      const target = this.currentMeasurement;
      this.close();
      this.onDelete(target);
    });

    document.addEventListener('pointerdown', (e) => {
      if (this.el.classList.contains('hidden')) return;
      if (!this.el.contains(e.target)) {
        this.close();
      }
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !this.el.classList.contains('hidden')) {
        this.close();
      }
    });
  }

  open(measurement, clientX, clientY) {
    this.currentMeasurement = measurement;

    const currentName = measurement.customName || measurement.tool.name;
    const currentWidth = measurement.lineWidth || 2.2;
    const currentFont = measurement.fontSize || 12;
    const currentColor = measurement.color || '#38bdf8';

    this.nameInput.value = currentName;
    this.widthInput.value = currentWidth;
    this.widthVal.textContent = `${Number(currentWidth).toFixed(1)} px`;
    this.fontInput.value = currentFont;
    this.fontVal.textContent = `${currentFont} px`;
    this.colorPicker.value = this._normalizeHex(currentColor);
    this._syncActiveSwatch(currentColor);

    this.el.classList.remove('hidden');

    const rect = this.el.getBoundingClientRect();
    const pad = 12;
    let x = clientX + 8;
    let y = clientY + 8;

    if (x + rect.width > window.innerWidth - pad) {
      x = Math.max(pad, clientX - rect.width - 8);
    }
    if (y + rect.height > window.innerHeight - pad) {
      y = Math.max(pad, window.innerHeight - rect.height - pad);
    }

    this.el.style.left = `${x}px`;
    this.el.style.top = `${y}px`;
  }

  close() {
    this.el.classList.add('hidden');
    this.currentMeasurement = null;
  }

  isOpen() {
    return !this.el.classList.contains('hidden');
  }

  _syncActiveSwatch(color) {
    const target = String(color || '').toLowerCase();
    this.swatchesContainer.querySelectorAll('.tp-ctx-swatch').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.color === target);
    });
  }

  _normalizeHex(color) {
    return /^#[0-9a-fA-F]{6}$/.test(color) ? color : '#38bdf8';
  }
}
