/**
 * TraumaPlan — Controlador Principal de la Aplicación (app.js)
 * Conecta el aviso legal, selector anatómico, lienzo radiográfico,
 * calibración en mm y los módulos independientes por región corporal.
 */

import { ANATOMY_REGIONS, getRegionById } from './data/anatomyIcons.js';
import { CanvasEngine } from './core/canvasEngine.js';
import { CalibrationManager } from './core/calibration.js';
import {
  angle3Points,
  angleBetweenLines,
  distance,
  midpoint,
  drawPoint,
  drawSegment,
  drawExtendedAxis,
  drawLabelPill
} from './core/geometry.js';

// Registro de módulos anatómicos dedicados (se irán añadiendo uno por uno)
import { wristModule } from './modules/wrist.js';

const MODULE_REGISTRY = {
  wrist: wristModule
};

/* ============================================================
   HERRAMIENTAS UNIVERSALES (DISPONIBLES EN TODOS LOS MÓDULOS)
   ============================================================ */
const UNIVERSAL_TOOLS = [
  {
    id: 'free_angle_3pt',
    name: 'Ángulo Libre (3 pts)',
    icon: '∠',
    pointsRequired: 3,
    requiresCalibration: false,
    pointLabels: ['A', 'V', 'B'],
    promptSteps: [
      'Paso 1/3: Marque el primer punto del ángulo (A).',
      'Paso 2/3: Marque el vértice del ángulo (V).',
      'Paso 3/3: Marque el extremo final del ángulo (B).'
    ],
    guideSvg: `
      <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
        <line x1="40" y1="22" x2="86" y2="66" stroke="#38bdf8" stroke-width="2"/>
        <line x1="86" y1="66" x2="146" y2="34" stroke="#38bdf8" stroke-width="2"/>
        <circle cx="40" cy="22" r="3.5" fill="#38bdf8"/><text x="26" y="20" fill="#38bdf8" font-size="9">A</text>
        <circle cx="86" cy="66" r="3.5" fill="#f59e0b"/><text x="82" y="80" fill="#f59e0b" font-size="9">Vértice</text>
        <circle cx="146" cy="34" r="3.5" fill="#38bdf8"/><text x="150" y="34" fill="#38bdf8" font-size="9">B</text>
      </svg>
    `,
    guideText: 'Mide cualquier ángulo anatómico colocando primero un extremo, luego el vértice y finalmente el otro extremo.',
    calculate(points) {
      const [a, v, b] = points;
      const deg = angle3Points(a, v, b);
      return {
        value: deg,
        displayValue: `${deg.toFixed(1)}°`,
        normalText: 'Referencia libre',
        deficitText: `Suplementario: ${(180 - deg).toFixed(1)}°`,
        status: 'info'
      };
    },
    draw(ctx, engine, m) {
      const [a, v, b] = m.points;
      const color = '#38bdf8';
      drawSegment(ctx, engine, a, v, { color, width: 2.2 });
      drawSegment(ctx, engine, v, b, { color, width: 2.2 });
      drawPoint(ctx, engine, a, color, 'A');
      drawPoint(ctx, engine, v, '#f59e0b', 'V');
      drawPoint(ctx, engine, b, color, 'B');
      drawLabelPill(ctx, engine, v, `${m.result.displayValue}`, color, -20);
    }
  },
  {
    id: 'free_two_axes',
    name: 'Ángulo entre 2 Ejes (4 pts)',
    icon: '✕',
    pointsRequired: 4,
    requiresCalibration: false,
    pointLabels: ['A1', 'A2', 'B1', 'B2'],
    promptSteps: [
      'Paso 1/4: Marque el inicio del Eje 1 (A1).',
      'Paso 2/4: Marque el fin del Eje 1 (A2).',
      'Paso 3/4: Marque el inicio del Eje 2 (B1).',
      'Paso 4/4: Marque el fin del Eje 2 (B2).'
    ],
    guideSvg: `
      <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
        <line x1="42" y1="16" x2="112" y2="74" stroke="#38bdf8" stroke-width="2"/>
        <line x1="138" y1="16" x2="64" y2="74" stroke="#f59e0b" stroke-width="2"/>
        <text x="20" y="20" fill="#38bdf8" font-size="9">Eje 1</text>
        <text x="140" y="20" fill="#f59e0b" font-size="9">Eje 2</text>
      </svg>
    `,
    guideText: 'Útil para medir angulaciones de fracturas o intersecciones entre dos ejes óseos separados.',
    calculate(points) {
      const [p1, p2, p3, p4] = points;
      const { acute, obtuse } = angleBetweenLines(p1, p2, p3, p4);
      return {
        value: acute,
        displayValue: `${acute.toFixed(1)}°`,
        normalText: 'Medición libre entre ejes',
        deficitText: `Ángulo agudo: ${acute.toFixed(1)}° | Obtuso: ${obtuse.toFixed(1)}°`,
        status: 'info'
      };
    },
    draw(ctx, engine, m) {
      const [p1, p2, p3, p4] = m.points;
      drawExtendedAxis(ctx, engine, p1, p2, 35, { color: '#38bdf8', width: 2, dashed: false });
      drawExtendedAxis(ctx, engine, p3, p4, 35, { color: '#f59e0b', width: 2, dashed: false });
      drawPoint(ctx, engine, p1, '#38bdf8', 'A1');
      drawPoint(ctx, engine, p2, '#38bdf8', 'A2');
      drawPoint(ctx, engine, p3, '#f59e0b', 'B1');
      drawPoint(ctx, engine, p4, '#f59e0b', 'B2');
      drawLabelPill(ctx, engine, midpoint(p2, p3), `Ejes: ${m.result.displayValue}`, '#38bdf8', -18);
    }
  },
  {
    id: 'free_ruler_mm',
    name: 'Regla Lineal (mm)',
    icon: '📐',
    pointsRequired: 2,
    requiresCalibration: true,
    pointLabels: ['P1', 'P2'],
    promptSteps: [
      'Paso 1/2: Marque el punto inicial de la distancia.',
      'Paso 2/2: Marque el punto final de la distancia.'
    ],
    guideSvg: `
      <svg viewBox="0 0 180 90" fill="none" xmlns="http://www.w3.org/2000/svg">
        <line x1="36" y1="46" x2="144" y2="46" stroke="#10b981" stroke-width="2.4"/>
        <circle cx="36" cy="46" r="4" fill="#10b981"/>
        <circle cx="144" cy="46" r="4" fill="#10b981"/>
        <text x="66" y="34" fill="#10b981" font-size="10">Distancia (mm)</text>
      </svg>
    `,
    guideText: 'Mide distancias reales en milímetros (acortamiento, longitud de tornillo o desplazamiento cortical). Requiere calibración.',
    calculate(points, calibration) {
      const [p1, p2] = points;
      const mm = calibration.getDistanceMm(p1, p2);
      return {
        value: mm,
        displayValue: `${mm.toFixed(1)} mm`,
        normalText: 'Medición calibrada',
        deficitText: `Distancia lineal real: ${(mm / 10).toFixed(2)} cm`,
        status: 'info'
      };
    },
    draw(ctx, engine, m) {
      const [p1, p2] = m.points;
      const color = '#10b981';
      drawSegment(ctx, engine, p1, p2, { color, width: 2.2 });
      drawPoint(ctx, engine, p1, color, 'P1');
      drawPoint(ctx, engine, p2, color, 'P2');
      drawLabelPill(ctx, engine, midpoint(p1, p2), m.result.displayValue, color, -16);
    }
  }
];

/* ============================================================
   ESTADO GLOBAL DE LA APLICACIÓN
   ============================================================ */
const state = {
  currentRegionId: null,
  activeTool: null,
  draftPoints: [],
  hoverPoint: null,
  measurements: [], // { id, tool, points, result }
  nextMeasurementId: 1
};

/* ============================================================
   REFERENCIAS DEL DOM
   ============================================================ */
const dom = {
  // Disclaimer
  disclaimerModal: document.getElementById('disclaimer-modal'),
  disclaimerScrollBox: document.getElementById('disclaimer-scroll-box'),
  scrollHint: document.getElementById('scroll-hint'),
  acceptDisclaimerBtn: document.getElementById('accept-disclaimer-btn'),

  // Calibración modal
  calibModal: document.getElementById('calibration-modal'),
  closeCalibModal: document.getElementById('close-calib-modal'),
  cancelCalibBtn: document.getElementById('cancel-calib-btn'),
  confirmCalibBtn: document.getElementById('confirm-calib-btn'),
  calibMmInput: document.getElementById('calib-mm-input'),
  calibPixelInfo: document.getElementById('calib-pixel-info'),
  calibPresetBtns: document.querySelectorAll('.chip-btn'),

  // Topbar y vistas
  goHomeBtn: document.getElementById('go-home-btn'),
  activeModulePill: document.getElementById('active-module-pill'),
  changeRegionBtn: document.getElementById('change-region-btn'),
  topbarUploadLabel: document.getElementById('topbar-upload-label'),
  rxFileInput: document.getElementById('rx-file-input'),
  selectorView: document.getElementById('module-selector-view'),
  anatomyGrid: document.getElementById('anatomy-grid'),
  workspaceView: document.getElementById('workspace-view'),

  // Panel izquierdo
  startCalibBtn: document.getElementById('start-calib-btn'),
  calibStatusBadge: document.getElementById('calib-status-badge'),
  moduleToolsList: document.getElementById('module-tools-list'),
  brightnessSlider: document.getElementById('brightness-slider'),
  brightnessVal: document.getElementById('brightness-val'),
  contrastSlider: document.getElementById('contrast-slider'),
  contrastVal: document.getElementById('contrast-val'),
  invertRxBtn: document.getElementById('invert-rx-btn'),
  resetViewBtn: document.getElementById('reset-view-btn'),

  // Lienzo y guía
  canvasStage: document.getElementById('canvas-stage'),
  canvas: document.getElementById('trauma-canvas'),
  emptyCanvasState: document.getElementById('empty-canvas-state'),
  emptyModuleIcon: document.getElementById('empty-module-icon'),
  emptyModuleTitle: document.getElementById('empty-module-title'),
  centerUploadBtn: document.getElementById('center-upload-btn'),
  measurementGuide: document.getElementById('measurement-guide'),
  guideTitle: document.getElementById('guide-title'),
  closeGuideBtn: document.getElementById('close-guide-btn'),
  guideDiagram: document.getElementById('guide-diagram'),
  guideInstruction: document.getElementById('guide-instruction'),

  // Barra inferior y resultados
  toolPromptText: document.getElementById('tool-prompt-text'),
  zoomIndicator: document.getElementById('zoom-indicator'),
  zoomOutBtn: document.getElementById('zoom-out-btn'),
  zoomInBtn: document.getElementById('zoom-in-btn'),
  undoBtn: document.getElementById('undo-btn'),
  clearAllBtn: document.getElementById('clear-all-btn'),
  resultsList: document.getElementById('results-list')
};

/* ============================================================
   INSTANCIAS DEL MOTOR (CANVAS + CALIBRACIÓN)
   ============================================================ */
const calibration = new CalibrationManager();

const engine = new CanvasEngine(dom.canvas, dom.canvasStage, {
  onImageLoaded: (_img, fileName) => {
    dom.emptyCanvasState.classList.add('hidden');
    resetImageControlsUI();
    calibration.reset();
    updateCalibrationBadge();
    state.measurements = [];
    state.draftPoints = [];
    renderResultsPanel();
    setPrompt(`Radiografía "${fileName}" cargada localmente. Calibre o seleccione una medición.`);
  },
  onZoomChange: (scale) => {
    dom.zoomIndicator.textContent = `${Math.round(scale * 100)}%`;
  },
  onRenderOverlay: (ctx, eng) => {
    renderAllOverlays(ctx, eng);
  },
  onPointerDown: ({ imgPt }) => {
    handleCanvasClick(imgPt);
  },
  onPointerMove: ({ imgPt }) => {
    handleCanvasMove(imgPt);
  }
});

/* ============================================================
   1. AVISO LEGAL CON SCROLL OBLIGATORIO
   ============================================================ */
function initDisclaimer() {
  const box = dom.disclaimerScrollBox;
  const checkScroll = () => {
    const reachedBottom = box.scrollTop + box.clientHeight >= box.scrollHeight - 12;
    if (reachedBottom) {
      dom.acceptDisclaimerBtn.disabled = false;
      dom.scrollHint.textContent = 'Documento leído. Ya puede aceptar y continuar ✓';
      dom.scrollHint.classList.add('ready');
    }
  };

  box.addEventListener('scroll', checkScroll);
  // Verificar al inicio por si la pantalla es grande y no requiere scroll
  requestAnimationFrame(checkScroll);

  dom.acceptDisclaimerBtn.addEventListener('click', () => {
    dom.disclaimerModal.classList.remove('active');
  });
}

/* ============================================================
   2. SELECTOR ANATÓMICO (TARJETAS CON SVG)
   ============================================================ */
function renderAnatomySelector() {
  dom.anatomyGrid.innerHTML = '';

  ANATOMY_REGIONS.forEach((region) => {
    const hasDedicated = Boolean(MODULE_REGISTRY[region.id]);
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'anatomy-card';

    card.innerHTML = `
      <div class="anatomy-card-icon">${region.svg}</div>
      <div class="anatomy-card-body">
        <div class="anatomy-card-header">
          <span class="anatomy-card-title">${region.name}</span>
          <span class="anatomy-card-badge ${hasDedicated ? '' : 'upcoming'}">
            ${hasDedicated ? 'Módulo Activo' : 'Herram. Base'}
          </span>
        </div>
        <p class="anatomy-card-desc">${region.description}</p>
        <div class="anatomy-card-tags">
          ${region.tags.map((t) => `<span class="anatomy-tag">${t}</span>`).join('')}
        </div>
      </div>
    `;

    card.addEventListener('click', () => openRegionWorkspace(region.id));
    dom.anatomyGrid.appendChild(card);
  });
}

function openRegionWorkspace(regionId) {
  const region = getRegionById(regionId);
  state.currentRegionId = region.id;
  state.activeTool = null;
  state.draftPoints = [];
  state.hoverPoint = null;
  calibration.cancel();

  // Cambiar vistas
  dom.selectorView.classList.add('hidden');
  dom.workspaceView.classList.remove('hidden');

  // Topbar
  dom.activeModulePill.textContent = region.shortName;
  dom.activeModulePill.classList.remove('hidden');
  dom.changeRegionBtn.classList.remove('hidden');
  dom.topbarUploadLabel.classList.remove('hidden');

  // Estado vacío del lienzo
  dom.emptyModuleIcon.innerHTML = region.svg;
  dom.emptyModuleTitle.textContent = region.name;

  // Cargar herramientas del módulo
  renderModuleTools(region.id);
  hideGuide();

  // Recalcular tamaño del canvas tras mostrarse
  requestAnimationFrame(() => {
    engine.resize();
    if (engine.hasImage()) {
      engine.render();
      setPrompt(`Módulo ${region.shortName} activo. Seleccione una medición en el panel izquierdo.`);
    } else {
      setPrompt(`Módulo ${region.shortName} listo. Cargue una radiografía desde su dispositivo.`);
    }
  });
}

function goHomeSelector() {
  state.activeTool = null;
  state.draftPoints = [];
  calibration.cancel();
  hideGuide();

  dom.workspaceView.classList.add('hidden');
  dom.selectorView.classList.remove('hidden');
  dom.activeModulePill.classList.add('hidden');
  dom.changeRegionBtn.classList.add('hidden');
  dom.topbarUploadLabel.classList.add('hidden');
}

/* ============================================================
   3. HERRAMIENTAS DEL MÓDULO ACTIVO
   ============================================================ */
function getToolsForRegion(regionId) {
  const dedicated = MODULE_REGISTRY[regionId]?.tools || [];
  return [...dedicated, ...UNIVERSAL_TOOLS];
}

function renderModuleTools(regionId) {
  dom.moduleToolsList.innerHTML = '';
  const dedicated = MODULE_REGISTRY[regionId]?.tools || [];

  const appendBtn = (tool) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tool-btn';
    btn.dataset.toolId = tool.id;
    btn.innerHTML = `
      <span class="tool-icon">${tool.icon || '📐'}</span>
      <span class="tool-label">${tool.name}</span>
      ${tool.requiresCalibration ? '<span class="soon-tag">mm</span>' : ''}
    `;
    btn.addEventListener('click', () => selectTool(tool));
    dom.moduleToolsList.appendChild(btn);
  };

  dedicated.forEach(appendBtn);

  if (dedicated.length > 0) {
    const sep = document.createElement('div');
    sep.style.cssText = 'margin: 8px 0 4px; font-size: 11px; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px;';
    sep.textContent = 'Generales';
    dom.moduleToolsList.appendChild(sep);
  }

  UNIVERSAL_TOOLS.forEach(appendBtn);
}

function selectTool(tool) {
  if (!engine.hasImage()) {
    setPrompt('Primero cargue una radiografía local para activar las mediciones.');
    return;
  }

  if (tool.requiresCalibration && !calibration.isCalibrated()) {
    setPrompt(`"${tool.name}" mide en milímetros. Pulse primero "Calibrar Escala (mm)" arriba.`);
    dom.startCalibBtn.classList.add('active');
    setTimeout(() => dom.startCalibBtn.classList.remove('active'), 900);
    return;
  }

  calibration.cancel();
  dom.startCalibBtn.classList.remove('active');

  state.activeTool = tool;
  state.draftPoints = [];
  state.hoverPoint = null;

  highlightActiveToolButton(tool.id);
  showGuide(tool);
  setPrompt(tool.promptSteps?.[0] || `Marque ${tool.pointsRequired} puntos para ${tool.name}.`);
  engine.render();
}

function highlightActiveToolButton(toolId) {
  dom.moduleToolsList.querySelectorAll('.tool-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.toolId === toolId);
  });
}

function showGuide(tool) {
  dom.guideTitle.textContent = tool.name;
  dom.guideDiagram.innerHTML = tool.guideSvg || '';
  dom.guideInstruction.textContent = tool.guideText || '';
  dom.measurementGuide.classList.remove('hidden');
}

function hideGuide() {
  dom.measurementGuide.classList.add('hidden');
}

/* ============================================================
   4. INTERACCIÓN SOBRE EL LIENZO (CALIBRACIÓN + MEDICIONES)
   ============================================================ */
function handleCanvasClick(imgPt) {
  // Prioridad 1: Modo calibración activo
  if (calibration.isActive) {
    const res = calibration.handlePointerDown(imgPt);
    if (res.status === 'first-point') {
      setPrompt('Calibración (2/2): Marque el extremo opuesto del objeto de referencia.');
    } else if (res.status === 'too-short') {
      setPrompt('Línea demasiado corta. Marque el extremo opuesto con mayor precisión.');
    } else if (res.status === 'ready-for-input') {
      dom.startCalibBtn.classList.remove('active');
      openCalibrationModal(res.pixelDistance);
    }
    engine.render();
    return;
  }

  // Prioridad 2: Herramienta de medición activa
  const tool = state.activeTool;
  if (!tool) return;

  state.draftPoints.push({ x: imgPt.x, y: imgPt.y });
  const count = state.draftPoints.length;

  if (count < tool.pointsRequired) {
    const nextStep = tool.promptSteps?.[count] || `Paso ${count + 1}/${tool.pointsRequired}: Marque el siguiente punto.`;
    setPrompt(nextStep);
    engine.render();
    return;
  }

  // Medición completada: calcular resultado y pérdida anatómica
  const result = tool.calculate(state.draftPoints, calibration);
  state.measurements.push({
    id: state.nextMeasurementId++,
    tool,
    points: [...state.draftPoints],
    result
  });

  state.draftPoints = [];
  state.hoverPoint = null;

  renderResultsPanel();
  setPrompt(`${tool.name}: ${result.displayValue}. Puede repetir la medición o elegir otra herramienta.`);
  engine.render();
}

function handleCanvasMove(imgPt) {
  if (calibration.isActive) {
    if (calibration.handlePointerMove(imgPt)) {
      engine.render();
    }
    return;
  }

  if (state.activeTool && state.draftPoints.length > 0) {
    state.hoverPoint = { x: imgPt.x, y: imgPt.y };
    engine.render();
  }
}

/* ============================================================
   5. RENDERIZADO DE CAPAS EN EL CANVAS
   ============================================================ */
function renderAllOverlays(ctx, eng) {
  // 1. Calibración
  calibration.draw(ctx, eng);

  // 2. Mediciones finalizadas
  state.measurements.forEach((m) => {
    if (typeof m.tool.draw === 'function') {
      m.tool.draw(ctx, eng, m);
    }
  });

  // 3. Puntos en borrador (trazo en progreso)
  if (state.activeTool && state.draftPoints.length > 0) {
    const pts = state.draftPoints;
    const labels = state.activeTool.pointLabels || [];

    // Líneas guía entre pares de puntos (P1-P2 y P3-P4 en herramientas de 4 pts, o secuencial en 2-3 pts)
    if (state.activeTool.pointsRequired === 4) {
      if (pts.length >= 2) {
        drawSegment(ctx, eng, pts[0], pts[1], { color: '#38bdf8', width: 1.8, dashed: true });
      }
      if (pts.length === 1 && state.hoverPoint) {
        drawSegment(ctx, eng, pts[0], state.hoverPoint, { color: '#38bdf8', width: 1.4, dashed: true });
      }
      if (pts.length === 3 && state.hoverPoint) {
        drawSegment(ctx, eng, pts[2], state.hoverPoint, { color: '#f59e0b', width: 1.4, dashed: true });
      }
    } else {
      for (let i = 0; i < pts.length - 1; i++) {
        drawSegment(ctx, eng, pts[i], pts[i + 1], { color: '#38bdf8', width: 1.8, dashed: true });
      }
      if (state.hoverPoint) {
        drawSegment(ctx, eng, pts[pts.length - 1], state.hoverPoint, { color: '#38bdf8', width: 1.4, dashed: true });
      }
    }

    pts.forEach((pt, idx) => {
      const color = idx < 2 ? '#38bdf8' : '#f59e0b';
      drawPoint(ctx, eng, pt, color, labels[idx] || `P${idx + 1}`);
    });
  }
}

/* ============================================================
   6. PANEL DERECHO: RESULTADOS Y PÉRDIDA ANATÓMICA
   ============================================================ */
function renderResultsPanel() {
  if (state.measurements.length === 0) {
    dom.resultsList.innerHTML = `
      <div class="results-empty">
        Aún no hay mediciones trazadas en esta radiografía.
      </div>
    `;
    return;
  }

  dom.resultsList.innerHTML = '';

  state.measurements.forEach((m) => {
    const card = document.createElement('div');
    const statusClass =
      m.result.status === 'normal'
        ? 'status-normal'
        : m.result.status === 'mild'
        ? 'status-mild'
        : m.result.status === 'severe'
        ? 'status-severe'
        : '';

    card.className = `result-card ${statusClass}`;
    card.innerHTML = `
      <div class="result-card-top">
        <span class="result-name">${m.tool.name}</span>
        <button type="button" class="result-delete-btn" title="Eliminar medición">×</button>
      </div>
      <div class="result-value-row">
        <span class="result-measured">${m.result.displayValue}</span>
        <span class="result-normal">Normal: ${m.result.normalText}</span>
      </div>
      <div class="result-deficit">${m.result.deficitText}</div>
    `;

    card.querySelector('.result-delete-btn').addEventListener('click', () => {
      state.measurements = state.measurements.filter((item) => item.id !== m.id);
      renderResultsPanel();
      engine.render();
    });

    dom.resultsList.appendChild(card);
  });
}

/* ============================================================
   7. FLUJO DEL MODAL DE CALIBRACIÓN
   ============================================================ */
function openCalibrationModal(pixelDistance) {
  dom.calibPixelInfo.textContent = `Distancia medida en la imagen: ${pixelDistance.toFixed(1)} px`;
  dom.calibModal.classList.add('active');
  dom.calibMmInput.focus();
  dom.calibMmInput.select();
}

function closeCalibrationModal(discard = true) {
  dom.calibModal.classList.remove('active');
  if (discard) {
    calibration.discardPending();
    engine.render();
  }
}

function updateCalibrationBadge() {
  if (calibration.isCalibrated()) {
    const ref = calibration.referenceLine;
    dom.calibStatusBadge.className = 'status-badge status-ok';
    dom.calibStatusBadge.textContent = `Calibrado (${ref.realMm} mm · ${calibration.pixelsPerMm.toFixed(2)} px/mm)`;
  } else {
    dom.calibStatusBadge.className = 'status-badge status-warn';
    dom.calibStatusBadge.textContent = 'Sin calibrar (solo ángulos)';
  }
}

/* ============================================================
   8. UTILIDADES Y ENLACE DE EVENTOS DE INTERFAZ
   ============================================================ */
function setPrompt(text) {
  dom.toolPromptText.textContent = text;
}

function resetImageControlsUI() {
  dom.brightnessSlider.value = 100;
  dom.brightnessVal.textContent = '100%';
  dom.contrastSlider.value = 100;
  dom.contrastVal.textContent = '100%';
  dom.invertRxBtn.classList.remove('active');
}

function bindUIEvents() {
  // Navegación
  dom.goHomeBtn.addEventListener('click', goHomeSelector);
  dom.changeRegionBtn.addEventListener('click', goHomeSelector);

  // Carga local de radiografía
  dom.centerUploadBtn.addEventListener('click', () => dom.rxFileInput.click());
  dom.rxFileInput.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (file) {
      engine.loadFile(file);
      e.target.value = '';
    }
  });

  // Botón de iniciar calibración
  dom.startCalibBtn.addEventListener('click', () => {
    if (!engine.hasImage()) {
      setPrompt('Cargue primero una radiografía local para calibrar la escala.');
      return;
    }

    state.activeTool = null;
    state.draftPoints = [];
    highlightActiveToolButton(null);
    hideGuide();

    calibration.start();
    dom.startCalibBtn.classList.add('active');
    setPrompt('Calibración (1/2): Marque un extremo de la esfera (25 mm), regla o implante de referencia.');
    engine.render();
  });

  // Chips de medidas rápidas en el modal de calibración
  dom.calibPresetBtns.forEach((chip) => {
    chip.addEventListener('click', () => {
      dom.calibMmInput.value = chip.dataset.mm;
      dom.calibPresetBtns.forEach((c) => c.classList.remove('active'));
      chip.classList.add('active');
    });
  });

  dom.closeCalibModal.addEventListener('click', () => closeCalibrationModal(true));
  dom.cancelCalibBtn.addEventListener('click', () => closeCalibrationModal(true));

  dom.confirmCalibBtn.addEventListener('click', () => {
    const mmValue = parseFloat(dom.calibMmInput.value);
    const res = calibration.applyCalibration(mmValue);
    if (!res) {
      dom.calibMmInput.focus();
      return;
    }

    closeCalibrationModal(false);
    updateCalibrationBadge();

    // Recalcular mediciones en mm existentes si el usuario recalibró
    state.measurements.forEach((m) => {
      if (m.tool.requiresCalibration) {
        m.result = m.tool.calculate(m.points, calibration);
      }
    });
    renderResultsPanel();
    setPrompt(`Escala calibrada (${res.realMm} mm). Ya están habilitadas todas las mediciones en milímetros.`);
    engine.render();
  });

  // Ajustes de imagen radiográfica
  dom.brightnessSlider.addEventListener('input', (e) => {
    dom.brightnessVal.textContent = `${e.target.value}%`;
    engine.setBrightness(e.target.value);
  });

  dom.contrastSlider.addEventListener('input', (e) => {
    dom.contrastVal.textContent = `${e.target.value}%`;
    engine.setContrast(e.target.value);
  });

  dom.invertRxBtn.addEventListener('click', () => {
    if (!engine.hasImage()) return;
    const isInv = engine.toggleInvert();
    dom.invertRxBtn.textContent = isInv ? 'Normal' : 'Invertir';
  });

  dom.resetViewBtn.addEventListener('click', () => engine.fitToScreen());

  // Guía flotante
  dom.closeGuideBtn.addEventListener('click', hideGuide);

  // Controles de barra inferior
  dom.zoomInBtn.addEventListener('click', () => engine.zoomAt(1.2));
  dom.zoomOutBtn.addEventListener('click', () => engine.zoomAt(1 / 1.2));

  dom.undoBtn.addEventListener('click', () => {
    if (calibration.isActive && calibration.draftPoints.length > 0) {
      calibration.draftPoints.pop();
      setPrompt('Calibración (1/2): Marque el primer extremo del objeto de referencia.');
      engine.render();
      return;
    }

    if (state.draftPoints.length > 0) {
      state.draftPoints.pop();
      const idx = state.draftPoints.length;
      setPrompt(state.activeTool?.promptSteps?.[idx] || 'Punto deshecho. Continúe marcando.');
      engine.render();
      return;
    }

    if (state.measurements.length > 0) {
      state.measurements.pop();
      renderResultsPanel();
      setPrompt('Última medición eliminada.');
      engine.render();
    }
  });

  dom.clearAllBtn.addEventListener('click', () => {
    state.draftPoints = [];
    state.measurements = [];
    renderResultsPanel();
    setPrompt('Mediciones limpiadas. La calibración actual se conserva.');
    engine.render();
  });

  // Tecla Escape cancela el trazado en progreso
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (dom.calibModal.classList.contains('active')) {
        closeCalibrationModal(true);
        return;
      }
      if (calibration.isActive) {
        calibration.cancel();
        dom.startCalibBtn.classList.remove('active');
        setPrompt('Calibración cancelada.');
        engine.render();
        return;
      }
      if (state.draftPoints.length > 0) {
        state.draftPoints = [];
        setPrompt('Trazo cancelado.');
        engine.render();
      }
    }
  });
}

/* ============================================================
   INICIALIZACIÓN
   ============================================================ */
initDisclaimer();
renderAnatomySelector();
bindUIEvents();
