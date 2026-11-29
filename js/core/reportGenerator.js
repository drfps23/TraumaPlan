/**
 * TraumaPlan — Generador de Informe Clínico de Planificación Quirúrgica (reportGenerator.js)
 * Construye un documento clínico imprimible / exportable a PDF con:
 * - Datos del paciente (Nombre, Edad, Cédula, Sexo, Lateralidad, Diagnóstico)
 * - Datos del especialista, especialidad y centro hospitalario
 * - Capturas radiográficas Pre-Op y Post-Op con trazos e implantes
 * - Tabla de mediciones individuales o Comparativa automática Pre-Op vs. Post-Op (Δ)
 * - Inventario de osteosíntesis planificada y planteamiento quirúrgico
 */

import {
  escapeHtml,
  formatUnitString,
  buildComparisonRows
} from './patientManager.js';

const REPORT_MODAL_STYLES = `
  .tp-rep-overlay {
    position: fixed;
    inset: 0;
    z-index: 1560;
    background: rgba(4, 7, 12, 0.86);
    backdrop-filter: blur(5px);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 14px;
  }

  .tp-rep-overlay.hidden {
    display: none;
  }

  .tp-rep-modal {
    width: min(720px, 100%);
    max-height: 90dvh;
    background: #101723;
    border: 1px solid #364b6b;
    border-radius: 14px;
    box-shadow: 0 24px 64px rgba(0, 0, 0, 0.78);
    display: flex;
    flex-direction: column;
    overflow: hidden;
    color: #f1f5f9;
  }

  .tp-rep-head {
    padding: 14px 16px;
    border-bottom: 1px solid #253349;
    background: #0c121d;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
  }

  .tp-rep-head h3 {
    margin: 0;
    font-size: 16px;
    font-weight: 800;
    color: #38bdf8;
  }

  .tp-rep-head p {
    margin: 2px 0 0;
    font-size: 12px;
    color: #94a3b8;
  }

  .tp-rep-body {
    padding: 14px 16px;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .tp-rep-box {
    background: #0b111b;
    border: 1px solid #223046;
    border-radius: 10px;
    padding: 12px;
    display: flex;
    flex-direction: column;
    gap: 9px;
  }

  .tp-rep-sec-title {
    margin: 0;
    font-size: 11px;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.6px;
    color: #38bdf8;
  }

  .tp-rep-grid-2 {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 9px;
  }

  .tp-rep-grid-3 {
    display: grid;
    grid-template-columns: 1.4fr 0.8fr 0.8fr;
    gap: 9px;
  }

  .tp-rep-field {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .tp-rep-field label {
    font-size: 11.5px;
    font-weight: 600;
    color: #cbd5e1;
  }

  .tp-rep-field input,
  .tp-rep-field textarea {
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

  .tp-rep-field input:focus,
  .tp-rep-field textarea:focus {
    border-color: #38bdf8;
  }

  .tp-rep-field textarea {
    min-height: 68px;
    resize: vertical;
  }

  .tp-rep-checks {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
  }

  .tp-rep-check {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 12px;
    color: #e2e8f0;
    cursor: pointer;
  }

  .tp-rep-check input {
    accent-color: #38bdf8;
    width: 15px;
    height: 15px;
    cursor: pointer;
  }

  .tp-rep-summary-pills {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .tp-rep-pill {
    font-size: 11px;
    font-weight: 700;
    padding: 3px 8px;
    border-radius: 999px;
    background: #152236;
    border: 1px solid #2c4161;
    color: #bae6fd;
  }

  .tp-rep-pill.ok {
    background: rgba(16, 185, 129, 0.14);
    border-color: rgba(16, 185, 129, 0.45);
    color: #6ee7b7;
  }

  .tp-rep-foot {
    padding: 12px 16px;
    border-top: 1px solid #253349;
    background: #0c121d;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
  }

  .tp-rep-foot-right {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  @media (max-width: 560px) {
    .tp-rep-grid-2,
    .tp-rep-grid-3 {
      grid-template-columns: 1fr;
    }
  }
`;

function statusLabelEs(status) {
  if (status === 'normal') return 'Normal';
  if (status === 'mild') return 'Alteración leve';
  if (status === 'severe') return 'Alteración severa';
  return 'Referencia';
}

function statusCssClass(status) {
  if (status === 'normal') return 'st-normal';
  if (status === 'mild') return 'st-mild';
  if (status === 'severe') return 'st-severe';
  return 'st-info';
}

function buildPrintableHtml(ctx, opts) {
  const {
    patient,
    surgeonName,
    specialty,
    institution,
    regionName,
    unit,
    preSnap,
    postSnap
  } = ctx;

  const dateStr = new Date().toLocaleDateString('es-ES', {
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  });

  const preImg = opts.includePreImg ? (preSnap?.renderedPreviewDataUrl || preSnap?.imageDataUrl || null) : null;
  const postImg = opts.includePostImg ? (postSnap?.renderedPreviewDataUrl || postSnap?.imageDataUrl || null) : null;

  const preMeas = Array.isArray(preSnap?.measurements) ? preSnap.measurements : [];
  const postMeas = Array.isArray(postSnap?.measurements) ? postSnap.measurements : [];
  const hasBothMeas = preMeas.length > 0 && postMeas.length > 0;

  // Bloque de imágenes radiográficas
  let imagesHtml = '';
  if (preImg || postImg) {
    const gridClass = preImg && postImg ? 'img-grid-2' : 'img-grid-1';
    imagesHtml = `
      <section class="sec">
        <h3>Registro Radiográfico y Planificación</h3>
        <div class="${gridClass}">
          ${
            preImg
              ? `<figure class="rx-fig">
                  <img src="${preImg}" alt="Radiografía Prequirúrgica" />
                  <figcaption><strong>Prequirúrgico (Pre-Op)</strong>${preSnap?.calibrationData?.realMm ? ` · Calibrado (${formatUnitString(`${preSnap.calibrationData.realMm} mm`, unit)})` : ''}</figcaption>
                </figure>`
              : ''
          }
          ${
            postImg
              ? `<figure class="rx-fig">
                  <img src="${postImg}" alt="Radiografía Posquirúrgica" />
                  <figcaption><strong>Posquirúrgico (Post-Op)</strong>${postSnap?.calibrationData?.realMm ? ` · Calibrado (${formatUnitString(`${postSnap.calibrationData.realMm} mm`, unit)})` : ''}</figcaption>
                </figure>`
              : ''
          }
        </div>
      </section>
    `;
  }

  // Bloque de mediciones (Comparativo Pre vs. Post o tabla única detallada)
  let measurementsHtml = '';
  if (opts.includeMeasurements) {
    if (hasBothMeas) {
      const rows = buildComparisonRows(preSnap, postSnap, unit);
      measurementsHtml = `
        <section class="sec">
          <h3>Comparativa Radiográfica Prequirúrgica vs. Posquirúrgica (${escapeHtml(unit)})</h3>
          <table>
            <thead>
              <tr>
                <th>Parámetro</th>
                <th>Pre-Op</th>
                <th>Post-Op</th>
                <th>Corrección (Δ)</th>
                <th>Referencia Normal</th>
              </tr>
            </thead>
            <tbody>
              ${rows
                .map(
                  (r) => `
                <tr>
                  <td>
                    <strong>${escapeHtml(r.title)}</strong>
                    ${r.subtitle ? `<div class="sub">${escapeHtml(r.subtitle)}</div>` : ''}
                  </td>
                  <td class="num">${escapeHtml(r.preValue)}</td>
                  <td class="num"><strong>${escapeHtml(r.postValue)}</strong></td>
                  <td class="num delta">${escapeHtml(r.deltaValue)}</td>
                  <td>${escapeHtml(r.normalText)}</td>
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>
        </section>
      `;
    } else if (preMeas.length > 0 || postMeas.length > 0) {
      const phaseTitle = preMeas.length > 0 ? 'Mediciones Prequirúrgicas' : 'Mediciones Posquirúrgicas';
      const list = preMeas.length > 0 ? preMeas : postMeas;
      measurementsHtml = `
        <section class="sec">
          <h3>${phaseTitle} (${escapeHtml(unit)})</h3>
          <table>
            <thead>
              <tr>
                <th>Parámetro</th>
                <th>Valor Medido</th>
                <th>Valor Normal</th>
                <th>Interpretación / Déficit</th>
              </tr>
            </thead>
            <tbody>
              ${list
                .map(
                  (m) => `
                <tr>
                  <td>
                    <strong>${escapeHtml(m.customName || m.shortTitle || m.toolId)}</strong>
                    ${m.fullName && m.fullName !== (m.customName || m.shortTitle) ? `<div class="sub">${escapeHtml(m.fullName)}</div>` : ''}
                  </td>
                  <td class="num"><strong>${escapeHtml(formatUnitString(m.displayValue, unit))}</strong></td>
                  <td>${escapeHtml(formatUnitString(m.normalText || '—', unit))}</td>
                  <td>
                    <span class="badge ${statusCssClass(m.status)}">${statusLabelEs(m.status)}</span>
                    <span class="deficit">${escapeHtml(formatUnitString(m.deficitText || '', unit))}</span>
                  </td>
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>
        </section>
      `;
    }
  }

  // Bloque de Implantes / Osteosíntesis Planificada
  let implantsHtml = '';
  const preImplants = Array.isArray(preSnap?.implantsSummary) ? preSnap.implantsSummary : [];
  const postImplants = Array.isArray(postSnap?.implantsSummary) ? postSnap.implantsSummary : [];
  const implantsToShow = preImplants.length > 0 ? preImplants : postImplants;

  if (opts.includeImplants && implantsToShow.length > 0) {
    implantsHtml = `
      <section class="sec">
        <h3>Osteosíntesis e Implantes Planificados</h3>
        <ul class="imp-list">
          ${implantsToShow
            .map(
              (item) => `
            <li>
              <strong>${escapeHtml(item.title)}</strong> <span class="sub">(${escapeHtml(item.view || 'AP')})</span>
              ${item.screwsDetail ? `<div class="screws-line">Tornillos / Bloqueos: ${escapeHtml(item.screwsDetail)}</div>` : ''}
            </li>
          `
            )
            .join('')}
        </ul>
      </section>
    `;
  }

  // Bloque de Planteamiento Quirúrgico
  const planText = (patient.surgicalPlan || '').trim();
  const planHtml = planText
    ? `
      <section class="sec">
        <h3>Planteamiento y Plan Quirúrgico</h3>
        <div class="plan-box">${escapeHtml(planText).replace(/\n/g, '<br/>')}</div>
      </section>
    `
    : '';

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <title>Informe Clínico — TraumaPlan${patient.name ? ` — ${escapeHtml(patient.name)}` : ''}</title>
  <style>
    @page { size: A4; margin: 14mm; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      color: #0f172a;
      background: #ffffff;
      font-size: 11.5px;
      line-height: 1.45;
    }
    .doc {
      max-width: 820px;
      margin: 0 auto;
      padding: 6px;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 14px;
      padding-bottom: 10px;
      border-bottom: 2px solid #0284c7;
      margin-bottom: 12px;
    }
    .brand-title {
      font-size: 18px;
      font-weight: 800;
      color: #0369a1;
      letter-spacing: -0.3px;
    }
    .brand-sub {
      font-size: 11px;
      color: #475569;
      margin-top: 2px;
    }
    .meta-right {
      text-align: right;
      font-size: 11px;
      color: #334155;
    }
    .meta-right strong {
      color: #0f172a;
      font-size: 12px;
    }
    .patient-card {
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      border-radius: 7px;
      padding: 10px 12px;
      margin-bottom: 12px;
    }
    .patient-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 6px 12px;
    }
    .pf {
      font-size: 11px;
    }
    .pf span {
      display: block;
      font-size: 9.5px;
      text-transform: uppercase;
      letter-spacing: 0.4px;
      color: #64748b;
      font-weight: 700;
    }
    .pf strong {
      color: #0f172a;
      font-size: 11.5px;
    }
    .dx-row {
      margin-top: 7px;
      padding-top: 7px;
      border-top: 1px dashed #cbd5e1;
      font-size: 11.5px;
    }
    .sec {
      margin-bottom: 13px;
      page-break-inside: avoid;
    }
    .sec h3 {
      margin: 0 0 7px;
      font-size: 12px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.4px;
      color: #0369a1;
      border-left: 3px solid #0284c7;
      padding-left: 7px;
    }
    .img-grid-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
    }
    .img-grid-1 {
      display: grid;
      grid-template-columns: 1fr;
    }
    .rx-fig {
      margin: 0;
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      overflow: hidden;
      background: #0b111b;
    }
    .rx-fig img {
      width: 100%;
      max-height: 280px;
      object-fit: contain;
      display: block;
      background: #070b12;
    }
    .rx-fig figcaption {
      padding: 5px 8px;
      background: #f1f5f9;
      color: #1e293b;
      font-size: 10.5px;
      text-align: center;
      border-top: 1px solid #cbd5e1;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 11px;
    }
    th {
      background: #f1f5f9;
      color: #334155;
      font-weight: 700;
      text-align: left;
      padding: 6px 8px;
      border: 1px solid #cbd5e1;
      font-size: 10px;
      text-transform: uppercase;
    }
    td {
      padding: 6px 8px;
      border: 1px solid #e2e8f0;
      vertical-align: top;
    }
    .sub {
      font-size: 9.8px;
      color: #64748b;
    }
    .num {
      white-space: nowrap;
      font-variant-numeric: tabular-nums;
    }
    .delta {
      color: #0369a1;
      font-weight: 700;
    }
    .badge {
      display: inline-block;
      padding: 1px 6px;
      border-radius: 999px;
      font-size: 9.5px;
      font-weight: 700;
      margin-right: 4px;
    }
    .st-normal { background: #dcfce7; color: #166534; }
    .st-mild { background: #fef3c7; color: #92400e; }
    .st-severe { background: #fee2e2; color: #991b1b; }
    .st-info { background: #e0f2fe; color: #075985; }
    .deficit { color: #334155; font-size: 10.5px; }
    .imp-list {
      margin: 0;
      padding-left: 18px;
    }
    .imp-list li {
      margin-bottom: 5px;
    }
    .screws-line {
      font-size: 10.2px;
      color: #475569;
      margin-top: 2px;
    }
    .plan-box {
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      padding: 9px 11px;
      font-size: 11.5px;
      color: #0f172a;
    }
    .signature-row {
      margin-top: 26px;
      display: flex;
      justify-content: flex-end;
      page-break-inside: avoid;
    }
    .signature-box {
      width: 260px;
      text-align: center;
      border-top: 1px solid #334155;
      padding-top: 6px;
      font-size: 11px;
    }
    .legal-note {
      margin-top: 18px;
      padding-top: 8px;
      border-top: 1px solid #e2e8f0;
      font-size: 9.3px;
      color: #64748b;
      text-align: justify;
    }
    .no-print-bar {
      position: sticky;
      top: 0;
      background: #0f172a;
      color: #f8fafc;
      padding: 8px 14px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 10px;
      margin-bottom: 12px;
      border-radius: 8px;
    }
    .no-print-bar button {
      background: #0ea5e9;
      color: #031521;
      border: none;
      border-radius: 6px;
      padding: 6px 14px;
      font-weight: 700;
      cursor: pointer;
      font-size: 12px;
    }
    @media print {
      .no-print-bar { display: none !important; }
      .doc { padding: 0; }
    }
  </style>
</head>
<body>
  <div class="doc">
    <div class="no-print-bar">
      <span>Vista lista para imprimir o guardar como PDF</span>
      <button onclick="window.print()">🖨️ Imprimir / Guardar PDF</button>
    </div>

    <header class="header">
      <div>
        <div class="brand-title">TraumaPlan — Informe de Planificación Quirúrgica</div>
        <div class="brand-sub">Región Anatómica: <strong>${escapeHtml(regionName || 'General')}</strong></div>
      </div>
      <div class="meta-right">
        ${institution ? `<div><strong>${escapeHtml(institution)}</strong></div>` : ''}
        ${surgeonName ? `<div>${escapeHtml(surgeonName)}</div>` : ''}
        ${specialty ? `<div>${escapeHtml(specialty)}</div>` : ''}
        <div>Fecha: ${escapeHtml(dateStr)}</div>
      </div>
    </header>

    <section class="patient-card">
      <div class="patient-grid">
        <div class="pf"><span>Paciente</span><strong>${escapeHtml(patient.name || 'No especificado')}</strong></div>
        <div class="pf"><span>Cédula / Historia</span><strong>${escapeHtml(patient.idNumber || '—')}</strong></div>
        <div class="pf"><span>Edad</span><strong>${escapeHtml(patient.age || '—')}</strong></div>
        <div class="pf"><span>Sexo</span><strong>${escapeHtml(patient.sex || 'No especificado')}</strong></div>
        <div class="pf"><span>Lateralidad</span><strong>${escapeHtml(patient.laterality || '—')}</strong></div>
        <div class="pf"><span>Unidad de medida</span><strong>${unit === 'cm' ? 'Centímetros (cm)' : 'Milímetros (mm)'}</strong></div>
      </div>
      ${
        patient.diagnosis
          ? `<div class="dx-row"><strong>Diagnóstico / Clasificación:</strong> ${escapeHtml(patient.diagnosis)}</div>`
          : ''
      }
    </section>

    ${imagesHtml}
    ${measurementsHtml}
    ${implantsHtml}
    ${planHtml}

    <div class="signature-row">
      <div class="signature-box">
        <strong>${escapeHtml(surgeonName || 'Médico Especialista')}</strong><br/>
        <span>${escapeHtml(specialty || 'Ortopedia y Traumatología')}</span>
        ${institution ? `<br/><span class="sub">${escapeHtml(institution)}</span>` : ''}
      </div>
    </div>

    <footer class="legal-note">
      Documento generado localmente con TraumaPlan como herramienta de apoyo geométrico y planificación quirúrgica preoperatoria/postoperatoria 2D. No sustituye el criterio clínico, la evaluación integral del paciente ni la verificación fluoroscópica intraoperatoria.
    </footer>
  </div>
</body>
</html>`;
}

function triggerPrintHtml(html) {
  // 1. Intentar abrir en ventana limpia para imprimir / Guardar como PDF
  const win = window.open('', '_blank', 'width=920,height=780');
  if (win) {
    win.document.open();
    win.document.write(html);
    win.document.close();
    win.focus();
    setTimeout(() => {
      try {
        win.print();
      } catch {
        // El usuario puede pulsar el botón superior en la ventana
      }
    }, 350);
    return true;
  }

  // 2. Respaldo automático con iframe oculto (si el móvil/navegador bloqueó ventanas emergentes)
  const iframe = document.createElement('iframe');
  iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;';
  document.body.appendChild(iframe);
  const doc = iframe.contentWindow?.document;
  if (!doc) {
    iframe.remove();
    return false;
  }
  doc.open();
  doc.write(html);
  doc.close();
  setTimeout(() => {
    try {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
    } finally {
      setTimeout(() => iframe.remove(), 2000);
    }
  }, 350);
  return true;
}

export class ReportGenerator {
  constructor(callbacks = {}) {
    this.onSyncData = callbacks.onSyncData || (() => {});
    this.onStatus = callbacks.onStatus || (() => {});
    this.currentContext = null;

    this._injectStyles();
    this._buildModal();
    this._bindEvents();
  }

  _injectStyles() {
    if (document.getElementById('tp-rep-styles')) return;
    const style = document.createElement('style');
    style.id = 'tp-rep-styles';
    style.textContent = REPORT_MODAL_STYLES;
    document.head.appendChild(style);
  }

  _buildModal() {
    this.overlay = document.createElement('div');
    this.overlay.className = 'tp-rep-overlay hidden';
    this.overlay.setAttribute('role', 'dialog');
    this.overlay.setAttribute('aria-modal', 'true');

    this.overlay.innerHTML = `
      <div class="tp-rep-modal">
        <div class="tp-rep-head">
          <div>
            <h3>Generar Informe Clínico (Imprimir / PDF)</h3>
            <p>Verifique los datos antes de emitir el documento de planificación</p>
          </div>
          <button type="button" class="icon-btn" id="tp-rep-close" aria-label="Cerrar">×</button>
        </div>

        <div class="tp-rep-body">
          <div class="tp-rep-summary-pills" id="tp-rep-pills"></div>

          <div class="tp-rep-box">
            <h4 class="tp-rep-sec-title">1. Datos del Especialista y Centro</h4>
            <div class="tp-rep-grid-3">
              <div class="tp-rep-field">
                <label for="tp-rep-surgeon">Cirujano</label>
                <input type="text" id="tp-rep-surgeon" placeholder="Ej. Dr. Fausto Paniagua" maxlength="80" />
              </div>
              <div class="tp-rep-field">
                <label for="tp-rep-spec">Especialidad</label>
                <input type="text" id="tp-rep-spec" placeholder="Ortopedia y Traumatología" maxlength="80" />
              </div>
              <div class="tp-rep-field">
                <label for="tp-rep-inst">Centro / Clínica</label>
                <input type="text" id="tp-rep-inst" placeholder="Hospital / Clínica" maxlength="90" />
              </div>
            </div>
          </div>

          <div class="tp-rep-box">
            <h4 class="tp-rep-sec-title">2. Datos del Paciente y Diagnóstico</h4>
            <div class="tp-rep-grid-2">
              <div class="tp-rep-field">
                <label for="tp-rep-pname">Paciente</label>
                <input type="text" id="tp-rep-pname" placeholder="Nombre completo" maxlength="90" />
              </div>
              <div class="tp-rep-field">
                <label for="tp-rep-pid">Cédula / Historia · Edad · Sexo</label>
                <input type="text" id="tp-rep-pid" readonly style="opacity:0.85;" />
              </div>
            </div>
            <div class="tp-rep-field">
              <label for="tp-rep-dx">Diagnóstico / Clasificación</label>
              <input type="text" id="tp-rep-dx" placeholder="Ej. Fractura de tibia distal AO 43-C1" maxlength="160" />
            </div>
            <div class="tp-rep-field">
              <label for="tp-rep-plan">Planteamiento y Plan Quirúrgico</label>
              <textarea id="tp-rep-plan" placeholder="Describa abordaje, reducción planificada, secuencia de fijación y consideraciones..." maxlength="1000"></textarea>
            </div>
          </div>

          <div class="tp-rep-box">
            <h4 class="tp-rep-sec-title">3. Contenido del Informe</h4>
            <div class="tp-rep-checks">
              <label class="tp-rep-check"><input type="checkbox" id="tp-rep-inc-pre" checked /> Radiografía Pre-Op</label>
              <label class="tp-rep-check"><input type="checkbox" id="tp-rep-inc-post" checked /> Radiografía Post-Op</label>
              <label class="tp-rep-check"><input type="checkbox" id="tp-rep-inc-meas" checked /> Mediciones / Comparativa</label>
              <label class="tp-rep-check"><input type="checkbox" id="tp-rep-inc-imp" checked /> Implantes y Tornillos</label>
            </div>
          </div>
        </div>

        <div class="tp-rep-foot">
          <span class="tp-prof-hint">En el diálogo de impresión elija "Guardar como PDF" si desea archivarlo.</span>
          <div class="tp-rep-foot-right">
            <button type="button" class="btn btn-ghost btn-sm" id="tp-rep-cancel">Cancelar</button>
            <button type="button" class="btn btn-primary btn-sm" id="tp-rep-print">🖨️ Imprimir / Guardar PDF</button>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(this.overlay);

    this.el = {
      close: this.overlay.querySelector('#tp-rep-close'),
      cancel: this.overlay.querySelector('#tp-rep-cancel'),
      printBtn: this.overlay.querySelector('#tp-rep-print'),
      pills: this.overlay.querySelector('#tp-rep-pills'),
      surgeon: this.overlay.querySelector('#tp-rep-surgeon'),
      spec: this.overlay.querySelector('#tp-rep-spec'),
      inst: this.overlay.querySelector('#tp-rep-inst'),
      pname: this.overlay.querySelector('#tp-rep-pname'),
      pid: this.overlay.querySelector('#tp-rep-pid'),
      dx: this.overlay.querySelector('#tp-rep-dx'),
      plan: this.overlay.querySelector('#tp-rep-plan'),
      incPre: this.overlay.querySelector('#tp-rep-inc-pre'),
      incPost: this.overlay.querySelector('#tp-rep-inc-post'),
      incMeas: this.overlay.querySelector('#tp-rep-inc-meas'),
      incImp: this.overlay.querySelector('#tp-rep-inc-imp')
    };
  }

  _bindEvents() {
    this.el.close.addEventListener('click', () => this.close());
    this.el.cancel.addEventListener('click', () => this.close());
    this.overlay.addEventListener('click', (e) => {
      if (e.target === this.overlay) this.close();
    });

    this.el.printBtn.addEventListener('click', () => this._emitReport());

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.isOpen()) {
        this.close();
      }
    });
  }

  open(context) {
    this.currentContext = context;
    const { patient, settings, regionName, preSnap, postSnap, unit } = context;

    this.el.surgeon.value = settings?.surgeonName || '';
    this.el.spec.value = settings?.specialty || 'Ortopedia y Traumatología';
    this.el.inst.value = settings?.institution || '';

    this.el.pname.value = patient?.name || '';
    this.el.pid.value = [
      patient?.idNumber || 'Sin cédula',
      patient?.age || 'Sin edad',
      patient?.sex || 'Sexo N/E',
      patient?.laterality || ''
    ]
      .filter(Boolean)
      .join(' · ');
    this.el.dx.value = patient?.diagnosis || '';
    this.el.plan.value = patient?.surgicalPlan || '';

    const hasPre = Boolean(preSnap?.renderedPreviewDataUrl || preSnap?.imageDataUrl);
    const hasPost = Boolean(postSnap?.renderedPreviewDataUrl || postSnap?.imageDataUrl);
    const preM = preSnap?.measurements?.length || 0;
    const postM = postSnap?.measurements?.length || 0;
    const impCount = (preSnap?.implantsSummary?.length || 0) + (postSnap?.implantsSummary?.length || 0);

    this.el.incPre.checked = hasPre;
    this.el.incPre.disabled = !hasPre;
    this.el.incPost.checked = hasPost;
    this.el.incPost.disabled = !hasPost;
    this.el.incMeas.checked = preM + postM > 0;
    this.el.incImp.checked = impCount > 0;

    this.el.pills.innerHTML = `
      <span class="tp-rep-pill">Región: ${escapeHtml(regionName || 'General')}</span>
      <span class="tp-rep-pill ${hasPre ? 'ok' : ''}">Pre-Op: ${hasPre ? `${preM} med.` : 'Sin Rx'}</span>
      <span class="tp-rep-pill ${hasPost ? 'ok' : ''}">Post-Op: ${hasPost ? `${postM} med.` : 'Sin Rx'}</span>
      <span class="tp-rep-pill">Implantes: ${impCount}</span>
      <span class="tp-rep-pill">Unidad: ${escapeHtml(unit || 'mm')}</span>
    `;

    this.overlay.classList.remove('hidden');
  }

  close() {
    this.overlay.classList.add('hidden');
  }

  isOpen() {
    return !this.overlay.classList.contains('hidden');
  }

  _emitReport() {
    if (!this.currentContext) return;

    const updatedPatient = {
      ...this.currentContext.patient,
      name: this.el.pname.value.trim(),
      diagnosis: this.el.dx.value.trim(),
      surgicalPlan: this.el.plan.value.trim()
    };

    const updatedSettings = {
      surgeonName: this.el.surgeon.value.trim(),
      specialty: this.el.spec.value.trim() || 'Ortopedia y Traumatología',
      institution: this.el.inst.value.trim()
    };

    this.onSyncData({
      patient: updatedPatient,
      settings: updatedSettings
    });

    const html = buildPrintableHtml(
      {
        ...this.currentContext,
        patient: updatedPatient,
        surgeonName: updatedSettings.surgeonName,
        specialty: updatedSettings.specialty,
        institution: updatedSettings.institution
      },
      {
        includePreImg: this.el.incPre.checked,
        includePostImg: this.el.incPost.checked,
        includeMeasurements: this.el.incMeas.checked,
        includeImplants: this.el.incImp.checked
      }
    );

    const ok = triggerPrintHtml(html);
    this.close();
    this.onStatus(
      ok
        ? 'Informe clínico generado. Seleccione "Guardar como PDF" o imprima directamente.'
        : 'No se pudo abrir la ventana de impresión. Verifique permisos de ventanas emergentes.'
    );
  }
}
