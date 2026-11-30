/**
 * TraumaPlan Pro — Primitivas Quirúrgicas Compartidas (prosthesisPrimitives.js)
 * Dibuja tornillos ortopédicos reales (cabeza asentada, núcleo, roscas helicoidales
 * y punta cónica autorroscante) y utilidades de color/nodos para Artroplastia Pro.
 */

export function hexToRgba(hex, alpha = 0.16) {
  const clean = String(hex || '#38bdf8').replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean.split('').map((c) => c + c).join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return `rgba(56, 189, 248, ${alpha})`;
  return `rgba(${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}, ${alpha})`;
}

export function drawHandleNode(ctx, x, y, stroke, fill = '#0f172a', r = 6) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

/**
 * Dibuja un tornillo ortopédico real desde la cabeza (x1, y1) hasta la punta (x2, y2).
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} x1 Coordenada X de la cabeza (asentada en el implante)
 * @param {number} y1 Coordenada Y de la cabeza
 * @param {number} x2 Coordenada X de la punta
 * @param {number} y2 Coordenada Y de la punta
 * @param {number} outerDiaPx Diámetro externo del tornillo en píxeles de pantalla
 * @param {object} opts { stroke, fill, lineWidth, partialThread }
 */
export function drawSurgicalScrew(ctx, x1, y1, x2, y2, outerDiaPx, opts = {}) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 6) return;

  const stroke = opts.stroke || '#38bdf8';
  const fill = opts.fill || hexToRgba(stroke, 0.24);
  const lw = Math.max(1.0, (opts.lineWidth || 1.6) * 0.72);
  const partialThread = Boolean(opts.partialThread);

  // Mantener silueta legible incluso con zoom alejado, respetando escala real al acercar
  const rOut = Math.max(2.3, Math.min(len * 0.16, outerDiaPx / 2));
  const rCore = rOut * 0.56;
  const rHead = rOut * 1.42;
  const headLen = Math.min(len * 0.18, Math.max(3.6, rOut * 1.35));
  const tipLen = Math.min(len * 0.18, Math.max(4.0, rOut * 1.55));
  const bodyEnd = Math.max(headLen + 2, len - tipLen);
  const threadStart = partialThread
    ? headLen + (bodyEnd - headLen) * 0.32
    : headLen + Math.max(1.5, rOut * 0.45);
  const pitch = Math.max(2.5, rOut * 0.92);

  ctx.save();
  ctx.translate(x1, y1);
  ctx.rotate(Math.atan2(dy, dx));
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // 1. Cabeza hemisférica / cónica de bajo perfil asentada en el orificio
  ctx.beginPath();
  ctx.moveTo(0, -rHead);
  ctx.quadraticCurveTo(-headLen * 0.42, 0, 0, rHead);
  ctx.lineTo(headLen, rCore);
  ctx.lineTo(headLen, -rCore);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.stroke();

  // Ranura hexagonal en la cabeza
  ctx.beginPath();
  ctx.moveTo(-headLen * 0.18, -rCore * 0.55);
  ctx.lineTo(headLen * 0.45, -rCore * 0.55);
  ctx.moveTo(-headLen * 0.18, rCore * 0.55);
  ctx.lineTo(headLen * 0.45, rCore * 0.55);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = Math.max(0.8, lw * 0.65);
  ctx.stroke();

  // 2. Contorno continuo del vástago con dientes de rosca y punta cónica
  ctx.beginPath();
  ctx.moveTo(headLen, -rCore);
  if (threadStart > headLen) {
    ctx.lineTo(threadStart, -rCore);
  }

  // Perfil superior de roscas (dientes en sierra ortopédica)
  let x = threadStart;
  while (x + pitch <= bodyEnd) {
    ctx.lineTo(x + pitch * 0.35, -rOut);
    ctx.lineTo(x + pitch * 0.82, -rCore);
    x += pitch;
  }

  // Punta cónica autorroscante
  ctx.lineTo(bodyEnd, -rCore * 0.9);
  ctx.lineTo(len, 0);
  ctx.lineTo(bodyEnd, rCore * 0.9);

  // Perfil inferior de roscas (de punta hacia cabeza)
  while (x - pitch >= threadStart - 0.1) {
    const prev = x - pitch;
    ctx.lineTo(prev + pitch * 0.82, rCore);
    ctx.lineTo(prev + pitch * 0.35, rOut);
    x = prev;
  }

  ctx.lineTo(threadStart, rCore);
  ctx.lineTo(headLen, rCore);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.stroke();

  // 3. Líneas helicoidales transversales sobre la zona roscada (efecto tornillo real)
  ctx.beginPath();
  for (let tx = threadStart + pitch * 0.35; tx < bodyEnd - pitch * 0.3; tx += pitch) {
    ctx.moveTo(tx, -rOut * 0.92);
    ctx.lineTo(tx + pitch * 0.45, rOut * 0.92);
  }
  ctx.strokeStyle = stroke;
  ctx.globalAlpha *= 0.65;
  ctx.lineWidth = Math.max(0.75, lw * 0.55);
  ctx.stroke();

  ctx.restore();
}
