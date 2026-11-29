/**
 * TraumaPlan — Lector DICOM 100% Local (dicomLoader.js)
 * Decodifica archivos DICOM (.dcm o archivos sin extensión de CD hospitalario)
 * directamente en el dispositivo sin servidores ni dependencias externas:
 * - Escala de grises médica de 8, 12 y 16 bits (signed/unsigned, MONOCHROME1 y MONOCHROME2)
 * - Tramas JPEG Baseline encapsuladas dentro de DICOM
 * - Lectura automática de PixelSpacing / ImagerPixelSpacing para autocalibración en mm
 * - Extracción de metadatos clínicos (Paciente, Edad, Sexo, Proyección AP/Lat, Lateralidad)
 */

const LONG_VRS = new Set(['OB', 'OD', 'OF', 'OL', 'OW', 'SQ', 'UC', 'UN', 'UR', 'UT']);

function readAscii(bytes, offset, length) {
  const end = Math.min(bytes.length, offset + length);
  let out = '';
  for (let i = offset; i < end; i++) {
    const code = bytes[i];
    if (code === 0) break;
    out += String.fromCharCode(code);
  }
  return out.trim();
}

function parseFirstNumber(str) {
  if (!str) return null;
  const first = String(str).split('\\')[0].trim();
  const n = parseFloat(first);
  return Number.isFinite(n) ? n : null;
}

function parseSpacingPair(str) {
  if (!str) return null;
  const parts = String(str)
    .split('\\')
    .map((p) => parseFloat(p.trim()))
    .filter((n) => Number.isFinite(n) && n > 0);
  if (parts.length === 0) return null;
  const rowMm = parts[0];
  const colMm = parts[1] || parts[0];
  return { rowMm, colMm, avgMm: (rowMm + colMm) / 2 };
}

function cleanDicomName(raw) {
  if (!raw) return '';
  return String(raw)
    .split('=')[0]
    .replace(/\^+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanDicomAge(raw) {
  if (!raw) return '';
  const m = String(raw).trim().match(/^0*(\d+)([YMWD])$/i);
  if (!m) return String(raw).trim();
  const num = parseInt(m[1], 10);
  const unit = m[2].toUpperCase();
  if (unit === 'Y') return `${num} años`;
  if (unit === 'M') return `${num} meses`;
  if (unit === 'W') return `${num} semanas`;
  return `${num} días`;
}

function mapDicomSex(raw) {
  const s = String(raw || '').trim().toUpperCase();
  if (s === 'M') return 'Masculino';
  if (s === 'F') return 'Femenino';
  if (s === 'O') return 'Otro';
  return '';
}

function mapDicomLaterality(raw) {
  const s = String(raw || '').trim().toUpperCase();
  if (s === 'R' || s === 'RIGHT' || s === 'DER' || s === 'D') return 'Derecha';
  if (s === 'L' || s === 'LEFT' || s === 'IZQ' || s === 'I') return 'Izquierda';
  if (s === 'B' || s === 'BOTH' || s === 'BILATERAL') return 'Bilateral';
  return '';
}

function detectProjection(viewPosition, seriesDesc) {
  const combined = `${viewPosition || ''} ${seriesDesc || ''}`.toUpperCase();
  if (/\b(LAT|LATERAL|LL|RL|PERFIL|CROSS[- ]?TABLE)\b/.test(combined)) {
    return 'lat';
  }
  if (/\b(AP|PA|ANTEROPOSTERIOR|POSTEROANTERIOR|FRONTAL|MORTISE|MORTAJA)\b/.test(combined)) {
    return 'ap';
  }
  return null;
}

/**
 * Verifica si un File es un archivo DICOM (por extensión o firma binaria "DICM").
 */
export async function isDicomFile(file) {
  if (!file) return false;
  const name = String(file.name || '').toLowerCase();
  if (name.endsWith('.dcm') || name.endsWith('.dicom') || name.endsWith('.dic')) {
    return true;
  }
  if (file.type === 'application/dicom') {
    return true;
  }

  // Archivos de CD hospitalario a menudo no tienen extensión (ej. IM00001)
  const hasKnownImageExt = /\.(png|jpe?g|webp|gif|bmp|svg)$/i.test(name);
  if (hasKnownImageExt) return false;

  try {
    const headerBuf = await file.slice(0, 136).arrayBuffer();
    if (headerBuf.byteLength >= 132) {
      const bytes = new Uint8Array(headerBuf);
      if (
        bytes[128] === 0x44 && // D
        bytes[129] === 0x49 && // I
        bytes[130] === 0x43 && // C
        bytes[131] === 0x4d    // M
      ) {
        return true;
      }
    }
  } catch {
    return false;
  }

  return false;
}

/**
 * Avanza saltando secuencias DICOM (SQ) o elementos de longitud indefinida (0xFFFFFFFF).
 */
function skipUndefinedLengthSequence(view, startOffset, littleEndian) {
  const len = view.byteLength;
  let offset = startOffset;
  let depth = 1;

  while (offset + 8 <= len && depth > 0) {
    const group = view.getUint16(offset, littleEndian);
    const elem = view.getUint16(offset + 2, littleEndian);
    offset += 4;

    if (group === 0xfffe) {
      const itemLen = view.getUint32(offset, littleEndian);
      offset += 4;
      if (elem === 0xe0dd) {
        // Sequence Delimitation Item
        depth -= 1;
      } else if (elem === 0xe000) {
        // Item Start
        if (itemLen !== 0xffffffff) {
          offset += itemLen;
        }
      }
      continue;
    }

    // Leer elemento interno solo para detectar sub-secuencias indefinidas
    const b0 = view.getUint8(offset);
    const b1 = view.getUint8(offset + 1);
    const looksExplicit = b0 >= 65 && b0 <= 90 && b1 >= 65 && b1 <= 90;

    let vl = 0;
    if (looksExplicit) {
      const vr = String.fromCharCode(b0, b1);
      if (LONG_VRS.has(vr)) {
        vl = view.getUint32(offset + 4, littleEndian);
        offset += 8;
      } else {
        vl = view.getUint16(offset + 2, littleEndian);
        offset += 4;
      }
    } else {
      vl = view.getUint32(offset, littleEndian);
      offset += 4;
    }

    if (vl === 0xffffffff) {
      depth += 1;
    } else {
      offset += vl;
    }
  }

  return Math.min(offset, len);
}

/**
 * Extrae el primer frame encapsulado (ej. JPEG Baseline) de un PixelData con longitud indefinida.
 */
function extractEncapsulatedFrameBytes(bytes, view, startOffset, littleEndian) {
  const len = view.byteLength;
  let offset = startOffset;
  let itemIndex = 0;
  const chunks = [];

  while (offset + 8 <= len) {
    const group = view.getUint16(offset, littleEndian);
    const elem = view.getUint16(offset + 2, littleEndian);
    const itemLen = view.getUint32(offset + 4, littleEndian);
    offset += 8;

    if (group !== 0xfffe) break;
    if (elem === 0xe0dd) break; // Fin de secuencia de píxeles
    if (elem === 0xe000) {
      const safeLen = Math.min(itemLen, len - offset);
      if (itemIndex === 0) {
        // Primer ítem = Basic Offset Table (saltar)
      } else if (safeLen > 0) {
        chunks.push(bytes.subarray(offset, offset + safeLen));
      }
      offset += safeLen;
      itemIndex += 1;
    }
  }

  if (chunks.length === 0) return null;
  const totalLen = chunks.reduce((acc, c) => acc + c.length, 0);
  const combined = new Uint8Array(totalLen);
  let pos = 0;
  for (const c of chunks) {
    combined.set(c, pos);
    pos += c.length;
  }
  return combined;
}

function decodeBlobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || img.width;
        canvas.height = img.naturalHeight || img.height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);
        const dataUrl = canvas.toDataURL('image/png');
        URL.revokeObjectURL(url);
        resolve({ dataUrl, width: canvas.width, height: canvas.height });
      } catch (err) {
        URL.revokeObjectURL(url);
        reject(err);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('El formato DICOM comprimido (ej. JPEG Lossless / JPEG 2000) no es soportado nativamente por el navegador. Exporte la placa como PNG/JPG desde su visor de CD.'));
    };
    img.src = url;
  });
}

function renderRawPixelsToDataUrl(bytes, view, meta) {
  const {
    rows,
    cols,
    bitsAllocated,
    bitsStored,
    pixelRepresentation,
    samplesPerPixel,
    photometric,
    planarConfiguration,
    rescaleSlope,
    rescaleIntercept,
    windowCenter,
    windowWidth,
    pixelOffset,
    pixelLength,
    littleEndian
  } = meta;

  if (!rows || !cols || pixelOffset == null) {
    throw new Error('El archivo DICOM no contiene dimensiones ni datos de imagen válidos.');
  }

  const totalPixels = rows * cols;
  const canvas = document.createElement('canvas');
  canvas.width = cols;
  canvas.height = rows;
  const ctx = canvas.getContext('2d');
  const imgData = ctx.createImageData(cols, rows);
  const rgba = imgData.data;

  // Caso RGB (ej. capturas secundarias o fluoroscopia a color)
  if (samplesPerPixel === 3) {
    if (planarConfiguration === 1) {
      const planeSize = totalPixels;
      for (let i = 0; i < totalPixels; i++) {
        rgba[i * 4] = bytes[pixelOffset + i] || 0;
        rgba[i * 4 + 1] = bytes[pixelOffset + planeSize + i] || 0;
        rgba[i * 4 + 2] = bytes[pixelOffset + planeSize * 2 + i] || 0;
        rgba[i * 4 + 3] = 255;
      }
    } else {
      for (let i = 0; i < totalPixels; i++) {
        const src = pixelOffset + i * 3;
        rgba[i * 4] = bytes[src] || 0;
        rgba[i * 4 + 1] = bytes[src + 1] || 0;
        rgba[i * 4 + 2] = bytes[src + 2] || 0;
        rgba[i * 4 + 3] = 255;
      }
    }
    ctx.putImageData(imgData, 0, 0);
    return { dataUrl: canvas.toDataURL('image/png'), width: cols, height: rows };
  }

  // Escala de grises médica (8 o 16 bits)
  const values = new Float32Array(totalPixels);
  const slope = Number.isFinite(rescaleSlope) && rescaleSlope !== 0 ? rescaleSlope : 1;
  const intercept = Number.isFinite(rescaleIntercept) ? rescaleIntercept : 0;

  if (bitsAllocated <= 8) {
    const avail = Math.min(totalPixels, Math.max(0, bytes.length - pixelOffset));
    for (let i = 0; i < avail; i++) {
      const raw = pixelRepresentation === 1 ? view.getInt8(pixelOffset + i) : bytes[pixelOffset + i];
      values[i] = raw * slope + intercept;
    }
  } else {
    const maxPixels = Math.min(
      totalPixels,
      Math.floor(Math.min(pixelLength, bytes.length - pixelOffset) / 2)
    );
    const effectiveBits = bitsStored > 0 && bitsStored <= 16 ? bitsStored : 16;
    const mask = effectiveBits < 16 ? (1 << effectiveBits) - 1 : 0xffff;
    const signBit = 1 << (effectiveBits - 1);

    for (let i = 0; i < maxPixels; i++) {
      const off = pixelOffset + i * 2;
      let raw;
      if (pixelRepresentation === 1) {
        if (effectiveBits === 16) {
          raw = view.getInt16(off, littleEndian);
        } else {
          const u = view.getUint16(off, littleEndian) & mask;
          raw = u & signBit ? u - (1 << effectiveBits) : u;
        }
      } else {
        raw = view.getUint16(off, littleEndian) & mask;
      }
      values[i] = raw * slope + intercept;
    }
  }

  // Determinar ventana óptima (usar WindowCenter/Width del DICOM o auto-ventana robusta 1%-99%)
  let winMin;
  let winMax;

  if (Number.isFinite(windowCenter) && Number.isFinite(windowWidth) && windowWidth > 1) {
    winMin = windowCenter - windowWidth / 2;
    winMax = windowCenter + windowWidth / 2;
  } else {
    const step = Math.max(1, Math.floor(totalPixels / 18000));
    const sample = [];
    for (let i = 0; i < totalPixels; i += step) {
      sample.push(values[i]);
    }
    sample.sort((a, b) => a - b);
    winMin = sample[Math.floor(sample.length * 0.01)] ?? 0;
    winMax = sample[Math.floor(sample.length * 0.99)] ?? 255;
    if (winMax <= winMin) {
      winMin = sample[0] ?? 0;
      winMax = sample[sample.length - 1] ?? 255;
    }
  }

  const range = Math.max(1e-6, winMax - winMin);
  const invertMono1 = String(photometric || '').toUpperCase() === 'MONOCHROME1';

  for (let i = 0; i < totalPixels; i++) {
    let norm = (values[i] - winMin) / range;
    if (norm < 0) norm = 0;
    else if (norm > 1) norm = 1;
    const lum = invertMono1 ? Math.round((1 - norm) * 255) : Math.round(norm * 255);
    const p = i * 4;
    rgba[p] = lum;
    rgba[p + 1] = lum;
    rgba[p + 2] = lum;
    rgba[p + 3] = 255;
  }

  ctx.putImageData(imgData, 0, 0);
  return { dataUrl: canvas.toDataURL('image/png'), width: cols, height: rows };
}

/**
 * Parsea un archivo DICOM local y devuelve imagen PNG lista para el visor + autocalibración + metadatos.
 */
export async function parseDicomFile(file) {
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);
  const len = bytes.length;

  if (len < 132) {
    throw new Error('El archivo es demasiado pequeño para ser un estudio DICOM válido.');
  }

  const hasPreamble =
    bytes[128] === 0x44 &&
    bytes[129] === 0x49 &&
    bytes[130] === 0x43 &&
    bytes[131] === 0x4d;

  let offset = hasPreamble ? 132 : 0;
  let transferSyntax = '1.2.840.10008.1.2.1'; // Explicit VR Little Endian por defecto
  let explicitVR = true;
  let littleEndian = true;
  let switchedFromMeta = !hasPreamble;

  const meta = {
    patientName: '',
    patientId: '',
    patientSex: '',
    patientAge: '',
    modality: '',
    bodyPart: '',
    viewPosition: '',
    seriesDesc: '',
    laterality: '',
    pixelSpacing: null,
    imagerPixelSpacing: null,
    magnificationFactor: null,
    rows: 0,
    cols: 0,
    samplesPerPixel: 1,
    photometric: 'MONOCHROME2',
    planarConfiguration: 0,
    bitsAllocated: 16,
    bitsStored: 16,
    pixelRepresentation: 0,
    windowCenter: NaN,
    windowWidth: NaN,
    rescaleIntercept: 0,
    rescaleSlope: 1,
    pixelOffset: null,
    pixelLength: 0,
    encapsulated: false
  };

  while (offset + 8 <= len) {
    // Grupo 0002 (File Meta) siempre es Explicit VR Little Endian
    const peekGroupLE = view.getUint16(offset, true);
    const isMetaGroup = !switchedFromMeta && peekGroupLE === 0x0002;

    if (!isMetaGroup && !switchedFromMeta) {
      switchedFromMeta = true;
      if (transferSyntax === '1.2.840.10008.1.2') {
        explicitVR = false;
        littleEndian = true;
      } else if (transferSyntax === '1.2.840.10008.1.2.2') {
        explicitVR = true;
        littleEndian = false;
      } else {
        explicitVR = true;
        littleEndian = true;
      }
    }

    const curLE = isMetaGroup ? true : littleEndian;
    const curExplicit = isMetaGroup ? true : explicitVR;

    const group = view.getUint16(offset, curLE);
    const elem = view.getUint16(offset + 2, curLE);
    offset += 4;

    if (group === 0xfffe) {
      const itemLen = view.getUint32(offset, curLE);
      offset += 4;
      if (itemLen !== 0xffffffff) offset += itemLen;
      continue;
    }

    let vr = '';
    let vl = 0;

    if (curExplicit) {
      if (offset + 4 > len) break;
      vr = String.fromCharCode(bytes[offset], bytes[offset + 1]);
      if (LONG_VRS.has(vr)) {
        if (offset + 8 > len) break;
        vl = view.getUint32(offset + 4, curLE);
        offset += 8;
      } else {
        vl = view.getUint16(offset + 2, curLE);
        offset += 4;
      }
    } else {
      if (offset + 4 > len) break;
      vl = view.getUint32(offset, curLE);
      offset += 4;
    }

    const tagKey = (group << 16) | elem;

    // PixelData (7FE0,0010)
    if (tagKey === 0x7fe00010) {
      meta.pixelOffset = offset;
      meta.pixelLength = vl;
      meta.encapsulated = vl === 0xffffffff;
      break;
    }

    // Saltar secuencias o campos de longitud indefinida
    if (vl === 0xffffffff) {
      offset = skipUndefinedLengthSequence(view, offset, curLE);
      continue;
    }

    if (offset + vl > len) break;

    switch (tagKey) {
      case 0x00020010:
        transferSyntax = readAscii(bytes, offset, vl);
        break;
      case 0x00080060:
        meta.modality = readAscii(bytes, offset, vl);
        break;
      case 0x0008103e:
        meta.seriesDesc = readAscii(bytes, offset, vl);
        break;
      case 0x00100010:
        meta.patientName = cleanDicomName(readAscii(bytes, offset, vl));
        break;
      case 0x00100020:
        meta.patientId = readAscii(bytes, offset, vl);
        break;
      case 0x00100040:
        meta.patientSex = mapDicomSex(readAscii(bytes, offset, vl));
        break;
      case 0x00101010:
        meta.patientAge = cleanDicomAge(readAscii(bytes, offset, vl));
        break;
      case 0x00180015:
        meta.bodyPart = readAscii(bytes, offset, vl);
        break;
      case 0x00181114:
        meta.magnificationFactor = parseFirstNumber(readAscii(bytes, offset, vl));
        break;
      case 0x00181164:
        meta.imagerPixelSpacing = parseSpacingPair(readAscii(bytes, offset, vl));
        break;
      case 0x00185101:
        meta.viewPosition = readAscii(bytes, offset, vl);
        break;
      case 0x00200060:
      case 0x00200062:
        if (!meta.laterality) {
          meta.laterality = mapDicomLaterality(readAscii(bytes, offset, vl));
        }
        break;
      case 0x00280002:
        meta.samplesPerPixel = vl >= 2 ? view.getUint16(offset, curLE) : 1;
        break;
      case 0x00280004:
        meta.photometric = readAscii(bytes, offset, vl);
        break;
      case 0x00280006:
        meta.planarConfiguration = vl >= 2 ? view.getUint16(offset, curLE) : 0;
        break;
      case 0x00280010:
        meta.rows = vl >= 2 ? view.getUint16(offset, curLE) : 0;
        break;
      case 0x00280011:
        meta.cols = vl >= 2 ? view.getUint16(offset, curLE) : 0;
        break;
      case 0x00280030:
        meta.pixelSpacing = parseSpacingPair(readAscii(bytes, offset, vl));
        break;
      case 0x00280100:
        meta.bitsAllocated = vl >= 2 ? view.getUint16(offset, curLE) : 16;
        break;
      case 0x00280101:
        meta.bitsStored = vl >= 2 ? view.getUint16(offset, curLE) : meta.bitsAllocated;
        break;
      case 0x00280103:
        meta.pixelRepresentation = vl >= 2 ? view.getUint16(offset, curLE) : 0;
        break;
      case 0x00281050:
        meta.windowCenter = parseFirstNumber(readAscii(bytes, offset, vl)) ?? NaN;
        break;
      case 0x00281051:
        meta.windowWidth = parseFirstNumber(readAscii(bytes, offset, vl)) ?? NaN;
        break;
      case 0x00281052:
        meta.rescaleIntercept = parseFirstNumber(readAscii(bytes, offset, vl)) ?? 0;
        break;
      case 0x00281053:
        meta.rescaleSlope = parseFirstNumber(readAscii(bytes, offset, vl)) ?? 1;
        break;
      default:
        break;
    }

    offset += vl;
  }

  if (meta.pixelOffset === null) {
    throw new Error('No se encontraron datos de imagen (PixelData) dentro del archivo DICOM.');
  }

  let rendered;
  if (meta.encapsulated) {
    const frameBytes = extractEncapsulatedFrameBytes(bytes, view, meta.pixelOffset, littleEndian);
    if (!frameBytes || frameBytes.length < 4) {
      throw new Error('No se pudo extraer la trama de imagen del DICOM encapsulado.');
    }
    const isJpeg = frameBytes[0] === 0xff && frameBytes[1] === 0xd8;
    const isPng = frameBytes[0] === 0x89 && frameBytes[1] === 0x50;
    const mime = isPng ? 'image/png' : isJpeg ? 'image/jpeg' : 'image/jpeg';
    const blob = new Blob([frameBytes], { type: mime });
    rendered = await decodeBlobToDataUrl(blob);
  } else {
    rendered = renderRawPixelsToDataUrl(bytes, view, {
      ...meta,
      littleEndian
    });
  }

  // Calcular autocalibración real en px/mm a partir de PixelSpacing o ImagerPixelSpacing
  let pixelsPerMm = null;
  let spacingSource = null;

  if (meta.pixelSpacing && meta.pixelSpacing.avgMm > 0) {
    pixelsPerMm = 1 / meta.pixelSpacing.avgMm;
    spacingSource = `DICOM PixelSpacing (${meta.pixelSpacing.avgMm.toFixed(3)} mm/px)`;
  } else if (meta.imagerPixelSpacing && meta.imagerPixelSpacing.avgMm > 0) {
    const mag =
      meta.magnificationFactor && meta.magnificationFactor > 0.5 && meta.magnificationFactor < 3
        ? meta.magnificationFactor
        : 1;
    const effectiveMmPerPx = meta.imagerPixelSpacing.avgMm / mag;
    pixelsPerMm = 1 / effectiveMmPerPx;
    spacingSource =
      mag !== 1
        ? `DICOM ImagerSpacing (${effectiveMmPerPx.toFixed(3)} mm/px · mag ${mag.toFixed(2)}x)`
        : `DICOM ImagerSpacing (${meta.imagerPixelSpacing.avgMm.toFixed(3)} mm/px)`;
  }

  return {
    dataUrl: rendered.dataUrl,
    width: rendered.width,
    height: rendered.height,
    fileName: file.name || 'estudio.dcm',
    pixelsPerMm,
    spacingSource,
    detectedProjection: detectProjection(meta.viewPosition, meta.seriesDesc),
    metadata: {
      patientName: meta.patientName,
      patientId: meta.patientId,
      patientSex: meta.patientSex,
      patientAge: meta.patientAge,
      laterality: meta.laterality,
      modality: meta.modality,
      bodyPart: meta.bodyPart,
      viewPosition: meta.viewPosition
    }
  };
}
