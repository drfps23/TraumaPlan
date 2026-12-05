/**
 * TraumaPlan — Gestor de Perfiles y Casos Clínicos 100% Local (profilesManager.js)
 * Almacena casos completos (radiografía, calibración, mediciones, fragmentos/osteotomías
 * e implantes) en IndexedDB del navegador + exportación/importación portátil en .json.
 */

const DB_NAME = 'TraumaPlanProfilesDB';
const DB_VERSION = 1;
const STORE_NAME = 'cases';

const PROFILES_STYLES = `
  .tp-prof-overlay {
    position: fixed;
    inset: 0;
    z-index: 1540;
    background: rgba(4, 7, 12, 0.85);
    backdrop-filter: blur(5px);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 14px;
  }

  .tp-prof-overlay.hidden {
    display: none;
  }

  .tp-prof-modal {
    width: min(680px, 100%);
    max-height: 88dvh;
    background: #101723;
    border: 1px solid #364b6b;
    border-radius: 14px;
    box-shadow: 0 24px 64px rgba(0, 0, 0, 0.76);
    display: flex;
    flex-direction: column;
    overflow: hidden;
    color: #f1f5f9;
  }

  .tp-prof-head {
    padding: 14px 16px;
    border-bottom: 1px solid #253349;
    background: #0c121d;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
  }

  .tp-prof-head h3 {
    margin: 0;
    font-size: 16px;
    font-weight: 800;
    color: #38bdf8;
  }

  .tp-prof-head p {
    margin: 2px 0 0;
    font-size: 12px;
    color: #94a3b8;
  }

  .tp-prof-body {
    padding: 14px 16px;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }

  .tp-prof-save-box {
    background: #0b111b;
    border: 1px solid #253650;
    border-radius: 10px;
    padding: 12px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .tp-prof-section-title {
    margin: 0;
    font-size: 11px;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.6px;
    color: #38bdf8;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  .tp-prof-grid {
    display: grid;
    grid-template-columns: 1.5fr 1fr;
    gap: 8px;
  }

  .tp-prof-input,
  .tp-prof-select,
  .tp-prof-textarea {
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

  .tp-prof-input:focus,
  .tp-prof-select:focus,
  .tp-prof-textarea:focus {
    border-color: #38bdf8;
  }

  .tp-prof-textarea {
    min-height: 50px;
    resize: vertical;
  }

  .tp-prof-save-actions {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 8px;
  }

  .tp-prof-save-btns {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
  }

  .tp-prof-hint {
    font-size: 11.5px;
    color: #94a3b8;
  }

  .tp-prof-hint.warn {
    color: #fbbf24;
  }

  .tp-prof-toolbar {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }

  .tp-prof-toolbar .tp-prof-input {
    flex: 1;
    min-width: 170px;
  }

  .tp-prof-list {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .tp-prof-empty {
    text-align: center;
    padding: 22px 14px;
    border: 1px dashed #2a3c56;
    border-radius: 10px;
    color: #94a3b8;
    font-size: 12.5px;
    background: rgba(11, 17, 27, 0.65);
  }

  .tp-prof-card {
    display: flex;
    align-items: stretch;
    gap: 11px;
    padding: 10px;
    background: #0d1421;
    border: 1px solid #24344d;
    border-radius: 10px;
    transition: border-color 0.15s ease, background-color 0.15s ease;
  }

  .tp-prof-card.active {
    border-color: #38bdf8;
    background: rgba(14, 165, 233, 0.08);
  }

  .tp-prof-thumb {
    width: 66px;
    height: 66px;
    border-radius: 7px;
    background: #05080f;
    border: 1px solid #223046;
    object-fit: cover;
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #64748b;
    font-size: 20px;
    overflow: hidden;
  }

  .tp-prof-thumb img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }

  .tp-prof-info {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .tp-prof-title-row {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 6px;
  }

  .tp-prof-name {
    font-size: 13.5px;
    font-weight: 700;
    color: #f8fafc;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .tp-prof-pill {
    font-size: 10px;
    font-weight: 700;
    padding: 2px 6px;
    border-radius: 999px;
    background: #172336;
    border: 1px solid #2d4261;
    color: #7dd3fc;
    text-transform: uppercase;
    letter-spacing: 0.3px;
  }

  .tp-prof-pill.lat {
    color: #fcd34d;
    border-color: rgba(245, 158, 11, 0.35);
    background: rgba(245, 158, 11, 0.12);
  }

  .tp-prof-pill.active-tag {
    color: #6ee7b7;
    border-color: rgba(16, 185, 129, 0.45);
    background: rgba(16, 185, 129, 0.14);
  }

  .tp-prof-meta {
    font-size: 11px;
    color: #94a3b8;
  }

  .tp-prof-notes {
    font-size: 11.5px;
    color: #cbd5e1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .tp-prof-card-actions {
    display: flex;
    align-items: center;
    gap: 5px;
    margin-top: 4px;
    flex-wrap: wrap;
  }

  .tp-prof-foot {
    padding: 11px 16px;
    border-top: 1px solid #253349;
    background: #0c121d;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
  }

  @media (max-width: 560px) {
    .tp-prof-grid {
      grid-template-columns: 1fr;
    }

    .tp-prof-card {
      flex-direction: column;
    }

    .tp-prof-thumb {
      width: 100%;
      height: 86px;
    }
  }
`;

/* ============================================================
   UTILIDADES DE IMAGEN Y BASE DE DATOS INDEXEDDB
   ============================================================ */

/**
 * Convierte el elemento Image cargado en un DataURL optimizado para guardado local.
 */
export function extractImageDataUrl(img, maxDim = 2200, quality = 0.9) {
  if (!img || !img.width || !img.height) return null;

  let w = img.naturalWidth || img.width;
  let h = img.naturalHeight || img.height;
  if (w > maxDim || h > maxDim) {
    const ratio = Math.min(maxDim / w, maxDim / h);
    w = Math.round(w * ratio);
    h = Math.round(h * ratio);
  }

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0, w, h);

  try {
    return canvas.toDataURL('image/jpeg', quality);
  } catch {
    return null;
  }
}

function createThumbnailDataUrl(img, maxDim = 180) {
  return extractImageDataUrl(img, maxDim, 0.72);
}

function generateId() {
  return `tp_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function openProfilesDB() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB no disponible en este navegador.'));
      return;
    }

    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('updatedAt', 'updatedAt', { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Error al abrir IndexedDB.'));
  });
}

async function dbGetAllCases() {
  const db = await openProfilesDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const req = store.getAll();
    req.onsuccess = () => {
      const items = Array.isArray(req.result) ? req.result : [];
      items.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
      resolve(items);
    };
    req.onerror = () => reject(req.error);
  });
}

async function dbPutCase(record) {
  const db = await openProfilesDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(record);
    tx.oncomplete = () => resolve(record);
    tx.onerror = () => reject(tx.error);
  });
}

async function dbDeleteCase(id) {
  const db = await openProfilesDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error);
  });
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function isUiEnglish() {
  if (typeof window !== 'undefined' && window.TraumaPlanI18n?.getLang) {
    return window.TraumaPlanI18n.getLang() === 'en';
  }
  return typeof document !== 'undefined' && document.documentElement?.lang === 'en';
}

/* ============================================================
   GESTOR DE PERFILES / CASOS CLÍNICOS
   ============================================================ */

export class ProfilesManager {
  constructor(callbacks = {}) {
    this.getCurrentState = callbacks.getCurrentState || (() => null);
    this.onLoadProfile = callbacks.onLoadProfile || (() => {});
    this.onActiveProfileChange = callbacks.onActiveProfileChange || (() => {});
    this.onStatus = callbacks.onStatus || (() => {});

    this.cases = [];
    this.activeProfile = null; // { id, name, laterality, notes }

    this._injectStyles();
    this._buildDOM();
    this._bindEvents();
  }

  getActiveProfile() {
    return this.activeProfile ? { ...this.activeProfile } : null;
  }

  clearActiveProfile() {
    this.activeProfile = null;
    this.onActiveProfileChange(null);
  }

  _injectStyles() {
    if (document.getElementById('tp-prof-styles')) return;
    const style = document.createElement('style');
    style.id = 'tp-prof-styles';
    style.textContent = PROFILES_STYLES;
    document.head.appendChild(style);
  }

  _buildDOM() {
    this.overlay = document.createElement('div');
    this.overlay.className = 'tp-prof-overlay hidden';
    this.overlay.setAttribute('role', 'dialog');
    this.overlay.setAttribute('aria-modal', 'true');

    this.overlay.innerHTML = `
      <div class="tp-prof-modal">
        <div class="tp-prof-head">
          <div>
            <h3>Perfiles y Casos Clínicos</h3>
            <p>Guardado 100% local en su dispositivo (IndexedDB) · Respaldo portátil .json</p>
          </div>
          <button type="button" class="icon-btn" id="tp-prof-close" aria-label="Cerrar">×</button>
        </div>

        <div class="tp-prof-body">
          <!-- Bloque 1: Guardar planificación actual -->
          <div class="tp-prof-save-box">
            <h4 class="tp-prof-section-title">
              <span>Guardar planificación actual</span>
              <span id="tp-prof-active-label" style="color:#6ee7b7;font-weight:700;"></span>
            </h4>

            <div class="tp-prof-grid">
              <input type="text" id="tp-prof-name" class="tp-prof-input" placeholder="Ej. Caso 01 — Fx Radio Distal (sin datos sensibles)" maxlength="80" />
              <select id="tp-prof-lat" class="tp-prof-select">
                <option value="Derecha">Lado: Derecha</option>
                <option value="Izquierda">Lado: Izquierda</option>
                <option value="Bilateral">Lado: Bilateral</option>
                <option value="N/A">Lado: No aplica</option>
              </select>
            </div>

            <textarea id="tp-prof-notes" class="tp-prof-textarea" placeholder="Notas quirúrgicas breves (ej. abordaje volar Henry, placa DVR 2.4 mm, cuña 8 mm)..." maxlength="300"></textarea>

            <div class="tp-prof-save-actions">
              <span id="tp-prof-save-hint" class="tp-prof-hint"></span>
              <div class="tp-prof-save-btns">
                <button type="button" class="btn btn-secondary btn-sm hidden" id="tp-prof-update-btn">Actualizar caso</button>
                <button type="button" class="btn btn-primary btn-sm" id="tp-prof-save-new-btn">Guardar como nuevo</button>
              </div>
            </div>
          </div>

          <!-- Bloque 2: Buscar e importar -->
          <div class="tp-prof-toolbar">
            <input type="text" id="tp-prof-search" class="tp-prof-input" placeholder="Buscar por nombre, región o notas..." />
            <label class="btn btn-ghost btn-sm" style="cursor:pointer;white-space:nowrap;">
              Importar .json
              <input type="file" id="tp-prof-import-input" accept=".json,application/json" hidden />
            </label>
          </div>

          <!-- Bloque 3: Lista de casos guardados -->
          <div id="tp-prof-list" class="tp-prof-list"></div>
        </div>

        <div class="tp-prof-foot">
          <span id="tp-prof-count" class="tp-prof-hint">0 casos guardados localmente</span>
          <button type="button" class="btn btn-ghost btn-sm" id="tp-prof-done">Cerrar</button>
        </div>
      </div>
    `;

    document.body.appendChild(this.overlay);

    this.el = {
      close: this.overlay.querySelector('#tp-prof-close'),
      done: this.overlay.querySelector('#tp-prof-done'),
      activeLabel: this.overlay.querySelector('#tp-prof-active-label'),
      name: this.overlay.querySelector('#tp-prof-name'),
      lat: this.overlay.querySelector('#tp-prof-lat'),
      notes: this.overlay.querySelector('#tp-prof-notes'),
      saveHint: this.overlay.querySelector('#tp-prof-save-hint'),
      updateBtn: this.overlay.querySelector('#tp-prof-update-btn'),
      saveNewBtn: this.overlay.querySelector('#tp-prof-save-new-btn'),
      search: this.overlay.querySelector('#tp-prof-search'),
      importInput: this.overlay.querySelector('#tp-prof-import-input'),
      list: this.overlay.querySelector('#tp-prof-list'),
      count: this.overlay.querySelector('#tp-prof-count')
    };
  }

  _bindEvents() {
    this.el.close.addEventListener('click', () => this.close());
    this.el.done.addEventListener('click', () => this.close());
    this.overlay.addEventListener('click', (e) => {
      if (e.target === this.overlay) this.close();
    });

    this.el.saveNewBtn.addEventListener('click', () => this._saveCurrentCase(false));
    this.el.updateBtn.addEventListener('click', () => this._saveCurrentCase(true));

    this.el.search.addEventListener('input', () => this._renderList());

    this.el.importInput.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (file) {
        this._importJsonFile(file);
        e.target.value = '';
      }
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.isOpen()) {
        this.close();
      }
    });

    window.addEventListener('traumaplan:langchange', () => {
      if (this.isOpen()) {
        this._refreshSaveForm();
        this._renderList();
      }
    });
  }

  async open() {
    this.overlay.classList.remove('hidden');
    this._refreshSaveForm();
    await this._reloadCases();
  }

  close() {
    this.overlay.classList.add('hidden');
  }

  isOpen() {
    return !this.overlay.classList.contains('hidden');
  }

  _refreshSaveForm() {
    const snap = this.getCurrentState();
    const canSave = Boolean(snap && snap.hasImage && snap.regionId);

    this.el.saveNewBtn.disabled = !canSave;
    this.el.updateBtn.disabled = !canSave;

    if (!canSave) {
      this.el.saveHint.textContent = 'Abra un módulo y cargue una radiografía para guardar un caso.';
      this.el.saveHint.classList.add('warn');
      this.el.updateBtn.classList.add('hidden');
      this.el.activeLabel.textContent = '';
      return;
    }

    this.el.saveHint.classList.remove('warn');
    const totalImp = (snap.implants?.length || 0) + (snap.prostheses?.length || 0);
    this.el.saveHint.textContent = `${snap.regionName} · ${snap.measurements.length} med. · ${snap.fragments.length} frag. · ${totalImp} imp.`;

    if (this.activeProfile) {
      this.el.activeLabel.textContent = `Editando: ${this.activeProfile.name}`;
      this.el.updateBtn.classList.remove('hidden');
      this.el.name.value = this.activeProfile.name || '';
      this.el.lat.value = this.activeProfile.laterality || 'Derecha';
      this.el.notes.value = this.activeProfile.notes || '';
    } else {
      this.el.activeLabel.textContent = '';
      this.el.updateBtn.classList.add('hidden');
      if (!this.el.name.value.trim()) {
        const dateTag = new Date().toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit' });
        this.el.name.value = `${snap.regionShortName || snap.regionName} — ${dateTag}`;
      }
    }
  }

  async _reloadCases() {
    try {
      this.cases = await dbGetAllCases();
    } catch {
      this.cases = [];
    }
    this._renderList();
  }

  async _saveCurrentCase(overwriteActive = false) {
    const snap = this.getCurrentState();
    if (!snap || !snap.hasImage || !snap.regionId) {
      this.onStatus('Cargue una radiografía en un módulo anatómico antes de guardar un caso.');
      return;
    }

    const name = this.el.name.value.trim() || `${snap.regionShortName || snap.regionName} — Caso`;
    const laterality = this.el.lat.value || 'Derecha';
    const notes = this.el.notes.value.trim();

    const imageDataUrl = snap.imageDataUrl || extractImageDataUrl(snap.imageElement);
    const thumbnailDataUrl = createThumbnailDataUrl(snap.imageElement);

    if (!imageDataUrl) {
      this.onStatus('No se pudo serializar la imagen radiográfica para el perfil.');
      return;
    }

    const now = Date.now();
    const recordId = overwriteActive && this.activeProfile ? this.activeProfile.id : generateId();
    const existing = this.cases.find((c) => c.id === recordId);

    const record = {
      id: recordId,
      version: 1,
      name,
      laterality,
      notes,
      regionId: snap.regionId,
      regionName: snap.regionName,
      regionShortName: snap.regionShortName || snap.regionName,
      imageFileName: snap.imageFileName || 'radiografia.jpg',
      imageDataUrl,
      thumbnailDataUrl,
      imageFilters: snap.imageFilters || { brightness: 100, contrast: 100, rotation: 0, inverted: false },
      calibrationData: snap.calibrationData || null,
      measurements: snap.measurements || [],
      fragments: snap.fragments || [],
      implants: snap.implants || [],
      prostheses: snap.prostheses || [],
      unit: snap.unit || 'mm',
      activePhase: snap.activePhase || 'preop',
      activeProjection: snap.activeProjection || 'ap',
      patient: snap.patient || null,
      phases: snap.phases || null,
      createdAt: existing?.createdAt || now,
      updatedAt: now
    };

    try {
      await dbPutCase(record);
      this.activeProfile = { id: record.id, name: record.name, laterality: record.laterality, notes: record.notes };
      this.onActiveProfileChange(this.getActiveProfile());
      await this._reloadCases();
      this._refreshSaveForm();
      this.onStatus(`Caso "${record.name}" guardado localmente en su dispositivo.`);
    } catch (err) {
      this.onStatus(`No se pudo guardar el caso: ${err?.message || 'espacio local insuficiente'}.`);
    }
  }

  _exportCaseJson(record) {
    const payload = {
      app: 'TraumaPlan',
      formatVersion: 1,
      exportedAt: new Date().toISOString(),
      caseData: record
    };

    const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const slug = (record.name || 'caso')
      .toLowerCase()
      .replace(/[^a-z0-9]+/gi, '_')
      .replace(/^_|_$/g, '');

    const link = document.createElement('a');
    link.href = url;
    link.download = `TraumaPlan_${slug}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    this.onStatus(`Caso "${record.name}" exportado como archivo .json.`);
  }

  async _importJsonFile(file) {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const raw = parsed?.caseData || parsed;

      if (!raw || !raw.regionId || !raw.imageDataUrl) {
        this.onStatus('Archivo no válido: no corresponde a un caso exportado de TraumaPlan.');
        return;
      }

      const imported = {
        ...raw,
        id: generateId(),
        name: raw.name || file.name.replace(/\.json$/i, ''),
        updatedAt: Date.now(),
        createdAt: raw.createdAt || Date.now()
      };

      await dbPutCase(imported);
      await this._reloadCases();
      this._openProfileRecord(imported);
    } catch {
      this.onStatus('Error al leer el archivo .json. Verifique que no esté dañado.');
    }
  }

  _openProfileRecord(record) {
    this.activeProfile = {
      id: record.id,
      name: record.name,
      laterality: record.laterality || 'Derecha',
      notes: record.notes || ''
    };
    this.onActiveProfileChange(this.getActiveProfile());
    this.close();
    this.onLoadProfile(record);
  }

  _renderList() {
    const q = this.el.search.value.trim().toLowerCase();
    const filtered = this.cases.filter((c) => {
      if (!q) return true;
      return (
        (c.name || '').toLowerCase().includes(q) ||
        (c.regionName || '').toLowerCase().includes(q) ||
        (c.notes || '').toLowerCase().includes(q) ||
        (c.laterality || '').toLowerCase().includes(q)
      );
    });

    this.el.count.textContent = `${this.cases.length} caso${this.cases.length === 1 ? '' : 's'} guardado${this.cases.length === 1 ? '' : 's'} localmente`;

    if (filtered.length === 0) {
      this.el.list.innerHTML = `
        <div class="tp-prof-empty">
          ${this.cases.length === 0
            ? 'Aún no tiene perfiles guardados. Cargue una radiografía, realice su planificación y pulse "Guardar como nuevo".'
            : 'No se encontraron casos que coincidan con su búsqueda.'}
        </div>
      `;
      return;
    }

    this.el.list.innerHTML = '';

    filtered.forEach((c) => {
      const isActive = this.activeProfile && this.activeProfile.id === c.id;
      const dateStr = new Date(c.updatedAt || c.createdAt || Date.now()).toLocaleString(
        isUiEnglish() ? 'en-US' : 'es-ES',
        {
          day: '2-digit',
          month: '2-digit',
          year: '2-digit',
          hour: '2-digit',
          minute: '2-digit'
        }
      );

      const mCount = Array.isArray(c.measurements) ? c.measurements.length : 0;
      const fCount = Array.isArray(c.fragments) ? c.fragments.length : 0;
      const iCount =
        (Array.isArray(c.implants) ? c.implants.length : 0) +
        (Array.isArray(c.prostheses) ? c.prostheses.length : 0);

      const card = document.createElement('div');
      card.className = `tp-prof-card ${isActive ? 'active' : ''}`;
      card.innerHTML = `
        <div class="tp-prof-thumb">
          ${c.thumbnailDataUrl ? `<img src="${c.thumbnailDataUrl}" alt="Miniatura radiográfica" />` : '🩻'}
        </div>
        <div class="tp-prof-info">
          <div class="tp-prof-title-row">
            <span class="tp-prof-name">${escapeHtml(c.name)}</span>
            <span class="tp-prof-pill">${escapeHtml(c.regionShortName || c.regionName || c.regionId)}</span>
            ${c.laterality && c.laterality !== 'N/A' ? `<span class="tp-prof-pill lat">${escapeHtml(c.laterality)}</span>` : ''}
            ${isActive ? '<span class="tp-prof-pill active-tag">Abierto</span>' : ''}
          </div>
          <div class="tp-prof-meta">
            ${dateStr} · ${mCount} med. · ${fCount} frag. · ${iCount} imp.${c.calibrationData?.pixelsPerMm ? ' · Calibrado' : ''}
          </div>
          ${c.notes ? `<div class="tp-prof-notes">${escapeHtml(c.notes)}</div>` : ''}
          <div class="tp-prof-card-actions">
            <button type="button" class="btn btn-primary btn-xs" data-act="open">Abrir caso</button>
            <button type="button" class="btn btn-ghost btn-xs" data-act="export">Exportar .json</button>
            <button type="button" class="btn btn-danger-ghost btn-xs" data-act="delete">Eliminar</button>
          </div>
        </div>
      `;

      card.querySelector('[data-act="open"]').addEventListener('click', () => {
        this._openProfileRecord(c);
      });

      card.querySelector('[data-act="export"]').addEventListener('click', () => {
        this._exportCaseJson(c);
      });

      card.querySelector('[data-act="delete"]').addEventListener('click', async () => {
        const confirmMsg = isUiEnglish()
          ? `Delete local case "${c.name}"? This action cannot be undone.`
          : `¿Eliminar el caso local "${c.name}"? Esta acción no se puede deshacer.`;
        if (!window.confirm(confirmMsg)) {
          return;
        }
        await dbDeleteCase(c.id);
        if (this.activeProfile && this.activeProfile.id === c.id) {
          this.clearActiveProfile();
        }
        await this._reloadCases();
        this._refreshSaveForm();
        this.onStatus(`Caso "${c.name}" eliminado.`);
      });

      this.el.list.appendChild(card);
    });
  }
}
