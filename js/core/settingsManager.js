/**
 * TraumaPlan — Gestor de Configuraciones Locales y Exportación PNG (settingsManager.js)
 * Persiste preferencias del especialista, mediciones, osteosíntesis y aviso legal
 * 100% en localStorage sin envío de datos a servidores externos.
 */

const SETTINGS_STORAGE_KEY = 'traumaplan_settings_v1';
const DISCLAIMER_STORAGE_KEY = 'traumaplan_disclaimer_accepted_v1';

export const DEFAULT_SETTINGS = {
  surgeonName: '',
  specialty: 'Ortopedia y Traumatología',
  institution: '',
  defaultLineWidth: 2.2,
  defaultFontSize: 12,
  defaultCalibMm: 25,
  autoShowGuide: true,
  implantOpacity: 0.78,
  showScrewLabels: true,
  showWatermarkInExport: true,
  rememberDisclaimer: true
};

const SETTINGS_STYLES = `
  .tp-set-overlay {
    position: fixed;
    inset: 0;
    z-index: 1550;
    background: rgba(4, 7, 12, 0.84);
    backdrop-filter: blur(5px);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 14px;
  }

  .tp-set-overlay.hidden {
    display: none;
  }

  .tp-set-modal {
    width: min(560px, 100%);
    max-height: 88dvh;
    background: #101723;
    border: 1px solid #364b6b;
    border-radius: 14px;
    box-shadow: 0 24px 64px rgba(0, 0, 0, 0.74);
    display: flex;
    flex-direction: column;
    overflow: hidden;
    color: #f1f5f9;
  }

  .tp-set-head {
    padding: 14px 16px;
    border-bottom: 1px solid #253349;
    background: #0c121d;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
  }

  .tp-set-head h3 {
    margin: 0;
    font-size: 16px;
    font-weight: 800;
    color: #38bdf8;
  }

  .tp-set-head p {
    margin: 2px 0 0;
    font-size: 12px;
    color: #94a3b8;
  }

  .tp-set-body {
    padding: 14px 16px;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }

  .tp-set-section {
    background: #0b111b;
    border: 1px solid #223046;
    border-radius: 10px;
    padding: 12px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .tp-set-section-title {
    margin: 0;
    font-size: 11px;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.6px;
    color: #38bdf8;
  }

  .tp-set-field {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .tp-set-field label {
    font-size: 12px;
    font-weight: 600;
    color: #cbd5e1;
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .tp-set-field input[type="text"],
  .tp-set-field select {
    background: #131c2b;
    border: 1px solid #2c3e58;
    border-radius: 7px;
    color: #f1f5f9;
    padding: 7px 10px;
    font-size: 13px;
    outline: none;
  }

  .tp-set-field input[type="text"]:focus,
  .tp-set-field select:focus {
    border-color: #38bdf8;
  }

  .tp-set-field input[type="range"] {
    width: 100%;
    accent-color: #38bdf8;
    cursor: pointer;
  }

  .tp-set-grid-2 {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
  }

  .tp-set-toggle {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 4px 0;
    cursor: pointer;
  }

  .tp-set-toggle span {
    font-size: 12.5px;
    color: #e2e8f0;
    line-height: 1.35;
  }

  .tp-set-toggle small {
    display: block;
    font-size: 11px;
    color: #94a3b8;
  }

  .tp-set-toggle input[type="checkbox"] {
    width: 17px;
    height: 17px;
    accent-color: #38bdf8;
    flex-shrink: 0;
    cursor: pointer;
  }

  .tp-set-foot {
    padding: 12px 16px;
    border-top: 1px solid #253349;
    background: #0c121d;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
  }

  .tp-set-foot-right {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  @media (max-width: 520px) {
    .tp-set-grid-2 {
      grid-template-columns: 1fr;
    }
  }
`;

function sanitizeNumber(val, min, max, fallback) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

export class SettingsManager {
  constructor(callbacks = {}) {
    this.onChange = callbacks.onChange || (() => {});
    this.onShowDisclaimer = callbacks.onShowDisclaimer || (() => {});
    this.settings = this._load();

    this._injectStyles();
    this._buildDOM();
    this._bindEvents();
  }

  _load() {
    try {
      const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (!raw) return { ...DEFAULT_SETTINGS };
      const parsed = JSON.parse(raw);
      return {
        ...DEFAULT_SETTINGS,
        ...parsed,
        defaultLineWidth: sanitizeNumber(parsed.defaultLineWidth, 1.4, 4.0, DEFAULT_SETTINGS.defaultLineWidth),
        defaultFontSize: sanitizeNumber(parsed.defaultFontSize, 10, 16, DEFAULT_SETTINGS.defaultFontSize),
        defaultCalibMm: sanitizeNumber(parsed.defaultCalibMm, 1, 500, DEFAULT_SETTINGS.defaultCalibMm),
        implantOpacity: sanitizeNumber(parsed.implantOpacity, 0.4, 0.98, DEFAULT_SETTINGS.implantOpacity)
      };
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }

  _save() {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(this.settings));
    } catch {
      // Ignorar si el navegador bloquea almacenamiento local
    }
  }

  get() {
    return { ...this.settings };
  }

  hasAcceptedDisclaimer() {
    if (!this.settings.rememberDisclaimer) return false;
    try {
      return localStorage.getItem(DISCLAIMER_STORAGE_KEY) === 'accepted';
    } catch {
      return false;
    }
  }

  markDisclaimerAccepted() {
    if (!this.settings.rememberDisclaimer) return;
    try {
      localStorage.setItem(DISCLAIMER_STORAGE_KEY, 'accepted');
    } catch {
      // Ignorar
    }
  }

  clearDisclaimerAcceptance() {
    try {
      localStorage.removeItem(DISCLAIMER_STORAGE_KEY);
    } catch {
      // Ignorar
    }
  }

  /* ============================================================
     INTERFAZ MODAL DE CONFIGURACIONES
     ============================================================ */

  _injectStyles() {
    if (document.getElementById('tp-set-styles')) return;
    const style = document.createElement('style');
    style.id = 'tp-set-styles';
    style.textContent = SETTINGS_STYLES;
    document.head.appendChild(style);
  }

  _buildDOM() {
    this.overlay = document.createElement('div');
    this.overlay.className = 'tp-set-overlay hidden';
    this.overlay.setAttribute('role', 'dialog');
    this.overlay.setAttribute('aria-modal', 'true');

    this.overlay.innerHTML = `
      <div class="tp-set-modal">
        <div class="tp-set-head">
          <div>
            <h3>Configuraciones — TraumaPlan</h3>
            <p>Preferencias guardadas 100% localmente en este dispositivo</p>
          </div>
          <button type="button" class="icon-btn" id="tp-set-close" aria-label="Cerrar">×</button>
        </div>

        <div class="tp-set-body">
          <!-- Sección 1: Especialista -->
          <div class="tp-set-section">
            <h4 class="tp-set-section-title">1. Perfil del Especialista (Exportación PNG)</h4>
            <div class="tp-set-grid-2">
              <div class="tp-set-field">
                <label for="tp-set-surgeon">Nombre del cirujano</label>
                <input type="text" id="tp-set-surgeon" placeholder="Ej. Dr. Juan Pérez" maxlength="70" />
              </div>
              <div class="tp-set-field">
                <label for="tp-set-specialty">Especialidad</label>
                <input type="text" id="tp-set-specialty" placeholder="Ortopedia y Traumatología" maxlength="70" />
              </div>
            </div>
            <div class="tp-set-field">
              <label for="tp-set-inst">Hospital / Clínica / Servicio</label>
              <input type="text" id="tp-set-inst" placeholder="Ej. Servicio de Traumatología" maxlength="80" />
            </div>
            <label class="tp-set-toggle">
              <span>Incluir sello clínico al exportar imagen PNG<small>Añade barra inferior con nombre del especialista, región, fecha y calibración</small></span>
              <input type="checkbox" id="tp-set-watermark" />
            </label>
          </div>

          <!-- Sección 2: Mediciones y Guías -->
          <div class="tp-set-section">
            <h4 class="tp-set-section-title">2. Mediciones y Guías Anatómicas</h4>
            <div class="tp-set-grid-2">
              <div class="tp-set-field">
                <label for="tp-set-lw">Grosor de trazo <strong id="tp-set-lw-val">2.2 px</strong></label>
                <input type="range" id="tp-set-lw" min="1.4" max="4.0" step="0.2" />
              </div>
              <div class="tp-set-field">
                <label for="tp-set-fs">Tamaño de texto <strong id="tp-set-fs-val">12 px</strong></label>
                <input type="range" id="tp-set-fs" min="10" max="16" step="1" />
              </div>
            </div>
            <div class="tp-set-field">
              <label for="tp-set-calib">Referencia de calibración predeterminada</label>
              <select id="tp-set-calib">
                <option value="25">Esfera radiopaca estándar (25 mm)</option>
                <option value="30">Esfera radiopaca (30 mm)</option>
                <option value="100">Regla radiográfica (100 mm)</option>
              </select>
            </div>
            <label class="tp-set-toggle">
              <span>Mostrar mini-guía visual paso a paso automáticamente<small>Despliega el diagrama SVG numerado y el paso activo al iniciar cada medición</small></span>
              <input type="checkbox" id="tp-set-autoguide" />
            </label>
          </div>

          <!-- Sección 3: Osteosíntesis -->
          <div class="tp-set-section">
            <h4 class="tp-set-section-title">3. Plantillas de Osteosíntesis</h4>
            <div class="tp-set-field">
              <label for="tp-set-imp-alpha">Opacidad inicial de placas y clavos <strong id="tp-set-imp-alpha-val">78%</strong></label>
              <input type="range" id="tp-set-imp-alpha" min="45" max="95" step="5" />
            </div>
            <label class="tp-set-toggle">
              <span>Mostrar longitudes (mm) en puntas de tornillos<small>Etiqueta cada tornillo calibrable al seleccionar una placa, clavo o fijador</small></span>
              <input type="checkbox" id="tp-set-screw-labels" />
            </label>
          </div>

          <!-- Sección 4: Legal y Privacidad -->
          <div class="tp-set-section">
            <h4 class="tp-set-section-title">4. Privacidad y Aviso Legal</h4>
            <label class="tp-set-toggle">
              <span>Recordar aceptación del aviso legal en este dispositivo<small>Evita repetir la lectura obligatoria en futuras sesiones del mismo navegador</small></span>
              <input type="checkbox" id="tp-set-rem-disc" />
            </label>
            <div>
              <button type="button" class="btn btn-ghost btn-sm" id="tp-set-view-disc">Ver Aviso Legal nuevamente</button>
            </div>
          </div>
        </div>

        <div class="tp-set-foot">
          <button type="button" class="btn btn-danger-ghost btn-sm" id="tp-set-reset">Restablecer</button>
          <div class="tp-set-foot-right">
            <button type="button" class="btn btn-ghost btn-sm" id="tp-set-cancel">Cancelar</button>
            <button type="button" class="btn btn-primary btn-sm" id="tp-set-save">Guardar cambios</button>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(this.overlay);

    this.el = {
      close: this.overlay.querySelector('#tp-set-close'),
      cancel: this.overlay.querySelector('#tp-set-cancel'),
      save: this.overlay.querySelector('#tp-set-save'),
      reset: this.overlay.querySelector('#tp-set-reset'),
      viewDisc: this.overlay.querySelector('#tp-set-view-disc'),
      surgeon: this.overlay.querySelector('#tp-set-surgeon'),
      specialty: this.overlay.querySelector('#tp-set-specialty'),
      inst: this.overlay.querySelector('#tp-set-inst'),
      watermark: this.overlay.querySelector('#tp-set-watermark'),
      lw: this.overlay.querySelector('#tp-set-lw'),
      lwVal: this.overlay.querySelector('#tp-set-lw-val'),
      fs: this.overlay.querySelector('#tp-set-fs'),
      fsVal: this.overlay.querySelector('#tp-set-fs-val'),
      calib: this.overlay.querySelector('#tp-set-calib'),
      autoGuide: this.overlay.querySelector('#tp-set-autoguide'),
      impAlpha: this.overlay.querySelector('#tp-set-imp-alpha'),
      impAlphaVal: this.overlay.querySelector('#tp-set-imp-alpha-val'),
      screwLabels: this.overlay.querySelector('#tp-set-screw-labels'),
      remDisc: this.overlay.querySelector('#tp-set-rem-disc')
    };
  }

  _bindEvents() {
    this.el.close.addEventListener('click', () => this.close());
    this.el.cancel.addEventListener('click', () => this.close());
    this.overlay.addEventListener('click', (e) => {
      if (e.target === this.overlay) this.close();
    });

    this.el.lw.addEventListener('input', () => {
      this.el.lwVal.textContent = `${parseFloat(this.el.lw.value).toFixed(1)} px`;
    });

    this.el.fs.addEventListener('input', () => {
      this.el.fsVal.textContent = `${this.el.fs.value} px`;
    });

    this.el.impAlpha.addEventListener('input', () => {
      this.el.impAlphaVal.textContent = `${this.el.impAlpha.value}%`;
    });

    this.el.viewDisc.addEventListener('click', () => {
      this.close();
      this.onShowDisclaimer();
    });

    this.el.reset.addEventListener('click', () => {
      this.settings = { ...DEFAULT_SETTINGS };
      this._populateForm();
    });

    this.el.save.addEventListener('click', () => {
      this.settings = {
        surgeonName: this.el.surgeon.value.trim(),
        specialty: this.el.specialty.value.trim() || DEFAULT_SETTINGS.specialty,
        institution: this.el.inst.value.trim(),
        showWatermarkInExport: this.el.watermark.checked,
        defaultLineWidth: sanitizeNumber(this.el.lw.value, 1.4, 4.0, 2.2),
        defaultFontSize: sanitizeNumber(this.el.fs.value, 10, 16, 12),
        defaultCalibMm: sanitizeNumber(this.el.calib.value, 1, 500, 25),
        autoShowGuide: this.el.autoGuide.checked,
        implantOpacity: sanitizeNumber(parseFloat(this.el.impAlpha.value) / 100, 0.4, 0.98, 0.78),
        showScrewLabels: this.el.screwLabels.checked,
        rememberDisclaimer: this.el.remDisc.checked
      };

      if (!this.settings.rememberDisclaimer) {
        this.clearDisclaimerAcceptance();
      } else {
        this.markDisclaimerAccepted();
      }

      this._save();
      this.onChange(this.get());
      this.close();
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.isOpen()) {
        this.close();
      }
    });
  }

  _populateForm() {
    const s = this.settings;
    this.el.surgeon.value = s.surgeonName || '';
    this.el.specialty.value = s.specialty || '';
    this.el.inst.value = s.institution || '';
    this.el.watermark.checked = Boolean(s.showWatermarkInExport);
    this.el.lw.value = s.defaultLineWidth;
    this.el.lwVal.textContent = `${Number(s.defaultLineWidth).toFixed(1)} px`;
    this.el.fs.value = s.defaultFontSize;
    this.el.fsVal.textContent = `${s.defaultFontSize} px`;
    this.el.calib.value = String(s.defaultCalibMm);
    this.el.autoGuide.checked = Boolean(s.autoShowGuide);
    const alphaPct = Math.round((s.implantOpacity || 0.78) * 100);
    this.el.impAlpha.value = alphaPct;
    this.el.impAlphaVal.textContent = `${alphaPct}%`;
    this.el.screwLabels.checked = Boolean(s.showScrewLabels);
    this.el.remDisc.checked = Boolean(s.rememberDisclaimer);
  }

  open() {
    this._populateForm();
    this.overlay.classList.remove('hidden');
  }

  close() {
    this.overlay.classList.add('hidden');
  }

  isOpen() {
    return !this.overlay.classList.contains('hidden');
  }

  /* ============================================================
     EXPORTACIÓN DE PLANIFICACIÓN A IMAGEN PNG (100% LOCAL)
     ============================================================ */

  exportPlanningPng(sourceCanvas, meta = {}) {
    if (!sourceCanvas || sourceCanvas.width === 0 || sourceCanvas.height === 0) {
      return false;
    }

    const s = this.settings;
    const includeBar = Boolean(s.showWatermarkInExport);
    const barH = includeBar ? Math.max(46, Math.round(sourceCanvas.height * 0.055)) : 0;

    const out = document.createElement('canvas');
    out.width = sourceCanvas.width;
    out.height = sourceCanvas.height + barH;
    const ctx = out.getContext('2d');

    ctx.fillStyle = '#070b12';
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(sourceCanvas, 0, 0);

    if (includeBar) {
      const y0 = sourceCanvas.height;
      ctx.fillStyle = '#0c121d';
      ctx.fillRect(0, y0, out.width, barH);
      ctx.strokeStyle = '#253349';
      ctx.lineWidth = Math.max(1, Math.round(barH * 0.03));
      ctx.beginPath();
      ctx.moveTo(0, y0);
      ctx.lineTo(out.width, y0);
      ctx.stroke();

      const padX = Math.max(16, Math.round(out.width * 0.018));
      const fontSize = Math.max(12, Math.round(barH * 0.34));
      const smallSize = Math.max(10, Math.round(barH * 0.26));

      const isEn =
        typeof window !== 'undefined' && window.TraumaPlanI18n?.getLang
          ? window.TraumaPlanI18n.getLang() === 'en'
          : typeof document !== 'undefined' && document.documentElement?.lang === 'en';
      const tr = (txt) =>
        isEn && typeof window !== 'undefined' && window.TraumaPlanI18n?.t
          ? window.TraumaPlanI18n.t(txt, 'en')
          : txt;

      const leftTitle = [
        'TraumaPlan',
        meta.regionName ? tr(meta.regionName) : '',
        meta.caseName ? `${isEn ? 'Case' : 'Caso'}: ${meta.caseName}` : ''
      ]
        .filter(Boolean)
        .join('  ·  ');

      const rightInfo = [
        s.surgeonName || '',
        s.institution || '',
        meta.calibrationText ? tr(meta.calibrationText) : '',
        new Date().toLocaleDateString(isEn ? 'en-US' : 'es-ES')
      ]
        .filter(Boolean)
        .join('  |  ');

      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#38bdf8';
      ctx.font = `700 ${fontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
      ctx.textAlign = 'left';
      ctx.fillText(leftTitle, padX, y0 + barH * 0.5);

      ctx.fillStyle = '#cbd5e1';
      ctx.font = `500 ${smallSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
      ctx.textAlign = 'right';
      ctx.fillText(rightInfo, out.width - padX, y0 + barH * 0.5);
    }

    const slug = (meta.caseName || meta.regionName || 'planificacion')
      .toLowerCase()
      .replace(/[^a-z0-9]+/gi, '_')
      .replace(/^_|_$/g, '');
    const stamp = new Date().toISOString().slice(0, 10);

    const link = document.createElement('a');
    link.download = `TraumaPlan_${slug}_${stamp}.png`;
    link.href = out.toDataURL('image/png');
    link.click();
    return true;
  }
}
