/**
 * TraumaPlan — Protocolos Clínicos, Técnica Radiográfica y Bibliografía
 * Contiene la ficha técnica completa de las 52 mediciones (7 módulos + generales)
 * y el visor modal interactivo de referencia clínica.
 */

export const CLINICAL_GUIDES = {
  /* ============================================================
     1. ANTEBRAZO Y MUÑECA (RADIO DISTAL Y CARPO)
     ============================================================ */
  radial_inclination: {
    subtitle: 'Inclinación articular del radio en plano coronal (PA/AP)',
    projection: 'Radiografía PA estricta de muñeca (hombro en abducción 90°, codo en flexión 90°, pronación neutra).',
    considerations: [
      'La estiloides cubital debe proyectarse en el borde más cubital del cúbito (evitar supinación/pronación excesiva que falsea la inclinación).',
      'El eje diafisario (P1–P2) debe tomarse en el centro del canal medular de la diáfisis intacta, proximal al foco de fractura.'
    ],
    normalRange: '19° a 25° (ideal 22°). Pérdida >5° respecto al lado sano se asocia a sobrecarga radiocubital.',
    reference: 'Medoff RJ. Hand Clin. 2005;21(3):279–288; Mann FA et al. J Hand Surg Am. 1992;17(4):661–664.'
  },
  volar_tilt: {
    subtitle: 'Inclinación palmar / dorsal de la superficie articular del radio (Lateral)',
    projection: 'Radiografía lateral estricta de muñeca (superposición del pisiforme entre el polo distal del escafoides y la cortical volar del grande).',
    considerations: [
      'Una rotación de 10° en el perfil modifica significativamente el valor medido de inclinación volar.',
      'Identifique el labio dorsal y el labio volar de la fosa semilunar sin confundirlos con la sombra de la estiloides radial.'
    ],
    normalRange: '+10° a +15° volar (rango 5°–18°). Basculación dorsal >10°–15° suele requerir reducción quirúrgica.',
    reference: 'Medoff RJ. Hand Clin. 2005;21(3):279–288; Lichtman DM et al. J Am Acad Orthop Surg. 2010;18(3):180–189.'
  },
  radial_height: {
    subtitle: 'Altura radial respecto a la cabeza del cúbito (PA — calibrado)',
    projection: 'Radiografía PA neutra de muñeca con escala calibrada (esfera 25 mm o regla).',
    considerations: [
      'Trace siempre P1–P2 en el eje central del radio para proyectar perpendicularmente la punta estiloides (P3) y la cabeza cubital (P4).',
      'La pérdida de altura radial suele acompañar al colapso en varianza cubital positiva.'
    ],
    normalRange: '9 a 14 mm (ideal 11.5 mm). Acortamiento >3–5 mm empeora la pronosupinación y la fuerza de prensión.',
    reference: 'Medoff RJ. Hand Clin. 2005;21(3):279–288; Lafontaine M et al. Injury. 1989;20(4):208–210.'
  },
  ulnar_variance: {
    subtitle: 'Varianza cubital — nivel relativo entre radio y cúbito distal (PA — calibrado)',
    projection: 'Radiografía PA en rotación neutra estricta (el antebrazo en pronación aumenta la varianza cubital; en supinación la disminuye).',
    considerations: [
      'Use la esquina cubital de la fosa semilunar del radio (NO la estiloides) y la superficie articular distal de la cabeza cubital (NO la estiloides cubital).',
      'Requiere calibración en milímetros; compare con la muñeca contralateral sana ante dudas.'
    ],
    normalRange: '−2.0 a +2.0 mm (neutra 0 mm). Un acortamiento radial que genere >+2–3 mm de varianza positiva favorece impactación cubitocarpiana.',
    reference: 'Palmer AK et al. J Hand Surg Am. 1982;7(4):376–379; Gelberman RH et al. JBJS Am. 1975.'
  },
  articular_step: {
    subtitle: 'Escalón o brecha intraarticular en superficie radiocarpiana (mm)',
    projection: 'PA o Lateral de muñeca bien penetrada (calibrada en mm); en fracturas complejas complementar con TAC.',
    considerations: [
      'Mida perpendicularmente entre los dos fragmentos subcondrales desplazados en el punto de mayor incongruencia.',
      'Diferencie entre escalón (desnivel vertical) y diastasis/brecha (separación horizontal).'
    ],
    normalRange: '< 2.0 mm. Un escalón intraarticular ≥2 mm es criterio clásico de reducción anatómica para prevenir artrosis postraumática.',
    reference: 'Knirk JL, Jupiter JB. JBJS Am. 1986;68(5):647–659; Trumble TE et al. J Hand Surg Am. 1994.'
  },
  scapholunate_angle: {
    subtitle: 'Ángulo escafolunar en perfil estricto (inestabilidad carpiana)',
    projection: 'Radiografía lateral estricta de muñeca en posición neutra (tercer metacarpiano alineado con el eje del radio).',
    considerations: [
      'El eje del escafoides se traza tangente a sus polos proximal y distal volares.',
      'El eje del semilunar es perpendicular a la línea que une sus cuernos dorsal y volar.'
    ],
    normalRange: '30° a 60° (ideal 47°). >60°–70° indica inestabilidad en extensión dorsal del semilunar (DISI); <30° sugiere VISI.',
    reference: 'Linscheid RL et al. JBJS Am. 1972;54(8):1612–1632; Larsen CF et al. J Hand Surg Am. 1991.'
  },

  /* ============================================================
     2. RODILLA (FÉMUR DISTAL, TIBIA PROXIMAL Y EJES DE PALEY)
     ============================================================ */
  knee_mldfa: {
    subtitle: 'Ángulo femoral distal lateral mecánico (AP — Paley)',
    projection: 'Telemetría de miembros inferiores en bipedestación con rótulas centradas estrictamente al frente.',
    considerations: [
      'La rotación externa o interna del miembro altera la medición coronal; verifique que las rótulas miren al frente y no hacia los pies.',
      'El punto femoral proximal es el centro geométrico de la cabeza femoral y el distal es el centro de la escotadura intercondílea.'
    ],
    normalRange: '85° a 90° (media 87.5°). >90° indica varo femoral distal; <85° indica valgo femoral distal.',
    reference: 'Paley D. Principles of Deformity Correction. Springer, 2002; Paley D et al. Orthop Clin North Am. 1994;25(3):425–465.'
  },
  knee_mmpta: {
    subtitle: 'Ángulo tibial proximal medial mecánico (AP — Paley)',
    projection: 'Telemetría bipodal AP de miembros inferiores con carga y rótulas centradas.',
    considerations: [
      'El eje mecánico tibial va del centro de las espinas tibiales al centro del plafón tibial (tobillo).',
      'La línea articular se traza sobre el hueso subcondral de ambos platillos excluyendo osteofitos marginales.'
    ],
    normalRange: '85° a 90° (media 87.5°). <85° indica varo tibial proximal (indicación clásica de HTO); >90° indica valgo tibial.',
    reference: 'Paley D. Principles of Deformity Correction. Springer, 2002; Lobenhoffer P, Agneskirchner JD. Knee Surg Sports Traumatol Arthrosc. 2003.'
  },
  knee_hka: {
    subtitle: 'Ángulo mecánico global cadera–rodilla–tobillo (AP en carga)',
    projection: 'Telemetría AP de miembro inferior completo en bipedestación con carga.',
    considerations: [
      'Evalúa la alineación global, pero no distingue por sí solo si la deformidad es femoral, tibial o intraarticular (combine con mLDFA, mMPTA y JLCA).',
      'Evite flexo de rodilla durante la toma, ya que combina rotación y distorsiona el eje coronal.'
    ],
    normalRange: '177° a 180° (neutro 180° ± 3°). Desviaciones >3° confirman malalineamiento global en varo o valgo.',
    reference: 'Paley D. Principles of Deformity Correction, 2002; Cooke TDV et al. J Rheumatol. 2007;34(9):1796–1801.'
  },
  knee_mad: {
    subtitle: 'Desviación del eje mecánico / línea de Mikulicz (AP — calibrado mm)',
    projection: 'Telemetría AP de miembros inferiores con carga y calibración en milímetros.',
    considerations: [
      'La línea de Mikulicz une el centro de la cabeza femoral con el centro del tobillo.',
      'El punto de rodilla se ubica en el centro entre las espinas tibiales; la desviación medial corresponde a varo y la lateral a valgo.'
    ],
    normalRange: '0 a 15 mm (media fisiológica ~8 mm medial al centro). >15 mm indica sobrecarga compartimental significativa.',
    reference: 'Paley D, Tetsworth K. Clin Orthop Relat Res. 1992;(280):48–64; Paley D. Principles of Deformity Correction, 2002.'
  },
  knee_jlca: {
    subtitle: 'Ángulo de convergencia de la línea articular femorotibial (AP)',
    projection: 'Radiografía AP en bipedestación con carga (permite cuantificar el colapso del cartílago y laxitud ligamentaria).',
    considerations: [
      'Trace las tangentes sobre el hueso subcondral distal de ambos cóndilos femorales y ambos platillos tibiales.',
      'Un JLCA elevado (>3°–4°) advierte riesgo de hipercorrección al planificar osteotomías alrededor de la rodilla.'
    ],
    normalRange: '0° a 2° (convergencia lateral fisiológica mínima). >2° refleja desgaste unicompartimental o bostezo ligamentario.',
    reference: 'Paley D. Principles of Deformity Correction, 2002; Dugdale TW et al. Clin Orthop Relat Res. 1992;(274):248–264.'
  },
  knee_tibial_slope: {
    subtitle: 'Pendiente posterior del platillo tibial / PPTA (Lateral)',
    projection: 'Radiografía lateral estricta de rodilla con superposición completa de los cóndilos femorales posteriores (incluir al menos 15 cm de diáfisis tibial).',
    considerations: [
      'Use el eje anatómico diafisario proximal tibial (centros del canal medular a 5 y 15 cm debajo de la interlínea).',
      'La línea del platillo se traza preferentemente sobre el platillo medial (más cóncavo y denso); Slope = 90° − PPTA.'
    ],
    normalRange: 'Slope 5° a 13° (ideal ~8°–9°; PPTA 77°–85°). Slope >12° aumenta la traslación tibial anterior y riesgo de rotura de LCA.',
    reference: 'Dejour H, Bonnin M. JBJS Br. 1994;76(5):745–749; Paley D. Principles of Deformity Correction, 2002.'
  },
  knee_pdfa: {
    subtitle: 'Ángulo femoral distal posterior anatómico en perfil (Lateral)',
    projection: 'Radiografía lateral estricta de fémur distal y rodilla con superposición de ambos cóndilos posteriores.',
    considerations: [
      'P1–P2 definen el eje anatómico del tercio distal del fémur; P3–P4 conectan la unión anterior y posterior de los cóndilos/línea de Blumensaat distal.',
      'Fundamental para detectar consolidaciones viciosas en flexum o recurvatum tras fracturas supracondíleas.'
    ],
    normalRange: '79° a 87° (ideal 83°). <79° indica deformidad en flexión (procurvatum); >87° indica recurvatum femoral distal.',
    reference: 'Paley D. Principles of Deformity Correction. Springer, 2002.'
  },
  knee_insall_salvati: {
    subtitle: 'Índice de Insall-Salvati — altura rotuliana (Lateral)',
    projection: 'Radiografía lateral de rodilla en flexión de 30° (tensa el tendón rotuliano sin acortarlo).',
    considerations: [
      'Mida la diagonal máxima de la rótula (polo superior a polo inferior) y la distancia desde el polo inferior hasta la muesca superior de la TAT.',
      'Por ser un cociente (LT / LP), no requiere calibración en milímetros.'
    ],
    normalRange: '0.80 a 1.20 (ideal 1.00). >1.20 indica rótula alta (inestabilidad patelofemoral); <0.80 indica rótula baja.',
    reference: 'Insall J, Salvati E. Radiology. 1971;101(1):101–104; Grelsamer RP, Meadows S. Clin Orthop Relat Res. 1992.'
  },

  /* ============================================================
     3. HOMBRO Y HÚMERO PROXIMAL
     ============================================================ */
  shoulder_nsa: {
    subtitle: 'Ángulo cervicodiafisario humeral en plano coronal (AP)',
    projection: 'Radiografía AP verdadera de hombro (Grashey) en rotación neutra.',
    considerations: [
      'La rotación interna excesiva oculta el cuello anatómico y aparenta un falso varo.',
      'El cuello anatómico une el borde superior (entre cabeza y troquíter) con el borde inferior del cartílago articular (calcar medial).'
    ],
    normalRange: '130° a 140° (ideal 135°). En osteosíntesis de húmero proximal, un NSA <120° eleva drásticamente el riesgo de colapso en varo y cut-out.',
    reference: 'Boileau P, Walch G. JBJS Br. 1997;79(5):857–865; Agudelo J et al. J Orthop Trauma. 2007;21(10):676–681.'
  },
  shoulder_csa: {
    subtitle: 'Ángulo crítico del hombro en AP verdadera (Grashey)',
    projection: 'Radiografía AP verdadera de hombro (rayo tangencial a la glena) con superposición exacta de los bordes glenoideos anterior y posterior.',
    considerations: [
      'Una malrotación >20° en el plano escapular invalida el CSA (los bordes anterior y posterior de la glena deben coincidir en una sola línea).',
      'Vértice en el reborde glenoideo inferior (GI), hacia el reborde superior (GS) y el extremo inferolateral del acromion (Acr.).'
    ],
    normalRange: '30° a 35° (ideal 33°). >35° se asocia a patología del manguito rotador; <30° se asocia a artrosis glenohumeral primaria.',
    reference: 'Moor BK, Bouaicha S, Rothenfluh DA, Sukthankar A, Gerber C. Bone Joint J. 2013;95-B(7):935–941.'
  },
  shoulder_ahd: {
    subtitle: 'Distancia acromiohumeral / espacio subacromial (AP — calibrado)',
    projection: 'Radiografía AP de hombro en bipedestación con brazo en posición neutra y relajado (calibrada en mm).',
    considerations: [
      'Mida la distancia más corta entre la cortical inferior esclerótica del acromion y el contorno superior de la cabeza humeral.',
      'La inclinación caudal del rayo (10°–20°) o el decúbito pueden reducir artificialmente el espacio.'
    ],
    normalRange: '7.0 a 14.0 mm (media 10 mm). <7 mm sugiere rotura masiva crónica del manguito rotador (especialmente infraespinoso/supraespinoso).',
    reference: 'Weiner DS, Macnab I. JBJS Br. 1970;52(3):524–527; Saupe N et al. Radiology. 2006;240(2):509–516.'
  },
  shoulder_acromion_index: {
    subtitle: 'Índice acromial de Nyffeler (cociente GA / GH)',
    projection: 'Radiografía AP verdadera de hombro con brazo en rotación neutra o leve externa.',
    considerations: [
      'Al ser un cociente entre dos distancias perpendiculares al plano glenoideo (GA/GH), no depende de la magnificación ni requiere calibración.',
      'Asegure una glena bien perfilada para que el plano glenoideo sea exacto.'
    ],
    normalRange: '0.60 a 0.73 (media ~0.64). Valores >0.73 indican acromion de gran extensión lateral asociado a desgarros del manguito.',
    reference: 'Nyffeler RW, Werner CML, Sukthankar A, Schmid MR, Gerber C. JBJS Am. 2006;88(4):800–805.'
  },
  shoulder_beta_angle: {
    subtitle: 'Ángulo β de Maurer — inclinación glenoidea (AP verdadera)',
    projection: 'Radiografía AP verdadera de hombro que muestre claramente el piso de la fosa supraespinosa.',
    considerations: [
      'El piso de la fosa supraespinosa es una referencia estable independiente de la posición del tronco o la escápula.',
      'Muestra automáticamente el ángulo β y la inclinación para prótesis reversa (RSA = 90° − β).'
    ],
    normalRange: '75° a 85° (media 80°). Un ángulo β <75° indica inclinación superior excesiva de la glena (riesgo de pinzamiento/notching en artroplastia).',
    reference: 'Maurer A, Fucentese SF, Pfirrmann CWA, Wirth SH, Djahangiri A, Jost B, Gerber C. J Shoulder Elbow Surg. 2012;21(8):1096–1103.'
  },
  shoulder_ccd: {
    subtitle: 'Distancia coracoclavicular en luxación acromioclavicular (AP — mm)',
    projection: 'Radiografía AP bilateral de ambas articulaciones acromioclaviculares (proyección de Zanca con 10°–15° de inclinación cefálica, calibrada).',
    considerations: [
      'Mida siempre entre el borde superior de la coracoides y el borde inferior de la clavícula directamente encima.',
      'El criterio diagnóstico más confiable es comparar el aumento porcentual contra el hombro sano contralateral (Rockwood).'
    ],
    normalRange: '11 a 13 mm. Aumento de 25%–100% sugiere Rockwood III; >100% sugiere Rockwood V.',
    reference: 'Rockwood CA Jr. Fractures in Adults, 1984; Bearden JM, Hughston JC, Whatley GS. Am J Sports Med. 1973;1(4):5–17.'
  },
  shoulder_gt_hh: {
    subtitle: 'Altura vertical entre cabeza humeral y troquíter (AP — mm)',
    projection: 'Radiografía AP de hombro en rotación neutra/externa (calibrada en mm).',
    considerations: [
      'Trace primero el eje diafisario humeral (D1–D2) para proyectar verticalmente ambos puntos.',
      'Esencial en el control post-reducción de fracturas del troquíter y osteosíntesis con placa bloqueada (evitar choque subacromial).'
    ],
    normalRange: '+5 a +10 mm por encima del troquíter (ideal +8 mm). Un ascenso del troquíter ≥5 mm produce pinzamiento y déficit de abducción.',
    reference: 'Iannotti JP et al. JBJS Am. 1992;74(4):491–500; Bono CM et al. JBJS Am. 2001;83(7):1056–1062.'
  },

  /* ============================================================
     4. HÚMERO DISTAL Y CODO
     ============================================================ */
  elbow_baumann: {
    subtitle: 'Ángulo de Baumann — alineación coronal del húmero distal (AP)',
    projection: 'Radiografía AP estricta de húmero distal (codo en máxima extensión tolerada; en pediatría, placa paralela al húmero distal).',
    considerations: [
      'La flexión del codo o la rotación del húmero >20° modifican el ángulo de Baumann.',
      'Debido a la amplia variación interindividual, el estándar de oro es comparar con el codo sano contralateral (diferencia ≤5°).'
    ],
    normalRange: '64° a 81° (media 72°). >81° indica cúbito varo; <64° indica cúbito valgo.',
    reference: 'Baumann E. Beitr Klin Chir. 1929; Williamson DM et al. J Pediatr Orthop. 1992;12(5):636–639; Silva M et al. J Pediatr Orthop. 2010.'
  },
  elbow_carrying_angle: {
    subtitle: 'Ángulo de carga / humerocubital en extensión completa (AP)',
    projection: 'Radiografía AP de codo en extensión completa y supinación del antebrazo.',
    considerations: [
      'Solo es válido con el codo completamente extendido; la flexión oculta el valgo fisiológico.',
      'Suele ser ligeramente mayor en mujeres (12°–15°) que en hombres (8°–12°).'
    ],
    normalRange: '5° a 15° de valgo fisiológico (media ~11°–13°).',
    reference: 'Beals RK. Clin Orthop Relat Res. 1976;(119):194–196; Goldfarb CA et al. JBJS Am. 2012;94(11):e74.'
  },
  elbow_articular_angle: {
    subtitle: 'Ángulo articular humeral distal del adulto (AP)',
    projection: 'Radiografía AP estricta de codo adulto (epicóndilos en perfil paralelo al detector).',
    considerations: [
      'Traza la tangente más distal entre la tróclea (medial) y el capitellum (lateral) frente al eje diafisario humeral.',
      'Sirve de referencia al reconstruir columnas medial y lateral en fracturas AO 13-C.'
    ],
    normalRange: '82° a 85° (valgo articular fisiológico de 5°–8°).',
    reference: 'Goldfarb CA, Patterson JMM, Sutter M et al. JBJS Am. 2012;94(11):e74; Morrey BF. The Elbow and Its Disorders.'
  },
  elbow_shaft_condylar: {
    subtitle: 'Ángulo diáfisis–cóndilo humeral / inclinación anterior (Lateral)',
    projection: 'Radiografía lateral estricta de codo a 90° de flexión (figura en reloj de arena o lágrima bien definida).',
    considerations: [
      'P1–P2 siguen el eje longitudinal de la diáfisis humeral distal; C1–C2 siguen el eje mayor del cóndilo lateral hacia anterior-distal.',
      'La pérdida de inclinación anterior limita la flexión máxima del codo.'
    ],
    normalRange: '30° a 40° de inclinación anterior (ideal 35°).',
    reference: 'Skaggs DL, Flynn JM. Rockwood and Wilkins Fractures in Children; Simanovsky N et al. Eur J Orthop Surg Traumatol. 2019.'
  },
  elbow_ahl: {
    subtitle: 'Línea humeral anterior e intersección sobre el capitellum (Lateral)',
    projection: 'Radiografía lateral estricta de codo (90° de flexión).',
    considerations: [
      'CA1–CA2 deben apoyarse estrictamente sobre la cortical anterior intacta del húmero distal (no sobre el centro medular).',
      'En niños menores de 4 años el núcleo del capitellum es pequeño y la LHA puede pasar fisiológicamente por su tercio anterior.'
    ],
    normalRange: 'Debe intersectar el tercio medio del capitellum (33%–67%). Pasar por delante (<0%) confirma desplazamiento posterior en extensión.',
    reference: 'Rogers LF, Malave S Jr, White H, Tachdjian MO. Radiology. 1978;128(1):145–150; Herman MJ et al. JBJS Am. 2009;91(7):1722–1727.'
  },
  elbow_rcl: {
    subtitle: 'Línea radiocapitelar e índice RCR (descartar luxación / Monteggia)',
    projection: 'Válida en TODA proyección del codo (AP, Lateral y oblicuas).',
    considerations: [
      'El eje radial (R1–R2) debe trazarse en el cuello y tercio proximal de la diáfisis del radio (no solo en la cabeza si está fracturada).',
      'Es obligatoria ante cualquier fractura de cúbito o deformación plástica cubital para no pasar por alto una lesión de Monteggia.'
    ],
    normalRange: 'Debe atravesar el centro del capitellum (RCR ≤15% del diámetro). RCR ≥50% indica luxación de cabeza radial.',
    reference: 'Storen G. Acta Chir Scand. 1959;116(2):144–147; Rouleau DM et al. J Am Acad Orthop Surg. 2014;22(10):615–624.'
  },
  elbow_puda: {
    subtitle: 'Angulación dorsal del cúbito proximal (Lateral)',
    projection: 'Radiografía lateral estricta de codo y antebrazo proximal.',
    considerations: [
      'El ápex anatómico de esta curva dorsal se localiza típicamente a 4.5–5 cm distal a la punta del olécranon.',
      'Ignorar el PUDA al fijar fracturas proximales del cúbito con placa recta puede provocar subluxación anterior de la cabeza radial.'
    ],
    normalRange: '0° a 14° (media 5.7°; simetría contralateral muy alta).',
    reference: 'Rouleau DM, Faber KJ, Athwal GS. J Shoulder Elbow Surg. 2010;19(1):26–30.'
  },

  /* ============================================================
     5. CADERA Y PELVIS
     ============================================================ */
  hip_nsa: {
    subtitle: 'Ángulo cervicodiafisario femoral en plano coronal (AP)',
    projection: 'Radiografía AP de pelvis o cadera con rotación interna de miembros inferiores de 15° (compensa la anteversión femoral).',
    considerations: [
      'La rotación externa del miembro (típica en fracturas no posicionadas) produce un falso aumento del ángulo (falsa coxa valga).',
      'Compare siempre con la cadera contralateral sana cuando planifique tornillo-placa (DHS) o clavo cefalomedular.'
    ],
    normalRange: '120° a 135° en adulto (media 128°). <120° = coxa vara; >135° = coxa valga.',
    reference: 'Hoaglund FT, Low WD. Clin Orthop Relat Res. 1980;(152):10–16; Paley D. Principles of Deformity Correction, 2002.'
  },
  hip_lcea: {
    subtitle: 'Ángulo centro-borde lateral de Wiberg corregido (AP pelvis)',
    projection: 'Radiografía AP de pelvis en bipedestación o decúbito bien centrada (sínfisis alineada con sacrococcix, agujeros obturadores simétricos).',
    considerations: [
      'Al marcar ambas lágrimas (LC→LI), el algoritmo corrige automáticamente la oblicuidad pélvica de la radiografía.',
      'Coloque BA en el borde lateral del techo esclerótico (sourcil) para el LCEA de Ogata/Wiberg funcional, evitando osteofitos marginales.'
    ],
    normalRange: '25° a 40° (ideal 32°). <20° = displasia acetabular; 20°–25° = borderline; >40° = sobrecobertura / pincer.',
    reference: 'Wiberg G. Acta Chir Scand. 1939;83(Suppl 58):1–135; Tannast M et al. Clin Orthop Relat Res. 2015;473(4):1234–1246.'
  },
  hip_tonnis: {
    subtitle: 'Ángulo de Tönnis — inclinación del techo acetabular (AP pelvis)',
    projection: 'Radiografía AP de pelvis centrada (sin rotación pélvica).',
    considerations: [
      'L1–L2 corrigen la inclinación horizontal pélvica; BM es el borde medial del sourcil (zona de carga) y BL su borde lateral.',
      'Complementa al LCEA para diferenciar displasia verdadera de sobrecobertura.'
    ],
    normalRange: '0° a 10° (ideal 5°). >10° indica techo oblicuo displásico; <0° sugiere pinzamiento tipo pincer.',
    reference: 'Tönnis D. Congenital Dysplasia and Dislocation of the Hip. Springer, 1987; Clohisy JC et al. JBJS Am. 2008;90(Suppl 4):47–66.'
  },
  hip_tad: {
    subtitle: 'Distancia Punta–Ápex de Baumgaertner en osteosíntesis cefálica (mm)',
    projection: 'Radiografías AP y Lateral axial de cadera calibradas (idealmente usando el diámetro conocido del tornillo cefálico para calibrar en la misma imagen).',
    considerations: [
      'El ápex es el punto donde el eje longitudinal del cuello femoral intersecta la cortical subcondral de la cabeza.',
      'El valor medido corresponde a una proyección: sume TAD(AP) + TAD(Lateral) para obtener el TAD total.'
    ],
    normalRange: 'TAD total (AP + Lat) < 25 mm (≤12.5 mm por proyección). Valores >25 mm incrementan significativamente el riesgo de cut-out.',
    reference: 'Baumgaertner MR, Curtin SL, Lindskog DM, Keggi JM. JBJS Am. 1995;77(7):1058–1064.'
  },
  hip_pauwels: {
    subtitle: 'Ángulo de Pauwels — verticalidad en fracturas de cuello femoral (AP)',
    projection: 'Radiografía AP de pelvis con rotación interna de 15° (o tracción suave si el trazo está superpuesto).',
    considerations: [
      'Mida siempre respecto a la horizontal pélvica real (lágrimas o isquiones, H1–H2), no respecto al borde de la pantalla.',
      'A mayor verticalidad del trazo, mayores fuerzas de cizallamiento y menor estabilidad con tornillos paralelos simples.'
    ],
    normalRange: 'Tipo I: <30° (estable) · Tipo II: 30°–50° (intermedio) · Tipo III: >50° (alto cizallamiento / inestable).',
    reference: 'Pauwels F. Der Schenkelhalsbruch, 1935; Bartoníček J. J Orthop Trauma. 2001;15(5):358–360.'
  },
  hip_femoral_offset: {
    subtitle: 'Offset femoral — brazo de palanca abductor (AP — calibrado mm)',
    projection: 'Radiografía AP de pelvis en rotación interna de 15° con calibración en milímetros.',
    considerations: [
      'La rotación externa del fémur acorta artificialmente el offset aparente hasta un 20%–30%.',
      'En planificación de artroplastia total, mida el lado sano para replicar la tensión glútea y evitar luxación o cojera.'
    ],
    normalRange: '38 a 52 mm en adultos (media ~44 mm). Objetivo en PTC: restaurar dentro de ±5 mm del lado contralateral.',
    reference: 'Charles MN et al. JBJS Am. 2004;86(5):1078–1088; Lecerf G et al. Orthop Traumatol Surg Res. 2009;95(3):210–219.'
  },
  hip_lld: {
    subtitle: 'Discrepancia de longitud de miembros en pelvis (AP — calibrado mm)',
    projection: 'Radiografía AP de pelvis simétrica con ambos miembros en igual abducción y rotación neutra (calibrada en mm).',
    considerations: [
      'La línea interlágrima es menos sensible a la inclinación pélvica sagital que la línea interisquiática.',
      'Una aducción/abducción asimétrica de una cadera falsea la altura del trocánter menor; verifique simetría antes de medir.'
    ],
    normalRange: 'Diferencia ≤ 10 mm bien tolerada (objetivo quirúrgico <5 mm).',
    reference: 'Woolson ST, Hartford JM, Sawyer A. J Arthroplasty. 1999;14(2):159–164; Meermans G et al. Bone Joint J. 2011.'
  },

  /* ============================================================
     6. DIÁFISIS DE HUESOS LARGOS
     ============================================================ */
  diaph_angulation: {
    subtitle: 'Angulación entre ejes proximal y distal en fractura diafisaria',
    projection: 'Radiografías AP y Lateral ortogonales que incluyan ambas articulaciones adyacentes (proximal y distal).',
    considerations: [
      'Marque los puntos en el centro del canal medular de cada fragmento, lo más separados posible para reducir error de trazado.',
      'La deformidad real máxima en 3D suele estar en un plano oblicuo intermedio entre AP y Lateral.'
    ],
    normalRange: 'Tolerancia orientativa: Tibia ≤5° coronal / ≤10° sagital; Fémur ≤5°–10°; Húmero hasta 20° ant. / 30° varo (funcional).',
    reference: 'Sarmiento A et al. JBJS Am. 1995; Paley D. Principles of Deformity Correction, 2002; AO Principles of Fracture Management, 3rd ed.'
  },
  diaph_translation: {
    subtitle: 'Traslación cortical porcentual y contacto óseo remanente (%)',
    projection: 'Radiografías AP y Lateral de la diáfisis (no requiere calibración por ser un porcentaje).',
    considerations: [
      'C1–C2 miden el 100% del ancho cortical intacto; T1–T2 miden el desplazamiento entre la misma cortical (medial con medial o lateral con lateral).',
      'Evalúe siempre en ambos planos para verificar el contacto cortical real.'
    ],
    normalRange: '≤ 50% de traslación (≥50% de contacto cortical). ≥100% indica pérdida total de contacto (bayoneta).',
    reference: 'Court-Brown CM et al. Rockwood and Green’s Fractures in Adults, 8th ed.; Sarmiento A et al. JBJS Am. 1995.'
  },
  diaph_shortening: {
    subtitle: 'Acortamiento / cabalgamiento proyectado sobre el eje óseo (mm)',
    projection: 'Radiografía AP o Lateral calibrada en milímetros.',
    considerations: [
      'Proyectar FP y FD sobre el eje diafisario (E1–E2) evita sobrestimar el acortamiento cuando además existe traslación lateral.',
      'En fracturas muy conminutas es preferible comparar la longitud total contra el hueso contralateral sano.'
    ],
    normalRange: '≤ 10 mm en fémur y tibia del adulto (hasta 20–30 mm tolerados en diáfisis humeral).',
    reference: 'Winquist RA, Hansen ST Jr, Clawson DK. JBJS Am. 1984;66(4):529–539; Sarmiento A et al. Clin Orthop Relat Res. 1995.'
  },
  diaph_canal_width: {
    subtitle: 'Diámetro mínimo del canal medular / istmo para clavo (mm)',
    projection: 'Radiografías AP y Lateral calibradas del hueso completo (medir en ambas y tomar el diámetro menor).',
    considerations: [
      'Marque de cortical interna a cortical interna (endostio a endostio) en el punto más estrecho del istmo.',
      'Confirme el factor de magnificación (sin calibrador radiopaco, las Rx estándar suelen magnificar ~10%–15%).'
    ],
    normalRange: 'Guía selección de clavo: ~1 mm menor que el istmo si no se fresa; fresar 1–1.5 mm por encima del calibre del clavo elegido.',
    reference: 'Browner BD et al. Skeletal Trauma, 6th ed.; Buckley RE, Moran CG. AO Principles of Fracture Management, 3rd ed., 2018.'
  },
  diaph_implant_length: {
    subtitle: 'Longitud útil estimada para clavo endomedular o placa puente (mm)',
    projection: 'Radiografía calibrada que incluya el segmento completo (o del hueso sano contralateral si existe acortamiento severo).',
    considerations: [
      'En clavos de fémur/tibia, mida desde el punto de entrada anatómico hasta 1–2 cm proximal a la superficie articular distal (cicatriz fisaria).',
      'En placas puente AO, planifique una longitud de placa 2–3 veces mayor que la longitud del foco conminuto.'
    ],
    normalRange: 'Estima la medida comercial más próxima (múltiplos de 10 mm); confirmar siempre intraoperatoriamente con regla o guía.',
    reference: 'Gautier E, Sommer C. Injury. 2003;34(Suppl 2):B63–B76; AO Principles of Fracture Management, 3rd ed., 2018.'
  },
  diaph_gap: {
    subtitle: 'Diastasis o brecha interfragmentaria en el foco de fractura (mm)',
    projection: 'Radiografías AP y Lateral calibradas en milímetros.',
    considerations: [
      'Mida en el punto de mayor separación cortical entre los fragmentos principales.',
      'En fracturas transversas simples con fijación rígida, una brecha sin compresión genera deformación (strain) excesiva y retardo de consolidación.'
    ],
    normalRange: '≤ 2.0 mm en reducción anatómica simple. Brechas >3–5 mm elevan el riesgo de pseudoartrosis.',
    reference: 'Perren SM. JBJS Br. 2002;84(8):1093–1110; Claes LE et al. Clin Orthop Relat Res. 1998;(355 Suppl):S132–S147.'
  },

  /* ============================================================
     7. TOBILLO Y PIE
     ============================================================ */
  ankle_ldta: {
    subtitle: 'Ángulo tibial distal lateral en plano coronal (AP — Paley)',
    projection: 'Radiografía AP de tobillo/pierna en bipedestación con carga (incluyendo al menos la mitad distal de la tibia).',
    considerations: [
      'Trace T1–T2 en el eje central de la diáfisis tibial y la tangente articular sobre el plafón tibial (sin incluir la curva del maléolo medial).',
      'Clave para cuantificar consolidaciones viciosas en varo o valgo y planificar osteotomías supramaleolares.'
    ],
    normalRange: '86° a 92° (ideal 89°). >92° indica varo tibial distal; <86° indica valgo tibial distal.',
    reference: 'Paley D. Principles of Deformity Correction. Springer, 2002; Knupp M et al. Foot Ankle Int. 2011.'
  },
  ankle_adta: {
    subtitle: 'Ángulo tibial distal anterior en perfil sagital (Lateral — Paley)',
    projection: 'Radiografía lateral estricta de tobillo en carga (superposición de ambos bordes de la cúpula astragalina).',
    considerations: [
      'El plafón tibial presenta fisiológicamente una leve inclinación anterior (ADTA ~80°).',
      'La pérdida de ADTA (>82° recurvatum) limita la flexión plantar; <78° (procurvatum) genera pinzamiento tibiotalar anterior.'
    ],
    normalRange: '78° a 82° (ideal 80°).',
    reference: 'Paley D. Principles of Deformity Correction, 2002; Magerkurth O et al. Foot Ankle Int. 2006;27(8):612–616.'
  },
  ankle_tca: {
    subtitle: 'Ángulo talocrural en AP mortaja (longitud del peroné)',
    projection: 'Radiografía AP de mortaja (rotación interna del pie de 15°–20° para desproyectar el peroné).',
    considerations: [
      'Una rotación insuficiente cambia la altura aparente de la punta del maléolo lateral.',
      'El criterio más sensible para detectar acortamiento peroneo tras fractura es una diferencia >2°–3° respecto al tobillo contralateral.'
    ],
    normalRange: '79° a 87° (ideal 83° ± 4°). >87° sugiere acortamiento del peroné.',
    reference: 'Sarkisian JS, Cody GW. J Trauma. 1976;16(4):323–326; Rolfe B et al. Foot Ankle. 1989;10(2):104–109.'
  },
  ankle_mcs: {
    subtitle: 'Espacio claro medial de la mortaja (AP mortaja — calibrado mm)',
    projection: 'Radiografía AP de mortaja en dorsiflexión neutra (o proyección de estrés por gravedad/rotación externa, calibrada en mm).',
    considerations: [
      'La flexión plantar del pie ensancha artificialmente el espacio claro medial porque la parte posterior del astrágalo es más estrecha.',
      'Compare siempre el MCS con el espacio claro superior (tibiotalar): normalmente deben ser casi iguales.'
    ],
    normalRange: '≤ 4.0 mm (y ≤ espacio superior + 1 mm). >4–5 mm indica rotura del ligamento deltoideo profundo e inestabilidad de mortaja.',
    reference: 'Park SS et al. JBJS Am. 2006;88(1):11–18; Egol KA et al. JBJS Am. 2004;86(11):2393–2398.'
  },
  ankle_bohler: {
    subtitle: 'Ángulo tuberoarticular de Böhler en calcáneo (Lateral)',
    projection: 'Radiografía lateral estricta de calcáneo/tobillo.',
    considerations: [
      'Los tres puntos son: extremo superior de la apófisis anterior (Ant.), cúspide de la faceta posterior (Fac.) y borde posterosuperior de la tuberosidad (Tub.).',
      'Si la faceta posterior se hunde por debajo de la línea Ant–Tub, el ángulo se vuelve negativo (colapso severo).'
    ],
    normalRange: '20° a 40° (ideal 30°). Valores <20° o negativos confirman hundimiento talámico (comparar con calcáneo sano).',
    reference: 'Böhler L. JBJS Am. 1931;13(1):75–89; Loucks C, Buckley R. J Orthop Trauma. 1999;13(8):554–558.'
  },
  ankle_gissane: {
    subtitle: 'Ángulo crucial de Gissane en seno del tarso (Calcáneo Lateral)',
    projection: 'Radiografía lateral estricta de calcáneo.',
    considerations: [
      'Se forma directamente debajo del proceso lateral del astrágalo entre la cortical superior de la apófisis anterior y la faceta posterior.',
      'Evalúelo siempre junto con el ángulo de Böhler y TAC (clasificación de Sanders) en fracturas intraarticulares.'
    ],
    normalRange: '120° a 145° (ideal 130°). Alteraciones fuera de rango reflejan desplazamiento de la faceta subastragalina posterior.',
    reference: 'Essex-Lopresti P. Br J Surg. 1952;39(157):395–419; Knight JR et al. Foot Ankle Int. 2006.'
  },
  ankle_hva: {
    subtitle: 'Ángulo de Hallux Valgus en AP en carga (Antepié)',
    projection: 'Radiografía dorsoplantar (AP) de ambos pies en bipedestación con carga.',
    considerations: [
      'Las radiografías sin carga subestiman la deformidad real; marque siempre el eje central diafisario del 1er metatarsiano y de la falange proximal.',
      'Combine con IMA y congruencia de la 1ª MTF para seleccionar el nivel de osteotomía.'
    ],
    normalRange: 'Normal <15° · Leve 15°–20° · Moderado 20°–40° · Severo >40°.',
    reference: 'Coughlin MJ, Jones CP. Foot Ankle Int. 2007;28(7):759–777; Robinson AHN, Limbers JP. JBJS Br. 2005;87(8):1038–1045.'
  },
  ankle_ima: {
    subtitle: 'Ángulo intermetatarsiano 1–2 en AP en carga (Antepié)',
    projection: 'Radiografía dorsoplantar (AP) de pie en bipedestación con carga.',
    considerations: [
      'Trace el eje longitudinal pasando por el centro de la metáfisis proximal y distal del 1er y 2do metatarsiano.',
      'Un IMA >13°–15° suele requerir osteotomías diafisarias/proximales o artrodesis de Lapidus en lugar de técnicas distales aisladas.'
    ],
    normalRange: 'Normal <9° · Leve 9°–11° · Moderado 11°–16° · Severo >16°.',
    reference: 'Coughlin MJ, Jones CP. Foot Ankle Int. 2007;28(7):759–777; Mann RA, Coughlin MJ. JBJS Am. 1981.'
  },

  /* ============================================================
     8. HERRAMIENTAS UNIVERSALES
     ============================================================ */
  free_angle_3pt: {
    subtitle: 'Medición angular libre de 3 puntos con vértice central',
    projection: 'Aplicable a cualquier radiografía AP, Lateral u oblicua.',
    considerations: [
      'El segundo punto (V) actúa siempre como vértice del ángulo; puede arrastrar cualquiera de los 3 puntos tras finalizar.',
      'Use clic derecho sobre el ángulo para renombrarlo, cambiar color o aumentar el grosor de línea.'
    ],
    normalRange: 'Valor libre (0°–180°). Muestra también el ángulo suplementario (180° − α) en la tarjeta de Datos.',
    reference: 'Geometría radiográfica estándar en ortopedia y traumatología.'
  },
  free_two_axes: {
    subtitle: 'Ángulo entre dos ejes anatómicos separados (4 puntos)',
    projection: 'Aplicable a cualquier proyección radiográfica.',
    considerations: [
      'Ideal para medir angulaciones entre dos huesos o fragmentos cuyas líneas no se tocan directamente en la imagen.',
      'Calcula automáticamente tanto el ángulo agudo como el obtuso entre ambas rectas.'
    ],
    normalRange: 'Referencia libre entre ejes.',
    reference: 'Paley D. Principles of Deformity Correction. Springer, 2002.'
  },
  free_ruler_mm: {
    subtitle: 'Regla lineal calibrada en milímetros y centímetros',
    projection: 'Cualquier radiografía previamente calibrada con objeto de referencia conocido.',
    considerations: [
      'Asegúrese de que el objeto de calibración (esfera de 25 mm, regla o implante) esté al mismo plano focal que el hueso para evitar error de magnificación.',
      'Puede ajustar los extremos de la calibración en vivo y todas las reglas se recalcularán automáticamente.'
    ],
    normalRange: 'Distancia real expresada en mm y cm.',
    reference: 'Protocolo estándar de calibración radiográfica 2D.'
  }
};

export function getClinicalGuide(tool) {
  if (!tool) return null;
  const entry = CLINICAL_GUIDES[tool.id] || {};
  return {
    id: tool.id,
    shortTitle: tool.shortName || tool.name,
    fullName: tool.fullName || entry.subtitle || tool.name,
    requiresCalibration: Boolean(tool.requiresCalibration),
    pointsRequired: tool.pointsRequired || 0,
    guideSvg: tool.guideSvg || '',
    projection: entry.projection || 'Radiografía ortogonal estándar de la región anatómica.',
    considerations: entry.considerations || (tool.guideText ? [tool.guideText] : []),
    steps: tool.promptSteps || [],
    normalRange: entry.normalRange || tool.guideText || 'Consultar referencia clínica.',
    reference: tool.reference || entry.reference || ''
  };
}

/* ============================================================
   VISOR MODAL DE FICHA CLÍNICA COMPLETA (BOTÓN ⓘ)
   ============================================================ */
const GUIDE_MODAL_STYLES = `
  .tp-guide-modal-overlay {
    position: fixed;
    inset: 0;
    z-index: 1500;
    background: rgba(4, 7, 12, 0.84);
    backdrop-filter: blur(5px);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 14px;
  }

  .tp-guide-modal-overlay.hidden {
    display: none;
  }

  .tp-guide-modal {
    width: min(560px, 100%);
    max-height: 88dvh;
    background: #101723;
    border: 1px solid #364b6b;
    border-radius: 14px;
    box-shadow: 0 24px 64px rgba(0, 0, 0, 0.72);
    display: flex;
    flex-direction: column;
    overflow: hidden;
    color: #f1f5f9;
  }

  .tp-guide-modal-head {
    padding: 14px 16px;
    border-bottom: 1px solid #253349;
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 10px;
    background: #0c121d;
  }

  .tp-guide-modal-title-row {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 7px;
  }

  .tp-guide-modal-title {
    font-size: 16px;
    font-weight: 800;
    color: #38bdf8;
    margin: 0;
  }

  .tp-guide-chip {
    font-size: 10px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.4px;
    padding: 2px 7px;
    border-radius: 999px;
    border: 1px solid #364b6b;
    color: #cbd5e1;
    background: #182233;
  }

  .tp-guide-chip.calib {
    border-color: rgba(245, 158, 11, 0.45);
    color: #fcd34d;
    background: rgba(245, 158, 11, 0.14);
  }

  .tp-guide-modal-sub {
    font-size: 12.5px;
    color: #94a3b8;
    margin-top: 3px;
  }

  .tp-guide-modal-body {
    padding: 14px 16px;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 13px;
  }

  .tp-guide-svg-box {
    background: #070b12;
    border: 1px solid #253349;
    border-radius: 10px;
    height: 122px;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 8px;
  }

  .tp-guide-svg-box svg {
    max-width: 100%;
    max-height: 100%;
  }

  .tp-guide-block h4 {
    font-size: 11px;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.6px;
    color: #38bdf8;
    margin-bottom: 5px;
  }

  .tp-guide-block p {
    font-size: 12.5px;
    color: #e2e8f0;
    line-height: 1.48;
  }

  .tp-guide-list {
    margin: 0;
    padding-left: 18px;
    display: flex;
    flex-direction: column;
    gap: 5px;
    font-size: 12.5px;
    color: #cbd5e1;
    line-height: 1.45;
  }

  .tp-guide-normal-box {
    background: rgba(16, 185, 129, 0.1);
    border: 1px solid rgba(16, 185, 129, 0.32);
    border-radius: 8px;
    padding: 9px 11px;
    font-size: 12.5px;
    color: #d1fae5;
    line-height: 1.45;
  }

  .tp-guide-ref-box {
    background: rgba(148, 163, 184, 0.07);
    border-left: 3px solid #38bdf8;
    border-radius: 4px;
    padding: 7px 10px;
    font-size: 11.5px;
    color: #94a3b8;
    font-style: italic;
    line-height: 1.42;
  }

  .tp-guide-modal-foot {
    padding: 12px 16px;
    border-top: 1px solid #253349;
    background: #0c121d;
    display: flex;
    justify-content: flex-end;
    gap: 8px;
  }
`;

export class ClinicalGuideModal {
  constructor(callbacks = {}) {
    this.onStartTool = callbacks.onStartTool || (() => {});
    this.currentTool = null;

    this._injectStyles();
    this._buildDOM();
    this._bindEvents();
  }

  _injectStyles() {
    if (document.getElementById('tp-guide-modal-styles')) return;
    const style = document.createElement('style');
    style.id = 'tp-guide-modal-styles';
    style.textContent = GUIDE_MODAL_STYLES;
    document.head.appendChild(style);
  }

  _buildDOM() {
    this.overlay = document.createElement('div');
    this.overlay.className = 'tp-guide-modal-overlay hidden';
    this.overlay.setAttribute('role', 'dialog');
    this.overlay.setAttribute('aria-modal', 'true');

    this.overlay.innerHTML = `
      <div class="tp-guide-modal">
        <div class="tp-guide-modal-head">
          <div>
            <div class="tp-guide-modal-title-row">
              <h3 class="tp-guide-modal-title" id="tp-gm-title">Medición</h3>
              <span class="tp-guide-chip" id="tp-gm-pts">4 puntos</span>
              <span class="tp-guide-chip calib hidden" id="tp-gm-calib">Requiere calibración (mm)</span>
            </div>
            <p class="tp-guide-modal-sub" id="tp-gm-sub"></p>
          </div>
          <button type="button" class="icon-btn" id="tp-gm-close" aria-label="Cerrar">×</button>
        </div>

        <div class="tp-guide-modal-body">
          <div class="tp-guide-svg-box" id="tp-gm-svg"></div>

          <div class="tp-guide-block">
            <h4>1. Proyección Radiográfica</h4>
            <p id="tp-gm-projection"></p>
          </div>

          <div class="tp-guide-block">
            <h4>2. Qué tomar en cuenta antes de medir</h4>
            <ul class="tp-guide-list" id="tp-gm-considerations"></ul>
          </div>

          <div class="tp-guide-block">
            <h4>3. Técnica de trazado paso a paso</h4>
            <ol class="tp-guide-list" id="tp-gm-steps"></ol>
          </div>

          <div class="tp-guide-block">
            <h4>4. Valores normales e interpretación</h4>
            <div class="tp-guide-normal-box" id="tp-gm-normal"></div>
          </div>

          <div class="tp-guide-block" id="tp-gm-ref-block">
            <h4>5. Referencia bibliográfica</h4>
            <div class="tp-guide-ref-box" id="tp-gm-ref"></div>
          </div>
        </div>

        <div class="tp-guide-modal-foot">
          <button type="button" class="btn btn-ghost btn-sm" id="tp-gm-cancel">Cerrar</button>
          <button type="button" class="btn btn-primary btn-sm" id="tp-gm-start">Iniciar esta medición</button>
        </div>
      </div>
    `;

    document.body.appendChild(this.overlay);

    this.titleEl = this.overlay.querySelector('#tp-gm-title');
    this.ptsEl = this.overlay.querySelector('#tp-gm-pts');
    this.calibEl = this.overlay.querySelector('#tp-gm-calib');
    this.subEl = this.overlay.querySelector('#tp-gm-sub');
    this.svgEl = this.overlay.querySelector('#tp-gm-svg');
    this.projEl = this.overlay.querySelector('#tp-gm-projection');
    this.consEl = this.overlay.querySelector('#tp-gm-considerations');
    this.stepsEl = this.overlay.querySelector('#tp-gm-steps');
    this.normalEl = this.overlay.querySelector('#tp-gm-normal');
    this.refBlock = this.overlay.querySelector('#tp-gm-ref-block');
    this.refEl = this.overlay.querySelector('#tp-gm-ref');
    this.closeBtn = this.overlay.querySelector('#tp-gm-close');
    this.cancelBtn = this.overlay.querySelector('#tp-gm-cancel');
    this.startBtn = this.overlay.querySelector('#tp-gm-start');
  }

  _bindEvents() {
    this.closeBtn.addEventListener('click', () => this.close());
    this.cancelBtn.addEventListener('click', () => this.close());

    this.overlay.addEventListener('click', (e) => {
      if (e.target === this.overlay) this.close();
    });

    this.startBtn.addEventListener('click', () => {
      const tool = this.currentTool;
      this.close();
      if (tool) this.onStartTool(tool);
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.isOpen()) {
        this.close();
      }
    });
  }

  open(tool) {
    if (!tool) return;
    this.currentTool = tool;
    const g = getClinicalGuide(tool);

    this.titleEl.textContent = g.shortTitle;
    this.ptsEl.textContent = `${g.pointsRequired} puntos`;
    this.calibEl.classList.toggle('hidden', !g.requiresCalibration);
    this.subEl.textContent = g.fullName;
    this.svgEl.innerHTML = g.guideSvg;
    this.projEl.textContent = g.projection;

    this.consEl.innerHTML = g.considerations
      .map((item) => `<li>${item}</li>`)
      .join('');

    this.stepsEl.innerHTML = g.steps
      .map((step) => `<li>${step.replace(/^Paso\s*\d+\/\d+:\s*/i, '')}</li>`)
      .join('');

    this.normalEl.textContent = g.normalRange;

    if (g.reference) {
      this.refEl.textContent = g.reference;
      this.refBlock.classList.remove('hidden');
    } else {
      this.refBlock.classList.add('hidden');
    }

    this.overlay.classList.remove('hidden');
  }

  close() {
    this.overlay.classList.add('hidden');
    this.currentTool = null;
  }

  isOpen() {
    return !this.overlay.classList.contains('hidden');
  }
}
