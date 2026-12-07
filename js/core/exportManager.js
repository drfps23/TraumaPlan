/**
 * TraumaPlan — Gestor de Guardado y Exportación de Estudios (exportManager.js)
 * Panel unificado "Guardar y Exportar Estudio" con soporte para PC, iOS, iPadOS y Android
 * y exportación bilingüe automática (EN / ES):
 * 1. Exportar Imagen Final PNG:
 *    - Placa Actual Medida (PNG) con ficha del paciente, tabla de mediciones, osteosíntesis y artroplastia
 *    - Reporte Comparativo Pre/Post (PNG) con ambas placas y tabla de corrección (Δ)
 * 2. Proyecto Editable (.trauma):
 *    - Descargar Estudio Editable (.trauma) con Pre-Op, Post-Op, proyecciones, mediciones e implantes
 *    - Abrir Estudio Guardado (.trauma)
 * 3. Reporte Quirúrgico (PDF)
 */

import { buildComparisonRows, formatUnitString } from './patientManager.js';
import { getCurrentLang, translateText } from './i18n.js';

const EXPORT_STYLES = `
  .tp-exp-overlay {
    position: fixed;
    inset: 0;
    z-index: 1555;
    background: rgba(3, 6, 12, 0.85);
    backdrop-filter: blur(6px);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: max(14px, env(safe-area-inset-top)) max(14px, env(safe-area-inset-right)) max(14px, env(safe-area-inset-bottom)) max(14px, env(safe-area-inset-left));
  }

  .tp-exp-overlay.hidden {
    display: none;
  }

  .tp-exp-modal {
    width: min(500px, 100%);
    max-height: 90dvh;
    background: #0f1724;
    border: 1px solid #354c6e;
    border-radius: 16px;
    box-shadow: 0 28px 72px rgba(0, 0, 0, 0.82), 0 0 0 1px rgba(56, 189, 248, 0.08);
    display: flex;
    flex-direction: column;
    overflow: hidden;
    color: #f1f5f9;
    animation: tpExpPop 0.16s ease-out;
  }

  @keyframes tpExpPop {
    from {
      opacity: 0;
      transform: translateY(6px) scale(0.985);
    }
    to {
      opacity: 1;
      transform: translateY(0) scale(1);
    }
  }

  .tp-exp-head {
    padding: 15px 18px 12px;
    background: rgba(11, 17, 28, 0.85);
    border-bottom: 1px solid #22324a;
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 10px;
    flex-shrink: 0;
  }

  .tp-exp-head-titles {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }

  .tp-exp-head h3 {
    margin: 0;
    font-size: 16px;
    font-weight: 800;
    color: #f8fafc;
    display: flex;
    align-items: center;
    gap: 7px;
  }

  .tp-exp-head-sub {
    margin: 0;
    font-size: 11.5px;
    color: #94a3b8;
  }

  .tp-exp-close {
    border: 1px solid #2c3e58;
    background: #172234;
    color: #cbd5e1;
    border-radius: 8px;
    padding: 5px 10px;
    font-size: 12px;
    font-weight: 700;
    cursor: pointer;
    flex-shrink: 0;
    transition: background-color 0.14s ease, border-color 0.14s ease, color 0.14s ease;
  }

  .tp-exp-close:hover {
    background: #23334d;
    border-color: #3f587d;
    color: #ffffff;
  }

  .tp-exp-status-strip {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 6px;
    padding: 9px 18px;
    background: #0b111d;
    border-bottom: 1px solid #1e2c42;
    flex-shrink: 0;
  }

  .tp-exp-pill {
    font-size: 10.5px;
    font-weight: 700;
    padding: 3px 8px;
    border-radius: 999px;
    border: 1px solid #263650;
    background: #131d2e;
    color: #94a3b8;
    white-space: nowrap;
  }

  .tp-exp-pill.ok {
    background: rgba(16, 185, 129, 0.14);
    border-color: rgba(16, 185, 129, 0.42);
    color: #6ee7b7;
  }

  .tp-exp-pill.accent {
    background: rgba(14, 165, 233, 0.14);
    border-color: rgba(56, 189, 248, 0.4);
    color: #7dd3fc;
  }

  .tp-exp-pill.amber {
    background: rgba(245, 158, 11, 0.14);
    border-color: rgba(245, 158, 11, 0.42);
    color: #fcd34d;
  }

  .tp-exp-body {
    padding: 14px 18px 18px;
    overflow-y: auto;
    -webkit-overflow-scrolling: touch;
    overscroll-behavior-y: contain;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .tp-exp-card {
    background: linear-gradient(180deg, rgba(20, 30, 47, 0.92) 0%, rgba(15, 23, 37, 0.96) 100%);
    border: 1px solid #253650;
    border-radius: 12px;
    padding: 13px;
    display: flex;
    flex-direction: column;
    gap: 9px;
  }

  .tp-exp-sec-title {
    margin: 0;
    font-size: 11px;
    font-weight: 800;
    letter-spacing: 0.55px;
    text-transform: uppercase;
  }

  .tp-exp-sec-title.green { color: #34d399; }
  .tp-exp-sec-title.purple { color: #c084fc; }
  .tp-exp-sec-title.sky { color: #38bdf8; }

  .tp-exp-desc {
    margin: 0;
    font-size: 12px;
    line-height: 1.42;
    color: #94a3b8;
  }

  .tp-exp-btn {
    width: 100%;
    border: 1px solid transparent;
    border-radius: 10px;
    padding: 10px 13px;
    font-size: 13px;
    font-weight: 700;
    color: #f8fafc;
    cursor: pointer;
    display: flex;
    align-items: center;
    gap: 11px;
    text-align: left;
    transition: filter 0.15s ease, transform 0.08s ease, border-color 0.15s ease, background-color 0.15s ease;
  }

  .tp-exp-btn:hover:not(:disabled) {
    filter: brightness(1.09);
  }

  .tp-exp-btn:active:not(:disabled) {
    transform: scale(0.99);
  }

  .tp-exp-btn:disabled {
    opacity: 0.42;
    cursor: not-allowed;
  }

  .tp-exp-btn-ico {
    width: 32px;
    height: 32px;
    border-radius: 8px;
    background: rgba(2, 6, 14, 0.28);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 16px;
    flex-shrink: 0;
  }

  .tp-exp-btn-txt {
    display: flex;
    flex-direction: column;
    gap: 1px;
    min-width: 0;
    flex: 1;
  }

  .tp-exp-btn-main {
    font-size: 13px;
    font-weight: 800;
    color: #ffffff;
    line-height: 1.25;
  }

  .tp-exp-btn-sub {
    font-size: 11px;
    font-weight: 500;
    color: rgba(241, 245, 249, 0.8);
    line-height: 1.25;
  }

  .tp-exp-btn.emerald {
    background: linear-gradient(135deg, #059669 0%, #047857 100%);
    border-color: rgba(52, 211, 153, 0.38);
  }

  .tp-exp-btn.amber {
    background: linear-gradient(135deg, #d97706 0%, #b45309 100%);
    border-color: rgba(251, 191, 36, 0.36);
  }

  .tp-exp-btn.violet {
    background: linear-gradient(135deg, #9333ea 0%, #7e22ce 100%);
    border-color: rgba(192, 132, 252, 0.4);
  }

  .tp-exp-btn.sky {
    background: linear-gradient(135deg, #0284c7 0%, #0369a1 100%);
    border-color: rgba(56, 189, 248, 0.42);
  }

  .tp-exp-btn.teal {
    background: linear-gradient(135deg, #0f766e 0%, #115e59 100%);
    border-color: rgba(45, 212, 191, 0.36);
  }

  @media (max-width: 520px) {
    .tp-exp-head {
      padding: 13px 14px 10px;
    }
    .tp-exp-status-strip {
      padding: 8px 14px;
    }
    .tp-exp-body {
      padding: 12px 14px 14px;
      gap: 10px;
    }
    .tp-exp-card {
      padding: 11px;
    }
    .tp-exp-btn {
      padding: 9px 11px;
      gap: 9px;
    }
    .tp-exp-btn-main {
      font-size: 12.5px;
    }
  }
`;

/* ============================================================
   UTILIDADES DE DESCARGA MULTIPLATAFORMA Y DIBUJO PNG
   ============================================================ */

function isMobileOrTablet() {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return (
    /Android|iPhone|iPad|iPod/i.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}

function sanitizeFileSlug(text) {
  return String(text || 'study')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/gi, '_')
    .replace(/^_|_$/g, '') || 'study';
}

function triggerAnchorDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

async function saveBlobCrossPlatform(blob, filename, mimeType) {
  // En teléfonos y tablets (iOS/iPadOS/Android) usar hoja nativa para Guardar en Fotos / Archivos / Drive
  if (isMobileOrTablet() && typeof navigator.share === 'function' && typeof File === 'function') {
    try {
      const file = new File([blob], filename, { type: mimeType || blob.type });
      if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: filename
        });
        return { ok: true, method: 'share' };
      }
    } catch (err) {
      if (err && err.name === 'AbortError') {
        return { ok: false, cancelled: true };
      }
      // Si falla la hoja nativa, caer automáticamente a descarga clásica
    }
  }

  triggerAnchorDownload(blob, filename);
  return { ok: true, method: 'download' };
}

function canvasToPngBlob(canvas) {
  return new Promise((resolve, reject) => {
    if (typeof canvas.toBlob === 'function') {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error('No se pudo generar la imagen PNG.'));
      }, 'image/png');
      return;
    }
    try {
      const dataUrl = canvas.toDataURL('image/png');
      const parts = dataUrl.split(',');
      const bin = atob(parts[1]);
      const arr = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      resolve(new Blob([arr], { type: 'image/png' }));
    } catch (err) {
      reject(err);
    }
  });
}

function loadImage(dataUrl) {
  return new Promise((resolve, reject) => {
    if (!dataUrl) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Error al cargar imagen para exportación.'));
    img.src = dataUrl;
  });
}

function drawRoundedBox(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function truncateText(ctx, text, maxWidth) {
  const str = String(text || '');
  if (ctx.measureText(str).width <= maxWidth) return str;
  let out = str;
  while (out.length > 1 && ctx.measureText(`${out}…`).width > maxWidth) {
    out = out.slice(0, -1);
  }
  return `${out}…`;
}

function drawImageContain(ctx, img, x, y, w, h) {
  ctx.fillStyle = '#05080f';
  ctx.fillRect(x, y, w, h);
  if (!img || !img.width || !img.height) return;
  const scale = Math.min(w / img.width, h / img.height);
  const dw = img.width * scale;
  const dh = img.height * scale;
  const dx = x + (w - dw) / 2;
  const dy = y + (h - dh) / 2;
  ctx.drawImage(img, dx, dy, dw, dh);
}

function trExport(text, isEn) {
  if (!text) return '';
  return isEn ? translateText(String(text), 'en') : String(text);
}

function collectPlannedHardware(snap) {
  const trauma = Array.isArray(snap?.implantsSummary)
    ? snap.implantsSummary.map((item) => ({ ...item, kind: 'trauma' }))
    : [];
  const arthro = Array.isArray(snap?.prosthesesSummary)
    ? snap.prosthesesSummary.map((item) => ({ ...item, kind: 'arthro' }))
    : [];
  return [...trauma, ...arthro];
}

function drawClinicalHeaderAndPatient(ctx, W, meta) {
  const { regionName, phaseTitle, patient, settings, unit, isEn } = meta;
  const pad = 28;
  const dateStr = new Date().toLocaleDateString(isEn ? 'en-US' : 'es-ES');

  // Cabecera superior
  ctx.fillStyle = '#0c1322';
  ctx.fillRect(0, 0, W, 74);
  ctx.fillStyle = '#0ea5e9';
  ctx.fillRect(0, 72, W, 2);

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#38bdf8';
  ctx.font = '800 24px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText('TraumaPlan', pad, 28);

  const regLbl = trExport(regionName || (isEn ? 'Orthopedic Surgical Planning' : 'Planificación Quirúrgica'), isEn);
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '600 14px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText(`${regLbl}  ·  ${phaseTitle}`, pad, 53);

  const rightLine1 =
    [settings?.surgeonName, settings?.institution].filter(Boolean).join(' · ') ||
    (isEn ? 'Local Surgical Planning' : 'Planificación Local');
  const rightLine2 = `${dateStr}  ·  ${isEn ? 'Unit' : 'Unidad'}: ${unit || 'mm'}`;
  ctx.textAlign = 'right';
  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 14px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText(truncateText(ctx, rightLine1, W * 0.45), W - pad, 28);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '500 13px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText(rightLine2, W - pad, 52);

  // Franja de datos del paciente
  const p = patient || {};
  const hasPatient = Boolean(p.name || p.idNumber || p.age || p.diagnosis);
  if (!hasPatient) return 86;

  const boxY = 86;
  const boxH = p.diagnosis ? 68 : 44;
  drawRoundedBox(ctx, pad, boxY, W - pad * 2, boxH, 10);
  ctx.fillStyle = '#111b2d';
  ctx.fill();
  ctx.strokeStyle = '#25354f';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  const line1 = [
    p.name ? `${isEn ? 'Patient' : 'Paciente'}: ${p.name}` : null,
    p.idNumber ? `ID: ${p.idNumber}` : null,
    p.age ? `${isEn ? 'Age' : 'Edad'}: ${p.age}` : null,
    p.sex && p.sex !== 'No especificado' ? `${isEn ? 'Sex' : 'Sexo'}: ${trExport(p.sex, isEn)}` : null,
    p.laterality && p.laterality !== 'N/A' ? `${isEn ? 'Side' : 'Lado'}: ${trExport(p.laterality, isEn)}` : null
  ]
    .filter(Boolean)
    .join('   |   ');

  ctx.textAlign = 'left';
  ctx.fillStyle = '#f1f5f9';
  ctx.font = '700 14px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText(
    truncateText(ctx, line1 || (isEn ? 'Active clinical record' : 'Ficha clínica activa'), W - pad * 2 - 24),
    pad + 14,
    boxY + 22
  );

  if (p.diagnosis) {
    ctx.fillStyle = '#93c5fd';
    ctx.font = '500 13px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText(truncateText(ctx, `Dx: ${p.diagnosis}`, W - pad * 2 - 24), pad + 14, boxY + 47);
  }

  return boxY + boxH + 14;
}

function drawHardwareSummaryBox(ctx, pad, y, W, hardware, isEn) {
  if (!hardware || hardware.length === 0) return y;
  const maxShow = 8;
  const shown = hardware.slice(0, maxShow);
  const extraCount = hardware.length - shown.length;
  const boxH = 38 + shown.length * 24 + (extraCount > 0 ? 22 : 0) + 12;

  drawRoundedBox(ctx, pad, y, W - pad * 2, boxH, 10);
  ctx.fillStyle = '#0f1726';
  ctx.fill();
  ctx.strokeStyle = '#25354f';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  const hasTrauma = hardware.some((h) => h.kind === 'trauma');
  const hasArthro = hardware.some((h) => h.kind === 'arthro');
  const titleText =
    hasTrauma && hasArthro
      ? isEn
        ? 'PLANNED OSTEOSYNTHESIS & ARTHROPLASTY'
        : 'OSTEOSÍNTESIS Y ARTROPLASTIA PLANIFICADA'
      : hasArthro
      ? isEn
        ? 'PLANNED ARTHROPLASTY PRO'
        : 'ARTROPLASTIA PLANIFICADA'
      : isEn
      ? 'PLANNED OSTEOSYNTHESIS'
      : 'OSTEOSÍNTESIS PLANIFICADA';

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fbbf24';
  ctx.font = '800 12px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText(titleText, pad + 16, y + 20);

  let iy = y + 46;
  shown.forEach((item) => {
    const title = trExport(item.title, isEn);
    const view = trExport(item.view || 'AP', isEn);
    const detail = item.screwsDetail ? trExport(item.screwsDetail, isEn) : '';
    const prefix = item.kind === 'arthro' ? '◆' : '•';
    ctx.fillStyle = item.kind === 'arthro' ? '#fde68a' : '#e2e8f0';
    ctx.font = '600 12.5px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    const txt = `${prefix} ${title}${view ? ` (${view})` : ''}${detail ? ` — ${detail}` : ''}`;
    ctx.fillText(truncateText(ctx, txt, W - pad * 2 - 32), pad + 16, iy);
    iy += 24;
  });

  if (extraCount > 0) {
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 11.5px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText(
      isEn ? `+ ${extraCount} additional planned item(s)` : `+ ${extraCount} elemento(s) adicional(es) en el plan`,
      pad + 16,
      iy
    );
  }

  return y + boxH + 12;
}

/* ============================================================
   GENERADOR PNG 1: PLACA ACTUAL MEDIDA + FICHA + TABLA + IMPLANTES/PRÓTESIS
   ============================================================ */

async function buildSinglePlatePngBlob(ctxData) {
  const isEn = getCurrentLang() === 'en';
  const { activePhase, preSnap, postSnap, patient, settings, regionName, unit } = ctxData;
  const snap = activePhase === 'postop' ? postSnap : preSnap;
  const imgSrc = snap?.renderedPreviewDataUrl || snap?.imageDataUrl;
  if (!imgSrc) return null;

  const img = await loadImage(imgSrc);
  const meas = Array.isArray(snap.measurements) ? snap.measurements : [];
  const hardware = collectPlannedHardware(snap);

  const W = 1360;
  const pad = 28;
  const imgBoxH = 740;
  const rowH = 34;
  const tableH = meas.length > 0 ? 44 + meas.length * rowH + 16 : 0;
  const shownHw = Math.min(hardware.length, 8);
  const hwH =
    hardware.length > 0
      ? 38 + shownHw * 24 + (hardware.length > shownHw ? 22 : 0) + 12
      : 0;

  const phaseTitle =
    activePhase === 'postop'
      ? isEn
        ? 'Postoperative (Post-Op)'
        : 'Posquirúrgico (Post-Op)'
      : isEn
      ? 'Preoperative (Pre-Op)'
      : 'Prequirúrgico (Pre-Op)';

  // Calcular altura total exacta
  const tempCanvas = document.createElement('canvas');
  tempCanvas.width = W;
  tempCanvas.height = 200;
  const startY = drawClinicalHeaderAndPatient(tempCanvas.getContext('2d'), W, {
    regionName,
    phaseTitle,
    patient,
    settings,
    unit,
    isEn
  });

  const H = startY + imgBoxH + 16 + (tableH ? tableH + 12 : 0) + (hwH ? hwH + 12 : 0) + 34;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#070b13';
  ctx.fillRect(0, 0, W, H);

  let y = drawClinicalHeaderAndPatient(ctx, W, {
    regionName,
    phaseTitle,
    patient,
    settings,
    unit,
    isEn
  });

  // Marco de imagen radiográfica
  drawRoundedBox(ctx, pad, y, W - pad * 2, imgBoxH, 10);
  ctx.save();
  ctx.clip();
  drawImageContain(ctx, img, pad, y, W - pad * 2, imgBoxH);
  ctx.restore();
  drawRoundedBox(ctx, pad, y, W - pad * 2, imgBoxH, 10);
  ctx.strokeStyle = '#25354f';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  y += imgBoxH + 16;

  // Tabla integrada de mediciones
  if (meas.length > 0) {
    drawRoundedBox(ctx, pad, y, W - pad * 2, tableH, 10);
    ctx.fillStyle = '#0f1726';
    ctx.fill();
    ctx.strokeStyle = '#25354f';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    const col1 = pad + 16;
    const col2 = pad + 420;
    const col3 = pad + 620;
    const col4 = pad + 840;

    ctx.fillStyle = '#172338';
    ctx.fillRect(pad + 1, y + 1, W - pad * 2 - 2, 36);
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 12px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText(isEn ? 'PARAMETER' : 'PARÁMETRO', col1, y + 19);
    ctx.fillText(isEn ? 'MEASURED' : 'MEDIDO', col2, y + 19);
    ctx.fillText(isEn ? 'NORMAL' : 'NORMAL', col3, y + 19);
    ctx.fillText(isEn ? 'INTERPRETATION / DEFICIT' : 'INTERPRETACIÓN / DÉFICIT', col4, y + 19);

    let ry = y + 38;
    meas.forEach((m, idx) => {
      if (idx > 0) {
        ctx.strokeStyle = '#1d2b42';
        ctx.beginPath();
        ctx.moveTo(pad + 10, ry);
        ctx.lineTo(W - pad - 10, ry);
        ctx.stroke();
      }
      const cy = ry + rowH / 2;
      const paramName = m.customName || trExport(m.shortTitle || m.toolId, isEn);
      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 13px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.fillText(truncateText(ctx, paramName, 385), col1, cy);

      ctx.fillStyle = m.status === 'normal' ? '#34d399' : m.status === 'severe' ? '#f87171' : '#38bdf8';
      ctx.font = '800 13.5px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.fillText(truncateText(ctx, formatUnitString(m.displayValue, unit), 185), col2, cy);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '500 12.5px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.fillText(truncateText(ctx, trExport(formatUnitString(m.normalText || '—', unit), isEn), 205), col3, cy);

      ctx.fillStyle = '#cbd5e1';
      ctx.fillText(
        truncateText(ctx, trExport(formatUnitString(m.deficitText || '—', unit), isEn), W - pad - col4 - 16),
        col4,
        cy
      );
      ry += rowH;
    });

    y += tableH + 12;
  }

  // Resumen unificado de Osteosíntesis y Artroplastia Pro
  if (hardware.length > 0) {
    y = drawHardwareSummaryBox(ctx, pad, y, W, hardware, isEn);
  }

  // Pie legal discreto
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#64748b';
  ctx.font = '500 11.5px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText(
    isEn
      ? 'Generated locally with TraumaPlan · 2D geometric planning support tool (non-diagnostic use).'
      : 'Generado localmente con TraumaPlan · Planificación geométrica 2D de apoyo profesional (uso no diagnóstico).',
    W / 2,
    H - 18
  );

  return canvasToPngBlob(canvas);
}

/* ============================================================
   GENERADOR PNG 2: REPORTE COMPARATIVO PRE-OP / POST-OP
   ============================================================ */

async function buildComparativePngBlob(ctxData) {
  const isEn = getCurrentLang() === 'en';
  const { preSnap, postSnap, patient, settings, regionName, unit } = ctxData;
  const preSrc = preSnap?.renderedPreviewDataUrl || preSnap?.imageDataUrl || null;
  const postSrc = postSnap?.renderedPreviewDataUrl || postSnap?.imageDataUrl || null;
  if (!preSrc && !postSrc) return null;

  const [preImg, postImg] = await Promise.all([loadImage(preSrc), loadImage(postSrc)]);
  const rows = buildComparisonRows(preSnap, postSnap, unit);
  const hardware = [
    ...collectPlannedHardware(preSnap),
    ...collectPlannedHardware(postSnap)
  ].filter((item, idx, arr) => arr.findIndex((x) => x.title === item.title && x.kind === item.kind) === idx);

  const W = 1520;
  const pad = 28;
  const gap = 18;
  const colW = (W - pad * 2 - gap) / 2;
  const imgBoxH = 620;
  const rowH = 34;
  const tableH = rows.length > 0 ? 44 + rows.length * rowH + 14 : 68;
  const shownHw = Math.min(hardware.length, 8);
  const hwH =
    hardware.length > 0
      ? 38 + shownHw * 24 + (hardware.length > shownHw ? 22 : 0) + 12
      : 0;

  const phaseTitle = isEn
    ? 'Preoperative vs. Postoperative Comparison Report'
    : 'Reporte Comparativo Prequirúrgico vs. Posquirúrgico';

  const tempCanvas = document.createElement('canvas');
  tempCanvas.width = W;
  tempCanvas.height = 200;
  const startY = drawClinicalHeaderAndPatient(tempCanvas.getContext('2d'), W, {
    regionName,
    phaseTitle,
    patient,
    settings,
    unit,
    isEn
  });

  const H = startY + 34 + imgBoxH + 18 + tableH + (hwH ? hwH + 24 : 0) + 42;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#070b13';
  ctx.fillRect(0, 0, W, H);

  let y = drawClinicalHeaderAndPatient(ctx, W, {
    regionName,
    phaseTitle,
    patient,
    settings,
    unit,
    isEn
  });

  // Paneles Pre-Op (izq) y Post-Op (der)
  const panels = [
    {
      x: pad,
      title: isEn ? 'PREOPERATIVE (PRE-OP)' : 'PREQUIRÚRGICO (PRE-OP)',
      color: '#fbbf24',
      img: preImg,
      empty: isEn ? 'No Pre-Op radiograph loaded' : 'Sin radiografía Pre-Op cargada'
    },
    {
      x: pad + colW + gap,
      title: isEn ? 'POSTOPERATIVE (POST-OP)' : 'POSQUIRÚRGICO (POST-OP)',
      color: '#34d399',
      img: postImg,
      empty: isEn ? 'No Post-Op radiograph loaded' : 'Sin radiografía Post-Op cargada'
    }
  ];

  panels.forEach((p) => {
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = p.color;
    ctx.font = '800 13.5px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText(p.title, p.x + 6, y + 14);

    const boxY = y + 30;
    drawRoundedBox(ctx, p.x, boxY, colW, imgBoxH, 10);
    ctx.save();
    ctx.clip();
    drawImageContain(ctx, p.img, p.x, boxY, colW, imgBoxH);
    if (!p.img) {
      ctx.fillStyle = '#64748b';
      ctx.textAlign = 'center';
      ctx.font = '600 16px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.fillText(p.empty, p.x + colW / 2, boxY + imgBoxH / 2);
    }
    ctx.restore();

    drawRoundedBox(ctx, p.x, boxY, colW, imgBoxH, 10);
    ctx.strokeStyle = '#25354f';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  });

  y += 30 + imgBoxH + 18;

  // Tabla comparativa integrada
  drawRoundedBox(ctx, pad, y, W - pad * 2, tableH, 10);
  ctx.fillStyle = '#0f1726';
  ctx.fill();
  ctx.strokeStyle = '#25354f';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  if (rows.length === 0) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 14px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText(
      isEn
        ? 'No measurements recorded for comparison table.'
        : 'No hay mediciones registradas para tabla comparativa.',
      W / 2,
      y + tableH / 2
    );
  } else {
    const c1 = pad + 18;
    const c2 = pad + 480;
    const c3 = pad + 710;
    const c4 = pad + 940;
    const c5 = pad + 1140;

    ctx.fillStyle = '#172338';
    ctx.fillRect(pad + 1, y + 1, W - pad * 2 - 2, 36);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 12px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText(isEn ? 'RADIOGRAPHIC PARAMETER' : 'PARÁMETRO RADIOGRÁFICO', c1, y + 19);
    ctx.fillText('PRE-OP', c2, y + 19);
    ctx.fillText('POST-OP', c3, y + 19);
    ctx.fillText(isEn ? 'CORRECTION (Δ)' : 'CORRECCIÓN (Δ)', c4, y + 19);
    ctx.fillText(isEn ? 'NORMAL REFERENCE' : 'REFERENCIA NORMAL', c5, y + 19);

    let ry = y + 38;
    rows.forEach((r, idx) => {
      if (idx > 0) {
        ctx.strokeStyle = '#1d2b42';
        ctx.beginPath();
        ctx.moveTo(pad + 10, ry);
        ctx.lineTo(W - pad - 10, ry);
        ctx.stroke();
      }
      const cy = ry + rowH / 2;
      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 13px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.fillText(truncateText(ctx, trExport(r.title, isEn), 445), c1, cy);

      ctx.fillStyle = '#fbbf24';
      ctx.font = '800 13.5px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.fillText(truncateText(ctx, r.preValue, 210), c2, cy);

      ctx.fillStyle = '#34d399';
      ctx.fillText(truncateText(ctx, r.postValue, 210), c3, cy);

      ctx.fillStyle = '#38bdf8';
      ctx.fillText(truncateText(ctx, r.deltaValue, 185), c4, cy);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '500 12.5px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.fillText(truncateText(ctx, trExport(r.normalText, isEn), W - pad - c5 - 16), c5, cy);
      ry += rowH;
    });
  }

  y += tableH + 14;
  if (hardware.length > 0) {
    y = drawHardwareSummaryBox(ctx, pad, y, W, hardware, isEn);
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#64748b';
  ctx.font = '500 11.5px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText(
    isEn
      ? 'Generated locally with TraumaPlan · 2D comparative report for professional surgical planning.'
      : 'Generado localmente con TraumaPlan · Reporte comparativo 2D de apoyo profesional.',
    W / 2,
    H - 18
  );

  return canvasToPngBlob(canvas);
}

/* ============================================================
   CONTROLADOR DEL MODAL "GUARDAR Y EXPORTAR ESTUDIO"
   ============================================================ */

export class ExportManager {
  constructor(callbacks = {}) {
    this.getContext = callbacks.getContext || (() => null);
    this.onOpenTraumaPicker = callbacks.onOpenTraumaPicker || (() => {});
    this.onOpenReportPdf = callbacks.onOpenReportPdf || (() => {});
    this.onStatus = callbacks.onStatus || (() => {});

    this._injectStyles();
    this._buildModal();
    this._bindEvents();
  }

  _injectStyles() {
    if (document.getElementById('tp-exp-styles')) return;
    const style = document.createElement('style');
    style.id = 'tp-exp-styles';
    style.textContent = EXPORT_STYLES;
    document.head.appendChild(style);
  }

  _buildModal() {
    this.overlay = document.createElement('div');
    this.overlay.className = 'tp-exp-overlay hidden';
    this.overlay.setAttribute('role', 'dialog');
    this.overlay.setAttribute('aria-modal', 'true');

    this.overlay.innerHTML = `
      <div class="tp-exp-modal">
        <div class="tp-exp-head">
          <div class="tp-exp-head-titles">
            <h3>💾 Guardar y Exportar Estudio</h3>
            <p class="tp-exp-head-sub">Exportación local sin nube para PC, teléfono y tablet</p>
          </div>
          <button type="button" class="tp-exp-close" id="tp-exp-close">× Cerrar</button>
        </div>

        <div class="tp-exp-status-strip" id="tp-exp-status-strip"></div>

        <div class="tp-exp-body">
          <!-- Bloque 1: Exportar Imagen Final (PNG) -->
          <div class="tp-exp-card">
            <h4 class="tp-exp-sec-title green">1. Imagen Final (PNG)</h4>
            <p class="tp-exp-desc">
              Genera una lámina clínica en alta resolución con trazos, ficha del paciente, mediciones e implantes o prótesis.
            </p>
            <button type="button" class="tp-exp-btn emerald" id="tp-exp-png-current">
              <span class="tp-exp-btn-ico">📷</span>
              <span class="tp-exp-btn-txt">
                <span class="tp-exp-btn-main">Descargar Placa Actual Medida (PNG)</span>
                <span class="tp-exp-btn-sub">Radiografía activa + tabla de ángulos/longitudes + implantes</span>
              </span>
            </button>
            <button type="button" class="tp-exp-btn amber" id="tp-exp-png-compare">
              <span class="tp-exp-btn-ico">🖼️</span>
              <span class="tp-exp-btn-txt">
                <span class="tp-exp-btn-main">Descargar Reporte Comparativo Pre/Post (PNG)</span>
                <span class="tp-exp-btn-sub">Placas Pre-Op y Post-Op lado a lado + tabla de corrección (Δ)</span>
              </span>
            </button>
          </div>

          <!-- Bloque 2: Proyecto Editable (.trauma) -->
          <div class="tp-exp-card">
            <h4 class="tp-exp-sec-title purple">2. Proyecto Editable (.trauma)</h4>
            <p class="tp-exp-desc">
              Guarda el estudio completo para reabrirlo después con placas Pre/Post, proyecciones, mediciones e implantes editables.
            </p>
            <button type="button" class="tp-exp-btn violet" id="tp-exp-save-trauma">
              <span class="tp-exp-btn-ico">💾</span>
              <span class="tp-exp-btn-txt">
                <span class="tp-exp-btn-main">Descargar Estudio Editable (.trauma)</span>
                <span class="tp-exp-btn-sub">Respaldo portátil para PC, teléfono o Google Drive</span>
              </span>
            </button>
            <button type="button" class="tp-exp-btn sky" id="tp-exp-open-trauma">
              <span class="tp-exp-btn-ico">📁</span>
              <span class="tp-exp-btn-txt">
                <span class="tp-exp-btn-main">Abrir Estudio Guardado (.trauma)</span>
                <span class="tp-exp-btn-sub">Carga un archivo .trauma o .json previamente exportado</span>
              </span>
            </button>
          </div>

          <!-- Bloque 3: Reporte Quirúrgico PDF -->
          <div class="tp-exp-card">
            <h4 class="tp-exp-sec-title sky">3. Documento Clínico Imprimible</h4>
            <button type="button" class="tp-exp-btn teal" id="tp-exp-pdf-report">
              <span class="tp-exp-btn-ico">📄</span>
              <span class="tp-exp-btn-txt">
                <span class="tp-exp-btn-main">Reporte Quirúrgico (PDF)</span>
                <span class="tp-exp-btn-sub">Informe clínico completo listo para imprimir o archivar</span>
              </span>
            </button>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(this.overlay);

    this.el = {
      close: this.overlay.querySelector('#tp-exp-close'),
      statusStrip: this.overlay.querySelector('#tp-exp-status-strip'),
      pngCurrent: this.overlay.querySelector('#tp-exp-png-current'),
      pngCompare: this.overlay.querySelector('#tp-exp-png-compare'),
      saveTrauma: this.overlay.querySelector('#tp-exp-save-trauma'),
      openTrauma: this.overlay.querySelector('#tp-exp-open-trauma'),
      pdfReport: this.overlay.querySelector('#tp-exp-pdf-report')
    };
  }

  _bindEvents() {
    this.el.close.addEventListener('click', () => this.close());
    this.overlay.addEventListener('click', (e) => {
      if (e.target === this.overlay) this.close();
    });

    this.el.pngCurrent.addEventListener('click', () => this._handleDownloadCurrentPng());
    this.el.pngCompare.addEventListener('click', () => this._handleDownloadComparePng());
    this.el.saveTrauma.addEventListener('click', () => this._handleDownloadTrauma());

    this.el.openTrauma.addEventListener('click', () => {
      this.close();
      this.onOpenTraumaPicker();
    });

    this.el.pdfReport.addEventListener('click', () => {
      this.close();
      this.onOpenReportPdf();
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.isOpen()) {
        this.close();
      }
    });
  }

  _renderStatusStrip(ctx) {
    if (!this.el.statusStrip) return;
    const hasPre = Boolean(ctx?.preSnap?.imageDataUrl);
    const hasPost = Boolean(ctx?.postSnap?.imageDataUrl);
    const activeSnap = ctx?.activePhase === 'postop' ? ctx?.postSnap : ctx?.preSnap;
    const measCount = Array.isArray(activeSnap?.measurements) ? activeSnap.measurements.length : 0;
    const hwCount = collectPlannedHardware(activeSnap).length;
    const unit = ctx?.unit === 'cm' ? 'cm' : 'mm';

    const pills = [
      `<span class="tp-exp-pill ${hasPre ? 'ok' : ''}">${hasPre ? 'Pre-Op ✓' : 'Pre-Op: Sin Rx'}</span>`,
      `<span class="tp-exp-pill ${hasPost ? 'ok' : ''}">${hasPost ? 'Post-Op ✓' : 'Post-Op: Sin Rx'}</span>`,
      `<span class="tp-exp-pill accent">${measCount} mediciones</span>`,
      hwCount > 0 ? `<span class="tp-exp-pill amber">Implantes / Prótesis: ${hwCount}</span>` : '',
      `<span class="tp-exp-pill">Unidad: ${unit}</span>`
    ].filter(Boolean);

    this.el.statusStrip.innerHTML = pills.join('');
  }

  open() {
    const ctx = this.getContext();
    const hasCurrent = Boolean(ctx?.hasCurrentImage);
    const hasAny = Boolean(ctx?.preSnap?.imageDataUrl || ctx?.postSnap?.imageDataUrl);

    this._renderStatusStrip(ctx);
    this.el.pngCurrent.disabled = !hasCurrent;
    this.el.pngCompare.disabled = !hasAny;
    this.el.saveTrauma.disabled = !hasAny;
    this.overlay.classList.remove('hidden');
  }

  close() {
    this.overlay.classList.add('hidden');
  }

  isOpen() {
    return !this.overlay.classList.contains('hidden');
  }

  async _handleDownloadCurrentPng() {
    const ctx = this.getContext();
    if (!ctx || !ctx.hasCurrentImage) {
      this.onStatus('Cargue una radiografía en la fase actual para exportar su imagen PNG.');
      return;
    }

    this.el.pngCurrent.disabled = true;
    try {
      const blob = await buildSinglePlatePngBlob(ctx);
      if (!blob) {
        this.onStatus('No se pudo generar la imagen PNG de la placa actual.');
        return;
      }
      const slug = sanitizeFileSlug(ctx.patient?.name || ctx.regionName);
      const phase = ctx.activePhase === 'postop' ? 'PostOp' : 'PreOp';
      const stamp = new Date().toISOString().slice(0, 10);
      const res = await saveBlobCrossPlatform(blob, `TraumaPlan_${slug}_${phase}_${stamp}.png`, 'image/png');
      if (res.ok) {
        this.close();
        this.onStatus('Placa actual medida exportada como imagen PNG.');
      }
    } finally {
      this.el.pngCurrent.disabled = false;
    }
  }

  async _handleDownloadComparePng() {
    const ctx = this.getContext();
    if (!ctx || (!ctx.preSnap?.imageDataUrl && !ctx.postSnap?.imageDataUrl)) {
      this.onStatus('Cargue al menos una radiografía Pre-Op o Post-Op para exportar el comparativo.');
      return;
    }

    this.el.pngCompare.disabled = true;
    try {
      const blob = await buildComparativePngBlob(ctx);
      if (!blob) {
        this.onStatus('No se pudo generar el reporte comparativo PNG.');
        return;
      }
      const slug = sanitizeFileSlug(ctx.patient?.name || ctx.regionName);
      const stamp = new Date().toISOString().slice(0, 10);
      const suffix = getCurrentLang() === 'en' ? 'Comparison' : 'Comparativo';
      const res = await saveBlobCrossPlatform(blob, `TraumaPlan_${slug}_${suffix}_${stamp}.png`, 'image/png');
      if (res.ok) {
        this.close();
        this.onStatus('Reporte comparativo Pre/Post exportado como imagen PNG.');
      }
    } finally {
      this.el.pngCompare.disabled = false;
    }
  }

  async _handleDownloadTrauma() {
    const ctx = this.getContext();
    if (!ctx || (!ctx.preSnap?.imageDataUrl && !ctx.postSnap?.imageDataUrl)) {
      this.onStatus('Cargue al menos una radiografía antes de guardar el estudio editable (.trauma).');
      return;
    }

    this.el.saveTrauma.disabled = true;
    try {
      const activeSnap = ctx.activePhase === 'postop' ? ctx.postSnap : ctx.preSnap;
      const payload = {
        app: 'TraumaPlan',
        format: 'TraumaPlanEditable',
        formatVersion: 2,
        exportedAt: new Date().toISOString(),
        regionId: ctx.regionId || null,
        regionName: ctx.regionName || '',
        unit: ctx.unit === 'cm' ? 'cm' : 'mm',
        activePhase: ctx.activePhase || 'preop',
        activeProjection: activeSnap?.activeProjection || 'ap',
        patient: ctx.patient || {},
        phases: {
          preop: ctx.preSnap || null,
          postop: ctx.postSnap || null
        }
      };

      const slug = sanitizeFileSlug(ctx.patient?.name || ctx.regionName);
      const stamp = new Date().toISOString().slice(0, 10);
      const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
      const res = await saveBlobCrossPlatform(blob, `TraumaPlan_${slug}_${stamp}.trauma`, 'application/json');
      if (res.ok) {
        this.close();
        this.onStatus('Estudio editable (.trauma) guardado correctamente.');
      }
    } finally {
      this.el.saveTrauma.disabled = false;
    }
  }
}
