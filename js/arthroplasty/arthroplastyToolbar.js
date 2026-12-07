/**
 * TraumaPlan Pro — Panel Lateral Movible de Artroplastia (arthroplastyToolbar.js)
 * Cuadro flotante compacto de alto contraste (plegable y movible con clic izquierdo),
 * alineado visualmente con el panel de Osteosíntesis, con barra de estado en vivo,
 * rotación fina (1°), duplicado bilateral, paleta quirúrgica y gestión de licencia Pro.
 */

import {
  HIP_SYSTEMS,
  PROSTHESIS_COLORS,
  ensureHipScrews,
  describeHipProsthesis
} from './hipProsthesisCatalog.js';
import {
  KNEE_SHOULDER_SYSTEMS,
  ensureShoulderScrews,
  describeKneeShoulderProsthesis
} from './kneeShoulderRenderer.js';
import {
  makeElementDraggable,
  initGlobalFloatingDraggables
} from '../core/draggablePanels.js';

const PRO_STORAGE_KEY = 'traumaplan_arthroplasty_pro_v1';
const DEG_PER_RAD = 180 / Math.PI;
const RAD_PER_DEG = Math.PI / 180;

const HIGH_CONTRAST_PROSTHESIS_SWATCHES = [
  '#00e5ff',
  '#ffee00',
  '#22ff66',
  '#ff6a00',
  '#ff2a85',
  '#a78bfa',
  '#f8fafc',
  '#38bdf8'
];

const TOOLBAR_STYLES = `
  .tp-art-panel {
    position: absolute; right: 12px; top: 12px; z-index: 42;
    width: 262px; max-height: calc(100% - 76px);
    background: rgba(15, 23, 36, 0.96); border: 1px solid #f59e0b;
    border-radius: 11px; box-shadow: 0 14px 32px rgba(0, 0, 0, 0.74);
    backdrop-filter: blur(8px);
    display: flex; flex-direction: column; color: #f1f5f9; font-size: 11px;
    user-select: none;
  }
  .tp-art-panel.hidden { display: none; }
  .tp-art-head {
    display: flex; align-items: center; justify-content: space-between; gap: 6px;
    padding: 6px 8px; background: rgba(19, 28, 43, 0.94);
    border-bottom: 1px solid #253349; border-radius: 10px 10px 0 0; cursor: grab;
  }
  .tp-art-head:active { cursor: grabbing; }
  .tp-art-title {
    font-weight: 800; color: #fbbf24; font-size: 11.5px;
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .tp-art-head-btns { display: flex; align-items: center; gap: 4px; flex-shrink: 0; }
  .tp-art-body {
    padding: 7px 8px; overflow-y: auto; display: flex; flex-direction: column; gap: 6px;
  }
  .tp-art-panel.collapsed .tp-art-body { display: none; }
  .tp-art-panel.collapsed .tp-art-head { border-bottom: none; border-radius: 10px; }
  .tp-art-stat {
    font-size: 11px; font-weight: 700; color: #e2e8f0; padding: 4px 6px;
    border-radius: 6px; background: #090d14; border: 1px solid #253349;
    font-variant-numeric: tabular-nums; line-height: 1.35;
  }
  .tp-art-stat strong { color: #fbbf24; }
  .tp-art-stat .uncalib { color: #f87171; font-weight: 600; margin-left: 4px; }
  .tp-art-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 5px; }
  .tp-art-field { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
  .tp-art-field span { color: #94a3b8; font-weight: 700; font-size: 10px; }
  .tp-art-sel {
    width: 100%; background: #131c2b; border: 1px solid #2c3e58; border-radius: 6px;
    color: #f8fafc; padding: 3px 5px; font-size: 11px; font-weight: 700;
  }
  .tp-art-slider-row { display: flex; align-items: center; gap: 5px; }
  .tp-art-slider-row .lbl { color: #94a3b8; font-weight: 700; font-size: 10px; width: 42px; flex-shrink: 0; }
  .tp-art-range { flex: 1; min-width: 0; accent-color: #38bdf8; cursor: pointer; margin: 0; }
  .tp-art-val { color: #7dd3fc; font-weight: 700; font-size: 10px; width: 34px; text-align: right; flex-shrink: 0; font-variant-numeric: tabular-nums; }
  .tp-art-sep { height: 1px; background: #1e293b; margin: 1px 0; }
  .tp-art-sub-lbl { font-size: 9.5px; color: #94a3b8; font-weight: 700; }
  .tp-art-colors { display: flex; align-items: center; gap: 4px; flex-wrap: wrap; }
  .tp-art-swatch {
    width: 17px; height: 17px; border-radius: 50%; border: 2px solid rgba(2, 6, 14, 0.72);
    cursor: pointer; padding: 0; box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.22);
    transition: transform 0.1s ease;
  }
  .tp-art-swatch.active { border-color: #ffffff; transform: scale(1.16); box-shadow: 0 0 0 1.5px #00e5ff; }
  .tp-art-color-input {
    width: 21px; height: 21px; border: 1px solid #475569; border-radius: 5px;
    background: transparent; padding: 0; cursor: pointer;
  }
  .tp-art-actions { display: flex; flex-wrap: wrap; gap: 4px; }
  .tp-art-btn {
    background: #182233; border: 1px solid #364b6b; color: #f1f5f9;
    border-radius: 6px; padding: 3px 7px; font-size: 10.5px; font-weight: 700;
    cursor: pointer; white-space: nowrap;
  }
  .tp-art-btn:hover { background: #24344d; border-color: #fbbf24; color: #fff; }
  .tp-art-btn.active { background: rgba(245, 158, 11, 0.22); border-color: #f59e0b; color: #fde68a; }
  .tp-art-btn.view-btn { background: rgba(14, 165, 233, 0.2); border-color: #38bdf8; color: #bae6fd; }
  .tp-art-btn.danger { background: rgba(239, 68, 68, 0.14); border-color: rgba(239, 68, 68, 0.45); color: #fca5a5; }
  .tp-art-btn.danger:hover { background: rgba(239, 68, 68, 0.28); color: #fff; }

  .tp-pro-overlay {
    position: fixed; inset: 0; z-index: 1620;
    background: rgba(3, 6, 12, 0.86); backdrop-filter: blur(6px);
    display: flex; align-items: center; justify-content: center;
    padding: max(14px, env(safe-area-inset-top)) max(14px, env(safe-area-inset-right)) max(14px, env(safe-area-inset-bottom)) max(14px, env(safe-area-inset-left));
  }
  .tp-pro-overlay.hidden { display: none; }
  .tp-pro-card {
    width: min(460px, 100%); max-height: 90dvh; overflow-y: auto;
    background: #0f1724; border: 1px solid rgba(245, 158, 11, 0.72);
    border-radius: 15px; padding: 18px; color: #f1f5f9;
    box-shadow: 0 26px 68px rgba(0, 0, 0, 0.85), 0 0 0 1px rgba(245, 158, 11, 0.14);
    animation: tpProPop 0.16s ease-out;
  }
  @keyframes tpProPop {
    from { opacity: 0; transform: translateY(6px) scale(0.985); }
    to { opacity: 1; transform: translateY(0) scale(1); }
  }
  .tp-pro-badge {
    display: inline-block; padding: 3px 9px; border-radius: 999px;
    background: rgba(245, 158, 11, 0.18); border: 1px solid rgba(245, 158, 11, 0.55);
    color: #fcd34d; font-size: 10.5px; font-weight: 800; letter-spacing: 0.35px; margin-bottom: 8px;
  }
  .tp-pro-card h3 { margin: 0 0 6px; font-size: 17px; font-weight: 800; color: #f8fafc; }
  .tp-pro-card p { margin: 0 0 10px; font-size: 12.5px; color: #94a3b8; line-height: 1.5; }
  .tp-pro-list { margin: 0 0 14px; padding-left: 18px; font-size: 12.5px; color: #cbd5e1; line-height: 1.55; }
  .tp-pro-list li { margin-bottom: 4px; }
  .tp-pro-actions { display: flex; justify-content: flex-end; gap: 8px; flex-wrap: wrap; }
`;

export function isArthroplastyProUnlocked() {
  try { return localStorage.getItem(PRO_STORAGE_KEY) === 'unlocked'; } catch { return true; }
}

export function setArthroplastyProUnlocked(unlocked) {
  try { localStorage.setItem(PRO_STORAGE_KEY, unlocked ? 'unlocked' : 'locked'); } catch {}
}

function normalizeDeg180(deg) {
  let d = ((deg + 180) % 360 + 360) % 360 - 180;
  return Math.abs(d) < 0.05 ? 0 : d;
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

function buildPaletteSwatches(curColor) {
  const palette = Array.from(
    new Set([
      ...HIGH_CONTRAST_PROSTHESIS_SWATCHES,
      ...(Array.isArray(PROSTHESIS_COLORS) ? PROSTHESIS_COLORS.map((c) => c.toLowerCase()) : [])
    ])
  ).slice(0, 8);
  const cur = (curColor || '#00e5ff').toLowerCase();
  return palette
    .map((c) => `<button type="button" class="tp-art-swatch ${cur === c ? 'active' : ''}" data-color="${c}" style="background:${c};" title="Color ${c}"></button>`)
    .join('');
}

export class ArthroplastyToolbar {
  constructor(stageEl, callbacks = {}) {
    this.stageEl = stageEl;
    this.onPatch = callbacks.onPatch || (() => {});
    this.onDelete = callbacks.onDelete || (() => {});
    this.onDuplicate = callbacks.onDuplicate || null;
    this.onUnlockChange = callbacks.onUnlockChange || (() => {});
    this.getCalibration = callbacks.getCalibration || (() => null);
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
        <span class="tp-art-title" id="tp-art-title">⠿ Prótesis</span>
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
    this.proOverlay.setAttribute('role', 'dialog');
    this.proOverlay.setAttribute('aria-modal', 'true');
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

  _formatStatHtml(item) {
    const isHip = Boolean(HIP_SYSTEMS[item.type]);
    const deg = normalizeDeg180((item.angleRad || 0) * DEG_PER_RAD);
    const cal = this.getCalibration();
    const unit = cal?.unit === 'cm' ? 'cm' : 'mm';
    const calTag = cal?.isCalibrated?.() ? '' : `<span class="uncalib">(sin ${unit})</span>`;
    const descObj = isHip ? describeHipProsthesis(item) : describeKneeShoulderProsthesis(item);
    const title = typeof descObj === 'string' ? descObj : (descObj?.title || item.type);
    const extraCup =
      isHip && HIP_SYSTEMS[item.type]?.hasCup
        ? ` · Incl. <strong>${Math.round(item.cupInclinationDeg ?? 45)}°</strong>`
        : '';
    return `${title}${extraCup} · <strong>${deg.toFixed(0)}°</strong>${calTag}`;
  }

  updateLiveReadouts(item) {
    if (!item || this.bar.classList.contains('hidden')) return;
    const deg = Math.round(item.cupInclinationDeg ?? 45);
    const cupRng = this.bodyEl.querySelector('input[data-range="cupInclinationDeg"]');
    const cupLbl = this.bodyEl.querySelector('[data-val="cupInclinationDeg"]');
    if (cupRng) cupRng.value = String(deg);
    if (cupLbl) cupLbl.textContent = `${deg}°`;

    const scVal = Number(item.sizeScale || 1.0);
    const scRng = this.bodyEl.querySelector('input[data-range="sizeScale"]');
    const scLbl = this.bodyEl.querySelector('[data-val="sizeScale"]');
    if (scRng) scRng.value = String(scVal);
    if (scLbl) scLbl.textContent = `${Math.round(scVal * 100)}%`;

    const statEl = this.bodyEl.querySelector('#tp-art-stat-val');
    if (statEl) statEl.innerHTML = this._formatStatHtml(item);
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
    const topBtns = [];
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
        topBtns.push('<button type="button" class="tp-art-btn" data-action="center-cup">Centrar copa</button>');
      }
      selects.push(selectField(spec.isBipolar ? 'Copa' : 'Cabeza', 'data-prop="headMm"', buildOptions(spec.headSizesMm, item.headMm, (v) => `Ø${v} mm`)));
      selects.push(selectField('Vástago', 'data-prop="stemSize"', buildOptions(spec.stemSizes, item.stemSize, (v) => (spec.id === 'hip_revision' ? `Ø${v}` : `Talla ${v}`))));
      selects.push(selectField('CCD', 'data-prop="ccdDeg"', buildOptions(spec.ccdOptions, item.ccdDeg, (v) => `${v}°`)));
      selects.push(selectField('Cuello', 'data-prop="neckOffsetMm"', buildOptions(spec.neckOffsetsMm, item.neckOffsetMm, (v) => (v > 0 ? `+${v}` : `${v}`))));
      if (!spec.isMonoblock) {
        const high = item.lateralOffsetMode === 'high';
        topBtns.push(`<button type="button" class="tp-art-btn ${high ? 'active' : ''}" data-toggle="lateralOffsetMode">${high ? 'High Off' : 'Std Off'}</button>`);
      }
      if (spec.id === 'hip_bipolar') {
        topBtns.push(`<button type="button" class="tp-art-btn ${item.cementedVariant ? 'active' : ''}" data-toggle="cementedVariant">Cemento</button>`);
      }
    } else if (item.type === 'knee_tka') {
      const angProp = item.viewMode === 'lat' ? 'tibialSlopeDeg' : 'valgusCutDeg';
      const angOpts = item.viewMode === 'lat' ? spec.slopeOptionsDeg : spec.valgusOptionsDeg;
      selects.push(selectField('Talla', 'data-prop="size"', buildOptions(spec.sizeOptions, item.size, (v) => `Talla ${v}`)));
      selects.push(selectField('Polietileno', 'data-prop="polyMm"', buildOptions(spec.polyOptionsMm, item.polyMm, (v) => `${v} mm`)));
      selects.push(selectField(item.viewMode === 'lat' ? 'Pendiente' : 'Valgo', `data-prop="${angProp}"`, buildOptions(angOpts, item[angProp], (v) => `${v}°`)));
      topBtns.push(`<button type="button" class="tp-art-btn view-btn" id="tp-art-view" data-toggle="viewMode">${item.viewMode === 'lat' ? 'Vista: Lateral' : 'Vista: AP'}</button>`);
      topBtns.push(`<button type="button" class="tp-art-btn ${item.hasRevisionStem ? 'active' : ''}" data-toggle="hasRevisionStem">Vást. Rev.</button>`);
      topBtns.push('<button type="button" class="tp-art-btn" data-action="center-sec">Centrar tibia</button>');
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
        topBtns.push(`<button type="button" class="tp-art-btn" data-action="center-sec">Centrar ${spec.secondaryLabel}</button>`);
      }
    }

    const scPct = Math.round((item.sizeScale || 1) * 100);
    const wPct = Math.round((item.widthScale || 1) * 100);
    const lPct = Math.round((item.lengthScale || 1) * 100);
    const curColor = (item.color || '#00e5ff').toLowerCase();
    const swatches = buildPaletteSwatches(curColor);
    const curOpacity = item.opacity ?? 0.85;

    actions.push(`<button type="button" class="tp-art-btn" data-action="flip">${item.flipped === -1 ? 'Izq ⇄' : 'Der ⇄'}</button>`);
    actions.push('<button type="button" class="tp-art-btn" data-action="rot-l">↶ 1°</button>');
    actions.push('<button type="button" class="tp-art-btn" data-action="rot-r">1° ↷</button>');
    actions.push(`<button type="button" class="tp-art-btn ${curOpacity < 0.7 ? 'active' : ''}" data-action="opacity" title="Opacidad actual: ${Math.round(curOpacity * 100)}%">Transp.</button>`);
    if (typeof this.onDuplicate === 'function') {
      actions.push('<button type="button" class="tp-art-btn" data-action="dup">Duplicar</button>');
    }

    this.bodyEl.innerHTML = `
      <div class="tp-art-stat" id="tp-art-stat-val">${this._formatStatHtml(item)}</div>
      ${topBtns.length ? `<div class="tp-art-actions">${topBtns.join('')}</div>` : ''}
      <div class="tp-art-grid">${selects.join('')}</div>
      ${extraSliders.join('')}
      <div class="tp-art-sep"></div>
      ${rangeRow('Escala', 'sizeScale', 0.25, 3.0, 0.05, item.sizeScale || 1, `${scPct}%`)}
      ${rangeRow('Grosor', 'widthScale', 0.5, 2.0, 0.05, item.widthScale || 1, `${wPct}%`)}
      ${rangeRow('Largo', 'lengthScale', 0.5, 2.0, 0.05, item.lengthScale || 1, `${lPct}%`)}
      <div class="tp-art-sep"></div>
      <div class="tp-art-sub-lbl">Color de la prótesis (alto contraste)</div>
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
        if (this.currentItem) {
          const statEl = this.bodyEl.querySelector('#tp-art-stat-val');
          if (statEl) statEl.innerHTML = this._formatStatHtml(this.currentItem);
        }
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
    this.bodyEl.querySelector('[data-action="rot-l"]')?.addEventListener('click', () => {
      if (!this.currentItem) return;
      this.onPatch({ angleRad: (this.currentItem.angleRad || 0) - 1 * RAD_PER_DEG }, { silentSync: true });
      this.updateLiveReadouts(this.currentItem);
    });
    this.bodyEl.querySelector('[data-action="rot-r"]')?.addEventListener('click', () => {
      if (!this.currentItem) return;
      this.onPatch({ angleRad: (this.currentItem.angleRad || 0) + 1 * RAD_PER_DEG }, { silentSync: true });
      this.updateLiveReadouts(this.currentItem);
    });
    this.bodyEl.querySelector('[data-action="opacity"]')?.addEventListener('click', () => {
      if (!this.currentItem) return;
      const cur = this.currentItem.opacity ?? 0.85;
      this.onPatch({ opacity: cur < 0.7 ? 0.86 : 0.44 });
    });
    this.bodyEl.querySelector('[data-action="dup"]')?.addEventListener('click', () => {
      this.onDuplicate?.();
    });
  }
}
