/**
 * TraumaPlan — Gestor de Guardado y Exportación de Estudios (exportManager.js)
 * Panel unificado "Guardar y Exportar Estudio" con soporte para PC, iOS, iPadOS y Android:
 * 1. Exportar Imagen Final PNG:
 *    - Placa Actual Medida (PNG) con ficha del paciente y tabla de mediciones integrada
 *    - Reporte Comparativo Pre/Post (PNG) con ambas placas y tabla de corrección (Δ)
 * 2. Proyecto Editable (.trauma):
 *    - Descargar Estudio Editable (.trauma)
 *    - Abrir Estudio Guardado (.trauma)
 * 3. Reporte Quirúrgico (PDF)
 */

import { buildComparisonRows, formatUnitString } from './patientManager.js';

const EXPORT_STYLES = `
  .tp-exp-overlay {
    position: fixed;
    inset: 0;
    z-index: 1555;
    background: rgba(4, 7, 12, 0.86);
    backdrop-filter: blur(5px);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 14px;
  }

  .tp-exp-overlay.hidden {
    display: none;
  }

  .tp-exp-modal {
    width: min(460px, 100%);
    max-height: 90dvh;
    background: #101725;
    border: 1px solid #2b3c57;
    border-radius: 16px;
    box-shadow: 0 26px 68px rgba(0, 0, 0, 0.82);
    display: flex;
    flex-direction: column;
    overflow: hidden;
    color: #f1f5f9;
  }

  .tp-exp-head {
    padding: 16px 18px 12px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
  }

  .tp-exp-head h3 {
    margin: 0;
    font-size: 17px;
    font-weight: 800;
    color: #c084fc;
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .tp-exp-close {
    border: 1px solid #2c3e58;
    background: #1a2436;
    color: #cbd5e1;
    border-radius: 8px;
    padding: 5px 11px;
    font-size: 12px;
    font-weight: 700;
    cursor: pointer;
    transition: background-color 0.15s ease, color 0.15s ease;
  }

  .tp-exp-close:hover {
    background: #26354f;
    color: #ffffff;
  }

  .tp-exp-body {
    padding: 4px 18px 18px;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }

  .tp-exp-card {
    background: #131c2c;
    border: 1px solid #25344d;
    border-radius: 12px;
    padding: 14px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .tp-exp-sec-title {
    margin: 0;
    font-size: 12px;
    font-weight: 800;
    letter-spacing: 0.45px;
    text-transform: uppercase;
  }

  .tp-exp-sec-title.green { color: #10b981; }
  .tp-exp-sec-title.purple { color: #c084fc; }

  .tp-exp-desc {
    margin: 0;
    font-size: 12.2px;
    line-height: 1.45;
    color: #94a3b8;
  }

  .tp-exp-btn {
    width: 100%;
    border: none;
    border-radius: 10px;
    padding: 12px 14px;
    font-size: 13.5px;
    font-weight: 800;
    color: #ffffff;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    text-align: center;
    transition: filter 0.15s ease, transform 0.08s ease;
  }

  .tp-exp-btn:hover:not(:disabled) {
    filter: brightness(1.08);
  }

  .tp-exp-btn:active:not(:disabled) {
    transform: scale(0.99);
  }

  .tp-exp-btn:disabled {
    opacity: 0.48;
    cursor: not-allowed;
  }

  .tp-exp-btn.emerald { background: #059669; }
  .tp-exp-btn.amber { background: #d97706; }
  .tp-exp-btn.violet { background: #9333ea; }
  .tp-exp-btn.sky { background: #0284c7; }
  .tp-exp-btn.teal { background: #047857; }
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
  return String(text || 'estudio')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/gi, '_')
    .replace(/^_|_$/g, '') || 'estudio';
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

function drawClinicalHeaderAndPatient(ctx, W, meta) {
  const { regionName, phaseTitle, patient, settings, unit } = meta;
  const pad = 28;
  const dateStr = new Date().toLocaleDateString('es-ES');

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

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '600 14px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText(`${regionName || 'Planificación Quirúrgica'}  ·  ${phaseTitle}`, pad, 53);

  const rightLine1 = [settings?.surgeonName, settings?.institution].filter(Boolean).join(' · ') || 'Planificación Local';
  const rightLine2 = `${dateStr}  ·  Unidad: ${unit || 'mm'}`;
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
    p.name ? `Paciente: ${p.name}` : null,
    p.idNumber ? `ID: ${p.idNumber}` : null,
    p.age ? `Edad: ${p.age}` : null,
    p.sex && p.sex !== 'No especificado' ? `Sexo: ${p.sex}` : null,
    p.laterality && p.laterality !== 'N/A' ? `Lado: ${p.laterality}` : null
  ]
    .filter(Boolean)
    .join('   |   ');

  ctx.textAlign = 'left';
  ctx.fillStyle = '#f1f5f9';
  ctx.font = '700 14px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText(truncateText(ctx, line1 || 'Ficha clínica activa', W - pad * 2 - 24), pad + 14, boxY + 22);

  if (p.diagnosis) {
    ctx.fillStyle = '#93c5fd';
    ctx.font = '500 13px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText(truncateText(ctx, `Dx: ${p.diagnosis}`, W - pad * 2 - 24), pad + 14, boxY + 47);
  }

  return boxY + boxH + 14;
}

/* ============================================================
   GENERADOR PNG 1: PLACA ACTUAL MEDIDA + FICHA + TABLA
   ============================================================ */

async function buildSinglePlatePngBlob(ctxData) {
  const { activePhase, preSnap, postSnap, patient, settings, regionName, unit } = ctxData;
  const snap = activePhase === 'postop' ? postSnap : preSnap;
  const imgSrc = snap?.renderedPreviewDataUrl || snap?.imageDataUrl;
  if (!imgSrc) return null;

  const img = await loadImage(imgSrc);
  const meas = Array.isArray(snap.measurements) ? snap.measurements : [];
  const implants = Array.isArray(snap.implantsSummary) ? snap.implantsSummary : [];

  const W = 1360;
  const pad = 28;
  const imgBoxH = 740;
  const rowH = 34;
  const tableH = meas.length > 0 ? 44 + meas.length * rowH + 16 : 0;
  const impH = implants.length > 0 ? 34 + Math.min(implants.length, 6) * 24 + 14 : 0;

  // Calcular altura total
  const tempCanvas = document.createElement('canvas');
  tempCanvas.width = W;
  tempCanvas.height = 200;
  const startY = drawClinicalHeaderAndPatient(tempCanvas.getContext('2d'), W, {
    regionName,
    phaseTitle: activePhase === 'postop' ? 'Posquirúrgico (Post-Op)' : 'Prequirúrgico (Pre-Op)',
    patient,
    settings,
    unit
  });

  const H = startY + imgBoxH + (tableH ? tableH + 16 : 0) + (impH ? impH + 12 : 0) + 42;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#070b13';
  ctx.fillRect(0, 0, W, H);

  let y = drawClinicalHeaderAndPatient(ctx, W, {
    regionName,
    phaseTitle: activePhase === 'postop' ? 'Posquirúrgico (Post-Op)' : 'Prequirúrgico (Pre-Op)',
    patient,
    settings,
    unit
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
    ctx.fillText('PARÁMETRO', col1, y + 19);
    ctx.fillText('MEDIDO', col2, y + 19);
    ctx.fillText('NORMAL', col3, y + 19);
    ctx.fillText('INTERPRETACIÓN / DÉFICIT', col4, y + 19);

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
      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 13px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.fillText(truncateText(ctx, m.customName || m.shortTitle || m.toolId, 385), col1, cy);

      ctx.fillStyle = m.status === 'normal' ? '#34d399' : m.status === 'severe' ? '#f87171' : '#38bdf8';
      ctx.font = '800 13.5px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.fillText(truncateText(ctx, formatUnitString(m.displayValue, unit), 185), col2, cy);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '500 12.5px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.fillText(truncateText(ctx, formatUnitString(m.normalText || '—', unit), 205), col3, cy);

      ctx.fillStyle = '#cbd5e1';
      ctx.fillText(truncateText(ctx, formatUnitString(m.deficitText || '—', unit), W - pad - col4 - 16), col4, cy);
      ry += rowH;
    });

    y += tableH + 12;
  }

  // Resumen de implantes
  if (implants.length > 0) {
    drawRoundedBox(ctx, pad, y, W - pad * 2, impH, 10);
    ctx.fillStyle = '#0f1726';
    ctx.fill();
    ctx.strokeStyle = '#25354f';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fbbf24';
    ctx.font = '800 12px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText('OSTEOSÍNTESIS PLANIFICADA', pad + 16, y + 20);

    let iy = y + 44;
    implants.slice(0, 6).forEach((item) => {
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '600 12.5px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      const txt = `• ${item.title} (${item.view || 'AP'})${item.screwsDetail ? ` — ${item.screwsDetail}` : ''}`;
      ctx.fillText(truncateText(ctx, txt, W - pad * 2 - 32), pad + 16, iy);
      iy += 24;
    });
  }

  // Pie legal discreto
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#64748b';
  ctx.font = '500 11.5px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText('Generado localmente con TraumaPlan · Planificación geométrica 2D de apoyo profesional (uso no diagnóstico).', W / 2, H - 18);

  return canvasToPngBlob(canvas);
}

/* ============================================================
   GENERADOR PNG 2: REPORTE COMPARATIVO PRE-OP / POST-OP
   ============================================================ */

async function buildComparativePngBlob(ctxData) {
  const { preSnap, postSnap, patient, settings, regionName, unit } = ctxData;
  const preSrc = preSnap?.renderedPreviewDataUrl || preSnap?.imageDataUrl || null;
  const postSrc = postSnap?.renderedPreviewDataUrl || postSnap?.imageDataUrl || null;
  if (!preSrc && !postSrc) return null;

  const [preImg, postImg] = await Promise.all([loadImage(preSrc), loadImage(postSrc)]);
  const rows = buildComparisonRows(preSnap, postSnap, unit);

  const W = 1520;
  const pad = 28;
  const gap = 18;
  const colW = (W - pad * 2 - gap) / 2;
  const imgBoxH = 620;
  const rowH = 34;
  const tableH = rows.length > 0 ? 44 + rows.length * rowH + 14 : 68;

  const tempCanvas = document.createElement('canvas');
  tempCanvas.width = W;
  tempCanvas.height = 200;
  const startY = drawClinicalHeaderAndPatient(tempCanvas.getContext('2d'), W, {
    regionName,
    phaseTitle: 'Reporte Comparativo Prequirúrgico vs. Posquirúrgico',
    patient,
    settings,
    unit
  });

  const H = startY + 34 + imgBoxH + 18 + tableH + 42;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#070b13';
  ctx.fillRect(0, 0, W, H);

  let y = drawClinicalHeaderAndPatient(ctx, W, {
    regionName,
    phaseTitle: 'Reporte Comparativo Prequirúrgico vs. Posquirúrgico',
    patient,
    settings,
    unit
  });

  // Paneles Pre-Op (izq) y Post-Op (der)
  const panels = [
    { x: pad, title: 'PREQUIRÚRGICO (PRE-OP)', color: '#fbbf24', img: preImg, empty: 'Sin radiografía Pre-Op cargada' },
    { x: pad + colW + gap, title: 'POSQUIRÚRGICO (POST-OP)', color: '#34d399', img: postImg, empty: 'Sin radiografía Post-Op cargada' }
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
    ctx.fillText('No hay mediciones registradas para tabla comparativa.', W / 2, y + tableH / 2);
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
    ctx.fillText('PARÁMETRO RADIOGRÁFICO', c1, y + 19);
    ctx.fillText('PRE-OP', c2, y + 19);
    ctx.fillText('POST-OP', c3, y + 19);
    ctx.fillText('CORRECCIÓN (Δ)', c4, y + 19);
    ctx.fillText('REFERENCIA NORMAL', c5, y + 19);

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
      ctx.fillText(truncateText(ctx, r.title, 445), c1, cy);

      ctx.fillStyle = '#fbbf24';
      ctx.font = '800 13.5px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.fillText(truncateText(ctx, r.preValue, 210), c2, cy);

      ctx.fillStyle = '#34d399';
      ctx.fillText(truncateText(ctx, r.postValue, 210), c3, cy);

      ctx.fillStyle = '#38bdf8';
      ctx.fillText(truncateText(ctx, r.deltaValue, 185), c4, cy);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '500 12.5px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.fillText(truncateText(ctx, r.normalText, W - pad - c5 - 16), c5, cy);
      ry += rowH;
    });
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#64748b';
  ctx.font = '500 11.5px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText('Generado localmente con TraumaPlan · Reporte comparativo 2D de apoyo profesional.', W / 2, H - 18);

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
          <h3>💾 Guardar y Exportar Estudio</h3>
          <button type="button" class="tp-exp-close" id="tp-exp-close">× Cerrar</button>
        </div>

        <div class="tp-exp-body">
          <!-- Bloque 1: Exportar Imagen Final (PNG) -->
          <div class="tp-exp-card">
            <h4 class="tp-exp-sec-title green">1. Exportar Imagen Final (PNG para PC/Drive)</h4>
            <p class="tp-exp-desc">
              Descarga una imagen con los trazos, ficha del paciente y tablas integradas.
            </p>
            <button type="button" class="tp-exp-btn emerald" id="tp-exp-png-current">
              📷 Descargar Placa Actual Medida (PNG)
            </button>
            <button type="button" class="tp-exp-btn amber" id="tp-exp-png-compare">
              🖼️ Descargar Reporte Comparativo Pre/Post (PNG)
            </button>
          </div>

          <!-- Bloque 2: Proyecto Editable (.trauma) -->
          <div class="tp-exp-card">
            <h4 class="tp-exp-sec-title purple">2. Proyecto Editable (Para Remodelar Después)</h4>
            <p class="tp-exp-desc">
              Guarda este archivo en tu PC, teléfono o Google Drive. Al abrirlo recuperarás las placas Pre y Post con todas las mediciones e implantes editables.
            </p>
            <button type="button" class="tp-exp-btn violet" id="tp-exp-save-trauma">
              💾 Descargar Estudio Editable (.trauma)
            </button>
            <button type="button" class="tp-exp-btn sky" id="tp-exp-open-trauma">
              📁 Abrir Estudio Guardado (.trauma)
            </button>
          </div>

          <!-- Bloque 3: Reporte Quirúrgico PDF -->
          <button type="button" class="tp-exp-btn teal" id="tp-exp-pdf-report">
            📄 Reporte Quirúrgico (PDF)
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(this.overlay);

    this.el = {
      close: this.overlay.querySelector('#tp-exp-close'),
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

  open() {
    const ctx = this.getContext();
    const hasCurrent = Boolean(ctx?.hasCurrentImage);
    const hasAny = Boolean(ctx?.preSnap?.imageDataUrl || ctx?.postSnap?.imageDataUrl);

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
      const res = await saveBlobCrossPlatform(blob, `TraumaPlan_${slug}_Comparativo_${stamp}.png`, 'image/png');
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
      const payload = {
        app: 'TraumaPlan',
        format: 'TraumaPlanEditable',
        formatVersion: 2,
        exportedAt: new Date().toISOString(),
        regionId: ctx.regionId || null,
        regionName: ctx.regionName || '',
        unit: ctx.unit === 'cm' ? 'cm' : 'mm',
        activePhase: ctx.activePhase || 'preop',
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
