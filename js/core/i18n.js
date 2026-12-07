/**
 * TraumaPlan — Motor Bilingüe EN / ES (i18n.js)
 * - Inicia SIEMPRE en Inglés ('en') al abrir o recargar la aplicación.
 * - Incluye botón rápido de 1 toque/clic (🌐 EN | ES) en la barra superior
 *   y en el encabezado del Aviso Legal para cambiar al Español o volver al Inglés.
 * - Conserva el texto original en Español mediante WeakMap para restaurarlo sin pérdida
 *   y traduce automáticamente el DOM estático, paneles dinámicos, modales y documentos PDF/WhatsApp.
 */

let currentLang = 'en'; // Siempre inicia en Inglés
let isApplying = false;
let observer = null;
let rafScheduled = false;
const pendingRoots = new Set();

const origTextMap = new WeakMap();
const lastEnTextMap = new WeakMap();
const origAttrMap = new WeakMap();
const lastEnAttrMap = new WeakMap();

const TRANSLATABLE_ATTRS = ['title', 'placeholder', 'aria-label'];
const SKIP_TEXT_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA', 'CODE', 'PRE']);
const SKIP_ATTR_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'CODE', 'PRE']);

const I18N_STYLES = `
  .tp-lang-btn {
    display: inline-flex !important;
    align-items: center !important;
    gap: 4px !important;
    border: 1px solid rgba(56, 189, 248, 0.55) !important;
    background: rgba(14, 165, 233, 0.16) !important;
    color: #e0f2fe !important;
    font-weight: 800 !important;
    letter-spacing: 0.2px;
    padding: 4px 8px !important;
    border-radius: 7px !important;
    cursor: pointer;
    flex-shrink: 0 !important;
    white-space: nowrap !important;
    transition: background 0.15s ease, border-color 0.15s ease;
  }
  .tp-lang-btn:hover {
    background: rgba(14, 165, 233, 0.28) !important;
    border-color: #38bdf8 !important;
  }
  .tp-lang-btn .tp-lang-act {
    color: #38bdf8;
    text-decoration: underline;
    text-underline-offset: 2px;
  }
  .tp-lang-btn .tp-lang-dim {
    color: #94a3b8;
    font-weight: 600;
  }
  .tp-lang-btn-modal {
    margin-left: auto;
    font-size: 11px !important;
    padding: 4px 9px !important;
  }
`;

/* ============================================================
   1. DICCIONARIO EXACTO (ESPAÑOL → INGLÉS QUIRÚRGICO)
   ============================================================ */
const EXACT_ES_TO_EN = {
  // Título y Splash
  'TraumaPlan — Planificación Quirúrgica Traumatológica': 'TraumaPlan — Orthopedic Surgical Planning',
  'Planificación Quirúrgica Traumatológica': 'Orthopedic Surgical Planning',
  'Saltar intro →': 'Skip intro →',

  // Aviso Legal (Disclaimer Modal)
  'Aviso Legal y Uso Clínico — TraumaPlan': 'Legal Notice & Clinical Use — TraumaPlan',
  'Lea el documento completo hasta el final para habilitar la plataforma': 'Read the full document to the end to enable the platform',
  '1. Naturaleza de la Herramienta (Uso No Diagnóstico)': '1. Nature of the Tool (Non-Diagnostic Use)',
  'es una herramienta de apoyo académico, geométrico y de planificación quirúrgica preoperatoria diseñada exclusivamente para profesionales de la salud, cirujanos ortopedistas, traumatólogos y residentes en formación. Esta aplicación': 'is an academic, geometric, and preoperative surgical planning support tool designed exclusively for healthcare professionals, orthopedic trauma surgeons, and surgical residents. This application',
  'no constituye un dispositivo médico certificado': 'does not constitute a certified medical device',
  'ni emite diagnósticos médicos, prescripciones ni indicaciones quirúrgicas automatizadas.': 'and does not issue medical diagnoses, prescriptions, or automated surgical indications.',
  '2. Responsabilidad Profesional': '2. Professional Responsibility',
  'Todas las mediciones angulares, longitudes calibradas, cálculos de pérdida anatómica, localización de CORA, simulaciones de osteotomías, reducciones de fragmentos y plantillas genéricas de osteosíntesis son aproximaciones bidimensionales sujetas a la calidad, proyección y magnificación de la radiografía cargada. La decisión quirúrgica definitiva, la selección del implante real y la verificación intraoperatoria son responsabilidad exclusiva del médico tratante.': 'All angular measurements, calibrated lengths, anatomical loss calculations, CORA localization, osteotomy simulations, fragment reductions, and generic osteosynthesis templates are two-dimensional approximations subject to the quality, projection, and magnification of the loaded radiograph. Final surgical decisions, actual implant selection, and intraoperative verification are the sole responsibility of the attending physician.',
  '3. Privacidad y Almacenamiento 100% Local': '3. Privacy & 100% Local Storage',
  'TraumaPlan opera completamente de forma local en el navegador de su dispositivo.': 'TraumaPlan operates completely locally inside your device browser.',
  'Ninguna radiografía, imagen clínica ni dato de paciente es subido, transmitido ni almacenado en servidores externos o en la nube.': 'No radiograph, clinical image, or patient data is uploaded, transmitted, or stored on external or cloud servers.',
  'Los perfiles guardados y archivos .trauma permanecen exclusivamente en su dispositivo y pueden eliminarse en cualquier momento.': 'Saved profiles and .trauma files remain exclusively on your device and can be deleted at any time.',
  '4. Plantillas de Implantes y Propiedad Intelectual': '4. Implant Templates & Intellectual Property',
  'Las representaciones de placas, tornillos, clavos, bandas de tensión y fijadores externos incluidas en esta plataforma son esquemas geométricos paramétricos genéricos de referencia para estimación de dimensiones. No representan catálogos oficiales de ningún fabricante comercial específico.': 'The plates, screws, nails, tension bands, and external fixators included in this platform are generic parametric geometric reference templates for sizing estimation. They do not represent official catalogs of any specific commercial manufacturer.',
  '5. Aceptación de Términos': '5. Acceptance of Terms',
  'Al pulsar "Aceptar y Continuar", usted declara ser un profesional o estudiante del área médica, comprende las limitaciones inherentes a la planificación radiográfica 2D y asume total responsabilidad por la interpretación y uso clínico de los resultados obtenidos.': 'By clicking "Accept and Continue", you confirm that you are a medical professional or trainee, understand the inherent limitations of 2D radiographic planning, and assume full responsibility for the clinical interpretation and use of the results.',
  'Desplácese hasta el final del texto para aceptar ↓': 'Scroll to the bottom of the text to accept ↓',
  'Documento leído. Ya puede aceptar y continuar ✓': 'Document read. You may now accept and continue ✓',
  'Aviso legal informativo — pulse Aceptar para continuar': 'Informational legal notice — click Accept to continue',
  'Aceptar y Continuar': 'Accept and Continue',

  // Modal de Calibración
  'Calibrar Escala Radiográfica (mm / cm)': 'Calibrate Radiographic Scale (mm / cm)',
  'Indique la medida real del objeto de referencia trazado': 'Enter the actual size of the drawn reference object',
  'Esfera estándar (25 mm)': 'Standard sphere (25 mm)',
  'Esfera 30 mm': '30 mm sphere',
  'Regla (100 mm / 10 cm)': 'Ruler (100 mm / 10 cm)',
  'Longitud real de la línea trazada:': 'Actual length of the drawn line:',
  'Distancia medida en pantalla: 0 px': 'Measured distance on screen: 0 px',
  'Cancelar': 'Cancel',
  'Aplicar Calibración': 'Apply Calibration',
  'Cerrar': 'Close',

  // Barra Superior
  'Volver al selector anatómico': 'Return to anatomical selector',
  'Módulo activo': 'Active module',
  'Perfil clínico abierto': 'Open clinical profile',
  '👤 Paciente': '👤 Patient',
  '💾 Guardar': '💾 Save',
  '📄 Informe': '📄 Report',
  '📁 Perfiles': '📁 Profiles',
  '⚙️ Config': '⚙️ Settings',
  '● Local': '● Local',
  'Datos del paciente (Nombre, Edad, Cédula, Sexo y Planteamiento)': 'Patient details (Name, Age, ID, Sex & Plan)',
  'Guardar y exportar estudio (PNG, comparativo Pre/Post, archivo editable .trauma y PDF)': 'Save & export study (PNG, Pre/Post comparison, editable .trauma file & PDF)',
  'Generar Informe Clínico imprimible / PDF': 'Generate printable Clinical Report / PDF',
  'Perfiles y casos clínicos locales': 'Local clinical profiles & cases',
  'Configuraciones del especialista y de la plataforma': 'Specialist & platform settings',
  'Las radiografías se procesan únicamente en tu dispositivo': 'Radiographs are processed locally on your device only',

  // Selector Anatómico y 7 Regiones
  'Seleccione la Región Anatómica': 'Select Anatomical Region',
  'Cada módulo carga sus ángulos radiográficos específicos, valores normales de referencia, cálculo automático de pérdida anatómica y herramientas de planificación quirúrgica.': 'Each module loads its specific radiographic angles, normal reference ranges, automatic anatomical deficit calculations, and surgical planning tools.',
  'Hombro y Húmero Proximal': 'Shoulder & Proximal Humerus',
  'Hombro': 'Shoulder',
  'Cabeza humeral, tuberosidades, clavícula y articulación glenohumeral.': 'Humeral head, tuberosities, clavicle, and glenohumeral joint.',
  'Ángulo Crítico': 'Critical Angle',
  'Húmero Distal y Codo': 'Distal Humerus & Elbow',
  'Codo': 'Elbow',
  'Paleta humeral, cóndilos, olécranon y cabeza radial.': 'Distal humerus, condyles, olecranon, and radial head.',
  'Áng. Carga': 'Carrying Angle',
  'Línea Humeral Ant.': 'Ant. Humeral Line',
  'Radiocapitelar': 'Radiocapitellar',
  'Antebrazo y Muñeca': 'Forearm & Wrist',
  'Muñeca': 'Wrist',
  'Radio distal, cúbito distal, carpo y pérdidas de inclinación post-fractura.': 'Distal radius, distal ulna, carpus, and post-fracture alignment loss.',
  'Inclinación Radial': 'Radial Inclination',
  'Inclinación Volar': 'Volar Tilt',
  'Altura Radial': 'Radial Height',
  'Varianza Cubital': 'Ulnar Variance',
  'Diáfisis (Huesos Largos)': 'Diaphysis (Long Bones)',
  'Diáfisis': 'Diaphysis',
  'Fracturas diafisarias de fémur, tibia, húmero y cálculo de CORA.': 'Diaphyseal fractures of femur, tibia, humerus, and CORA calculation.',
  'Varo/Valgo': 'Varus/Valgus',
  'Acortamiento': 'Shortening',
  'Cadera y Pelvis': 'Hip & Pelvis',
  'Cadera': 'Hip',
  'Acetábulo, cuello femoral, región trocantérea y planificación de clavos/DHS.': 'Acetabulum, femoral neck, trochanteric region, and nail/DHS planning.',
  'Rodilla (Fémur Distal / Tibia Prox.)': 'Knee (Distal Femur / Prox. Tibia)',
  'Rodilla': 'Knee',
  'Ejes de Paley, platillos tibiales, CORA y osteotomías de apertura/cierre.': 'Paley axes, tibial plateau, CORA, and opening/closing wedge osteotomies.',
  'Slope Tibial': 'Tibial Slope',
  'Tobillo y Pie': 'Ankle & Foot',
  'Tobillo / Pie': 'Ankle / Foot',
  'Mortaja tibioperonea, calcáneo, retropié y deformidades del antepié.': 'Ankle mortise, calcaneus, hindfoot, and forefoot deformities.',
  'Herram. Base': 'Base Tools',

  // Franja Clínica Superior y Controles de Estabilidad
  'Fase Prequirúrgica (planificación inicial)': 'Preoperative phase (initial planning)',
  'Fase Posquirúrgica (control postoperatorio)': 'Postoperative phase (post-op review)',
  'Proyección Anteroposterior (AP)': 'Anteroposterior (AP) view',
  'Proyección Lateral (Perfil)': 'Lateral (Profile) view',
  '⊞ Dividida': '⊞ Split View',
  'Ver proyecciones AP y Lateral simultáneamente en pantalla dividida': 'View AP and Lateral projections side by side',
  '⚖️ Comparar': '⚖️ Compare',
  'Comparar mediciones Prequirúrgicas vs. Posquirúrgicas': 'Compare Pre-Op vs. Post-Op measurements',
  'Unidad: mm ⇄ cm': 'Unit: mm ⇄ cm',
  'Unidad: cm ⇄ mm': 'Unit: cm ⇄ mm',
  'Cambiar todas las longitudes entre milímetros (mm) y centímetros (cm)': 'Switch all lengths between millimeters (mm) and centimeters (cm)',
  '📋 Pedido': '📋 Order',
  'Generar solicitud de sistemas a casa comercial (Plan A / Plan B / WhatsApp)': 'Generate medical supplier implant request (Plan A / Plan B / WhatsApp)',
  '👁️ Trazos': '👁️ Overlays',
  '🙈 Ocultos': '🙈 Hidden',
  'Ocultar o mostrar mediciones, fragmentos e implantes para ver la radiografía limpia': 'Hide or show measurements, fragments, and implants to inspect the clean X-ray',
  'Ocultar temporalmente mediciones, fragmentos e implantes (ver Rx limpia)': 'Temporarily hide measurements, fragments, and implants (clean X-ray)',
  'Mostrar nuevamente mediciones, fragmentos e implantes': 'Show measurements, fragments, and implants again',
  '🔓 Mediciones': '🔓 Measurements',
  '🔒 Mediciones': '🔒 Measurements',
  'Bloquear mediciones para mover implantes o fragmentos sin desplazar ángulos por accidente': 'Lock measurements to move implants or fragments without shifting angles',

  // Estado vacío y Barra Inferior
  'Módulo Seleccionado': 'Selected Module',
  'Cargue la radiografía AP Prequirúrgica (JPG, PNG, WEBP o DICOM .dcm desde CD) o abra un estudio guardado en "Guardar".': 'Load the Pre-Op AP radiograph (JPG, PNG, WEBP, or DICOM .dcm from CD) or open a saved study in "Save".',
  'Seleccionar Radiografía / DICOM': 'Select Radiograph / DICOM',
  'Seleccione una radiografía para comenzar.': 'Select a radiograph to begin.',
  'Región': 'Region',
  'Cargar Rx / DCM': 'Load X-Ray / DCM',
  'Cargar radiografía (JPG/PNG/WEBP) o estudio DICOM (.dcm o sin extensión desde CD)': 'Load radiograph (JPG/PNG/WEBP) or DICOM study (.dcm or extensionless from CD)',
  'Alejar': 'Zoom out',
  'Acercar': 'Zoom in',
  'Deshacer': 'Undo',
  'Deshacer la última acción (paso a paso)': 'Undo last action (step by step)',
  'Rehacer': 'Redo',
  'Rehacer la última acción deshecha': 'Redo last undone action',
  'Limpiar': 'Clear',
  'Quitar todas las mediciones, fragmentos e implantes manteniendo la radiografía': 'Clear all measurements, fragments, and implants while keeping the X-ray',
  'Eliminar': 'Delete',
  'Eliminar todo incluida la radiografía actual': 'Delete everything including the current radiograph',

  // Dock Rail y Drawer
  'Menú de herramientas': 'Tools menu',
  'Medir': 'Measure',
  'Mediciones anatómicas': 'Anatomical measurements',
  'Escala': 'Scale',
  'Calibración en milímetros / centímetros': 'Calibration in millimeters / centimeters',
  'Estado de calibración': 'Calibration status',
  'Cirugía': 'Surgery',
  'Planificación quirúrgica': 'Surgical planning',
  'Imagen': 'Image',
  'Ajustes de radiografía y Ventana/Nivel PACS': 'Radiograph adjustments & PACS Window/Level',
  'Datos': 'Data',
  'Resultados y pérdida anatómica': 'Results & anatomical deficit',
  'Mediciones Anatómicas': 'Anatomical Measurements',
  'Calibración de Escala': 'Scale Calibration',
  'Planificación Quirúrgica': 'Surgical Planning',
  'Ajustes de Imagen': 'Image Adjustments',
  'Resultados y Datos': 'Results & Data',
  'Cerrar panel': 'Close panel',
  'Herramientas Generales': 'General Tools',

  // Pane Calibración
  'Calibre con una esfera radiopaca (25 mm), regla o implante conocido. Los estudios DICOM con PixelSpacing se calibran automáticamente.': 'Calibrate using a radiopaque marker ball (25 mm), ruler, or known implant. DICOM studies with PixelSpacing calibrate automatically.',
  'Calibrar Escala (mm / cm)': 'Calibrate Scale (mm / cm)',
  'Milímetros (mm)': 'Millimeters (mm)',
  'Centímetros (cm)': 'Centimeters (cm)',
  'Sin calibrar (solo ángulos)': 'Uncalibrated (angles only)',

  // Pane Cirugía
  'Anotaciones quirúrgicas, diámetro de canal, CORA/osteotomías, reducción de fragmentos y plantillas escalables con tornillos calibrables.': 'Surgical annotations, canal width, CORA/osteotomies, fragment reduction, and scalable templates with adjustable screws.',
  'Anotaciones y Canal Medular': 'Annotations & Medullary Canal',
  'Diámetro de Canal (Istmo)': 'Canal Diameter (Isthmus)',
  'Cortical a cortical interna · Ref. calibre clavo': 'Inner cortex to inner cortex · Nail sizing ref.',
  'Línea de Corte / Osteotomía': 'Osteotomy / Cut Line',
  'Plano libre de corte · Longitud e inclinación': 'Free cut plane · Length & inclination',
  'Flecha Quirúrgica + Texto': 'Surgical Arrow + Label',
  'Señalar fragmento, entrada o zona de riesgo': 'Highlight fragment, entry point, or hazard zone',
  'Nota / Etiqueta Libre': 'Free Note / Label',
  'Texto movible y editable sobre la radiografía': 'Movable, editable text on the radiograph',
  'CORA y Osteotomías (Paley)': 'CORA & Osteotomies (Paley)',
  'CORA · Apertura': 'CORA · Opening Wedge',
  'Cuña de apertura (Opening Wedge)': 'Opening wedge osteotomy',
  'CORA · Cierre': 'CORA · Closing Wedge',
  'Cuña de resección (Closing Wedge)': 'Closing wedge resection',
  'Simular Osteotomía (CORA)': 'Simulate Osteotomy (CORA)',
  'Corta y alinea el hueso automáticamente': 'Automatically cuts and aligns the bone',
  'Reducción de la Fractura': 'Fracture Reduction',
  'Recortar Fragmento': 'Cut Bone Fragment',
  'Rodear, cerrar y rotar sobre bisagra': 'Outline, close polygon, and rotate on hinge',
  'Reducir al Implante': 'Reduce to Implant',
  'Alinea el fragmento contra la placa o clavo': 'Aligns fragment against the plate or nail',
  'Placas Bloqueadas y Especiales': 'Locking & Specialty Plates',
  'Placa Recta (LCP)': 'Straight LCP Plate',
  '2.4 / 2.7 / 3.5 / 4.5 mm · Frente o Perfil': '2.4 / 2.7 / 3.5 / 4.5 mm · Front or Profile',
  'Placa Anatómica Clavícula': 'Anatomic Clavicle Plate',
  'Curva en S · Der./Izq. · Superior / AP': 'S-curved · R/L · Superior / AP',
  'Placa Gancho Clavicular': 'Clavicle Hook Plate',
  'Gancho subacromial · Der./Izq. · AP/Sup': 'Subacromial hook · R/L · AP/Sup',
  'Sistema DHS (135°)': 'DHS System (135°)',
  'Tornillo deslizante 130–140° + Placa 4.5': 'Sliding lag screw 130–140° + 4.5 Plate',
  'Placa Volar Muñeca (DVR)': 'Volar Distal Radius Plate (DVR)',
  'Ángulo variable · Doble fila distal · AP/Lat': 'Variable angle · Dual distal row · AP/Lat',
  'Placa en T (LCP-T)': 'T-Plate (LCP-T)',
  'Radio distal / tibia · Frente/Perfil + Espejo': 'Distal radius / tibia · Front/Profile + Mirror',
  'Placa en L (LCP-L)': 'L-Plate (LCP-L)',
  'Soporte medial/lateral · Frente/Perfil + Espejo': 'Medial/lateral buttress · Front/Profile + Mirror',
  'Placa Húmero Prox. (PHILOS)': 'Proximal Humerus Plate (PHILOS)',
  'Abanico cefálico + Calcar D/E · Frente/Perfil': 'Humeral head fan + Calcar · Front/Profile',
  'Placa Condilar / LISS': 'Condylar / LISS Plate',
  'Fémur distal / tibia prox. · Frente/Perfil': 'Distal femur / prox. tibia · Front/Profile',
  'Obenque y Tornillos': 'Tension Band & Screws',
  'Banda de Tensión (Obenque)': 'Tension Band Wiring',
  'Patela / Olécranon · Agujas K o Tornillos + 8': 'Patella / Olecranon · K-Wires or Screw + Fig-8',
  'Tornillo Cortical': 'Cortical Screw',
  'Rosca completa · Ø2.4–7.3 mm · Lat/Axial': 'Full thread · Ø2.4–7.3 mm · Lat/Axial',
  'Esponjoso Rosca Parcial': 'Partially Threaded Cancellous Screw',
  'Compresión interfragmentaria · Ø2.4–7.3 mm': 'Interfragmentary compression · Ø2.4–7.3 mm',
  'Esponjoso Rosca Completa': 'Fully Threaded Cancellous Screw',
  'Posición y sostén metafisario · Ø2.4–7.3 mm': 'Metaphyseal position & support · Ø2.4–7.3 mm',
  'Clavos Endomedulares (AP / Perfil)': 'Intramedullary Nails (AP / Profile)',
  'Clavo de Tibia': 'Tibial IM Nail',
  'Recto AP / Curva Herzog Perfil · Bloq. calibr.': 'Straight AP / Herzog bend Lat · Calib. locks',
  'Clavo Femoral Estándar': 'Standard Femoral IM Nail',
  '120° TM→tm + Transv. + Distales · 1ª/2ª Gen': '120° Recon + Transv. + Distal · 1st/2nd Gen',
  'Clavo Cefalomedular (3ª/4ª)': 'Cephalomedullary Nail (PFN/TFNA)',
  '1 o 2 tornillos cefálicos calibrables · AP/Lat': '1 or 2 adjustable cephalic screws · AP/Lat',
  'Fijación Externa': 'External Fixation',
  'Fijador Externo Monolateral': 'Monolateral External Fixator',
  'Barra + 2–8 pines Schanz calibrables · AP/Lat': 'Bar + 2–8 adjustable Schanz pins · AP/Lat',
  // Categorías organizadas del panel Cirugía
  'Planificación, CORA y Reducción': 'Planning, CORA & Reduction',
  'Tornillos y Cerclaje': 'Screws & Cerclage',
  'Placas': 'Plates',
  'Clavos Endomedulares': 'Intramedullary Nails',
  'Básicas y Reconstrucción': 'Standard & Reconstruction',
  'Miembro Superior': 'Upper Extremity',
  'Cadera, Fémur y Rodilla': 'Hip, Femur & Knee',
  'Pilón Tibial y Tobillo': 'Tibial Pilon & Ankle',
  // 7 nuevas familias de osteosíntesis
  'Tornillo Canulado / Herbert (Sin Cabeza)': 'Cannulated / Herbert Headless Screw',
  'Canulado c/ Arandela (4.0–7.3) · Herbert (2.4–4.5)': 'Cannulated w/ Washer (4.0–7.3) · Herbert (2.4–4.5)',
  'Canulado c/ Arandela (4.0–7.3) · Herbert Sin Cabeza (2.4–4.5) · Lat/Axial': 'Cannulated w/ Washer (4.0–7.3) · Headless Herbert (2.4–4.5) · Lat/Axial',
  'Rótula / Olécranon · 2 Agujas K o Tornillo Ø6.5': 'Patella / Olecranon · 2 K-Wires or Ø6.5 Screw',
  'Cerclaje / Cable Metálico': 'Cerclage Wire / Metallic Cable',
  '1–3 Cables c/ Grapa Crimp o Alambre · AP/Axial': '1–3 Cables w/ Crimp or Wire Twist · AP/Axial',
  '1–3 Cables c/ Grapa Crimp o Alambre Torsión · Ancho libre · AP/Axial': '1–3 Cables w/ Crimp or Twist Wire · Adjustable width · AP/Axial',
  'Placa Dorsal de Radio Distal': 'Dorsal Distal Radius Plate',
  'Columna Intermedia / Radial 2.4 mm · Bajo Perfil · AP/Lat': 'Intermediate / Radial Column 2.4 mm · Low Profile · AP/Lat',
  'Placa Periprotésica de Fémur (+ Cables)': 'Periprosthetic Femoral Plate (+ Cables)',
  'Proximal / Diáfisis 4.5 mm · Cables de Cerclaje + Bloqueos': 'Proximal / Shaft 4.5 mm · Cerclage Cables + Locks',
  'Proximal / Diáfisis 4.5 mm · Cables de Cerclaje + Bloqueos · AP/Lat': 'Proximal / Shaft 4.5 mm · Cerclage Cables + Locks · AP/Lat',
  'Fémur distal / tibia prox. lateral · Frente/Perfil': 'Distal femur / lateral prox. tibia · Front/Profile',
  'Placa Platillo Tibial Medial / Posteromedial': 'Medial / Posteromedial Tibial Plateau Plate',
  'Sostén Medial / Posteromedial 3.5 mm + Rafting · AP/Lat': 'Medial / Posteromedial 3.5 mm Buttress + Rafting · AP/Lat',
  'Medial · Anterolateral (Chaput) · Posterior · Peroné Distal': 'Medial · Anterolateral (Chaput) · Posterior · Distal Fibula',
  'Fémur Distal / Diafisario · Bloq. Condilares + Prox.': 'Distal Femur / Shaft · Condylar + Prox. Locks',
  'Clavos Elásticos Pediátricos (TEN / Nancy)': 'Pediatric Elastic Nails (TEN / Nancy)',
  'Doble C Opuesta · Ø2.0–4.0 mm · Arco calibrable': 'Opposing Double-C · Ø2.0–4.0 mm · Adjustable bow',
  'Doble C Opuesta · Ø2.0–4.0 mm · Arco calibrable · AP/Lat': 'Opposing Double-C · Ø2.0–4.0 mm · Adjustable bow · AP/Lat',
  'Fijador Externo Puente / Delta Transarticular': 'Bridging / Delta Transarticular Fixator',
  'Puente Rodilla/Codo · Marco Delta Tobillo/Pilón': 'Knee/Elbow Bridge · Ankle/Pilon Delta Frame',
  'Puente Rodilla/Codo · Marco Delta Tobillo/Pilón · Pines calibr. · AP/Lat': 'Knee/Elbow Bridge · Ankle/Pilon Delta Frame · Calib. pins · AP/Lat',
  // Controles del panel flotante para los nuevos implantes
  'Tipo de Tornillo': 'Screw Type',
  'Canulado con Arandela (Rosca Parcial)': 'Cannulated w/ Washer (Partial Thread)',
  'Herbert / Compresión Sin Cabeza': 'Herbert / Headless Compression',
  'Long.': 'Length',
  'Tipo de Cerclaje': 'Cerclage Type',
  'Cable Metálico + Grapa (Crimp)': 'Metallic Cable + Crimp',
  'Alambre de Cerclaje (Torsión)': 'Cerclage Wire (Twist)',
  'Cables / Bandas': 'Cables / Bands',
  'Separ.': 'Space',
  'Columna Dorsal': 'Dorsal Column',
  'Columna Intermedia / Dorsal en T (2.4 mm)': 'Intermediate Column / Dorsal T (2.4 mm)',
  'Columna Radial / Estiloides (2.4 mm)': 'Radial Column / Styloid (2.4 mm)',
  'Placa Periprotésica': 'Periprosthetic Plate',
  'Fémur Proximal / Trocantérica + Cables (4.5 mm)': 'Proximal Femur / Trochanteric + Cables (4.5 mm)',
  'Diafisaria Periprotésica + Cables (4.5 mm)': 'Periprosthetic Shaft + Cables (4.5 mm)',
  'Cables': 'Cables',
  'Placa Platillo Tibial': 'Tibial Plateau Plate',
  'Platillo Tibial Medial (Sostén / Rafting 3.5 mm)': 'Medial Tibial Plateau (Buttress / Rafting 3.5 mm)',
  'Platillo Posteromedial Antideslizante (3.5 mm)': 'Posteromedial Antiglide Plateau (3.5 mm)',
  'Arco': 'Bow',
  'Marco Transarticular': 'Transarticular Frame',
  'Puente Articular (Rodilla / Codo)': 'Joint Bridge (Knee / Elbow)',
  'Marco Delta Tobillo / Pilón': 'Ankle / Pilon Delta Frame',
  'Ø Pines': 'Pin Ø',
  'Largo Marco': 'Frame Len.',
  'Pines': 'Pins',
  // Fase 1: Agujas K, Botón Cortical, Placa HTO/DFO y FNS/PFLCP/DCS
  'Aguja de Kirschner Libre (K-Wire)': 'Free Kirschner Wire (K-Wire)',
  'Lisa o Punta Roscada · Ø1.2–2.5 mm · Cola doblada': 'Smooth or Threaded Tip · Ø1.2–2.5 mm · Bent tail',
  'Lisa o Punta Roscada · Ø1.2–2.5 mm · Cola doblada · Lat/Axial': 'Smooth or Threaded Tip · Ø1.2–2.5 mm · Bent tail · Lat/Axial',
  'Tipo de Aguja K': 'K-Wire Type',
  'Aguja K Lisa (Punta Trocar)': 'Smooth K-Wire (Trocar Tip)',
  'Aguja K Punta Roscada': 'Threaded-Tip K-Wire',
  'Cola Doblada': 'Bent Tail',
  'Cola Recta': 'Straight Tail',
  'Botón Cortical / Suspensión (TightRope / Dog Bone)': 'Cortical Button / Suspensory (TightRope / Dog Bone)',
  'Sindesmosis Tobillo · Coracoclavicular AC · 1–2 Haces': 'Ankle Syndesmosis · Coracoclavicular AC · 1–2 Bundles',
  'Sindesmosis Tobillo · Coracoclavicular AC · 1–2 Haces · AP/Axial': 'Ankle Syndesmosis · Coracoclavicular AC · 1–2 Bundles · AP/Axial',
  'Sistema de Suspensión': 'Suspensory System',
  'Sindesmosis Tobillo (TightRope)': 'Ankle Syndesmosis (TightRope)',
  'Coracoclavicular AC (Dog Bone)': 'Coracoclavicular AC (Dog Bone)',
  'Haces / Botones': 'Bundles / Buttons',
  'Túnel': 'Tunnel',
  'Placa de Osteotomía HTO / DFO (TomoFix)': 'HTO / DFO Osteotomy Plate (TomoFix)',
  'HTO Tibia Medial · DFO Fémur Distal 4.5 mm · Puente sólido': 'Medial Tibia HTO · Distal Femur DFO 4.5 mm · Solid bridge',
  'HTO Tibia Medial · DFO Fémur Distal 4.5 mm · Puente sólido · AP/Lat': 'Medial Tibia HTO · Distal Femur DFO 4.5 mm · Solid bridge · AP/Lat',
  'Placa de Osteotomía': 'Osteotomy Plate',
  'HTO Tibia Medial (TomoFix Apertura 4.5 mm)': 'Medial Tibia HTO (Opening Wedge TomoFix 4.5 mm)',
  'DFO Fémur Distal (Medial / Lateral 4.5 mm)': 'Distal Femur DFO (Medial / Lateral 4.5 mm)',
  'FNS Cuello Femoral · PFLCP · DCS 95°': 'Femoral Neck FNS · PFLCP · DCS 95°',
  'FNS 130° · Placa Fémur Proximal Bloqueada · DCS 95°': 'FNS 130° · Proximal Femur Locking Plate · DCS 95°',
  'FNS 130° · Placa Fémur Proximal Bloqueada · DCS 95° · AP/Lat': 'FNS 130° · Proximal Femur Locking Plate · DCS 95° · AP/Lat',
  'Sistema Fémur Proximal': 'Proximal Femur System',
  'FNS — Sistema de Cuello Femoral (130°)': 'FNS — Femoral Neck System (130°)',
  'Placa Bloqueada Fémur Proximal (PFLCP 4.5 mm)': 'Proximal Femoral Locking Plate (PFLCP 4.5 mm)',
  'Sistema DCS 95° (Tornillo Condilar Dinámico)': 'DCS 95° System (Dynamic Condylar Screw)',
  'Orificios Placa': 'Plate Holes',
  // Fase 2: Clavo TTC, Placa Rótula Malla/Estrella y Mini-Fragmentos Mano/Pie/Codo
  'Clavo Tibiotalocalcáneo (TTC Retropié)': 'Tibiotalocalcaneal Nail (TTC Hindfoot)',
  'Retrógrado Retropié · Bloq. Tibial, Talar y Calcáneo PA/ML': 'Retrograde Hindfoot · Tibial, Talar & Calcaneal PA/ML Locks',
  'Retrógrado Retropié · Bloq. Tibial, Talar y Calcáneo PA/ML · AP/Lat': 'Retrograde Hindfoot · Tibial, Talar & Calcaneal PA/ML Locks · AP/Lat',
  'Clavo TTC': 'TTC Nail',
  'Bloq. Tibiales': 'Tibial Locks',
  'Bloq. Retropié': 'Hindfoot Locks',
  'Placa Anatómica de Rótula (Malla / Estrella 2.7)': 'Anatomic Patella Plate (Mesh / Star 2.7)',
  'Estrella / Canasta Polo Inf. 2.7 mm · Tornillos AP en Perfil': 'Star / Inferior Pole Basket 2.7 mm · AP Screws on Lat',
  'Estrella / Canasta Polo Inf. 2.7 mm · Tornillos AP en Perfil · AP/Lat': 'Star / Inferior Pole Basket 2.7 mm · AP Screws on Lat · AP/Lat',
  'Malla Rótula': 'Patella Mesh',
  'Diseño Rótula (2.7 mm)': 'Patella Design (2.7 mm)',
  'Estrella / Araña Anatómica Rótula (2.7 mm · 8 orif.)': 'Anatomic Patella Star / Spider Plate (2.7 mm · 8 holes)',
  'Malla / Canasta con Ganchos Polo Inf. (2.7 mm · 8 orif.)': 'Inferior Pole Hook Basket / Mesh Plate (2.7 mm · 8 holes)',
  'Mini-Fragmentos Mano, Pie y Codo (2.0 / 2.4 mm)': 'Hand, Foot & Elbow Mini-Fragments (2.0 / 2.4 mm)',
  'Cabeza Radial · Lisfranc · Gancho 5º MTC · Metacarpiano · Grapa': 'Radial Head · Lisfranc · 5th MT Hook · Metacarpal · Staple',
  'Mini-Frag. 2.0/2.4': 'Mini-Frag. 2.0/2.4',
  'Mini-Fragmento (2.0 / 2.4 mm)': 'Mini-Fragment (2.0 / 2.4 mm)',
  'Placa Cabeza / Cuello Radial (Zona Segura 2.0 mm)': 'Radial Head / Neck Plate (Safe Zone 2.0 mm)',
  'Placa Puente Dorsal de Lisfranc (C1–M2 · 2.4 mm)': 'Dorsal Lisfranc Bridge Plate (C1–M2 · 2.4 mm)',
  'Placa Gancho 5º Metatarsiano (Base / Jones · 2.4 mm)': '5th Metatarsal Hook Plate (Base / Jones · 2.4 mm)',
  'Mini-Placa Recta Mano / Falange (2.0 mm)': 'Straight Hand / Phalanx Mini-Plate (2.0 mm)',
  'Grapa de Compresión Nitinol / Acero (Akin / Artrodesis)': 'Compression Staple Nitinol / Steel (Akin / Arthrodesis)',
  'Patas': 'Legs',
  // Fase 3: Pelvis Suprapectínea / Lámina Cuadrilátera y Fijador Externo Pélvico
  'Pelvis, Cadera, Fémur y Rodilla': 'Pelvis, Hip, Femur & Knee',
  'Placa Suprapectínea / Lámina Cuadrilátera (Stoppa)': 'Suprapectineal / Quadrilateral Plate (Stoppa)',
  'Acetábulo Columna Ant. · Ala Cuadrilátera · Infraacetabular': 'Acetabular Ant. Column · Quadrilateral Wing · Infra-acetabular',
  'Acetábulo Columna Ant. · Ala Cuadrilátera · Infraacetabular · AP/Inlet': 'Acetabular Ant. Column · Quadrilateral Wing · Infra-acetabular · AP/Inlet',
  'Lámina Cuadrilát.': 'Quadrilateral Plate',
  'Placa Acetábulo / Stoppa': 'Acetabulum / Stoppa Plate',
  'Suprapectínea + Lámina Cuadrilátera (Stoppa · 3.5 mm)': 'Suprapectineal + Quadrilateral Buttress (Stoppa · 3.5 mm)',
  'Infrapectínea / Sostén Lámina Cuadrilátera (3.5 mm)': 'Infrapectineal / Quadrilateral Buttress (3.5 mm)',
  'Fijador Externo Pélvico (Supraacetabular / Cresta)': 'Pelvic External Fixator (Supra-acetabular / Crest)',
  'Control de Daños Pelvis · Pines AIIS / Cresta Ilíaca + Marco': 'Pelvic Damage Control · AIIS / Iliac Crest Pins + Frame',
  'Control de Daños Pelvis · Pines AIIS / Cresta Ilíaca + Marco Anterior': 'Pelvic Damage Control · AIIS / Iliac Crest Pins + Anterior Frame',
  'Fijador Pélvico': 'Pelvic Fixator',
  'Marco Pélvico': 'Pelvic Frame',
  'Supraacetabular Anterior (2 Pines AIIS + Arco)': 'Anterior Supra-acetabular (2 AIIS Pins + Arch)',
  'Cresta Ilíaca Bilateral (4 Pines + Doble Barra)': 'Bilateral Iliac Crest (4 Pins + Twin Bar)',
  'Húmero, Codo, Pilón, Pelvis y Retrógrado': 'Humerus, Elbow, Pilon, Pelvis & Retrograde',
  'Clavo Endomedular de Húmero': 'Humeral Intramedullary Nail',
  'Clavo Humeral Multibloqueo (AP / Lateral)': 'Multi-lock Humeral Nail (AP / Lateral)',
  'Placa Helicoidal de Húmero (MIPO)': 'Helical Humeral Plate (MIPO)',
  'Torsión 90° (Lateral proximal → Anterior distal) · AP/Lat': '90° twist (Prox. lateral → Dist. anterior) · AP/Lat',
  'Placa Condilar Húmero Distal — Medial': 'Distal Humerus Condylar Plate — Medial',
  'Columna Medial 3.5/2.7 mm (AP / Lateral)': 'Medial Column 3.5/2.7 mm (AP / Lateral)',
  'Placa Condilar Húmero Distal — Dorsolateral': 'Distal Humerus Condylar Plate — Dorsolateral',
  'Columna Lateral 3.5/2.7 mm (AP / Lateral)': 'Lateral Column 3.5/2.7 mm (AP / Lateral)',
  'Placas de Reconstrucción Maleables': 'Malleable Reconstruction Plates',
  'Recta · Curva Pelvis · En J · En Y · Spring · Sínfisis · Calcáneo': 'Straight · Curved Pelvis · J · Y · Spring · Symphysis · Calcaneus',
  'Placas Pilón Tibial y Tobillo': 'Tibial Pilon & Ankle Plates',
  'Medial · Anterolateral (Chaput) · Posterior · Peroné Distal · AP/Lat': 'Medial · Anterolateral (Chaput) · Posterior · Distal Fibula · AP/Lat',
  'Clavo Femoral Retrógrado': 'Retrograde Femoral Nail',
  'Fémur Distal / Diafisario · Bloq. Condilares + Prox. (AP / Lat)': 'Distal Femur / Shaft · Condylar + Prox. Locks (AP / Lat)',
  'Placa Anatómica de Olécranon': 'Anatomic Olecranon Plate',
  'Gancho proximal + Tornillo Home-Run + Coronoideo (Lat / AP)': 'Proximal hook + Home-Run screw + Coronoid (Lat / AP)',
  'Solicitud a Casa Comercial': 'Medical Supplier Order Request',
  'Sets completos, biomaterial, Plan A y Plan B': 'Complete sets, biomaterial, Plan A & Plan B',
  'Limpiar fragmentos e implantes': 'Clear fragments & implants',

  // Artroplastia Pro
  'Artroplastia Pro (Prótesis)': 'Arthroplasty Pro (Prostheses)',
  'Artroplastia (Prótesis)': 'Arthroplasty (Prostheses)',
  'Prótesis (Artroplastia)': 'Prostheses (Arthroplasty)',
  'Prótesis de Cadera': 'Hip Arthroplasty',
  'Prótesis de Rodilla': 'Knee Arthroplasty',
  'Prótesis de Hombro': 'Shoulder Arthroplasty',
  'Hemiartroplastia Monopolar (Thompson)': 'Monopolar Hemiarthroplasty (Thompson)',
  'Hemiartroplastia Monopolar Thompson': 'Thompson Monopolar Hemiarthroplasty',
  'Hemiartroplastia Monopolar (Austin-Moore)': 'Monopolar Hemiarthroplasty (Austin-Moore)',
  'Hemiartroplastia Monopolar Austin-Moore': 'Austin-Moore Monopolar Hemiarthroplasty',
  'Hemiartroplastia Bipolar': 'Bipolar Hemiarthroplasty',
  'Hemiartroplastia Bipolar de Cadera': 'Bipolar Hip Hemiarthroplasty',
  'ATC No Cementada': 'Uncemented THA',
  'ATC No Cementada (Press-Fit)': 'Uncemented THA (Press-Fit)',
  'Artroplastia Total de Cadera No Cementada': 'Uncemented Total Hip Arthroplasty',
  'ATC Cementada': 'Cemented THA',
  'Artroplastia Total de Cadera Cementada': 'Cemented Total Hip Arthroplasty',
  'Revisión de Cadera': 'Revision Hip Arthroplasty',
  'Prótesis de Revisión de Cadera': 'Revision Hip Prosthesis',
  'Prótesis Total de Rodilla (PTR)': 'Total Knee Arthroplasty (TKA)',
  'Prótesis Total de Rodilla (PTR) Primaria': 'Primary Total Knee Arthroplasty (TKA)',
  'Prótesis Total de Rodilla (PTR) Revisión': 'Revision Total Knee Arthroplasty (TKA)',
  'Hemiartroplastia de Hombro': 'Shoulder Hemiarthroplasty',
  'Prótesis Total Anatómica de Hombro': 'Anatomic Total Shoulder Arthroplasty (TSA)',
  'Prótesis Hombro (Anatómica / Hemi)': 'Shoulder Arthroplasty (Anatomic / Hemi)',
  'Prótesis Inversa de Hombro (RSA)': 'Reverse Shoulder Arthroplasty (RSA)',
  'Artroplastia Inversa de Hombro (RSA)': 'Reverse Shoulder Arthroplasty (RSA)',
  // Controles comunes del panel de Artroplastia
  'Cotilo': 'Cup',
  'Cabeza': 'Head',
  'Vástago': 'Stem',
  'Copa': 'Cup',
  'Talla': 'Size',
  'Cuello': 'Neck',
  'Offset': 'Offset',
  'Polietileno': 'Polyethylene',
  'Inserto PE': 'PE Insert',
  'Glenosfera': 'Glenosphere',
  'Cementado': 'Cemented',
  'No Cementado': 'Uncemented',
  'Vástago Revisión': 'Revision Stem',
  'Primaria': 'Primary',
  'Revisión': 'Revision',
  'Aumentos': 'Augments',
  'Inclinación': 'Inclination',
  'Desbloquear Pro': 'Unlock Pro',
  'Módulo Artroplastia Pro': 'Arthroplasty Pro Module',
  'MÓDULO PRO · ARTROPLASTIA': 'PRO MODULE · ARTHROPLASTY',
  'Planificación Avanzada de Prótesis': 'Advanced Arthroplasty Planning',
  'Este módulo forma parte de': 'This module is part of',
  '(preparado para App Store y Google Play).': '(ready for App Store & Google Play).',
  'Cadera:': 'Hip:',
  'Thompson, Austin-Moore, Bipolar, ATC y Revisión con copa y tornillos orientables.': 'Thompson, Austin-Moore, Bipolar, THA & Revision with orientable cup and screws.',
  'Rodilla:': 'Knee:',
  'PTR AP/Lateral con tibia independiente, valgo y pendiente tibial.': 'AP/Lateral TKA with independent tibial tray, valgus cut & tibial slope.',
  'Hombro:': 'Shoulder:',
  'Hemi, Total Anatómica e Inversa (RSA) con tornillos de metaglena orientables.': 'Hemi, Anatomic Total & Reverse (RSA) with orientable baseplate screws.',
  'Ahora no': 'Not now',
  'Activar Acceso Pro (Prueba Local)': 'Activate Pro Access (Local Trial)',
  'Centrar copa': 'Center cup',
  'Centrar tibia': 'Center tibia',
  'Centrar glenoide': 'Center glenoid',
  'Centrar metaglena': 'Center baseplate',
  'Pendiente': 'Slope',
  'Valgo': 'Valgus',
  'Vista: Lat': 'View: Lat',
  'Vást. Rev.': 'Rev. Stem',
  'Cemento': 'Cemented',
  'Ángulo': 'Angle',
  'Incl.': 'Incl.',
  'Color libre': 'Custom color',
  'Color de la prótesis (alto contraste)': 'Prosthesis color (high contrast)',
  'Arrastre con clic izquierdo para mover': 'Left-drag to move panel',
  'Plegar / desplegar': 'Collapse / expand',
  'Eliminar prótesis': 'Delete prosthesis',
  'Acceso Pro (Artroplastia) activado localmente.': 'Pro Access (Arthroplasty) activated locally.',
  'Prótesis eliminada.': 'Prosthesis deleted.',
  'Prótesis duplicada.': 'Prosthesis duplicated.',
  // Nombres y títulos de las 101 mediciones clínicas (Medir / Datos / PDF)
  'Inclinación Radial (PA)': 'Radial Inclination (PA)',
  'Inclinación Volar (Lat)': 'Volar Tilt (Lat)',
  'Altura Radial (PA)': 'Radial Height (PA)',
  'Varianza Cubital (PA)': 'Ulnar Variance (PA)',
  'Ángulo de la Lágrima (Medoff)': 'Teardrop Angle (Medoff)',
  'Ángulo de la Lágrima': 'Teardrop Angle',
  'Distancia AP Fosa Semilunar': 'Lunate Fossa AP Distance',
  'Escalón Articular': 'Articular Step-Off',
  'Escalón Intraarticular': 'Intra-Articular Step-Off',
  'Espacio ARCD (DRUJ)': 'DRUJ Space',
  'Ángulo Escafolunar (Lat)': 'Scapholunate Angle (Lat)',
  'Ángulo Escafolunar': 'Scapholunate Angle',
  'Ángulo Radiolunar (Lat)': 'Radiolunate Angle (Lat)',
  'Ángulo Radiolunar': 'Radiolunate Angle',
  'Ángulo Capitolunar (Lat)': 'Capitolunate Angle (Lat)',
  'Ángulo Capitolunar': 'Capitolunate Angle',
  'Intervalo Escafolunar (SL)': 'Scapholunate Gap (SL)',
  'Altura Carpiana (Nattrass)': 'Carpal Height Ratio (Nattrass)',
  'Índice de Insall-Salvati': 'Insall–Salvati Index',
  'Índice de Caton-Deschamps': 'Caton–Deschamps Index',
  'Ángulo del Surco Troclear': 'Trochlear Sulcus Angle',
  'Ángulo de Congruencia (Merchant)': 'Congruence Angle (Merchant)',
  'Hundimiento Meseta Tibial': 'Tibial Plateau Depression',
  'Espacio Articular Rodilla': 'Knee Joint Space',
  'Ángulo Cervicodiafisario (NSA)': 'Neck–Shaft Angle (NSA)',
  'Ángulo Crítico del Hombro (CSA)': 'Critical Shoulder Angle (CSA)',
  'Distancia Acromiohumeral (AHD)': 'Acromiohumeral Distance (AHD)',
  'Índice Acromial (Nyffeler)': 'Acromion Index (Nyffeler)',
  'Ángulo Beta (Maurer)': 'Beta Angle (Maurer)',
  'Ángulo RSA (Boileau)': 'RSA Angle (Boileau)',
  'Calcar Medial (Hertel)': 'Medial Calcar Length (Hertel)',
  'Distancia Coracoclavicular (CCD)': 'Coracoclavicular Distance (CCD)',
  'Espacio Acromioclavicular (AC)': 'Acromioclavicular Space (AC)',
  'Espacio Glenohumeral': 'Glenohumeral Joint Space',
  'Altura Cabeza–Troquíter': 'Head–Tuberosity Height',
  'Diámetro Cabeza Humeral': 'Humeral Head Diameter',
  'Ángulo de Baumann': 'Baumann Angle',
  'Ángulo de Carga': 'Carrying Angle',
  'Ángulo Articular Humeral': 'Humeral Articular Angle',
  'Ángulo Diáfisis–Cóndilo': 'Shaft–Condylar Angle',
  'Ángulo Capitelo-Humeral (LCHA)': 'Lateral Capitellohumeral Angle (LCHA)',
  'Línea Humeral Anterior (AHL)': 'Anterior Humeral Line (AHL)',
  'Línea Radiocapitelar (RCL)': 'Radiocapitellar Line (RCL)',
  'Angulación Dorsal Cúbito (PUDA)': 'Proximal Ulna Dorsal Angulation (PUDA)',
  'Angulación Varo Cúbito (PUVA)': 'Proximal Ulna Varus Angulation (PUVA)',
  'Angulación Cuello Radial (Judet)': 'Radial Neck Angulation (Judet)',
  'Altura Coronoidea (Regan-Morrey)': 'Coronoid Height % (Regan–Morrey)',
  'Espacio Ulnohumeral (Drop Sign)': 'Ulnohumeral Space (Drop Sign)',
  'Diámetro Cabeza Radial': 'Radial Head Diameter',
  'Ángulo Centro-Borde (Wiberg)': 'Lateral Center–Edge Angle (Wiberg)',
  'Ángulo de Tönnis': 'Tönnis Angle',
  'Ángulo de Sharp': 'Sharp Angle',
  'Distancia Punta–Ápex (TAD)': 'Tip–Apex Distance (TAD)',
  'Ángulo de Pauwels': 'Pauwels Angle',
  'Inclinación del Cotilo (Lewinnek)': 'Cup Inclination (Lewinnek)',
  'Offset Femoral': 'Femoral Offset',
  'Offset Acetabular y COR': 'Acetabular Offset & COR',
  'Discrepancia de Longitud (LLD)': 'Limb-Length Discrepancy (LLD)',
  'Índice Cortical de Dorr (CCR)': 'Dorr Cortical Index (CCR)',
  'Ángulo Alfa (Nötzli / CAM)': 'Alpha Angle (Nötzli / CAM)',
  'Índice de Reimers (MP)': 'Reimers Migration Index (MP)',
  'Ángulo de Southwick (SCFE)': 'Southwick Angle (SCFE)',
  'Diástasis Sínfisis Púbica': 'Pubic Symphysis Diastasis',
  'Espacio Articular Cadera': 'Hip Joint Space',
  'Angulación Diafisaria': 'Diaphyseal Angulation',
  'Traslación Cortical (%)': 'Cortical Translation (%)',
  'Acortamiento / Cabalgamiento': 'Shortening / Override',
  'Ancho de Canal (Istmo)': 'Canal Width (Isthmus)',
  'Longitud de Implante': 'Implant Length',
  'Brecha Interfragmentaria': 'Fracture Gap',
  'Plate Span Ratio (PSR)': 'Plate Span Ratio (PSR)',
  'Índice Cortical Diafisario (CTI)': 'Cortical Thickness Index (CTI)',
  'Arco Radial Máximo': 'Maximum Radial Bow',
  'Arco Anterior Femoral (ROC)': 'Femoral Anterior Bow (ROC)',
  'Llenado de Canal (%)': 'Canal Fill Ratio (%)',
  'Ángulo Talocrural (TCA)': 'Talocrural Angle (TCA)',
  'Espacio Claro Medial (MCS)': 'Medial Clear Space (MCS)',
  'Espacio Claro Tibiofibular (TFCS)': 'Tibiofibular Clear Space (TFCS)',
  'Solapamiento Tibiofibular (TFO)': 'Tibiofibular Overlap (TFO)',
  'Inclinación Astragalina (Talar Tilt)': 'Talar Tilt Angle',
  'Ángulo de Böhler': 'Böhler Angle',
  'Ángulo de Gissane': 'Crucial Angle of Gissane',
  'Ángulo de Meary': 'Meary Angle',
  'Inclinación Calcánea (Pitch)': 'Calcaneal Pitch Angle',
  'Ángulo de Kite (AP)': 'Kite Angle (AP)',
  'Espacio de Lisfranc (C1–M2)': 'Lisfranc Gap (C1–M2)',
  'Ángulo Hallux Valgus (HVA)': 'Hallux Valgus Angle (HVA)',
  'Ángulo Intermetatarsiano (IMA)': 'Intermetatarsal Angle (IMA)',
  'Ángulo Articular Metatarsiano (DMAA)': 'Distal Metatarsal Articular Angle (DMAA)',
  'Normal': 'Normal',
  'Alteración leve': 'Mild deviation',
  'Alteración severa': 'Severe deviation',
  'Referencia': 'Reference',

  // Imagen / PACS
  'Ventana / Nivel (PACS)': 'Window / Level (PACS)',
  'Arrastre directo sobre la Rx (↔ Contraste / ↕ Brillo)': 'Drag directly on X-ray (↔ Contrast / ↕ Brightness)',
  'Brillo': 'Brightness',
  'Contraste': 'Contrast',
  'Rotación': 'Rotation',
  'Invertir': 'Invert',
  'Centrar': 'Fit View',

  // Resultados y Mini-Guía
  'Arrastre cualquier punto o cuadro en la Rx. Clic derecho (PC) o mantenga pulsado (móvil) para editar nombre, color, grosor o tamaño.': 'Drag any point or label box on the X-ray. Right-click (PC) or long-press (mobile) to edit name, color, line width, or size.',
  'Aún no hay mediciones ni anotaciones trazadas en esta radiografía.': 'No measurements or annotations drawn on this radiograph yet.',
  'Guía de Medición': 'Measurement Guide',
  'Ver técnica y bibliografía ⓘ': 'View technique & references ⓘ',
  '⚡ Simular Osteotomía visualmente': '⚡ Visually Simulate Osteotomy',

  // Menú Contextual de Mediciones (measurementStyle.js)
  'Editar Medición': 'Edit Measurement',
  'Nombre de la medición': 'Measurement name',
  'Ej. Ángulo de fractura': 'e.g., Fracture angle',
  'Grosor de línea': 'Line width',
  'Tamaño de etiqueta': 'Label size',
  'Color de línea y cuadro (32 tonos)': 'Line & label color (32 shades)',
  'Color personalizado:': 'Custom color:',
  'Centrar cuadro': 'Center label',

  // Modal Ficha Clínica (clinicalGuides.js)
  'Medición': 'Measurement',
  'Requiere calibración (mm)': 'Requires calibration (mm)',
  '1. Proyección Radiográfica': '1. Radiographic Projection',
  '2. Qué tomar en cuenta antes de medir': '2. Key Considerations Before Measuring',
  '3. Técnica de trazado paso a paso': '3. Step-by-Step Tracing Technique',
  '4. Valores normales e interpretación': '4. Normal Values & Interpretation',
  '5. Referencia bibliográfica': '5. Literature References',
  'Iniciar esta medición': 'Start this measurement',

  // Panel Flotante de Osteosíntesis (implantToolbar.js)
  'Configuración': 'Configuration',
  'Diámetro': 'Diameter',
  'Longitud': 'Length',
  'Bloq. Prox': 'Prox. Locks',
  'Bloq. Dist': 'Dist. Locks',
  'Forma de Reconstrucción': 'Reconstruction Shape',
  'Placa Pilón / Tobillo': 'Pilon / Ankle Plate',
  'Orificios': 'Holes',
  'Reset forma': 'Reset shape',
  'Bajo Perfil': 'Low Profile',
  'Perfil Est.': 'Std. Profile',
  'Tornillos': 'Screws',
  'Bloqueos': 'Locks',
  '🎯 Reducir': '🎯 Reduce',
  'Der ⇄': 'R ⇄',
  'Izq ⇄': 'L ⇄',
  'Transp.': 'Opacity',
  'Duplicar': 'Duplicate',
  'Grosor': 'Width',
  'Largo': 'Length',
  'Ancho': 'Spread',
  'Color del implante (alto contraste)': 'Implant color (high contrast)',
  'Todos': 'All',
  'Puente': 'Bridge',
  'Alt.': 'Alt.',
  'Vaciar': 'Clear',
  '🔒 Bloqueado': '🔒 Locking',
  '○ Cortical': '○ Cortical',
  'Quitar': 'Remove',
  'Color de este tornillo': 'Color for this screw',
  'Aplicar a todos': 'Apply to all',
  'Ø Calibre': 'Ø Size',
  '− Orif.': '− Holes',
  '+ Orif.': '+ Holes',
  '− Long.': '− Len.',
  '+ Long.': '+ Len.',
  'Rótula (2 Agujas K)': 'Patella (2 K-Wires)',
  'Olécranon (2 Agujas K)': 'Olecranon (2 K-Wires)',
  'Olécranon (1 Tornillo Ø6.5)': 'Olecranon (1 Screw Ø6.5)',
  'Recta 3.5 mm (Moldeo libre)': 'Straight 3.5 mm (Free contour)',
  'Curva Pelvis / Acetábulo (R88)': 'Curved Pelvis / Acetabulum (R88)',
  'En J (Pelvis / Columna Post.)': 'J-Plate (Pelvis / Post. Column)',
  'En Y (Húmero Distal / Acetábulo)': 'Y-Plate (Distal Humerus / Acetabulum)',
  'Spring Plate / Resorte (Pared Post.)': 'Spring Plate (Post. Wall Buttress)',
  'Sínfisis Púbica (Suprapúbica)': 'Pubic Symphysis (Suprapubic)',
  'Calcáneo Perimetral (Bajo Perfil)': 'Perimeter Calcaneus (Low Profile)',
  'Tibia Distal Medial (Cuchara 3.5 / 2.7 mm)': 'Medial Distal Tibia (Spoon 3.5 / 2.7 mm)',
  'Tibia Distal Anterolateral (Chaput / L)': 'Anterolateral Distal Tibia (Chaput / L)',
  'Tibia Distal Posterior / Posterolateral (Sostén)': 'Posterior / Posterolateral Distal Tibia (Buttress)',
  'Peroné Distal Anatómica (2.7 / 3.5 mm)': 'Anatomic Distal Fibula (2.7 / 3.5 mm)',

  // Banner de Recuperación (workspaceStability.js)
  '🔄 Planificación guardada automáticamente': '🔄 Auto-saved surgical planning found',
  'Restaurar': 'Restore',
  'Descartar': 'Discard',
  'Planificación anterior recuperada automáticamente.': 'Previous planning automatically restored.',
  'Borrador anterior descartado.': 'Previous draft discarded.',
  'Acción rehecha.': 'Action redone.',
  'No hay acciones para rehacer.': 'Nothing to redo.',
  'Punto restaurado.': 'Point restored.',
  'Trazos ocultos temporalmente (Rx limpia). Pulse el ojo nuevamente para mostrarlos.': 'Overlays temporarily hidden (clean X-ray). Click the eye icon again to restore.',
  'Trazos visibles nuevamente.': 'Overlays visible again.',

  // Modal de Informe Clínico (reportGenerator.js)
  'Generar Informe Clínico (Imprimir / PDF)': 'Generate Clinical Report (Print / PDF)',
  'Verifique los datos antes de emitir el documento de planificación': 'Verify details before generating the planning document',
  '1. Datos del Especialista y Centro': '1. Specialist & Institution Details',
  'Cirujano': 'Surgeon',
  'Especialidad': 'Specialty',
  'Centro / Clínica': 'Hospital / Clinic',
  '2. Datos del Paciente y Referencia Clínica': '2. Patient Details & Clinical Reference',
  'Paciente': 'Patient',
  'Nombre completo': 'Full name',
  'Cédula / Historia · Edad · Sexo': 'ID / Record · Age · Sex',
  'Referencia Clínica / Motivo': 'Clinical Reference / Reason',
  'Planteamiento y Plan Quirúrgico': 'Surgical Plan & Strategy',
  '3. Contenido del Informe': '3. Report Contents',
  'Radiografía Pre-Op': 'Pre-Op Radiograph',
  'Radiografía Post-Op': 'Post-Op Radiograph',
  'Mediciones / Comparativa': 'Measurements / Comparison',
  'Implantes y Prótesis': 'Implants & Prostheses',
  'En el diálogo de impresión elija "Guardar como PDF" si desea archivarlo.': 'Choose "Save as PDF" in the print dialog to archive the report.',
  '🖨️ Imprimir / Guardar PDF': '🖨️ Print / Save PDF',
  'Ortopedia y Traumatología': 'Orthopedic Surgery & Traumatology',

  // Modal de Solicitud Comercial (orderListManager.js)
  '📋 Solicitud a Casa Comercial': '📋 Medical Supplier Request',
  'Sets completos por sistema (Trauma y Artroplastia), desglose de tornillos, biomaterial, Plan A y Plan B': 'Complete implant sets (Trauma & Arthroplasty), screw breakdown, biomaterial, Plan A & Plan B',
  'Biomaterial preferido': 'Preferred biomaterial',
  'Titanio (Ti-6Al-4V)': 'Titanium (Ti-6Al-4V)',
  'Acero Inoxidable (316L)': 'Stainless Steel (316L)',
  'Aleación CoCr / Titanio (Prótesis)': 'CoCr / Titanium Alloy (Arthroplasty)',
  'Indistinto / Según disponibilidad': 'Either / Subject to availability',
  'Añadir Plan B (Respaldo)': 'Add Plan B (Backup)',
  'Insumos complementarios e instrumental': 'Complementary supplies & instrumentation',
  'Injerto óseo (aloinjerto / chips / matriz o sustituto óseo)': 'Bone graft (allograft / chips / bone substitute)',
  'Cemento óseo PMMA con antibiótico + restrictor/mezclador': 'Antibiotic-loaded PMMA bone cement + restrictor/mixer',
  'Alambres de cerclaje / cables metálicos + tensor': 'Cerclage wires / metallic cables + tensioner',
  'Motor quirúrgico / sierra oscilante / fresado flexible': 'Surgical power drill / oscillating saw / flexible reamers',
  'Intensificador de imágenes (Arco en C) + mesa radiolúcida': 'C-Arm fluoroscopy + radiolucent table',
  'Observaciones quirúrgicas adicionales': 'Additional surgical notes',
  'Vista previa del pedido (editable antes de enviar)': 'Order preview (editable before sending)',
  '📋 Copiar': '📋 Copy',
  '🖨️ Imprimir / PDF': '🖨️ Print / PDF',

  // Modales auxiliares frecuentes (Paciente, Guardar/Exportar, Perfiles, Config, Comparar)
  'Datos del Paciente': 'Patient Details',
  'Datos del Paciente y Planteamiento Quirúrgico': 'Patient Details & Surgical Plan',
  'Se guardan localmente en el caso (.trauma) y se completan automáticamente en el Informe': 'Saved locally in the .trauma case file and auto-filled into the Report',
  'Nombre completo del paciente': 'Patient full name',
  'Ej. Carlos Mendoza': 'e.g., John Smith',
  'Cédula / Documento / Historia': 'ID / Record Number',
  'Ej. V-18.450.210': 'e.g., MRN-184502',
  'Edad (años)': 'Age (years)',
  'Ej. 42 años': 'e.g., 42 yrs',
  'Otro': 'Other',
  'No aplica': 'Not applicable',
  'Referencia clínica / Motivo de planificación': 'Clinical reference / Planning reason',
  'Ej. Fractura de radio distal izquierda · Planificación preoperatoria': 'e.g., Left distal radius fracture · Preoperative planning',
  'Ej. Reducción abierta y osteosíntesis mediante abordaje volar de Henry con placa bloqueada DVR 2.4 mm de ángulo variable + control fluoroscópico...': 'e.g., Open reduction and internal fixation via volar Henry approach with 2.4 mm variable-angle DVR plate + fluoroscopic check...',
  'Limpiar ficha': 'Clear form',
  'Guardar datos': 'Save details',
  'Guardar Datos': 'Save Details',
  'Datos de la ficha clínica guardados.': 'Patient details saved.',
  'Cédula / Historia': 'ID / Record',
  'Edad': 'Age',
  'Sexo': 'Sex',
  'Lateralidad': 'Laterality',
  'No especificado': 'Not specified',
  'Masculino': 'Male',
  'Femenino': 'Female',
  'Derecha': 'Right',
  'Izquierda': 'Left',
  'Bilateral': 'Bilateral',
  // Modal Comparativa Pre-Op vs Post-Op (patientManager.js)
  'Comparativa Prequirúrgica vs. Posquirúrgica': 'Preoperative vs. Postoperative Comparison',
  'Evaluación objetiva de la corrección angular y lineal obtenida': 'Objective evaluation of angular and linear correction achieved',
  '📄 Generar Informe': '📄 Generate Report',
  'Aún no hay radiografías cargadas en Pre-Op ni en Post-Op.': 'No radiographs loaded in Pre-Op or Post-Op yet.',
  'Falta radiografía Posquirúrgica:': 'Postoperative radiograph missing:',
  'cambie al botón': 'switch to the',
  'en la barra superior, cargue la Rx postoperatoria y trace las mismas mediciones para calcular la corrección exacta (Δ).': 'button on the top bar, load the post-op X-ray, and trace the same measurements to calculate exact correction (Δ).',
  'Solo hay datos en': 'Only',
  '. Cambie a': 'data available. Switch to',
  'si desea registrar las mediciones preoperatorias.': 'if you wish to record preoperative measurements.',
  'Comparando': 'Comparing',
  'contra': 'vs.',
  '. Los parámetros se emparejan automáticamente por herramienta.': '. Parameters are automatically paired by tool.',
  'Leve': 'Mild',
  'Severo': 'Severe',
  'No hay mediciones trazadas todavía para comparar.': 'No measurements traced yet to compare.',
  'Parámetro Radiográfico': 'Radiographic Parameter',
  'Corrección (Δ)': 'Correction (Δ)',
  // Modal Perfiles Locales (profilesManager.js)
  'Perfiles y Casos Clínicos': 'Profiles & Clinical Cases',
  'Guardado 100% local en su dispositivo (IndexedDB) · Respaldo portátil .json': 'Saved 100% locally on your device (IndexedDB) · Portable .json backup',
  'Guardar planificación actual': 'Save current planning',
  'Ej. Caso 01 — Fx Radio Distal (sin datos sensibles)': 'e.g., Case 01 — Distal Radius Fx (de-identified)',
  'Lado: Derecha': 'Side: Right',
  'Lado: Izquierda': 'Side: Left',
  'Lado: Bilateral': 'Side: Bilateral',
  'Lado: No aplica': 'Side: N/A',
  'Notas quirúrgicas breves (ej. abordaje volar Henry, placa DVR 2.4 mm, cuña 8 mm)...': 'Brief surgical notes (e.g., volar Henry approach, 2.4 mm DVR plate, 8 mm wedge)...',
  'Actualizar caso': 'Update case',
  'Guardar como nuevo': 'Save as new',
  'Buscar por nombre, región o notas...': 'Search by name, region, or notes...',
  'Importar .json': 'Import .json',
  '0 casos guardados localmente': '0 cases saved locally',
  'Abra un módulo y cargue una radiografía para guardar un caso.': 'Open a module and load a radiograph to save a case.',
  'Cargue una radiografía en un módulo anatómico antes de guardar un caso.': 'Load a radiograph in an anatomical module before saving a case.',
  'No se pudo serializar la imagen radiográfica para el perfil.': 'Could not serialize the radiograph image for this profile.',
  'Archivo no válido: no corresponde a un caso exportado de TraumaPlan.': 'Invalid file: not an exported TraumaPlan case.',
  'Error al leer el archivo .json. Verifique que no esté dañado.': 'Error reading .json file. Verify it is not corrupted.',
  'Aún no tiene perfiles guardados. Cargue una radiografía, realice su planificación y pulse "Guardar como nuevo".': 'No saved profiles yet. Load a radiograph, complete your planning, and click "Save as new".',
  'No se encontraron casos que coincidan con su búsqueda.': 'No cases matched your search.',
  'Abierto': 'Open',
  'Abrir caso': 'Open case',
  'Exportar .json': 'Export .json',
  // Modal Configuraciones (settingsManager.js)
  'Configuraciones — TraumaPlan': 'Settings — TraumaPlan',
  'Preferencias guardadas 100% localmente en este dispositivo': 'Preferences saved 100% locally on this device',
  '1. Perfil del Especialista (Exportación PNG)': '1. Specialist Profile (PNG Export)',
  'Nombre del cirujano': 'Surgeon name',
  'Ej. Dr. Juan Pérez': 'e.g., Dr. John Smith',
  'Hospital / Clínica / Servicio': 'Hospital / Clinic / Department',
  'Ej. Servicio de Traumatología': 'e.g., Orthopedic Surgery Dept.',
  'Incluir sello clínico al exportar imagen PNG': 'Include clinical stamp on PNG image export',
  'Añade barra inferior con nombre del especialista, región, fecha y calibración': 'Adds a bottom bar with specialist name, region, date, and calibration',
  '2. Mediciones y Guías Anatómicas': '2. Measurements & Anatomical Guides',
  'Grosor de trazo': 'Stroke width',
  'Tamaño de texto': 'Text size',
  'Referencia de calibración predeterminada': 'Default calibration reference',
  'Esfera radiopaca estándar (25 mm)': 'Standard radiopaque marker ball (25 mm)',
  'Esfera radiopaca (30 mm)': 'Radiopaque marker ball (30 mm)',
  'Regla radiográfica (100 mm)': 'Radiographic ruler (100 mm)',
  'Mostrar mini-guía visual paso a paso automáticamente': 'Automatically show visual step-by-step mini-guide',
  'Despliega el diagrama SVG numerado y el paso activo al iniciar cada medición': 'Displays numbered SVG diagram and active step when starting each measurement',
  '3. Plantillas de Osteosíntesis': '3. Osteosynthesis Templates',
  'Opacidad inicial de placas y clavos': 'Default plate & nail opacity',
  'Mostrar longitudes (mm) en puntas de tornillos': 'Show lengths (mm) at screw tips',
  'Etiqueta cada tornillo calibrable al seleccionar una placa, clavo o fijador': 'Labels each adjustable screw when selecting a plate, nail, or fixator',
  '4. Privacidad y Aviso Legal': '4. Privacy & Legal Notice',
  'Recordar aceptación del aviso legal en este dispositivo': 'Remember legal notice acceptance on this device',
  'Evita repetir la lectura obligatoria en futuras sesiones del mismo navegador': 'Skips mandatory re-reading in future sessions on this browser',
  'Ver Aviso Legal nuevamente': 'View Legal Notice again',
  'Restablecer': 'Reset',
  'Guardar cambios': 'Save changes',
  // Placeholders de ReportGenerator y OrderListManager
  'Ej. Dr. Fausto Paniagua': 'e.g., Dr. Fausto Paniagua',
  'Hospital / Clínica': 'Hospital / Clinic',
  'Ej. Fractura de tibia distal izquierda · Planificación preoperatoria': 'e.g., Left distal tibia fracture · Preoperative planning',
  'Describa abordaje, reducción planificada, secuencia de fijación y consideraciones...': 'Describe approach, planned reduction, fixation sequence, and considerations...',
  'Ej.: Paciente osteoporótico, confirmar disponibilidad de tornillos de bloqueo largos y cemento con gentamicina...': 'e.g., Osteoporotic bone, confirm availability of long locking screws and antibiotic cement...',
  // Modal Guardar / Exportar Estudio y extras
  'Guardar y Exportar Estudio': 'Save & Export Study',
  '💾 Guardar y Exportar Estudio': '💾 Save & Export Study',
  'Exportación local sin nube para PC, teléfono y tablet': '100% local cloud-free export for PC, phone & tablet',
  '× Cerrar': '× Close',
  '1. Imagen Final (PNG)': '1. Final Image (PNG)',
  'Genera una lámina clínica en alta resolución con trazos, ficha del paciente, mediciones e implantes o prótesis.': 'Generates a high-resolution clinical plate with overlays, patient details, measurements & implants/prostheses.',
  'Descargar Placa Actual Medida (PNG)': 'Download Current Measured X-Ray (PNG)',
  'Radiografía activa + tabla de ángulos/longitudes + implantes': 'Active radiograph + angles/lengths table + implants',
  'Descargar Reporte Comparativo Pre/Post (PNG)': 'Download Pre/Post Comparison Report (PNG)',
  'Placas Pre-Op y Post-Op lado a lado + tabla de corrección (Δ)': 'Pre-Op & Post-Op X-rays side by side + correction table (Δ)',
  '2. Proyecto Editable (.trauma)': '2. Editable Project (.trauma)',
  'Guarda el estudio completo para reabrirlo después con placas Pre/Post, proyecciones, mediciones e implantes editables.': 'Saves the complete study to reopen later with editable Pre/Post X-rays, views, measurements & implants.',
  'Descargar Estudio Editable (.trauma)': 'Download Editable Study (.trauma)',
  'Respaldo portátil para PC, teléfono o Google Drive': 'Portable backup for PC, phone, or Google Drive',
  'Abrir Estudio Guardado (.trauma)': 'Open Saved Study (.trauma)',
  'Carga un archivo .trauma o .json previamente exportado': 'Load a previously exported .trauma or .json file',
  '3. Documento Clínico Imprimible': '3. Printable Clinical Document',
  'Reporte Quirúrgico (PDF)': 'Surgical Report (PDF)',
  'Informe clínico completo listo para imprimir o archivar': 'Complete clinical report ready to print or archive',
  'Placa actual medida exportada como imagen PNG.': 'Current measured radiograph exported as PNG image.',
  'Reporte comparativo Pre/Post exportado como imagen PNG.': 'Pre/Post comparison report exported as PNG image.',
  'Estudio editable (.trauma) guardado correctamente.': 'Editable study (.trauma) saved successfully.',
  'Cargue una radiografía en la fase actual para exportar su imagen PNG.': 'Load a radiograph in the current phase to export its PNG image.',
  'Cargue al menos una radiografía Pre-Op o Post-Op para exportar el comparativo.': 'Load at least one Pre-Op or Post-Op radiograph to export the comparison.',
  'Cargue al menos una radiografía antes de guardar el estudio editable (.trauma).': 'Load at least one radiograph before saving the editable study (.trauma).',
  'Abrir archivo .trauma': 'Open .trauma file',
  'Guardar archivo editable .trauma': 'Save editable .trauma file',
  'Exportar imagen PNG': 'Export PNG image',
  'Exportar Comparativa Pre/Post (PNG)': 'Export Pre/Post Comparison (PNG)',
  'Perfiles Locales': 'Local Profiles',
  'Guardar Perfil Actual': 'Save Current Profile',
  'Configuraciones': 'Settings',
  'Guardar Cambios': 'Save Changes',
  'Ver Aviso Legal': 'View Legal Notice',
  'Comparativa Pre-Op vs. Post-Op': 'Pre-Op vs. Post-Op Comparison',
  'Ángulo Libre (3 pts)': 'Free Angle (3 pts)',
  'Ángulo entre 2 Ejes': 'Angle Between 2 Axes',
  'Regla Lineal (mm)': 'Linear Ruler (mm)',
  'Regla Lineal': 'Linear Ruler',

  // Prompts frecuentes
  'Modo edición libre: mueva puntos, cuadros, fragmentos, implantes o prótesis.': 'Free edit mode: drag points, labels, fragments, implants, or prostheses.',
  'Configuraciones guardadas localmente.': 'Settings saved locally.',
  'Elemento eliminado.': 'Element deleted.',
  'Posición afinada correctamente.': 'Position refined.',
  'Calibración cancelada.': 'Calibration canceled.',
  'Trazo cancelado. Modo edición activo.': 'Tracing canceled. Edit mode active.',
  'Recorte de fragmento cancelado.': 'Fragment cut canceled.',
  'Mediciones bloqueadas: mueva implantes, prótesis o fragmentos sin desplazar ángulos.': 'Measurements locked: move implants, prostheses, or fragments without shifting angles.',
  'Mediciones desbloqueadas: arrastre cualquier punto o cuadro para afinar.': 'Measurements unlocked: drag any point or label to refine.',
  'Modo Ventana/Nivel PACS desactivado.': 'PACS Window/Level mode off.',
  'Modo Ventana/Nivel PACS activo: arrastre sobre la Rx (↔ Contraste · ↕ Brillo). Esc para salir.': 'PACS Window/Level active: drag on X-ray (↔ Contrast · ↕ Brightness). Press Esc to exit.',
  'Vista individual restaurada.': 'Single view restored.',
  'Pantalla dividida AP | Lateral activada. Use "⇄ Editar" para intercambiar proyecciones.': 'Split screen AP | Lateral enabled. Use "⇄ Edit" to switch active projection.',
  'Unidad establecida en milímetros (mm).': 'Unit set to millimeters (mm).',
  'Unidad establecida en centímetros (cm).': 'Unit set to centimeters (cm).',
  'Unidad cambiada a centímetros (cm).': 'Unit switched to centimeters (cm).',
  'Unidad cambiada a milímetros (mm).': 'Unit switched to millimeters (mm).',
  'Solicitud copiada al portapapeles.': 'Order copied to clipboard.',
  'Plantilla de osteosíntesis eliminada.': 'Osteosynthesis template deleted.',
  'Fragmentos, implantes y prótesis eliminados. Las mediciones y la escala se conservan.': 'Fragments, implants, and prostheses cleared. Measurements and scale preserved.',
  'Mediciones, fragmentos, implantes y prótesis limpiados. La radiografía y su escala se conservan.': 'Measurements, fragments, implants, and prostheses cleared. Radiograph and scale preserved.'
};

/* ============================================================
   2. REGLAS DINÁMICAS (REGEX / FRASES PARAMÉTRICAS ES → EN)
   ============================================================ */
const PATTERN_ES_TO_EN = [
  [/^(\d+)\s+mediciones$/i, '$1 measurements'],
  [/^(\d+)\s+puntos$/i, '$1 points'],
  [/^(\d+)\s+orif\.$/i, '$1 holes'],
  [/^Talla\s+(\d+)$/i, 'Size $1'],
  [/^Opac\s+(\d+%)$/i, 'Opac $1'],
  [/^Opacidad actual:\s*(\d+%)$/i, 'Current opacity: $1'],
  [/^(\d+)\s+fragmentos?\s*·\s*(\d+)\s+implantes?$/i, '$1 frag. · $2 implants'],
  [/^(\d+)\s+frag\.\s*·\s*(\d+)\s+imp\.\s*·\s*(\d+)\s+prót\.$/i, '$1 frag. · $2 imp. · $3 prosth.'],
  [/^Distancia medida en la imagen:\s*([\d.]+)\s*px$/i, 'Measured distance on image: $1 px'],
  [/^Calibrado\s*\((.+)\)$/i, 'Calibrated ($1)'],
  [/^Auto-DICOM\s*\((.+)\)$/i, 'Auto-DICOM ($1)'],
  [/^Vista:\s*Frente$/i, 'View: Front'],
  [/^Vista:\s*Perfil$/i, 'View: Profile'],
  [/^Vista:\s*Lateral$/i, 'View: Lateral'],
  [/^Vista:\s*AP\s*\(Dorsal\)$/i, 'View: AP (Dorsal)'],
  [/^Vista:\s*Superior$/i, 'View: Superior'],
  [/^Vista:\s*AP\/Perfil$/i, 'View: AP/Profile'],
  [/^Vista:\s*Axial$/i, 'View: Axial'],
  [/^Vista:\s*AP\s*Pelvis$/i, 'View: AP Pelvis'],
  [/^Vista:\s*Inlet\s*\/\s*Obt\.$/i, 'View: Inlet / Obt.'],
  [/^Vista:\s*Inlet\s*\/\s*Outlet$/i, 'View: Inlet / Outlet'],
  [/^Vista:\s*AP$/i, 'View: AP'],
  [/^Tornillos\s*\((\d+\/\d+)(?:\s*·\s*(\d+)B\/(\d+)C)?\)$/i, (_, c, b, ct) => (b !== undefined ? `Screws (${c} · ${b}L/${ct}C)` : `Screws (${c})`)],
  [/^Región:\s*(.+)$/i, (_, r) => `Region: ${translateFragmentEn(r)}`],
  [/^Pre-Op:\s*(\d+)\s*med\.$/i, 'Pre-Op: $1 meas.'],
  [/^Post-Op:\s*(\d+)\s*med\.$/i, 'Post-Op: $1 meas.'],
  [/^Pre-Op:\s*Sin Rx$/i, 'Pre-Op: No X-Ray'],
  [/^Post-Op:\s*Sin Rx$/i, 'Post-Op: No X-Ray'],
  [/^Implantes\s*\/\s*Prótesis:\s*(\d+)$/i, 'Implants / Prostheses: $1'],
  [/^Unidad:\s*(mm|cm)$/i, 'Unit: $1'],
  [/^hace unos segundos$/i, 'just now'],
  [/^hace (\d+) min$/i, '$1 min ago'],
  [/^hace (\d+) h$/i, '$1 h ago'],
  [/^hace (\d+) días?$/i, '$1 d ago'],
  [/^Paso\s*(\d+\/\d+):\s*/i, 'Step $1: '],
  [/^Módulo\s+(.+?)\s+activo\.\s*Abra\s+"Medir"\s+o\s+"Cirugía"\s+a\s+la\s+izquierda\.$/i, (_, m) => `${translateFragmentEn(m)} module active. Open "Measure" or "Surgery" on the left.`],
  [/^Módulo\s+(.+?)\s+listo\.\s*Cargue\s+una\s+radiografía\/DICOM\s+o\s+abra\s+un\s+estudio\s+en\s+"Guardar"\.$/i, (_, m) => `${translateFragmentEn(m)} module ready. Load an X-ray/DICOM or open a saved study in "Save".`],
  [/^Fase Prequirúrgica\s*·\s*Proyección\s*(.+?):.+$/i, 'Pre-Op Phase · $1 View: load radiograph (JPG, PNG, or DICOM .dcm from CD) or open a saved study in "Save".'],
  [/^Fase Posquirúrgica\s*·\s*Proyección\s*(.+?):.+$/i, 'Post-Op Phase · $1 View: load radiograph (JPG, PNG, or DICOM .dcm) to measure and compare with Pre-Op.'],
  [/^(\d+)\s+mediciones\s+(Pre-Op|Post-Op)$/i, '$1 $2 measurements'],
  [/^(\d+)\s+parámetros?\s+en\s+tabla$/i, (_, n) => `${n} parameter${n === '1' ? '' : 's'} in table`],
  [/^Paciente:\s*(.+?)\s*·\s*Unidad activa:\s*(mm|cm)$/i, 'Patient: $1 · Active unit: $2'],
  [/^Evaluación comparativa Pre-Op vs\.\s*Post-Op\s*·\s*Unidad activa:\s*(mm|cm)$/i, 'Pre-Op vs. Post-Op comparison · Active unit: $1'],
  [/^Ficha clínica actualizada:\s*(.+)\.$/i, 'Patient details updated: $1.'],
  [/^(\d+)\s+casos?\s+guardados?\s+localmente$/i, (_, n) => `${n} case${n === '1' ? '' : 's'} saved locally`],
  [/^Editando:\s*(.+)$/i, 'Editing: $1'],
  [/^Caso\s+"(.+)"\s+guardado localmente en su dispositivo\.$/i, 'Case "$1" saved locally on your device.'],
  [/^Caso\s+"(.+)"\s+exportado como archivo \.json\.$/i, 'Case "$1" exported as .json file.'],
  [/^Caso\s+"(.+)"\s+eliminado\.$/i, 'Case "$1" deleted.'],
  [/^No se pudo guardar el caso:\s*(.+)\.$/i, 'Could not save case: $1.'],
  [/^(.+?)\s*·\s*(\d+)\s*med\.\s*·\s*(\d+)\s*frag\.\s*·\s*(\d+)\s*imp\.(\s*·\s*Calibrado)?$/i, (_, prefix, m, f, im, cal) => `${translateFragmentEn(prefix)} · ${m} meas. · ${f} frag. · ${im} imp.${cal ? ' · Calibrated' : ''}`],
  [/^Sin calibrar$/i, 'Uncalibrated'],
  [/^Escala:\s*([\d.]+)\s*px\/mm$/i, 'Scale: $1 px/mm'],
  [/^Ventana\/Nivel PACS\s*·\s*Brillo:\s*(\d+%)\s*·\s*Contraste:\s*(\d+%)$/i, 'PACS Window/Level · Brightness: $1 · Contrast: $2']
];

const PHRASE_REPLACEMENTS_EN = [
  ['Set completo Placas Pilón Tibial y Tobillo (Medial, Anterolateral/Chaput, Posterior y Peroné Distal 3.5/2.7 mm)', 'Complete Tibial Pilon & Ankle Plate Set (Medial, Anterolateral/Chaput, Posterior & Distal Fibula 3.5/2.7 mm)'],
  ['Set completo Placa Anatómica Medial de Tibia Distal en Cuchara (Der./Izq., 3.5/2.7 mm) + tornillos rafting/bloqueados', 'Complete Medial Distal Tibia Anatomic Spoon Plate Set (R/L, 3.5/2.7 mm) + rafting/locking screws'],
  ['Set completo Placa Anatómica Anterolateral de Tibia Distal / Chaput en L (Der./Izq., 3.5/2.7 mm) + tornillos rafting', 'Complete Anterolateral Distal Tibia / Chaput L-Plate Set (R/L, 3.5/2.7 mm) + rafting screws'],
  ['Set completo Placa de Sostén Posterior / Posterolateral de Tibia Distal (Volkmann, 3.5/2.7 mm) + tornillos antideslizantes', 'Complete Posterior / Posterolateral Distal Tibia Buttress Plate Set (Volkmann, 3.5/2.7 mm) + antiglide screws'],
  ['Set completo Placa Anatómica de Peroné Distal Bajo Perfil (Der./Izq., 2.7/3.5 mm) + tornillos bloqueados/corticales', 'Complete Low-Profile Anatomic Distal Fibula Plate Set (R/L, 2.7/3.5 mm) + locking/cortical screws'],
  ['Set completo Placa Anatómica de Olécranon con Gancho Proximal (Der./Izq., 3.5/2.7 mm + tornillo Home-Run largo)', 'Complete Anatomic Olecranon Hook Plate Set (R/L, 3.5/2.7 mm + long Home-Run screw)'],
  ['Set completo Placa Anatómica de Olécranon con Gancho Proximal (3.5/2.7 mm + tornillo Home-Run)', 'Complete Anatomic Olecranon Hook Plate Set (3.5/2.7 mm + Home-Run screw)'],
  ['Set completo Clavo Femoral Retrógrado (Ø9–13 mm, 160–380 mm + bloqueos condilares y proximales + fresas)', 'Complete Retrograde Femoral Nail Set (Ø9–13 mm, 160–380 mm + condylar & proximal locks + reamers)'],
  ['Set completo Clavo Femoral Retrógrado (Ø9–13 mm, 160–380 mm + bloqueos condilares y proximales)', 'Complete Retrograde Femoral Nail Set (Ø9–13 mm, 160–380 mm + condylar & proximal locks)'],
  ['Set completo Placas de Reconstrucción Maleables Rectas 3.5 mm (todas las longitudes) + grifas/pinzas de moldeo', 'Complete Straight 3.5 mm Malleable Reconstruction Plate Set (all lengths) + bending irons'],
  ['Set completo Placas de Reconstrucción Curvas Pelvis / Acetábulo (R88, 3.5 mm) + grifas de moldeo y tornillos largos', 'Complete Curved Pelvic / Acetabular Reconstruction Plate Set (R88, 3.5 mm) + bending irons & long screws'],
  ['Set completo Placa de Reconstrucción en J (Pelvis / Columna Posterior 3.5 mm) + grifas de moldeo', 'Complete J-Shaped Reconstruction Plate Set (Pelvis / Posterior Column 3.5 mm) + bending irons'],
  ['Set completo Placa de Reconstrucción en Y (Húmero Distal / Acetábulo 3.5 mm) + tornillos 3.5 mm', 'Complete Y-Shaped Reconstruction Plate Set (Distal Humerus / Acetabulum 3.5 mm) + 3.5 mm screws'],
  ['Set completo Spring Plate / Placa Resorte 3.5 mm (contención pared posterior) + tornillos corticales', 'Complete 3.5 mm Spring Plate Set (posterior wall buttress) + cortical screws'],
  ['Set completo Placa Suprapúbica de Sínfisis Púbica (4–6 orif., 3.5 mm) + tornillos largos', 'Complete Suprapubic Symphysis Plate Set (4–6 holes, 3.5 mm) + long screws'],
  ['Set completo Placa Perimetral de Calcáneo Bajo Perfil (2.7 / 3.5 mm, Der./Izq.) + tornillos bloqueados/corticales', 'Complete Low-Profile Perimeter Calcaneus Plate Set (2.7 / 3.5 mm, R/L) + locking/cortical screws'],
  ['Set completo Placa Perimetral de Calcáneo Bajo Perfil (2.7 / 3.5 mm)', 'Complete Low-Profile Perimeter Calcaneus Plate Set (2.7 / 3.5 mm)'],
  ['Set completo Placas de Reconstrucción Maleables 3.5 mm (Recta, Curva Pelvis R88, En J, En Y, Spring y Sínfisis) + grifas', 'Complete 3.5 mm Malleable Reconstruction Plate Set (Straight, Curved Pelvis R88, J, Y, Spring & Symphysis) + benders'],
  ['Set completo Placas Rectas Bloqueadas (LCP) — todas las longitudes y tornillos', 'Complete Straight Locking Plates (LCP) Set — all lengths & screws'],
  ['Set completo Placas LCP 3.5 mm (pequeños fragmentos) + tornillos', 'Complete 3.5 mm Small Fragment LCP Set + screws'],
  ['Set completo Placas LCP 4.5 mm (grandes fragmentos) + tornillos', 'Complete 4.5 mm Large Fragment LCP Set + screws'],
  ['Set completo Placa Condilar / LISS (fémur distal / tibia proximal)', 'Complete Condylar / LISS Plate Set (distal femur / proximal tibia)'],
  ['Set completo Placa Condilar Bloqueada (LISS) — Der./Izq. y todas las longitudes', 'Complete Locking Condylar Plate (LISS) Set — R/L & all lengths'],
  ['Set completo Placa Húmero Proximal (PHILOS) + tornillos bloqueados y calcar', 'Complete Proximal Humerus Plate (PHILOS) Set + locking & calcar screws'],
  ['Set completo Placa Húmero Proximal (PHILOS)', 'Complete Proximal Humerus Plate (PHILOS) Set'],
  ['Set completo Placa Helicoidal de Húmero MIPO (90°, Der./Izq.) + tornillos bloqueados/corticales 3.5 mm', 'Complete MIPO Helical Humeral Plate Set (90°, R/L) + 3.5 mm locking/cortical screws'],
  ['Set completo Placa Helicoidal de Húmero (MIPO 90° Der./Izq.) + tornillos 3.5 mm', 'Complete Helical Humeral Plate Set (MIPO 90° R/L) + 3.5 mm screws'],
  ['Set completo Placas Condilares de Húmero Distal (Medial + Dorsolateral 3.5/2.7 mm)', 'Complete Distal Humerus Condylar Plate Set (Medial + Dorsolateral 3.5/2.7 mm)'],
  ['Set completo Placa Condilar Medial de Húmero Distal (Der./Izq.) + tornillos 3.5/2.7 mm', 'Complete Medial Distal Humerus Condylar Plate Set (R/L) + 3.5/2.7 mm screws'],
  ['Set completo Placa Condilar Dorsolateral de Húmero Distal (Der./Izq.) + tornillos 3.5/2.7 mm', 'Complete Dorsolateral Distal Humerus Condylar Plate Set (R/L) + 3.5/2.7 mm screws'],
  ['Set completo Sistema DHS (130°–140°, tornillos deslizantes y placas 4.5 mm)', 'Complete DHS System Set (130°–140°, lag screws & 4.5 mm plates)'],
  ['Set completo Sistema DHS (130°–140°) + placa 4.5 mm', 'Complete DHS System Set (130°–140°) + 4.5 mm plate'],
  ['Set completo Placa Volar Radio Distal (DVR ángulo variable, Der./Izq.)', 'Complete Volar Distal Radius Plate Set (Variable-angle DVR, R/L)'],
  ['Set completo Placa Volar Radio Distal (DVR ángulo variable)', 'Complete Volar Distal Radius Plate Set (Variable-angle DVR)'],
  ['Set completo Placas Anatómicas de Clavícula (Der./Izq.) + tornillos 3.5/2.7 mm', 'Complete Anatomic Clavicle Plate Set (R/L) + 3.5/2.7 mm screws'],
  ['Set completo Placa Gancho Clavicular (12/15/18 mm, Der./Izq.)', 'Complete Clavicle Hook Plate Set (12/15/18 mm, R/L)'],
  ['Set completo Clavo Endomedular de Húmero (Ø7–10 mm, todas las longitudes + bloqueos proximales/distales)', 'Complete Humeral IM Nail Set (Ø7–10 mm, all lengths + proximal/distal locks)'],
  ['Set completo Clavo Endomedular de Húmero (Ø7–10 mm, todas las longitudes + bloqueos)', 'Complete Humeral IM Nail Set (Ø7–10 mm, all lengths + locks)'],
  ['Set completo Clavo Endomedular de Tibia (todos los Ø y longitudes + bloqueos + fresas)', 'Complete Tibial IM Nail Set (all diameters & lengths + locks + reamers)'],
  ['Set completo Clavo Endomedular de Tibia (todos los Ø y longitudes)', 'Complete Tibial IM Nail Set (all diameters & lengths)'],
  ['Set completo Clavo Endomedular Femoral Estándar (todos los Ø y longitudes + fresas)', 'Complete Standard Femoral IM Nail Set (all diameters & lengths + reamers)'],
  ['Set completo Clavo Endomedular de Fémur Estándar (todos los Ø y longitudes)', 'Complete Standard Femoral IM Nail Set (all diameters & lengths)'],
  ['Set completo Clavo Cefalomedular corto y largo (Der./Izq. + tornillos cefálicos)', 'Complete Short & Long Cephalomedullary Nail Set (R/L + lag screws)'],
  ['Set completo Clavo Cefalomedular corto y largo (Der./Izq.)', 'Complete Short & Long Cephalomedullary Nail Set (R/L)'],
  ['Set completo Fijador Externo Monolateral (barras, rótulas y pines Schanz 4–6 mm)', 'Complete Monolateral External Fixator Set (bars, clamps & 4–6 mm Schanz pins)'],
  ['Set de Fijación Externa Monolateral (barras carbono + pines Schanz)', 'Monolateral External Fixation Set (carbon bars + Schanz pins)'],
  ['Set de Banda de Tensión (agujas K 1.6/2.0 mm + tornillo esponjoso 6.5 mm/arandela + alambre 1.2 mm)', 'Tension Band Wiring Set (1.6/2.0 mm K-wires + 6.5 mm cancellous screw/washer + 1.2 mm wire)'],
  ['Caja de Tornillos Canulados 4.0 / 6.5 / 7.3 mm + arandelas', 'Cannulated Screws Box 4.0 / 6.5 / 7.3 mm + washers'],
  ['Caja de Tornillos Corticales (todas las longitudes + brocas y machuelos)', 'Cortical Screws Box (all lengths + drills & taps)'],
  ['Caja de Tornillos Esponjosos Rosca Parcial (canulados/macizos + arandelas)', 'Partially Threaded Cancellous Screws Box (cannulated/solid + washers)'],
  ['Caja de Tornillos Esponjosos Rosca Completa (todas las longitudes + arandelas)', 'Fully Threaded Cancellous Screws Box (all lengths + washers)'],
  ['Trauma · Placas y Tornillos', 'Trauma · Plates & Screws'],
  ['Trauma · Tornillos y Cerclaje', 'Trauma · Screws & Cerclage'],
  ['Trauma · Placas', 'Trauma · Plates'],
  ['Caja de Tornillos Canulados 4.0 / 6.5 / 7.3 mm + arandelas + guías', 'Cannulated Screws Box 4.0 / 6.5 / 7.3 mm + washers + guide wires'],
  ['Caja de Tornillos Canulados con Arandelas (Ø4.0 / 6.5 / 7.3 mm + agujas guía y brocas canuladas)', 'Cannulated Screws Box w/ Washers (Ø4.0 / 6.5 / 7.3 mm + guide wires & cannulated drills)'],
  ['Caja de Tornillos de Compresión Sin Cabeza / Herbert (2.4 / 3.0 / 4.5 mm)', 'Headless Compression / Herbert Screws Box (2.4 / 3.0 / 4.5 mm)'],
  ['Caja de Tornillos de Compresión Sin Cabeza / Herbert (Ø2.4 / 3.0 / 4.5 mm + guías y brocas canuladas)', 'Headless Compression / Herbert Screws Box (Ø2.4 / 3.0 / 4.5 mm + guide wires & cannulated drills)'],
  ['Set de Cerclaje Metálico (cables multifilamento + grapas crimp + tensor / alambre 1.2–1.5 mm)', 'Metallic Cerclage Set (multifilament cables + crimps + tensioner / 1.2–1.5 mm wire)'],
  ['Set de Cables Metálicos de Cerclaje + Grapas (Crimp) + tensor dinamométrico y pasacables', 'Metallic Cerclage Cable + Crimp Set + torque tensioner & cable passers'],
  ['Set de Alambres de Cerclaje Quirúrgico (1.0 / 1.2 / 1.5 mm) + pasahilos y pinza tensora', 'Surgical Cerclage Wire Set (1.0 / 1.2 / 1.5 mm) + wire passers & tensioner'],
  ['Set completo Placas Dorsales de Radio Distal (Columna Intermedia / Radial 2.4 mm)', 'Complete Dorsal Distal Radius Plate Set (Intermediate / Radial Column 2.4 mm)'],
  ['Set completo Placa Periprotésica de Fémur 4.5 mm (Der./Izq., todas las longitudes) + cables cerclaje, grapas y tornillos unicorticales/bloqueados', 'Complete 4.5 mm Periprosthetic Femoral Plate Set (R/L, all lengths) + cerclage cables, crimps & unicortical/locking screws'],
  ['Set completo Placa Periprotésica de Fémur 4.5 mm + cables de cerclaje + tornillos unicorticales/bloqueados', 'Complete 4.5 mm Periprosthetic Femoral Plate Set + cerclage cables + unicortical/locking screws'],
  ['Set completo Placa Platillo Tibial Medial / Posteromedial (3.5 mm + tornillos rafting)', 'Complete Medial / Posteromedial Tibial Plateau Plate Set (3.5 mm + rafting screws)'],
  ['Set completo Clavos Elásticos Pediátricos de Titanio (TEN / Nancy, Ø2.0–4.0 mm) + impactor, doblador y cortador', 'Complete Pediatric Titanium Elastic Nail Set (TEN / Nancy, Ø2.0–4.0 mm) + impactor, bender & cutter'],
  ['Set completo Clavos Elásticos Pediátricos de Titanio (TEN / Nancy Ø2.0–4.0 mm)', 'Complete Pediatric Titanium Elastic Nail Set (TEN / Nancy Ø2.0–4.0 mm)'],
  ['Set completo Fijador Externo Marco Delta de Tobillo / Pilón (barras carbono, rótulas, pines Schanz y pin transcalcáneo Steinmann)', 'Complete Ankle / Pilon Delta External Fixator Set (carbon rods, clamps, Schanz pins & transcalcaneal Steinmann pin)'],
  ['Set completo Fijador Externo Puente Transarticular (barras carbono, rótulas tubo-tubo y pines Schanz 4–6 mm)', 'Complete Transarticular Bridging External Fixator Set (carbon rods, tube-to-tube clamps & 4–6 mm Schanz pins)'],
  ['Set de Fijación Externa Transarticular / Marco Delta (puente rodilla/codo/tobillo + pines Schanz/Steinmann)', 'Transarticular / Delta External Fixation Set (knee/elbow/ankle bridge + Schanz/Steinmann pins)'],
  ['Trauma · Clavos y Fijación Externa', 'Trauma · Nails & External Fixation'],
  ['Set completo Hemiartroplastia Monopolar Thompson (cementada)', 'Complete Thompson Monopolar Hemiarthroplasty Set (cemented)'],
  ['Set completo Hemiartroplastia Monopolar Austin-Moore (no cementada)', 'Complete Austin-Moore Monopolar Hemiarthroplasty Set (uncemented)'],
  ['Set completo Hemiartroplastia Bipolar de Cadera (todas las copas y tallas)', 'Complete Bipolar Hip Hemiarthroplasty Set (all cups & sizes)'],
  ['Set completo ATC No Cementada (cotilos press-fit + cabezas + vástagos)', 'Complete Uncemented THA Set (press-fit cups + heads + stems)'],
  ['Set completo ATC Cementada (+ cemento PMMA con antibiótico)', 'Complete Cemented THA Set (+ antibiotic PMMA bone cement)'],
  ['Set completo Revisión de Cadera (vástagos largos estriados + cotilo revisión)', 'Complete Hip Revision Set (long fluted stems + revision cup)'],
  ['Set completo Prótesis Total de Rodilla (PTR) Primaria / Revisión', 'Complete Total Knee Arthroplasty (TKA) Primary / Revision Set'],
  ['Set completo Prótesis de Hombro (Hemi / Total Anatómica / Inversa RSA)', 'Complete Shoulder Arthroplasty Set (Hemi / Anatomic Total / Reverse RSA)'],
  ['Set completo Hemiartroplastia Monopolar de Thompson — todas las cabezas y vástagos', 'Complete Thompson Monopolar Hemiarthroplasty Set — all head & stem sizes'],
  ['Cementada (+ cemento óseo PMMA, restrictor e instrumental de raspado)', 'Cemented (+ PMMA bone cement, restrictor & broaching instruments)'],
  ['Set completo Hemiartroplastia Monopolar Austin-Moore — todas las cabezas y tallas', 'Complete Austin-Moore Monopolar Hemiarthroplasty Set — all head & stem sizes'],
  ['No cementada fenestrada (con raspas e impactores)', 'Uncemented fenestrated (with rasps & impactors)'],
  ['Set completo Hemiartroplastia Bipolar de Cadera — vástagos, cabezas internas y copas bipolares de todos los Ø', 'Complete Bipolar Hip Hemiarthroplasty Set — stems, inner heads & all bipolar cup sizes'],
  ['Vástago Cementado (+ PMMA)', 'Cemented Stem (+ PMMA)'],
  ['Vástago No Cementado (press-fit)', 'Uncemented Stem (press-fit)'],
  ['Set completo Artroplastia Total de Cadera (ATC) No Cementada — cotilos press-fit, insertos, cabezas y vástagos todas las tallas', 'Complete Uncemented Total Hip Arthroplasty (THA) Set — press-fit cups, liners, heads & all stem sizes'],
  ['No cementada (fresas acetabulares, raspas femorales y tornillos ilíacos)', 'Uncemented (acetabular reamers, femoral broaches & dome screws)'],
  ['Set completo Artroplastia Total de Cadera (ATC) Cementada — cotilos PE, vástagos pulidos y cabezas todas las tallas', 'Complete Cemented Total Hip Arthroplasty (THA) Set — PE cups, polished stems & all head sizes'],
  ['Cementada (incluir cemento óseo PMMA con antibiótico, restrictor y pistola)', 'Cemented (include antibiotic PMMA cement, restrictor & cement gun)'],
  ['Set completo Revisión de Cadera — vástagos largos estriados (todos los Ø y longitudes) + cotilos multiorificio de revisión', 'Complete Revision Hip Set — long fluted stems (all Ø & lengths) + multi-hole revision cups'],
  ['Revisión femoral/acetabular (fresas cónicas, tornillos ilíacos y cables/cerclajes)', 'Femoral/acetabular revision (conical reamers, dome screws & cerclage cables)'],
  ['Set completo Prótesis Total de Rodilla (PTR) de Revisión — componentes femorales, bandejas, vástagos y aumentos todas las tallas', 'Complete Revision Total Knee Arthroplasty (TKA) Set — femoral components, trays, stems & augments all sizes'],
  ['Set completo Prótesis Total de Rodilla (PTR) Primaria — fémur, tibia e insertos PE de todas las tallas y espesores', 'Complete Primary Total Knee Arthroplasty (TKA) Set — femur, tibia & PE inserts all sizes/thicknesses'],
  ['Instrumental completo de guías de corte (valgo 5°–7° / pendiente tibial) + cemento PMMA', 'Complete cutting guide instrumentation (5°–7° valgus / tibial slope) + PMMA cement'],
  ['Set completo Hemiartroplastia de Hombro — cabezas humerales y vástagos de todos los tamaños', 'Complete Shoulder Hemiarthroplasty Set — humeral heads & stems all sizes'],
  ['Artroplastia humeral anatómica (con pruebas, raspas y suturas de tuberosidades)', 'Anatomic humeral arthroplasty (trials, broaches & tuberosity sutures)'],
  ['Set completo Prótesis Total Anatómica de Hombro — vástagos, cabezas y componentes glenoideos de todos los tamaños', 'Complete Anatomic Total Shoulder Arthroplasty (TSA) Set — stems, heads & glenoid components all sizes'],
  ['Total anatómica de hombro (+ cemento PMMA para glenoide e instrumental)', 'Anatomic total shoulder (+ PMMA cement for glenoid & instruments)'],
  ['Set completo Prótesis Inversa de Hombro (RSA) — metaglenas, glenosferas, insertos y vástagos de todos los tamaños', 'Complete Reverse Shoulder Arthroplasty (RSA) Set — baseplates, glenospheres, liners & stems all sizes'],
  ['Artroplastia reversa (con tornillos bloqueados/no bloqueados de metaglena)', 'Reverse arthroplasty (with locking/non-locking baseplate screws)'],
  ['Referencia orientativa:', 'Planning ref.:'],
  ['cotilo', 'cup'],
  ['cabeza', 'head'],
  ['vástago', 'stem'],
  ['copa', 'cup'],
  ['glenosfera', 'glenosphere'],
  ['Talla', 'Size'],
  ['ángulo', 'angle'],
  ['Derecha', 'Right'],
  ['Izquierda', 'Left'],
  ['Set de Agujas de Kirschner Lisas y Roscadas (Ø1.2 / 1.4 / 1.6 / 2.0 / 2.5 mm) + motor', 'Smooth & Threaded Kirschner Wires Set (Ø1.2 / 1.4 / 1.6 / 2.0 / 2.5 mm) + wire driver'],
  ['Set de Agujas de Kirschner Punta Roscada (Ø1.2–2.5 mm, todas las longitudes) + motor y cortaalambres', 'Threaded-Tip Kirschner Wires Set (Ø1.2–2.5 mm, all lengths) + wire driver & cutter'],
  ['Set de Agujas de Kirschner Punta Trocar Lisas (Ø1.2–2.5 mm, todas las longitudes) + motor y doblador', 'Smooth Trocar-Tip Kirschner Wires Set (Ø1.2–2.5 mm, all lengths) + wire driver & bender'],
  ['Set de Botón Cortical / Suspensión (TightRope Sindesmosis / Dog Bone AC + guías)', 'Cortical Button / Suspensory Set (Syndesmosis TightRope / AC Dog Bone + guides)'],
  ['Set de Suspensión Coracoclavicular AC (Botón Cortical / Dog Bone + cintas de alta resistencia + guía broca canulada)', 'AC Coracoclavicular Suspensory Set (Cortical Button / Dog Bone + high-strength tape + cannulated drill guide)'],
  ['Set de Botón Cortical de Sindesmosis de Tobillo (TightRope + sutura de alta resistencia + guía broca canulada)', 'Ankle Syndesmosis Cortical Button Set (TightRope + high-strength suture + cannulated drill guide)'],
  ['Set completo Placa de Osteotomía HTO / DFO (TomoFix 4.5 mm + separadores de cuña)', 'Complete HTO / DFO Osteotomy Plate Set (TomoFix 4.5 mm + wedge spreaders)'],
  ['Set completo Placa de Osteotomía Tibial Medial HTO (tipo TomoFix 4.5/5.0 mm, Der./Izq.) + cinceles/separadores de cuña', 'Complete Medial Tibial HTO Plate Set (TomoFix-type 4.5/5.0 mm, R/L) + osteotomes & wedge spreaders'],
  ['Set completo Placa de Osteotomía Femoral Distal DFO (tipo TomoFix 4.5/5.0 mm, Der./Izq.) + instrumental de cuña', 'Complete Distal Femoral DFO Plate Set (TomoFix-type 4.5/5.0 mm, R/L) + wedge instrumentation'],
  ['Set completo Sistema de Cuello Femoral (FNS 130°) — pernos, antirrotatorios y placas 1–2 orif.', 'Complete Femoral Neck System Set (FNS 130°) — bolts, anti-rotation screws & 1–2 hole plates'],
  ['Set completo Sistema de Cuello Femoral FNS 130° (pernos 75–130 mm, tornillos antirrotatorios y placas 1–2 orif. + guía)', 'Complete Femoral Neck System Set FNS 130° (75–130 mm bolts, anti-rotation screws & 1–2 hole plates + guide)'],
  ['Set completo Placa Bloqueada de Fémur Proximal (PFLCP 4.5 mm) / Sistema DCS 95°', 'Complete Proximal Femoral Locking Plate Set (PFLCP 4.5 mm) / DCS 95° System'],
  ['Set completo Placa Bloqueada de Fémur Proximal PFLCP 4.5 mm (Der./Izq.) + tornillos canulados cefálicos 7.3/5.0 mm y diafisarios', 'Complete Proximal Femoral Locking Plate Set PFLCP 4.5 mm (R/L) + 7.3/5.0 mm cannulated cephalic & shaft screws'],
  ['Set completo Sistema DCS 95° (tornillo condilar dinámico 55–135 mm + placas 4.5 mm 6–14 orif. + tornillos corticales)', 'Complete DCS 95° System Set (55–135 mm dynamic condylar lag screw + 6–14 hole 4.5 mm plates + cortical screws)'],
  ['Aguja K Roscada', 'Threaded K-Wire'],
  ['Aguja K Lisa', 'Smooth K-Wire'],
  ['Botón Cortical Sindesmosis', 'Syndesmosis Cortical Button'],
  ['Botón Cortical Coracoclavicular AC', 'AC Coracoclavicular Button'],
  ['Placa HTO Tibia Medial', 'Medial Tibia HTO Plate'],
  ['Placa DFO Fémur Distal', 'Distal Femur DFO Plate'],
  ['PFLCP Fémur Prox.', 'Prox. Femur PFLCP'],
  ['Sistema DCS 95°', 'DCS 95° System'],
  ['cola doblada', 'bent tail'],
  ['Set completo Clavo Tibiotalocalcáneo TTC Retropié (Ø10–13 mm, 150–300 mm + bloqueos tibiales, talar y calcáneos PA/ML)', 'Complete Retrograde TTC Hindfoot Nail Set (Ø10–13 mm, 150–300 mm + tibial, talar & PA/ML calcaneal locks)'],
  ['Set completo Clavo Tibiotalocalcáneo TTC Retrógrado de Retropié (Ø10–13 mm, 150–300 mm + bloqueos tibiales, talar y calcáneo PA/ML + fresas)', 'Complete Retrograde TTC Hindfoot Nail Set (Ø10–13 mm, 150–300 mm + tibial, talar & PA/ML calcaneal locks + reamers)'],
  ['Set completo Placa Anatómica de Rótula (Malla / Estrella / Canasta 2.7 mm + tornillos bloqueados)', 'Complete Anatomic Patella Plate Set (Mesh / Star / Basket 2.7 mm + locking screws)'],
  ['Set completo Placa Canasta / Malla de Rótula con Ganchos Polo Inferior (2.7 mm + tornillos bloqueados/corticales)', 'Complete Patella Inferior Pole Hook Basket / Mesh Plate Set (2.7 mm + locking/cortical screws)'],
  ['Set completo Placa Anatómica en Estrella / Malla de Rótula (2.7 mm + tornillos bloqueados/corticales)', 'Complete Anatomic Patella Star / Mesh Plate Set (2.7 mm + locking/cortical screws)'],
  ['Set completo Mini-Fragmentos Mano, Pie y Codo 2.0 / 2.4 mm (Cabeza Radial, Lisfranc, Gancho 5º MTC, Metacarpiano y Grapas)', 'Complete Hand, Foot & Elbow 2.0 / 2.4 mm Mini-Fragment Set (Radial Head, Lisfranc, 5th MT Hook, Metacarpal & Staples)'],
  ['Set completo Mini-Placas Anatómicas de Cabeza / Cuello Radial 2.0 mm (Zona Segura, Der./Izq.) + tornillos 2.0 mm', 'Complete Anatomic Radial Head / Neck 2.0 mm Mini-Plate Set (Safe Zone, R/L) + 2.0 mm screws'],
  ['Set completo Placas Puente Dorsales de Lisfranc 2.4 mm (C1–M2 / Mediopié, 4–6 orif.) + tornillos bloqueados/corticales', 'Complete Dorsal Lisfranc 2.4 mm Bridge Plate Set (C1–M2 / Midfoot, 4–6 holes) + locking/cortical screws'],
  ['Set completo Placa Gancho Anatómica de 5º Metatarsiano 2.4 mm (Base / Jones) + tornillos 2.4 mm', 'Complete Anatomic 5th Metatarsal 2.4 mm Hook Plate Set (Base / Jones) + 2.4 mm screws'],
  ['Set completo Mini-Fragmentos de Mano y Falange 2.0 mm (placas rectas/T/L + tornillos bloqueados y corticales)', 'Complete Hand & Phalanx 2.0 mm Mini-Fragment Set (straight/T/L plates + locking & cortical screws)'],
  ['Set de Grapas de Compresión Nitinol / Acero (puentes 8–22 mm, todas las longitudes de patas + guía de broca)', 'Nitinol / Steel Compression Staple Set (8–22 mm bridges, all leg lengths + drill guide)'],
  ['Clavo TTC Retropié', 'TTC Hindfoot Nail'],
  ['Placa Rótula Estrella', 'Patella Star Plate'],
  ['Placa Rótula Canasta', 'Patella Basket Plate'],
  ['Mini-Placa Cabeza Radial', 'Radial Head Mini-Plate'],
  ['Mini-Placa Puente Lisfranc', 'Lisfranc Bridge Plate'],
  ['Mini-Placa Gancho 5º MTC', '5th MT Hook Plate'],
  ['Mini-Placa Mano / Falange', 'Hand / Phalanx Mini-Plate'],
  ['Grapa de Compresión', 'Compression Staple'],
  ['puente', 'bridge'],
  ['patas', 'legs'],
  ['Set completo Placa Suprapectínea / Lámina Cuadrilátera de Acetábulo (Stoppa 3.5 mm, Der./Izq. + tornillos largos hasta 120 mm)', 'Complete Acetabular Suprapectineal / Quadrilateral Plate Set (Stoppa 3.5 mm, R/L + long pelvic screws up to 120 mm)'],
  ['Set completo Placa Suprapectínea con Ala de Lámina Cuadrilátera 3.5 mm (Stoppa / Columna Anterior, Der./Izq.) + tornillos largos de columna/infraacetabulares (30–120 mm)', 'Complete Suprapectineal Plate w/ Quadrilateral Buttress Wing 3.5 mm (Stoppa / Ant. Column, R/L) + long column/infra-acetabular screws (30–120 mm)'],
  ['Set completo Placa Infrapectínea / Sostén Lámina Cuadrilátera 3.5 mm (Stoppa, Der./Izq.) + tornillos largos de pelvis (30–120 mm) e instrumental intrapélvico', 'Complete Infrapectineal / Quadrilateral Buttress Plate 3.5 mm (Stoppa, R/L) + long pelvic screws (30–120 mm) & intrapelvic instruments'],
  ['Set de Fijación Externa Pélvica (pines supraacetabulares/cresta ilíaca Ø5–6 mm largos + barras curvas carbono + rótulas)', 'Pelvic External Fixation Set (long Ø5–6 mm supra-acetabular/iliac crest pins + curved carbon bars + clamps)'],
  ['Set completo Fijador Externo Pélvico Supraacetabular (pines Schanz largos Ø5–6 mm × 180–250 mm + arco anterior de carbono + rótulas de compresión)', 'Complete Supra-acetabular Pelvic External Fixator Set (long Ø5–6 mm × 180–250 mm Schanz pins + anterior carbon arch + compression clamps)'],
  ['Set completo Fijador Externo Pélvico Cresta Ilíaca (4 pines Schanz Ø5–6 mm × 150–200 mm + barras de carbono + rótulas + compresor)', 'Complete Iliac Crest Pelvic External Fixator Set (4× Ø5–6 mm × 150–200 mm Schanz pins + carbon bars + clamps + compressor)'],
  ['Placa Suprapectínea Cuadrilát.', 'Suprapectineal Quad. Plate'],
  ['Placa Infrapectínea Stoppa', 'Infrapectineal Stoppa Plate'],
  ['Fijador Pélvico Supraacetabular', 'Supra-acetabular Pelvic Fixator'],
  ['Fijador Pélvico Cresta Ilíaca', 'Iliac Crest Pelvic Fixator'],
  ['ancho', 'width'],
  ['Ref. orientativa:', 'Planning ref.:'],
  ['Bajo Perfil', 'Low Profile'],
  ['orificios', 'holes'],
  ['orif.', 'holes'],
  ['Bloq.', 'Lock'],
  ['Cort.', 'Cort'],
  ['torn.', 'scr.'],
  ['bloq.', 'locks'],
  ['Der.', 'R'],
  ['Izq.', 'L'],
  ['Frente', 'Front'],
  ['Perfil', 'Profile'],
  ['Placa Recon.', 'Recon Plate'],
  ['Placa Tibia Dist. Medial', 'Medial Distal Tibia Plate'],
  ['Placa Tibia Anterolat.', 'Anterolateral Distal Tibia Plate'],
  ['Placa Tibia Posterior', 'Posterior Distal Tibia Plate'],
  ['Placa Peroné Distal', 'Distal Fibula Plate'],
  ['Placa Anatómica de Olécranon', 'Anatomic Olecranon Plate'],
  ['Clavo Femoral Retrógrado', 'Retrograde Femoral Nail'],
  ['Clavo Endomedular de Húmero', 'Humeral IM Nail'],
  ['moldeada en curva', 'pre-contoured'],
  ['Planificación Traumatológica', 'Orthopedic Surgical Planning'],
  ['Ortopedia y Traumatología', 'Orthopedic Surgery & Traumatology'],
  ['Osteosíntesis', 'Osteosynthesis'],
  ['Artroplastia', 'Arthroplasty']
];

function translateFragmentEn(str) {
  if (!str) return str;
  const trimmed = str.trim();
  if (EXACT_ES_TO_EN[trimmed]) return EXACT_ES_TO_EN[trimmed];
  for (const [rx, rep] of PATTERN_ES_TO_EN) {
    if (rx.test(trimmed)) return trimmed.replace(rx, rep);
  }
  let out = trimmed;
  for (const [es, en] of PHRASE_REPLACEMENTS_EN) {
    if (out.includes(es)) out = out.split(es).join(en);
  }
  return out;
}

export function translateText(text, lang = currentLang) {
  if (typeof text !== 'string' || !text) return text;
  if (lang !== 'en') return text;

  const lead = text.match(/^\s*/)?.[0] || '';
  const trail = text.match(/\s*$/)?.[0] || '';
  const core = text.trim();
  if (!core) return text;

  const translated = translateFragmentEn(core);
  if (translated === core) return text;
  return `${lead}${translated}${trail}`;
}

export function getCurrentLang() {
  return currentLang;
}

/* ============================================================
   3. MOTOR DE TRADUCCIÓN DOM NO DESTRUCTIVO (WEAKMAP)
   ============================================================ */

function isInsideSkippedElement(node, forAttr = false) {
  const skipSet = forAttr ? SKIP_ATTR_TAGS : SKIP_TEXT_TAGS;
  let el = node?.nodeType === 1 ? node : node?.parentElement;
  while (el) {
    if (skipSet.has(el.tagName)) return true;
    if (el.dataset?.noI18n === '1') return true;
    el = el.parentElement;
  }
  return false;
}

function processTextNode(node) {
  if (!node || node.nodeType !== 3) return;
  if (isInsideSkippedElement(node)) return;

  const curVal = node.nodeValue || '';
  if (!curVal.trim()) return;

  if (!origTextMap.has(node)) {
    origTextMap.set(node, curVal);
  } else {
    const lastEn = lastEnTextMap.get(node);
    const origEs = origTextMap.get(node);
    if (curVal !== lastEn && curVal !== origEs) {
      // Un módulo actualizó el texto dinámicamente: registrar el nuevo original en Español
      origTextMap.set(node, curVal);
    }
  }

  const baseEs = origTextMap.get(node);
  if (currentLang === 'en') {
    const enVal = translateText(baseEs, 'en');
    lastEnTextMap.set(node, enVal);
    if (node.nodeValue !== enVal) {
      node.nodeValue = enVal;
    }
  } else {
    if (node.nodeValue !== baseEs) {
      node.nodeValue = baseEs;
    }
  }
}

function processElementAttrs(el) {
  if (!el || el.nodeType !== 1) return;
  if (isInsideSkippedElement(el, true)) return;

  let origObj = origAttrMap.get(el);
  let lastEnObj = lastEnAttrMap.get(el);

  for (const attr of TRANSLATABLE_ATTRS) {
    if (!el.hasAttribute(attr)) continue;
    const curVal = el.getAttribute(attr);
    if (!curVal || !curVal.trim()) continue;

    if (!origObj) {
      origObj = {};
      origAttrMap.set(el, origObj);
    }
    if (!lastEnObj) {
      lastEnObj = {};
      lastEnAttrMap.set(el, lastEnObj);
    }

    if (!(attr in origObj)) {
      origObj[attr] = curVal;
    } else if (curVal !== lastEnObj[attr] && curVal !== origObj[attr]) {
      origObj[attr] = curVal;
    }

    const baseEs = origObj[attr];
    if (currentLang === 'en') {
      const enVal = translateText(baseEs, 'en');
      lastEnObj[attr] = enVal;
      if (curVal !== enVal) el.setAttribute(attr, enVal);
    } else {
      if (curVal !== baseEs) el.setAttribute(attr, baseEs);
    }
  }
}

function applyToSubtree(root) {
  if (!root) return;
  isApplying = true;
  try {
    if (root.nodeType === 3) {
      processTextNode(root);
      return;
    }
    if (root.nodeType === 1) {
      if (isInsideSkippedElement(root, true)) return;
      processElementAttrs(root);
      const walker = document.createTreeWalker(
        root,
        NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT,
        null
      );
      let n = walker.nextNode();
      while (n) {
        if (n.nodeType === 3) processTextNode(n);
        else if (n.nodeType === 1) processElementAttrs(n);
        n = walker.nextNode();
      }
    }
  } finally {
    isApplying = false;
  }
}

function flushPendingTranslations() {
  rafScheduled = false;
  const targets = Array.from(pendingRoots);
  pendingRoots.clear();
  for (const t of targets) {
    if (t && t.isConnected) applyToSubtree(t);
  }
}

function scheduleSubtree(node) {
  if (!node) return;
  pendingRoots.add(node);
  if (!rafScheduled) {
    rafScheduled = true;
    requestAnimationFrame(flushPendingTranslations);
  }
}

/* ============================================================
   4. BOTÓN DE CAMBIO RÁPIDO (🌐 EN | ES) Y CAMBIO DE IDIOMA
   ============================================================ */

function updateLangButtons() {
  document.querySelectorAll('[data-tp-lang-toggle]').forEach((btn) => {
    if (currentLang === 'en') {
      btn.innerHTML = '🌐 <span class="tp-lang-act">EN</span> <span class="tp-lang-dim">| ES</span>';
      btn.title = 'Switch to Spanish / Cambiar a Español';
    } else {
      btn.innerHTML = '🌐 <span class="tp-lang-dim">EN |</span> <span class="tp-lang-act">ES</span>';
      btn.title = 'Switch to English / Cambiar a Inglés';
    }
  });
}

function createLangToggleButton(extraClass = '') {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = `btn btn-ghost btn-xs tp-lang-btn ${extraClass}`.trim();
  btn.dataset.tpLangToggle = '1';
  btn.dataset.noI18n = '1';
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleLanguage();
  });
  return btn;
}

function mountLanguageToggleButtons() {
  if (!document.getElementById('tp-i18n-styles')) {
    const style = document.createElement('style');
    style.id = 'tp-i18n-styles';
    style.textContent = I18N_STYLES;
    document.head.appendChild(style);
  }

  // 1. Botón principal en la barra superior (primero en .topbar-actions para verse siempre en móvil y PC)
  const topbarActions = document.querySelector('.topbar-actions');
  if (topbarActions && !topbarActions.querySelector('#tp-lang-toggle')) {
    const topBtn = createLangToggleButton();
    topBtn.id = 'tp-lang-toggle';
    topbarActions.insertBefore(topBtn, topbarActions.firstChild);
  }

  // 2. Botón secundario dentro del encabezado del Aviso Legal (para poder leerlo en ES/EN antes de aceptar)
  const discHeader = document.querySelector('#disclaimer-modal .modal-header');
  if (discHeader && !discHeader.querySelector('#tp-lang-toggle-disclaimer')) {
    const discBtn = createLangToggleButton('tp-lang-btn-modal');
    discBtn.id = 'tp-lang-toggle-disclaimer';
    discHeader.appendChild(discBtn);
  }

  updateLangButtons();
}

export function setLanguage(lang) {
  const next = lang === 'es' ? 'es' : 'en';
  currentLang = next;
  document.documentElement.lang = next;
  document.title =
    next === 'en'
      ? 'TraumaPlan — Orthopedic Surgical Planning'
      : 'TraumaPlan — Planificación Quirúrgica Traumatológica';

  updateLangButtons();
  applyToSubtree(document.body);

  window.dispatchEvent(new CustomEvent('traumaplan:langchange', { detail: { lang: next } }));
}

export function toggleLanguage() {
  setLanguage(currentLang === 'en' ? 'es' : 'en');
}

function startObserver() {
  if (observer || !document.body) return;
  observer = new MutationObserver((mutations) => {
    if (isApplying) return;
    for (const m of mutations) {
      if (m.type === 'characterData') {
        scheduleSubtree(m.target);
      } else if (m.type === 'attributes') {
        scheduleSubtree(m.target);
      } else if (m.type === 'childList') {
        m.addedNodes.forEach((n) => {
          if (n.nodeType === 1 || n.nodeType === 3) scheduleSubtree(n);
        });
      }
    }
  });
  observer.observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: TRANSLATABLE_ATTRS
  });
}

function initI18n() {
  mountLanguageToggleButtons();
  setLanguage('en'); // Inicio siempre en Inglés
  startObserver();
}

// API global conveniente para cualquier módulo
window.TraumaPlanI18n = {
  getLang: getCurrentLang,
  setLang: setLanguage,
  toggle: toggleLanguage,
  t: translateText
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initI18n);
} else {
  initI18n();
}
