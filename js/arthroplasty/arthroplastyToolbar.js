/**
 * TraumaPlan Pro — Barra Contextual y Compuerta de Licencia (arthroplastyToolbar.js)
 * Controles en vivo para prótesis (Cadera, Rodilla, Hombro): color libre, escala amplia,
 * ancho/grosor, longitud, inclinación libre de copa (-180° a 180°), offset y tornillos (0–4).
 */

import {
  HIP_SYSTEMS,
  PROSTHESIS_COLORS,
  ensureHipScrews
} from './hipProsthesisCatalog.js';
import {
  KNEE_SHOULDER_SYSTEMS,
  ensureShoulderScrews
} from './kneeShoulderRenderer.js';

const PRO_STORAGE_KEY = 'traumaplan_arthroplasty_pro_v1';

const TOOLBAR_STYLES = `
  .tp-art-bar {
    position: absolute; left: 50%; bottom: 58px; transform: translateX(-50%);
    z-index: 42; max-width: calc(100% - 18px);
    background: rgba(11, 17, 27, 0.96); border: 1px solid #38bdf8;
    border-radius: 11px; padding: 7px 10px;
    box-shadow: 0 12px 32px rgba(0, 0, 0, 0.75);
    display: flex; flex-direction: column; gap: 6px;
    color: #f1f5f9; font-size: 11.5px;
  }
  .tp-art-bar.hidden { display: none; }
  .tp-art-row { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; }
  .tp-art-title {
    font-weight: 800; color: #fbbf24; padding-right: 6px;
    border-right: 1px solid #253349; white-space: nowrap;
  }
  .tp-art-grp { display: inline-flex; align-items: center; gap: 4px; white-space: nowrap; }
  .tp-art-grp label { color: #94a3b8; font-weight: 700; font-size: 10.5px; }
  .tp-art-sel {
    background: #131c2b; border: 1px solid #2c3e58; border-radius: 6px;
    color: #f8fafc; padding: 3px 5px; font-size: 11px; font-weight: 700;
  }
  .tp-art-range { width: 58px; accent-color: #38bdf8; cursor: pointer; }
  .tp-art-val { color: #7dd3fc; font-weight: 700; font-size: 10.5px; min-width: 30px; }
  .tp-art-swatch {
    width: 16px; height: 16px; border-radius: 50%; border: 2px solid transparent;
    cursor: pointer; padding: 0;
  }
  .tp-art-swatch.active { border-color: #fff; transform: scale(1.15); }
  .tp-art-color-input {
    width: 20px; height: 20px; border: 1px solid #334155; border-radius: 5px;
    background: transparent; padding: 0; cursor: pointer;
  }
  .tp-art-btn {
    background: #162235; border: 1px solid #2e4260; color: #e2e8f0;
    border-radius: 6px; padding: 3px 7px; font-size: 11px; font-weight: 700; cursor: pointer;
  }
  .tp-art-btn:hover { border-color: #38bdf8; color: #fff; }
  .tp-art-btn.active { background: rgba(14, 165, 233, 0.22); border-color: #38bdf8; color: #7dd3fc; }
  .tp-art-btn.danger { border-color: rgba(244, 63, 94, 0.5); color: #fda4af; }
  .tp-art-btn.danger:hover { background: rgba(244, 63, 94, 0.2); }

  .tp-pro-overlay {
    position: fixed; inset: 0; z-index: 1620;
    background: rgba(4, 7, 12, 0.86); backdrop-filter: blur(5px);
    display: flex; align-items: center; justify-content: center; padding: 14px;
  }
  .tp-pro-overlay.hidden { display: none; }
  .tp-pro-card {
    width: min(460px, 100%); background: #101723; border: 1px solid #f59e0b;
    border-radius: 14px; padding: 18px; color: #f1f5f9;
    box-shadow: 0 24px 64px rgba(0, 0, 0, 0.85);
  }
  .tp-pro-badge {
    display: inline-block; padding: 3px 8px; border-radius: 999px;
    background: rgba(245, 158, 11, 0.18); border: 1px solid rgba(245, 158, 11, 0.55);
    color: #fcd34d; font-size: 10.5px; font-weight: 800; margin-bottom: 8px;
  }
  .tp-pro-card h3 { margin: 0 0 6px; font-size: 17px; color: #f8fafc; }
  .tp-pro-card p { margin: 0 0 10px; font-size: 12.5px; color: #94a3b8; line-height: 1.5; }
  .tp-pro-list { margin: 0 0 14px; padding-left: 18px; font-size: 12.5px; color: #cbd5e1; line-height: 1.55; }
  .tp-pro-actions { display: flex; justify-content: flex-end; gap: 8px; flex-wrap: wrap; }
`;

export function isArthroplastyProUnlocked() {
  try { return localStorage.getItem(PRO_STORAGE_KEY) === 'unlocked'; } catch { return true; }
}

export function setArthroplastyProUnlocked(unlocked) {
  try { localStorage.setItem(PRO_STORAGE_KEY, unlocked ? 'unlocked' : 'locked'); } catch {}
}

function buildOptions(arr, selectedVal, fmt = (v) => String(v)) {
  return arr
    .map((v) => `<option value="${v}" ${String(v) === String(selectedVal) ? 'selected' : ''}>${fmt(v)}</option>`)
    .join('');
}

export class ArthroplastyToolbar {
  constructor(stageEl, callbacks = {}) {
    this.stageEl = stageEl;
    this.onPatch = callbacks.onPatch || (() => {});
    this.onDelete = callbacks.onDelete || (() => {});
    this.onUnlockChange = callbacks.onUnlockChange || (() => {});
    this.currentItem = null;

    this._injectStyles();
    this._buildBar();
    this._buildProModal();
  }

  _injectStyles() {
    if (document.getElementById('tp-art-styles')) return;
    const st = document.createElement('style');
    st.id = 'tp-art-styles';
    st.textContent = TOOLBAR_STYLES;
    document.head.appendChild(st);
  }

  _buildBar() {
    this.bar = document.createElement('div');
    this.bar.className = 'tp-art-bar hidden';
    this.bar.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.stageEl?.appendChild(this.bar);
  }

  _buildProModal() {
    this.proOverlay = document.createElement('div');
    this.proOverlay.className = 'tp-pro-overlay hidden';
    this.proOverlay.innerHTML = `
      <div class="tp-pro-card">
        <span class="tp-pro-badge">MÓDULO PRO · ARTROPLASTIA</span>
        <h3>Planificación Avanzada de Prótesis</h3>
        <p>Este módulo forma parte de <strong>TraumaPlan Pro</strong> (preparado para App Store y Google Play).</p>
        <ul class="tp-pro-list">
          <li><strong>Cadera:</strong> Thompson, Austin-Moore, Bipolar, ATC y Revisión con copa y tornillos orientables.</li>
          <li><strong>Rodilla:</strong> PTR AP/Lateral con tibia independiente, valgo y pendiente tibial.</li>
          <li><strong>Hombro:</strong> Hemi, Total Anatómica e Inversa (RSA) con tornillos de metaglena orientables.</li>
        </ul>
        <div class="tp-pro-actions">
          <button type="button" class="btn btn-ghost btn-sm" id="tp-pro-close">Ahora no</button>
          <button type="button" class="btn btn-primary btn-sm" id="tp-pro-unlock">Activar Acceso Pro (Prueba Local)</button>
        </div>
      </div>`;
    document.body.appendChild(this.proOverlay);
    this.proOverlay.addEventListener('click', (e) => { if (e.target === this.proOverlay) this.closeProModal(); });
    this.proOverlay.querySelector('#tp-pro-close').addEventListener('click', () => this.closeProModal());
    this.proOverlay.querySelector('#tp-pro-unlock').addEventListener('click', () => {
      setArthroplastyProUnlocked(true);
      this.closeProModal();
      this.onUnlockChange(true);
      if (typeof this._pendingProAction === 'function') {
        const fn = this._pendingProAction;
        this._pendingProAction = null;
        fn();
      }
    });
  }

  openProModal(onAfterUnlock = null) {
    this._pendingProAction = onAfterUnlock;
    this.proOverlay.classList.remove('hidden');
  }
  closeProModal() { this.proOverlay.classList.add('hidden'); }
  isProModalOpen() { return !this.proOverlay.classList.contains('hidden'); }

  hide() {
    this.currentItem = null;
    this.bar.classList.add('hidden');
    this.bar.innerHTML = '';
  }

  /**
   * Actualiza valores numéricos/sliders en vivo sin reconstruir la barra (ideal al rotar sobre el lienzo).
   */
  updateLiveReadouts(item) {
    if (!item || this.bar.classList.contains('hidden')) return;
    const deg = Math.round(item.cupInclinationDeg ?? 45);
    const rng = this.bar.querySelector('input[data-range="cupInclinationDeg"]');
    const lbl = this.bar.querySelector('[data-val="cupInclinationDeg"]');
    if (rng) rng.value = deg;
    if (lbl) lbl.textContent = `${deg}°`;
  }

  sync(item) {
    if (!item) return this.hide();
    this.currentItem = item;
    const isHip = Boolean(HIP_SYSTEMS[item.type]);
    const spec = isHip ? HIP_SYSTEMS[item.type] : KNEE_SHOULDER_SYSTEMS[item.type];
    if (!spec) return this.hide();

    // FILA 1: Parámetros clínicos del sistema
    const r1 = [`<span class="tp-art-title">${spec.shortName}</span>`];
    if (isHip) {
      if (spec.hasCup) {
        const scCount = Array.isArray(item.cupScrewsList) ? item.cupScrewsList.length : 0;
        const inc = Math.round(item.cupInclinationDeg ?? 45);
        r1.push(`<span class="tp-art-grp"><label>Cotilo</label><select class="tp-art-sel" data-prop="cupMm">${buildOptions(spec.cupSizesMm, item.cupMm, (v) => `Ø${v}`)}</select></span>`);
        r1.push(`<span class="tp-art-grp"><label>Incl.</label><input type="range" class="tp-art-range" data-range="cupInclinationDeg" min="-180" max="180" step="1" value="${inc}" /><span class="tp-art-val" data-val="cupInclinationDeg">${inc}°</span></span>`);
        if (spec.id !== 'hip_tha_cemented') {
          r1.push(`<span class="tp-art-grp"><label>Torn.</label><select class="tp-art-sel" data-screws="hip">${buildOptions([0, 1, 2, 3, 4], scCount)}</select></span>`);
        }
        r1.push(`<button type="button" class="tp-art-btn" data-action="center-cup" title="Centrar copa en el COR">Centrar copa</button>`);
      }
      r1.push(`<span class="tp-art-grp"><label>${spec.isBipolar ? 'Copa' : 'Cab.'}</label><select class="tp-art-sel" data-prop="headMm">${buildOptions(spec.headSizesMm, item.headMm, (v) => `Ø${v}`)}</select></span>`);
      r1.push(`<span class="tp-art-grp"><label>Vást.</label><select class="tp-art-sel" data-prop="stemSize">${buildOptions(spec.stemSizes, item.stemSize, (v) => (spec.id === 'hip_revision' ? `Ø${v}` : `T${v}`))}</select></span>`);
      r1.push(`<span class="tp-art-grp"><label>CCD</label><select class="tp-art-sel" data-prop="ccdDeg">${buildOptions(spec.ccdOptions, item.ccdDeg, (v) => `${v}°`)}</select></span>`);
      r1.push(`<span class="tp-art-grp"><label>Cuello</label><select class="tp-art-sel" data-prop="neckOffsetMm">${buildOptions(spec.neckOffsetsMm, item.neckOffsetMm, (v) => (v > 0 ? `+${v}` : `${v}`))}</select></span>`);
      if (!spec.isMonoblock) {
        const high = item.lateralOffsetMode === 'high';
        r1.push(`<button type="button" class="tp-art-btn ${high ? 'active' : ''}" data-toggle="lateralOffsetMode">${high ? 'High Off' : 'Std Off'}</button>`);
      }
      if (spec.id === 'hip_bipolar') {
        r1.push(`<button type="button" class="tp-art-btn ${item.cementedVariant ? 'active' : ''}" data-toggle="cementedVariant">Cemento</button>`);
      }
    } else if (item.type === 'knee_tka') {
      r1.push(`<button type="button" class="tp-art-btn active" data-toggle="viewMode">${item.viewMode === 'lat' ? 'Vista: Lateral' : 'Vista: AP'}</button>`);
      r1.push(`<span class="tp-art-grp"><label>Talla</label><select class="tp-art-sel" data-prop="size">${buildOptions(spec.sizeOptions, item.size, (v) => `T${v}`)}</select></span>`);
      r1.push(`<span class="tp-art-grp"><label>PE</label><select class="tp-art-sel" data-prop="polyMm">${buildOptions(spec.polyOptionsMm, item.polyMm, (v) => `${v}mm`)}</select></span>`);
      const angProp = item.viewMode === 'lat' ? 'tibialSlopeDeg' : 'valgusCutDeg';
      const angOpts = item.viewMode === 'lat' ? spec.slopeOptionsDeg : spec.valgusOptionsDeg;
      r1.push(`<span class="tp-art-grp"><label>${item.viewMode === 'lat' ? 'Slope' : 'Valgo'}</label><select class="tp-art-sel" data-prop="${angProp}">${buildOptions(angOpts, item[angProp], (v) => `${v}°`)}</select></span>`);
      r1.push(`<button type="button" class="tp-art-btn ${item.hasRevisionStem ? 'active' : ''}" data-toggle="hasRevisionStem">Vást. Rev.</button>`);
      r1.push(`<button type="button" class="tp-art-btn" data-action="center-sec">Centrar tibia</button>`);
    } else {
      const headOpts = item.type === 'shoulder_rsa' ? spec.glenoOptionsMm : spec.headOptionsMm;
      r1.push(`<span class="tp-art-grp"><label>${item.type === 'shoulder_rsa' ? 'Gleno.' : 'Cab.'}</label><select class="tp-art-sel" data-prop="headMm">${buildOptions(headOpts, item.headMm, (v) => `Ø${v}`)}</select></span>`);
      r1.push(`<span class="tp-art-grp"><label>Vást.</label><select class="tp-art-sel" data-prop="stemSize">${buildOptions(spec.stemSizes, item.stemSize, (v) => `Ø${v}`)}</select></span>`);
      if (item.type === 'shoulder_rsa') {
        const scCount = Array.isArray(item.secScrewsList) ? item.secScrewsList.length : 0;
        r1.push(`<span class="tp-art-grp"><label>Áng.</label><select class="tp-art-sel" data-prop="neckShaftDeg">${buildOptions(spec.rsaAngleOptionsDeg, item.neckShaftDeg, (v) => `${v}°`)}</select></span>`);
        r1.push(`<span class="tp-art-grp"><label>Torn.</label><select class="tp-art-sel" data-screws="shoulder">${buildOptions([0, 1, 2, 3, 4], scCount)}</select></span>`);
      }
      if (spec.hasSecondary) {
        r1.push(`<button type="button" class="tp-art-btn" data-action="center-sec">Centrar ${spec.secondaryLabel}</button>`);
      }
    }

    // FILA 2: Tamaño libre, Grosor, Longitud, Color, Lado, Opacidad y Borrar
    const scPct = Math.round((item.sizeScale || 1) * 100);
    const wPct = Math.round((item.widthScale || 1) * 100);
    const lPct = Math.round((item.lengthScale || 1) * 100);
    const curColor = (item.color || '#38bdf8').toLowerCase();

    const swatches = PROSTHESIS_COLORS.slice(0, 6)
      .map((c) => `<button type="button" class="tp-art-swatch ${curColor === c ? 'active' : ''}" data-color="${c}" style="background:${c};" title="Color ${c}"></button>`)
      .join('');

    const r2 = [
      `<span class="tp-art-grp"><label>Escala</label><input type="range" class="tp-art-range" data-range="sizeScale" min="0.25" max="3.0" step="0.05" value="${item.sizeScale || 1}" /><span class="tp-art-val" data-val="sizeScale">${scPct}%</span></span>`,
      `<span class="tp-art-grp"><label>Grosor</label><input type="range" class="tp-art-range" data-range="widthScale" min="0.5" max="2.0" step="0.05" value="${item.widthScale || 1}" /><span class="tp-art-val" data-val="widthScale">${wPct}%</span></span>`,
      `<span class="tp-art-grp"><label>Largo</label><input type="range" class="tp-art-range" data-range="lengthScale" min="0.5" max="2.0" step="0.05" value="${item.lengthScale || 1}" /><span class="tp-art-val" data-val="lengthScale">${lPct}%</span></span>`,
      `<span class="tp-art-grp"><label>Color</label>${swatches}<input type="color" class="tp-art-color-input" data-color-picker value="${curColor}" title="Elegir cualquier color" /></span>`,
      `<button type="button" class="tp-art-btn" data-action="flip">${item.flipped === -1 ? 'Izq ⇄' : 'Der ⇄'}</button>`,
      `<button type="button" class="tp-art-btn" data-action="opacity">Opac ${Math.round((item.opacity ?? 0.85) * 100)}%</button>`,
      `<button type="button" class="tp-art-btn danger" data-action="delete" title="Eliminar prótesis">✕</button>`
    ];

    this.bar.innerHTML = `<div class="tp-art-row">${r1.join('')}</div><div class="tp-art-row">${r2.join('')}</div>`;
    this.bar.classList.remove('hidden');
    this._bindBarEvents();
  }

  _bindBarEvents() {
    this.bar.querySelectorAll('select[data-prop]').forEach((sel) => {
      sel.addEventListener('change', () => this.onPatch({ [sel.dataset.prop]: parseFloat(sel.value) }));
    });

    this.bar.querySelectorAll('select[data-screws]').forEach((sel) => {
      sel.addEventListener('change', () => {
        if (!this.currentItem) return;
        const n = parseInt(sel.value, 10);
        if (sel.dataset.screws === 'hip') {
          this.onPatch({ cupScrewsList: ensureHipScrews(this.currentItem, n) });
        } else {
          this.onPatch({ secScrewsList: ensureShoulderScrews(this.currentItem, n) });
        }
      });
    });

    this.bar.querySelectorAll('input[data-range]').forEach((inp) => {
      inp.addEventListener('input', () => {
        const prop = inp.dataset.range;
        const val = parseFloat(inp.value);
        const lbl = this.bar.querySelector(`[data-val="${prop}"]`);
        if (lbl) lbl.textContent = prop === 'cupInclinationDeg' ? `${Math.round(val)}°` : `${Math.round(val * 100)}%`;
        this.onPatch({ [prop]: val }, { silentSync: true });
      });
    });

    this.bar.querySelectorAll('[data-color]').forEach((btn) => {
      btn.addEventListener('click', () => this.onPatch({ color: btn.dataset.color }));
    });

    this.bar.querySelector('[data-color-picker]')?.addEventListener('input', (e) => {
      this.onPatch({ color: e.target.value }, { silentSync: true });
    });

    this.bar.querySelectorAll('button[data-toggle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!this.currentItem) return;
        const key = btn.dataset.toggle;
        if (key === 'viewMode') {
          this.onPatch({ viewMode: this.currentItem.viewMode === 'lat' ? 'ap' : 'lat' });
        } else if (key === 'lateralOffsetMode') {
          this.onPatch({ lateralOffsetMode: this.currentItem.lateralOffsetMode === 'high' ? 'standard' : 'high' });
        } else {
          this.onPatch({ [key]: !this.currentItem[key] });
        }
      });
    });

    this.bar.querySelector('[data-action="center-cup"]')?.addEventListener('click', () => {
      this.onPatch({ cupDx: 0, cupDy: 0, cupInclinationDeg: 45 });
    });
    this.bar.querySelector('[data-action="center-sec"]')?.addEventListener('click', () => {
      this.onPatch({ secDx: 0, secDy: 0, secAngleDeg: 0 });
    });
    this.bar.querySelector('[data-action="flip"]')?.addEventListener('click', () => {
      if (this.currentItem) this.onPatch({ flipped: this.currentItem.flipped === -1 ? 1 : -1 });
    });
    this.bar.querySelector('[data-action="opacity"]')?.addEventListener('click', () => {
      if (!this.currentItem) return;
      const cur = this.currentItem.opacity ?? 0.85;
      this.onPatch({ opacity: cur > 0.75 ? 0.55 : cur > 0.45 ? 0.32 : 0.85 });
    });
    this.bar.querySelector('[data-action="delete"]')?.addEventListener('click', () => this.onDelete());
  }
}
