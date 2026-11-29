/**
 * TraumaPlan — Solicitud de Material a Casa Comercial (orderListManager.js)
 * Genera pedidos realistas de quirófano estructurados por:
 * - Plan A (Principal): Set / Sistema completo (todos los tamaños, diámetros y longitudes)
 * - Plan B (Alternativo / Respaldo): Segundo sistema de respaldo intraoperatorio
 * - Biomaterial: Titanio / Acero quirúrgico (316L) / Según disponibilidad
 * - Referencia orientativa opcional de la planificación (sin pedir piezas sueltas)
 * - Exportación directa a WhatsApp, Portapapeles o Hoja Imprimible / PDF
 */

import { getImplantDimensionsMm } from './implantCatalog.js';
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
    width: min(720px, 100%);
    max-height: 90dvh;
    background: #101723;
    border: 1px solid #364b6b;
    border-radius: 14px;
    box-shadow: 0 24px 64px rgba(0, 0, 0, 0.82);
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
    gap: 9px;
  }

  .tp-ord-sec-title {
    margin: 0;
    font-size: 11px;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.55px;
    color: #38bdf8;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  .tp-ord-sec-title.plan-b {
    color: #fbbf24;
  }

  .tp-ord-grid-2 {
    display: grid;
    grid-template-columns: 1.5fr 1fr;
    gap: 9px;
  }

  .tp-ord-grid-equal {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 9px;
  }

  .tp-ord-field {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .tp-ord-field label {
    font-size: 11.5px;
    font-weight: 700;
    color: #cbd5e1;
  }

  .tp-ord-field select,
  .tp-ord-field input,
  .tp-ord-textarea {
    width: 100%;
    box-sizing: border-box;
    background: #131c2b;
    border: 1px solid #2c3e58;
    border-radius: 7px;
    color: #f1f5f9;
    padding: 7px 10px;
    font-size: 12.5px;
    font-family: inherit;
    outline: none;
  }

  .tp-ord-field select:focus,
  .tp-ord-field input:focus,
  .tp-ord-textarea:focus {
    border-color: #38bdf8;
  }

  .tp-ord-textarea {
    min-height: 52px;
    resize: vertical;
  }

  .tp-ord-set-list {
    margin: 0;
    padding: 0;
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .tp-ord-set-item {
    padding: 8px 10px;
    background: #121c2d;
    border: 1px solid #23324a;
    border-left: 3px solid #10b981;
    border-radius: 7px;
    font-size: 12.5px;
  }

  .tp-ord-set-item strong {
    color: #f8fafc;
    display: block;
  }

  .tp-ord-set-sub {
    display: block;
    font-size: 11px;
    color: #94a3b8;
    margin-top: 2px;
  }

  .tp-ord-empty {
    padding: 11px 12px;
    text-align: center;
    font-size: 12px;
    color: #94a3b8;
    border: 1px dashed #2c3e58;
    border-radius: 8px;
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

  .tp-ord-preview {
    background: #070b12;
    border: 1px solid #253349;
    border-radius: 8px;
    padding: 10px 12px;
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    font-size: 11.5px;
    line-height: 1.5;
    color: #cbd5e1;
    white-space: pre-wrap;
    word-break: break-word;
    max-height: 200px;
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

  @media (max-width: 580px) {
    .tp-ord-grid-2,
    .tp-ord-grid-equal,
    .tp-ord-checks {
      grid-template-columns: 1fr;
    }
  }
`;

const COMMERCIAL_SET_CATALOG = [
  { id: '', label: '— Ninguno / Sin seleccionar —', defaultSystem: '' },
  { id: 'set_philos', label: 'Set completo Placa Húmero Proximal (PHILOS) — todos los tamaños', defaultSystem: 'Sistema 3.5 mm' },
  { id: 'set_clavicle', label: 'Set completo Placas Anatómicas de Clavícula (S) — todos los tamaños', defaultSystem: 'Sistema 3.5 mm' },
  { id: 'set_hook', label: 'Set completo Placas Gancho Clavicular — todas las profundidades y longitudes', defaultSystem: 'Sistema 3.5 mm' },
  { id: 'set_dvr', label: 'Set completo Placas Volares de Radio Distal (DVR ángulo variable) — todos los tamaños', defaultSystem: 'Sistema 2.4 mm' },
  { id: 'set_lcp_small', label: 'Set completo Placas LCP Pequeños Fragmentos (Rectas / T / L) — todos los tamaños', defaultSystem: 'Sistema 3.5 mm' },
  { id: 'set_lcp_large', label: 'Set completo Placas LCP Grandes Fragmentos — todos los tamaños', defaultSystem: 'Sistema 4.5 / 5.0 mm' },
  { id: 'set_liss', label: 'Set completo Placa Anatómica Condilar / LISS (Fémur distal o Tibia proximal) — todos los tamaños', defaultSystem: 'Sistema 4.5 / 5.0 mm' },
  { id: 'set_dhs', label: 'Set completo Sistema DHS (135°) — placas tubo y tornillos deslizantes todas las longitudes', defaultSystem: 'Sistema 4.5 mm' },
  { id: 'set_nail_tibia', label: 'Set completo Clavo Endomedular de Tibia — todos los diámetros, longitudes y bloqueos', defaultSystem: 'Clavo Tibia (todos los Ø)' },
  { id: 'set_nail_femur', label: 'Set completo Clavo Endomedular Femoral Estándar — todos los diámetros, longitudes y bloqueos', defaultSystem: 'Clavo Fémur (todos los Ø)' },
  { id: 'set_nail_ceph', label: 'Set completo Clavo Cefalomedular (corto y largo) — todos los diámetros y tornillos/láminas cefálicas', defaultSystem: 'Clavo Cefalomedular' },
  { id: 'set_cannulated', label: 'Set completo Tornillos Canulados / Esponjosos — todas las longitudes', defaultSystem: 'Sistema 4.0 / 6.5 / 7.3 mm' },
  { id: 'set_tension_band', label: 'Set Banda de Tensión / Obenque (Agujas K + alambre de cerclaje + pinzas/tensores)', defaultSystem: 'Cerclaje 1.0–1.2 mm' },
  { id: 'set_ext_fix', label: 'Set completo Fijador Externo Monolateral — barras, rótulas y pines de Schanz', defaultSystem: 'Pines Ø4.0 / 5.0 / 6.0 mm' },
  { id: 'set_mini', label: 'Set completo Mini Fragmentos (Mano / Pie / Tobillo)', defaultSystem: 'Sistema 2.0 / 2.4 / 2.7 mm' }
];

function mapImplantToCommercialSet(imp) {
  const sys = imp.system ? `Sistema ${imp.system} mm` : '';
  const side = imp.flipped === -1 ? 'Izquierda' : 'Derecha';

  switch (imp.type) {
    case 'plate_philos':
      return {
        key: `philos_${imp.system}`,
        setName: 'Set completo de Placas Anatómicas de Húmero Proximal (PHILOS) — todos los tamaños',
        system: sys || 'Sistema 3.5 mm',
        detail: 'Incluye tornillería bloqueada y cortical de todas las longitudes'
      };
    case 'plate_clavicle':
      return {
        key: `clav_${imp.system}_${side}`,
        setName: `Set completo de Placas Anatómicas de Clavícula en S (${side}) — todos los tamaños`,
        system: sys || 'Sistema 3.5 mm',
        detail: 'Tornillería bloqueada y cortical de todas las longitudes'
      };
    case 'plate_hook':
      return {
        key: `hook_${imp.system}_${side}`,
        setName: `Set completo de Placas Gancho Clavicular (${side}) — todas las profundidades y tamaños`,
        system: sys || 'Sistema 3.5 mm',
        detail: 'Incluye ganchos de prueba y tornillería completa'
      };
    case 'plate_dvr':
      return {
        key: `dvr_${imp.system}_${side}`,
        setName: `Set completo de Placas Volares de Radio Distal DVR (${side}, ángulo variable) — todos los tamaños`,
        system: sys || 'Sistema 2.4 mm',
        detail: 'Tornillería bloqueada de ángulo variable y cortical completa'
      };
    case 'lcp_straight':
      return {
        key: `lcp_str_${imp.system}`,
        setName: 'Set completo de Placas Rectas LCP — todos los tamaños y longitudes',
        system: sys || 'Sistema 3.5 mm',
        detail: 'Tornillería cortical y bloqueada de todas las longitudes'
      };
    case 'lcp_t':
      return {
        key: `lcp_t_${imp.system}`,
        setName: 'Set completo de Placas en T (LCP-T) — todos los tamaños',
        system: sys || 'Sistema 3.5 mm',
        detail: 'Tornillería bloqueada y cortical completa'
      };
    case 'lcp_l':
      return {
        key: `lcp_l_${imp.system}_${side}`,
        setName: `Set completo de Placas en L (LCP-L, ${side}) — todos los tamaños`,
        system: sys || 'Sistema 3.5 mm',
        detail: 'Tornillería bloqueada y cortical completa'
      };
    case 'plate_liss':
      return {
        key: `liss_${imp.system}_${side}`,
        setName: `Set completo de Placas Anatómicas Condilares / LISS (${side}) — todos los tamaños`,
        system: sys || 'Sistema 4.5 / 5.0 mm',
        detail: 'Tornillería bloqueada y cortical completa de todas las longitudes'
      };
    case 'plate_dhs':
      return {
        key: 'dhs_135',
        setName: 'Set completo Sistema DHS (135°) — placas tubo de todos los tamaños y tornillos deslizantes todas las longitudes',
        system: 'Sistema 4.5 mm',
        detail: 'Incluye guías angulares, fresado triple y tornillería cortical 4.5 mm completa'
      };
    case 'tension_band':
      return {
        key: `obenque_${imp.obenqueMode || 'kwire'}`,
        setName:
          imp.obenqueMode === 'screw'
            ? 'Set de Banda de Tensión / Obenque con Tornillos Canulados (todas las longitudes) + Alambre de cerclaje'
            : 'Set de Banda de Tensión / Obenque (Agujas de Kirschner de distintos calibres + Alambre de cerclaje 1.0–1.2 mm)',
        system: imp.obenqueMode === 'screw' ? 'Canulados 4.0 / 4.5 mm + Cerclaje' : 'Cerclaje + Agujas K',
        detail: 'Con instrumental de tensión y corte de alambre'
      };
    case 'nail_tibia':
      return {
        key: 'nail_tibia',
        setName: 'Set completo de Clavo Endomedular de Tibia — todos los diámetros y longitudes',
        system: 'Sistema Clavo Tibia (bloqueos proximales y distales completos)',
        detail: 'Incluye arco guía, fresas medulares y pernos de bloqueo de todas las longitudes'
      };
    case 'nail_femur_std':
      return {
        key: 'nail_femur_std',
        setName: 'Set completo de Clavo Endomedular Femoral — todos los diámetros y longitudes',
        system: 'Sistema Clavo Fémur (bloqueos proximales 120°/transverso y distales)',
        detail: 'Incluye arco guía, fresas medulares y pernos de bloqueo completos'
      };
    case 'nail_cephalomedullary':
      return {
        key: `nail_ceph_${imp.cephalicCount || 1}`,
        setName: `Set completo de Clavo Cefalomedular (cortos y largos, ${imp.cephalicCount === 2 ? 'doble tornillo cefálico' : 'tornillo/lámina cefálica'}) — todos los diámetros y longitudes`,
        system: 'Sistema Clavo Cefalomedular',
        detail: 'Con tornillería cefálica y pernos de bloqueo distal de todas las longitudes'
      };
    case 'ext_fixator':
      return {
        key: `ext_fix_${imp.pinDiameterMm || 5}`,
        setName: 'Set completo de Fijador Externo Monolateral — barras de varias longitudes, rótulas/clamps y pines de Schanz',
        system: `Pines Ø${imp.pinDiameterMm || 5.0} mm (todas las longitudes)`,
        detail: 'Con llaves de apriete y guías de perforación'
      };
    case 'screw_cortical':
      return {
        key: `screw_cort_${imp.diameterMm}`,
        setName: 'Set completo de Tornillos Corticales — todas las longitudes',
        system: `Sistema ${imp.diameterMm} mm`,
        detail: 'Con brocas, macho y medidor de profundidad'
      };
    case 'screw_cancellous_partial':
    case 'screw_cancellous_full':
      return {
        key: `screw_canc_${imp.diameterMm}`,
        setName: 'Set completo de Tornillos Esponjosos / Canulados (rosca parcial y completa) — todas las longitudes',
        system: `Sistema ${imp.diameterMm} mm`,
        detail: 'Con agujas guía, broca canulada y arandelas'
      };
    default:
      return null;
  }
}

function buildDetectedSetsAndRefs(implants = [], measurements = []) {
  const setMap = new Map();
  const orientRefs = [];

  (implants || []).forEach((imp) => {
    if (!imp || !imp.type) return;
    const mapped = mapImplantToCommercialSet(imp);
    if (mapped && !setMap.has(mapped.key)) {
      setMap.set(mapped.key, mapped);
    }

    // Referencia orientativa breve (no pedido por unidad) para verificar disponibilidad en la caja
    const dims = getImplantDimensionsMm(imp);
    const scale = imp.sizeScale || 1.0;
    const len = Math.round(dims.lengthMm * scale);
    if (imp.type.startsWith('nail_')) {
      orientRefs.push(`Clavo estimado en planificación: ~Ø${imp.diameterMm} mm × ${Math.round(len / 10) * 10} mm`);
    } else if (imp.type === 'plate_dhs') {
      orientRefs.push(`Placa DHS estimada: ~${imp.holes} orificios (135°)`);
    } else if (imp.type.startsWith('lcp_') || imp.type.startsWith('plate_')) {
      orientRefs.push(`Placa estimada (${imp.system || 3.5} mm): ~${imp.holes} orificios diáfisis (~${len} mm)`);
    }
  });

  (measurements || []).forEach((m) => {
    if (m.tool?.id === 'surg_canal_diameter' && m.result?.displayValue) {
      orientRefs.push(`Istmo de canal medular medido: ${m.result.displayValue}`);
    }
  });

  return {
    detectedSets: Array.from(setMap.values()),
    orientRefs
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

  _buildCatalogOptionsHtml() {
    return COMMERCIAL_SET_CATALOG.map(
      (item) => `<option value="${escapeHtml(item.id)}">${escapeHtml(item.label)}</option>`
    ).join('');
  }

  _buildModal() {
    this.overlay = document.createElement('div');
    this.overlay.className = 'tp-ord-overlay hidden';
    this.overlay.setAttribute('role', 'dialog');
    this.overlay.setAttribute('aria-modal', 'true');

    const catalogOpts = this._buildCatalogOptionsHtml();

    this.overlay.innerHTML = `
      <div class="tp-ord-modal">
        <div class="tp-ord-head">
          <div>
            <h3>📋 Solicitud a Casa Comercial (Sistemas y Planes)</h3>
            <p id="tp-ord-subtitle">Pedido por set completo (todos los tamaños/diámetros), biomaterial, Plan A y Plan B</p>
          </div>
          <button type="button" class="icon-btn" id="tp-ord-close" aria-label="Cerrar">×</button>
        </div>

        <div class="tp-ord-body">
          <!-- BLOQUE 1: PLAN A (PRINCIPAL) Y BIOMATERIAL -->
          <div class="tp-ord-box">
            <h4 class="tp-ord-sec-title">
              <span>1. Plan A — Sistema Principal Solicitado</span>
            </h4>

            <div id="tp-ord-detected-container"></div>

            <div class="tp-ord-grid-equal">
              <div class="tp-ord-field">
                <label for="tp-ord-material">Material del Implante</label>
                <select id="tp-ord-material">
                  <option value="Titanio">Titanio</option>
                  <option value="Acero quirúrgico (316L)">Acero quirúrgico (316L)</option>
                  <option value="Titanio o Acero (según disponibilidad)">Titanio o Acero (según disponibilidad)</option>
                </select>
              </div>
              <div class="tp-ord-field">
                <label for="tp-ord-plana-extra-sys">Sistema / Calibre adicional (si amerita)</label>
                <input type="text" id="tp-ord-plana-extra-sys" placeholder="Ej. Sistema 3.5 mm / 4.5 mm / Todos los Ø" maxlength="80" />
              </div>
            </div>

            <div class="tp-ord-field">
              <label for="tp-ord-plana-manual">Agregar o especificar Set Principal (Plan A)</label>
              <select id="tp-ord-plana-manual">
                ${catalogOpts}
              </select>
            </div>
          </div>

          <!-- BLOQUE 2: PLAN B (ALTERNATIVO / RESPALDO) -->
          <div class="tp-ord-box">
            <h4 class="tp-ord-sec-title plan-b">
              <span>2. Plan B — Sistema Alternativo / Respaldo en Quirófano</span>
            </h4>

            <div class="tp-ord-grid-2">
              <div class="tp-ord-field">
                <label for="tp-ord-planb-select">Set de Respaldo (Plan B)</label>
                <select id="tp-ord-planb-select">
                  ${catalogOpts}
                </select>
              </div>
              <div class="tp-ord-field">
                <label for="tp-ord-planb-sys">Sistema / Material Plan B</label>
                <input type="text" id="tp-ord-planb-sys" placeholder="Ej. Sistema 4.5 mm / Titanio" maxlength="80" />
              </div>
            </div>

            <div class="tp-ord-field">
              <label for="tp-ord-planb-custom">Especificación libre de Plan B (opcional)</label>
              <input type="text" id="tp-ord-planb-custom" placeholder="Ej. Set de fijación externa de rescate o placa de sostén medial..." maxlength="140" />
            </div>
          </div>

          <!-- BLOQUE 3: INSTRUMENTAL Y NOTAS -->
          <div class="tp-ord-box">
            <h4 class="tp-ord-sec-title">3. Instrumental, Referencia y Notas para la Casa Comercial</h4>
            <div class="tp-ord-checks">
              <label class="tp-ord-check"><input type="checkbox" id="tp-ord-kit" checked /> Caja de instrumental completo del sistema</label>
              <label class="tp-ord-check"><input type="checkbox" id="tp-ord-power" /> Motor / perforador y sierra oscilante</label>
              <label class="tp-ord-check"><input type="checkbox" id="tp-ord-reamers" /> Juego de fresas medulares flexibles</label>
              <label class="tp-ord-check"><input type="checkbox" id="tp-ord-carm" /> Confirmar arco en C (fluoroscopia)</label>
              <label class="tp-ord-check"><input type="checkbox" id="tp-ord-graft" /> Injerto / sustituto óseo</label>
              <label class="tp-ord-check"><input type="checkbox" id="tp-ord-inc-refs" checked /> Incluir referencia orientativa de planificación</label>
            </div>
            <textarea id="tp-ord-notes" class="tp-ord-textarea" placeholder="Fecha y hora tentativa de cirugía, clínica/hospital, seguro o indicaciones para el representante..." maxlength="500"></textarea>
          </div>

          <!-- BLOQUE 4: VISTA PREVIA DEL MENSAJE -->
          <div class="tp-ord-box">
            <h4 class="tp-ord-sec-title">4. Vista Previa de Solicitud (WhatsApp / Texto)</h4>
            <div id="tp-ord-preview" class="tp-ord-preview"></div>
          </div>
        </div>

        <div class="tp-ord-foot">
          <button type="button" class="btn btn-ghost btn-sm" id="tp-ord-print">🖨️ Imprimir / PDF</button>
          <div class="tp-ord-actions">
            <button type="button" class="btn btn-secondary btn-sm" id="tp-ord-copy">📋 Copiar Solicitud</button>
            <button type="button" class="tp-ord-btn-wa" id="tp-ord-wa">💬 Enviar WhatsApp</button>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(this.overlay);

    this.el = {
      close: this.overlay.querySelector('#tp-ord-close'),
      subtitle: this.overlay.querySelector('#tp-ord-subtitle'),
      detectedContainer: this.overlay.querySelector('#tp-ord-detected-container'),
      material: this.overlay.querySelector('#tp-ord-material'),
      planAExtraSys: this.overlay.querySelector('#tp-ord-plana-extra-sys'),
      planAManual: this.overlay.querySelector('#tp-ord-plana-manual'),
      planBSelect: this.overlay.querySelector('#tp-ord-planb-select'),
      planBSys: this.overlay.querySelector('#tp-ord-planb-sys'),
      planBCustom: this.overlay.querySelector('#tp-ord-planb-custom'),
      kit: this.overlay.querySelector('#tp-ord-kit'),
      power: this.overlay.querySelector('#tp-ord-power'),
      reamers: this.overlay.querySelector('#tp-ord-reamers'),
      carm: this.overlay.querySelector('#tp-ord-carm'),
      graft: this.overlay.querySelector('#tp-ord-graft'),
      incRefs: this.overlay.querySelector('#tp-ord-inc-refs'),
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

    this.el.planAManual.addEventListener('change', () => {
      const found = COMMERCIAL_SET_CATALOG.find((c) => c.id === this.el.planAManual.value);
      if (found && found.defaultSystem && !this.el.planAExtraSys.value.trim()) {
        this.el.planAExtraSys.value = found.defaultSystem;
      }
      refresh();
    });

    this.el.planBSelect.addEventListener('change', () => {
      const found = COMMERCIAL_SET_CATALOG.find((c) => c.id === this.el.planBSelect.value);
      if (found) {
        this.el.planBSys.value = found.defaultSystem || '';
      }
      refresh();
    });

    [
      this.el.material,
      this.el.kit,
      this.el.power,
      this.el.reamers,
      this.el.carm,
      this.el.graft,
      this.el.incRefs
    ].forEach((el) => el.addEventListener('change', refresh));

    [this.el.planAExtraSys, this.el.planBSys, this.el.planBCustom, this.el.notes].forEach((el) =>
      el.addEventListener('input', refresh)
    );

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

  _buildMessageText(detectedSets, orientRefs) {
    const ctx = this.currentContext || {};
    const pat = ctx.patient || {};
    const set = ctx.settings || {};
    const dateStr = new Date().toLocaleDateString('es-ES');
    const biomaterial = this.el.material.value;
    const extraSysA = this.el.planAExtraSys.value.trim();

    const lines = [];
    lines.push('*SOLICITUD A CASA COMERCIAL — TraumaPlan*');
    lines.push(`Fecha: ${dateStr}`);
    if (set.surgeonName) lines.push(`Especialista: ${set.surgeonName}`);
    if (set.institution) lines.push(`Centro: ${set.institution}`);
    if (ctx.regionName) {
      lines.push(`Región: ${ctx.regionName}${pat.laterality && pat.laterality !== 'N/A' ? ` (${pat.laterality})` : ''}`);
    }
    if (pat.name) {
      const idBit = pat.idNumber ? ` · ID: ${pat.idNumber}` : '';
      const ageBit = pat.age ? ` · ${pat.age}` : '';
      lines.push(`Paciente: ${pat.name}${idBit}${ageBit}`);
    }
    if (pat.diagnosis) lines.push(`Diagnóstico: ${pat.diagnosis}`);

    // PLAN A (PRINCIPAL)
    const manualA = COMMERCIAL_SET_CATALOG.find((c) => c.id === this.el.planAManual.value);
    const planALines = [];

    detectedSets.forEach((s) => {
      planALines.push(`• ${s.setName}`);
      if (s.system) planALines.push(`  - Sistema: ${s.system}`);
    });

    if (manualA && manualA.id) {
      planALines.push(`• ${manualA.label}`);
      if (extraSysA) planALines.push(`  - Sistema: ${extraSysA}`);
    } else if (extraSysA && detectedSets.length === 0) {
      planALines.push(`• Sistema solicitado: ${extraSysA}`);
    } else if (extraSysA && detectedSets.length > 0) {
      planALines.push(`• Especificación de sistema adicional: ${extraSysA}`);
    }

    if (planALines.length > 0) {
      lines.push('');
      lines.push('*PLAN A (PRINCIPAL):*');
      lines.push(`Material preferido: ${biomaterial}`);
      planALines.forEach((l) => lines.push(l));
    }

    // PLAN B (ALTERNATIVO / RESPALDO)
    const planBItem = COMMERCIAL_SET_CATALOG.find((c) => c.id === this.el.planBSelect.value);
    const planBSys = this.el.planBSys.value.trim();
    const planBCustom = this.el.planBCustom.value.trim();

    if ((planBItem && planBItem.id) || planBCustom) {
      lines.push('');
      lines.push('*PLAN B (ALTERNATIVO / RESPALDO EN QUIRÓFANO):*');
      if (planBItem && planBItem.id) {
        lines.push(`• ${planBItem.label}`);
      }
      if (planBSys) {
        lines.push(`  - Sistema / Material: ${planBSys}`);
      }
      if (planBCustom) {
        lines.push(`• ${planBCustom}`);
      }
    }

    // REFERENCIA ORIENTATIVA OPCIONAL
    if (this.el.incRefs.checked && orientRefs.length > 0) {
      lines.push('');
      lines.push('*REFERENCIA ORIENTATIVA DE PLANIFICACIÓN (verificar disponibilidad en el set):*');
      orientRefs.forEach((r) => lines.push(`• ${r}`));
    }

    // INSTRUMENTAL Y EQUIPOS
    const extras = [];
    if (this.el.kit.checked) extras.push('Caja de instrumental completo correspondiente al sistema');
    if (this.el.power.checked) extras.push('Motor / perforador quirúrgico y sierra');
    if (this.el.reamers.checked) extras.push('Juego completo de fresas medulares flexibles');
    if (this.el.carm.checked) extras.push('Requiere arco en C (fluoroscopia)');
    if (this.el.graft.checked) extras.push('Injerto / sustituto óseo disponible');

    if (extras.length > 0) {
      lines.push('');
      lines.push('*INSTRUMENTAL Y REQUERIMIENTOS:*');
      extras.forEach((ex) => lines.push(`• ${ex}`));
    }

    const customNote = this.el.notes.value.trim();
    if (customNote) {
      lines.push('');
      lines.push('*NOTAS ADICIONALES:*');
      lines.push(customNote);
    }

    return lines.join('\n');
  }

  _renderOrder() {
    const ctx = this.currentContext || {};
    const { detectedSets, orientRefs } = buildDetectedSetsAndRefs(
      ctx.implants || [],
      ctx.measurements || []
    );

    if (detectedSets.length === 0) {
      this.el.detectedContainer.innerHTML = `
        <div class="tp-ord-empty">
          No hay plantillas colocadas aún en la placa. Puede insertar un implante en <strong>Cirugía</strong> o seleccionar el <strong>Set Principal (Plan A)</strong> manualmente abajo.
        </div>
      `;
    } else {
      this.el.detectedContainer.innerHTML = `
        <ul class="tp-ord-set-list">
          ${detectedSets
            .map(
              (s) => `
            <li class="tp-ord-set-item">
              <strong>${escapeHtml(s.setName)}</strong>
              <span class="tp-ord-set-sub">${escapeHtml(s.system)}${s.detail ? ` · ${escapeHtml(s.detail)}` : ''}</span>
            </li>
          `
            )
            .join('')}
        </ul>
      `;
    }

    const hasContent =
      detectedSets.length > 0 ||
      Boolean(this.el.planAManual.value) ||
      Boolean(this.el.planAExtraSys.value.trim()) ||
      Boolean(this.el.planBSelect.value) ||
      Boolean(this.el.planBCustom.value.trim()) ||
      Boolean(this.el.notes.value.trim());

    this.el.subtitle.textContent = detectedSets.length
      ? `${detectedSets.length} sistema${detectedSets.length === 1 ? '' : 's'} detectado${detectedSets.length === 1 ? '' : 's'} en Plan A · Puede añadir Plan B de respaldo`
      : 'Seleccione el Set Principal (Plan A), biomaterial y Plan B de respaldo';

    const msg = this._buildMessageText(detectedSets, orientRefs);
    this.lastText = msg;
    this.el.preview.textContent = msg;

    this.el.copyBtn.disabled = !hasContent;
    this.el.waBtn.disabled = !hasContent;
    this.el.printBtn.disabled = !hasContent;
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
      this.onStatus('Solicitud a casa comercial copiada. Lista para pegar en WhatsApp.');
    } else {
      this.onStatus('No se pudo copiar automáticamente; seleccione el texto en la vista previa.');
    }
  }

  _openWhatsApp() {
    if (!this.lastText) return;
    const url = `https://wa.me/?text=${encodeURIComponent(this.lastText)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
    this.onStatus('Abriendo WhatsApp con la solicitud de sets lista...');
  }

  _printOrder() {
    if (!this.lastText) return;
    const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <title>Solicitud a Casa Comercial — TraumaPlan</title>
  <style>
    @page { size: A4; margin: 16mm; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #0f172a; line-height: 1.55; font-size: 12.5px; }
    h1 { font-size: 18px; color: #0369a1; border-bottom: 2px solid #0284c7; padding-bottom: 8px; margin-bottom: 14px; }
    pre { white-space: pre-wrap; font-family: inherit; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 14px; font-size: 12.5px; }
    .foot { margin-top: 20px; font-size: 10px; color: #64748b; }
  </style>
</head>
<body>
  <h1>TraumaPlan — Solicitud de Sistemas a Casa Comercial</h1>
  <pre>${escapeHtml(this.lastText.replace(/\*/g, ''))}</pre>
  <div class="foot">Solicitud de sistemas completos generada localmente en TraumaPlan. Las medidas definitivas se confirman intraoperatoriamente.</div>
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
