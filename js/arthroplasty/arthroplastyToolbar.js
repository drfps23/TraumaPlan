/**
 * TraumaPlan Pro — Panel Lateral Movible de Artroplastia (arthroplastyToolbar.js)
 * Cuadro flotante compacto a un lado (plegable y movible con clic izquierdo),
 * activa el arrastre global de cuadros flotantes y gestiona la licencia Pro.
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
import {
  makeElementDraggable,
  initGlobalFloatingDraggables
} from '../core/draggablePanels.js';

const PRO_STORAGE_KEY = 'traumaplan_arthroplasty_pro_v1';

const TOOLBAR_STYLES = `
  .tp-art-panel {
    position: absolute; right: 12px; top: 12px; z-index: 42;
    width: 236px; max-height: calc(100% - 76px);
    background: rgba(11, 17, 27, 0.95); border: 1px solid #38bdf8;
    border-radius: 11px; box-shadow: 0 12px 30px rgba(0, 0, 0, 0.72);
    display: flex; flex-direction: column; color: #f1f5f9; font-size: 11px;
    user-select: none;
  }
  .tp-art-panel.hidden { display: none; }
  .tp-art-head {
    display: flex; align-items: center; justify-content: space-between; gap: 6px;
    padding: 6px 8px; background: rgba(19, 28, 43, 0.92);
    border-bottom: 1px solid #253349; border-radius: 10px 10px 0 0; cursor: grab;
  }
  .tp-art-head:active { cursor: grabbing; }
  .tp-art-title { font-weight: 800; color: #fbbf24; font-size: 11.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .tp-art-head-btns { display: flex; align-items: center; gap: 4px; flex-shrink: 0; }
  .tp-art-body {
    padding: 7px 8px; overflow-y: auto; display: flex; flex-direction: column; gap: 6px;
  }
  .tp-art-panel.collapsed .tp-art-body { display: none; }
  .tp-art-panel.collapsed .tp-art-head { border-bottom: none; border-radius: 10px; }
  .tp-art-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 5px; }
  .tp-art-field { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
  .tp-art-field span { color: #94a3b8; font-weight: 700; font-size: 10px; }
  .tp-art-sel {
    width: 100%; background: #131c2b; border: 1px solid #2c3e58; border-radius: 6px;
    color: #f8fafc; padding: 3px 5px; font-size: 11px; font-weight: 700;
  }
  .tp-art-slider-row { display: flex; align-items: center; gap: 5px; }
  .tp-art-slider-row .lbl { color: #94a3b8; font-weight: 700; font-size: 10px; width: 40px; flex-shrink: 0; }
  .tp-art-range { flex: 1; min-width: 0; accent-color: #38bdf8; cursor: pointer; }
  .tp-art-val { color: #7dd3fc; font-weight: 700; font-size: 10px; width: 32px; text-align: right; flex-shrink: 0; }
  .tp-art-sep { height: 1px; background: #1e293b; margin: 1px 0; }
  .tp-art-colors { display: flex; align-items: center; gap: 4px; flex-wrap: wrap; }
  .tp-art-swatch { width: 16px; height: 16px; border-radius: 50%; border: 2px solid transparent; cursor: pointer; padding: 0; }
  .tp-art-swatch.active { border-color: #fff; transform: scale(1.15); }
  .tp-art-color-input { width: 20px; height: 20px; border: 1px solid #334155; border-radius: 5px; background: transparent; padding: 0; cursor: pointer; }
  .tp-art-actions { display: flex; flex-wrap: wrap; gap: 4px; }
  .tp-art-btn {
    background: #162235; border: 1px solid #2e4260; color: #e2e8f0;
    border-radius: 6px; padding: 3px 7px; font-size: 10.5px; font-weight: 700; cursor: pointer;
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
    border-radius: 14px; padding: 18px; color: #f1f5f9; box-shadow: 0 24px 64px rgba(0, 0, 0, 0.85);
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

function selectField(label, attr, optionsHtml) {
  return `<div class="tp-art-field"><span>${label}</span><select class="tp-art-sel" ${attr}>${optionsHtml}</select></div>`;
}

function rangeRow(label, prop, min, max, step, val, text) {
  return `<div class="tp-art-slider-row"><span class="lbl">${label}</span><input type="range" class="tp-art-range" data-range="${prop}" min="${min}" max="${max}" step="${step}" value="${val}" /><span class="tp-art-val" data-val="${prop}">${text}</span></div>`;
}

export class ArthroplastyToolbar {
  constructor(stageEl, callbacks = {}) {
    this.stageEl = stageEl;
    this.onPatch = callbacks.onPatch || (() => {});
    this.onDelete = callbacks.onDelete || (() => {});
    this.onUnlockChange = callbacks.onUnlockChange || (() => {});
    this.currentItem = null;
    this.isCollapsed = false;

    this._injectStyles();
    this._buildPanel();
    this._buildProModal();
    initGlobalFloatingDraggables();
  }

  _injectStyles() {
    if (document.getElementById('tp-art-styles')) return;
    const st = document.createElement('style');
    st.id = 'tp-art-styles';
    st.textContent = TOOLBAR_STYLES;
    document.head.appendChild(st);
  }

  _buildPanel() {
    this.bar = document.createElement('div');
    this.bar.className = 'tp-art-panel hidden';
    this.bar.innerHTML = `
      <div class="tp-art-head" title="Arrastre con clic izquierdo para mover">
        <span class="tp-art-title" id="tp-art-title">Prótesis</span>
        <div class="tp-art-head-btns">
          <button type="button" class="tp-art-btn" id="tp-art-collapse" title="Plegar / desplegar">−</button>
          <button type="button" class="tp-art-btn danger" id="tp-art-del-head" title="Eliminar prótesis">✕</button>
        </div>
      </div>
      <div class="tp-art-body" id="tp-art-body"></div>
    `;
    this.bar.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.stageEl?.appendChild(this.bar);

    this.titleEl = this.bar.querySelector('#tp-art-title');
    this.bodyEl = this.bar.querySelector('#tp-art-body');
    this.collapseBtn = this.bar.querySelector('#tp-art-collapse');

    this.collapseBtn.addEventListener('click', () => {
      this.isCollapsed = !this.isCollapsed;
      this.bar.classList.toggle('collapsed', this.isCollapsed);
      this.collapseBtn.textContent = this.isCollapsed ? '+' : '−';
    });
    this.bar.querySelector('#tp-art-del-head').addEventListener('click', () => this.onDelete());

    makeElementDraggable(this.bar);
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
    this.bodyEl.innerHTML = '';
  }

  updateLiveReadouts(item) {
    if (!item || this.bar.classList.contains('hidden')) return;
    const deg = Math.round(item.cupInclinationDeg ?? 45);
    const rng = this.bodyEl.querySelector('input[data-range="cupInclinationDeg"]');
    const lbl = this.bodyEl.querySelector('[data-val="cupInclinationDeg"]');
    if (rng) rng.value = deg;
    if (lbl) lbl.textContent = `${deg}°`;
  }

  sync(item) {
    if (!item) return this.hide();
    this.currentItem = item;
    const isHip = Boolean(HIP_SYSTEMS[item.type]);
    const spec = isHip ? HIP_SYSTEMS[item.type] : KNEE_SHOULDER_SYSTEMS[item.type];
    if (!spec) return this.hide();

    this.titleEl.textContent = `⠿ ${spec.shortName}`;

    const selects = [];
    const extraSliders = [];
    const actions = [];

    if (isHip) {
      if (spec.hasCup) {
        const scCount = Array.isArray(item.cupScrewsList) ? item.cupScrewsList.length : 0;
        const inc = Math.round(item.cupInclinationDeg ?? 45);
        selects.push(selectField('Cotilo', 'data-prop="cupMm"', buildOptions(spec.cupSizesMm, item.cupMm, (v) => `Ø${v} mm`)));
        if (spec.id !== 'hip_tha_cemented') {
          selects.push(selectField('Tornillos', 'data-screws="hip"', buildOptions([0, 1, 2, 3, 4], scCount, (v) => `${v}`)));
        }
        extraSliders.push(rangeRow('Incl.', 'cupInclinationDeg', -180, 180, 1, inc, `${inc}°`));
        actions.push('<button type="button" class="tp-art-btn" data-action="center-cup">Centrar copa</button>');
      }
      selects.push(selectField(spec.isBipolar ? 'Copa' : 'Cabeza', 'data-prop="headMm"', buildOptions(spec.headSizesMm, item.headMm, (v) => `Ø${v} mm`)));
      selects.push(selectField('Vástago', 'data-prop="stemSize"', buildOptions(spec.stemSizes, item.stemSize, (v) => (spec.id === 'hip_revision' ? `Ø${v}` : `Talla ${v}`))));
      selects.push(selectField('CCD', 'data-prop="ccdDeg"', buildOptions(spec.ccdOptions, item.ccdDeg, (v) => `${v}°`)));
      selects.push(selectField('Cuello', 'data-prop="neckOffsetMm"', buildOptions(spec.neckOffsetsMm, item.neckOffsetMm, (v) => (v > 0 ? `+${v}` : `${v}`))));
      if (!spec.isMonoblock) {
        const high = item.lateralOffsetMode === 'high';
        actions.push(`<button type="button" class="tp-art-btn ${high ? 'active' : ''}" data-toggle="lateralOffsetMode">${high ? 'High Off' : 'Std Off'}</button>`);
      }
      if (spec.id === 'hip_bipolar') {
        actions.push(`<button type="button" class="tp-art-btn ${item.cementedVariant ? 'active' : ''}" data-toggle="cementedVariant">Cemento</button>`);
      }
    } else if (item.type === 'knee_tka') {
      const angProp = item.viewMode === 'lat' ? 'tibialSlopeDeg' : 'valgusCutDeg';
      const angOpts = item.viewMode === 'lat' ? spec.slopeOptionsDeg : spec.valgusOptionsDeg;
      selects.push(selectField('Talla', 'data-prop="size"', buildOptions(spec.sizeOptions, item.size, (v) => `Talla ${v}`)));
      selects.push(selectField('Polietileno', 'data-prop="polyMm"', buildOptions(spec.polyOptionsMm, item.polyMm, (v) => `${v} mm`)));
      selects.push(selectField(item.viewMode === 'lat' ? 'Pendiente' : 'Valgo', `data-prop="${angProp}"`, buildOptions(angOpts, item[angProp], (v) => `${v}°`)));
      actions.push(`<button type="button" class="tp-art-btn active" data-toggle="viewMode">${item.viewMode === 'lat' ? 'Vista: Lat' : 'Vista: AP'}</button>`);
      actions.push(`<button type="button" class="tp-art-btn ${item.hasRevisionStem ? 'active' : ''}" data-toggle="hasRevisionStem">Vást. Rev.</button>`);
      actions.push('<button type="button" class="tp-art-btn" data-action="center-sec">Centrar tibia</button>');
    } else {
      const headOpts = item.type === 'shoulder_rsa' ? spec.glenoOptionsMm : spec.headOptionsMm;
      selects.push(selectField(item.type === 'shoulder_rsa' ? 'Glenosfera' : 'Cabeza', 'data-prop="headMm"', buildOptions(headOpts, item.headMm, (v) => `Ø${v} mm`)));
      selects.push(selectField('Vástago', 'data-prop="stemSize"', buildOptions(spec.stemSizes, item.stemSize, (v) => `Ø${v} mm`)));
      if (item.type === 'shoulder_rsa') {
        const scCount = Array.isArray(item.secScrewsList) ? item.secScrewsList.length : 0;
        selects.push(selectField('Ángulo', 'data-prop="neckShaftDeg"', buildOptions(spec.rsaAngleOptionsDeg, item.neckShaftDeg, (v) => `${v}°`)));
        selects.push(selectField('Tornillos', 'data-screws="shoulder"', buildOptions([0, 1, 2, 3, 4], scCount, (v) => `${v}`)));
      }
      if (spec.hasSecondary) {
        actions.push(`<button type="button" class="tp-art-btn" data-action="center-sec">Centrar ${spec.secondaryLabel}</button>`);
      }
    }

    const scPct = Math.round((item.sizeScale || 1) * 100);
    const wPct = Math.round((item.widthScale || 1) * 100);
    const lPct = Math.round((item.lengthScale || 1) * 100);
    const curColor = (item.color || '#38bdf8').toLowerCase();
    const swatches = PROSTHESIS_COLORS.slice(0, 6)
      .map((c) => `<button type="button" class="tp-art-swatch ${curColor === c ? 'active' : ''}" data-color="${c}" style="background:${c};" title="${c}"></button>`)
      .join('');

    actions.push(`<button type="button" class="tp-art-btn" data-action="flip">${item.flipped === -1 ? 'Izq ⇄' : 'Der ⇄'}</button>`);
    actions.push(`<button type="button" class="tp-art-btn" data-action="opacity">Opac ${Math.round((item.opacity ?? 0.85) * 100)}%</button>`);

    this.bodyEl.innerHTML = `
      <div class="tp-art-grid">${selects.join('')}</div>
      ${extraSliders.join('')}
      <div class="tp-art-sep"></div>
      ${rangeRow('Escala', 'sizeScale', 0.25, 3.0, 0.05, item.sizeScale || 1, `${scPct}%`)}
      ${rangeRow('Grosor', 'widthScale', 0.5, 2.0, 0.05, item.widthScale || 1, `${wPct}%`)}
      ${rangeRow('Largo', 'lengthScale', 0.5, 2.0, 0.05, item.lengthScale || 1, `${lPct}%`)}
      <div class="tp-art-sep"></div>
      <div class="tp-art-colors">${swatches}<input type="color" class="tp-art-color-input" data-color-picker value="${curColor}" title="Color libre" /></div>
      <div class="tp-art-actions">${actions.join('')}</div>
    `;

    this.bar.classList.remove('hidden');
    this._bindBodyEvents();
  }

  _bindBodyEvents() {
    this.bodyEl.querySelectorAll('select[data-prop]').forEach((sel) => {
      sel.addEventListener('change', () => this.onPatch({ [sel.dataset.prop]: parseFloat(sel.value) }));
    });
    this.bodyEl.querySelectorAll('select[data-screws]').forEach((sel) => {
      sel.addEventListener('change', () => {
        if (!this.currentItem) return;
        const n = parseInt(sel.value, 10);
        if (sel.dataset.screws === 'hip') this.onPatch({ cupScrewsList: ensureHipScrews(this.currentItem, n) });
        else this.onPatch({ secScrewsList: ensureShoulderScrews(this.currentItem, n) });
      });
    });
    this.bodyEl.querySelectorAll('input[data-range]').forEach((inp) => {
      inp.addEventListener('input', () => {
        const prop = inp.dataset.range;
        const val = parseFloat(inp.value);
        const lbl = this.bodyEl.querySelector(`[data-val="${prop}"]`);
        if (lbl) lbl.textContent = prop === 'cupInclinationDeg' ? `${Math.round(val)}°` : `${Math.round(val * 100)}%`;
        this.onPatch({ [prop]: val }, { silentSync: true });
      });
    });
    this.bodyEl.querySelectorAll('[data-color]').forEach((btn) => {
      btn.addEventListener('click', () => this.onPatch({ color: btn.dataset.color }));
    });
    this.bodyEl.querySelector('[data-color-picker]')?.addEventListener('input', (e) => {
      this.onPatch({ color: e.target.value }, { silentSync: true });
    });
    this.bodyEl.querySelectorAll('button[data-toggle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!this.currentItem) return;
        const key = btn.dataset.toggle;
        if (key === 'viewMode') this.onPatch({ viewMode: this.currentItem.viewMode === 'lat' ? 'ap' : 'lat' });
        else if (key === 'lateralOffsetMode') {
          this.onPatch({ lateralOffsetMode: this.currentItem.lateralOffsetMode === 'high' ? 'standard' : 'high' });
        } else this.onPatch({ [key]: !this.currentItem[key] });
      });
    });
    this.bodyEl.querySelector('[data-action="center-cup"]')?.addEventListener('click', () => {
      this.onPatch({ cupDx: 0, cupDy: 0, cupInclinationDeg: 45 });
    });
    this.bodyEl.querySelector('[data-action="center-sec"]')?.addEventListener('click', () => {
      this.onPatch({ secDx: 0, secDy: 0, secAngleDeg: 0 });
    });
    this.bodyEl.querySelector('[data-action="flip"]')?.addEventListener('click', () => {
      if (this.currentItem) this.onPatch({ flipped: this.currentItem.flipped === -1 ? 1 : -1 });
    });
    this.bodyEl.querySelector('[data-action="opacity"]')?.addEventListener('click', () => {
      if (!this.currentItem) return;
      const cur = this.currentItem.opacity ?? 0.85;
      this.onPatch({ opacity: cur > 0.75 ? 0.55 : cur > 0.45 ? 0.32 : 0.85 });
    });
  }
}
