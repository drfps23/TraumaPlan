/**
 * TraumaPlan — Panel Flotante de Osteosíntesis y Editor de Tornillos (implantToolbar.js)
 * Módulo de interfaz para ImplantManager: paleta quirúrgica de alto contraste,
 * mapa numerado de orificios [1..N] con presets AO, editor individual por tornillo
 * (Bloqueado vs. Cortical, color propio, longitud) y controles de perfil bajo LCP.
 */

import { DEG, RAD } from '../core/geometry.js';
import {
  makeElementDraggable,
  initGlobalFloatingDraggables
} from '../core/draggablePanels.js';
import {
  SURGICAL_HIGH_CONTRAST_COLORS,
  getScrewMaxAngleDeg,
  applyScrewPreset
} from './screwConfig.js';
import {
  PLATE_SYSTEMS,
  SCREW_DIAMETERS,
  NAIL_DIAMETERS,
  FIXATOR_PIN_DIAMETERS,
  getImplantDimensionsMm
} from './implantCatalog.js';
import {
  ADVANCED_TRAUMA_CATALOG,
  ADVANCED_TRAUMA_LIST,
  RECON_VARIANTS,
  getReconVariantSpec,
  makeReconPresetCtrlPts,
  PILON_VARIANTS,
  getPilonVariantSpec,
  getPilonLengthMm,
  DORSAL_RADIUS_VARIANTS,
  getDorsalRadiusVariantSpec,
  PERIPROSTHETIC_VARIANTS,
  getPeriprostheticVariantSpec,
  TIBIAL_PLATEAU_VARIANTS,
  getTibialPlateauVariantSpec,
  BRIDGING_FIXATOR_VARIANTS,
  getBridgingFixatorVariantSpec,
  CORTICAL_BUTTON_VARIANTS,
  getCorticalButtonVariantSpec,
  OSTEOTOMY_VARIANTS,
  getOsteotomyVariantSpec,
  getOsteotomyLengthMm,
  PROX_FEMUR_FNS_VARIANTS,
  getProxFemurFnsVariantSpec,
  getProxFemurFnsLengthMm,
  PATELLA_MESH_VARIANTS,
  getPatellaMeshVariantSpec,
  MINI_FRAG_VARIANTS,
  getMiniFragVariantSpec,
  getMiniFragLengthMm,
  PELVIS_QUAD_VARIANTS,
  getPelvisQuadVariantSpec,
  getPelvisQuadLengthMm,
  makePelvisQuadPresetCtrlPts,
  PELVIC_FIXATOR_VARIANTS,
  getPelvicFixatorVariantSpec,
  isAdvancedTraumaType,
  getAdvancedViewLabel,
  describeAdvancedTraumaImplant
} from './advancedTraumaImplants.js';

export const PLATE_TYPES = new Set([
  'lcp_straight', 'lcp_t', 'lcp_l', 'plate_dvr',
  'plate_philos', 'plate_liss', 'plate_clavicle', 'plate_hook', 'plate_dhs'
]);

export const ADV_PLATE_TYPES = new Set([
  'plate_humeral_helical',
  'plate_humerus_distal_medial',
  'plate_humerus_distal_lateral',
  'plate_recon_malleable',
  'plate_pilon_ankle',
  'plate_olecranon',
  'plate_dorsal_radius',
  'plate_periprosthetic_femur',
  'plate_tibial_plateau_medial',
  'plate_osteotomy_tomofix',
  'plate_prox_femur_fns',
  'plate_patella_mesh',
  'plate_mini_frag',
  'plate_pelvis_quadrilateral'
]);

const ADV_NO_SCREW_TYPES = new Set([
  'tension_band',
  'screw_cannulated_herbert',
  'cerclage_cable',
  'nail_elastic_ten',
  'k_wire_free',
  'cortical_button'
]);

const ADV_REDUCIBLE_NO_SCREW_TYPES = new Set([
  'nail_elastic_ten',
  'k_wire_free'
]);

export const NAIL_TYPES = new Set(['nail_tibia', 'nail_femur_std', 'nail_cephalomedullary']);

const IMPLANT_STYLES = `
  .tp-imp-panel {
    position: absolute; right: 12px; top: 12px; z-index: 27;
    width: 262px; max-height: calc(100% - 76px);
    background: rgba(15, 23, 36, 0.96); border: 1px solid #f59e0b;
    border-radius: 11px; box-shadow: 0 14px 32px rgba(0, 0, 0, 0.72);
    backdrop-filter: blur(8px); display: flex; flex-direction: column;
    color: #f1f5f9; font-size: 11px; user-select: none;
  }
  .tp-imp-panel.hidden { display: none; }
  .tp-imp-head {
    display: flex; align-items: center; justify-content: space-between; gap: 6px;
    padding: 6px 8px; background: rgba(19, 28, 43, 0.94);
    border-bottom: 1px solid #253349; border-radius: 10px 10px 0 0; cursor: grab;
  }
  .tp-imp-head:active { cursor: grabbing; }
  .tp-imp-title {
    font-weight: 800; color: #fbbf24; font-size: 11.5px;
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .tp-imp-head-btns { display: flex; align-items: center; gap: 4px; flex-shrink: 0; }
  .tp-imp-body {
    padding: 7px 8px; overflow-y: auto; display: flex; flex-direction: column; gap: 6px;
  }
  .tp-imp-panel.collapsed .tp-imp-body { display: none; }
  .tp-imp-panel.collapsed .tp-imp-head { border-bottom: none; border-radius: 10px; }
  .tp-imp-stat {
    font-size: 11px; font-weight: 700; color: #e2e8f0; padding: 4px 6px;
    border-radius: 6px; background: #090d14; border: 1px solid #253349;
    font-variant-numeric: tabular-nums; line-height: 1.35;
  }
  .tp-imp-stat strong { color: #fbbf24; }
  .tp-imp-stat.screw-stat { border-color: rgba(0, 229, 255, 0.5); }
  .tp-imp-stat.screw-stat strong { color: #00e5ff; }
  .tp-imp-stat .uncalib { color: #f87171; font-weight: 600; margin-left: 4px; }
  .tp-imp-row { display: flex; align-items: center; flex-wrap: wrap; gap: 4px; }
  .tp-imp-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 5px; }
  .tp-imp-field { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
  .tp-imp-field span { color: #94a3b8; font-weight: 700; font-size: 10px; }
  .tp-imp-sel {
    width: 100%; background: #131c2b; border: 1px solid #2c3e58; border-radius: 6px;
    color: #f8fafc; padding: 3px 5px; font-size: 11px; font-weight: 700;
  }
  .tp-imp-slider-row { display: flex; align-items: center; gap: 5px; }
  .tp-imp-slider-row .lbl { color: #94a3b8; font-weight: 700; font-size: 10px; width: 42px; flex-shrink: 0; }
  .tp-imp-range { flex: 1; min-width: 0; accent-color: #38bdf8; cursor: pointer; margin: 0; }
  .tp-imp-val { color: #7dd3fc; font-weight: 700; font-size: 10px; width: 34px; text-align: right; flex-shrink: 0; }
  .tp-imp-sep { height: 1px; background: #1e293b; margin: 1px 0; }
  .tp-imp-colors { display: flex; align-items: center; gap: 4px; flex-wrap: wrap; }
  .tp-imp-swatch {
    width: 17px; height: 17px; border-radius: 50%; border: 2px solid rgba(2, 6, 14, 0.7);
    cursor: pointer; padding: 0; box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.2);
  }
  .tp-imp-swatch.active { border-color: #ffffff; transform: scale(1.16); box-shadow: 0 0 0 1.5px #00e5ff; }
  .tp-imp-color-input {
    width: 21px; height: 21px; border: 1px solid #475569; border-radius: 5px;
    background: transparent; padding: 0; cursor: pointer;
  }
  .tp-imp-btn {
    border: 1px solid #364b6b; background: #182233; color: #f1f5f9;
    border-radius: 6px; padding: 3px 7px; font-size: 10.5px; font-weight: 700;
    cursor: pointer; white-space: nowrap;
  }
  .tp-imp-btn:hover { background: #24344d; border-color: #fbbf24; }
  .tp-imp-btn.active { background: rgba(245, 158, 11, 0.22); border-color: #f59e0b; color: #fde68a; }
  .tp-imp-btn.view-btn { background: rgba(14, 165, 233, 0.2); border-color: #38bdf8; color: #bae6fd; }
  .tp-imp-btn.reduce-btn { background: rgba(16, 185, 129, 0.2); border-color: #10b981; color: #6ee7b7; }
  .tp-imp-btn.lock-btn { background: rgba(34, 255, 102, 0.14); border-color: rgba(34, 255, 102, 0.6); color: #86efac; }
  .tp-imp-btn.cort-btn { background: rgba(255, 106, 0, 0.18); border-color: rgba(255, 106, 0, 0.65); color: #fdba74; }
  .tp-imp-btn.danger { background: rgba(239, 68, 68, 0.14); border-color: rgba(239, 68, 68, 0.45); color: #fca5a5; }
  .tp-imp-btn.danger:hover { background: rgba(239, 68, 68, 0.28); color: #fff; }
  .tp-imp-mini-btn {
    border: 1px solid #334155; background: #111a29; color: #cbd5e1;
    border-radius: 5px; padding: 2px 5px; font-size: 9.5px; font-weight: 700; cursor: pointer;
  }
  .tp-imp-mini-btn:hover { border-color: #38bdf8; color: #ffffff; }
  .tp-imp-holes-box {
    background: #0a101a; border: 1px solid #223047; border-radius: 7px;
    padding: 6px; display: flex; flex-direction: column; gap: 5px;
  }
  .tp-imp-holes-head {
    display: flex; align-items: center; justify-content: space-between; gap: 4px; flex-wrap: wrap;
  }
  .tp-imp-holes-lbl { font-size: 10px; font-weight: 800; color: #7dd3fc; }
  .tp-imp-holes-grid { display: flex; flex-wrap: wrap; gap: 4px; }
  .tp-imp-hole-pill {
    min-width: 26px; height: 22px; padding: 0 5px; border-radius: 5px;
    font-size: 10px; font-weight: 800; cursor: pointer;
    display: inline-flex; align-items: center; justify-content: center; gap: 3px;
    transition: transform 0.1s ease;
  }
  .tp-imp-hole-pill.on {
    background: rgba(15, 23, 42, 0.95); color: #f8fafc; border: 1.5px solid #ffee00;
  }
  .tp-imp-hole-pill.off {
    background: rgba(9, 13, 20, 0.7); color: #64748b; border: 1px dashed #334155;
  }
  .tp-imp-hole-pill.sel {
    box-shadow: 0 0 0 1.5px #ffffff, 0 0 8px rgba(0, 229, 255, 0.65);
    transform: translateY(-1px);
  }
  .tp-imp-hole-dot { width: 6px; height: 6px; border-radius: 50%; flex-shrink: 0; }
  .tp-imp-screw-box {
    background: #0c1422; border: 1px solid rgba(0, 229, 255, 0.42);
    border-radius: 7px; padding: 6px; display: flex; flex-direction: column; gap: 5px;
  }
  .tp-imp-sub-lbl {
    font-size: 9.5px; color: #94a3b8; font-weight: 700; display: flex;
    align-items: center; justify-content: space-between; gap: 4px;
  }

  /* Categorías plegables ordenadas dentro del panel de Cirugía */
  .tp-surg-cat {
    border: 1px solid #1f2e45;
    border-radius: 9px;
    background: rgba(11, 17, 27, 0.78);
    overflow: hidden;
    margin-bottom: 6px;
  }
  .tp-surg-cat[open] {
    border-color: rgba(56, 189, 248, 0.42);
    background: rgba(11, 17, 27, 0.94);
  }
  .tp-surg-cat > summary {
    list-style: none;
    cursor: pointer;
    padding: 8px 10px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    font-size: 12px;
    font-weight: 800;
    color: #e2e8f0;
    user-select: none;
    background: rgba(18, 28, 43, 0.85);
    transition: background 0.14s ease, color 0.14s ease;
  }
  .tp-surg-cat > summary::-webkit-details-marker {
    display: none;
  }
  .tp-surg-cat > summary:hover {
    background: rgba(27, 41, 63, 0.95);
    color: #ffffff;
  }
  .tp-surg-cat[open] > summary {
    border-bottom: 1px solid #1f2e45;
    color: #7dd3fc;
  }
  .tp-surg-cat-left {
    display: flex;
    align-items: center;
    gap: 7px;
    min-width: 0;
  }
  .tp-surg-cat-right {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-shrink: 0;
  }
  .tp-surg-cat-count {
    font-size: 10px;
    font-weight: 800;
    color: #7dd3fc;
    background: rgba(14, 165, 233, 0.14);
    border: 1px solid rgba(56, 189, 248, 0.3);
    border-radius: 999px;
    padding: 1px 6px;
    font-variant-numeric: tabular-nums;
  }
  .tp-surg-cat-chev {
    font-size: 11px;
    color: #94a3b8;
    transition: transform 0.16s ease;
  }
  .tp-surg-cat[open] .tp-surg-cat-chev {
    transform: rotate(90deg);
    color: #38bdf8;
  }
  .tp-surg-cat-body {
    padding: 6px;
    display: flex;
    flex-direction: column;
    gap: 5px;
  }
  .tp-surg-subhead {
    margin: 5px 2px 1px;
    font-size: 10px;
    color: #38bdf8;
    text-transform: uppercase;
    letter-spacing: 0.55px;
    font-weight: 800;
    opacity: 0.9;
  }
  .tp-surg-subhead:first-child {
    margin-top: 1px;
  }
`;

const clamp = (val, min, max) => Math.max(min, Math.min(max, val));

export function normalizeDeg180(deg) {
  let d = ((deg + 180) % 360 + 360) % 360 - 180;
  return Math.abs(d) < 0.05 ? 0 : d;
}

export function makeStraightReconPts(holes = 8) {
  const half = (holes * 14) / 2;
  return [{ x: 0, y: -half }, { x: 0, y: 0 }, { x: 0, y: half }];
}

function buildOptions(arr, selectedVal, fmt = (v) => String(v)) {
  return arr
    .map((v) => `<option value="${v}" ${String(v) === String(selectedVal) ? 'selected' : ''}>${fmt(v)}</option>`)
    .join('');
}

function buildColorSwatchesHtml(currentColor, attrName) {
  const cur = (currentColor || '#00e5ff').toLowerCase();
  return SURGICAL_HIGH_CONTRAST_COLORS.map(
    (c) => `<button type="button" class="tp-imp-swatch ${cur === c ? 'active' : ''}" ${attrName}="${c}" style="background:${c};" title="Color ${c}"></button>`
  ).join('');
}

function inferMenuGroup(spec) {
  if (spec.menuGroup) return spec.menuGroup;
  if (spec.id.startsWith('nail_')) return 'nails';
  if (spec.id.startsWith('ext_fixator')) return 'fixators';
  if (spec.id.startsWith('screw_') || spec.id === 'tension_band' || spec.id === 'cerclage_cable') return 'screws';
  return 'plates';
}

export function mountAdvancedTraumaButtons(containerEl, onAddImplant) {
  if (!containerEl) return;
  const missingItems = ADVANCED_TRAUMA_LIST.filter(
    (s) =>
      !containerEl.querySelector(`[data-add-implant="${s.id}"]`) &&
      !containerEl.querySelector(`[data-add-adv-implant="${s.id}"]`)
  );
  if (!missingItems.length) return;

  let fallbackBox = null;
  missingItems.forEach((spec) => {
    const group = inferMenuGroup(spec);
    const catTarget = containerEl.querySelector(`#tp-cat-${group}`);
    const icon =
      group === 'nails'
        ? '📍'
        : group === 'fixators'
        ? '🔧'
        : group === 'screws'
        ? '🪛'
        : spec.id === 'plate_pilon_ankle' || spec.id === 'plate_olecranon'
        ? '🦴'
        : '🔩';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tool-btn';
    btn.dataset.addAdvImplant = spec.id;
    btn.innerHTML = `
      <span class="tool-icon">${icon}</span>
      <span class="tool-label" style="display:flex;flex-direction:column;min-width:0;line-height:1.25;">
        <span style="font-weight:700;font-size:12.5px;color:#f1f5f9;">${spec.name}</span>
        <span style="font-size:10.5px;color:#94a3b8;font-weight:400;">${spec.category}</span>
      </span>
      <span class="soon-tag">mm</span>
    `;
    btn.addEventListener('click', () => onAddImplant(spec.id));

    if (catTarget) {
      catTarget.appendChild(btn);
    } else {
      if (!fallbackBox) {
        fallbackBox = containerEl.querySelector('#tp-adv-trauma-section');
        if (!fallbackBox) {
          fallbackBox = document.createElement('div');
          fallbackBox.id = 'tp-adv-trauma-section';
          fallbackBox.style.cssText = 'display:flex;flex-direction:column;gap:5px;margin-top:8px;';
          const anchor =
            containerEl.querySelector('#arthroplasty-pro-section') ||
            containerEl.querySelector('#btn-surgery-order-list');
          if (anchor) containerEl.insertBefore(fallbackBox, anchor);
          else containerEl.appendChild(fallbackBox);
        }
      }
      fallbackBox.appendChild(btn);
    }
  });
}

export class ImplantToolbar {
  constructor(stageEl, mgr) {
    this.stageEl = stageEl;
    this.mgr = mgr;
    this.isCollapsed = false;

    this._injectStyles();
    this._buildDom();
    initGlobalFloatingDraggables();
  }

  _injectStyles() {
    if (document.getElementById('tp-imp-styles')) return;
    const style = document.createElement('style');
    style.id = 'tp-imp-styles';
    style.textContent = IMPLANT_STYLES;
    document.head.appendChild(style);
  }

  _buildDom() {
    this.el = document.createElement('div');
    this.el.className = 'tp-imp-panel hidden';
    this.el.innerHTML = `
      <div class="tp-imp-head" title="Arrastre con clic izquierdo para mover">
        <span class="tp-imp-title" id="tp-imp-title">⠿ Osteosíntesis</span>
        <div class="tp-imp-head-btns">
          <button type="button" class="tp-imp-btn" id="tp-imp-collapse" title="Plegar / desplegar">−</button>
          <button type="button" class="tp-imp-btn danger" id="tp-imp-del-head" title="Eliminar implante">✕</button>
        </div>
      </div>
      <div class="tp-imp-body" id="tp-imp-body"></div>
    `;
    this.el.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.stageEl.appendChild(this.el);

    this.titleEl = this.el.querySelector('#tp-imp-title');
    this.bodyEl = this.el.querySelector('#tp-imp-body');
    this.collapseBtn = this.el.querySelector('#tp-imp-collapse');

    this.collapseBtn.addEventListener('click', () => {
      this.isCollapsed = !this.isCollapsed;
      this.el.classList.toggle('collapsed', this.isCollapsed);
      this.collapseBtn.textContent = this.isCollapsed ? '+' : '−';
    });
    this.el.querySelector('#tp-imp-del-head').addEventListener('click', () => this.mgr.deleteSelected());
    makeElementDraggable(this.el);
  }

  formatSpecText(imp) {
    const deg = normalizeDeg180((imp.rotation || 0) * DEG);
    if (isAdvancedTraumaType(imp.type)) {
      return `${describeAdvancedTraumaImplant(imp)} · <strong>${deg.toFixed(0)}°</strong>`;
    }
    const dims = getImplantDimensionsMm(imp);
    const lenStr = this.mgr._formatLength(dims.lengthMm * (imp.sizeScale || 1) * (imp.lengthScale || 1));
    const viewTag = this.mgr._getViewLabel(imp);
    const cal = this.mgr.lastCalibration?.isCalibrated() ? '' : `<span class="uncalib">(sin ${this.mgr._getUnit()})</span>`;
    return `${imp.system ? `Sist. <strong>${imp.system}mm</strong>` : imp.diameterMm ? `<strong>Ø${imp.diameterMm}mm</strong>` : 'Implante'} · <strong>${imp.holes ? `${imp.holes} orif.` : lenStr}</strong> · ${viewTag} · ${deg.toFixed(0)}°${cal}`;
  }

  formatScrewStatText(screw, imp) {
    const effLenStr = this.mgr._formatLength(screw.lengthMm * (imp?.sizeScale || 1));
    const ang = screw.angleOffsetDeg || 0;
    const typeBadge = screw.supportsLockToggle
      ? (screw.lockType === 'cortical' ? ' · Cortical' : ' · Bloqueado')
      : '';
    return `${screw.label}${typeBadge}: <strong>Ø${screw.diameterMm} × ${effLenStr}</strong>${Math.abs(ang) >= 0.5 ? ` (${ang > 0 ? '+' : ''}${ang.toFixed(0)}°)` : ''}`;
  }

  updateStatText(imp) {
    const el = this.bodyEl.querySelector('#tp-imp-stat-val');
    if (el && imp) el.innerHTML = this.formatSpecText(imp);
  }

  updateScrewStatText(screw, imp) {
    const el = this.bodyEl.querySelector('#tp-screw-stat-val');
    if (el && screw) el.innerHTML = this.formatScrewStatText(screw, imp);
  }

  updateLiveRange(prop, val, formattedText) {
    const rng = this.bodyEl.querySelector(`input[data-range="${prop}"]`);
    const lbl = this.bodyEl.querySelector(`[data-val="${prop}"]`);
    if (rng) rng.value = String(val);
    if (lbl) lbl.textContent = formattedText;
  }

  _buildSharedVisualControls(imp) {
    const scPct = Math.round((imp.sizeScale || 1) * 100);
    const wPct = Math.round((imp.widthScale || 1) * 100);
    const lPct = Math.round((imp.lengthScale || 1) * 100);
    const curColor = (imp.color || '#00e5ff').toLowerCase();

    return `
      <div class="tp-imp-sep"></div>
      <div class="tp-imp-slider-row"><span class="lbl">Escala</span><input type="range" class="tp-imp-range" data-range="sizeScale" min="0.25" max="3.0" step="0.05" value="${imp.sizeScale || 1}" /><span class="tp-imp-val" data-val="sizeScale">${scPct}%</span></div>
      <div class="tp-imp-slider-row"><span class="lbl">Grosor</span><input type="range" class="tp-imp-range" data-range="widthScale" min="0.5" max="2.0" step="0.05" value="${imp.widthScale || 1}" /><span class="tp-imp-val" data-val="widthScale">${wPct}%</span></div>
      <div class="tp-imp-slider-row"><span class="lbl">Largo</span><input type="range" class="tp-imp-range" data-range="lengthScale" min="0.5" max="2.0" step="0.05" value="${imp.lengthScale || 1}" /><span class="tp-imp-val" data-val="lengthScale">${lPct}%</span></div>
      <div class="tp-imp-sep"></div>
      <div class="tp-imp-sub-lbl"><span>Color del implante (alto contraste)</span></div>
      <div class="tp-imp-colors">
        ${buildColorSwatchesHtml(curColor, 'data-color')}
        <input type="color" class="tp-imp-color-input" data-color-picker value="${curColor}" title="Color libre" />
      </div>
    `;
  }

  _buildHoleMapHtml(imp) {
    const screws = Array.isArray(imp.screws) ? imp.screws : [];
    if (screws.length === 0) return '';

    const activeCount = screws.filter((s) => s.active).length;
    const isPlate = PLATE_TYPES.has(imp.type) || ADV_PLATE_TYPES.has(imp.type);
    const lockCount = screws.filter((s) => s.active && s.supportsLockToggle && s.lockType !== 'cortical').length;
    const cortCount = screws.filter((s) => s.active && s.supportsLockToggle && s.lockType === 'cortical').length;
    const detailSub = isPlate && lockCount + cortCount > 0 ? ` · ${lockCount}B/${cortCount}C` : '';

    const pills = screws
      .map((sc, idx) => {
        const lbl = sc.shortLabel || String(idx + 1);
        const isSel = sc.id === this.mgr.selectedScrewId;
        const scCol = sc.color || '#ffee00';
        const isCort = sc.supportsLockToggle && sc.lockType === 'cortical';
        const borderStyle = sc.active ? `border-color:${scCol};` : '';
        const dotHtml = sc.active
          ? `<span class="tp-imp-hole-dot" style="background:${scCol};${isCort ? 'border-radius:1px;' : ''}"></span>`
          : '';
        const titleTxt = sc.active
          ? `${sc.label}${sc.supportsLockToggle ? ` (${isCort ? 'Cortical' : 'Bloqueado'})` : ''} — clic para editar, 2º clic para quitar`
          : `${sc.label} (Libre) — clic para colocar tornillo`;
        return `<button type="button" class="tp-imp-hole-pill ${sc.active ? 'on' : 'off'} ${isSel ? 'sel' : ''}" data-hole-id="${sc.id}" style="${borderStyle}" title="${titleTxt}">${dotHtml}<span>${lbl}</span></button>`;
      })
      .join('');

    const presetsHtml = isPlate
      ? `
        <button type="button" class="tp-imp-mini-btn" data-sc-preset="all" title="Colocar tornillos en todos los orificios">Todos</button>
        <button type="button" class="tp-imp-mini-btn" data-sc-preset="bridge" title="Dejar foco central libre (placa puente)">Puente</button>
        <button type="button" class="tp-imp-mini-btn" data-sc-preset="alternating" title="Tornillos alternos en diáfisis">Alt.</button>
        <button type="button" class="tp-imp-mini-btn" data-sc-preset="none" title="Vaciar todos los orificios">Vaciar</button>
      `
      : `
        <button type="button" class="tp-imp-mini-btn" data-sc-preset="all">Todos</button>
        <button type="button" class="tp-imp-mini-btn" data-sc-preset="none">Vaciar</button>
      `;

    return `
      <div class="tp-imp-holes-box">
        <div class="tp-imp-holes-head">
          <span class="tp-imp-holes-lbl">Tornillos (${activeCount}/${screws.length}${detailSub})</span>
          <div class="tp-imp-row">${presetsHtml}</div>
        </div>
        <div class="tp-imp-holes-grid">${pills}</div>
      </div>
    `;
  }

  _buildSelectedScrewEditorHtml(activeScrew, imp) {
    if (!activeScrew) return '';
    const isCort = activeScrew.lockType === 'cortical';
    const scColor = (activeScrew.color || '#ffee00').toLowerCase();
    const maxAng = getScrewMaxAngleDeg(activeScrew);

    return `
      <div class="tp-imp-screw-box">
        <div class="tp-imp-stat screw-stat" id="tp-screw-stat-val">${this.formatScrewStatText(activeScrew, imp)}</div>
        <div class="tp-imp-row">
          ${
            activeScrew.supportsLockToggle
              ? `<button type="button" class="tp-imp-btn ${isCort ? 'cort-btn' : 'lock-btn'}" id="tp-sc-lock-toggle" title="Cambiar entre tornillo de bloqueo (ángulo fijo) y cortical (ángulo libre)">${isCort ? '○ Cortical' : '🔒 Bloqueado'}</button>`
              : ''
          }
          <button type="button" class="tp-imp-btn" id="tp-sc-minus">−2mm</button>
          <button type="button" class="tp-imp-btn" id="tp-sc-plus">+2mm</button>
          ${maxAng > 0 ? '<button type="button" class="tp-imp-btn" id="tp-sc-zero">0°</button>' : ''}
          <button type="button" class="tp-imp-btn danger" id="tp-sc-off">Quitar</button>
          <button type="button" class="tp-imp-btn" id="tp-sc-done" title="Cerrar editor de tornillo">✓</button>
        </div>
        <div class="tp-imp-sub-lbl">
          <span>Color de este tornillo</span>
          <button type="button" class="tp-imp-mini-btn" id="tp-sc-color-all" title="Aplicar este color a todos los tornillos del implante">Aplicar a todos</button>
        </div>
        <div class="tp-imp-colors">
          ${buildColorSwatchesHtml(scColor, 'data-sc-color')}
          <input type="color" class="tp-imp-color-input" id="tp-sc-color-picker" value="${scColor}" title="Color libre del tornillo" />
        </div>
      </div>
    `;
  }

  _bindScrewEvents(imp, activeScrew) {
    const m = this.mgr;

    this.bodyEl.querySelectorAll('[data-hole-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sc = (imp.screws || []).find((s) => s.id === btn.dataset.holeId);
        if (!sc) return;
        if (!imp.showScrews) imp.showScrews = true;

        if (!sc.active) {
          sc.active = true;
          m.selectedScrewId = sc.id;
        } else if (m.selectedScrewId === sc.id) {
          sc.active = false;
          m.selectedScrewId = null;
        } else {
          m.selectedScrewId = sc.id;
        }
        this.sync();
        m.onChange();
      });
    });

    this.bodyEl.querySelectorAll('[data-sc-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const preset = btn.dataset.scPreset;
        if (preset !== 'none' && !imp.showScrews) imp.showScrews = true;
        applyScrewPreset(imp.screws, preset);
        if (m.selectedScrewId) {
          const cur = (imp.screws || []).find((s) => s.id === m.selectedScrewId);
          if (!cur || !cur.active) m.selectedScrewId = null;
        }
        this.sync();
        m.onChange();
      });
    });

    if (!activeScrew) return;

    this.bodyEl.querySelector('#tp-sc-lock-toggle')?.addEventListener('click', () => {
      const nextType = activeScrew.lockType === 'cortical' ? 'locking' : 'cortical';
      activeScrew.lockType = nextType;
      const maxAng = getScrewMaxAngleDeg(activeScrew);
      activeScrew.angleOffsetDeg = clamp(activeScrew.angleOffsetDeg || 0, -maxAng, maxAng);
      if (!activeScrew.customColor) {
        activeScrew.color = nextType === 'cortical' ? '#ff6a00' : '#ffee00';
      }
      this.sync();
      m.onStatus(
        nextType === 'cortical'
          ? `${activeScrew.label}: cambiado a Cortical (angulación libre ±${maxAng}°).`
          : `${activeScrew.label}: cambiado a Bloqueado (cabeza roscada LCP).`
      );
      m.onChange();
    });
    this.bodyEl.querySelector('#tp-sc-minus')?.addEventListener('click', () => {
      activeScrew.lengthMm = Math.max(activeScrew.minLenMm, activeScrew.lengthMm - 2);
      this.updateScrewStatText(activeScrew, imp);
      m.onChange();
    });
    this.bodyEl.querySelector('#tp-sc-plus')?.addEventListener('click', () => {
      activeScrew.lengthMm = Math.min(activeScrew.maxLenMm, activeScrew.lengthMm + 2);
      this.updateScrewStatText(activeScrew, imp);
      m.onChange();
    });
    this.bodyEl.querySelector('#tp-sc-zero')?.addEventListener('click', () => {
      activeScrew.angleOffsetDeg = 0;
      this.updateScrewStatText(activeScrew, imp);
      m.onChange();
    });
    this.bodyEl.querySelector('#tp-sc-off')?.addEventListener('click', () => {
      activeScrew.active = false;
      m.selectedScrewId = null;
      this.sync();
      m.onChange();
    });
    this.bodyEl.querySelector('#tp-sc-done')?.addEventListener('click', () => {
      m.selectedScrewId = null;
      this.sync();
      m.onChange();
    });
    this.bodyEl.querySelectorAll('[data-sc-color]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeScrew.color = btn.dataset.scColor;
        activeScrew.customColor = true;
        this.sync();
        m.onChange();
      });
    });
    this.bodyEl.querySelector('#tp-sc-color-picker')?.addEventListener('input', (e) => {
      activeScrew.color = e.target.value;
      activeScrew.customColor = true;
      m.onChange();
    });
    this.bodyEl.querySelector('#tp-sc-color-all')?.addEventListener('click', () => {
      const col = activeScrew.color || '#ffee00';
      (imp.screws || []).forEach((s) => {
        s.color = col;
        s.customColor = true;
      });
      this.sync();
      m.onStatus('Color aplicado a todos los tornillos del implante.');
      m.onChange();
    });
  }

  _bindCommonEvents(imp) {
    const m = this.mgr;
    this.bodyEl.querySelectorAll('input[data-range]').forEach((inp) => {
      inp.addEventListener('input', () => {
        const prop = inp.dataset.range;
        const val = parseFloat(inp.value);
        imp[prop] = val;
        const lbl = this.bodyEl.querySelector(`[data-val="${prop}"]`);
        if (lbl) lbl.textContent = (prop === 'widthMm' || prop === 'lengthMm' || prop === 'spacingMm') ? `${Math.round(val)}mm` : `${Math.round(val * 100)}%`;
        this.updateStatText(imp);
        const sc = m.getSelectedScrew(imp);
        if (sc) this.updateScrewStatText(sc, imp);
        m.onChange();
      });
    });
    this.bodyEl.querySelectorAll('[data-color]').forEach((btn) => {
      btn.addEventListener('click', () => {
        imp.color = btn.dataset.color;
        this.sync();
        m.onChange();
      });
    });
    this.bodyEl.querySelector('[data-color-picker]')?.addEventListener('input', (e) => {
      imp.color = e.target.value;
      m.onChange();
    });
    this.bodyEl.querySelector('#tp-imp-reduce')?.addEventListener('click', () => m.onReduceToImplant?.(imp));
    this.bodyEl.querySelector('#tp-imp-rot-l')?.addEventListener('click', () => {
      imp.rotation = (imp.rotation || 0) - 1 * RAD;
      imp.angleRad = imp.rotation;
      this.updateStatText(imp);
      m.onChange();
    });
    this.bodyEl.querySelector('#tp-imp-rot-r')?.addEventListener('click', () => {
      imp.rotation = (imp.rotation || 0) + 1 * RAD;
      imp.angleRad = imp.rotation;
      this.updateStatText(imp);
      m.onChange();
    });
    this.bodyEl.querySelector('#tp-imp-flip')?.addEventListener('click', () => {
      imp.flipped = imp.flipped === -1 ? 1 : -1;
      this.sync();
      m.onChange();
    });
    this.bodyEl.querySelector('#tp-imp-alpha')?.addEventListener('click', () => {
      imp.opacity = imp.opacity < 0.7 ? 0.88 : 0.45;
      this.sync();
      m.onChange();
    });
    this.bodyEl.querySelector('#tp-imp-dup')?.addEventListener('click', () => m.duplicateSelected());
  }

  sync() {
    const imp = this.mgr.getSelected();
    if (!imp) {
      this.el.classList.add('hidden');
      this.bodyEl.innerHTML = '';
      return;
    }
    this.el.classList.remove('hidden');
    if (isAdvancedTraumaType(imp.type)) this._renderAdvanced(imp);
    else this._renderClassic(imp);
  }

  _renderAdvanced(imp) {
    const m = this.mgr;
    const spec = ADVANCED_TRAUMA_CATALOG[imp.type];
    const isCompressionStaple = imp.type === 'plate_mini_frag' && imp.miniVariant === 'compression_staple';
    const isAdvPlate = ADV_PLATE_TYPES.has(imp.type) && !isCompressionStaple;
    const hasScrews = !ADV_NO_SCREW_TYPES.has(imp.type) && !isCompressionStaple;
    this.titleEl.textContent = `⠿ ${spec.shortName}`;

    if (hasScrews && !Array.isArray(imp.screws)) m._syncImplantScrews(imp);

    let activeScrew = m.getSelectedScrew(imp);
    if (activeScrew && !activeScrew.active) {
      m.selectedScrewId = null;
      activeScrew = null;
    }

    const fields = [];
    const extras = [];
    const topBtns = [
      `<button type="button" class="tp-imp-btn view-btn" id="tp-adv-view" title="Cambiar proyección radiográfica">Vista: ${getAdvancedViewLabel(imp)}</button>`
    ];
    const actions = [];

    if (imp.type === 'tension_band') {
      fields.push(`<div class="tp-imp-field" style="grid-column:1/-1;"><span>Configuración</span><select class="tp-imp-sel" data-adv-str="variant">${spec.variants.map((v) => `<option value="${v.id}" ${v.id === imp.variant ? 'selected' : ''}>${v.label}</option>`).join('')}</select></div>`);
      if (imp.variant !== 'olecranon_screw' && imp.viewMode !== 'profile') {
        const wMm = Math.round(imp.widthMm || 22);
        extras.push(`<div class="tp-imp-slider-row"><span class="lbl">Ancho</span><input type="range" class="tp-imp-range" data-range="widthMm" min="8" max="65" step="1" value="${wMm}" /><span class="tp-imp-val" data-val="widthMm">${wMm}mm</span></div>`);
      }
    } else if (imp.type === 'nail_humerus' || imp.type === 'nail_femur_retrograde') {
      const isRetro = imp.type === 'nail_femur_retrograde';
      const proxOpts = isRetro ? [0, 1, 2] : [0, 1, 2, 3, 4];
      const distOpts = isRetro ? [2, 3, 4] : [0, 1, 2];
      fields.push(`<div class="tp-imp-field"><span>Diámetro</span><select class="tp-imp-sel" data-adv-num="diameterMm">${buildOptions(spec.diaOptionsMm, imp.diameterMm, (v) => `Ø${v} mm`)}</select></div>`);
      fields.push(`<div class="tp-imp-field"><span>Longitud</span><select class="tp-imp-sel" data-adv-num="lengthMm">${buildOptions(spec.lenOptionsMm, imp.lengthMm, (v) => `${v} mm`)}</select></div>`);
      fields.push(`<div class="tp-imp-field"><span>Bloq. Prox</span><select class="tp-imp-sel" data-adv-num="proxScrews">${buildOptions(proxOpts, imp.proxScrews ?? (isRetro ? 2 : 3))}</select></div>`);
      fields.push(`<div class="tp-imp-field"><span>Bloq. Dist</span><select class="tp-imp-sel" data-adv-num="distScrews">${buildOptions(distOpts, imp.distScrews ?? (isRetro ? 3 : 2))}</select></div>`);
    } else if (imp.type === 'plate_recon_malleable') {
      const rSpec = getReconVariantSpec(imp.reconVariant || 'straight');
      const rHoles = rSpec.holeOptions.includes(imp.holes) ? imp.holes : rSpec.defaultHoles;
      imp.holes = rHoles;
      fields.push(`<div class="tp-imp-field" style="grid-column:1/-1;"><span>Forma de Reconstrucción</span><select class="tp-imp-sel" id="tp-adv-recon-var">${RECON_VARIANTS.map((v) => `<option value="${v.id}" ${v.id === rSpec.id ? 'selected' : ''}>${v.label}</option>`).join('')}</select></div>`);
      fields.push(`<div class="tp-imp-field"><span>Orificios</span><select class="tp-imp-sel" data-adv-holes>${buildOptions(rSpec.holeOptions, rHoles, (v) => `${v} orif.`)}</select></div>`);
      topBtns.push('<button type="button" class="tp-imp-btn" id="tp-adv-straight" title="Restaurar curvatura anatómica base">Reset forma</button>');
    } else if (imp.type === 'screw_cannulated_herbert') {
      const curLen = Math.round(imp.lengthMm || 75);
      fields.push(`<div class="tp-imp-field" style="grid-column:1/-1;"><span>Tipo de Tornillo</span><select class="tp-imp-sel" id="tp-adv-cann-var">${spec.variants.map((v) => `<option value="${v.id}" ${v.id === imp.variant ? 'selected' : ''}>${v.label}</option>`).join('')}</select></div>`);
      fields.push(`<div class="tp-imp-field"><span>Diámetro</span><select class="tp-imp-sel" data-adv-num="diameterMm">${buildOptions(spec.diaOptionsMm, imp.diameterMm, (v) => `Ø${v} mm`)}</select></div>`);
      extras.push(`<div class="tp-imp-slider-row"><span class="lbl">Long.</span><input type="range" class="tp-imp-range" data-range="lengthMm" min="14" max="115" step="1" value="${curLen}" /><span class="tp-imp-val" data-val="lengthMm">${curLen}mm</span></div>`);
    } else if (imp.type === 'cerclage_cable') {
      const wMm = Math.round(imp.widthMm || 34);
      const spMm = Math.round(imp.spacingMm || 18);
      fields.push(`<div class="tp-imp-field" style="grid-column:1/-1;"><span>Tipo de Cerclaje</span><select class="tp-imp-sel" data-adv-str="variant">${spec.variants.map((v) => `<option value="${v.id}" ${v.id === imp.variant ? 'selected' : ''}>${v.label}</option>`).join('')}</select></div>`);
      fields.push(`<div class="tp-imp-field"><span>Cables / Bandas</span><select class="tp-imp-sel" data-adv-num="cableCount">${buildOptions([1, 2, 3], imp.cableCount ?? 2, (v) => `${v}×`)}</select></div>`);
      extras.push(`<div class="tp-imp-slider-row"><span class="lbl">Ancho</span><input type="range" class="tp-imp-range" data-range="widthMm" min="12" max="65" step="1" value="${wMm}" /><span class="tp-imp-val" data-val="widthMm">${wMm}mm</span></div>`);
      if ((imp.cableCount ?? 2) > 1 && imp.viewMode !== 'profile') {
        extras.push(`<div class="tp-imp-slider-row"><span class="lbl">Separ.</span><input type="range" class="tp-imp-range" data-range="spacingMm" min="8" max="36" step="1" value="${spMm}" /><span class="tp-imp-val" data-val="spacingMm">${spMm}mm</span></div>`);
      }
    } else if (imp.type === 'plate_pilon_ankle') {
      const pSpec = getPilonVariantSpec(imp.pilonVariant || 'medial_distal_tibia');
      const pHoles = pSpec.holeOptions.includes(imp.holes) ? imp.holes : pSpec.defaultHoles;
      imp.holes = pHoles;
      fields.push(`<div class="tp-imp-field" style="grid-column:1/-1;"><span>Placa Pilón / Tobillo</span><select class="tp-imp-sel" id="tp-adv-pilon-var">${PILON_VARIANTS.map((v) => `<option value="${v.id}" ${v.id === pSpec.id ? 'selected' : ''}>${v.label}</option>`).join('')}</select></div>`);
      fields.push(`<div class="tp-imp-field"><span>Orificios</span><select class="tp-imp-sel" data-adv-holes>${buildOptions(pSpec.holeOptions, pHoles, (v) => `${v} orif.`)}</select></div>`);
    } else if (imp.type === 'plate_dorsal_radius') {
      const dSpec = getDorsalRadiusVariantSpec(imp.dorsalVariant || 'dorsal_intermediate');
      const dHoles = dSpec.holeOptions.includes(imp.holes) ? imp.holes : dSpec.defaultHoles;
      imp.holes = dHoles;
      fields.push(`<div class="tp-imp-field" style="grid-column:1/-1;"><span>Columna Dorsal</span><select class="tp-imp-sel" id="tp-adv-dorsal-var">${DORSAL_RADIUS_VARIANTS.map((v) => `<option value="${v.id}" ${v.id === dSpec.id ? 'selected' : ''}>${v.label}</option>`).join('')}</select></div>`);
      fields.push(`<div class="tp-imp-field"><span>Orificios</span><select class="tp-imp-sel" data-adv-holes>${buildOptions(dSpec.holeOptions, dHoles, (v) => `${v} orif.`)}</select></div>`);
    } else if (imp.type === 'plate_periprosthetic_femur') {
      const ppSpec = getPeriprostheticVariantSpec(imp.periprostheticVariant || 'proximal_hook_cable');
      const ppHoles = ppSpec.holeOptions.includes(imp.holes) ? imp.holes : ppSpec.defaultHoles;
      imp.holes = ppHoles;
      fields.push(`<div class="tp-imp-field" style="grid-column:1/-1;"><span>Placa Periprotésica</span><select class="tp-imp-sel" id="tp-adv-pp-var">${PERIPROSTHETIC_VARIANTS.map((v) => `<option value="${v.id}" ${v.id === ppSpec.id ? 'selected' : ''}>${v.label}</option>`).join('')}</select></div>`);
      fields.push(`<div class="tp-imp-field"><span>Orificios</span><select class="tp-imp-sel" data-adv-holes>${buildOptions(ppSpec.holeOptions, ppHoles, (v) => `${v} orif.`)}</select></div>`);
      fields.push(`<div class="tp-imp-field"><span>Cables</span><select class="tp-imp-sel" data-adv-num="cableCount">${buildOptions([0, 1, 2, 3, 4], imp.cableCount ?? 2, (v) => `${v} cab.`)}</select></div>`);
    } else if (imp.type === 'plate_tibial_plateau_medial') {
      const tpSpec = getTibialPlateauVariantSpec(imp.plateauVariant || 'medial_rafting');
      const tpHoles = tpSpec.holeOptions.includes(imp.holes) ? imp.holes : tpSpec.defaultHoles;
      imp.holes = tpHoles;
      fields.push(`<div class="tp-imp-field" style="grid-column:1/-1;"><span>Placa Platillo Tibial</span><select class="tp-imp-sel" id="tp-adv-tp-var">${TIBIAL_PLATEAU_VARIANTS.map((v) => `<option value="${v.id}" ${v.id === tpSpec.id ? 'selected' : ''}>${v.label}</option>`).join('')}</select></div>`);
      fields.push(`<div class="tp-imp-field"><span>Orificios</span><select class="tp-imp-sel" data-adv-holes>${buildOptions(tpSpec.holeOptions, tpHoles, (v) => `${v} orif.`)}</select></div>`);
    } else if (imp.type === 'nail_elastic_ten') {
      const wMm = Math.round(imp.widthMm || 22);
      fields.push(`<div class="tp-imp-field"><span>Diámetro</span><select class="tp-imp-sel" data-adv-num="diameterMm">${buildOptions(spec.diaOptionsMm, imp.diameterMm, (v) => `Ø${v} mm`)}</select></div>`);
      fields.push(`<div class="tp-imp-field"><span>Longitud</span><select class="tp-imp-sel" data-adv-num="lengthMm">${buildOptions(spec.lenOptionsMm, imp.lengthMm, (v) => `${v} mm`)}</select></div>`);
      extras.push(`<div class="tp-imp-slider-row"><span class="lbl">Arco</span><input type="range" class="tp-imp-range" data-range="widthMm" min="10" max="45" step="1" value="${wMm}" /><span class="tp-imp-val" data-val="widthMm">${wMm}mm</span></div>`);
    } else if (imp.type === 'k_wire_free') {
      const curLen = Math.round(imp.lengthMm || 110);
      fields.push(`<div class="tp-imp-field" style="grid-column:1/-1;"><span>Tipo de Aguja K</span><select class="tp-imp-sel" data-adv-str="variant">${spec.variants.map((v) => `<option value="${v.id}" ${v.id === imp.variant ? 'selected' : ''}>${v.label}</option>`).join('')}</select></div>`);
      fields.push(`<div class="tp-imp-field"><span>Diámetro</span><select class="tp-imp-sel" data-adv-num="diameterMm">${buildOptions(spec.diaOptionsMm, imp.diameterMm || 1.6, (v) => `Ø${v} mm`)}</select></div>`);
      extras.push(`<div class="tp-imp-slider-row"><span class="lbl">Long.</span><input type="range" class="tp-imp-range" data-range="lengthMm" min="45" max="220" step="5" value="${curLen}" /><span class="tp-imp-val" data-val="lengthMm">${curLen}mm</span></div>`);
      topBtns.push(`<button type="button" class="tp-imp-btn ${imp.bentTail !== false ? 'active' : ''}" id="tp-adv-kw-tail" title="Alternar cola proximal doblada antirretroceso">${imp.bentTail !== false ? 'Cola Doblada' : 'Cola Recta'}</button>`);
    } else if (imp.type === 'cortical_button') {
      const bSpec = getCorticalButtonVariantSpec(imp.buttonVariant || 'syndesmosis');
      const curLen = Math.round(imp.lengthMm || bSpec.defaultLenMm);
      fields.push(`<div class="tp-imp-field" style="grid-column:1/-1;"><span>Sistema de Suspensión</span><select class="tp-imp-sel" id="tp-adv-btn-var">${CORTICAL_BUTTON_VARIANTS.map((v) => `<option value="${v.id}" ${v.id === bSpec.id ? 'selected' : ''}>${v.label}</option>`).join('')}</select></div>`);
      fields.push(`<div class="tp-imp-field"><span>Haces / Botones</span><select class="tp-imp-sel" data-adv-num="buttonCount">${buildOptions([1, 2], imp.buttonCount ?? 1, (v) => `${v}×`)}</select></div>`);
      extras.push(`<div class="tp-imp-slider-row"><span class="lbl">Túnel</span><input type="range" class="tp-imp-range" data-range="lengthMm" min="15" max="95" step="1" value="${curLen}" /><span class="tp-imp-val" data-val="lengthMm">${curLen}mm</span></div>`);
    } else if (imp.type === 'plate_osteotomy_tomofix') {
      const oSpec = getOsteotomyVariantSpec(imp.osteotomyVariant || 'hto_medial_tibia');
      const oHoles = oSpec.holeOptions.includes(imp.holes) ? imp.holes : oSpec.defaultHoles;
      imp.holes = oHoles;
      fields.push(`<div class="tp-imp-field" style="grid-column:1/-1;"><span>Placa de Osteotomía</span><select class="tp-imp-sel" id="tp-adv-ost-var">${OSTEOTOMY_VARIANTS.map((v) => `<option value="${v.id}" ${v.id === oSpec.id ? 'selected' : ''}>${v.label}</option>`).join('')}</select></div>`);
      fields.push(`<div class="tp-imp-field"><span>Orificios</span><select class="tp-imp-sel" data-adv-holes>${buildOptions(oSpec.holeOptions, oHoles, (v) => `${v} orif.`)}</select></div>`);
    } else if (imp.type === 'plate_prox_femur_fns') {
      const fSpec = getProxFemurFnsVariantSpec(imp.fnsVariant || 'fns_130');
      const fHoles = fSpec.holeOptions.includes(imp.holes) ? imp.holes : fSpec.defaultHoles;
      imp.holes = fHoles;
      fields.push(`<div class="tp-imp-field" style="grid-column:1/-1;"><span>Sistema Fémur Proximal</span><select class="tp-imp-sel" id="tp-adv-fns-var">${PROX_FEMUR_FNS_VARIANTS.map((v) => `<option value="${v.id}" ${v.id === fSpec.id ? 'selected' : ''}>${v.label}</option>`).join('')}</select></div>`);
      fields.push(`<div class="tp-imp-field"><span>Orificios Placa</span><select class="tp-imp-sel" data-adv-holes>${buildOptions(fSpec.holeOptions, fHoles, (v) => `${v} orif.`)}</select></div>`);
    } else if (imp.type === 'nail_ttc_hindfoot') {
      fields.push(`<div class="tp-imp-field"><span>Diámetro</span><select class="tp-imp-sel" data-adv-num="diameterMm">${buildOptions(spec.diaOptionsMm, imp.diameterMm || 11, (v) => `Ø${v} mm`)}</select></div>`);
      fields.push(`<div class="tp-imp-field"><span>Longitud</span><select class="tp-imp-sel" data-adv-num="lengthMm">${buildOptions(spec.lenOptionsMm, imp.lengthMm || 180, (v) => `${v} mm`)}</select></div>`);
      fields.push(`<div class="tp-imp-field"><span>Bloq. Tibiales</span><select class="tp-imp-sel" data-adv-num="proxScrews">${buildOptions([1, 2], imp.proxScrews ?? 2)}</select></div>`);
      fields.push(`<div class="tp-imp-field"><span>Bloq. Retropié</span><select class="tp-imp-sel" data-adv-num="distScrews">${buildOptions([2, 3], imp.distScrews ?? 3)}</select></div>`);
    } else if (imp.type === 'plate_patella_mesh') {
      const pSpec = getPatellaMeshVariantSpec(imp.patellaVariant || 'patella_star');
      fields.push(`<div class="tp-imp-field" style="grid-column:1/-1;"><span>Diseño Rótula (2.7 mm)</span><select class="tp-imp-sel" id="tp-adv-pat-var">${PATELLA_MESH_VARIANTS.map((v) => `<option value="${v.id}" ${v.id === pSpec.id ? 'selected' : ''}>${v.label}</option>`).join('')}</select></div>`);
    } else if (imp.type === 'plate_mini_frag') {
      const mSpec = getMiniFragVariantSpec(imp.miniVariant || 'radial_head_t');
      fields.push(`<div class="tp-imp-field" style="grid-column:1/-1;"><span>Mini-Fragmento (2.0 / 2.4 mm)</span><select class="tp-imp-sel" id="tp-adv-mini-var">${MINI_FRAG_VARIANTS.map((v) => `<option value="${v.id}" ${v.id === mSpec.id ? 'selected' : ''}>${v.label}</option>`).join('')}</select></div>`);
      if (mSpec.id === 'compression_staple') {
        const wMm = Math.round(imp.widthMm || 14);
        const lMm = Math.round(imp.lengthMm || 16);
        extras.push(`<div class="tp-imp-slider-row"><span class="lbl">Puente</span><input type="range" class="tp-imp-range" data-range="widthMm" min="8" max="24" step="1" value="${wMm}" /><span class="tp-imp-val" data-val="widthMm">${wMm}mm</span></div>`);
        extras.push(`<div class="tp-imp-slider-row"><span class="lbl">Patas</span><input type="range" class="tp-imp-range" data-range="lengthMm" min="10" max="26" step="1" value="${lMm}" /><span class="tp-imp-val" data-val="lengthMm">${lMm}mm</span></div>`);
      } else {
        const mHoles = mSpec.holeOptions.includes(imp.holes) ? imp.holes : mSpec.defaultHoles;
        imp.holes = mHoles;
        fields.push(`<div class="tp-imp-field"><span>Orificios</span><select class="tp-imp-sel" data-adv-holes>${buildOptions(mSpec.holeOptions, mHoles, (v) => `${v} orif.`)}</select></div>`);
      }
    } else if (imp.type === 'plate_pelvis_quadrilateral') {
      const pqSpec = getPelvisQuadVariantSpec(imp.pelvisVariant || 'suprapectineal_quad');
      const pqHoles = pqSpec.holeOptions.includes(imp.holes) ? imp.holes : pqSpec.defaultHoles;
      imp.holes = pqHoles;
      fields.push(`<div class="tp-imp-field" style="grid-column:1/-1;"><span>Placa Acetábulo / Stoppa</span><select class="tp-imp-sel" id="tp-adv-pq-var">${PELVIS_QUAD_VARIANTS.map((v) => `<option value="${v.id}" ${v.id === pqSpec.id ? 'selected' : ''}>${v.label}</option>`).join('')}</select></div>`);
      fields.push(`<div class="tp-imp-field"><span>Orificios</span><select class="tp-imp-sel" data-adv-holes>${buildOptions(pqSpec.holeOptions, pqHoles, (v) => `${v} orif.`)}</select></div>`);
      topBtns.push('<button type="button" class="tp-imp-btn" id="tp-adv-straight" title="Restaurar curvatura iliopectínea anatómica">Reset forma</button>');
    } else if (imp.type === 'ext_fixator_pelvic') {
      const pfSpec = getPelvicFixatorVariantSpec(imp.pelvicFixVariant || 'supraacetabular_anterior');
      const wMm = Math.round(imp.widthMm || pfSpec.defaultWidthMm);
      fields.push(`<div class="tp-imp-field" style="grid-column:1/-1;"><span>Marco Pélvico</span><select class="tp-imp-sel" id="tp-adv-pf-var">${PELVIC_FIXATOR_VARIANTS.map((v) => `<option value="${v.id}" ${v.id === pfSpec.id ? 'selected' : ''}>${v.label}</option>`).join('')}</select></div>`);
      fields.push(`<div class="tp-imp-field"><span>Ø Pines</span><select class="tp-imp-sel" data-adv-num="pinDiameterMm">${buildOptions(spec.diaOptionsMm, imp.pinDiameterMm || 5, (v) => `Ø${v} mm`)}</select></div>`);
      extras.push(`<div class="tp-imp-slider-row"><span class="lbl">Ancho</span><input type="range" class="tp-imp-range" data-range="widthMm" min="110" max="320" step="2" value="${wMm}" /><span class="tp-imp-val" data-val="widthMm">${wMm}mm</span></div>`);
    } else if (imp.type === 'ext_fixator_bridging') {
      const fxSpec = getBridgingFixatorVariantSpec(imp.fixatorVariant || 'knee_elbow_bridge');
      fields.push(`<div class="tp-imp-field" style="grid-column:1/-1;"><span>Marco Transarticular</span><select class="tp-imp-sel" id="tp-adv-fx-var">${BRIDGING_FIXATOR_VARIANTS.map((v) => `<option value="${v.id}" ${v.id === fxSpec.id ? 'selected' : ''}>${v.label}</option>`).join('')}</select></div>`);
      fields.push(`<div class="tp-imp-field"><span>Ø Pines</span><select class="tp-imp-sel" data-adv-num="pinDiameterMm">${buildOptions(spec.diaOptionsMm, imp.pinDiameterMm || 5, (v) => `Ø${v} mm`)}</select></div>`);
      fields.push(`<div class="tp-imp-field"><span>Largo Marco</span><select class="tp-imp-sel" data-adv-num="lengthMm">${buildOptions(spec.lenOptionsMm, imp.lengthMm || 300, (v) => `${v} mm`)}</select></div>`);
    } else {
      fields.push(`<div class="tp-imp-field"><span>Orificios</span><select class="tp-imp-sel" data-adv-holes>${buildOptions(spec.holeOptions, imp.holes, (v) => `${v} orif.`)}</select></div>`);
    }

    if (isAdvPlate && imp.type !== 'plate_patella_mesh') {
      topBtns.push(`<button type="button" class="tp-imp-btn ${imp.lowProfile !== false ? 'active' : ''}" id="tp-adv-lowprof" title="Alternar muescas LC-DCP de bajo perfil">${imp.lowProfile !== false ? 'Bajo Perfil' : 'Perfil Est.'}</button>`);
    }
    if (hasScrews) {
      const isAdvNail = imp.type === 'nail_humerus' || imp.type === 'nail_femur_retrograde' || imp.type === 'nail_ttc_hindfoot';
      const isAdvFix = imp.type === 'ext_fixator_bridging' || imp.type === 'ext_fixator_pelvic';
      topBtns.push(`<button type="button" class="tp-imp-btn ${imp.showScrews !== false ? 'active' : ''}" id="tp-adv-screws">${isAdvFix ? 'Pines' : isAdvNail ? 'Bloqueos' : 'Tornillos'}</button>`);
    }
    if (typeof m.onReduceToImplant === 'function' && (hasScrews || ADV_REDUCIBLE_NO_SCREW_TYPES.has(imp.type))) {
      actions.push('<button type="button" class="tp-imp-btn reduce-btn" id="tp-imp-reduce">🎯 Reducir</button>');
    }
    actions.push(`<button type="button" class="tp-imp-btn" id="tp-imp-flip">${imp.flipped === -1 ? 'Izq ⇄' : 'Der ⇄'}</button>`);
    actions.push('<button type="button" class="tp-imp-btn" id="tp-imp-rot-l">↶ 1°</button>');
    actions.push('<button type="button" class="tp-imp-btn" id="tp-imp-rot-r">1° ↷</button>');
    actions.push(`<button type="button" class="tp-imp-btn ${imp.opacity < 0.7 ? 'active' : ''}" id="tp-imp-alpha">Transp.</button>`);
    actions.push('<button type="button" class="tp-imp-btn" id="tp-imp-dup">Duplicar</button>');

    this.bodyEl.innerHTML = `
      <div class="tp-imp-stat" id="tp-imp-stat-val">${this.formatSpecText(imp)}</div>
      <div class="tp-imp-row">${topBtns.join('')}</div>
      <div class="tp-imp-grid">${fields.join('')}</div>
      ${extras.join('')}
      ${hasScrews ? this._buildHoleMapHtml(imp) : ''}
      ${hasScrews ? this._buildSelectedScrewEditorHtml(activeScrew, imp) : ''}
      ${this._buildSharedVisualControls(imp)}
      <div class="tp-imp-row">${actions.join('')}</div>
    `;

    this._bindCommonEvents(imp);
    if (hasScrews) this._bindScrewEvents(imp, activeScrew);

    this.bodyEl.querySelector('#tp-adv-view')?.addEventListener('click', () => {
      imp.viewMode = imp.viewMode === 'profile' ? 'front' : 'profile';
      if (imp.type === 'plate_pelvis_quadrilateral') {
        imp.ctrlPts = makePelvisQuadPresetCtrlPts(imp.pelvisVariant || 'suprapectineal_quad', imp.holes || 12, imp.viewMode);
      }
      this.sync();
      m.onStatus(`${spec.shortName}: vista cambiada a ${getAdvancedViewLabel(imp)}.`);
      m.onChange();
    });
    this.bodyEl.querySelector('#tp-adv-lowprof')?.addEventListener('click', () => {
      imp.lowProfile = imp.lowProfile === false;
      this.sync();
      m.onStatus(imp.lowProfile ? `${spec.shortName}: Bajo Perfil (muescas LC-DCP).` : `${spec.shortName}: Perfil Estándar.`);
      m.onChange();
    });
    this.bodyEl.querySelectorAll('[data-adv-str]').forEach((sel) => {
      sel.addEventListener('change', () => {
        imp[sel.dataset.advStr] = sel.value;
        this.sync();
        m.onChange();
      });
    });
    this.bodyEl.querySelectorAll('[data-adv-num]').forEach((sel) => {
      sel.addEventListener('change', () => {
        const key = sel.dataset.advNum;
        imp[key] = parseFloat(sel.value);
        if (key === 'proxScrews' || key === 'distScrews' || key === 'pinDiameterMm') {
          m._syncImplantScrews(imp);
          this.sync();
        } else if (key === 'cableCount' || key === 'buttonCount') {
          this.sync();
        } else {
          this.updateStatText(imp);
        }
        m.onChange();
      });
    });
    this.bodyEl.querySelector('#tp-adv-recon-var')?.addEventListener('change', (e) => {
      const nextVar = e.target.value;
      const rSpec = getReconVariantSpec(nextVar);
      imp.reconVariant = rSpec.id;
      imp.holes = rSpec.defaultHoles;
      imp.lengthMm = rSpec.defaultHoles * (rSpec.pitchMm || 14);
      imp.ctrlPts = makeReconPresetCtrlPts(rSpec.id, imp.holes);
      imp.screws = [];
      m._syncImplantScrews(imp);
      this.sync();
      m.onStatus(`Placa de Reconstrucción: ${rSpec.label}. Moldee los 3 nodos verdes o edite los tornillos.`);
      m.onChange();
    });
    this.bodyEl.querySelector('#tp-adv-cann-var')?.addEventListener('change', (e) => {
      imp.variant = e.target.value;
      if (imp.variant === 'herbert_headless') {
        imp.diameterMm = 3.0;
        imp.lengthMm = 28;
      } else {
        imp.diameterMm = 6.5;
        imp.lengthMm = 75;
      }
      this.sync();
      m.onChange();
    });
    this.bodyEl.querySelector('#tp-adv-pilon-var')?.addEventListener('change', (e) => {
      const pSpec = getPilonVariantSpec(e.target.value);
      imp.pilonVariant = pSpec.id;
      imp.holes = pSpec.defaultHoles;
      imp.lengthMm = getPilonLengthMm(pSpec.id, imp.holes);
      imp.screws = [];
      m._syncImplantScrews(imp);
      this.sync();
      m.onStatus(`Placa Pilón / Tobillo: ${pSpec.label}. Alterne AP / Lateral y ajuste cada tornillo.`);
      m.onChange();
    });
    this.bodyEl.querySelector('#tp-adv-dorsal-var')?.addEventListener('change', (e) => {
      const dSpec = getDorsalRadiusVariantSpec(e.target.value);
      imp.dorsalVariant = dSpec.id;
      imp.holes = dSpec.defaultHoles;
      imp.lengthMm = dSpec.baseHeadMm + Math.max(2, imp.holes - dSpec.distalCount) * dSpec.pitchMm;
      imp.screws = [];
      m._syncImplantScrews(imp);
      this.sync();
      m.onChange();
    });
    this.bodyEl.querySelector('#tp-adv-pp-var')?.addEventListener('change', (e) => {
      const ppSpec = getPeriprostheticVariantSpec(e.target.value);
      imp.periprostheticVariant = ppSpec.id;
      imp.holes = ppSpec.defaultHoles;
      imp.lengthMm = 36 + imp.holes * ppSpec.pitchMm;
      imp.screws = [];
      m._syncImplantScrews(imp);
      this.sync();
      m.onChange();
    });
    this.bodyEl.querySelector('#tp-adv-tp-var')?.addEventListener('change', (e) => {
      const tpSpec = getTibialPlateauVariantSpec(e.target.value);
      imp.plateauVariant = tpSpec.id;
      imp.holes = tpSpec.defaultHoles;
      imp.lengthMm = tpSpec.baseHeadMm + Math.max(2, imp.holes - tpSpec.proxCount) * tpSpec.pitchMm;
      imp.screws = [];
      m._syncImplantScrews(imp);
      this.sync();
      m.onChange();
    });
    this.bodyEl.querySelector('#tp-adv-kw-tail')?.addEventListener('click', () => {
      imp.bentTail = imp.bentTail === false;
      this.sync();
      m.onChange();
    });
    this.bodyEl.querySelector('#tp-adv-btn-var')?.addEventListener('change', (e) => {
      const bSpec = getCorticalButtonVariantSpec(e.target.value);
      imp.buttonVariant = bSpec.id;
      imp.lengthMm = bSpec.defaultLenMm;
      this.sync();
      m.onChange();
    });
    this.bodyEl.querySelector('#tp-adv-ost-var')?.addEventListener('change', (e) => {
      const oSpec = getOsteotomyVariantSpec(e.target.value);
      imp.osteotomyVariant = oSpec.id;
      imp.holes = oSpec.defaultHoles;
      imp.lengthMm = getOsteotomyLengthMm(oSpec.id, imp.holes);
      imp.screws = [];
      m._syncImplantScrews(imp);
      this.sync();
      m.onStatus(`Placa de Osteotomía: ${oSpec.label}. Alinee el puente sólido sobre el foco CORA.`);
      m.onChange();
    });
    this.bodyEl.querySelector('#tp-adv-fns-var')?.addEventListener('change', (e) => {
      const fSpec = getProxFemurFnsVariantSpec(e.target.value);
      imp.fnsVariant = fSpec.id;
      imp.holes = fSpec.defaultHoles;
      imp.lengthMm = getProxFemurFnsLengthMm(fSpec.id, imp.holes);
      imp.screws = [];
      m._syncImplantScrews(imp);
      this.sync();
      m.onStatus(`Sistema Fémur Proximal: ${fSpec.label}. Ajuste cada tornillo desde la punta o el mapa.`);
      m.onChange();
    });
    this.bodyEl.querySelector('#tp-adv-pat-var')?.addEventListener('change', (e) => {
      const pSpec = getPatellaMeshVariantSpec(e.target.value);
      imp.patellaVariant = pSpec.id;
      imp.lengthMm = pSpec.defaultLenMm;
      imp.widthMm = pSpec.defaultWidthMm;
      imp.screws = [];
      m._syncImplantScrews(imp);
      this.sync();
      m.onStatus(`Placa de Rótula: ${pSpec.label}. En vista Lateral ajuste el largo de los tornillos sin invadir la carilla articular.`);
      m.onChange();
    });
    this.bodyEl.querySelector('#tp-adv-mini-var')?.addEventListener('change', (e) => {
      const mSpec = getMiniFragVariantSpec(e.target.value);
      imp.miniVariant = mSpec.id;
      imp.systemMm = mSpec.systemMm;
      imp.holes = mSpec.defaultHoles;
      imp.lengthMm = getMiniFragLengthMm(mSpec.id, imp.holes);
      if (mSpec.defaultWidthMm) imp.widthMm = mSpec.defaultWidthMm;
      imp.screws = [];
      m.selectedScrewId = null;
      m._syncImplantScrews(imp);
      this.sync();
      m.onStatus(`Mini-Fragmento: ${mSpec.label}.`);
      m.onChange();
    });
    this.bodyEl.querySelector('#tp-adv-pq-var')?.addEventListener('change', (e) => {
      const pqSpec = getPelvisQuadVariantSpec(e.target.value);
      imp.pelvisVariant = pqSpec.id;
      imp.holes = pqSpec.defaultHoles;
      imp.lengthMm = getPelvisQuadLengthMm(pqSpec.id, imp.holes);
      imp.ctrlPts = makePelvisQuadPresetCtrlPts(pqSpec.id, imp.holes, imp.viewMode || 'front');
      imp.screws = [];
      m._syncImplantScrews(imp);
      this.sync();
      m.onStatus(`Placa Pélvica: ${pqSpec.label}. Moldee los 3 nodos verdes y ajuste los tornillos de Columna Posterior e Infraacetabular.`);
      m.onChange();
    });
    this.bodyEl.querySelector('#tp-adv-pf-var')?.addEventListener('change', (e) => {
      const pfSpec = getPelvicFixatorVariantSpec(e.target.value);
      imp.pelvicFixVariant = pfSpec.id;
      imp.widthMm = pfSpec.defaultWidthMm;
      imp.screws = [];
      m._syncImplantScrews(imp);
      this.sync();
      m.onStatus(`Fijador Pélvico: ${pfSpec.label}. Arrastre el nodo verde para ajustar el ancho pélvico o las puntas de los pines.`);
      m.onChange();
    });
    this.bodyEl.querySelector('#tp-adv-fx-var')?.addEventListener('change', (e) => {
      const fxSpec = getBridgingFixatorVariantSpec(e.target.value);
      imp.fixatorVariant = fxSpec.id;
      imp.screws = [];
      m._syncImplantScrews(imp);
      this.sync();
      m.onChange();
    });
    this.bodyEl.querySelector('[data-adv-holes]')?.addEventListener('change', (e) => {
      const h = parseInt(e.target.value, 10);
      imp.holes = h;
      if (imp.type === 'plate_recon_malleable') {
        const rSpec = getReconVariantSpec(imp.reconVariant || 'straight');
        imp.lengthMm = h * (rSpec.pitchMm || 14);
        imp.ctrlPts = makeReconPresetCtrlPts(rSpec.id, h);
      } else if (imp.type === 'plate_pilon_ankle') {
        imp.lengthMm = getPilonLengthMm(imp.pilonVariant || 'medial_distal_tibia', h);
      } else if (imp.type === 'plate_olecranon') {
        imp.lengthMm = 46 + Math.max(2, h - 3) * 14;
      } else if (imp.type === 'plate_dorsal_radius') {
        const dSpec = getDorsalRadiusVariantSpec(imp.dorsalVariant || 'dorsal_intermediate');
        imp.lengthMm = dSpec.baseHeadMm + Math.max(2, h - dSpec.distalCount) * dSpec.pitchMm;
      } else if (imp.type === 'plate_periprosthetic_femur') {
        const ppSpec = getPeriprostheticVariantSpec(imp.periprostheticVariant || 'proximal_hook_cable');
        imp.lengthMm = 36 + h * ppSpec.pitchMm;
      } else if (imp.type === 'plate_tibial_plateau_medial') {
        const tpSpec = getTibialPlateauVariantSpec(imp.plateauVariant || 'medial_rafting');
        imp.lengthMm = tpSpec.baseHeadMm + Math.max(2, h - tpSpec.proxCount) * tpSpec.pitchMm;
      } else if (imp.type === 'plate_osteotomy_tomofix') {
        imp.lengthMm = getOsteotomyLengthMm(imp.osteotomyVariant || 'hto_medial_tibia', h);
      } else if (imp.type === 'plate_prox_femur_fns') {
        imp.lengthMm = getProxFemurFnsLengthMm(imp.fnsVariant || 'fns_130', h);
      } else if (imp.type === 'plate_mini_frag') {
        imp.lengthMm = getMiniFragLengthMm(imp.miniVariant || 'radial_head_t', h);
      } else if (imp.type === 'plate_pelvis_quadrilateral') {
        imp.lengthMm = getPelvisQuadLengthMm(imp.pelvisVariant || 'suprapectineal_quad', h);
        imp.ctrlPts = makePelvisQuadPresetCtrlPts(imp.pelvisVariant || 'suprapectineal_quad', h, imp.viewMode || 'front');
      } else {
        imp.lengthMm = imp.type === 'plate_humeral_helical' ? 80 + h * 12 : 58 + h * 10;
      }
      m._syncImplantScrews(imp);
      this.sync();
      m.onChange();
    });
    this.bodyEl.querySelector('#tp-adv-straight')?.addEventListener('click', () => {
      if (imp.type === 'plate_pelvis_quadrilateral') {
        imp.ctrlPts = makePelvisQuadPresetCtrlPts(imp.pelvisVariant || 'suprapectineal_quad', imp.holes || 12, imp.viewMode || 'front');
      } else {
        imp.ctrlPts = makeReconPresetCtrlPts(imp.reconVariant || 'straight', imp.holes || 8);
      }
      m.onStatus('Curvatura anatómica restaurada.');
      m.onChange();
    });
    this.bodyEl.querySelector('#tp-adv-screws')?.addEventListener('click', () => {
      imp.showScrews = imp.showScrews === false;
      if (!imp.showScrews) m.selectedScrewId = null;
      this.sync();
      m.onChange();
    });
  }

  _renderClassic(imp) {
    const m = this.mgr;
    const isPlate = PLATE_TYPES.has(imp.type);
    const isScrew = imp.type.startsWith('screw_');
    const isNail = NAIL_TYPES.has(imp.type);
    const isFixator = imp.type === 'ext_fixator';
    const isDhs = imp.type === 'plate_dhs';
    const primarySizeLabel = isPlate ? 'Orif.' : 'Long.';
    const showScrewsToggle = isPlate || isNail;
    const supportsLowProfile = isPlate && !isDhs && imp.type !== 'plate_clavicle' && imp.type !== 'plate_hook';

    this.titleEl.textContent = `⠿ ${isPlate ? 'Placa' : isNail ? 'Clavo' : isFixator ? 'Fijador Ext.' : 'Tornillo'}`;

    let activeScrew = m.getSelectedScrew(imp);
    if (activeScrew && !activeScrew.active) {
      m.selectedScrewId = null;
      activeScrew = null;
    }

    this.bodyEl.innerHTML = `
      <div class="tp-imp-stat" id="tp-imp-stat-val">${this.formatSpecText(imp)}</div>
      <div class="tp-imp-row">
        <button type="button" class="tp-imp-btn view-btn" id="tp-imp-view">Vista: ${m._getViewLabel(imp)}</button>
        <button type="button" class="tp-imp-btn" id="tp-imp-minus">− ${primarySizeLabel}</button>
        <button type="button" class="tp-imp-btn" id="tp-imp-plus">+ ${primarySizeLabel}</button>
        ${!isDhs ? '<button type="button" class="tp-imp-btn" id="tp-imp-sys">Ø Calibre</button>' : ''}
        ${supportsLowProfile ? `<button type="button" class="tp-imp-btn ${imp.lowProfile !== false ? 'active' : ''}" id="tp-imp-lowprof" title="Alternar muescas LC-DCP de bajo perfil">${imp.lowProfile !== false ? 'Bajo Perfil' : 'Perfil Est.'}</button>` : ''}
        ${isFixator ? '<button type="button" class="tp-imp-btn" id="tp-imp-pins-m">− Pin</button><button type="button" class="tp-imp-btn" id="tp-imp-pins-p">+ Pin</button>' : ''}
        ${imp.type === 'nail_cephalomedullary' ? `<button type="button" class="tp-imp-btn active" id="tp-imp-ceph">${imp.cephalicCount === 2 ? '2 Cefál.' : '1 Cefál.'}</button>` : ''}
        ${showScrewsToggle ? `<button type="button" class="tp-imp-btn ${imp.showScrews ? 'active' : ''}" id="tp-imp-screws">${isPlate ? 'Tornillos' : 'Bloqueos'}</button>` : ''}
      </div>
      ${this._buildHoleMapHtml(imp)}
      ${this._buildSelectedScrewEditorHtml(activeScrew, imp)}
      ${this._buildSharedVisualControls(imp)}
      <div class="tp-imp-row">
        ${typeof m.onReduceToImplant === 'function' && (isPlate || isNail || isFixator) ? '<button type="button" class="tp-imp-btn reduce-btn" id="tp-imp-reduce">🎯 Reducir</button>' : ''}
        <button type="button" class="tp-imp-btn" id="tp-imp-rot-l">↶ 1°</button>
        <button type="button" class="tp-imp-btn" id="tp-imp-rot-r">1° ↷</button>
        ${!isScrew ? `<button type="button" class="tp-imp-btn" id="tp-imp-flip">${imp.flipped === -1 ? 'Izq ⇄' : 'Der ⇄'}</button>` : ''}
        <button type="button" class="tp-imp-btn ${imp.opacity < 0.7 ? 'active' : ''}" id="tp-imp-alpha">Transp.</button>
        <button type="button" class="tp-imp-btn" id="tp-imp-dup">Duplicar</button>
      </div>
    `;

    this._bindCommonEvents(imp);
    this._bindScrewEvents(imp, activeScrew);

    this.bodyEl.querySelector('#tp-imp-view')?.addEventListener('click', () => {
      imp.viewMode = imp.viewMode === 'front' ? 'profile' : 'front';
      if (isPlate && !isDhs && imp.viewMode === 'profile' && !imp.showScrews) imp.showScrews = true;
      this.sync();
      m.onChange();
    });
    this.bodyEl.querySelector('#tp-imp-lowprof')?.addEventListener('click', () => {
      imp.lowProfile = imp.lowProfile === false;
      this.sync();
      m.onStatus(imp.lowProfile ? 'Placa en Bajo Perfil (LCP/LC-DCP con muescas de contacto limitado).' : 'Placa en Perfil Estándar.');
      m.onChange();
    });
    this.bodyEl.querySelector('#tp-imp-minus')?.addEventListener('click', () => {
      if (isDhs) imp.holes = Math.max(2, imp.holes - 1);
      else if (imp.type === 'lcp_straight' || imp.type === 'plate_clavicle') imp.holes = Math.max(4, imp.holes - 1);
      else if (isPlate) imp.holes = Math.max(3, imp.holes - 1);
      else if (isScrew) imp.lengthMm = Math.max(12, imp.lengthMm - 2);
      else if (isFixator) imp.lengthMm = Math.max(120, imp.lengthMm - 20);
      else imp.lengthMm = Math.max(170, imp.lengthMm - 10);
      m._syncImplantScrews(imp);
      this.sync();
      m.onChange();
    });
    this.bodyEl.querySelector('#tp-imp-plus')?.addEventListener('click', () => {
      if (isDhs) imp.holes = Math.min(8, imp.holes + 1);
      else if (imp.type === 'lcp_straight' || imp.type === 'plate_clavicle') imp.holes = Math.min(16, imp.holes + 1);
      else if (isPlate) imp.holes = Math.min(12, imp.holes + 1);
      else if (isScrew) imp.lengthMm = Math.min(130, imp.lengthMm + 2);
      else if (isFixator) imp.lengthMm = Math.min(420, imp.lengthMm + 20);
      else imp.lengthMm = Math.min(460, imp.lengthMm + 10);
      m._syncImplantScrews(imp);
      this.sync();
      m.onChange();
    });
    this.bodyEl.querySelector('#tp-imp-pins-m')?.addEventListener('click', () => {
      imp.pinCount = Math.max(2, (imp.pinCount || 4) - 1);
      m._syncImplantScrews(imp);
      this.sync();
      m.onChange();
    });
    this.bodyEl.querySelector('#tp-imp-pins-p')?.addEventListener('click', () => {
      imp.pinCount = Math.min(8, (imp.pinCount || 4) + 1);
      m._syncImplantScrews(imp);
      this.sync();
      m.onChange();
    });
    this.bodyEl.querySelector('#tp-imp-sys')?.addEventListener('click', () => {
      if (isPlate) imp.system = PLATE_SYSTEMS[(PLATE_SYSTEMS.findIndex((s) => s.system === imp.system) + 1) % PLATE_SYSTEMS.length].system;
      else if (isScrew) imp.diameterMm = SCREW_DIAMETERS[(SCREW_DIAMETERS.indexOf(imp.diameterMm) + 1) % SCREW_DIAMETERS.length];
      else if (isFixator) imp.pinDiameterMm = FIXATOR_PIN_DIAMETERS[(FIXATOR_PIN_DIAMETERS.indexOf(imp.pinDiameterMm) + 1) % FIXATOR_PIN_DIAMETERS.length];
      else imp.diameterMm = NAIL_DIAMETERS[(NAIL_DIAMETERS.indexOf(imp.diameterMm) + 1) % NAIL_DIAMETERS.length];
      m._syncImplantScrews(imp);
      this.sync();
      m.onChange();
    });
    this.bodyEl.querySelector('#tp-imp-ceph')?.addEventListener('click', () => {
      imp.cephalicCount = imp.cephalicCount === 2 ? 1 : 2;
      m._syncImplantScrews(imp);
      this.sync();
      m.onChange();
    });
    this.bodyEl.querySelector('#tp-imp-screws')?.addEventListener('click', () => {
      imp.showScrews = !imp.showScrews;
      if (!imp.showScrews) m.selectedScrewId = null;
      this.sync();
      m.onChange();
    });
  }
}
