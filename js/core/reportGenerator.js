/**
 * TraumaPlan — Generador de Informe Clínico de Planificación Quirúrgica (reportGenerator.js)
 * Construye un documento clínico imprimible / exportable a PDF con:
 * - Datos del paciente (Nombre, Edad, Cédula, Sexo, Lateralidad, Diagnóstico)
 * - Datos del especialista, especialidad y centro hospitalario
 * - Capturas radiográficas Pre-Op y Post-Op (AP y Lateral si existen) con trazos e implantes
 * - Tabla de mediciones individuales o Comparativa automática Pre-Op vs. Post-Op (Δ)
 * - Inventario unificado de osteosíntesis y artroplastia planificada + planteamiento quirúrgico
 */

import {
  escapeHtml,
  formatUnitString,
  buildComparisonRows
} from './patientManager.js';
import { TRAUMA_LOGO_URL, TRAUMA_LOGO_HD_URL } from './measurementStyle.js';
import { getCurrentLang, translateText } from './i18n.js';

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

  .tp-rep-head-brand {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .tp-rep-head-logo {
    width: 34px;
    height: 34px;
    border-radius: 8px;
    object-fit: cover;
    border: 1px solid rgba(245, 158, 11, 0.45);
    background: #06152a;
    flex-shrink: 0;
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
    -webkit-overflow-scrolling: touch;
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

  .tp-rep-hint {
    font-size: 11px;
    color: #94a3b8;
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

function statusLabel(status, isEn = false) {
  if (status === 'normal') return 'Normal';
  if (status === 'mild') return isEn ? 'Mild deviation' : 'Alteración leve';
  if (status === 'severe') return isEn ? 'Severe deviation' : 'Alteración severa';
  return isEn ? 'Reference' : 'Referencia';
}

function statusCssClass(status) {
  if (status === 'normal') return 'st-normal';
  if (status === 'mild') return 'st-mild';
  if (status === 'severe') return 'st-severe';
  return 'st-info';
}

function normalizeImplantEntry(raw, fallbackKind = '') {
  if (!raw) return null;
  if (typeof raw === 'string') {
    const clean = raw.trim();
    if (!clean) return null;
    return {
      title: clean,
      view: '',
      screwsDetail: '',
      kind: fallbackKind
    };
  }
  if (typeof raw === 'object') {
    const title = String(raw.title || raw.name || raw.label || '').trim();
    if (!title) return null;
    return {
      title,
      view: String(raw.view || '').trim(),
      screwsDetail: String(raw.screwsDetail || '').trim(),
      kind: raw.kind || fallbackKind
    };
  }
  return null;
}

function collectSnapHardware(snap) {
  if (!snap) return [];
  const out = [];
  const seen = new Set();

  const pushList = (list, kind) => {
    if (!Array.isArray(list)) return;
    list.forEach((raw) => {
      const entry = normalizeImplantEntry(raw, kind);
      if (!entry) return;
      const key = `${entry.title}|${entry.view}|${entry.screwsDetail}`;
      if (seen.has(key)) return;
      seen.add(key);
      out.push(entry);
    });
  };

  pushList(snap.implantsSummary, 'Osteosíntesis');
  pushList(snap.prosthesesSummary, 'Artroplastia');
  pushList(snap.arthroplastySummary, 'Artroplastia');
  return out;
}

function collectAllHardware(ctx) {
  const preList = [
    ...collectSnapHardware(ctx.preSnap),
    ...collectSnapHardware(ctx.preLatSnap)
  ];
  const postList = [
    ...collectSnapHardware(ctx.postSnap),
    ...collectSnapHardware(ctx.postLatSnap)
  ];

  // Si hay implantes en Pre-Op (planificación) se muestran como bloque principal;
  // si también hay en Post-Op y son distintos, se etiquetan por fase.
  if (preList.length > 0 && postList.length === 0) return { preList, postList: [] };
  if (preList.length === 0 && postList.length > 0) return { preList: [], postList };
  return { preList, postList };
}

function collectFigures(ctx, opts, isEn = false) {
  const figures = [];
  const unit = ctx.unit || 'mm';

  const addSnapFig = (snap, defaultLabel) => {
    if (!snap) return;
    const src = snap.renderedPreviewDataUrl || snap.imageDataUrl || null;
    if (!src) return;
    const cal = snap.calibrationData?.realMm
      ? ` · ${isEn ? 'Calibrated' : 'Calibrado'} (${formatUnitString(`${snap.calibrationData.realMm} mm`, unit)})`
      : '';
    figures.push({
      src,
      caption: `<strong>${escapeHtml(defaultLabel)}</strong>${escapeHtml(cal)}`
    });
  };

  if (opts.includePreImg) {
    addSnapFig(
      ctx.preSnap,
      isEn
        ? (ctx.preLatSnap ? 'Preoperative (Pre-Op · AP)' : 'Preoperative (Pre-Op)')
        : (ctx.preLatSnap ? 'Prequirúrgico (Pre-Op · AP)' : 'Prequirúrgico (Pre-Op)')
    );
    addSnapFig(ctx.preLatSnap, isEn ? 'Preoperative (Pre-Op · Lateral)' : 'Prequirúrgico (Pre-Op · Lateral)');
  }
  if (opts.includePostImg) {
    addSnapFig(
      ctx.postSnap,
      isEn
        ? (ctx.postLatSnap ? 'Postoperative (Post-Op · AP)' : 'Postoperative (Post-Op)')
        : (ctx.postLatSnap ? 'Posquirúrgico (Post-Op · AP)' : 'Posquirúrgico (Post-Op)')
    );
    addSnapFig(ctx.postLatSnap, isEn ? 'Postoperative (Post-Op · Lateral)' : 'Posquirúrgico (Post-Op · Lateral)');
  }

  return figures;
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

  const lang = getCurrentLang();
  const isEn = lang === 'en';
  const tr = (s) => (isEn ? translateText(s, 'en') : s);

  const dateStr = new Date().toLocaleDateString(isEn ? 'en-US' : 'es-ES', {
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  });

  const figures = collectFigures(ctx, opts, isEn);
  const preMeas = Array.isArray(preSnap?.measurements) ? preSnap.measurements : [];
  const postMeas = Array.isArray(postSnap?.measurements) ? postSnap.measurements : [];
  const hasBothMeas = preMeas.length > 0 && postMeas.length > 0;

  // Bloque de imágenes radiográficas
  let imagesHtml = '';
  if (figures.length > 0) {
    const gridClass = figures.length >= 2 ? 'img-grid-2' : 'img-grid-1';
    imagesHtml = `
      <section class="sec">
        <h3>${isEn ? 'Radiographic Record & Surgical Planning' : 'Registro Radiográfico y Planificación'}</h3>
        <div class="${gridClass}">
          ${figures
            .map(
              (f) => `
            <figure class="rx-fig">
              <img src="${f.src}" alt="${isEn ? 'Surgical planning radiograph' : 'Radiografía de planificación quirúrgica'}" />
              <figcaption>${f.caption}</figcaption>
            </figure>
          `
            )
            .join('')}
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
          <h3>${isEn ? `Preoperative vs. Postoperative Radiographic Comparison (${escapeHtml(unit)})` : `Comparativa Radiográfica Prequirúrgica vs. Posquirúrgica (${escapeHtml(unit)})`}</h3>
          <table>
            <thead>
              <tr>
                <th>${isEn ? 'Parameter' : 'Parámetro'}</th>
                <th>Pre-Op</th>
                <th>Post-Op</th>
                <th>${isEn ? 'Correction (Δ)' : 'Corrección (Δ)'}</th>
                <th>${isEn ? 'Normal Reference' : 'Referencia Normal'}</th>
              </tr>
            </thead>
            <tbody>
              ${rows
                .map(
                  (r) => `
                <tr>
                  <td>
                    <strong>${escapeHtml(tr(r.title))}</strong>
                    ${r.subtitle ? `<div class="sub">${escapeHtml(tr(r.subtitle))}</div>` : ''}
                  </td>
                  <td class="num">${escapeHtml(r.preValue)}</td>
                  <td class="num"><strong>${escapeHtml(r.postValue)}</strong></td>
                  <td class="num delta">${escapeHtml(r.deltaValue)}</td>
                  <td>${escapeHtml(tr(r.normalText))}</td>
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>
        </section>
      `;
    } else if (preMeas.length > 0 || postMeas.length > 0) {
      const phaseTitle = preMeas.length > 0
        ? (isEn ? 'Preoperative Measurements' : 'Mediciones Prequirúrgicas')
        : (isEn ? 'Postoperative Measurements' : 'Mediciones Posquirúrgicas');
      const list = preMeas.length > 0 ? preMeas : postMeas;
      measurementsHtml = `
        <section class="sec">
          <h3>${phaseTitle} (${escapeHtml(unit)})</h3>
          <table>
            <thead>
              <tr>
                <th>${isEn ? 'Parameter' : 'Parámetro'}</th>
                <th>${isEn ? 'Measured Value' : 'Valor Medido'}</th>
                <th>${isEn ? 'Normal Range' : 'Valor Normal'}</th>
                <th>${isEn ? 'Reference / Deviation' : 'Interpretación / Déficit'}</th>
              </tr>
            </thead>
            <tbody>
              ${list
                .map(
                  (m) => `
                <tr>
                  <td>
                    <strong>${escapeHtml(tr(m.customName || m.shortTitle || m.toolId))}</strong>
                    ${m.fullName && m.fullName !== (m.customName || m.shortTitle) ? `<div class="sub">${escapeHtml(tr(m.fullName))}</div>` : ''}
                  </td>
                  <td class="num"><strong>${escapeHtml(formatUnitString(m.displayValue, unit))}</strong></td>
                  <td>${escapeHtml(tr(formatUnitString(m.normalText || '—', unit)))}</td>
                  <td>
                    <span class="badge ${statusCssClass(m.status)}">${statusLabel(m.status, isEn)}</span>
                    <span class="deficit">${escapeHtml(tr(formatUnitString(m.deficitText || '', unit)))}</span>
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

  // Bloque de Implantes (Osteosíntesis + Artroplastia)
  let implantsHtml = '';
  if (opts.includeImplants) {
    const { preList, postList } = collectAllHardware(ctx);
    const renderItems = (items) =>
      items
        .map(
          (item) => `
        <li>
          ${item.kind ? `<span class="kind-tag">${escapeHtml(tr(item.kind))}</span>` : ''}
          <strong>${escapeHtml(tr(item.title))}</strong>${item.view ? ` <span class="sub">(${escapeHtml(tr(item.view))})</span>` : ''}
          ${item.screwsDetail ? `<div class="screws-line">${isEn ? 'Screws / Locks:' : 'Tornillos / Bloqueos:'} ${escapeHtml(tr(item.screwsDetail))}</div>` : ''}
        </li>
      `
        )
        .join('');

    if (preList.length > 0 || postList.length > 0) {
      const hasBothPhases = preList.length > 0 && postList.length > 0;
      implantsHtml = `
        <section class="sec">
          <h3>${isEn ? 'Planned Implants, Osteosynthesis & Arthroplasty' : 'Implantes, Osteosíntesis y Artroplastia Planificada'}</h3>
          ${
            preList.length > 0
              ? `${hasBothPhases ? `<div class="phase-sub">${isEn ? 'Preoperative Planning (Pre-Op)' : 'Planificación Prequirúrgica (Pre-Op)'}</div>` : ''}<ul class="imp-list">${renderItems(preList)}</ul>`
              : ''
          }
          ${
            postList.length > 0
              ? `${hasBothPhases ? `<div class="phase-sub">${isEn ? 'Postoperative Review (Post-Op)' : 'Control Posquirúrgico (Post-Op)'}</div>` : ''}<ul class="imp-list">${renderItems(postList)}</ul>`
              : ''
          }
        </section>
      `;
    }
  }

  // Bloque de Planteamiento Quirúrgico
  const planText = (patient.surgicalPlan || '').trim();
  const planHtml = planText
    ? `
      <section class="sec">
        <h3>${isEn ? 'Surgical Plan & Strategy' : 'Planteamiento y Plan Quirúrgico'}</h3>
        <div class="plan-box">${escapeHtml(planText).replace(/\n/g, '<br/>')}</div>
      </section>
    `
    : '';

  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${isEn ? 'Clinical Report' : 'Informe Clínico'} — TraumaPlan${patient.name ? ` — ${escapeHtml(patient.name)}` : ''}</title>
  <style>
    @page { size: A4; margin: 13mm; }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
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
      padding: 8px;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 14px;
      padding-bottom: 10px;
      border-bottom: 2px solid #0284c7;
      margin-bottom: 12px;
    }
    .brand-wrap {
      display: flex;
      align-items: center;
      gap: 11px;
    }
    .brand-logo {
      width: 50px;
      height: 50px;
      border-radius: 10px;
      object-fit: cover;
      flex-shrink: 0;
      border: 1px solid #cbd5e1;
      background: #06152a;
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
      break-inside: avoid;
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
    .phase-sub {
      font-size: 10.5px;
      font-weight: 700;
      color: #334155;
      margin: 6px 0 4px;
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
    .img-grid-1 .rx-fig img {
      max-height: 360px;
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
    .kind-tag {
      display: inline-block;
      padding: 1px 5px;
      border-radius: 4px;
      background: #e0f2fe;
      color: #0369a1;
      font-size: 9.5px;
      font-weight: 700;
      margin-right: 4px;
      vertical-align: baseline;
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
      break-inside: avoid;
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
      z-index: 10;
      background: #0f172a;
      color: #f8fafc;
      padding: 10px 14px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 10px;
      margin-bottom: 12px;
      border-radius: 8px;
      flex-wrap: wrap;
    }
    .no-print-bar button {
      background: #0ea5e9;
      color: #031521;
      border: none;
      border-radius: 6px;
      padding: 8px 14px;
      font-weight: 800;
      cursor: pointer;
      font-size: 12.5px;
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
      <span>${isEn ? 'Report ready — choose "Save as PDF" in the print dialog' : 'Informe listo — elija "Guardar como PDF" en el diálogo de impresión'}</span>
      <button onclick="window.print()">${isEn ? '🖨️ Print / Save PDF' : '🖨️ Imprimir / Guardar PDF'}</button>
    </div>

    <header class="header">
      <div class="brand-wrap">
        <img class="brand-logo" src="${escapeHtml(TRAUMA_LOGO_HD_URL)}" alt="TraumaPlan" onerror="this.style.display='none'" />
        <div>
          <div class="brand-title">${isEn ? 'TraumaPlan — Surgical Planning Report' : 'TraumaPlan — Informe de Planificación Quirúrgica'}</div>
          <div class="brand-sub">${isEn ? 'Anatomical Region:' : 'Región Anatómica:'} <strong>${escapeHtml(tr(regionName || 'General'))}</strong></div>
        </div>
      </div>
      <div class="meta-right">
        ${institution ? `<div><strong>${escapeHtml(institution)}</strong></div>` : ''}
        ${surgeonName ? `<div>${escapeHtml(surgeonName)}</div>` : ''}
        ${specialty ? `<div>${escapeHtml(tr(specialty))}</div>` : ''}
        <div>${isEn ? 'Date:' : 'Fecha:'} ${escapeHtml(dateStr)}</div>
      </div>
    </header>

    <section class="patient-card">
      <div class="patient-grid">
        <div class="pf"><span>${isEn ? 'Patient' : 'Paciente'}</span><strong>${escapeHtml(patient.name || (isEn ? 'Not specified' : 'No especificado'))}</strong></div>
        <div class="pf"><span>${isEn ? 'ID / Record' : 'Cédula / Historia'}</span><strong>${escapeHtml(patient.idNumber || '—')}</strong></div>
        <div class="pf"><span>${isEn ? 'Age' : 'Edad'}</span><strong>${escapeHtml(patient.age || '—')}</strong></div>
        <div class="pf"><span>${isEn ? 'Sex' : 'Sexo'}</span><strong>${escapeHtml(tr(patient.sex || 'No especificado'))}</strong></div>
        <div class="pf"><span>${isEn ? 'Laterality' : 'Lateralidad'}</span><strong>${escapeHtml(tr(patient.laterality || '—'))}</strong></div>
        <div class="pf"><span>${isEn ? 'Measurement Unit' : 'Unidad de medida'}</span><strong>${unit === 'cm' ? (isEn ? 'Centimeters (cm)' : 'Centímetros (cm)') : (isEn ? 'Millimeters (mm)' : 'Milímetros (mm)')}</strong></div>
      </div>
      ${
        patient.diagnosis
          ? `<div class="dx-row"><strong>${isEn ? 'Clinical Reference / Reason:' : 'Referencia Clínica / Motivo:'}</strong> ${escapeHtml(patient.diagnosis)}</div>`
          : ''
      }
    </section>

    ${imagesHtml}
    ${measurementsHtml}
    ${implantsHtml}
    ${planHtml}

    <div class="signature-row">
      <div class="signature-box">
        <strong>${escapeHtml(surgeonName || (isEn ? 'Attending Specialist' : 'Médico Especialista'))}</strong><br/>
        <span>${escapeHtml(tr(specialty || 'Ortopedia y Traumatología'))}</span>
        ${institution ? `<br/><span class="sub">${escapeHtml(institution)}</span>` : ''}
      </div>
    </div>

    <footer class="legal-note">
      ${isEn
        ? 'Document generated locally with TraumaPlan as a 2D geometric support and preoperative/postoperative surgical planning tool. It does not replace clinical judgment, comprehensive patient evaluation, or intraoperative fluoroscopic verification.'
        : 'Documento generado localmente con TraumaPlan como herramienta de apoyo geométrico y planificación quirúrgica preoperatoria/postoperatoria 2D. No sustituye el criterio clínico, la evaluación integral del paciente ni la verificación fluoroscópica intraoperatoria.'}
    </footer>
  </div>
</body>
</html>`;
}

function waitForImagesAndPrint(targetWin, onAfterPrint = null) {
  const doc = targetWin?.document;
  if (!doc) return;

  let fired = false;
  const doPrint = () => {
    if (fired) return;
    fired = true;
    try {
      targetWin.focus();
      targetWin.print();
    } catch (_) {
      // El usuario puede pulsar el botón superior en la vista previa
    } finally {
      if (typeof onAfterPrint === 'function') {
        setTimeout(onAfterPrint, 2200);
      }
    }
  };

  const imgs = Array.from(doc.images || []);
  if (imgs.length === 0) {
    setTimeout(doPrint, 180);
    return;
  }

  let pending = imgs.length;
  const checkDone = () => {
    pending -= 1;
    if (pending <= 0) setTimeout(doPrint, 120);
  };

  imgs.forEach((img) => {
    if (img.complete && img.naturalWidth > 0) {
      checkDone();
    } else {
      img.addEventListener('load', checkDone, { once: true });
      img.addEventListener('error', checkDone, { once: true });
    }
  });

  // Respaldo de seguridad por si alguna imagen tarda demasiado
  setTimeout(doPrint, 1100);
}

function triggerPrintHtml(html) {
  // 1. Intentar abrir en ventana limpia para imprimir / Guardar como PDF
  const win = window.open('', '_blank', 'width=940,height=800');
  if (win) {
    win.document.open();
    win.document.write(html);
    win.document.close();
    waitForImagesAndPrint(win);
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
  waitForImagesAndPrint(iframe.contentWindow, () => iframe.remove());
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
          <div class="tp-rep-head-brand">
            <img class="tp-rep-head-logo" src="${escapeHtml(TRAUMA_LOGO_URL)}" alt="TraumaPlan" onerror="this.style.display='none'" />
            <div>
              <h3>Generar Informe Clínico (Imprimir / PDF)</h3>
              <p>Verifique los datos antes de emitir el documento de planificación</p>
            </div>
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
            <h4 class="tp-rep-sec-title">2. Datos del Paciente y Referencia Clínica</h4>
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
              <label for="tp-rep-dx">Referencia Clínica / Motivo</label>
              <input type="text" id="tp-rep-dx" placeholder="Ej. Fractura de tibia distal izquierda · Planificación preoperatoria" maxlength="160" />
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
              <label class="tp-rep-check"><input type="checkbox" id="tp-rep-inc-imp" checked /> Implantes y Prótesis</label>
            </div>
          </div>
        </div>

        <div class="tp-rep-foot">
          <span class="tp-rep-hint">En el diálogo de impresión elija "Guardar como PDF" si desea archivarlo.</span>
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
    const { patient, settings, regionName, preSnap, postSnap, preLatSnap, postLatSnap, unit } = context;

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

    const hasPre = Boolean(
      preSnap?.renderedPreviewDataUrl || preSnap?.imageDataUrl ||
      preLatSnap?.renderedPreviewDataUrl || preLatSnap?.imageDataUrl
    );
    const hasPost = Boolean(
      postSnap?.renderedPreviewDataUrl || postSnap?.imageDataUrl ||
      postLatSnap?.renderedPreviewDataUrl || postLatSnap?.imageDataUrl
    );
    const preM = preSnap?.measurements?.length || 0;
    const postM = postSnap?.measurements?.length || 0;
    const { preList, postList } = collectAllHardware(context);
    const impCount = preList.length + postList.length;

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
      <span class="tp-rep-pill ${impCount > 0 ? 'ok' : ''}">Implantes / Prótesis: ${impCount}</span>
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
