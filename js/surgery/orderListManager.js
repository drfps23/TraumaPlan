/**
 * TraumaPlan — Generador de Lista de Pedido para Quirófano / Casa Comercial (orderListManager.js)
 * Contabiliza automáticamente todos los implantes y tornillos calibrados en la planificación
 * y genera un pedido estructurado listo para copiar, enviar por WhatsApp o imprimir en PDF.
 */

import { getImplantDimensionsMm, shouldRenderScrew } from './implantCatalog.js';
import { escapeHtml } from '../core/patientManager.js';

const ORDER_STYLES = `
  .tp-ord-overlay {
    position: fixed;
    inset: 0;
    z-index: 1565;
    background: rgba(4, 7, 12, 0.86);
    backdrop-filter: blur(5px);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 14px;
  }

  .tp-ord-overlay.hidden {
    display: none;
  }

  .tp-ord-modal {
    width: min(680px, 100%);
    max-height: 90dvh;
    background: #101723;
    border: 1px solid #364b6b;
    border-radius: 14px;
    box-shadow: 0 24px 64px rgba(0, 0, 0, 0.8);
    display: flex;
    flex-direction: column;
    overflow: hidden;
    color: #f1f5f9;
  }

  .tp-ord-head {
    padding: 14px 16px;
    border-bottom: 1px solid #253349;
    background: #0c121d;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
  }

  .tp-ord-head h3 {
    margin: 0;
    font-size: 16px;
    font-weight: 800;
    color: #34d399;
  }

  .tp-ord-head p {
    margin: 2px 0 0;
    font-size: 12px;
    color: #94a3b8;
  }

  .tp-ord-body {
    padding: 14px 16px;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .tp-ord-box {
    background: #0b111b;
    border: 1px solid #223046;
    border-radius: 10px;
    padding: 12px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .tp-ord-sec-title {
    margin: 0;
    font-size: 11px;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.55px;
    color: #38bdf8;
  }

  .tp-ord-empty {
    padding: 16px 12px;
    text-align: center;
    font-size: 12.5px;
    color: #94a3b8;
    border: 1px dashed #2c3e58;
    border-radius: 8px;
  }

  .tp-ord-list {
    margin: 0;
    padding: 0;
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .tp-ord-item {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 10px;
    padding: 7px 10px;
    background: #121c2d;
    border: 1px solid #23324a;
    border-radius: 7px;
    font-size: 12.5px;
  }

  .tp-ord-item strong {
    color: #f8fafc;
  }

  .tp-ord-sub {
    display: block;
    font-size: 11px;
    color: #94a3b8;
    margin-top: 2px;
  }

  .tp-ord-qty {
    flex-shrink: 0;
    padding: 2px 8px;
    border-radius: 999px;
    background: rgba(16, 185, 129, 0.16);
    border: 1px solid rgba(16, 185, 129, 0.45);
    color: #6ee7b7;
    font-size: 11.5px;
    font-weight: 800;
    font-variant-numeric: tabular-nums;
  }

  .tp-ord-checks {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 7px 12px;
  }

  .tp-ord-check {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    font-size: 12px;
    color: #e2e8f0;
    cursor: pointer;
  }

  .tp-ord-check input {
    accent-color: #10b981;
    width: 15px;
    height: 15px;
    cursor: pointer;
  }

  .tp-ord-textarea {
    width: 100%;
    box-sizing: border-box;
    min-height: 54px;
    background: #131c2b;
    border: 1px solid #2c3e58;
    border-radius: 7px;
    color: #f1f5f9;
    padding: 7px 10px;
    font-size: 12.5px;
    font-family: inherit;
    resize: vertical;
    outline: none;
  }

  .tp-ord-textarea:focus {
    border-color: #38bdf8;
  }

  .tp-ord-preview {
    background: #070b12;
    border: 1px solid #253349;
    border-radius: 8px;
    padding: 10px 12px;
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    font-size: 11.5px;
    line-height: 1.48;
    color: #cbd5e1;
    white-space: pre-wrap;
    word-break: break-word;
    max-height: 190px;
    overflow-y: auto;
  }

  .tp-ord-foot {
    padding: 12px 16px;
    border-top: 1px solid #253349;
    background: #0c121d;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
  }

  .tp-ord-actions {
    display: flex;
    align-items: center;
    gap: 7px;
    flex-wrap: wrap;
  }

  .tp-ord-btn-wa {
    background: #16a34a;
    border: 1px solid #22c55e;
    color: #ffffff;
    border-radius: 7px;
    padding: 7px 12px;
    font-size: 12.5px;
    font-weight: 700;
    cursor: pointer;
  }

  .tp-ord-btn-wa:hover:not(:disabled) {
    background: #15803d;
  }

  .tp-ord-btn-wa:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }

  @media (max-width: 560px) {
    .tp-ord-checks {
      grid-template-columns: 1fr;
    }
  }
`;

function roundCommercialLengthMm(mm, kind = 'screw') {
  const val = Number(mm);
  if (!Number.isFinite(val) || val <= 0) return 0;
  if (kind === 'nail') {
    return Math.round(val / 10) * 10;
  }
  if (val > 50) {
    return Math.round(val / 5) * 5;
  }
  return Math.max(8, Math.round(val / 2) * 2);
}

function getScrewCategoryName(imp, screw) {
  if (screw.role === 'schanz_pin') return 'Pin de Schanz';
  if (screw.role === 'cephalic') {
    return imp.type === 'plate_dhs'
      ? 'Tornillo deslizante DHS'
      : 'Tornillo / lámina cefálica';
  }
  if (imp.type.startsWith('nail_')) return 'Perno de bloqueo';
  if (imp.type === 'plate_dhs') return 'Tornillo cortical';
  return 'Tornillo bloqueado / cortical';
}

function describePrimaryImplant(imp, roundCommercial = true) {
  const dims = getImplantDimensionsMm(imp);
  const scale = imp.sizeScale || 1.0;
  const rawLen = Math.round(dims.lengthMm * scale);
  const side = imp.flipped === -1 ? 'Izquierda' : 'Derecha';

  switch (imp.type) {
    case 'lcp_straight':
      return {
        category: 'Placas',
        name: `Placa Recta LCP ${imp.system} mm · ${imp.holes} orificios`,
        detail: `Longitud aprox. ${rawLen} mm`
      };
    case 'lcp_t':
      return {
        category: 'Placas',
        name: `Placa en T LCP ${imp.system} mm · 4+${imp.holes} orificios`,
        detail: `Longitud aprox. ${rawLen} mm`
      };
    case 'lcp_l':
      return {
        category: 'Placas',
        name: `Placa en L LCP ${imp.system} mm (${side}) · 3+${imp.holes} orificios`,
        detail: `Longitud aprox. ${rawLen} mm`
      };
    case 'plate_dvr':
      return {
        category: 'Placas',
        name: `Placa Volar de Radio Distal DVR ${imp.system} mm (${side}) · ${imp.holes} orif. diáfisis`,
        detail: `Ángulo variable · Longitud aprox. ${rawLen} mm`
      };
    case 'plate_philos':
      return {
        category: 'Placas',
        name: `Placa Anatómica Húmero Proximal PHILOS ${imp.system} mm · ${imp.holes} orif. diáfisis`,
        detail: `Abanico cefálico + calcar · Longitud aprox. ${rawLen} mm`
      };
    case 'plate_liss':
      return {
        category: 'Placas',
        name: `Placa Condilar / LISS ${imp.system} mm (${side}) · ${imp.holes} orif. diáfisis`,
        detail: `Longitud aprox. ${rawLen} mm`
      };
    case 'plate_clavicle':
      return {
        category: 'Placas',
        name: `Placa Anatómica de Clavícula en S ${imp.system} mm (${side}) · ${imp.holes} orificios`,
        detail: `Longitud aprox. ${rawLen} mm`
      };
    case 'plate_hook':
      return {
        category: 'Placas',
        name: `Placa Gancho Clavicular ${imp.system} mm (${side}) · ${imp.holes} orificios`,
        detail: `Gancho subacromial · Longitud aprox. ${rawLen} mm`
      };
    case 'plate_dhs':
      return {
        category: 'Placas',
        name: `Placa Tubo DHS 135° (4.5 mm) · ${imp.holes} orificios`,
        detail: `Longitud aprox. ${rawLen} mm`
      };
    case 'tension_band':
      return {
        category: 'Obenque / Cerclaje',
        name:
          imp.obenqueMode === 'screw'
            ? `Sistema Banda de Tensión (2 Tornillos canulados ${roundCommercial ? roundCommercialLengthMm(rawLen, 'screw') : rawLen} mm + Alambre de cerclaje)`
            : `Sistema Banda de Tensión (2 Agujas de Kirschner ~${rawLen} mm + Alambre de cerclaje 1.0–1.2 mm)`,
        detail: 'Configuración en 8 (patela / olécranon)'
      };
    case 'nail_tibia': {
      const len = roundCommercial ? roundCommercialLengthMm(rawLen, 'nail') : rawLen;
      return {
        category: 'Clavos Endomedulares',
        name: `Clavo Endomedular de Tibia Ø${imp.diameterMm} mm × ${len} mm`,
        detail: 'Con bloqueos proximales y distales'
      };
    }
    case 'nail_femur_std': {
      const len = roundCommercial ? roundCommercialLengthMm(rawLen, 'nail') : rawLen;
      return {
        category: 'Clavos Endomedulares',
        name: `Clavo Femoral Estándar Ø${imp.diameterMm} mm × ${len} mm`,
        detail: imp.showScrews ? 'Bloqueado (2ª generación)' : 'Estándar (1ª generación)'
      };
    }
    case 'nail_cephalomedullary': {
      const len = roundCommercial ? roundCommercialLengthMm(rawLen, 'nail') : rawLen;
      return {
        category: 'Clavos Endomedulares',
        name: `Clavo Cefalomedular Ø${imp.diameterMm} mm × ${len} mm (${imp.cephalicCount === 2 ? '2 tornillos cefálicos' : '1 tornillo/lámina cefálica'})`,
        detail: 'Con bloqueo distal'
      };
    }
    case 'ext_fixator': {
      const len = roundCommercial ? roundCommercialLengthMm(rawLen, 'nail') : rawLen;
      return {
        category: 'Fijación Externa',
        name: `Fijador Externo Monolateral · Barra ${len} mm + ${imp.pinCount || 4} rótulas/clamps`,
        detail: `Pines de Schanz Ø${imp.pinDiameterMm || 5.0} mm`
      };
    }
    default:
      return null;
  }
}

/**
 * Construye el inventario estructurado de implantes y tornillos a partir de la planificación activa.
 */
export function buildSurgicalOrderSummary(implants = [], measurements = [], roundCommercial = true) {
  const mainMap = new Map();
  const screwMap = new Map();

  const addMain = (category, name, detail) => {
    const key = `${category}|${name}`;
    const prev = mainMap.get(key);
    if (prev) {
      prev.qty += 1;
    } else {
      mainMap.set(key, { category, name, detail, qty: 1 });
    }
  };

  const addScrew = (typeLabel, diameterMm, rawLenMm) => {
    const len = roundCommercial ? roundCommercialLengthMm(rawLenMm, 'screw') : Math.round(rawLenMm);
    const key = `${typeLabel}|${diameterMm}|${len}`;
    const prev = screwMap.get(key);
    if (prev) {
      prev.qty += 1;
    } else {
      screwMap.set(key, {
        typeLabel,
        diameterMm: Number(diameterMm),
        lengthMm: len,
        qty: 1
      });
    }
  };

  (implants || []).forEach((imp) => {
    if (!imp || !imp.type) return;
    const scale = imp.sizeScale || 1.0;

    // Tornillos independientes colocados directo en el lienzo
    if (imp.type.startsWith('screw_')) {
      const labelMap = {
        screw_cortical: 'Tornillo Cortical (rosca completa)',
        screw_cancellous_partial: 'Tornillo Esponjoso (rosca parcial)',
        screw_cancellous_full: 'Tornillo Esponjoso (rosca completa)'
      };
      addScrew(labelMap[imp.type] || 'Tornillo', imp.diameterMm, (imp.lengthMm || 30) * scale);
      return;
    }

    const primary = describePrimaryImplant(imp, roundCommercial);
    if (primary) {
      addMain(primary.category, primary.name, primary.detail);
    }

    // Tornillos / bloqueos / pines de Schanz activos dentro del implante
    if (Array.isArray(imp.screws)) {
      imp.screws.forEach((sc) => {
        if (!sc.active || !shouldRenderScrew(imp, sc)) return;
        const cat = getScrewCategoryName(imp, sc);
        addScrew(cat, sc.diameterMm, sc.lengthMm * scale);
      });
    }
  });

  // Mediciones de diámetro de canal endomedular (Istmo) si existen
  const canalNotes = (measurements || [])
    .filter((m) => m.tool?.id === 'surg_canal_diameter' && m.result?.displayValue)
    .map((m) => `${m.customName || 'Istmo medular'}: ${m.result.displayValue} (${m.result.deficitText})`);

  const mainItems = Array.from(mainMap.values());
  const screwItems = Array.from(screwMap.values()).sort((a, b) => {
    if (a.typeLabel !== b.typeLabel) return a.typeLabel.localeCompare(b.typeLabel);
    if (a.diameterMm !== b.diameterMm) return a.diameterMm - b.diameterMm;
    return a.lengthMm - b.lengthMm;
  });

  return {
    mainItems,
    screwItems,
    canalNotes,
    totalMainQty: mainItems.reduce((acc, x) => acc + x.qty, 0),
    totalScrewQty: screwItems.reduce((acc, x) => acc + x.qty, 0)
  };
}

function copyTextFallback(text) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.cssText = 'position:fixed;top:-9999px;left:-9999px;opacity:0;';
  document.body.appendChild(ta);
  ta.focus();
  ta.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  ta.remove();
  return ok;
}

export class OrderListManager {
  constructor(callbacks = {}) {
    this.getContext = callbacks.getContext || (() => null);
    this.onStatus = callbacks.onStatus || (() => {});
    this.currentContext = null;

    this._injectStyles();
    this._buildModal();
    this._bindEvents();
  }

  _injectStyles() {
    if (document.getElementById('tp-ord-styles')) return;
    const style = document.createElement('style');
    style.id = 'tp-ord-styles';
    style.textContent = ORDER_STYLES;
    document.head.appendChild(style);
  }

  _buildModal() {
    this.overlay = document.createElement('div');
    this.overlay.className = 'tp-ord-overlay hidden';
    this.overlay.setAttribute('role', 'dialog');
    this.overlay.setAttribute('aria-modal', 'true');

    this.overlay.innerHTML = `
      <div class="tp-ord-modal">
        <div class="tp-ord-head">
          <div>
            <h3>📋 Pedido de Material / Casa Comercial</h3>
            <p id="tp-ord-subtitle">Conteo automático de implantes y tornillos calibrados en la planificación</p>
          </div>
          <button type="button" class="icon-btn" id="tp-ord-close" aria-label="Cerrar">×</button>
        </div>

        <div class="tp-ord-body">
          <div class="tp-ord-box">
            <h4 class="tp-ord-sec-title">1. Implantes y Tornillos Detectados</h4>
            <div id="tp-ord-items-container"></div>
          </div>

          <div class="tp-ord-box">
            <h4 class="tp-ord-sec-title">2. Opciones para el Representante / Quirófano</h4>
            <div class="tp-ord-checks">
              <label class="tp-ord-check"><input type="checkbox" id="tp-ord-round" checked /> Redondear a medidas comerciales (pares)</label>
              <label class="tp-ord-check"><input type="checkbox" id="tp-ord-backup" checked /> Solicitar tallas contiguas (±2 mm respaldo)</label>
              <label class="tp-ord-check"><input type="checkbox" id="tp-ord-kit" checked /> Caja de instrumental completa</label>
              <label class="tp-ord-check"><input type="checkbox" id="tp-ord-power" /> Motor / perforador y sierras</label>
              <label class="tp-ord-check"><input type="checkbox" id="tp-ord-carm" /> Confirmar arco en C (fluoroscopia)</label>
              <label class="tp-ord-check"><input type="checkbox" id="tp-ord-graft" /> Injerto / sustituto óseo</label>
            </div>
            <textarea id="tp-ord-notes" class="tp-ord-textarea" placeholder="Notas adicionales para la casa comercial (fecha/hora de cirugía, hospital, contacto o detalles especiales)..." maxlength="500"></textarea>
          </div>

          <div class="tp-ord-box">
            <h4 class="tp-ord-sec-title">3. Vista Previa del Mensaje (WhatsApp / Texto)</h4>
            <div id="tp-ord-preview" class="tp-ord-preview"></div>
          </div>
        </div>

        <div class="tp-ord-foot">
          <button type="button" class="btn btn-ghost btn-sm" id="tp-ord-print">🖨️ Imprimir / PDF</button>
          <div class="tp-ord-actions">
            <button type="button" class="btn btn-secondary btn-sm" id="tp-ord-copy">📋 Copiar Texto</button>
            <button type="button" class="tp-ord-btn-wa" id="tp-ord-wa">💬 Enviar WhatsApp</button>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(this.overlay);

    this.el = {
      close: this.overlay.querySelector('#tp-ord-close'),
      subtitle: this.overlay.querySelector('#tp-ord-subtitle'),
      itemsContainer: this.overlay.querySelector('#tp-ord-items-container'),
      round: this.overlay.querySelector('#tp-ord-round'),
      backup: this.overlay.querySelector('#tp-ord-backup'),
      kit: this.overlay.querySelector('#tp-ord-kit'),
      power: this.overlay.querySelector('#tp-ord-power'),
      carm: this.overlay.querySelector('#tp-ord-carm'),
      graft: this.overlay.querySelector('#tp-ord-graft'),
      notes: this.overlay.querySelector('#tp-ord-notes'),
      preview: this.overlay.querySelector('#tp-ord-preview'),
      printBtn: this.overlay.querySelector('#tp-ord-print'),
      copyBtn: this.overlay.querySelector('#tp-ord-copy'),
      waBtn: this.overlay.querySelector('#tp-ord-wa')
    };
  }

  _bindEvents() {
    this.el.close.addEventListener('click', () => this.close());
    this.overlay.addEventListener('click', (e) => {
      if (e.target === this.overlay) this.close();
    });

    const refresh = () => this._renderOrder();
    [this.el.round, this.el.backup, this.el.kit, this.el.power, this.el.carm, this.el.graft].forEach((cb) => {
      cb.addEventListener('change', refresh);
    });
    this.el.notes.addEventListener('input', refresh);

    this.el.copyBtn.addEventListener('click', () => this._copyOrderText());
    this.el.waBtn.addEventListener('click', () => this._openWhatsApp());
    this.el.printBtn.addEventListener('click', () => this._printOrder());

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.isOpen()) {
        this.close();
      }
    });
  }

  open() {
    this.currentContext = this.getContext();
    this._renderOrder();
    this.overlay.classList.remove('hidden');
  }

  close() {
    this.overlay.classList.add('hidden');
  }

  isOpen() {
    return !this.overlay.classList.contains('hidden');
  }

  _buildMessageText(summary) {
    const ctx = this.currentContext || {};
    const pat = ctx.patient || {};
    const set = ctx.settings || {};
    const dateStr = new Date().toLocaleDateString('es-ES');

    const lines = [];
    lines.push('*SOLICITUD DE MATERIAL QUIRÚRGICO — TraumaPlan*');
    lines.push(`Fecha: ${dateStr}`);
    if (set.surgeonName) lines.push(`Especialista: ${set.surgeonName}`);
    if (set.institution) lines.push(`Centro: ${set.institution}`);
    if (ctx.regionName) lines.push(`Región: ${ctx.regionName}${pat.laterality && pat.laterality !== 'N/A' ? ` (${pat.laterality})` : ''}`);
    if (pat.name) {
      const idBit = pat.idNumber ? ` · ID: ${pat.idNumber}` : '';
      const ageBit = pat.age ? ` · ${pat.age}` : '';
      lines.push(`Paciente: ${pat.name}${idBit}${ageBit}`);
    }
    if (pat.diagnosis) lines.push(`Diagnóstico: ${pat.diagnosis}`);

    if (summary.mainItems.length > 0) {
      lines.push('');
      lines.push('*IMPLANTES PRINCIPALES:*');
      summary.mainItems.forEach((it) => {
        lines.push(`• ${it.name} — Cant: ${it.qty}`);
      });
    }

    if (summary.screwItems.length > 0) {
      lines.push('');
      lines.push('*TORNILLOS / BLOQUEOS / PINES ESTIMADOS:*');
      summary.screwItems.forEach((sc) => {
        lines.push(`• ${sc.typeLabel} Ø${sc.diameterMm} mm × ${sc.lengthMm} mm — ×${sc.qty}`);
      });
    }

    if (summary.canalNotes.length > 0) {
      lines.push('');
      lines.push('*REFERENCIA CANAL MEDULAR:*');
      summary.canalNotes.forEach((n) => lines.push(`• ${n}`));
    }

    const extras = [];
    if (this.el.backup.checked) extras.push('Incluir medidas contiguas de respaldo (±2 mm en tornillos y tallas adyacentes)');
    if (this.el.kit.checked) extras.push('Caja de instrumental completa');
    if (this.el.power.checked) extras.push('Motor / perforador quirúrgico');
    if (this.el.carm.checked) extras.push('Requiere arco en C (fluoroscopia)');
    if (this.el.graft.checked) extras.push('Injerto / sustituto óseo');

    if (extras.length > 0) {
      lines.push('');
      lines.push('*REQUERIMIENTOS ADICIONALES:*');
      extras.forEach((ex) => lines.push(`• ${ex}`));
    }

    const customNote = this.el.notes.value.trim();
    if (customNote) {
      lines.push('');
      lines.push('*NOTAS:*');
      lines.push(customNote);
    }

    if (!ctx.isCalibrated && (summary.mainItems.length > 0 || summary.screwItems.length > 0)) {
      lines.push('');
      lines.push('_Nota: Radiografía sin calibrar — longitudes aproximadas sujetas a verificación intraoperatoria._');
    }

    return lines.join('\n');
  }

  _renderOrder() {
    const ctx = this.currentContext || {};
    const summary = buildSurgicalOrderSummary(
      ctx.implants || [],
      ctx.measurements || [],
      this.el.round.checked
    );
    this.lastSummary = summary;

    const hasItems = summary.mainItems.length > 0 || summary.screwItems.length > 0 || summary.canalNotes.length > 0;
    this.el.subtitle.textContent = hasItems
      ? `${summary.totalMainQty} implante${summary.totalMainQty === 1 ? '' : 's'} principal${summary.totalMainQty === 1 ? '' : 'es'} · ${summary.totalScrewQty} tornillo${summary.totalScrewQty === 1 ? '' : 's'} / bloqueo${summary.totalScrewQty === 1 ? '' : 's'}`
      : 'Coloque placas, clavos, tornillos o fijadores en la radiografía para generar el pedido';

    if (!hasItems) {
      this.el.itemsContainer.innerHTML = `
        <div class="tp-ord-empty">
          Aún no hay implantes ni tornillos colocados en la radiografía actual.<br/>
          Inserte las plantillas desde el panel <strong>Cirugía</strong> y calibre sus tornillos para generar el pedido automático.
        </div>
      `;
    } else {
      const htmlParts = ['<ul class="tp-ord-list">'];
      summary.mainItems.forEach((it) => {
        htmlParts.push(`
          <li class="tp-ord-item">
            <div>
              <strong>${escapeHtml(it.name)}</strong>
              ${it.detail ? `<span class="tp-ord-sub">${escapeHtml(it.detail)}</span>` : ''}
            </div>
            <span class="tp-ord-qty">×${it.qty}</span>
          </li>
        `);
      });

      summary.screwItems.forEach((sc) => {
        htmlParts.push(`
          <li class="tp-ord-item">
            <div>
              <strong>${escapeHtml(sc.typeLabel)} · Ø${sc.diameterMm} mm × ${sc.lengthMm} mm</strong>
            </div>
            <span class="tp-ord-qty">×${sc.qty}</span>
          </li>
        `);
      });

      summary.canalNotes.forEach((cn) => {
        htmlParts.push(`
          <li class="tp-ord-item">
            <div>
              <strong>Canal Medular</strong>
              <span class="tp-ord-sub">${escapeHtml(cn)}</span>
            </div>
            <span class="tp-ord-qty">Ref.</span>
          </li>
        `);
      });

      htmlParts.push('</ul>');
      this.el.itemsContainer.innerHTML = htmlParts.join('');
    }

    const msg = this._buildMessageText(summary);
    this.lastText = msg;
    this.el.preview.textContent = msg;

    this.el.copyBtn.disabled = !hasItems;
    this.el.waBtn.disabled = !hasItems;
    this.el.printBtn.disabled = !hasItems;
  }

  async _copyOrderText() {
    if (!this.lastText) return;
    let copied = false;
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(this.lastText);
        copied = true;
      } catch {
        copied = copyTextFallback(this.lastText);
      }
    } else {
      copied = copyTextFallback(this.lastText);
    }

    if (copied) {
      const oldLabel = this.el.copyBtn.textContent;
      this.el.copyBtn.textContent = '✓ Copiado';
      setTimeout(() => {
        this.el.copyBtn.textContent = oldLabel;
      }, 1800);
      this.onStatus('Lista de pedido copiada. Lista para pegar en WhatsApp o correo.');
    } else {
      this.onStatus('No se pudo copiar automáticamente; seleccione el texto en la vista previa.');
    }
  }

  _openWhatsApp() {
    if (!this.lastText) return;
    const url = `https://wa.me/?text=${encodeURIComponent(this.lastText)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
    this.onStatus('Abriendo WhatsApp con la lista de pedido prellenada...');
  }

  _printOrder() {
    if (!this.lastText) return;
    const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <title>Pedido de Material Quirúrgico — TraumaPlan</title>
  <style>
    @page { size: A4; margin: 16mm; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #0f172a; line-height: 1.5; font-size: 12.5px; }
    h1 { font-size: 18px; color: #0369a1; border-bottom: 2px solid #0284c7; padding-bottom: 8px; margin-bottom: 14px; }
    pre { white-space: pre-wrap; font-family: inherit; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 14px; font-size: 12.5px; }
    .foot { margin-top: 20px; font-size: 10px; color: #64748b; }
  </style>
</head>
<body>
  <h1>TraumaPlan — Solicitud de Material Quirúrgico</h1>
  <pre>${escapeHtml(this.lastText.replace(/\*/g, '').replace(/_/g, ''))}</pre>
  <div class="foot">Estimación geométrica generada localmente en TraumaPlan. Las longitudes definitivas se confirman intraoperatoriamente.</div>
</body>
</html>`;

    const win = window.open('', '_blank', 'width=800,height=720');
    if (win) {
      win.document.open();
      win.document.write(html);
      win.document.close();
      win.focus();
      setTimeout(() => {
        try {
          win.print();
        } catch {
          // Usuario puede imprimir manualmente
        }
      }, 300);
    }
  }
}
