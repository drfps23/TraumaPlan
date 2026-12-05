/**
 * TraumaPlan — Gestor de Datos del Paciente, Fases Pre/Post-Op y Archivos .trauma
 * - Ficha clínica del paciente (Nombre, Edad, Cédula, Sexo, Lateralidad, Diagnóstico y Plan)
 * - Almacenamiento independiente de fase Prequirúrgica (Pre-Op) y Posquirúrgica (Post-Op)
 * - Tabla comparativa automática Pre-Op vs. Post-Op con cálculo de Δ (corrección lograda)
 * - Exportación e importación de proyecto completo editable en formato .trauma
 */

export const DEFAULT_PATIENT = {
  name: '',
  age: '',
  idNumber: '',
  sex: 'No especificado',
  laterality: 'Derecha',
  diagnosis: '',
  surgicalPlan: ''
};

const PATIENT_STYLES = `
  .tp-pat-overlay {
    position: fixed;
    inset: 0;
    z-index: 1545;
    background: rgba(4, 7, 12, 0.85);
    backdrop-filter: blur(5px);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 14px;
  }

  .tp-pat-overlay.hidden {
    display: none;
  }

  .tp-pat-modal {
    width: min(640px, 100%);
    max-height: 88dvh;
    background: #101723;
    border: 1px solid #364b6b;
    border-radius: 14px;
    box-shadow: 0 24px 64px rgba(0, 0, 0, 0.78);
    display: flex;
    flex-direction: column;
    overflow: hidden;
    color: #f1f5f9;
  }

  .tp-pat-modal.wide {
    width: min(760px, 100%);
  }

  .tp-pat-head {
    padding: 14px 16px;
    border-bottom: 1px solid #253349;
    background: #0c121d;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
  }

  .tp-pat-head h3 {
    margin: 0;
    font-size: 16px;
    font-weight: 800;
    color: #38bdf8;
  }

  .tp-pat-head p {
    margin: 2px 0 0;
    font-size: 12px;
    color: #94a3b8;
  }

  .tp-pat-body {
    padding: 14px 16px;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .tp-pat-grid-2 {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
  }

  .tp-pat-grid-3 {
    display: grid;
    grid-template-columns: 1fr 1fr 1fr;
    gap: 10px;
  }

  .tp-pat-field {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .tp-pat-field label {
    font-size: 11.5px;
    font-weight: 700;
    color: #cbd5e1;
  }

  .tp-pat-field input,
  .tp-pat-field select,
  .tp-pat-field textarea {
    width: 100%;
    box-sizing: border-box;
    background: #131c2b;
    border: 1px solid #2c3e58;
    border-radius: 7px;
    color: #f1f5f9;
    padding: 7px 10px;
    font-size: 13px;
    font-family: inherit;
    outline: none;
  }

  .tp-pat-field input:focus,
  .tp-pat-field select:focus,
  .tp-pat-field textarea:focus {
    border-color: #38bdf8;
  }

  .tp-pat-field textarea {
    min-height: 64px;
    resize: vertical;
  }

  .tp-pat-foot {
    padding: 12px 16px;
    border-top: 1px solid #253349;
    background: #0c121d;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
  }

  .tp-pat-foot-right {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .tp-cmp-banner {
    padding: 9px 12px;
    border-radius: 8px;
    font-size: 12px;
    line-height: 1.4;
    background: rgba(14, 165, 233, 0.12);
    border: 1px solid rgba(56, 189, 248, 0.35);
    color: #bae6fd;
  }

  .tp-cmp-banner.warn {
    background: rgba(245, 158, 11, 0.12);
    border-color: rgba(245, 158, 11, 0.4);
    color: #fde68a;
  }

  .tp-cmp-table-wrap {
    width: 100%;
    overflow-x: auto;
    border: 1px solid #253349;
    border-radius: 9px;
    background: #0b111b;
  }

  .tp-cmp-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 12px;
  }

  .tp-cmp-table th {
    text-align: left;
    padding: 9px 10px;
    background: #131e30;
    color: #94a3b8;
    font-size: 11px;
    text-transform: uppercase;
    letter-spacing: 0.4px;
    border-bottom: 1px solid #253349;
  }

  .tp-cmp-table td {
    padding: 8px 10px;
    border-bottom: 1px solid #1c283b;
    color: #e2e8f0;
    vertical-align: middle;
  }

  .tp-cmp-table tr:last-child td {
    border-bottom: none;
  }

  .tp-cmp-val {
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  .tp-cmp-val.pre { color: #fbbf24; }
  .tp-cmp-val.post { color: #34d399; }
  .tp-cmp-val.delta { color: #38bdf8; }

  .tp-cmp-tag {
    display: inline-block;
    padding: 2px 6px;
    border-radius: 999px;
    font-size: 10px;
    font-weight: 700;
    margin-left: 4px;
  }

  .tp-cmp-tag.normal { background: rgba(16,185,129,0.16); color: #6ee7b7; }
  .tp-cmp-tag.mild { background: rgba(245,158,11,0.16); color: #fcd34d; }
  .tp-cmp-tag.severe { background: rgba(239,68,68,0.16); color: #fca5a5; }
  .tp-cmp-tag.info { background: rgba(56,189,248,0.14); color: #7dd3fc; }

  @media (max-width: 560px) {
    .tp-pat-grid-2,
    .tp-pat-grid-3 {
      grid-template-columns: 1fr;
    }
  }
`;

export function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function formatUnitString(text, unit = 'mm') {
  if (!text || unit !== 'cm') return text || '—';
  return String(text).replace(/(\/?)(-?\d+(?:\.\d+)?)\s*mm\b/gi, (match, slash, num) => {
    if (slash) return match;
    return `${(parseFloat(num) / 10).toFixed(2)} cm`;
  });
}

/**
 * Construye las filas comparativas entre las mediciones Pre-Op y Post-Op.
 * Reutilizable tanto en el modal comparativo como en el Informe Clínico PDF.
 */
export function buildComparisonRows(preSnap, postSnap, unit = 'mm') {
  const preList = Array.isArray(preSnap?.measurements) ? preSnap.measurements : [];
  const postList = Array.isArray(postSnap?.measurements) ? postSnap.measurements : [];

  const indexPhase = (list) => {
    const counts = new Map();
    const map = new Map();
    list.forEach((m) => {
      const baseKey = m.toolId || m.shortTitle || 'med';
      const n = (counts.get(baseKey) || 0) + 1;
      counts.set(baseKey, n);
      map.set(`${baseKey}#${n}`, m);
    });
    return map;
  };

  const preMap = indexPhase(preList);
  const postMap = indexPhase(postList);
  const keys = [];
  preMap.forEach((_v, k) => keys.push(k));
  postMap.forEach((_v, k) => {
    if (!preMap.has(k)) keys.push(k);
  });

  return keys.map((key) => {
    const pre = preMap.get(key) || null;
    const post = postMap.get(key) || null;
    const ref = post || pre;

    const title =
      post?.customName ||
      pre?.customName ||
      ref?.shortTitle ||
      ref?.toolId ||
      'Medición';
    const subtitle = ref?.fullName && ref.fullName !== title ? ref.fullName : '';

    const preDisp = pre ? formatUnitString(pre.displayValue, unit) : '—';
    const postDisp = post ? formatUnitString(post.displayValue, unit) : '—';
    const normalDisp = formatUnitString(ref?.normalText || '—', unit);

    let deltaDisp = '—';
    if (
      pre &&
      post &&
      typeof pre.value === 'number' &&
      Number.isFinite(pre.value) &&
      typeof post.value === 'number' &&
      Number.isFinite(post.value)
    ) {
      const diff = post.value - pre.value;
      const sign = diff > 0 ? '+' : '';
      const dispSample = String(pre.displayValue || post.displayValue || '');

      if (dispSample.includes('°')) {
        deltaDisp = `${sign}${diff.toFixed(1)}°`;
      } else if (/\b(mm|cm)\b/i.test(dispSample)) {
        deltaDisp =
          unit === 'cm'
            ? `${sign}${(diff / 10).toFixed(2)} cm`
            : `${sign}${diff.toFixed(1)} mm`;
      } else {
        deltaDisp = `${sign}${diff.toFixed(1)}`;
      }
    }

    return {
      key,
      title,
      subtitle,
      preValue: preDisp,
      postValue: postDisp,
      deltaValue: deltaDisp,
      normalText: normalDisp,
      preStatus: pre?.status || '',
      postStatus: post?.status || ''
    };
  });
}

export class PatientManager {
  constructor(callbacks = {}) {
    this.onPatientChange = callbacks.onPatientChange || (() => {});
    this.onOpenReport = callbacks.onOpenReport || (() => {});
    this.onStatus = callbacks.onStatus || (() => {});

    this.patient = { ...DEFAULT_PATIENT };
    this.activePhase = 'preop'; // 'preop' | 'postop'
    this.phases = {
      preop: null,
      postop: null
    };

    this._injectStyles();
    this._buildPatientModal();
    this._buildCompareModal();
    this._bindEvents();
  }

  /* ============================================================
     ESTADO DE PACIENTE Y FASES PRE-OP / POST-OP
     ============================================================ */

  getPatient() {
    return { ...this.patient };
  }

  setPatient(data = {}) {
    this.patient = {
      ...DEFAULT_PATIENT,
      ...data
    };
    this.onPatientChange(this.getPatient());
  }

  resetPatientAndPhases() {
    this.patient = { ...DEFAULT_PATIENT };
    this.activePhase = 'preop';
    this.phases = { preop: null, postop: null };
    this.onPatientChange(this.getPatient());
  }

  getActivePhase() {
    return this.activePhase;
  }

  setActivePhase(phase) {
    this.activePhase = phase === 'postop' ? 'postop' : 'preop';
    return this.activePhase;
  }

  savePhaseSnapshot(phase, snapshot) {
    const key = phase === 'postop' ? 'postop' : 'preop';
    this.phases[key] = snapshot ? { ...snapshot } : null;
  }

  getPhaseSnapshot(phase) {
    const key = phase === 'postop' ? 'postop' : 'preop';
    return this.phases[key] || null;
  }

  getAllPhases() {
    return {
      preop: this.phases.preop,
      postop: this.phases.postop
    };
  }

  hasPhaseImage(phase) {
    const snap = this.getPhaseSnapshot(phase);
    return Boolean(snap && snap.imageDataUrl);
  }

  /* ============================================================
     EXPORTAR E IMPORTAR ARCHIVO EDITABLE .TRAUMA (ESTILO SPINEPLAN)
     ============================================================ */

  exportTraumaFile(meta = {}) {
    const payload = {
      app: 'TraumaPlan',
      format: 'TraumaPlanEditable',
      formatVersion: 2,
      exportedAt: new Date().toISOString(),
      regionId: meta.regionId || null,
      regionName: meta.regionName || '',
      unit: meta.unit === 'cm' ? 'cm' : 'mm',
      activePhase: this.activePhase,
      activeProjection: meta.activeProjection || 'ap',
      patient: this.getPatient(),
      phases: {
        preop: this.phases.preop,
        postop: this.phases.postop
      }
    };

    const rawName =
      this.patient.name ||
      meta.caseName ||
      meta.regionName ||
      'planificacion';
    const slug = rawName
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/gi, '_')
      .replace(/^_|_$/g, '');
    const stamp = new Date().toISOString().slice(0, 10);

    const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `TraumaPlan_${slug || 'caso'}_${stamp}.trauma`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    return true;
  }

  async parseTraumaFile(file) {
    const text = await file.text();
    const parsed = JSON.parse(text);

    // Formato v2 (.trauma completo con Pre-Op, Post-Op y Paciente)
    if (parsed && parsed.format === 'TraumaPlanEditable' && parsed.phases) {
      return {
        isV2: true,
        regionId: parsed.regionId || null,
        unit: parsed.unit === 'cm' ? 'cm' : 'mm',
        activePhase: parsed.activePhase === 'postop' ? 'postop' : 'preop',
        patient: { ...DEFAULT_PATIENT, ...(parsed.patient || {}) },
        phases: {
          preop: parsed.phases.preop || null,
          postop: parsed.phases.postop || null
        }
      };
    }

    // Compatibilidad retroactiva con archivos .json exportados desde Perfiles v1
    const legacy = parsed?.caseData || parsed;
    if (legacy && legacy.regionId && legacy.imageDataUrl) {
      return {
        isV2: false,
        regionId: legacy.regionId,
        unit: 'mm',
        activePhase: 'preop',
        patient: {
          ...DEFAULT_PATIENT,
          name: legacy.name || '',
          laterality: legacy.laterality || 'Derecha',
          surgicalPlan: legacy.notes || ''
        },
        phases: {
          preop: legacy,
          postop: null
        }
      };
    }

    throw new Error('El archivo no corresponde a una planificación editable de TraumaPlan (.trauma).');
  }

  /* ============================================================
     INTERFAZ MODAL: FICHA DEL PACIENTE + TABLA COMPARATIVA
     ============================================================ */

  _injectStyles() {
    if (document.getElementById('tp-pat-styles')) return;
    const style = document.createElement('style');
    style.id = 'tp-pat-styles';
    style.textContent = PATIENT_STYLES;
    document.head.appendChild(style);
  }

  _buildPatientModal() {
    this.patientOverlay = document.createElement('div');
    this.patientOverlay.className = 'tp-pat-overlay hidden';
    this.patientOverlay.setAttribute('role', 'dialog');
    this.patientOverlay.setAttribute('aria-modal', 'true');

    this.patientOverlay.innerHTML = `
      <div class="tp-pat-modal">
        <div class="tp-pat-head">
          <div>
            <h3>Datos del Paciente y Planteamiento Quirúrgico</h3>
            <p>Se guardan localmente en el caso (.trauma) y se completan automáticamente en el Informe</p>
          </div>
          <button type="button" class="icon-btn" id="tp-pat-close" aria-label="Cerrar">×</button>
        </div>

        <div class="tp-pat-body">
          <div class="tp-pat-grid-2">
            <div class="tp-pat-field">
              <label for="tp-pat-name">Nombre completo del paciente</label>
              <input type="text" id="tp-pat-name" placeholder="Ej. Carlos Mendoza" maxlength="90" />
            </div>
            <div class="tp-pat-field">
              <label for="tp-pat-id">Cédula / Documento / Historia</label>
              <input type="text" id="tp-pat-id" placeholder="Ej. V-18.450.210" maxlength="40" />
            </div>
          </div>

          <div class="tp-pat-grid-3">
            <div class="tp-pat-field">
              <label for="tp-pat-age">Edad (años)</label>
              <input type="text" id="tp-pat-age" placeholder="Ej. 42 años" maxlength="20" />
            </div>
            <div class="tp-pat-field">
              <label for="tp-pat-sex">Sexo</label>
              <select id="tp-pat-sex">
                <option value="No especificado">No especificado</option>
                <option value="Masculino">Masculino</option>
                <option value="Femenino">Femenino</option>
                <option value="Otro">Otro</option>
              </select>
            </div>
            <div class="tp-pat-field">
              <label for="tp-pat-lat">Lateralidad</label>
              <select id="tp-pat-lat">
                <option value="Derecha">Derecha</option>
                <option value="Izquierda">Izquierda</option>
                <option value="Bilateral">Bilateral</option>
                <option value="N/A">No aplica</option>
              </select>
            </div>
          </div>

          <div class="tp-pat-field">
            <label for="tp-pat-dx">Referencia clínica / Motivo de planificación</label>
            <input type="text" id="tp-pat-dx" placeholder="Ej. Fractura de radio distal izquierda · Planificación preoperatoria" maxlength="160" />
          </div>

          <div class="tp-pat-field">
            <label for="tp-pat-plan">Planteamiento y Plan Quirúrgico</label>
            <textarea id="tp-pat-plan" placeholder="Ej. Reducción abierta y osteosíntesis mediante abordaje volar de Henry con placa bloqueada DVR 2.4 mm de ángulo variable + control fluoroscópico..." maxlength="800"></textarea>
          </div>
        </div>

        <div class="tp-pat-foot">
          <button type="button" class="btn btn-danger-ghost btn-sm" id="tp-pat-clear">Limpiar ficha</button>
          <div class="tp-pat-foot-right">
            <button type="button" class="btn btn-ghost btn-sm" id="tp-pat-cancel">Cancelar</button>
            <button type="button" class="btn btn-primary btn-sm" id="tp-pat-save">Guardar datos</button>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(this.patientOverlay);

    this.pEl = {
      close: this.patientOverlay.querySelector('#tp-pat-close'),
      cancel: this.patientOverlay.querySelector('#tp-pat-cancel'),
      save: this.patientOverlay.querySelector('#tp-pat-save'),
      clear: this.patientOverlay.querySelector('#tp-pat-clear'),
      name: this.patientOverlay.querySelector('#tp-pat-name'),
      idNumber: this.patientOverlay.querySelector('#tp-pat-id'),
      age: this.patientOverlay.querySelector('#tp-pat-age'),
      sex: this.patientOverlay.querySelector('#tp-pat-sex'),
      laterality: this.patientOverlay.querySelector('#tp-pat-lat'),
      diagnosis: this.patientOverlay.querySelector('#tp-pat-dx'),
      surgicalPlan: this.patientOverlay.querySelector('#tp-pat-plan')
    };
  }

  _buildCompareModal() {
    this.compareOverlay = document.createElement('div');
    this.compareOverlay.className = 'tp-pat-overlay hidden';
    this.compareOverlay.setAttribute('role', 'dialog');
    this.compareOverlay.setAttribute('aria-modal', 'true');

    this.compareOverlay.innerHTML = `
      <div class="tp-pat-modal wide">
        <div class="tp-pat-head">
          <div>
            <h3>Comparativa Prequirúrgica vs. Posquirúrgica</h3>
            <p id="tp-cmp-subtitle">Evaluación objetiva de la corrección angular y lineal obtenida</p>
          </div>
          <button type="button" class="icon-btn" id="tp-cmp-close" aria-label="Cerrar">×</button>
        </div>

        <div class="tp-pat-body" id="tp-cmp-body"></div>

        <div class="tp-pat-foot">
          <span class="tp-prof-hint" id="tp-cmp-summary"></span>
          <div class="tp-pat-foot-right">
            <button type="button" class="btn btn-secondary btn-sm" id="tp-cmp-report">📄 Generar Informe</button>
            <button type="button" class="btn btn-primary btn-sm" id="tp-cmp-done">Cerrar</button>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(this.compareOverlay);

    this.cEl = {
      close: this.compareOverlay.querySelector('#tp-cmp-close'),
      done: this.compareOverlay.querySelector('#tp-cmp-done'),
      reportBtn: this.compareOverlay.querySelector('#tp-cmp-report'),
      subtitle: this.compareOverlay.querySelector('#tp-cmp-subtitle'),
      body: this.compareOverlay.querySelector('#tp-cmp-body'),
      summary: this.compareOverlay.querySelector('#tp-cmp-summary')
    };
  }

  _bindEvents() {
    this.pEl.close.addEventListener('click', () => this.closePatientModal());
    this.pEl.cancel.addEventListener('click', () => this.closePatientModal());
    this.patientOverlay.addEventListener('click', (e) => {
      if (e.target === this.patientOverlay) this.closePatientModal();
    });

    this.pEl.clear.addEventListener('click', () => {
      this.pEl.name.value = '';
      this.pEl.idNumber.value = '';
      this.pEl.age.value = '';
      this.pEl.sex.value = 'No especificado';
      this.pEl.laterality.value = 'Derecha';
      this.pEl.diagnosis.value = '';
      this.pEl.surgicalPlan.value = '';
    });

    this.pEl.save.addEventListener('click', () => {
      this.setPatient({
        name: this.pEl.name.value.trim(),
        idNumber: this.pEl.idNumber.value.trim(),
        age: this.pEl.age.value.trim(),
        sex: this.pEl.sex.value,
        laterality: this.pEl.laterality.value,
        diagnosis: this.pEl.diagnosis.value.trim(),
        surgicalPlan: this.pEl.surgicalPlan.value.trim()
      });
      this.closePatientModal();
      this.onStatus(
        this.patient.name
          ? `Ficha clínica actualizada: ${this.patient.name}.`
          : 'Datos de la ficha clínica guardados.'
      );
    });

    this.cEl.close.addEventListener('click', () => this.closeCompareModal());
    this.cEl.done.addEventListener('click', () => this.closeCompareModal());
    this.compareOverlay.addEventListener('click', (e) => {
      if (e.target === this.compareOverlay) this.closeCompareModal();
    });

    this.cEl.reportBtn.addEventListener('click', () => {
      this.closeCompareModal();
      this.onOpenReport();
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (this.isPatientModalOpen()) this.closePatientModal();
        if (this.isCompareModalOpen()) this.closeCompareModal();
      }
    });

    window.addEventListener('traumaplan:langchange', () => {
      if (this.isCompareModalOpen()) {
        this.openCompareModal(this._lastCompareUnit || 'mm');
      }
    });
  }

  openPatientModal() {
    const p = this.patient;
    this.pEl.name.value = p.name || '';
    this.pEl.idNumber.value = p.idNumber || '';
    this.pEl.age.value = p.age || '';
    this.pEl.sex.value = p.sex || 'No especificado';
    this.pEl.laterality.value = p.laterality || 'Derecha';
    this.pEl.diagnosis.value = p.diagnosis || '';
    this.pEl.surgicalPlan.value = p.surgicalPlan || '';
    this.patientOverlay.classList.remove('hidden');
    this.pEl.name.focus();
  }

  closePatientModal() {
    this.patientOverlay.classList.add('hidden');
  }

  isPatientModalOpen() {
    return !this.patientOverlay.classList.contains('hidden');
  }

  openCompareModal(unit = 'mm') {
    this._lastCompareUnit = unit;
    const pre = this.phases.preop;
    const post = this.phases.postop;
    const rows = buildComparisonRows(pre, post, unit);

    this.cEl.subtitle.textContent = this.patient.name
      ? `Paciente: ${this.patient.name} · Unidad activa: ${unit}`
      : `Evaluación comparativa Pre-Op vs. Post-Op · Unidad activa: ${unit}`;

    const hasPre = Boolean(pre && pre.imageDataUrl);
    const hasPost = Boolean(post && post.imageDataUrl);

    let bannerHtml = '';
    if (!hasPre && !hasPost) {
      bannerHtml = `<div class="tp-cmp-banner warn">Aún no hay radiografías cargadas en Pre-Op ni en Post-Op.</div>`;
    } else if (!hasPost) {
      bannerHtml = `<div class="tp-cmp-banner warn"><strong>Falta radiografía Posquirúrgica:</strong> cambie al botón <strong>Post-Op</strong> en la barra superior, cargue la Rx postoperatoria y trace las mismas mediciones para calcular la corrección exacta (Δ).</div>`;
    } else if (!hasPre) {
      bannerHtml = `<div class="tp-cmp-banner warn">Solo hay datos en <strong>Post-Op</strong>. Cambie a <strong>Pre-Op</strong> si desea registrar las mediciones preoperatorias.</div>`;
    } else {
      bannerHtml = `<div class="tp-cmp-banner">Comparando <strong>${pre.measurements?.length || 0} mediciones Pre-Op</strong> contra <strong>${post.measurements?.length || 0} mediciones Post-Op</strong>. Los parámetros se emparejan automáticamente por herramienta.</div>`;
    }

    const statusBadge = (st) => {
      if (st === 'normal') return '<span class="tp-cmp-tag normal">Normal</span>';
      if (st === 'mild') return '<span class="tp-cmp-tag mild">Leve</span>';
      if (st === 'severe') return '<span class="tp-cmp-tag severe">Severo</span>';
      return '';
    };

    const tableHtml =
      rows.length === 0
        ? `<div class="tp-prof-empty">No hay mediciones trazadas todavía para comparar.</div>`
        : `
          <div class="tp-cmp-table-wrap">
            <table class="tp-cmp-table">
              <thead>
                <tr>
                  <th>Parámetro Radiográfico</th>
                  <th>Pre-Op</th>
                  <th>Post-Op</th>
                  <th>Corrección (Δ)</th>
                  <th>Referencia</th>
                </tr>
              </thead>
              <tbody>
                ${rows
                  .map(
                    (r) => `
                  <tr>
                    <td>
                      <strong>${escapeHtml(r.title)}</strong>
                      ${r.subtitle ? `<div style="font-size:10.5px;color:#94a3b8;">${escapeHtml(r.subtitle)}</div>` : ''}
                    </td>
                    <td class="tp-cmp-val pre">${escapeHtml(r.preValue)} ${statusBadge(r.preStatus)}</td>
                    <td class="tp-cmp-val post">${escapeHtml(r.postValue)} ${statusBadge(r.postStatus)}</td>
                    <td class="tp-cmp-val delta">${escapeHtml(r.deltaValue)}</td>
                    <td style="color:#94a3b8;font-size:11px;">${escapeHtml(r.normalText)}</td>
                  </tr>
                `
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        `;

    this.cEl.body.innerHTML = bannerHtml + tableHtml;
    this.cEl.summary.textContent = `${rows.length} parámetro${rows.length === 1 ? '' : 's'} en tabla`;
    this.compareOverlay.classList.remove('hidden');
  }

  closeCompareModal() {
    this.compareOverlay.classList.add('hidden');
  }

  isCompareModalOpen() {
    return !this.compareOverlay.classList.contains('hidden');
  }

  isAnyModalOpen() {
    return this.isPatientModalOpen() || this.isCompareModalOpen();
  }
}
