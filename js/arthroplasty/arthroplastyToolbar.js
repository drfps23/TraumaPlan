/**
 * TraumaPlan Pro — Barra Contextual y Compuerta de Licencia (arthroplastyToolbar.js)
 * Renderiza los controles editables de la prótesis seleccionada (Cadera, Rodilla u Hombro)
 * y gestiona el estado de licencia Pro preparado para compras integradas (App Store / Google Play).
 */

import { HIP_SYSTEMS } from './hipProsthesisCatalog.js';
import { KNEE_SHOULDER_SYSTEMS } from './kneeShoulderRenderer.js';

const PRO_STORAGE_KEY = 'traumaplan_arthroplasty_pro_v1';

const TOOLBAR_STYLES = `
  .tp-art-bar {
    position: absolute;
    left: 50%;
    bottom: 58px;
    transform: translateX(-50%);
    z-index: 42;
    max-width: calc(100% - 24px);
    background: rgba(11, 17, 27, 0.96);
    border: 1px solid #38bdf8;
    border-radius: 11px;
    padding: 7px 10px;
    box-shadow: 0 12px 32px rgba(0, 0, 0, 0.72);
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
    color: #f1f5f9;
    font-size: 11.5px;
  }
  .tp-art-bar.hidden { display: none; }
  .tp-art-title {
    font-weight: 800;
    color: #fbbf24;
    padding-right: 6px;
    border-right: 1px solid #253349;
    white-space: nowrap;
  }
  .tp-art-grp {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    white-space: nowrap;
  }
  .tp-art-grp label { color: #94a3b8; font-weight: 700; font-size: 11px; }
  .tp-art-sel {
    background: #131c2b;
    border: 1px solid #2c3e58;
    border-radius: 6px;
    color: #f8fafc;
    padding: 3px 6px;
    font-size: 11.5px;
    font-weight: 700;
  }
  .tp-art-btn {
    background: #162235;
    border: 1px solid #2e4260;
    color: #e2e8f0;
    border-radius: 6px;
    padding: 4px 8px;
    font-size: 11px;
    font-weight: 700;
    cursor: pointer;
  }
  .tp-art-btn:hover { border-color: #38bdf8; color: #fff; }
  .tp-art-btn.active { background: rgba(14, 165, 233, 0.22); border-color: #38bdf8; color: #7dd3fc; }
  .tp-art-btn.danger { border-color: rgba(244, 63, 94, 0.5); color: #fda4af; }
  .tp-art-btn.danger:hover { background: rgba(244, 63, 94, 0.2); }

  .tp-pro-overlay {
    position: fixed;
    inset: 0;
    z-index: 1620;
    background: rgba(4, 7, 12, 0.86);
    backdrop-filter: blur(5px);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 14px;
  }
  .tp-pro-overlay.hidden { display: none; }
  .tp-pro-card {
    width: min(460px, 100%);
    background: #101723;
    border: 1px solid #f59e0b;
    border-radius: 14px;
    padding: 18px;
    color: #f1f5f9;
    box-shadow: 0 24px 64px rgba(0, 0, 0, 0.85);
  }
  .tp-pro-badge {
    display: inline-block;
    padding: 3px 8px;
    border-radius: 999px;
    background: rgba(245, 158, 11, 0.18);
    border: 1px solid rgba(245, 158, 11, 0.55);
    color: #fcd34d;
    font-size: 10.5px;
    font-weight: 800;
    letter-spacing: 0.4px;
    margin-bottom: 8px;
  }
  .tp-pro-card h3 { margin: 0 0 6px; font-size: 17px; color: #f8fafc; }
  .tp-pro-card p { margin: 0 0 10px; font-size: 12.5px; color: #94a3b8; line-height: 1.5; }
  .tp-pro-list { margin: 0 0 14px; padding-left: 18px; font-size: 12.5px; color: #cbd5e1; line-height: 1.55; }
  .tp-pro-actions { display: flex; justify-content: flex-end; gap: 8px; flex-wrap: wrap; }
`;

export function isArthroplastyProUnlocked() {
  try {
    return localStorage.getItem(PRO_STORAGE_KEY) === 'unlocked';
  } catch {
    return true;
  }
}

export function setArthroplastyProUnlocked(unlocked) {
  try {
    localStorage.setItem(PRO_STORAGE_KEY, unlocked ? 'unlocked' : 'locked');
  } catch {
    // Ignorar en entornos sin localStorage
  }
}

function buildOptions(arr, selectedVal, formatFn = (v) => String(v)) {
  return arr
    .map((v) => `<option value="${v}" ${String(v) === String(selectedVal) ? 'selected' : ''}>${formatFn(v)}</option>`)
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
        <p>Este módulo forma parte del nivel <strong>TraumaPlan Pro (Trauma + Artroplastia)</strong> preparado para suscripción o compra integrada en App Store y Google Play.</p>
        <ul class="tp-pro-list">
          <li><strong>Cadera:</strong> Thompson, Austin-Moore, Bipolar, ATC Cementada / No Cementada y Revisión (COR, Offset y osteotomía).</li>
          <li><strong>Rodilla:</strong> PTR AP y Lateral con corte femoral valgo (5°–7°), polietileno y pendiente tibial posterior.</li>
          <li><strong>Hombro:</strong> Hemiartroplastia, Total Anatómica e Inversa (RSA con glenosfera y metaglena).</li>
        </ul>
        <div class="tp-pro-actions">
          <button type="button" class="btn btn-ghost btn-sm" id="tp-pro-close">Ahora no</button>
          <button type="button" class="btn btn-primary btn-sm" id="tp-pro-unlock">Activar Acceso Pro (Prueba Local)</button>
        </div>
      </div>
    `;
    document.body.appendChild(this.proOverlay);

    this.proOverlay.addEventListener('click', (e) => {
      if (e.target === this.proOverlay) this.closeProModal();
    });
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

  closeProModal() {
    this.proOverlay.classList.add('hidden');
  }

  isProModalOpen() {
    return !this.proOverlay.classList.contains('hidden');
  }

  hide() {
    this.currentItem = null;
    this.bar.classList.add('hidden');
    this.bar.innerHTML = '';
  }

  sync(item) {
    if (!item) {
      this.hide();
      return;
    }
    this.currentItem = item;
    const isHip = Boolean(HIP_SYSTEMS[item.type]);
    const spec = isHip ? HIP_SYSTEMS[item.type] : KNEE_SHOULDER_SYSTEMS[item.type];
    if (!spec) return this.hide();

    const parts = [`<span class="tp-art-title">${spec.shortName}</span>`];

    if (isHip) {
      if (spec.hasCup) {
        parts.push(`<span class="tp-art-grp"><label>Cotilo</label><select class="tp-art-sel" data-prop="cupMm">${buildOptions(spec.cupSizesMm, item.cupMm, (v) => `Ø${v}`)}</select></span>`);
        parts.push(`<span class="tp-art-grp"><label>Incl.</label><select class="tp-art-sel" data-prop="cupInclinationDeg">${buildOptions([35, 40, 45, 50, 55], item.cupInclinationDeg, (v) => `${v}°`)}</select></span>`);
      }
      parts.push(`<span class="tp-art-grp"><label>${spec.isBipolar ? 'Copa' : 'Cab.'}</label><select class="tp-art-sel" data-prop="headMm">${buildOptions(spec.headSizesMm, item.headMm, (v) => `Ø${v}`)}</select></span>`);
      parts.push(`<span class="tp-art-grp"><label>Vást.</label><select class="tp-art-sel" data-prop="stemSize">${buildOptions(spec.stemSizes, item.stemSize, (v) => (spec.id === 'hip_revision' ? `Ø${v}` : `T${v}`))}</select></span>`);
      if (spec.stemLengthOptionsMm) {
        parts.push(`<span class="tp-art-grp"><label>Long.</label><select class="tp-art-sel" data-prop="stemLengthMm">${buildOptions(spec.stemLengthOptionsMm, item.stemLengthMm, (v) => `${v}mm`)}</select></span>`);
      }
      if (spec.ccdOptions.length > 1) {
        parts.push(`<span class="tp-art-grp"><label>CCD</label><select class="tp-art-sel" data-prop="ccdDeg">${buildOptions(spec.ccdOptions, item.ccdDeg, (v) => `${v}°`)}</select></span>`);
      }
      if (spec.neckOffsetsMm.length > 1) {
        parts.push(`<span class="tp-art-grp"><label>Cuello</label><select class="tp-art-sel" data-prop="neckOffsetMm">${buildOptions(spec.neckOffsetsMm, item.neckOffsetMm, (v) => (v > 0 ? `+${v}` : `${v}`))}</select></span>`);
      }
      if (!spec.isMonoblock) {
        const high = item.lateralOffsetMode === 'high';
        parts.push(`<button type="button" class="tp-art-btn ${high ? 'active' : ''}" data-toggle="lateralOffsetMode">${high ? 'High Off' : 'Std Off'}</button>`);
      }
      if (spec.id === 'hip_bipolar') {
        parts.push(`<button type="button" class="tp-art-btn ${item.cementedVariant ? 'active' : ''}" data-toggle="cementedVariant">Cemento</button>`);
      }
    } else if (item.type === 'knee_tka') {
      parts.push(`<button type="button" class="tp-art-btn active" data-toggle="viewMode">${item.viewMode === 'lat' ? 'Vista: Lateral' : 'Vista: AP'}</button>`);
      parts.push(`<span class="tp-art-grp"><label>Talla</label><select class="tp-art-sel" data-prop="size">${buildOptions(spec.sizeOptions, item.size, (v) => `T${v}`)}</select></span>`);
      parts.push(`<span class="tp-art-grp"><label>PE</label><select class="tp-art-sel" data-prop="polyMm">${buildOptions(spec.polyOptionsMm, item.polyMm, (v) => `${v}mm`)}</select></span>`);
      if (item.viewMode === 'lat') {
        parts.push(`<span class="tp-art-grp"><label>Slope</label><select class="tp-art-sel" data-prop="tibialSlopeDeg">${buildOptions(spec.slopeOptionsDeg, item.tibialSlopeDeg, (v) => `${v}°`)}</select></span>`);
      } else {
        parts.push(`<span class="tp-art-grp"><label>Valgo</label><select class="tp-art-sel" data-prop="valgusCutDeg">${buildOptions(spec.valgusOptionsDeg, item.valgusCutDeg, (v) => `${v}°`)}</select></span>`);
      }
      parts.push(`<button type="button" class="tp-art-btn ${item.hasRevisionStem ? 'active' : ''}" data-toggle="hasRevisionStem">Vástago Rev.</button>`);
    } else {
      const headOpts = item.type === 'shoulder_rsa' ? spec.glenoOptionsMm : spec.headOptionsMm;
      parts.push(`<span class="tp-art-grp"><label>${item.type === 'shoulder_rsa' ? 'Gleno.' : 'Cab.'}</label><select class="tp-art-sel" data-prop="headMm">${buildOptions(headOpts, item.headMm, (v) => `Ø${v}`)}</select></span>`);
      parts.push(`<span class="tp-art-grp"><label>Vást.</label><select class="tp-art-sel" data-prop="stemSize">${buildOptions(spec.stemSizes, item.stemSize, (v) => `Ø${v}`)}</select></span>`);
      if (item.type === 'shoulder_rsa') {
        parts.push(`<span class="tp-art-grp"><label>Áng.</label><select class="tp-art-sel" data-prop="neckShaftDeg">${buildOptions(spec.rsaAngleOptionsDeg, item.neckShaftDeg, (v) => `${v}°`)}</select></span>`);
      }
    }

    parts.push(`<button type="button" class="tp-art-btn" data-action="flip">${item.flipped === -1 ? 'Izq ⇄' : 'Der ⇄'}</button>`);
    parts.push(`<button type="button" class="tp-art-btn" data-action="opacity" title="Alternar transparencia">Opac ${Math.round((item.opacity ?? 0.85) * 100)}%</button>`);
    parts.push(`<button type="button" class="tp-art-btn danger" data-action="delete" title="Eliminar prótesis">✕</button>`);

    this.bar.innerHTML = parts.join('');
    this.bar.classList.remove('hidden');
    this._bindBarEvents();
  }

  _bindBarEvents() {
    this.bar.querySelectorAll('select[data-prop]').forEach((sel) => {
      sel.addEventListener('change', () => {
        this.onPatch({ [sel.dataset.prop]: parseFloat(sel.value) });
      });
    });

    this.bar.querySelectorAll('button[data-toggle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.toggle;
        if (!this.currentItem) return;
        if (key === 'lateralOffsetMode') {
          this.onPatch({ lateralOffsetMode: this.currentItem.lateralOffsetMode === 'high' ? 'standard' : 'high' });
        } else if (key === 'viewMode') {
          this.onPatch({ viewMode: this.currentItem.viewMode === 'lat' ? 'ap' : 'lat' });
        } else {
          this.onPatch({ [key]: !this.currentItem[key] });
        }
      });
    });

    this.bar.querySelector('[data-action="flip"]')?.addEventListener('click', () => {
      if (!this.currentItem) return;
      this.onPatch({ flipped: this.currentItem.flipped === -1 ? 1 : -1 });
    });

    this.bar.querySelector('[data-action="opacity"]')?.addEventListener('click', () => {
      if (!this.currentItem) return;
      const cur = this.currentItem.opacity ?? 0.85;
      const next = cur > 0.75 ? 0.55 : cur > 0.45 ? 0.32 : 0.85;
      this.onPatch({ opacity: next });
    });

    this.bar.querySelector('[data-action="delete"]')?.addEventListener('click', () => {
      this.onDelete();
    });
  }
}
