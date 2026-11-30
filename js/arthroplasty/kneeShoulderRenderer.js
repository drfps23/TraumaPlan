/**
 * TraumaPlan Pro — Catálogo y Renderizador de Rodilla y Hombro (kneeShoulderRenderer.js)
 * Plantillas paramétricas genéricas en milímetros para:
 * - Prótesis Total de Rodilla (PTR) en proyección AP y Lateral (valgo 5°–7°, pendiente tibial 0°–7°)
 * - Hemiartroplastia de Hombro (cabeza + vástago anatómico)
 * - Prótesis Total Anatómica de Hombro (cabeza + vástago + glenoide con quilla)
 * - Prótesis Inversa de Hombro — RSA (glenosfera + metaglena + inserto 135°/145°/155° + vástago)
 */

const FALLBACK_PX_PER_MM = 4.0;

export const KNEE_SHOULDER_SYSTEMS = {
  knee_tka: {
    id: 'knee_tka',
    joint: 'knee',
    name: 'Prótesis Total de Rodilla (PTR)',
    shortName: 'PTR Rodilla',
    category: 'Artroplastia Total de Rodilla (AP / Lateral)',
    sizeOptions: [1, 2, 3, 4, 5, 6, 7],
    polyOptionsMm: [9, 10, 12, 14, 16],
    valgusOptionsDeg: [5, 6, 7],
    slopeOptionsDeg: [0, 3, 5, 7],
    defaults: {
      size: 4,
      viewMode: 'ap', // 'ap' | 'lat'
      polyMm: 10,
      valgusCutDeg: 6,
      tibialSlopeDeg: 3,
      hasRevisionStem: false,
      showGuides: true
    }
  },
  shoulder_hemi: {
    id: 'shoulder_hemi',
    joint: 'shoulder',
    name: 'Hemiartroplastia de Hombro',
    shortName: 'Hemi Hombro',
    category: 'Hemiartroplastia Humeral Anatómica',
    headOptionsMm: [40, 42, 44, 46, 48, 50, 52, 54],
    stemSizes: [6, 8, 10, 12, 14], // Diámetro distal mm
    defaults: {
      headMm: 46,
      stemSize: 10,
      stemLengthMm: 115,
      neckShaftDeg: 135,
      showGuides: true
    }
  },
  shoulder_tsa: {
    id: 'shoulder_tsa',
    joint: 'shoulder',
    name: 'Prótesis Total Anatómica de Hombro',
    shortName: 'Total Hombro',
    category: 'Artroplastia Total Anatómica (Humeral + Glenoide)',
    headOptionsMm: [40, 42, 44, 46, 48, 50, 52, 54],
    stemSizes: [6, 8, 10, 12, 14],
    defaults: {
      headMm: 46,
      stemSize: 10,
      stemLengthMm: 115,
      neckShaftDeg: 135,
      showGuides: true
    }
  },
  shoulder_rsa: {
    id: 'shoulder_rsa',
    joint: 'shoulder',
    name: 'Prótesis Inversa de Hombro (RSA)',
    shortName: 'Inversa Hombro',
    category: 'Artroplastia Reversa (Glenosfera + Metaglena)',
    glenoOptionsMm: [36, 38, 40, 42],
    stemSizes: [6, 8, 10, 12, 14],
    rsaAngleOptionsDeg: [135, 145, 155],
    defaults: {
      headMm: 38, // Diámetro glenosfera
      stemSize: 10,
      stemLengthMm: 115,
      neckShaftDeg: 145,
      showGuides: true
    }
  }
};

export const KNEE_SHOULDER_LIST = Object.values(KNEE_SHOULDER_SYSTEMS);

function getScreenTransform(engine, calibration, item) {
  const o = engine.imageToScreen(item.x, item.y);
  const ux = engine.imageToScreen(item.x + 1, item.y);
  const screenPxPerImgPx = Math.hypot(ux.x - o.x, ux.y - o.y) || 1;
  const imgRotRad = Math.atan2(ux.y - o.y, ux.x - o.x);
  const imgPxPerMm = calibration?.isCalibrated() ? calibration.pixelsPerMm : FALLBACK_PX_PER_MM;

  return {
    origin: o,
    pxPerMm: imgPxPerMm * screenPxPerImgPx * (item.sizeScale || 1.0),
    totalAngleRad: (item.angleRad || 0) + imgRotRad,
    flip: item.flipped === -1 ? -1 : 1
  };
}

function getKneeDimsMm(item) {
  const sz = Number(item.size || 4);
  return {
    femMlMm: 56 + (sz - 1) * 4,
    femApMm: 52 + (sz - 1) * 3.5,
    femHeightMm: 46 + (sz - 1) * 3,
    tibMlMm: 60 + (sz - 1) * 4,
    tibApMm: 40 + (sz - 1) * 2.8,
    polyMm: Number(item.polyMm || 10),
    trayMm: 4.5,
    keelMm: item.hasRevisionStem ? 95 : 36,
    valgusDeg: Number(item.valgusCutDeg ?? 6),
    slopeDeg: Number(item.tibialSlopeDeg ?? 3)
  };
}

export function getKneeShoulderLocalBoundsMm(item) {
  if (item.type === 'knee_tka') {
    const d = getKneeDimsMm(item);
    const halfW = (item.viewMode === 'lat' ? d.femApMm : d.tibMlMm) * 0.56;
    const topY = -(d.femHeightMm + (item.hasRevisionStem ? 55 : 14));
    const botY = d.polyMm + d.trayMm + d.keelMm + 10;
    return {
      minX: -halfW,
      maxX: halfW,
      minY: topY,
      maxY: botY,
      handleLocalPt: { x: 0, y: botY + 18 }
    };
  }

  const headR = Number(item.headMm || 44) / 2;
  const stemLen = Number(item.stemLengthMm || 115);
  return {
    minX: -headR - 36,
    maxX: headR + 26,
    minY: -headR - 14,
    maxY: stemLen + 26,
    handleLocalPt: { x: -20, y: stemLen + 36 }
  };
}

export function describeKneeShoulderProsthesis(item) {
  const spec = KNEE_SHOULDER_SYSTEMS[item.type];
  if (!spec) return 'Prótesis';
  const side = item.flipped === -1 ? 'Izquierda' : 'Derecha';

  if (item.type === 'knee_tka') {
    const mode = item.viewMode === 'lat' ? 'Lateral' : 'AP';
    const extra = item.hasRevisionStem ? ' · Vástago revisión' : '';
    return `${spec.name} (${side}, ${mode}) · Talla ${item.size || 4} · PE ${item.polyMm || 10} mm · Valgo ${item.valgusCutDeg ?? 6}° / Pendiente ${item.tibialSlopeDeg ?? 3}°${extra}`;
  }
  if (item.type === 'shoulder_rsa') {
    return `${spec.name} (${side}) · Glenosfera Ø${item.headMm || 38} mm · Vástago Ø${item.stemSize || 10} mm (${item.neckShaftDeg || 145}°)`;
  }
  return `${spec.name} (${side}) · Cabeza Ø${item.headMm || 46} mm · Vástago Ø${item.stemSize || 10} mm (${item.neckShaftDeg || 135}°)`;
}

/* ============================================================
   RENDERIZADO DE RODILLA (PTR AP Y LATERAL)
   ============================================================ */
function drawKneeAp(ctx, d, px, item, stroke, fill, flip) {
  const fw = (d.femMlMm / 2) * px;
  const fh = d.femHeightMm * px;
  const tw = (d.tibMlMm / 2) * px;
  const polyH = d.polyMm * px;
  const trayH = d.trayMm * px;
  const keelH = d.keelMm * px;

  // 1. Componente femoral AP (bicondíleo con escotadura intercondílea)
  ctx.beginPath();
  ctx.moveTo(-fw, -6 * px);
  ctx.quadraticCurveTo(-fw * 1.02, -fh * 0.72, -fw * 0.72, -fh);
  ctx.lineTo(fw * 0.72, -fh);
  ctx.quadraticCurveTo(fw * 1.02, -fh * 0.72, fw, -6 * px);
  ctx.quadraticCurveTo(fw * 0.92, 0, fw * 0.55, 0);
  ctx.lineTo(fw * 0.22, 0);
  ctx.lineTo(fw * 0.16, -13 * px);
  ctx.lineTo(-fw * 0.16, -13 * px);
  ctx.lineTo(-fw * 0.22, 0);
  ctx.lineTo(-fw * 0.55, 0);
  ctx.quadraticCurveTo(-fw * 0.92, 0, -fw, -6 * px);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2;
  ctx.stroke();

  if (item.hasRevisionStem) {
    const sw = 6.5 * px;
    ctx.fillRect(-sw, -fh - 54 * px, sw * 2, 54 * px);
    ctx.strokeRect(-sw, -fh - 54 * px, sw * 2, 54 * px);
  }

  // 2. Inserto de polietileno (radiolúcido con contorno punteado)
  ctx.save();
  ctx.beginPath();
  ctx.rect(-tw * 0.94, 0, tw * 1.88, polyH);
  ctx.fillStyle = 'rgba(148, 163, 184, 0.18)';
  ctx.fill();
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.3;
  ctx.setLineDash([4, 3]);
  ctx.stroke();
  ctx.restore();

  // 3. Bandeja tibial metálica + quilla/aletas + vástago
  const yTray = polyH;
  ctx.beginPath();
  ctx.rect(-tw, yTray, tw * 2, trayH);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2;
  ctx.stroke();

  const kw = 6 * px;
  const wingW = tw * 0.48;
  ctx.beginPath();
  ctx.moveTo(-wingW, yTray + trayH);
  ctx.lineTo(-kw, yTray + trayH + 14 * px);
  ctx.lineTo(-kw * 0.72, yTray + trayH + keelH);
  ctx.lineTo(kw * 0.72, yTray + trayH + keelH);
  ctx.lineTo(kw, yTray + trayH + 14 * px);
  ctx.lineTo(wingW, yTray + trayH);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.stroke();

  // 4. Guías biomecánicas: línea articular, eje mecánico (0°) y eje anatómico femoral (valgo 5–7°)
  if (item.showGuides) {
    ctx.save();
    // Interlínea articular y plano de corte tibial (90°)
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 1.3;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(-tw * 1.35, 0);
    ctx.lineTo(tw * 1.35, 0);
    ctx.moveTo(-tw * 1.35, yTray + trayH);
    ctx.lineTo(tw * 1.35, yTray + trayH);
    ctx.stroke();

    // Eje mecánico vertical (verde) y eje anatómico femoral inclinado valgo (celeste)
    const axisLen = fh + 48 * px;
    ctx.strokeStyle = '#34d399';
    ctx.beginPath();
    ctx.moveTo(0, -axisLen);
    ctx.lineTo(0, yTray + trayH + keelH + 18 * px);
    ctx.stroke();

    const vRad = (d.valgusDeg * Math.PI) / 180;
    ctx.strokeStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(0, -8 * px);
    ctx.lineTo(-Math.sin(vRad) * axisLen, -Math.cos(vRad) * axisLen);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.translate(0, -axisLen - 6);
    ctx.scale(flip, 1);
    ctx.font = '700 10px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillStyle = '#7dd3fc';
    ctx.textAlign = 'center';
    ctx.fillText(`Valgo ${d.valgusDeg}° · PE ${d.polyMm} mm`, 0, 0);
    ctx.restore();
  }
}

function drawKneeLat(ctx, d, px, item, stroke, fill, flip) {
  const halfAp = (d.femApMm / 2) * px;
  const fh = d.femHeightMm * px;
  const tibHalf = (d.tibApMm / 2) * px;
  const polyH = d.polyMm * px;
  const trayH = d.trayMm * px;
  const keelH = d.keelMm * px;
  const slopeRad = (d.slopeDeg * Math.PI) / 180;

  // 1. Componente femoral Lateral (escudo anterior + chaflanes + cóndilo posterior)
  ctx.beginPath();
  ctx.moveTo(-halfAp * 0.92, -fh);
  ctx.quadraticCurveTo(-halfAp * 1.05, -fh * 0.3, -halfAp * 0.72, -2 * px);
  ctx.quadraticCurveTo(-halfAp * 0.1, 2 * px, halfAp * 0.42, 0);
  ctx.quadraticCurveTo(halfAp * 1.08, -6 * px, halfAp * 0.95, -fh * 0.56);
  ctx.lineTo(halfAp * 0.62, -fh * 0.6);
  ctx.lineTo(halfAp * 0.62, -16 * px);
  ctx.lineTo(halfAp * 0.34, -9 * px);
  ctx.lineTo(-halfAp * 0.36, -9 * px);
  ctx.lineTo(-halfAp * 0.66, -18 * px);
  ctx.lineTo(-halfAp * 0.66, -fh * 0.92);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2;
  ctx.stroke();

  // 2. Componente tibial inclinado con pendiente tibial posterior (slope)
  ctx.save();
  ctx.translate(0, polyH);
  ctx.rotate(slopeRad);

  // Polietileno
  ctx.save();
  ctx.beginPath();
  ctx.rect(-tibHalf * 0.94, -polyH, tibHalf * 1.88, polyH);
  ctx.fillStyle = 'rgba(148, 163, 184, 0.18)';
  ctx.fill();
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.3;
  ctx.setLineDash([4, 3]);
  ctx.stroke();
  ctx.restore();

  // Bandeja metálica + quilla
  ctx.beginPath();
  ctx.rect(-tibHalf, 0, tibHalf * 2, trayH);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2;
  ctx.stroke();

  const kw = 6 * px;
  ctx.beginPath();
  ctx.moveTo(-kw, trayH);
  ctx.lineTo(-kw * 0.65, trayH + keelH);
  ctx.lineTo(kw * 0.65, trayH + keelH);
  ctx.lineTo(kw, trayH);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (item.showGuides) {
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 1.3;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(-tibHalf * 1.35, trayH);
    ctx.lineTo(tibHalf * 1.35, trayH);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.translate(0, trayH + keelH + 14);
    ctx.scale(flip, 1);
    ctx.font = '700 10px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillStyle = '#fbbf24';
    ctx.textAlign = 'center';
    ctx.fillText(`Pendiente ${d.slopeDeg}° · PE ${d.polyMm} mm`, 0, 0);
  }
  ctx.restore();
}

/* ============================================================
   RENDERIZADO DE HOMBRO (HEMI, TOTAL ANATÓMICA E INVERSA RSA)
   ============================================================ */
function drawHumeralStem(ctx, sx, yTop, stemLenMm, stemSizeMm, px, stroke, fill) {
  const pw = Math.max(8, stemSizeMm * 0.88) * px;
  const dw = Math.max(4, stemSizeMm * 0.42) * px;
  const lenPx = stemLenMm * px;

  ctx.beginPath();
  ctx.moveTo(sx - pw, yTop);
  ctx.quadraticCurveTo(sx - pw * 0.72, yTop + lenPx * 0.45, sx - dw, yTop + lenPx - dw);
  ctx.quadraticCurveTo(sx, yTop + lenPx + dw * 0.5, sx + dw, yTop + lenPx - dw);
  ctx.quadraticCurveTo(sx + pw * 0.75, yTop + lenPx * 0.45, sx + pw * 0.92, yTop + 12 * px);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawShoulderAnatomic(ctx, px, item, stroke, fill, isTotal) {
  const headR = (Number(item.headMm || 46) / 2) * px;
  const stemLen = Number(item.stemLengthMm || 115);
  const stemSize = Number(item.stemSize || 10);
  const cutAngle = ((item.neckShaftDeg || 135) - 90) * (Math.PI / 180); // ~45°
  const stemOffsetPx = -headR * 0.72;

  // Vástago humeral
  drawHumeralStem(ctx, stemOffsetPx, headR * 0.35, stemLen, stemSize, px, stroke, fill);

  // Cabeza humeral semiesférica (orientada superomedialmente hacia +x/-y)
  ctx.save();
  ctx.rotate(-cutAngle);
  ctx.beginPath();
  ctx.arc(0, 0, headR, -Math.PI / 2, Math.PI / 2);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2;
  ctx.stroke();

  if (item.showGuides) {
    ctx.beginPath();
    ctx.moveTo(0, -headR * 1.35);
    ctx.lineTo(0, headR * 1.35);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([5, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();

  // Componente glenoideo anatómico (solo Prótesis Total)
  if (isTotal) {
    const gx = headR + 2 * px;
    const gh = headR * 0.85;
    const gw = 5 * px;
    ctx.beginPath();
    ctx.moveTo(gx, -gh);
    ctx.quadraticCurveTo(gx + 3 * px, 0, gx, gh);
    ctx.lineTo(gx + gw, gh * 0.9);
    ctx.lineTo(gx + gw, 4 * px);
    ctx.lineTo(gx + gw + 13 * px, 3 * px); // Quilla / pivote glenoideo
    ctx.lineTo(gx + gw + 13 * px, -3 * px);
    ctx.lineTo(gx + gw, -4 * px);
    ctx.lineTo(gx + gw, -gh * 0.9);
    ctx.closePath();
    ctx.fillStyle = 'rgba(148, 163, 184, 0.25)';
    ctx.fill();
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1.7;
    ctx.stroke();
  }
}

function drawShoulderReverse(ctx, px, item, stroke, fill) {
  const glenoR = (Number(item.headMm || 38) / 2) * px;
  const stemLen = Number(item.stemLengthMm || 115);
  const stemSize = Number(item.stemSize || 10);
  const rsaAngle = Number(item.neckShaftDeg || 145);
  const tiltRad = ((180 - rsaAngle) * Math.PI) / 180; // 25°–45°

  // 1. Glenosfera (semiesfera mirando lateralmente hacia -x) + Metaglena + Tornillos
  ctx.beginPath();
  ctx.arc(0, 0, glenoR, Math.PI / 2, (3 * Math.PI) / 2);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Metaglena (baseplate) y poste central
  const bpX = 0;
  const bpW = 4.5 * px;
  const bpH = glenoR * 0.72;
  ctx.fillRect(bpX, -bpH, bpW, bpH * 2);
  ctx.strokeRect(bpX, -bpH, bpW, bpH * 2);

  ctx.beginPath();
  ctx.rect(bpX + bpW, -3 * px, 15 * px, 6 * px);
  ctx.fill();
  ctx.stroke();

  // Tornillos superior e inferior de la metaglena
  ctx.save();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = Math.max(1.8, 2.5 * px * 0.4);
  ctx.beginPath();
  ctx.moveTo(bpX + bpW, -bpH * 0.55);
  ctx.lineTo(bpX + bpW + 24 * px, -bpH * 0.95);
  ctx.moveTo(bpX + bpW, bpH * 0.55);
  ctx.lineTo(bpX + bpW + 22 * px, bpH * 0.92);
  ctx.stroke();
  ctx.restore();

  // 2. Copa/bandeja humeral cóncava + polietileno articulando contra glenosfera
  const trayCx = -glenoR * 0.25;
  ctx.save();
  ctx.translate(trayCx, 0);
  ctx.rotate(tiltRad);
  ctx.beginPath();
  ctx.arc(0, 0, glenoR + 6 * px, Math.PI * 0.62, Math.PI * 1.38);
  ctx.arc(0, 0, glenoR + 1.5 * px, Math.PI * 1.38, Math.PI * 0.62, true);
  ctx.closePath();
  ctx.fillStyle = 'rgba(148, 163, 184, 0.28)';
  ctx.fill();
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();

  // 3. Vástago humeral desplazado lateral e inferiormente
  drawHumeralStem(ctx, -glenoR - 10 * px, glenoR * 0.25, stemLen, stemSize, px, stroke, fill);

  // 4. Guías COR y límite inferior anti-notching escapular
  if (item.showGuides) {
    ctx.save();
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-6, 0);
    ctx.lineTo(6, 0);
    ctx.moveTo(0, -6);
    ctx.lineTo(0, 6);
    ctx.stroke();

    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(-glenoR * 0.8, glenoR);
    ctx.lineTo(glenoR * 1.2, glenoR);
    ctx.stroke();
    ctx.restore();
  }
}

/**
 * Punto único de renderizado para plantillas de Rodilla y Hombro.
 */
export function drawKneeShoulderProsthesis(ctx, engine, calibration, item, opts = {}) {
  const tf = getScreenTransform(engine, calibration, item);
  const px = tf.pxPerMm;
  const isSel = Boolean(opts.isSelected);
  const isHov = Boolean(opts.isHovered);
  const alpha = typeof item.opacity === 'number' ? item.opacity : 0.85;
  const stroke = isSel ? '#fbbf24' : isHov ? '#7dd3fc' : '#38bdf8';
  const fill = isSel ? 'rgba(251, 191, 36, 0.16)' : 'rgba(56, 189, 248, 0.15)';

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(tf.origin.x, tf.origin.y);
  ctx.rotate(tf.totalAngleRad);
  ctx.scale(tf.flip, 1);

  if (item.type === 'knee_tka') {
    const d = getKneeDimsMm(item);
    if (item.viewMode === 'lat') drawKneeLat(ctx, d, px, item, stroke, fill, tf.flip);
    else drawKneeAp(ctx, d, px, item, stroke, fill, tf.flip);
  } else if (item.type === 'shoulder_rsa') {
    drawShoulderReverse(ctx, px, item, stroke, fill);
  } else {
    drawShoulderAnatomic(ctx, px, item, stroke, fill, item.type === 'shoulder_tsa');
  }

  // Manejador de rotación distal cuando la plantilla está seleccionada
  if (isSel) {
    const bounds = getKneeShoulderLocalBoundsMm(item);
    const hx = bounds.handleLocalPt.x * px;
    const hy = bounds.handleLocalPt.y * px;
    ctx.beginPath();
    ctx.moveTo(hx, (bounds.maxY - 6) * px);
    ctx.lineTo(hx, hy);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(hx, hy, 7, 0, Math.PI * 2);
    ctx.fillStyle = '#0f172a';
    ctx.fill();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  ctx.restore();
}
