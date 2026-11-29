/**
 * TraumaPlan — Controlador Principal de la Aplicación (app.js)
 * Conecta intro animada, emblema traumatológico, aviso legal, selector anatómico,
 * lienzo con rotación/pan libre, calibración en mm, 32 colores automáticos,
 * cuadros movibles, menú contextual (clic derecho) y módulos por región.
 */

import { ANATOMY_REGIONS, getRegionById } from './data/anatomyIcons.js';
import { CanvasEngine } from './core/canvasEngine.js';
import { CalibrationManager } from './core/calibration.js';
import { PointEditor } from './core/pointEditor.js';
import { playSplashIntro } from './core/splashIntro.js';
import {
  TRAUMA_LOGO_SVG,
  getNextMeasurementColor,
  MeasurementContextMenu
} from './core/measurementStyle.js';
import {
  angle3Points,
  angleBetweenLines,
  midpoint,
  drawPoint,
  drawSegment,
  drawExtendedAxis,
  drawMeasurementBox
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
      const color = m.color || '#38bdf8';
      const lw = m.lineWidth || 2.2;

      drawSegment(ctx, engine, a, v, { color, width: lw });
      drawSegment(ctx, engine, v, b, { color, width: lw });
      drawPoint(ctx, engine, a, color, 'A');
      drawPoint(ctx, engine, v, color, 'V');
      drawPoint(ctx, engine, b, color, 'B');

      drawMeasurementBox(ctx, engine, m, v, {
        color,
        title: 'Ángulo Libre'
      });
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
      const color = m.color || '#38bdf8';
      const lw = m.lineWidth || 2.2;

      drawExtendedAxis(ctx, engine, p1, p2, 35, { color, width: lw, dashed: false });
      drawExtendedAxis(ctx, engine, p3, p4, 35, { color, width: lw, dashed: true });
      drawPoint(ctx, engine, p1, color, 'A1');
      drawPoint(ctx, engine, p2, color, 'A2');
      drawPoint(ctx, engine, p3, color, 'B1');
      drawPoint(ctx, engine, p4, color, 'B2');

      drawMeasurementBox(ctx, engine, m, midpoint(p2, p3), {
        color,
        title: 'Ángulo 2 Ejes'
      });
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
      const color = m.color || '#10b981';
      const lw = m.lineWidth || 2.2;

      drawSegment(ctx, engine, p1, p2, { color, width: lw });
      drawPoint(ctx, engine, p1, color, 'P1');
      drawPoint(ctx, engine, p2, color, 'P2');

      drawMeasurementBox(ctx, engine, m, midpoint(p1, p2), {
        color,
        title: 'Distancia'
      });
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
  measurements: [], // { id, tool, points, result, color, lineWidth, fontSize, customName, labelPos }
  nextMeasurementId: 1,
  colorCounter: 0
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
  rotationSlider: document.getElementById('rotation-slider'),
  rotationVal: document.getElementById('rotation-val'),
  rotateLeftBtn: document.getElementById('rotate-left-btn'),
  rotateResetBtn: document.getElementById('rotate-reset-btn'),
  rotateRightBtn: document.getElementById('rotate-right-btn'),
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
   INSTANCIAS DEL MOTOR
   ============================================================ */
const calibration = new CalibrationManager();
const pointEditor = new PointEditor();

const contextMenu = new MeasurementContextMenu({
  onChange: () => {
    renderResultsPanel();
    engine.render();
  },
  onDelete: (measurement) => {
    state.measurements = state.measurements.filter((item) => item.id !== measurement.id);
    pointEditor.clear();
    renderResultsPanel();
    setPrompt('Medición eliminada.');
    engine.render();
  }
});

const engine = new CanvasEngine(dom.canvas, dom.canvasStage, {
  onImageLoaded: (_img, fileName) => {
    dom.emptyCanvasState.classList.add('hidden');
    resetImageControlsUI();
    calibration.reset();
    pointEditor.clear();
    contextMenu.close();
    deactivateCurrentTool();
    updateCalibrationBadge();
    state.measurements = [];
    state.colorCounter = 0;
    renderResultsPanel();
    updateCanvasCursor();
    setPrompt(`Radiografía "${fileName}" cargada localmente. Arrastre el fondo para moverla o elija una medición.`);
  },
  onZoomChange: (scale) => {
    dom.zoomIndicator.textContent = `${Math.round(scale * 100)}%`;
  },
  onRotationChange: (deg) => {
    if (dom.rotationSlider) dom.rotationSlider.value = Math.round(deg);
    if (dom.rotationVal) dom.rotationVal.textContent = `${Math.round(deg)}°`;
  },
  onRenderOverlay: (ctx, eng) => {
    renderAllOverlays(ctx, eng);
  },
  onPointerDown: ({ screenPt, imgPt, originalEvent }) => {
    handleCanvasPointerDown(screenPt, imgPt, originalEvent);
  },
  onPointerMove: ({ screenPt, imgPt, originalEvent }) => {
    handleCanvasPointerMove(screenPt, imgPt, originalEvent);
  },
  onPointerUp: () => {
    handleCanvasPointerUp();
  },
  onContextMenu: ({ screenPt, clientX, clientY }) => {
    handleCanvasContextMenu(screenPt, clientX, clientY);
  }
});

/* ============================================================
   0. EMBLEMA TRAUMATOLÓGICO EN TODA LA INTERFAZ
   ============================================================ */
function injectBrandLogos() {
  document.querySelectorAll('.brand-logo-slot').forEach((slot, idx) => {
    slot.innerHTML = TRAUMA_LOGO_SVG
      .replace(/tpBoneGrad/g, `tpBoneGrad_${idx}`)
      .replace(/tpPlateGrad/g, `tpPlateGrad_${idx}`);
  });
}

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
  deactivateCurrentTool();
  calibration.cancel();
  pointEditor.clear();
  contextMenu.close();

  dom.selectorView.classList.add('hidden');
  dom.workspaceView.classList.remove('hidden');

  dom.activeModulePill.textContent = region.shortName;
  dom.activeModulePill.classList.remove('hidden');
  dom.changeRegionBtn.classList.remove('hidden');
  dom.topbarUploadLabel.classList.remove('hidden');

  dom.emptyModuleIcon.innerHTML = region.svg;
  dom.emptyModuleTitle.textContent = region.name;

  renderModuleTools(region.id);
  updateCanvasCursor();

  requestAnimationFrame(() => {
    engine.resize();
    if (engine.hasImage()) {
      engine.render();
      setPrompt(`Módulo ${region.shortName} activo. Seleccione una medición o arrastre puntos y cuadros.`);
    } else {
      setPrompt(`Módulo ${region.shortName} listo. Cargue una radiografía desde su dispositivo.`);
    }
  });
}

function goHomeSelector() {
  deactivateCurrentTool();
  calibration.cancel();
  pointEditor.clear();
  contextMenu.close();

  dom.workspaceView.classList.add('hidden');
  dom.selectorView.classList.remove('hidden');
  dom.activeModulePill.classList.add('hidden');
  dom.changeRegionBtn.classList.add('hidden');
  dom.topbarUploadLabel.classList.add('hidden');
}

/* ============================================================
   3. HERRAMIENTAS DEL MÓDULO ACTIVO
   ============================================================ */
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

  contextMenu.close();

  if (state.activeTool && state.activeTool.id === tool.id) {
    deactivateCurrentTool();
    setPrompt('Modo edición libre: mueva puntos, saque cuadros fuera de la Rx o arrastre el fondo para mover la imagen.');
    engine.render();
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
  pointEditor.clear();

  state.activeTool = tool;
  state.draftPoints = [];
  state.hoverPoint = null;

  highlightActiveToolButton(tool.id);
  showGuide(tool);
  updateCanvasCursor();
  setPrompt(tool.promptSteps?.[0] || `Marque ${tool.pointsRequired} puntos para ${tool.name}.`);
  engine.render();
}

function deactivateCurrentTool() {
  state.activeTool = null;
  state.draftPoints = [];
  state.hoverPoint = null;
  highlightActiveToolButton(null);
  hideGuide();
  updateCanvasCursor();
}

function highlightActiveToolButton(toolId) {
  dom.moduleToolsList.querySelectorAll('.tool-btn').forEach((btn) => {
    btn.classList.toggle('active', Boolean(toolId) && btn.dataset.toolId === toolId);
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

function updateCanvasCursor() {
  if (engine.spacePressed) return;
  const editorCursor = pointEditor.getCursor();
  if (editorCursor) {
    dom.canvas.style.cursor = editorCursor;
    return;
  }
  if (calibration.isActive || state.activeTool) {
    dom.canvas.style.cursor = 'crosshair';
    return;
  }
  dom.canvas.style.cursor = engine.hasImage() ? 'grab' : 'default';
}

/* ============================================================
   4. INTERACCIÓN SOBRE EL LIENZO
   ============================================================ */
function handleCanvasPointerDown(screenPt, imgPt, originalEvent) {
  const pointerType = originalEvent?.pointerType || 'mouse';
  if (contextMenu.isOpen()) {
    contextMenu.close();
  }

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
    updateCanvasCursor();
    engine.render();
    return;
  }

  // Prioridad 2: Modo edición libre (sin herramienta activa)
  if (!state.activeTool) {
    // 2a. Intentar agarrar un cuadro de resultado, un punto o la calibración
    const startedDrag = pointEditor.tryStartDrag(
      screenPt,
      state.measurements,
      calibration,
      engine,
      pointerType
    );
    if (startedDrag) {
      const msg =
        pointEditor.draggingTarget?.type === 'label'
          ? 'Arrastre el cuadro de resultado libremente (puede sacarlo fuera de la radiografía).'
          : 'Arrastre el punto para afinar la medición. Suelte para fijar la nueva posición.';
      setPrompt(msg);
      updateCanvasCursor();
      engine.render();
      return;
    }

    // 2b. Si hizo clic izquierdo en zona vacía -> mover (pan) la radiografía
    engine.startPan(screenPt);
    return;
  }

  // Prioridad 3: Herramienta de medición activa -> registrar punto
  const tool = state.activeTool;
  state.draftPoints.push({ x: imgPt.x, y: imgPt.y });
  const count = state.draftPoints.length;

  if (count < tool.pointsRequired) {
    const nextStep = tool.promptSteps?.[count] || `Paso ${count + 1}/${tool.pointsRequired}: Marque el siguiente punto.`;
    setPrompt(nextStep);
    engine.render();
    return;
  }

  // Medición completada: asignar color único de la paleta de 32 tonos y desactivar herramienta
  const assignedColor = getNextMeasurementColor(state.colorCounter++);
  const result = tool.calculate(state.draftPoints, calibration);

  state.measurements.push({
    id: state.nextMeasurementId++,
    tool,
    points: [...state.draftPoints],
    result,
    color: assignedColor,
    lineWidth: 2.2,
    fontSize: 12,
    customName: '',
    labelPos: null
  });

  deactivateCurrentTool();
  renderResultsPanel();
  setPrompt(`${tool.name}: ${result.displayValue} — Arrastre el cuadro fuera de la Rx o haga clic derecho para editar color/grosor/nombre.`);
  engine.render();
}

function handleCanvasPointerMove(screenPt, imgPt, originalEvent) {
  const pointerType = originalEvent?.pointerType || 'mouse';

  // 1. Arrastrando un cuadro de resultado o un punto -> actualizar en vivo
  if (pointEditor.isDragging()) {
    const res = pointEditor.updateDrag(screenPt, imgPt, state.measurements, calibration, engine);
    if (res.updated) {
      if (res.recalibrated) {
        updateCalibrationBadge();
      }
      if (!res.isLabelMove) {
        renderResultsPanel();
      }
      engine.render();
    }
    return;
  }

  // 2. Calibración en curso
  if (calibration.isActive) {
    if (calibration.handlePointerMove(imgPt)) {
      engine.render();
    }
    return;
  }

  // 3. Trazo de nueva medición en curso
  if (state.activeTool && state.draftPoints.length > 0) {
    state.hoverPoint = { x: imgPt.x, y: imgPt.y };
    engine.render();
    return;
  }

  // 4. Modo edición libre -> resaltar cuadro o punto cercano bajo el cursor
  if (!state.activeTool) {
    const hoverChanged = pointEditor.updateHover(
      screenPt,
      state.measurements,
      calibration,
      engine,
      pointerType
    );
    updateCanvasCursor();
    if (hoverChanged) {
      engine.render();
    }
  }
}

function handleCanvasPointerUp() {
  if (pointEditor.isDragging()) {
    const { moved, type } = pointEditor.endDrag();
    updateCanvasCursor();
    if (moved) {
      setPrompt(
        type === 'label'
          ? 'Cuadro de resultado reubicado. Clic derecho para editar nombre, color o grosor.'
          : 'Medición ajustada correctamente. Clic derecho sobre ella para editar estilo.'
      );
    }
    engine.render();
  }
}

function handleCanvasContextMenu(screenPt, clientX, clientY) {
  if (calibration.isActive || state.activeTool) return;

  const targetMeasurement = pointEditor.findMeasurementAt(screenPt, state.measurements, engine);
  if (targetMeasurement) {
    contextMenu.open(targetMeasurement, clientX, clientY);
  } else {
    contextMenu.close();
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

  // 3. Puntos en borrador (trazo en progreso con el color que le corresponderá)
  if (state.activeTool && state.draftPoints.length > 0) {
    const pts = state.draftPoints;
    const labels = state.activeTool.pointLabels || [];
    const previewColor = getNextMeasurementColor(state.colorCounter);

    if (state.activeTool.pointsRequired === 4) {
      if (pts.length >= 2) {
        drawSegment(ctx, eng, pts[0], pts[1], { color: previewColor, width: 1.8, dashed: true });
      }
      if (pts.length === 1 && state.hoverPoint) {
        drawSegment(ctx, eng, pts[0], state.hoverPoint, { color: previewColor, width: 1.4, dashed: true });
      }
      if (pts.length === 3 && state.hoverPoint) {
        drawSegment(ctx, eng, pts[2], state.hoverPoint, { color: previewColor, width: 1.4, dashed: true });
      }
    } else {
      for (let i = 0; i < pts.length - 1; i++) {
        drawSegment(ctx, eng, pts[i], pts[i + 1], { color: previewColor, width: 1.8, dashed: true });
      }
      if (state.hoverPoint) {
        drawSegment(ctx, eng, pts[pts.length - 1], state.hoverPoint, { color: previewColor, width: 1.4, dashed: true });
      }
    }

    pts.forEach((pt, idx) => {
      drawPoint(ctx, eng, pt, previewColor, labels[idx] || `P${idx + 1}`);
    });
  }

  // 4. Halo / mira del editor de puntos y cuadros
  pointEditor.draw(ctx, eng);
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

    const displayName = m.customName || m.tool.name;
    const dotColor = m.color || '#38bdf8';

    card.className = `result-card ${statusClass}`;
    card.innerHTML = `
      <div class="result-card-top">
        <span class="result-name" style="display:flex;align-items:center;gap:7px;">
          <span style="width:10px;height:10px;border-radius:50%;background:${dotColor};display:inline-block;flex-shrink:0;"></span>
          <span>${displayName}</span>
        </span>
        <div style="display:flex;align-items:center;gap:4px;">
          <button type="button" class="result-edit-btn" title="Editar nombre, color y grosor" style="background:transparent;border:none;color:#94a3b8;cursor:pointer;font-size:13px;padding:2px 5px;border-radius:4px;">✎</button>
          <button type="button" class="result-delete-btn" title="Eliminar medición">×</button>
        </div>
      </div>
      <div class="result-value-row">
        <span class="result-measured">${m.result.displayValue}</span>
        <span class="result-normal">Normal: ${m.result.normalText}</span>
      </div>
      <div class="result-deficit">${m.result.deficitText}</div>
    `;

    card.querySelector('.result-edit-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      const rect = e.currentTarget.getBoundingClientRect();
      contextMenu.open(m, rect.left - 280, rect.top);
    });

    card.querySelector('.result-delete-btn').addEventListener('click', () => {
      state.measurements = state.measurements.filter((item) => item.id !== m.id);
      pointEditor.clear();
      contextMenu.close();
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
    updateCanvasCursor();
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
  if (dom.rotationSlider) dom.rotationSlider.value = 0;
  if (dom.rotationVal) dom.rotationVal.textContent = '0°';
  dom.invertRxBtn.textContent = 'Invertir';
}

function bindUIEvents() {
  dom.goHomeBtn.addEventListener('click', goHomeSelector);
  dom.changeRegionBtn.addEventListener('click', goHomeSelector);

  dom.centerUploadBtn.addEventListener('click', () => dom.rxFileInput.click());
  dom.rxFileInput.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (file) {
      engine.loadFile(file);
      e.target.value = '';
    }
  });

  // Calibración
  dom.startCalibBtn.addEventListener('click', () => {
    if (!engine.hasImage()) {
      setPrompt('Cargue primero una radiografía local para calibrar la escala.');
      return;
    }

    contextMenu.close();

    if (calibration.isActive) {
      calibration.cancel();
      dom.startCalibBtn.classList.remove('active');
      updateCanvasCursor();
      setPrompt('Calibración cancelada.');
      engine.render();
      return;
    }

    deactivateCurrentTool();
    pointEditor.clear();

    calibration.start();
    dom.startCalibBtn.classList.add('active');
    updateCanvasCursor();
    setPrompt('Calibración (1/2): Marque un extremo de la esfera (25 mm), regla o implante de referencia.');
    engine.render();
  });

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
    updateCanvasCursor();

    state.measurements.forEach((m) => {
      if (m.tool.requiresCalibration) {
        m.result = m.tool.calculate(m.points, calibration);
      }
    });
    renderResultsPanel();
    setPrompt(`Escala calibrada (${res.realMm} mm). Ya están habilitadas todas las mediciones en milímetros.`);
    engine.render();
  });

  // Ajustes de imagen radiográfica (brillo, contraste, rotación, inversión y centrar)
  dom.brightnessSlider.addEventListener('input', (e) => {
    dom.brightnessVal.textContent = `${e.target.value}%`;
    engine.setBrightness(e.target.value);
  });

  dom.contrastSlider.addEventListener('input', (e) => {
    dom.contrastVal.textContent = `${e.target.value}%`;
    engine.setContrast(e.target.value);
  });

  if (dom.rotationSlider) {
    dom.rotationSlider.addEventListener('input', (e) => {
      engine.setRotation(parseFloat(e.target.value));
    });
  }

  if (dom.rotateLeftBtn) {
    dom.rotateLeftBtn.addEventListener('click', () => engine.rotateBy(-90));
  }

  if (dom.rotateRightBtn) {
    dom.rotateRightBtn.addEventListener('click', () => engine.rotateBy(90));
  }

  if (dom.rotateResetBtn) {
    dom.rotateResetBtn.addEventListener('click', () => engine.setRotation(0));
  }

  dom.invertRxBtn.addEventListener('click', () => {
    if (!engine.hasImage()) return;
    const isInv = engine.toggleInvert();
    dom.invertRxBtn.textContent = isInv ? 'Normal' : 'Invertir';
  });

  dom.resetViewBtn.addEventListener('click', () => engine.fitToScreen());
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
      pointEditor.clear();
      contextMenu.close();
      renderResultsPanel();
      setPrompt('Última medición eliminada.');
      engine.render();
    }
  });

  dom.clearAllBtn.addEventListener('click', () => {
    deactivateCurrentTool();
    pointEditor.clear();
    contextMenu.close();
    state.measurements = [];
    state.colorCounter = 0;
    renderResultsPanel();
    setPrompt('Mediciones limpiadas. La calibración actual se conserva.');
    engine.render();
  });

  // Tecla Escape cancela modal, menú contextual, calibración o trazo activo
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (contextMenu.isOpen()) {
        contextMenu.close();
        return;
      }
      if (dom.calibModal.classList.contains('active')) {
        closeCalibrationModal(true);
        return;
      }
      if (calibration.isActive) {
        calibration.cancel();
        dom.startCalibBtn.classList.remove('active');
        updateCanvasCursor();
        setPrompt('Calibración cancelada.');
        engine.render();
        return;
      }
      if (state.activeTool) {
        deactivateCurrentTool();
        setPrompt('Trazo cancelado. Modo edición activo.');
        engine.render();
      }
    }
  });
}

/* ============================================================
   INICIALIZACIÓN
   ============================================================ */
injectBrandLogos();
initDisclaimer();
renderAnatomySelector();
bindUIEvents();
playSplashIntro();
