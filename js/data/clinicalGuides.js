/**
 * TraumaPlan — Protocolos Clínicos, Técnica Radiográfica y Bibliografía (clinicalGuides.js)
 * Contiene la ficha técnica completa de las 101 mediciones (7 módulos anatómicos + 3 universales)
 * y el visor modal interactivo de referencia clínica (botón ⓘ).
 */

export const CLINICAL_GUIDES = {
  /* ============================================================
     1. ANTEBRAZO Y MUÑECA (RADIO DISTAL Y CARPO — 13 MEDICIONES)
     ============================================================ */
  radial_inclination: {
    subtitle: 'Inclinación articular del radio en plano coronal (PA/AP)',
    projection: 'Radiografía PA estricta de muñeca (hombro en abducción 90°, codo en flexión 90°, pronación neutra).',
    considerations: [
      'La estiloides cubital debe proyectarse en el borde más cubital del cúbito (evitar supinación/pronación excesiva que falsea la inclinación).',
      'El eje diafisario (P1–P2) debe tomarse en el centro del canal medular de la diáfisis intacta, proximal al foco de fractura.'
    ],
    normalRange: '19° a 25° (ideal 22°–23°). Pérdida >5° respecto al lado sano (o <15°) se asocia a pérdida de fuerza de prensión y sobrecarga cubital.',
    reference: 'Mann FA, Wilson AJ, Gilula LA. J Hand Surg Am. 1992;17(1):11–18; Medoff RJ. Hand Clin. 2005;21(3):279–288.'
  },
  volar_tilt: {
    subtitle: 'Inclinación palmar / dorsal de la superficie articular del radio (Lateral)',
    projection: 'Radiografía lateral estricta de muñeca (superposición del pisiforme entre el polo distal del escafoides y la cortical volar del grande).',
    considerations: [
      'Una rotación de 10° en el perfil modifica significativamente el valor medido de inclinación volar.',
      'Identifique el labio dorsal y el labio volar de la fosa semilunar sin confundirlos con la sombra de la estiloides radial.'
    ],
    normalRange: '+10° a +15° volar (rango 5°–18°; ideal +11°). Basculación dorsal >10° (< −10°) es criterio quirúrgico habitual AAOS en pacientes activos.',
    reference: 'Medoff RJ. Hand Clin. 2005;21(3):279–288; Lafontaine M et al. Injury. 1989;20(4):208–210; AAOS Clinical Practice Guideline.'
  },
  radial_height: {
    subtitle: 'Altura radial respecto a la cabeza del cúbito (PA — calibrado)',
    projection: 'Radiografía PA neutra de muñeca con escala calibrada (esfera 25 mm o regla).',
    considerations: [
      'Trace siempre P1–P2 en el eje central del radio para proyectar perpendicularmente la punta estiloides (P3) y la cabeza cubital (P4).',
      'La pérdida de altura radial suele acompañar al colapso en varianza cubital positiva y a lesiones del CFCT / ARCD.'
    ],
    normalRange: '9.0 a 14.0 mm (ideal 11.5 mm). Acortamiento >3–5 mm empeora la pronosupinación y la fuerza de prensión.',
    reference: 'Mann FA, Wilson AJ, Gilula LA. J Hand Surg Am. 1992;17(1):11–18; Medoff RJ. Hand Clin. 2005;21(3):279–288.'
  },
  ulnar_variance: {
    subtitle: 'Varianza cubital — nivel relativo entre radio y cúbito distal (PA — calibrado)',
    projection: 'Radiografía PA en rotación neutra estricta (el antebrazo en pronación aumenta la varianza cubital; en supinación la disminuye).',
    considerations: [
      'Use la esquina cubital de la fosa semilunar del radio (NO la estiloides) y la superficie articular distal de la cabeza cubital (NO la estiloides cubital).',
      'Requiere calibración en milímetros; compare con la muñeca contralateral sana ante dudas.'
    ],
    normalRange: '−2.0 a +2.0 mm (neutra 0 mm). Varianza > +2 a +3 mm favorece impactación cubitocarpiana; varianza negativa se asocia a enfermedad de Kienböck.',
    reference: 'Palmer AK, Glisson RR, Werner FW. J Hand Surg Am. 1982;7(4):376–379; Gelberman RH et al. JBJS Am. 1975.'
  },
  wrist_teardrop_angle: {
    subtitle: 'Ángulo de la lágrima volar — faceta semilunar volar (Medoff, Lateral)',
    projection: 'Radiografía lateral estricta de muñeca bien penetrada donde se identifique la condensación en "lágrima" del reborde volar de la fosa semilunar.',
    considerations: [
      'Evalúa específicamente la congruencia de la columna intermedia (faceta semilunar volar), que puede estar deprimida o rotada incluso cuando el Volar Tilt global parece normal.',
      'R1–R2 siguen el eje diafisario central del radio; L1–L2 siguen el eje longitudinal interno de la lágrima.'
    ],
    normalRange: '65° a 75° (media 70° ± 4°). Un valor <45°–50° revela depresión o incongruencia articular de la faceta semilunar volar.',
    reference: 'Medoff RJ. Hand Clin. 2005;21(3):279–288; Fujitani R et al. J Hand Surg Am. 2012;37(5):979–984.'
  },
  wrist_ap_distance: {
    subtitle: 'Distancia AP articular de la fosa semilunar (Medoff, Lateral — mm)',
    projection: 'Radiografía lateral estricta de muñeca calibrada en milímetros.',
    considerations: [
      'Mida la distancia recta entre el vértice del labio dorsal y el vértice del labio volar de la faceta semilunar.',
      'Complementa al ángulo de la lágrima para detectar separación/estallido intraarticular (die-punch o cizallamiento sagital).'
    ],
    normalRange: '17.0 a 21.0 mm (media ~19 mm). Un ensanchamiento >21–22 mm sugiere separación de fragmentos dorsal y volar.',
    reference: 'Medoff RJ. Hand Clin. 2005;21(3):279–288.'
  },
  articular_step: {
    subtitle: 'Escalón o brecha intraarticular en superficie radiocarpiana (mm)',
    projection: 'PA o Lateral de muñeca bien penetrada (calibrada en mm); en fracturas complejas complementar con TAC.',
    considerations: [
      'Mida perpendicularmente entre los dos fragmentos subcondrales desplazados en el punto de mayor incongruencia.',
      'Diferencie entre escalón (desnivel vertical) y diastasis/brecha (separación horizontal).'
    ],
    normalRange: '< 2.0 mm. Un escalón intraarticular ≥2.0 mm se asocia a artrosis postraumática en adultos jóvenes y suele requerir reducción anatómica.',
    reference: 'Knirk JL, Jupiter JB. JBJS Am. 1986;68(5):647–659; AAOS Clinical Practice Guideline.'
  },
  wrist_druj_gap: {
    subtitle: 'Espacio articular radiocubital distal — ARCD / DRUJ (PA — mm)',
    projection: 'Radiografía PA neutra estricta de muñeca (calibrada en mm).',
    considerations: [
      'Mida entre la cortical de la escotadura sigmoidea del radio y la cortical enfrentada de la cabeza cubital.',
      'Una ligera pronación o supinación superpone ambos bordes y puede simular estrechamiento; ante duda compare con la muñeca contralateral.'
    ],
    normalRange: '1.0 a 2.5 mm (media ~1.7 mm). Una diástasis ≥3.0 mm sugiere inestabilidad de la ARCD (lesión del CFCT o fractura-luxación de Galeazzi).',
    reference: 'Mino DE, Palmer AK, Levinsohn EM. JBJS Am. 1983;65(2):247–251; Fujitani R et al. J Hand Surg Am. 2011.'
  },
  scapholunate_angle: {
    subtitle: 'Ángulo escafolunar en perfil estricto (inestabilidad carpiana)',
    projection: 'Radiografía lateral estricta de muñeca en posición neutra (tercer metacarpiano alineado con el eje del radio).',
    considerations: [
      'El eje del escafoides se traza tangente a sus polos proximal y distal volares.',
      'El eje del semilunar es perpendicular a la línea que une sus cuernos dorsal y volar.'
    ],
    normalRange: '30° a 60° (ideal 47°). >60° (definitivo >70°) indica inestabilidad DISI / disociación escafolunar; <30° sugiere VISI.',
    reference: 'Linscheid RL, Dobyns JH, Beabout JW, Bryan RS. JBJS Am. 1972;54(8):1612–1632; Larsen CF et al. J Hand Surg Am. 1991.'
  },
  wrist_radiolunate_angle: {
    subtitle: 'Ángulo radiolunar en perfil estricto — colinealidad del semilunar (Lateral)',
    projection: 'Radiografía lateral estricta de muñeca en posición neutra.',
    considerations: [
      'Evalúa la inclinación dorsal o volar del semilunar respecto al eje longitudinal del radio (R1–R2).',
      'Trace el eje del semilunar (S1–S2) perpendicular a la línea tangente a ambos cuernos del semilunar.'
    ],
    normalRange: '0° a 15° (colineal, ±15°). Un ángulo >15° confirma deformidad intercalada: inclinación dorsal = DISI; inclinación volar = VISI.',
    reference: 'Linscheid RL, Dobyns JH, Beabout JW, Bryan RS. JBJS Am. 1972;54(8):1612–1632; Larsen CF et al. J Hand Surg Am. 1991.'
  },
  wrist_capitolunate_angle: {
    subtitle: 'Ángulo capitolunar en perfil estricto — alineación mediocarpiana (Lateral)',
    projection: 'Radiografía lateral estricta de muñeca en posición neutra (eje del 3er MTC colineal con el radio).',
    considerations: [
      'El eje del hueso grande (C1–C2) une el centro de su cabeza proximal con el centro de su base/3er metacarpiano.',
      'Útil junto con los ángulos escafolunar y radiolunar para cuantificar el grado de subluxación mediocarpiana en DISI o VISI.'
    ],
    normalRange: '0° a 15° (colineal; ideal <10°). >15°–20° (y especialmente >30°) confirma inestabilidad carpiana intercalada.',
    reference: 'Linscheid RL et al. JBJS Am. 1972;54(8):1612–1632; Garcia-Elias M. Green’s Operative Hand Surgery.'
  },
  wrist_sl_gap: {
    subtitle: 'Intervalo escafolunar — Signo de Terry-Thomas (PA — mm)',
    projection: 'Radiografía PA neutra y/o PA con puño cerrado en desviación cubital (clenched fist), calibrada en mm.',
    considerations: [
      'Mida en el punto medio de las carillas articulares enfrentadas del escafoides y del semilunar.',
      'Si el espacio en PA estática está entre 2.0 y 2.9 mm, la radiografía con puño cerrado bilateral permite desenmascarar inestabilidad dinámica.'
    ],
    normalRange: '< 2.0 mm normal · 2.0–2.9 mm limítrofe · ≥3.0 mm (Signo de Terry-Thomas positivo) indica disociación escafolunar.',
    reference: 'Kindynis P et al. Radiology. 1990;175(3):769–773; Linscheid RL et al. JBJS Am. 1972;54(8):1612–1632.'
  },
  wrist_carpal_height_nattrass: {
    subtitle: 'Índice de altura carpiana revisado de Nattrass — rCHR (PA)',
    projection: 'Radiografía PA estándar de muñeca (no requiere ver completo el 3er metacarpiano ni calibración).',
    considerations: [
      'Divide la altura del carpo (base del 3er MTC a superficie distal del radio en línea con el 3er MTC) entre la longitud máxima del hueso grande.',
      'Al ser un cociente adimensional, es insensible a la magnificación radiográfica y ideal para seguimiento de colapso carpiano.'
    ],
    normalRange: '1.52 a 1.62 (media 1.57 ± 0.05). Valores <1.52 indican colapso carpiano progresivo (Kienböck IIIB, SLAC, SNAC o artritis).',
    reference: 'Nattrass GR, King GJW, McMurtry RY, Brant RF. JBJS Am. 1994;76(1):88–94; Youm Y et al. JBJS Am. 1978;60(4):423–431.'
  },

  /* ============================================================
     2. RODILLA (FÉMUR DISTAL, TIBIA PROXIMAL Y EJES DE PALEY — 17 MEDICIONES)
     ============================================================ */
  knee_mldfa: {
    subtitle: 'Ángulo femoral distal lateral mecánico (Telemetría AP — Paley)',
    projection: 'Telemetría de miembros inferiores en bipedestación con rótulas centradas estrictamente al frente.',
    considerations: [
      'La rotación externa o interna del miembro altera la medición coronal; verifique que las rótulas miren al frente y no hacia los pies.',
      'El punto femoral proximal es el centro geométrico de la cabeza femoral y el distal es el centro de la escotadura intercondílea.'
    ],
    normalRange: '85° a 90° (media 87.5°). >90° indica varo femoral distal; <85° indica valgo femoral distal.',
    reference: 'Paley D. Principles of Deformity Correction. Springer, 2002; Paley D et al. Orthop Clin North Am. 1994;25(3):425–465.'
  },
  knee_aldfa: {
    subtitle: 'Ángulo femoral distal lateral anatómico (Rx corta AP — Paley)',
    projection: 'Radiografía AP estándar de rodilla en carga (o postoperatoria de fémur distal) que incluya al menos el tercio distal diafisario.',
    considerations: [
      'Sustituye al mLDFA cuando no se dispone de telemetría con cabeza femoral visible.',
      'Marque D1–D2 en el centro del canal medular femoral lo más separados posible para minimizar error angular.'
    ],
    normalRange: '79° a 83° (media 81°). >83° indica varo femoral distal; <79° indica valgo femoral distal.',
    reference: 'Paley D. Principles of Deformity Correction. Springer, 2002.'
  },
  knee_mmpta: {
    subtitle: 'Ángulo tibial proximal medial mecánico (AP — Paley)',
    projection: 'Telemetría bipodal AP de miembros inferiores con carga y rótulas centradas (o Rx larga de tibia).',
    considerations: [
      'El eje mecánico tibial va del centro de las espinas tibiales al centro del plafón tibial (tobillo); en la tibia coincide casi por completo con el eje anatómico.',
      'La línea articular se traza sobre el hueso subcondral de ambos platillos excluyendo osteofitos marginales.'
    ],
    normalRange: '85° a 90° (media 87°–87.5°). <85° indica varo tibial proximal (indicación clásica de HTO); >90° indica valgo tibial.',
    reference: 'Paley D. Principles of Deformity Correction. Springer, 2002; Lobenhoffer P, Agneskirchner JD. KSSTA. 2003.'
  },
  knee_mlpfa: {
    subtitle: 'Ángulo femoral proximal lateral mecánico (Telemetría AP — Paley)',
    projection: 'Telemetría AP de miembro inferior completo en bipedestación con rotación neutra (rótulas al frente).',
    considerations: [
      'Completa el test de malalineamiento de Paley evaluando el origen femoral proximal de deformidades o discrepancias.',
      'Vértice en el centro de la cabeza femoral (CF), hacia la punta superior del trocánter mayor (TM) y el centro de la rodilla (CR).'
    ],
    normalRange: '85° a 95° (media 90°). >95° indica coxa vara / ascenso relativo del trocánter mayor; <85° indica coxa valga.',
    reference: 'Paley D. Principles of Deformity Correction. Springer, 2002.'
  },
  knee_ama: {
    subtitle: 'Ángulo anatómico–mecánico femoral / valgo de corte PTR (Telemetría AP)',
    projection: 'Telemetría AP de miembro inferior completo en bipedestación con rótulas al frente.',
    considerations: [
      'Determina el ángulo exacto de la guía intramedular de corte femoral distal en prótesis total de rodilla (PTR) para lograr un corte perpendicular al eje mecánico.',
      'En pacientes con arqueamiento lateral femoral o coxa vara el AMA supera 7°–9°; usar una guía fija de 5°–6° dejaría el componente en varo residual.'
    ],
    normalRange: '5° a 7° (media 6°). Se sugiere ajustar la guía de valgo femoral PTR al valor medido.',
    reference: 'Paley D. Principles of Deformity Correction. Springer, 2002; Mullaji AB et al. J Arthroplasty. 2013;28(1):20–27.'
  },
  knee_hka: {
    subtitle: 'Ángulo mecánico global cadera–rodilla–tobillo (AP en carga)',
    projection: 'Telemetría AP de miembro inferior completo en bipedestación con carga.',
    considerations: [
      'Evalúa la alineación global, pero no distingue por sí solo si la deformidad es femoral, tibial o intraarticular (combine con mLDFA, mMPTA y JLCA).',
      'Evite flexo de rodilla durante la toma, ya que combina rotación y distorsiona el eje coronal.'
    ],
    normalRange: '177° a 180° (neutro 180° ± 3°). Desviaciones >3° confirman malalineamiento global en varo o valgo.',
    reference: 'Cooke TDV, Sled EA, Scudamore RA. JBJS Br. 2007;89(12):1573–1579; Paley D. 2002.'
  },
  knee_afta: {
    subtitle: 'Ángulo femorotibial anatómico en radiografía corta de rodilla (AP en carga)',
    projection: 'Radiografía AP de rodilla en bipedestación con carga y extensión completa.',
    considerations: [
      'Útil para estimar el eje coronal cuando no se cuenta con telemetría completa.',
      'Recuerde que el eje anatómico tiene un valgo fisiológico de ~5°–7° respecto al eje mecánico (HKA 180° ≈ aFTA 174° lateral / 6° agudo).'
    ],
    normalRange: '4° a 8° de valgo fisiológico (ángulo lateral 172°–176°; ideal 6° / 174°).',
    reference: 'Kraus VB et al. Arthritis Rheum. 2005;52(6):1730–1735; Paley D. 2002.'
  },
  knee_mad: {
    subtitle: 'Desviación del eje mecánico / línea de Mikulicz (AP — calibrado mm)',
    projection: 'Telemetría AP de miembros inferiores con carga y calibración en milímetros.',
    considerations: [
      'La línea de Mikulicz une el centro de la cabeza femoral con el centro del tobillo.',
      'El punto de rodilla se ubica en el centro entre las espinas tibiales; la desviación medial corresponde a varo y la lateral a valgo.'
    ],
    normalRange: '0 a 15 mm (media fisiológica 8 ± 7 mm medial al centro). >15 mm indica sobrecarga compartimental significativa.',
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
    reference: 'Paley D. Principles of Deformity Correction, 2002; Lee DH et al. KSSTA. 2016.'
  },
  knee_tibial_slope: {
    subtitle: 'Pendiente posterior del platillo tibial / PPTA (Lateral)',
    projection: 'Radiografía lateral estricta de rodilla con superposición completa de los cóndilos femorales posteriores (incluir al menos 15 cm de diáfisis tibial).',
    considerations: [
      'Use el eje anatómico diafisario proximal tibial (centros del canal medular a 5 y 15 cm debajo de la interlínea).',
      'La línea del platillo se traza preferentemente sobre el platillo medial (más cóncavo y denso); Slope = 90° − PPTA.'
    ],
    normalRange: 'Slope 5° a 12° (ideal ~8°–9°; PPTA 78°–85°). Un Slope ≥12° aumenta la traslación tibial anterior y el riesgo de falla de reconstrucción del LCA.',
    reference: 'Paley D. Principles of Deformity Correction, 2002; Dejour H, Bonnin M. JBJS Br. 1994;76(5):745–749; Webb JM et al. AJSM. 2013.'
  },
  knee_pdfa: {
    subtitle: 'Ángulo femoral distal posterior anatómico en perfil (Lateral)',
    projection: 'Radiografía lateral estricta de fémur distal y rodilla con superposición de ambos cóndilos posteriores.',
    considerations: [
      'P1–P2 definen el eje anatómico del tercio distal del fémur; P3–P4 conectan la unión anterior y posterior de los cóndilos/línea fisaria.',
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
      'En rodillas con polo inferior muy largo ("nariz rotuliana"), tras osteotomía de TAT o en PTR, complemente con Caton–Deschamps.'
    ],
    normalRange: '0.80 a 1.20 (ideal 1.00). >1.20 indica patella alta (inestabilidad patelofemoral); <0.80 indica patella baja.',
    reference: 'Insall J, Salvati E. Radiology. 1971;101(1):101–104.'
  },
  knee_caton_deschamps: {
    subtitle: 'Índice de Caton–Deschamps — altura rotuliana independiente de TAT (Lateral)',
    projection: 'Radiografía lateral de rodilla en flexión de 30°.',
    considerations: [
      'Usa la longitud de la superficie articular posterior de la rótula (AS–AI) y su distancia al ángulo anterosuperior del platillo tibial (AI–TP).',
      'Es el método preferido en prótesis total de rodilla (PTR), osteotomía tibial alta (HTO) y seguimiento post-osteotomía de TAT.'
    ],
    normalRange: '0.60 a 1.20 (ideal 0.80–1.00). <0.60 indica patella baja (o elevación de interlínea articular en PTR); >1.20 indica patella alta.',
    reference: 'Caton J, Deschamps G, Chambat P, Lerat JL, Dejour H. Rev Chir Orthop Reparatrice Appar Mot. 1982;68(5):317–325.'
  },
  knee_sulcus_angle: {
    subtitle: 'Ángulo del surco troclear en proyección axial (Merchant)',
    projection: 'Radiografía axial de rótula (Merchant a 45° de flexión o Laurin a 20°–30°).',
    considerations: [
      'Evalúa la profundidad y morfología de la tróclea femoral distal.',
      'Un surco aplanado (>145°) suele acompañarse de signo del cruce en la radiografía lateral estricta (displasia troclear de Dejour).'
    ],
    normalRange: '130° a 142° (media 138° ± 6°). Valores >145° indican displasia troclear con mayor riesgo de luxación rotuliana.',
    reference: 'Merchant AC, Mercer RL, Jacobsen RH, Cool CR. JBJS Am. 1974;56(7):1391–1396; Dejour H et al. KSSTA. 1994.'
  },
  knee_congruence_angle: {
    subtitle: 'Ángulo de congruencia patelofemoral de Merchant (Axial)',
    projection: 'Radiografía axial de rótula de Merchant (rodilla en flexión de 45°, rayo inclinado 30° caudal).',
    considerations: [
      'El algoritmo calcula automáticamente la bisectriz del surco troclear y asigna signo negativo (−) a medial y positivo (+) a lateral para ambas rodillas.',
      'Asegúrese de marcar primero el cóndilo LATERAL (CL), luego el Surco, luego el cóndilo MEDIAL (CM) y por último la Cresta rotuliana.'
    ],
    normalRange: '−6° ± 11° (normal ≤ +16°). Valores > +16° indican subluxación lateral de la rótula.',
    reference: 'Merchant AC, Mercer RL, Jacobsen RH, Cool CR. JBJS Am. 1974;56(7):1391–1396.'
  },
  knee_plateau_depression: {
    subtitle: 'Hundimiento articular de meseta tibial — Schatzker (AP — mm)',
    projection: 'Radiografía AP de rodilla (o proyección de meseta con inclinación caudal de 10°) calibrada en milímetros.',
    considerations: [
      'Marque B1–B2 sobre el platillo articular intacto para reconstruir el nivel anatómico real y luego el fondo más distal del fragmento hundido.',
      'En fracturas conminutas (Schatzker II–VI), la TAC con reconstrucción coronal y sagital cuantifica mejor el hundimiento máximo y el ensanchamiento condilar.'
    ],
    normalRange: '< 2.0–3.0 mm congruente. Un hundimiento ≥3–5 mm (especialmente con inestabilidad en valgo/varo) suele indicar elevación articular, injerto y fijación.',
    reference: 'Schatzker J, McBroom R, Bruce D. Clin Orthop Relat Res. 1979;(138):94–104; Honkonen SE. J Orthop Trauma. 1994;8(4):330–337.'
  },
  knee_joint_space: {
    subtitle: 'Espacio articular femorotibial mínimo en carga (AP / Rosenberg — mm)',
    projection: 'Radiografía AP en bipedestación con carga (extensión o proyección de Rosenberg en flexión de 45°), calibrada en mm.',
    considerations: [
      'Mida perpendicularmente entre las corticales subcondrales del cóndilo femoral y del platillo tibial en el punto de menor luz articular.',
      'La proyección de Rosenberg en carga a 45° detecta con mayor sensibilidad el desgaste posterocentral del compartimento lateral y medial.'
    ],
    normalRange: '4.0 a 6.5 mm (medial ~4–5 mm · lateral ~5–6 mm). <3.0 mm estrechamiento moderado; <2.0 mm pinzamiento severo (gonartrosis avanzada KL III–IV).',
    reference: 'Kellgren JH, Lawrence JS. Ann Rheum Dis. 1957;16(4):494–502; Ahlbäck S. Acta Radiol Diagn. 1968;277:7–72.'
  },

  /* ============================================================
     3. HOMBRO Y HÚMERO PROXIMAL (12 MEDICIONES)
     ============================================================ */
  shoulder_nsa: {
    subtitle: 'Ángulo cervicodiafisario humeral en plano coronal (AP)',
    projection: 'Radiografía AP verdadera de hombro (Grashey) en rotación neutra.',
    considerations: [
      'La rotación interna excesiva oculta el cuello anatómico y aparenta un falso varo.',
      'El cuello anatómico une el borde superior (entre cabeza y troquíter) con el borde inferior del cartílago articular (calcar medial). Para colapsos extremos <90°, utilice Ángulo Libre.'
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
    normalRange: '30° a 35° (ideal 33°). >35° se asocia a rotura del manguito rotador; <30° se asocia a artrosis glenohumeral concéntrica.',
    reference: 'Moor BK, Bouaicha S, Rothenfluh DA, Sukthankar A, Gerber C. Bone Joint J. 2013;95-B(7):935–941.'
  },
  shoulder_ahd: {
    subtitle: 'Distancia acromiohumeral / espacio subacromial (AP — calibrado)',
    projection: 'Radiografía AP de hombro en bipedestación con brazo en posición neutra y relajado (calibrada en mm).',
    considerations: [
      'Mida la distancia más corta entre la cortical inferior esclerótica del acromion y el contorno superior de la cabeza humeral.',
      'La inclinación caudal del rayo (10°–20°) o el decúbito pueden reducir artificialmente el espacio.'
    ],
    normalRange: '7.0 a 14.0 mm (media 10 mm). <7 mm (<6 mm en Hamada) sugiere ascenso cefálico y alta probabilidad de rotura masiva del manguito.',
    reference: 'Weiner DS, Macnab I. JBJS Br. 1970;52(3):524–527; Saupe N et al. Radiology. 2006;238(2):614–621.'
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
    subtitle: 'Ángulo β de Maurer — inclinación glenoidea global (AP verdadera)',
    projection: 'Radiografía AP verdadera de hombro que muestre claramente el piso de la fosa supraespinosa.',
    considerations: [
      'El piso de la fosa supraespinosa es una referencia estable independiente de la posición del tronco o la escápula.',
      'Muestra el ángulo β y la inclinación glenoidea global (90° − β). Para planificar la metaglena de prótesis reversa, complemente con el Ángulo RSA de Boileau.'
    ],
    normalRange: '75° a 85° (media 79.6° ± 3.9°). Un ángulo β <75° indica inclinación superior excesiva de la glena.',
    reference: 'Maurer A, Fucentese SF, Pfirrmann CWA, Wirth SH, Djahangiri A, Jost B, Gerber C. J Shoulder Elbow Surg. 2012;21(8):1096–1103.'
  },
  shoulder_rsa_angle: {
    subtitle: 'Ángulo RSA de Boileau — inclinación de la glena inferior (AP verdadera)',
    projection: 'Radiografía AP verdadera de hombro (Grashey) o corte coronal de TAC en plano escapular.',
    considerations: [
      'A diferencia del ángulo β global, mide específicamente la inclinación de la mitad inferior de la glena (entre la intersección del piso supraespinoso GM y el borde inferior GI), donde asienta la metaglena.',
      'Guía el ángulo de corrección necesario (fresado asimétrico, injerto BIO-RSA o baseplate aumentada) para evitar inclinación superior residual y notching escapular.'
    ],
    normalRange: 'Nativo normal: ~10°–22° (media ~16°–20°). Meta quirúrgica en prótesis reversa (RSA): 0° (o ligera inclinación inferior).',
    reference: 'Boileau P, Gauci MO, Wagner ER, Clowez G, Chaoui J, Chelli M, Walch G. J Shoulder Elbow Surg. 2019;28(11):2139–2147.'
  },
  shoulder_hertel_calcar: {
    subtitle: 'Extensión metafisaria medial del calcar — predictor de isquemia (Hertel, mm)',
    projection: 'Radiografía AP de hombro en fractura de húmero proximal (calibrada en mm; ideal confirmar en TAC).',
    considerations: [
      'Mida la longitud del espolón metafisario posteromedial que permanece unido al fragmento cefálico desde el límite del cartílago/cuello anatómico.',
      'Un calcar <8 mm combinado con disrupción de la bisagra medial >2 mm y trazo en cuello anatómico se asocia a alto valor predictivo de isquemia cefálica.'
    ],
    normalRange: '≥ 8.0 mm: perfusión cefálica preservada. <8.0 mm (y especialmente <5 mm): criterio de Hertel positivo para alto riesgo de necrosis avascular.',
    reference: 'Hertel R, Hempfing A, Stiehler M, Leunig M. J Shoulder Elbow Surg. 2004;13(4):427–433.'
  },
  shoulder_ccd: {
    subtitle: 'Distancia coracoclavicular en luxación acromioclavicular (AP — mm)',
    projection: 'Radiografía AP bilateral de ambas articulaciones acromioclaviculares (proyección de Zanca con 10°–15° de inclinación cefálica, calibrada).',
    considerations: [
      'Mida siempre entre el borde superior de la coracoides y el borde inferior de la clavícula directamente encima.',
      'El criterio diagnóstico más confiable es comparar el aumento porcentual contra el hombro sano contralateral (Rockwood).'
    ],
    normalRange: '11 a 13 mm (rango 10–13 mm). Aumento de 25%–100% sugiere Rockwood III; >100% sugiere Rockwood V.',
    reference: 'Rockwood CA Jr. Fractures in Adults, 1984; Bearden JM, Hughston JC, Whatley GS. Am J Sports Med. 1973;1(4):5–17.'
  },
  shoulder_acjs: {
    subtitle: 'Espacio articular acromioclavicular en AP / Zanca (mm)',
    projection: 'Radiografía de Zanca (inclinación cefálica de 10°–15° con menor kilovoltaje) o AP de hombro calibrada en mm.',
    considerations: [
      'La proyección de Zanca desproyecta la espina escapular y muestra con claridad las carillas articulares de clavícula distal y acromion.',
      'Complemente con el CCD y compare con el lado sano ante sospecha de luxación AC Rockwood II o osteólisis distal de clavícula.'
    ],
    normalRange: '1.0 a 4.0 mm en adulto (media 2.5–3.0 mm; disminuye con la edad). >5–7 mm sugiere diástasis AC u osteólisis distal.',
    reference: 'Petersson CJ, Redlund-Johnell I. Acta Orthop Scand. 1983;54(3):431–433; Zanca P. AJR. 1971;112(3):493–506.'
  },
  shoulder_ghjs: {
    subtitle: 'Espacio articular glenohumeral en AP verdadera / Grashey (mm)',
    projection: 'Radiografía AP verdadera de hombro (Grashey) tangencial a la glena, calibrada en milímetros.',
    considerations: [
      'En una AP de tórax/hombro convencional (no Grashey) la cabeza humeral se superpone sobre la glena y produce un falso pinzamiento.',
      'Mida en el punto de menor luz entre la cortical subcondral glenoidea y la cabeza humeral.'
    ],
    normalRange: '4.0 a 5.5 mm (ideal 4.5 mm). <2.0 mm indica pinzamiento articular severo (artrosis glenohumeral avanzada).',
    reference: 'Petersson CJ, Redlund-Johnell I. Acta Orthop Scand. 1983;54(2):274–276; Samilson RL, Prieto V. JBJS Am. 1983;65(4):456–460.'
  },
  shoulder_gt_hh: {
    subtitle: 'Altura vertical entre cabeza humeral y troquíter (AP — mm)',
    projection: 'Radiografía AP de hombro en rotación neutra/externa (calibrada en mm).',
    considerations: [
      'Trace primero el eje diafisario humeral (D1–D2) para proyectar verticalmente ambos puntos.',
      'Esencial en el control post-reducción de fracturas del troquíter y osteosíntesis con placa bloqueada (evitar choque subacromial).'
    ],
    normalRange: '+5.0 a +10.0 mm por encima del troquíter (ideal +8 mm). Un ascenso del troquíter ≥5 mm produce pinzamiento y déficit de abducción.',
    reference: 'Iannotti JP et al. JBJS Am. 1992;74(4):491–500; Bono CM et al. JBJS Am. 2001;83(7):1056–1062.'
  },
  shoulder_head_diameter: {
    subtitle: 'Diámetro articular superoinferior de la cabeza humeral — tallaje protésico (AP — mm)',
    projection: 'Radiografía AP verdadera de hombro en rotación neutra/externa calibrada en milímetros.',
    considerations: [
      'Marque el borde articular superior y el inferior del cuello anatómico; se traza un círculo guía para verificar la esfericidad y estimar el radio.',
      'En fracturas conminutas (4 partes), mida la cabeza humeral contralateral sana para seleccionar el tamaño de hemiartroplastia o prótesis anatómica.'
    ],
    normalRange: '40.0 a 54.0 mm en adulto (media 46 mm; mujeres ~43 mm, hombres ~49 mm).',
    reference: 'Iannotti JP, Gabriel JP, Schneck SL, Evans BG, Misra S. JBJS Am. 1992;74(4):491–500; Boileau P, Walch G. JBJS Br. 1997.'
  },

  /* ============================================================
     4. HÚMERO DISTAL Y CODO (13 MEDICIONES)
     ============================================================ */
  elbow_baumann: {
    subtitle: 'Ángulo de Baumann — alineación coronal del húmero distal (AP)',
    projection: 'Radiografía AP estricta de húmero distal (codo en máxima extensión tolerada; en pediatría, placa paralela al húmero distal).',
    considerations: [
      'La flexión del codo o la rotación del húmero >20° modifican el ángulo de Baumann.',
      'Debido a la amplia variación interindividual, el estándar de oro es comparar con el codo sano contralateral (diferencia ≤5°).'
    ],
    normalRange: '64° a 81° (media 72°). >81° indica cúbito varo; <64° indica cúbito valgo.',
    reference: 'Baumann E. Beitr Klin Chir. 1929;146:1–50; Williamson DM et al. J Pediatr Orthop. 1992;12(5):636–639; Silva M et al. J Pediatr Orthop. 2010.'
  },
  elbow_carrying_angle: {
    subtitle: 'Ángulo de carga / humerocubital en extensión completa (AP)',
    projection: 'Radiografía AP de codo en extensión completa y supinación del antebrazo.',
    considerations: [
      'Solo es válido con el codo completamente extendido; la flexión oculta el valgo fisiológico.',
      'Suele ser ligeramente mayor en mujeres (13°–15°) que en hombres (10°–12°).'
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
    normalRange: '82° a 85° (rango 81°–86°; valgo articular fisiológico de ~5°–8°).',
    reference: 'Goldfarb CA, Patterson JMM, Sutter M et al. JBJS Am. 2012;94(11):e74; Morrey BF. The Elbow and Its Disorders, 4th ed.'
  },
  elbow_shaft_condylar: {
    subtitle: 'Ángulo diáfisis–cóndilo humeral / inclinación anterior (Lateral)',
    projection: 'Radiografía lateral estricta de codo a 90° de flexión (figura en reloj de arena o lágrima bien definida).',
    considerations: [
      'P1–P2 siguen el eje longitudinal de la diáfisis humeral distal; C1–C2 siguen el eje mayor del cóndilo lateral hacia anterior-distal.',
      'La pérdida de inclinación anterior limita la flexión máxima del codo.'
    ],
    normalRange: '30° a 40° de inclinación anterior (ideal 35°).',
    reference: 'Skaggs DL, Flynn JM. Rockwood and Wilkins Fractures in Children; Morrey BF. The Elbow and Its Disorders.'
  },
  elbow_lcha: {
    subtitle: 'Ángulo capitelo-humeral lateral — control sagital pediátrico (Shank, Lateral)',
    projection: 'Radiografía lateral estricta de codo a 90° de flexión (superposición adecuada de la paleta humeral distal).',
    considerations: [
      'Contraparte sagital del ángulo de Baumann en fracturas supracondíleas pediátricas; usa la cortical anterior humeral (CA1–CA2) y la fisis del capitellum (FP1–FP2).',
      'Permite cuantificar en grados la extensión o hiperflexión residual del fragmento distal tras la reducción y clavado percutáneo.'
    ],
    normalRange: '45° a 57° (media 51° ± 6°). <45° indica extensión residual; >57° indica angulación en flexión.',
    reference: 'Shank CF, Wiater BP, Pace JL et al. J Pediatr Orthop. 2011;31(3):266–271.'
  },
  elbow_ahl: {
    subtitle: 'Línea humeral anterior e intersección sobre el capitellum (Lateral)',
    projection: 'Radiografía lateral estricta de codo (90° de flexión).',
    considerations: [
      'CA1–CA2 deben apoyarse estrictamente sobre la cortical anterior intacta del húmero distal (no sobre el centro medular).',
      'En niños menores de 4 años el núcleo del capitellum es pequeño y la LHA puede pasar fisiológicamente por su tercio anterior.'
    ],
    normalRange: 'Debe intersectar el tercio medio del capitellum (33%–67%). Pasar por delante (<0%) confirma desplazamiento posterior en extensión.',
    reference: 'Rogers LF et al. Radiology. 1978;128(1):145–150; Herman MJ et al. JBJS Am. 2009;91(7):1722–1727.'
  },
  elbow_rcl: {
    subtitle: 'Línea radiocapitelar e índice RCR (descartar luxación / Monteggia)',
    projection: 'Válida en TODA proyección del codo (AP, Lateral y oblicuas).',
    considerations: [
      'El eje radial (R1–R2) debe trazarse en el cuello y tercio proximal de la diáfisis del radio (no solo en la cabeza si está fracturada).',
      'Es obligatoria ante cualquier fractura de cúbito o deformación plástica cubital para no pasar por alto una lesión de Monteggia.'
    ],
    normalRange: 'Debe atravesar el centro del capitellum (RCR ≤15% del diámetro). RCR ≥50% indica luxación de cabeza radial.',
    reference: 'Storen G. Acta Chir Scand. 1959;116:144–147; Rouleau DM et al. J Am Acad Orthop Surg. 2014;22(10):615–624.'
  },
  elbow_puda: {
    subtitle: 'Angulación dorsal del cúbito proximal — PUDA (Lateral)',
    projection: 'Radiografía lateral estricta de codo y antebrazo proximal.',
    considerations: [
      'El ápex anatómico de esta curva dorsal se localiza típicamente a 4.5–5 cm distal a la punta del olécranon.',
      'Ignorar el PUDA al fijar fracturas proximales del cúbito con placa recta puede provocar subluxación anterior de la cabeza radial.'
    ],
    normalRange: '0° a 14° (media 5.7°; simetría contralateral muy alta).',
    reference: 'Rouleau DM, Faber KJ, Athwal GS. J Shoulder Elbow Surg. 2010;19(1):26–30.'
  },
  elbow_puva: {
    subtitle: 'Angulación fisiológica en varo del cúbito proximal — PUVA (AP)',
    projection: 'Radiografía AP estricta de codo y antebrazo proximal en supinación.',
    considerations: [
      'El ápex de la curvatura en varo suele encontrarse a ~7–8 cm distal a la punta del olécranon.',
      'Compañero coronal del PUDA: rectificar esta curvatura con una placa recta puede lateralizar la cabeza radial en fracturas de Monteggia.'
    ],
    normalRange: '11° a 20° (media ~14°–17.5°). Compare siempre con el antebrazo sano si existen dudas.',
    reference: 'Grechenig W et al. JBJS Br. 2007;89(6):836–838; Rouleau DM, Faber KJ, Athwal GS. J Shoulder Elbow Surg. 2010;19(1):26–30.'
  },
  elbow_radial_neck: {
    subtitle: 'Angulación de cabeza y cuello radial — Clasificación de Judet (AP / Lat)',
    projection: 'Radiografías AP, Lateral y oblicua de cabeza radial (tomar el valor máximo de inclinación observado).',
    considerations: [
      'Mide la inclinación de la carilla articular de la cabeza radial (B1–B2) frente a la perpendicular al eje diafisario proximal del radio (R1–R2).',
      'Valore siempre la traslación radial y la pronosupinación clínica junto con el grado de Judet.'
    ],
    normalRange: 'Fisiológico ≤15° · Judet II: <30° · Judet III: 30°–60° (reducción cerrada / Metaizeau) · Judet IV: >60° (quirúrgico).',
    reference: 'Judet J, Judet R, Lefranc J. Presse Med. 1962;70:2685; O’Brien PI. JBJS Am. 1965; Metaizeau JP et al. J Pediatr Orthop. 1993.'
  },
  elbow_coronoid_pct: {
    subtitle: 'Porcentaje de altura coronoidea fracturada — Regan–Morrey (Lateral)',
    projection: 'Radiografía lateral estricta de codo (no requiere calibración; en fracturas complejas complementar con TAC 3D para clasificación de O’Driscoll).',
    considerations: [
      'Marque la base de la coronoides (unión con la cortical anterior), el nivel del trazo de fractura (Fx) y la punta anatómica proyectada.',
      'En tríada terrible del codo incluso fracturas Tipo I–II pueden requerir estabilización capsular o fijación si persiste inestabilidad.'
    ],
    normalRange: 'Regan–Morrey Tipo I: ≤10% · Tipo II: 11%–50% · Tipo III: >50% (inestabilidad severa, fijación interna indicada).',
    reference: 'Regan W, Morrey BF. JBJS Am. 1989;71(9):1348–1354; O’Driscoll SW et al. Instr Course Lect. 2003;52:113–134.'
  },
  elbow_uhjs_drop: {
    subtitle: 'Espacio articular ulnohumeral / Signo de caída ("Drop Sign", Lateral — mm)',
    projection: 'Radiografía lateral estricta de codo post-reducción a 90° de flexión (calibrada en mm).',
    considerations: [
      'Mida la distancia vertical entre el arco subcondral de la tróclea y la escotadura sigmoidea mayor del cúbito.',
      'Un signo de caída persistente tras reducción cerrada suele reflejar insuficiencia ligamentaria o interposición intraarticular.'
    ],
    normalRange: '≤ 3.0 mm congruente · ≥4.0 mm corresponde a Drop Sign positivo (subluxación / inestabilidad ulnohumeral residual).',
    reference: 'Coonrad RW, Roush TF, Major NM, Basamania CJ. JBJS Am. 2005;87(12):2679–2684.'
  },
  elbow_radial_head_dia: {
    subtitle: 'Diámetro transverso de la cabeza radial — tallaje protésico (AP — mm)',
    projection: 'Radiografía AP de codo calibrada en milímetros (comparar con el codo contralateral sano en fracturas conminutas Mason III/IV).',
    considerations: [
      'Mida de borde medial a borde lateral en la porción más ancha de la cabeza radial.',
      'Evite sobredimensionar la prótesis ("overstuffing"), ya que abre el espacio ulnohumeral lateral y acelera el desgaste capitelar.'
    ],
    normalRange: '18.0 a 26.0 mm en adulto (media ~22 mm).',
    reference: 'King GJW, Zarzour ZDS, Patterson SD, Johnson JA. JBJS Am. 2001;83(4):527–533; van Riet RP et al. JBJS Am. 2003;85(10):1961–1967.'
  },

  /* ============================================================
     5. CADERA Y PELVIS (16 MEDICIONES)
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
      'Coloque BA en el borde lateral del techo esclerótico (sourcil) para el LCEA funcional, evitando osteofitos marginales.'
    ],
    normalRange: '25° a 40° (ideal 32°). <20° = displasia acetabular; 20°–25° = borderline; >40° = sobrecobertura / pincer.',
    reference: 'Wiberg G. Acta Chir Scand. 1939;83(Suppl 58):1–135; Tannast M et al. Clin Orthop Relat Res. 2015;473(4):1234–1246.'
  },
  hip_tonnis: {
    subtitle: 'Ángulo de Tönnis — inclinación del techo acetabular (AP pelvis)',
    projection: 'Radiografía AP de pelvis centrada (sin rotación pélvica).',
    considerations: [
      'L1–L2 corrigen la inclinación horizontal pélvica; BM es el borde medial del sourcil (zona de carga) y BL su borde lateral.',
      'En lactantes con cartílago trirradiado abierto equivale al Índice Acetabular de Hilgenreiner (<30° RN, <25° 1 año, <20° >2 años).'
    ],
    normalRange: '0° a 10° en adulto (ideal 5°). >10° indica techo oblicuo displásico; <0° sugiere pinzamiento tipo pincer.',
    reference: 'Tönnis D. Congenital Dysplasia and Dislocation of the Hip, 1987; Clohisy JC et al. JBJS Am. 2008;90(Suppl 4):47–66.'
  },
  hip_sharp_angle: {
    subtitle: 'Ángulo acetabular global de Sharp (AP pelvis)',
    projection: 'Radiografía AP de pelvis bien centrada que muestre ambas lágrimas inferiores y el borde superolateral acetabular.',
    considerations: [
      'A diferencia del ángulo de Tönnis, utiliza la lágrima inferior (LI) como vértice, por lo que sigue siendo reproducible incluso cuando el sourcil está borrado por artrosis.',
      'El orden LC → LI → BL garantiza el cálculo exacto independientemente de si se mide la cadera derecha o la izquierda.'
    ],
    normalRange: '33° a 38° normal · 39°–42° limítrofe (borderline) · >42° displasia acetabular global.',
    reference: 'Sharp IK. JBJS Br. 1961;43-B(2):268–272; Tannast M et al. Clin Orthop Relat Res. 2015;473(4):1234–1246.'
  },
  hip_tad: {
    subtitle: 'Distancia Punta–Ápex de Baumgaertner en osteosíntesis cefálica (mm)',
    projection: 'Radiografías AP y Lateral axial de cadera calibradas (idealmente usando el diámetro conocido del tornillo cefálico para calibrar en la misma imagen).',
    considerations: [
      'El ápex es el punto donde el eje longitudinal del cuello femoral intersecta la cortical subcondral de la cabeza.',
      'El valor medido corresponde a una proyección: sume TAD(AP) + TAD(Lateral) para obtener el TAD total.'
    ],
    normalRange: 'TAD total (AP + Lat) < 25 mm (≤12.5 mm por proyección; óptimo ~15–20 mm). >25 mm incrementa significativamente el riesgo de cut-out.',
    reference: 'Baumgaertner MR, Curtin SL, Lindskog DM, Keggi JM. JBJS Am. 1995;77(7):1058–1064; Kuzyk PRT et al. J Orthop Trauma. 2012.'
  },
  hip_pauwels: {
    subtitle: 'Ángulo de Pauwels — verticalidad en fracturas de cuello femoral (AP)',
    projection: 'Radiografía AP de pelvis con rotación interna de 15° (o tracción suave si el trazo está superpuesto).',
    considerations: [
      'Mida siempre respecto a la horizontal pélvica real (lágrimas o isquiones, H1–H2), no respecto al borde de la pantalla.',
      'En trazos Pauwels Tipo III (>50°), el alto cizallamiento vertical suele favorecer fijación angular estable (DHS / FNS / placa de sostén medial).'
    ],
    normalRange: 'Tipo I: <30° (compresión estable) · Tipo II: 30°–50° (intermedio) · Tipo III: >50° (alto cizallamiento / inestable).',
    reference: 'Pauwels F. Der Schenkelhalsbruch, 1935; Bartoníček J. J Orthop Trauma. 2001;15(5):358–360.'
  },
  hip_cup_inclination: {
    subtitle: 'Inclinación / abducción del cotilo protésico — Zona de Lewinnek (AP pelvis)',
    projection: 'Radiografía AP de pelvis centrada en sínfisis púbica (idealmente en bipedestación o control postoperatorio estándar).',
    considerations: [
      'Usa la línea interlágrima (o interisquiática) L1–L2 para corregir cualquier oblicuidad de la pelvis en la placa.',
      'CS y CI deben ubicarse en los extremos superior e inferior exactos de la elipse de apertura del componente acetabular.'
    ],
    normalRange: 'Zona segura de Lewinnek: 30° a 50° (ideal 40°; zona estricta de Callanan: 30°–45°). >50° eleva el riesgo de desgaste de borde y luxación.',
    reference: 'Lewinnek GE et al. JBJS Am. 1978;60(2):217–220; Callanan MC et al. CORR. 2011;469(2):319–329.'
  },
  hip_femoral_offset: {
    subtitle: 'Offset femoral — brazo de palanca abductor (AP — calibrado mm)',
    projection: 'Radiografía AP de pelvis en rotación interna de 15° con calibración en milímetros.',
    considerations: [
      'La rotación externa del fémur acorta artificialmente el offset aparente hasta un 20%–30%.',
      'En planificación de artroplastia total (ATC), mida el lado sano para replicar la tensión glútea y evitar luxación o cojera.'
    ],
    normalRange: '38.0 a 52.0 mm en adultos (media ~44 mm). Objetivo en ATC: restaurar dentro de ±5 mm del lado contralateral.',
    reference: 'Charles MN et al. JBJS Am. 2004;86(5):1078–1088; Lecerf G et al. Orthop Traumatol Surg Res. 2009;95(3):210–219.'
  },
  hip_acetabular_offset_cor: {
    subtitle: 'Offset acetabular horizontal y altura del centro de rotación — COR (ATC, mm)',
    projection: 'Radiografía AP de pelvis centrada y calibrada en milímetros.',
    considerations: [
      'Mide en un solo paso la distancia horizontal desde la lágrima ipsilateral (LI) al centro de rotación (Offset Acetabular) y la altura vertical sobre la línea interlágrima (Altura COR).',
      'Si el fresado medializa el cotilo (menor AO), compense con un vástago de mayor offset femoral para conservar el Offset Global bilateral.'
    ],
    normalRange: 'Offset Acetabular: 28–40 mm (media 34 mm) · Altura COR: 12–24 mm. Buscar simetría bilateral (±5 mm) en ATC.',
    reference: 'Lecerf G et al. Orthop Traumatol Surg Res. 2009;95(3):210–219; Dastane M et al. CORR. 2011;469(2):429–436.'
  },
  hip_lld: {
    subtitle: 'Discrepancia de longitud de miembros en pelvis (AP — calibrado mm)',
    projection: 'Radiografía AP de pelvis simétrica con ambos miembros en igual abducción y rotación neutra (calibrada en mm).',
    considerations: [
      'Utiliza proyección perpendicular con signo respecto a la línea interlágrima, manteniendo precisión incluso ante ascensos severos del trocánter menor (luxación o Crowe III–IV).',
      'Una aducción/abducción asimétrica de una cadera falsea la altura del trocánter menor; verifique simetría antes de medir.'
    ],
    normalRange: 'Diferencia ≤ 10.0 mm bien tolerada (objetivo ideal en ATC <5 mm).',
    reference: 'Woolson ST, Hartford JM, Sawyer A. J Arthroplasty. 1999;14(2):159–164; Meermans G et al. Bone Joint J. 2011;93-B(6):739–743.'
  },
  hip_dorr_ccr: {
    subtitle: 'Índice cortical de Dorr — relación canal/calcar para selección de vástago (AP)',
    projection: 'Radiografía AP de cadera y fémur proximal (no requiere calibración por ser cociente endóstico).',
    considerations: [
      'Marque A1–A2 entre las corticales internas a nivel del trocánter menor y B1–B2 en el istmo (~10 cm distal al trocánter menor).',
      'Ayuda a definir la morfología femoral y la estrategia de fijación protésica (no cementada vs. cementada).'
    ],
    normalRange: 'Dorr A (<0.50, "champagne flute"): vástago no cementado · Dorr B (0.50–0.75): intermedio · Dorr C (>0.75, "stovepipe"): favorecer vástago cementado.',
    reference: 'Dorr LD, Faugere MC, Mackel AM, Gruen TA, Bognar B, Malluche HH. Bone. 1993;14(3):231–242.'
  },
  hip_alpha_angle: {
    subtitle: 'Ángulo alfa de Nötzli — pinzamiento femoroacetabular tipo CAM (Dunn / Axial)',
    projection: 'Radiografía axial de Dunn a 45° o 90° de flexión (o axial verdadera de cuello femoral / rana).',
    considerations: [
      'El círculo guía centrado en la cabeza femoral (CF) con radio hasta el punto CAM ayuda a identificar visualmente dónde la transición cabeza–cuello sobresale de la esfera.',
      'Combine con LCEA y ángulo de Tönnis para diferenciar pinzamiento CAM puro de tipo mixto.'
    ],
    normalRange: '< 55° normal (óptimo <50°) · 55°–59° limítrofe · ≥60° define deformidad tipo CAM.',
    reference: 'Nötzli HP et al. JBJS Br. 2002;84(4):556–560; Agricola R et al. Am J Sports Med. 2014;42(4):798–806.'
  },
  hip_reimers_mp: {
    subtitle: 'Índice de migración de Reimers / extrusión cefálica lateral (AP pelvis, %)',
    projection: 'Radiografía AP de pelvis en posición neutra con ambos miembros paralelos (no requiere calibración).',
    considerations: [
      'Cuantifica el porcentaje horizontal de la cabeza femoral que queda descubierto por fuera de la vertical del borde acetabular (línea de Perkins).',
      'Ampliamente utilizado en vigilancia de cadera en parálisis cerebral, displasia del desarrollo (DDH) y evaluación de extrusión en adultos.'
    ],
    normalRange: '< 25% normal (niños <30%) · 25%–32% cadera en riesgo · 33%–99% subluxación · ≥100% luxación completa.',
    reference: 'Reimers J. Acta Orthop Scand Suppl. 1980;184:1–100; Heyman CH, Herndon CH. JBJS Am. 1950;32-A(4):767–778.'
  },
  hip_southwick_scfe: {
    subtitle: 'Ángulo de Southwick — deslizamiento en epifisiólisis femoral proximal / SCFE (Rana)',
    projection: 'Radiografía bilateral de caderas en proyección de rana (Lauenstein) simétrica.',
    considerations: [
      'Mide el ángulo entre el eje diafisario (D1–D2) y la perpendicular a la línea que une los bordes anterior y posterior de la fisis (E1–E2).',
      'En afectación unilateral, reste el ángulo de la cadera sana para obtener el grado real de deslizamiento (si es bilateral, reste 12° como referencia).'
    ],
    normalRange: '≤ 12° normal · Leve: <30° · Moderada: 30°–50° · Severa: >50°.',
    reference: 'Southwick WO. JBJS Am. 1967;49(5):807–835; Loder RT. J Am Acad Orthop Surg. 1998;6(3):153–161.'
  },
  hip_symphysis_diastasis: {
    subtitle: 'Diástasis de sínfisis púbica en trauma pélvico — Young–Burgess (AP pelvis, mm)',
    projection: 'Radiografía AP de pelvis de trauma (sin faja pélvica apretada si se evalúa inestabilidad basal), calibrada en mm.',
    considerations: [
      'Recuerde que una faja o sábana pélvica correctamente colocada puede reducir temporalmente una lesión en "libro abierto" (APC-II/III).',
      'Correlacione siempre con las articulaciones sacroilíacas en radiografías Inlet/Outlet y TAC pélvico.'
    ],
    normalRange: '≤ 5.0 mm normal · 10–25 mm: APC-I (ligamentos posteriores íntegros) · >25 mm: APC-II / III ("libro abierto", quirúrgico).',
    reference: 'Burgess AR, Eastridge BJ, Young JW et al. J Trauma. 1990;30(7):848–856; Tile M. Fractures of the Pelvis and Acetabulum.'
  },
  hip_joint_space: {
    subtitle: 'Espacio articular coxofemoral mínimo en zona de carga (AP pelvis — mm)',
    projection: 'Radiografía AP de pelvis en bipedestación con carga (calibrada en mm).',
    considerations: [
      'Mida en el punto de mayor estrechamiento de la zona de carga superolateral (o axial/medial si hay migración medial).',
      'Las radiografías en carga revelan con mayor fidelidad la pérdida condral real que las tomas en decúbito.'
    ],
    normalRange: '3.0 a 5.5 mm (ideal 4.0 mm). <2.5 mm estrechamiento moderado; ≤2.0 mm indica pinzamiento severo (coxartrosis avanzada Tönnis 2–3).',
    reference: 'Lanyon P, Muir K, Doherty S, Doherty M. Ann Rheum Dis. 2003;62(1):77–81; Tönnis D. 1987.'
  },

  /* ============================================================
     6. DIÁFISIS DE HUESOS LARGOS (11 MEDICIONES)
     ============================================================ */
  diaph_angulation: {
    subtitle: 'Angulación entre ejes proximal y distal en fractura diafisaria',
    projection: 'Radiografías AP y Lateral ortogonales que incluyan ambas articulaciones adyacentes (proximal y distal).',
    considerations: [
      'Marque los puntos en el centro del canal medular de cada fragmento, lo más separados posible para reducir error de trazado.',
      'La deformidad real máxima en 3D suele estar en un plano oblicuo intermedio entre AP y Lateral.'
    ],
    normalRange: 'Tolerancia orientativa: Tibia ≤5° coronal / ≤10° sagital; Fémur ≤5°–10°; Antebrazo ≤10°; Húmero hasta 20° ant. / 30° varo (funcional).',
    reference: 'Klenerman L. JBJS Br. 1966; Sarmiento A et al. JBJS Am. 1995; Paley D. 2002; AO Principles of Fracture Management, 3rd ed.'
  },
  diaph_translation: {
    subtitle: 'Traslación cortical porcentual y contacto óseo remanente (%)',
    projection: 'Radiografías AP y Lateral de la diáfisis (no requiere calibración por ser un porcentaje).',
    considerations: [
      'C1–C2 miden el 100% del ancho cortical intacto; T1–T2 miden el desplazamiento entre la misma cortical a la misma altura axial (medial con medial o lateral con lateral).',
      'Evalúe siempre en ambos planos para verificar el contacto cortical real.'
    ],
    normalRange: '≤ 50% de traslación (≥50% de contacto cortical). ≥100% indica pérdida total de contacto (aposición en bayoneta).',
    reference: 'Court-Brown CM et al. Rockwood and Green’s Fractures in Adults; Sarmiento A et al. JBJS Am. 1995.'
  },
  diaph_shortening: {
    subtitle: 'Acortamiento / cabalgamiento o distracción axial con signo (mm)',
    projection: 'Radiografía AP o Lateral calibrada en milímetros.',
    considerations: [
      'Proyecta FP y FD con signo sobre el eje diafisario (E1→E2): positivo (+) indica cabalgamiento/acortamiento y negativo (−) indica distracción longitudinal.',
      'En fracturas muy conminutas es preferible comparar la longitud total contra el hueso contralateral sano.'
    ],
    normalRange: 'Acortamiento ≤10 mm en fémur y tibia del adulto (hasta 20–30 mm en húmero) · Distracción focal ≤2 mm.',
    reference: 'Winquist RA, Hansen ST Jr. JBJS Am. 1984; Sarmiento A et al. Clin Orthop Relat Res. 1995.'
  },
  diaph_canal_width: {
    subtitle: 'Diámetro mínimo del canal medular / istmo para clavo adulto y TEN (mm)',
    projection: 'Radiografías AP y Lateral calibradas del hueso completo (medir en ambas y tomar el diámetro menor).',
    considerations: [
      'Marque de cortical interna a cortical interna (endostio a endostio) en el punto más estrecho del istmo.',
      'Calcula automáticamente tanto la referencia para clavo rígido adulto (fresado y sin fresar) como el 40% por clavo para enclavado elástico pediátrico (TEN/ESIN).'
    ],
    normalRange: 'Adulto: ~1 mm menor que el istmo (sin fresar) / fresar 1–1.5 mm sobre el calibre elegido · Pediátrico TEN: ~40% del istmo cada clavo.',
    reference: 'Browner BD et al. Skeletal Trauma; AO Principles of Fracture Management, 3rd ed.; Lascombes P et al. J Pediatr Orthop. 2006.'
  },
  diaph_implant_length: {
    subtitle: 'Longitud útil estimada para clavo endomedular o placa puente (mm)',
    projection: 'Radiografía calibrada que incluya el segmento completo (o del hueso sano contralateral si existe acortamiento severo).',
    considerations: [
      'En clavos de fémur/tibia, mida desde el punto de entrada anatómico hasta 1–2 cm proximal a la superficie articular distal (cicatriz fisaria).',
      'En placas puente AO, verifique el cociente con la herramienta PSR (2–3× la zona conminuta).'
    ],
    normalRange: 'Estima la medida comercial más próxima (múltiplos de 10 mm); confirmar siempre intraoperatoriamente con regla o guía.',
    reference: 'Gautier E, Sommer C. Injury. 2003;34(Suppl 2):B63–B76; AO Principles of Fracture Management, 3rd ed.'
  },
  diaph_gap: {
    subtitle: 'Diastasis o brecha interfragmentaria en el foco de fractura (mm)',
    projection: 'Radiografías AP y Lateral calibradas en milímetros.',
    considerations: [
      'Mida en el punto de mayor separación cortical entre los fragmentos principales.',
      'En fracturas transversas simples con fijación rígida, una brecha sin compresión genera deformación (strain) excesiva y retardo de consolidación.'
    ],
    normalRange: '≤ 2.0 mm en reducción anatómica simple. Brechas >3–5 mm elevan el riesgo de pseudoartrosis.',
    reference: 'Perren SM. JBJS Br. 2002;84(8):1093–1110; Claes LE et al. Clin Orthop Relat Res. 1998.'
  },
  diaph_plate_span_ratio: {
    subtitle: 'Plate Span Ratio (PSR) — relación longitud de placa vs. zona de fractura (AO)',
    projection: 'Radiografía AP o Lateral preoperatoria o postoperatoria (no requiere calibración).',
    considerations: [
      'Cuantifica el principio biomecánico de Gautier y Sommer para placas puente / MIPO dividiendo la longitud total de la placa entre la longitud del trazo o zona conminuta.',
      'Una placa demasiado corta concentra tensiones sobre pocos tornillos y eleva el riesgo de fatiga o rotura del implante.'
    ],
    normalRange: 'Fracturas conminutas: ≥2–3× · Fracturas simples: ≥8–10× (PSR <2× es biomecánicamente insuficiente).',
    reference: 'Gautier E, Sommer C. Injury. 2003;34(Suppl 2):B63–B76; Stoffel K et al. Injury. 2003.'
  },
  diaph_cortical_index: {
    subtitle: 'Índice de espesor cortical diafisario — CTI (calidad ósea)',
    projection: 'Radiografía AP de diáfisis (húmero proximal/medio, fémur o tibia); no requiere calibración y añade espesor combinado en mm si la placa está calibrada.',
    considerations: [
      'Calcula (Diámetro Externo − Diámetro Endóstico) / Diámetro Externo a la misma altura perpendicular al eje óseo.',
      'Útil para anticipar osteoporosis local y decidir entre fijación estándar, tornillos bloqueados (LCP) o suplementación.'
    ],
    normalRange: '≥ 0.45 buena reserva cortical · 0.40–0.44 limítrofe · <0.40 adelgazamiento cortical / osteopenia marcada.',
    reference: 'Barnett E, Nordin BEC. Clin Radiol. 1960;11:166–174; Tingart MJ et al. JBJS Br. 2003;85(4):611–617.'
  },
  diaph_radial_bow: {
    subtitle: 'Arco radial máximo — magnitud (mm) y localización (%) en antebrazo AP',
    projection: 'Radiografía AP estricta de antebrazo completo en supinación (incluyendo codo y muñeca), calibrada en mm.',
    considerations: [
      'Trace la línea base desde la tuberosidad bicipital (Tub.) hasta el borde cubital del radio distal (RD) y marque el punto de máximo arco en la cortical medial/interósea.',
      'La pérdida del arco radial >1.5–2 mm o su desplazamiento longitudinal respecto al antebrazo sano reduce significativamente la pronosupinación y fuerza de prensión.'
    ],
    normalRange: 'Magnitud normal: 12 a 18 mm (media ~15 mm) localizada al 55%–65% (media ~60%) de la longitud radial.',
    reference: 'Schemitsch EH, Richards RR. JBJS Am. 1992;74(7):1068–1078.'
  },
  diaph_anterior_bow: {
    subtitle: 'Arco anterior femoral / Radio de Curvatura — ROC (Lateral — cm)',
    projection: 'Radiografía lateral completa de fémur calibrada en milímetros.',
    considerations: [
      'Calcula el radio de curvatura (ROC en cm), el ángulo de arco y la flecha sagital a partir de 3 puntos en el centro medular (proximal, ápex y distal).',
      'Fundamental antes de colocar clavos femorales o cefalomedulares largos: un fémur muy curvo (ROC <95–100 cm) con un clavo más recto puede chocar o perforar la cortical anterior distal.'
    ],
    normalRange: 'ROC adulto normal: ~100 a 150 cm (media ~120 cm). ROC <90–100 cm indica arco anterior pronunciado.',
    reference: 'Egol KA, Chang EY, Cvitkovic J, Kummer FJ, Koval KJ. J Orthop Trauma. 2004;18(7):410–415.'
  },
  diaph_canal_fill: {
    subtitle: 'Porcentaje de llenado del canal medular — Clavo / Istmo (%)',
    projection: 'Radiografía AP o Lateral centrada en el istmo diafisario (no requiere calibración).',
    considerations: [
      'Divide el diámetro del clavo (Cl1–Cl2) entre el diámetro endóstico del istmo (CM1–CM2) medidos al mismo nivel.',
      'Permite auditar el ajuste ístmico en clavos rígidos adultos o verificar el cumplimiento de la regla del 40% por clavo en enclavado elástico pediátrico (TEN).'
    ],
    normalRange: 'Clavo rígido adulto: ~75%–95% · Clavo elástico pediátrico TEN: ~40% cada clavo (~80% combinado). >98% riesgo de fisura/atasco.',
    reference: 'Lascombes P, Haumont T, Journeau P. J Pediatr Orthop. 2006;26(6):827–834; Millar MJ et al. Injury. 2018.'
  },

  /* ============================================================
     7. TOBILLO Y PIE (16 MEDICIONES)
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
    reference: 'Paley D. Principles of Deformity Correction, 2002; Magerkurth O et al. Foot Ankle Int. 2006.'
  },
  ankle_tca: {
    subtitle: 'Ángulo talocrural en AP mortaja (longitud del peroné)',
    projection: 'Radiografía AP de mortaja (rotación interna del pie de 15°–20° para desproyectar el peroné).',
    considerations: [
      'Una rotación insuficiente cambia la altura aparente de la punta del maléolo lateral.',
      'El criterio más sensible para detectar acortamiento peroneo tras fractura es una diferencia >2°–3° respecto al tobillo contralateral.'
    ],
    normalRange: '79° a 87° (ideal 83° ± 4°). >87° sugiere acortamiento del peroné.',
    reference: 'Sarkisian JS, Cody GW. J Trauma. 1976;16(4):323–326; Rolfe B et al. Foot Ankle. 1989.'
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
  ankle_tfcs: {
    subtitle: 'Espacio claro tibiofibular — sindesmosis (AP y Mortaja — mm)',
    projection: 'Radiografía AP o de Mortaja de tobillo calibrada en milímetros.',
    considerations: [
      'Se mide exactamente a 1 cm proximal al plafón tibial, entre el borde lateral del tubérculo tibial posterior (incisura) y la cortical medial del peroné.',
      'Es el parámetro radiográfico más constante y menos afectado por rotaciones leves para detectar diástasis sindesmal.'
    ],
    normalRange: '< 6.0 mm (válido tanto en AP como en Mortaja). ≥6.0 mm sugiere lesión/diástasis de la sindesmosis tibiofibular distal.',
    reference: 'Harper MC, Keller TS. Foot Ankle. 1989; Beumer A et al. Acta Orthop Scand. 2004.'
  },
  ankle_tfo: {
    subtitle: 'Solapamiento tibiofibular — sindesmosis (AP / Mortaja — mm)',
    projection: 'Radiografía AP estricta y/o Mortaja de tobillo calibrada en milímetros.',
    considerations: [
      'Se mide a 1 cm proximal al plafón, entre la cortical medial del peroné y el borde más lateral del tubérculo anterior tibial (Chaput).',
      'Depende de la rotación: interprete siempre distinguiendo si la placa es AP estricta (≥6 mm) o Mortaja (≥1 mm) y correlacione con TFCS.'
    ],
    normalRange: 'AP estricta: ≥6.0 mm · Mortaja (15°–20° rot. int.): ≥1.0 mm. Ausencia de solapamiento (<1 mm) indica diástasis sindesmal.',
    reference: 'Harper MC, Keller TS. Foot Ankle. 1989; Pneumaticos SG et al. Foot Ankle Int. 2002.'
  },
  ankle_talar_tilt: {
    subtitle: 'Inclinación astragalina — Talar Tilt (AP / Mortaja / Estrés)',
    projection: 'Radiografía AP/Mortaja en carga neutra, o proyección de estrés en varo (inversión) para inestabilidad lateral crónica.',
    considerations: [
      'Mide el ángulo entre la línea subcondral del plafón tibial y la tangente superior de la cúpula del astrágalo.',
      'En pruebas de estrés en varo, el criterio diagnóstico más fiable es comparar contra el tobillo contralateral sano (diferencia >5°).'
    ],
    normalRange: '≤ 2.0° en neutra en carga · En estrés en varo: >9°–10° (o >5° vs. lado sano) sugiere inestabilidad ligamentaria lateral (LPAA + LPC).',
    reference: 'Karlsson J et al. JBJS Am. 1988; Coughlin MJ, Saltzman CL. Mann’s Surgery of the Foot and Ankle.'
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
  ankle_meary: {
    subtitle: 'Ángulo de Meary — astrágalo–1er metatarsiano (Lateral en carga)',
    projection: 'Radiografía lateral de pie en bipedestación con carga completa.',
    considerations: [
      'Mide la colinealidad del arco longitudinal medial; el algoritmo calcula automáticamente el signo: negativo (−, ápex plantar) = pie plano; positivo (+, ápex dorsal) = pie cavo.',
      'La toma sin carga subestima el colapso del pie plano flexible.'
    ],
    normalRange: '−4° a +4° (0° colineal). Pie plano: leve 4°–15°, moderado 15°–30°, severo >30° (ápex plantar). Pie cavo: > +4° (ápex dorsal).',
    reference: 'Meary R. Rev Chir Orthop Reparatrice Appar Mot. 1967; Younger AS et al. Foot Ankle Int. 2005.'
  },
  ankle_calcaneal_pitch: {
    subtitle: 'Ángulo de inclinación calcánea — Calcaneal Pitch (Lateral en carga)',
    projection: 'Radiografía lateral de pie en bipedestación con carga.',
    considerations: [
      'Se mide entre el borde plantar inferior del calcáneo (Tub.→Ant.) y el plano plantar de apoyo (Tub.→cabeza 5º MTC), por lo que es independiente de la inclinación de la radiografía.',
      'Complemente con el ángulo de Meary para diferenciar alteraciones del retropié frente al mediopié.'
    ],
    normalRange: '20° a 30° (ideal 22°–25°). <18°–20° indica pie plano / pérdida de altura del arco; >30° indica pie cavo.',
    reference: 'Coughlin MJ, Saltzman CL, Anderson RB. Mann’s Surgery of the Foot and Ankle; Younger AS et al. Foot Ankle Int. 2005.'
  },
  ankle_kite_ap: {
    subtitle: 'Ángulo de Kite — astrágalo–calcáneo en AP en carga (Retropié)',
    projection: 'Radiografía dorsoplantar (AP) de pie en bipedestación (o estrés dorsal en lactantes).',
    considerations: [
      'Trace el eje del astrágalo (A1–A2) y el eje/borde lateral del calcáneo (C1–C2).',
      'En el pie equinovaro congénito (pie bot) ambos ejes tienden a hacerse paralelos (<15°–20°); en el pie plano valgo divergen (>38°–40°).'
    ],
    normalRange: '18° a 38° (adulto ~15°–35° · niño ~20°–40°). <18° = retropié varo; >38° = retropié valgo.',
    reference: 'Simons GW. JBJS Br. 1977; Vanderwilde R et al. JBJS Am. 1988.'
  },
  ankle_lisfranc_gap: {
    subtitle: 'Espacio de Lisfranc C1–M2 — inestabilidad tarsometatarsiana (AP pie — mm)',
    projection: 'Radiografía AP (dorsoplantar) bilateral de pies en bipedestación con carga (calibrada en mm).',
    considerations: [
      'Mida entre la cortical lateral de la 1ª cuña (C1) y la cortical medial de la base del 2º metatarsiano (M2).',
      'Verifique además la continuidad del borde medial de M2 con la 2ª cuña y la presencia del signo de la "mancha" (fleck sign); ante duda realice TAC.'
    ],
    normalRange: '≤ 2.0 mm normal · 2.1–2.7 mm limítrofe (comparar bilateral en carga) · >2.7 mm altamente sugestivo de lesión de Lisfranc.',
    reference: 'Myerson MS et al. Foot Ankle. 1986; Nunley JA, Vertullo CJ. Am J Sports Med. 2002.'
  },
  ankle_hva: {
    subtitle: 'Ángulo de Hallux Valgus en AP en carga (Antepié)',
    projection: 'Radiografía dorsoplantar (AP) de ambos pies en bipedestación con carga.',
    considerations: [
      'Las radiografías sin carga subestiman la deformidad real; marque siempre el eje central diafisario del 1er metatarsiano y de la falange proximal.',
      'Combine con IMA y DMAA para seleccionar el nivel de osteotomía.'
    ],
    normalRange: 'Normal <15° · Leve 15°–20° · Moderado 20°–40° · Severo >40°.',
    reference: 'Coughlin MJ, Jones CP. Foot Ankle Int. 2007;28(7):759–777; Robinson AHN, Limbers JP. JBJS Br. 2005.'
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
  ankle_dmaa: {
    subtitle: 'Ángulo articular metatarsiano distal — DMAA / PASA (1er MTC AP)',
    projection: 'Radiografía dorsoplantar (AP) de pie en bipedestación con carga.',
    considerations: [
      'Mide la inclinación lateral de la carilla cartilaginosa distal del 1er metatarsiano (ArtM–ArtL) respecto a la perpendicular de su eje diafisario (M1–M2).',
      'En Hallux Valgus congruente con DMAA >10°–15°, una osteotomía traslacional simple puede dejar incongruencia o recidiva si no se corrige en dos planos (Chevron biplanar / Akin).'
    ],
    normalRange: '≤ 10° (ideal <8°). >10°–15° indica inclinación lateral significativa de la carilla articular.',
    reference: 'Coughlin MJ, Jones CP. Foot Ankle Int. 2007;28(7):759–777; Richardson EG et al. Foot Ankle. 1993.'
  },

  /* ============================================================
     8. HERRAMIENTAS UNIVERSALES (3 MEDICIONES)
     ============================================================ */
  free_angle_3pt: {
    subtitle: 'Medición angular libre de 3 puntos con vértice central',
    projection: 'Aplicable a cualquier radiografía AP, Lateral u oblicua.',
    considerations: [
      'El segundo punto (V) actúa siempre como vértice del ángulo; puede arrastrar cualquiera de los 3 puntos tras finalizar.',
      'Use clic derecho (PC) o mantener pulsado (móvil) sobre el ángulo para renombrarlo, cambiar color o aumentar el grosor de línea.'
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

/* ============================================================
   ENGLISH CLINICAL GUIDES (ALL 101 MEASUREMENTS)
   ============================================================ */
export const CLINICAL_GUIDES_EN = {
  /* ============================================================
     1. FOREARM & WRIST (DISTAL RADIUS & CARPUS — 13 MEASUREMENTS)
     ============================================================ */
  radial_inclination: {
    subtitle: 'Distal radius articular inclination in the coronal plane (PA/AP)',
    projection: 'True PA wrist radiograph (shoulder abducted 90°, elbow flexed 90°, neutral forearm rotation).',
    considerations: [
      'The ulnar styloid should project along the most ulnar border of the ulna (avoid excessive supination or pronation that distorts inclination).',
      'The diaphyseal axis (P1–P2) must follow the center of the intact medullary canal proximal to the fracture.'
    ],
    normalRange: '19° to 25° (ideal 22°–23°). Loss >5° vs. contralateral side (or <15°) is associated with reduced grip strength and ulnar-sided overload.',
    reference: 'Mann FA, Wilson AJ, Gilula LA. J Hand Surg Am. 1992;17(1):11–18; Medoff RJ. Hand Clin. 2005;21(3):279–288.'
  },
  volar_tilt: {
    subtitle: 'Palmar / dorsal tilt of the distal radial articular surface (Lateral)',
    projection: 'True lateral wrist radiograph (pisiform projected between the distal pole of the scaphoid and the volar cortex of the capitate).',
    considerations: [
      'A 10° rotational error on the lateral view significantly alters the measured volar tilt.',
      'Identify the dorsal and volar rims of the lunate fossa without confusing them with the radial styloid shadow.'
    ],
    normalRange: '+10° to +15° volar (range 5°–18°; ideal +11°). Dorsal tilt >10° (< −10°) is a common AAOS operative criterion in active patients.',
    reference: 'Medoff RJ. Hand Clin. 2005;21(3):279–288; Lafontaine M et al. Injury. 1989;20(4):208–210; AAOS Clinical Practice Guideline.'
  },
  radial_height: {
    subtitle: 'Radial height relative to the ulnar head (PA — calibrated)',
    projection: 'Neutral PA wrist radiograph calibrated with a known reference (25 mm marker ball or ruler).',
    considerations: [
      'Always trace P1–P2 along the central radial axis to project the radial styloid tip (P3) and ulnar head (P4) perpendicularly.',
      'Loss of radial height commonly accompanies positive ulnar variance collapse and TFCC / DRUJ injury.'
    ],
    normalRange: '9.0 to 14.0 mm (ideal 11.5 mm). Shortening >3–5 mm impairs forearm rotation and grip strength.',
    reference: 'Mann FA, Wilson AJ, Gilula LA. J Hand Surg Am. 1992;17(1):11–18; Medoff RJ. Hand Clin. 2005;21(3):279–288.'
  },
  ulnar_variance: {
    subtitle: 'Ulnar variance — relative level of distal radius and ulna (PA — calibrated)',
    projection: 'True neutral-rotation PA wrist radiograph (pronation increases ulnar variance; supination decreases it).',
    considerations: [
      'Use the ulnar corner of the radial lunate fossa (NOT the radial styloid) and the distal articular surface of the ulnar head (NOT the ulnar styloid).',
      'Requires millimeter calibration; compare with the contralateral healthy wrist when borderline.'
    ],
    normalRange: '−2.0 to +2.0 mm (neutral 0 mm). Variance > +2 to +3 mm promotes ulnocarpal impaction; negative variance is associated with Kienböck disease.',
    reference: 'Palmer AK, Glisson RR, Werner FW. J Hand Surg Am. 1982;7(4):376–379; Gelberman RH et al. JBJS Am. 1975.'
  },
  wrist_teardrop_angle: {
    subtitle: 'Volar teardrop angle — volar lunate facet alignment (Medoff, Lateral)',
    projection: 'Well-penetrated true lateral wrist radiograph clearly showing the volar teardrop of the lunate fossa.',
    considerations: [
      'Specifically evaluates congruence of the intermediate column (volar lunate facet), which may be depressed or rotated even when overall volar tilt appears normal.',
      'R1–R2 follow the central radial shaft axis; L1–L2 follow the central axis of the teardrop.'
    ],
    normalRange: '65° to 75° (mean 70° ± 4°). Values <45°–50° indicate depression or articular incongruity of the volar lunate facet.',
    reference: 'Medoff RJ. Hand Clin. 2005;21(3):279–288; Fujitani R et al. J Hand Surg Am. 2012;37(5):979–984.'
  },
  wrist_ap_distance: {
    subtitle: 'AP articular distance of the lunate fossa (Medoff, Lateral — mm)',
    projection: 'True lateral wrist radiograph calibrated in millimeters.',
    considerations: [
      'Measure the straight distance between the apex of the dorsal rim and the apex of the volar rim of the lunate facet.',
      'Complements the teardrop angle to detect intra-articular splitting or widening (die-punch or sagittal shear).'
    ],
    normalRange: '17.0 to 21.0 mm (mean ~19 mm). Widening >21–22 mm suggests separation of dorsal and volar articular fragments.',
    reference: 'Medoff RJ. Hand Clin. 2005;21(3):279–288.'
  },
  articular_step: {
    subtitle: 'Intra-articular step-off or gap at the radiocarpal surface (mm)',
    projection: 'Well-penetrated PA or lateral wrist radiograph (calibrated in mm); supplement with CT in complex intra-articular fractures.',
    considerations: [
      'Measure perpendicularly between the two displaced subchondral fragments at the point of maximum incongruity.',
      'Distinguish between step-off (vertical offset) and gap/diastasis (horizontal separation).'
    ],
    normalRange: '< 2.0 mm. An intra-articular step-off ≥2.0 mm is associated with post-traumatic osteoarthritis in active adults and typically warrants anatomic reduction.',
    reference: 'Knirk JL, Jupiter JB. JBJS Am. 1986;68(5):647–659; AAOS Clinical Practice Guideline.'
  },
  wrist_druj_gap: {
    subtitle: 'Distal radioulnar joint space — DRUJ (PA — mm)',
    projection: 'True neutral PA wrist radiograph calibrated in millimeters.',
    considerations: [
      'Measure between the cortex of the radial sigmoid notch and the opposing cortex of the ulnar head.',
      'Slight pronation or supination overlaps both borders and can mimic narrowing; compare with the contralateral wrist if uncertain.'
    ],
    normalRange: '1.0 to 2.5 mm (mean ~1.7 mm). Diastasis ≥3.0 mm suggests DRUJ instability (TFCC tear or Galeazzi fracture-dislocation).',
    reference: 'Mino DE, Palmer AK, Levinsohn EM. JBJS Am. 1983;65(2):247–251; Fujitani R et al. J Hand Surg Am. 2011.'
  },
  scapholunate_angle: {
    subtitle: 'Scapholunate angle on true lateral view (carpal instability)',
    projection: 'True lateral wrist radiograph in neutral position (third metacarpal collinear with the radial shaft).',
    considerations: [
      'The scaphoid axis is drawn tangent to its volar proximal and distal poles.',
      'The lunate axis is perpendicular to the line connecting its dorsal and volar horns.'
    ],
    normalRange: '30° to 60° (ideal 47°). >60° (definitive >70°) indicates DISI / scapholunate dissociation; <30° suggests VISI.',
    reference: 'Linscheid RL, Dobyns JH, Beabout JW, Bryan RS. JBJS Am. 1972;54(8):1612–1632; Larsen CF et al. J Hand Surg Am. 1991.'
  },
  wrist_radiolunate_angle: {
    subtitle: 'Radiolunate angle on true lateral view — lunate collinearity (Lateral)',
    projection: 'True lateral wrist radiograph in neutral alignment.',
    considerations: [
      'Evaluates dorsal or volar tilt of the lunate relative to the longitudinal axis of the radius (R1–R2).',
      'Draw the lunate axis (S1–S2) perpendicular to the tangent across both lunate horns.'
    ],
    normalRange: '0° to 15° (collinear, ±15°). Angles >15° confirm intercalated segment deformity: dorsal tilt = DISI; volar tilt = VISI.',
    reference: 'Linscheid RL, Dobyns JH, Beabout JW, Bryan RS. JBJS Am. 1972;54(8):1612–1632; Larsen CF et al. J Hand Surg Am. 1991.'
  },
  wrist_capitolunate_angle: {
    subtitle: 'Capitolunate angle on true lateral view — midcarpal alignment (Lateral)',
    projection: 'True lateral wrist radiograph in neutral alignment (3rd metacarpal collinear with radius).',
    considerations: [
      'The capitate axis (C1–C2) connects the center of its proximal head to the center of its base / 3rd metacarpal.',
      'Use together with scapholunate and radiolunate angles to quantify midcarpal subluxation in DISI or VISI.'
    ],
    normalRange: '0° to 15° (collinear; ideal <10°). >15°–20° (and especially >30°) confirms intercalated carpal instability.',
    reference: 'Linscheid RL et al. JBJS Am. 1972;54(8):1612–1632; Garcia-Elias M. Green’s Operative Hand Surgery.'
  },
  wrist_sl_gap: {
    subtitle: 'Scapholunate interval — Terry-Thomas sign (PA — mm)',
    projection: 'Neutral PA and/or ulnar-deviated clenched-fist PA wrist radiograph, calibrated in millimeters.',
    considerations: [
      'Measure at the midpoint of the opposing articular facets of the scaphoid and lunate.',
      'When static PA gap is 2.0–2.9 mm, bilateral clenched-fist views help unmask dynamic instability.'
    ],
    normalRange: '< 2.0 mm normal · 2.0–2.9 mm borderline · ≥3.0 mm (positive Terry-Thomas sign) indicates scapholunate dissociation.',
    reference: 'Kindynis P et al. Radiology. 1990;175(3):769–773; Linscheid RL et al. JBJS Am. 1972;54(8):1612–1632.'
  },
  wrist_carpal_height_nattrass: {
    subtitle: 'Revised Nattrass Carpal Height Ratio — rCHR (PA)',
    projection: 'Standard PA wrist radiograph (does not require full 3rd metacarpal visibility or calibration).',
    considerations: [
      'Divides carpal height (base of 3rd MTC to distal radial articular surface along the 3rd MTC axis) by maximum capitate length.',
      'As a dimensionless ratio, it is unaffected by radiographic magnification and ideal for tracking carpal collapse.'
    ],
    normalRange: '1.52 to 1.62 (mean 1.57 ± 0.05). Values <1.52 indicate progressive carpal collapse (Kienböck IIIB, SLAC, SNAC, or inflammatory arthritis).',
    reference: 'Nattrass GR, King GJW, McMurtry RY, Brant RF. JBJS Am. 1994;76(1):88–94; Youm Y et al. JBJS Am. 1978;60(4):423–431.'
  },

  /* ============================================================
     2. KNEE (DISTAL FEMUR, PROXIMAL TIBIA & PALEY AXES — 17 MEASUREMENTS)
     ============================================================ */
  knee_mldfa: {
    subtitle: 'Mechanical lateral distal femoral angle (Full-length AP — Paley)',
    projection: 'Standing full-length AP lower-limb radiograph with patellae centered strictly forward.',
    considerations: [
      'Internal or external limb rotation distorts coronal alignment; confirm patellae face directly forward rather than the feet.',
      'The proximal femoral point is the geometric center of the femoral head and the distal point is the center of the intercondylar notch.'
    ],
    normalRange: '85° to 90° (mean 87.5°). >90° indicates distal femoral varus; <85° indicates distal femoral valgus.',
    reference: 'Paley D. Principles of Deformity Correction. Springer, 2002; Paley D et al. Orthop Clin North Am. 1994;25(3):425–465.'
  },
  knee_aldfa: {
    subtitle: 'Anatomic lateral distal femoral angle (Short AP knee — Paley)',
    projection: 'Standard weight-bearing AP knee radiograph (or post-op distal femur view) including at least the distal third of the shaft.',
    considerations: [
      'Substitutes for mLDFA when full-length hip-to-ankle imaging is unavailable.',
      'Place D1–D2 in the center of the femoral medullary canal as far apart as possible to minimize angular error.'
    ],
    normalRange: '79° to 83° (mean 81°). >83° indicates distal femoral varus; <79° indicates distal femoral valgus.',
    reference: 'Paley D. Principles of Deformity Correction. Springer, 2002.'
  },
  knee_mmpta: {
    subtitle: 'Mechanical medial proximal tibial angle (AP — Paley)',
    projection: 'Standing full-length AP lower-limb radiograph with patellae forward (or full-length tibia AP).',
    considerations: [
      'The tibial mechanical axis connects the center of the tibial spines to the center of the tibial plafond; in the tibia it closely matches the anatomic axis.',
      'Draw the joint orientation line across subchondral bone of both plateaus, excluding marginal osteophytes.'
    ],
    normalRange: '85° to 90° (mean 87°–87.5°). <85° indicates proximal tibial varus (classic HTO indication); >90° indicates tibial valgus.',
    reference: 'Paley D. Principles of Deformity Correction. Springer, 2002; Lobenhoffer P, Agneskirchner JD. KSSTA. 2003.'
  },
  knee_mlpfa: {
    subtitle: 'Mechanical lateral proximal femoral angle (Full-length AP — Paley)',
    projection: 'Standing full-length AP lower-limb radiograph in neutral rotation (patellae forward).',
    considerations: [
      'Completes the Paley malalignment test by identifying proximal femoral contributions to deformity or limb-length discrepancy.',
      'Vertex at the femoral head center (CF), toward the superior tip of the greater trochanter (TM) and knee center (CR).'
    ],
    normalRange: '85° to 95° (mean 90°). >95° indicates coxa vara / relative trochanteric overgrowth; <85° indicates coxa valga.',
    reference: 'Paley D. Principles of Deformity Correction. Springer, 2002.'
  },
  knee_ama: {
    subtitle: 'Anatomic–mechanical femoral angle / TKA distal valgus cut (Full-length AP)',
    projection: 'Standing full-length AP lower-limb radiograph with patellae centered forward.',
    considerations: [
      'Determines the exact intramedullary valgus cut angle for distal femoral resection in TKA to achieve a cut perpendicular to the mechanical axis.',
      'In patients with lateral femoral bowing or coxa vara, AMA exceeds 7°–9°; using a fixed 5°–6° guide risks residual varus alignment.'
    ],
    normalRange: '5° to 7° (mean 6°). Set the TKA distal femoral valgus guide to match the measured AMA.',
    reference: 'Paley D. Principles of Deformity Correction. Springer, 2002; Mullaji AB et al. J Arthroplasty. 2013;28(1):20–27.'
  },
  knee_hka: {
    subtitle: 'Global mechanical hip–knee–ankle angle (Weight-bearing AP)',
    projection: 'Standing full-length AP lower-limb radiograph in full extension.',
    considerations: [
      'Measures overall limb alignment but does not distinguish femoral, tibial, or intra-articular sources alone (combine with mLDFA, mMPTA, and JLCA).',
      'Avoid knee flexion during imaging, as combined rotation distorts the apparent coronal axis.'
    ],
    normalRange: '177° to 180° (neutral 180° ± 3°). Deviations >3° confirm global varus or valgus malalignment.',
    reference: 'Cooke TDV, Sled EA, Scudamore RA. JBJS Br. 2007;89(12):1573–1579; Paley D. 2002.'
  },
  knee_afta: {
    subtitle: 'Anatomic femorotibial angle on short knee radiograph (Weight-bearing AP)',
    projection: 'Weight-bearing AP knee radiograph in full extension.',
    considerations: [
      'Useful for estimating coronal alignment when full-length standing radiographs are unavailable.',
      'Remember that the anatomic axis has ~5°–7° of physiologic valgus relative to the mechanical axis (HKA 180° ≈ aFTA 174° lateral / 6° acute).'
    ],
    normalRange: '4° to 8° of physiologic valgus (lateral angle 172°–176°; ideal 6° / 174°).',
    reference: 'Kraus VB et al. Arthritis Rheum. 2005;52(6):1730–1735; Paley D. 2002.'
  },
  knee_mad: {
    subtitle: 'Mechanical axis deviation / Mikulicz line (AP — calibrated mm)',
    projection: 'Standing full-length AP lower-limb radiograph calibrated in millimeters.',
    considerations: [
      'The Mikulicz line connects the femoral head center to the ankle center.',
      'The knee reference point lies midway between the tibial spines; medial deviation represents varus and lateral deviation represents valgus.'
    ],
    normalRange: '0 to 15 mm (physiologic mean 8 ± 7 mm medial to center). >15 mm indicates substantial compartmental overload.',
    reference: 'Paley D, Tetsworth K. Clin Orthop Relat Res. 1992;(280):48–64; Paley D. Principles of Deformity Correction, 2002.'
  },
  knee_jlca: {
    subtitle: 'Joint line convergence angle (Weight-bearing AP)',
    projection: 'Standing weight-bearing AP knee radiograph (quantifies cartilage loss and ligamentous laxity).',
    considerations: [
      'Draw tangents across subchondral bone of both distal femoral condyles and both tibial plateaus.',
      'An elevated JLCA (>3°–4°) warns of overcorrection risk when planning periarticular osteotomies.'
    ],
    normalRange: '0° to 2° (minimal physiologic lateral convergence). >2° reflects unicompartmental wear or ligamentous opening.',
    reference: 'Paley D. Principles of Deformity Correction, 2002; Lee DH et al. KSSTA. 2016.'
  },
  knee_tibial_slope: {
    subtitle: 'Posterior tibial slope / PPTA (Lateral)',
    projection: 'True lateral knee radiograph with complete overlap of the posterior femoral condyles (include at least 15 cm of tibial shaft).',
    considerations: [
      'Use the proximal tibial anatomic shaft axis (medullary canal centers at 5 cm and 15 cm below the joint line).',
      'Preferably draw the plateau tangent along the medial tibial plateau (more concave and dense); Slope = 90° − PPTA.'
    ],
    normalRange: 'Slope 5° to 12° (ideal ~8°–9°; PPTA 78°–85°). Slope ≥12° increases anterior tibial translation and ACL graft failure risk.',
    reference: 'Paley D. Principles of Deformity Correction, 2002; Dejour H, Bonnin M. JBJS Br. 1994;76(5):745–749; Webb JM et al. AJSM. 2013.'
  },
  knee_pdfa: {
    subtitle: 'Anatomic posterior distal femoral angle on profile (Lateral)',
    projection: 'True lateral distal femur / knee radiograph with superimposed posterior condyles.',
    considerations: [
      'P1–P2 define the anatomic axis of the distal femoral shaft; P3–P4 connect the anterior and posterior condylar/physeal junctions.',
      'Essential for detecting flexion (procurvatum) or recurvatum malunion after supracondylar femur fractures.'
    ],
    normalRange: '79° to 87° (ideal 83°). <79° indicates flexion deformity (procurvatum); >87° indicates distal femoral recurvatum.',
    reference: 'Paley D. Principles of Deformity Correction. Springer, 2002.'
  },
  knee_insall_salvati: {
    subtitle: 'Insall–Salvati ratio — patellar height (Lateral)',
    projection: 'Lateral knee radiograph at 30° of flexion (tensions the patellar tendon without shortening it).',
    considerations: [
      'Measure maximum patellar diagonal length (superior to inferior pole) and tendon length from inferior pole to the superior notch of the tibial tubercle.',
      'In patellae with a long inferior nose, after tibial tubercle osteotomy, or in TKA, complement with Caton–Deschamps.'
    ],
    normalRange: '0.80 to 1.20 (ideal 1.00). >1.20 indicates patella alta (patellofemoral instability); <0.80 indicates patella baja.',
    reference: 'Insall J, Salvati E. Radiology. 1971;101(1):101–104.'
  },
  knee_caton_deschamps: {
    subtitle: 'Caton–Deschamps index — tubercle-independent patellar height (Lateral)',
    projection: 'Lateral knee radiograph at 30° of flexion.',
    considerations: [
      'Uses the posterior patellar articular surface length (AS–AI) and its distance to the anterosuperior corner of the tibial plateau (AI–TP).',
      'Preferred method in total knee arthroplasty (TKA), high tibial osteotomy (HTO), and post-tibial tubercle transfer.'
    ],
    normalRange: '0.60 to 1.20 (ideal 0.80–1.00). <0.60 indicates patella baja (or joint line elevation in TKA); >1.20 indicates patella alta.',
    reference: 'Caton J, Deschamps G, Chambat P, Lerat JL, Dejour H. Rev Chir Orthop Reparatrice Appar Mot. 1982;68(5):317–325.'
  },
  knee_sulcus_angle: {
    subtitle: 'Trochlear sulcus angle on axial view (Merchant)',
    projection: 'Axial patellar radiograph (Merchant at 45° flexion or Laurin at 20°–30°).',
    considerations: [
      'Evaluates trochlear depth and morphology of the distal femur.',
      'A flattened sulcus (>145°) frequently accompanies a crossing sign on true lateral views (Dejour trochlear dysplasia).'
    ],
    normalRange: '130° to 142° (mean 138° ± 6°). Values >145° indicate trochlear dysplasia with higher risk of patellar dislocation.',
    reference: 'Merchant AC, Mercer RL, Jacobsen RH, Cool CR. JBJS Am. 1974;56(7):1391–1396; Dejour H et al. KSSTA. 1994.'
  },
  knee_congruence_angle: {
    subtitle: 'Merchant patellofemoral congruence angle (Axial)',
    projection: 'Merchant axial patellar view (knee flexed 45°, beam angled 30° caudad).',
    considerations: [
      'The algorithm automatically computes the trochlear sulcus bisector and assigns negative (−) to medial and positive (+) to lateral for both knees.',
      'Always mark the LATERAL condyle (CL) first, then the Sulcus, then the MEDIAL condyle (CM), and finally the Patellar median ridge.'
    ],
    normalRange: '−6° ± 11° (normal ≤ +16°). Values > +16° indicate lateral patellar subluxation.',
    reference: 'Merchant AC, Mercer RL, Jacobsen RH, Cool CR. JBJS Am. 1974;56(7):1391–1396.'
  },
  knee_plateau_depression: {
    subtitle: 'Tibial plateau articular depression — Schatzker (AP — mm)',
    projection: 'AP knee radiograph (or 10° caudal tibial plateau view) calibrated in millimeters.',
    considerations: [
      'Mark B1–B2 along the intact plateau to reconstruct the native joint level, then mark the deepest point of the depressed articular fragment.',
      'In comminuted fractures (Schatzker II–VI), coronal and sagittal CT reconstructions better quantify maximum depression and condylar widening.'
    ],
    normalRange: '< 2.0–3.0 mm congruent. Depression ≥3–5 mm (especially with varus/valgus instability) typically indicates elevation, grafting, and fixation.',
    reference: 'Schatzker J, McBroom R, Bruce D. Clin Orthop Relat Res. 1979;(138):94–104; Honkonen SE. J Orthop Trauma. 1994;8(4):330–337.'
  },
  knee_joint_space: {
    subtitle: 'Minimum weight-bearing femorotibial joint space (AP / Rosenberg — mm)',
    projection: 'Standing weight-bearing AP knee radiograph (full extension or 45° flexion Rosenberg view), calibrated in millimeters.',
    considerations: [
      'Measure perpendicularly between the subchondral cortices of the femoral condyle and tibial plateau at the narrowest point.',
      'The 45° weight-bearing Rosenberg view is more sensitive for detecting posterocentral cartilage loss in both compartments.'
    ],
    normalRange: '4.0 to 6.5 mm (medial ~4–5 mm · lateral ~5–6 mm). <3.0 mm moderate narrowing; <2.0 mm severe joint space loss (advanced OA KL III–IV).',
    reference: 'Kellgren JH, Lawrence JS. Ann Rheum Dis. 1957;16(4):494–502; Ahlbäck S. Acta Radiol Diagn. 1968;277:7–72.'
  },

  /* ============================================================
     3. SHOULDER & PROXIMAL HUMERUS (12 MEASUREMENTS)
     ============================================================ */
  shoulder_nsa: {
    subtitle: 'Humeral neck–shaft angle in the coronal plane (AP)',
    projection: 'True AP shoulder radiograph (Grashey view) in neutral rotation.',
    considerations: [
      'Excessive internal rotation obscures the anatomic neck and mimics false varus.',
      'The anatomic neck connects the superior border (between head and greater tuberosity) to the inferior articular margin (medial calcar). For extreme collapse <90°, use Free Angle.'
    ],
    normalRange: '130° to 140° (ideal 135°). In proximal humerus fixation, NSA <120° markedly increases varus collapse and screw cut-out risk.',
    reference: 'Boileau P, Walch G. JBJS Br. 1997;79(5):857–865; Agudelo J et al. J Orthop Trauma. 2007;21(10):676–681.'
  },
  shoulder_csa: {
    subtitle: 'Critical Shoulder Angle on true AP view (Grashey)',
    projection: 'True AP shoulder radiograph (beam tangential to the glenoid) with exact overlap of anterior and posterior glenoid rims.',
    considerations: [
      'Scapular malrotation >20° invalidates CSA (anterior and posterior glenoid margins must overlap into a single line).',
      'Vertex at the inferior glenoid rim (GI), toward the superior rim (GS) and the inferolateral edge of the acromion (Acr.).'
    ],
    normalRange: '30° to 35° (ideal 33°). >35° is associated with rotator cuff tears; <30° is associated with concentric glenohumeral osteoarthritis.',
    reference: 'Moor BK, Bouaicha S, Rothenfluh DA, Sukthankar A, Gerber C. Bone Joint J. 2013;95-B(7):935–941.'
  },
  shoulder_ahd: {
    subtitle: 'Acromiohumeral distance / subacromial space (AP — calibrated)',
    projection: 'Upright AP shoulder radiograph with the arm relaxed in neutral rotation (calibrated in mm).',
    considerations: [
      'Measure the shortest vertical distance between the sclerotic undersurface of the acromion and the superior contour of the humeral head.',
      'Caudal beam tilt (10°–20°) or supine positioning can artificially narrow the measured space.'
    ],
    normalRange: '7.0 to 14.0 mm (mean 10 mm). <7 mm (<6 mm in Hamada) suggests superior humeral head migration and high probability of massive cuff tear.',
    reference: 'Weiner DS, Macnab I. JBJS Br. 1970;52(3):524–527; Saupe N et al. Radiology. 2006;238(2):614–621.'
  },
  shoulder_acromion_index: {
    subtitle: 'Nyffeler Acromion Index (GA / GH ratio)',
    projection: 'True AP shoulder radiograph with the arm in neutral or slight external rotation.',
    considerations: [
      'As a ratio of two distances perpendicular to the glenoid plane (GA/GH), it is independent of magnification and requires no calibration.',
      'Ensure a cleanly profiled glenoid so the reference plane is accurate.'
    ],
    normalRange: '0.60 to 0.73 (mean ~0.64). Values >0.73 indicate large lateral acromial extension associated with rotator cuff tears.',
    reference: 'Nyffeler RW, Werner CML, Sukthankar A, Schmid MR, Gerber C. JBJS Am. 2006;88(4):800–805.'
  },
  shoulder_beta_angle: {
    subtitle: 'Maurer β Angle — global glenoid inclination (True AP)',
    projection: 'True AP shoulder radiograph clearly depicting the floor of the supraspinatus fossa.',
    considerations: [
      'The supraspinatus fossa floor provides a reproducible landmark independent of trunk or scapular tilt.',
      'Displays both the β angle and global glenoid inclination (90° − β). For reverse arthroplasty baseplate planning, complement with the Boileau RSA Angle.'
    ],
    normalRange: '75° to 85° (mean 79.6° ± 3.9°). β <75° indicates excessive superior glenoid inclination.',
    reference: 'Maurer A, Fucentese SF, Pfirrmann CWA, Wirth SH, Djahangiri A, Jost B, Gerber C. J Shoulder Elbow Surg. 2012;21(8):1096–1103.'
  },
  shoulder_rsa_angle: {
    subtitle: 'Boileau RSA Angle — inferior glenoid inclination (True AP)',
    projection: 'True AP shoulder radiograph (Grashey) or coronal CT slice in the scapular plane.',
    considerations: [
      'Unlike the global β angle, it specifically measures inclination of the inferior glenoid (between the supraspinatus floor intersection GM and inferior rim GI), where the baseplate sits.',
      'Guides the correction angle needed (eccentric reaming, BIO-RSA graft, or augmented baseplate) to prevent superior tilt and scapular notching.'
    ],
    normalRange: 'Native normal: ~10°–22° (mean ~16°–20°). Surgical goal in reverse arthroplasty (RSA): 0° (or slight inferior tilt).',
    reference: 'Boileau P, Gauci MO, Wagner ER, Clowez G, Chaoui J, Chelli M, Walch G. J Shoulder Elbow Surg. 2019;28(11):2139–2147.'
  },
  shoulder_hertel_calcar: {
    subtitle: 'Medial metaphyseal calcar extension — ischemia predictor (Hertel, mm)',
    projection: 'AP shoulder radiograph in proximal humerus fracture (calibrated in mm; ideally confirmed on CT).',
    considerations: [
      'Measure the length of the posteromedial metaphyseal spike remaining attached to the humeral head from the articular margin / anatomic neck.',
      'A calcar <8 mm combined with medial hinge disruption >2 mm and an anatomic neck fracture carries a high predictive value for head ischemia.'
    ],
    normalRange: '≥ 8.0 mm: head perfusion likely preserved. <8.0 mm (especially <5 mm): positive Hertel criterion for high AVN risk.',
    reference: 'Hertel R, Hempfing A, Stiehler M, Leunig M. J Shoulder Elbow Surg. 2004;13(4):427–433.'
  },
  shoulder_ccd: {
    subtitle: 'Coracoclavicular distance in AC joint separation (AP — mm)',
    projection: 'Bilateral AP Zanca view (10°–15° cephalic tilt) of both AC joints, calibrated in millimeters.',
    considerations: [
      'Always measure between the superior cortex of the coracoid process and the inferior cortex of the clavicle directly above it.',
      'The most reliable diagnostic criterion is the percentage increase compared with the contralateral uninjured shoulder (Rockwood).'
    ],
    normalRange: '11 to 13 mm (range 10–13 mm). A 25%–100% increase suggests Rockwood III; >100% suggests Rockwood V.',
    reference: 'Rockwood CA Jr. Fractures in Adults, 1984; Bearden JM, Hughston JC, Whatley GS. Am J Sports Med. 1973;1(4):5–17.'
  },
  shoulder_acjs: {
    subtitle: 'Acromioclavicular joint space on AP / Zanca view (mm)',
    projection: 'Zanca view (10°–15° cephalic tilt, reduced kV) or AP shoulder radiograph calibrated in millimeters.',
    considerations: [
      'The Zanca view clears the scapular spine and cleanly profiles the distal clavicle and acromial articular facets.',
      'Combine with CCD and contralateral comparison when evaluating Rockwood II injury or distal clavicle osteolysis.'
    ],
    normalRange: '1.0 to 4.0 mm in adults (mean 2.5–3.0 mm; narrows with age). >5–7 mm suggests AC diastasis or distal osteolysis.',
    reference: 'Petersson CJ, Redlund-Johnell I. Acta Orthop Scand. 1983;54(3):431–433; Zanca P. AJR. 1971;112(3):493–506.'
  },
  shoulder_ghjs: {
    subtitle: 'Glenohumeral joint space on true AP / Grashey view (mm)',
    projection: 'True AP shoulder radiograph (Grashey) tangential to the glenoid, calibrated in millimeters.',
    considerations: [
      'On a standard non-Grashey AP view, the humeral head overlaps the glenoid and produces false joint-space narrowing.',
      'Measure at the narrowest point between the subchondral glenoid cortex and the humeral head.'
    ],
    normalRange: '4.0 to 5.5 mm (ideal 4.5 mm). <2.0 mm indicates severe joint space narrowing (advanced glenohumeral OA).',
    reference: 'Petersson CJ, Redlund-Johnell I. Acta Orthop Scand. 1983;54(2):274–276; Samilson RL, Prieto V. JBJS Am. 1983;65(4):456–460.'
  },
  shoulder_gt_hh: {
    subtitle: 'Vertical height between humeral head and greater tuberosity (AP — mm)',
    projection: 'AP shoulder radiograph in neutral/external rotation (calibrated in mm).',
    considerations: [
      'Trace the humeral shaft axis (D1–D2) first to project both landmarks vertically.',
      'Essential for post-reduction assessment of greater tuberosity fractures and locking plate fixation to avoid subacromial impingement.'
    ],
    normalRange: '+5.0 to +10.0 mm above the greater tuberosity (ideal +8 mm). Superior tuberosity displacement ≥5 mm causes impingement and abduction deficit.',
    reference: 'Iannotti JP et al. JBJS Am. 1992;74(4):491–500; Bono CM et al. JBJS Am. 2001;83(7):1056–1062.'
  },
  shoulder_head_diameter: {
    subtitle: 'Superoinferior humeral head articular diameter — prosthetic sizing (AP — mm)',
    projection: 'True AP shoulder radiograph in neutral/external rotation calibrated in millimeters.',
    considerations: [
      'Mark the superior and inferior articular borders of the anatomic neck; a guide circle checks sphericity and estimates radius.',
      'In comminuted 4-part fractures, measure the healthy contralateral humeral head to size hemi- or anatomic arthroplasty.'
    ],
    normalRange: '40.0 to 54.0 mm in adults (mean 46 mm; women ~43 mm, men ~49 mm).',
    reference: 'Iannotti JP, Gabriel JP, Schneck SL, Evans BG, Misra S. JBJS Am. 1992;74(4):491–500; Boileau P, Walch G. JBJS Br. 1997.'
  },

  /* ============================================================
     4. DISTAL HUMERUS & ELBOW (13 MEASUREMENTS)
     ============================================================ */
  elbow_baumann: {
    subtitle: 'Baumann angle — coronal alignment of the distal humerus (AP)',
    projection: 'True AP distal humerus radiograph (elbow extended as tolerated; in pediatrics, cassette parallel to the distal humerus).',
    considerations: [
      'Elbow flexion or humeral rotation >20° distorts Baumann angle.',
      'Because inter-individual variation is wide, the gold standard is comparison with the contralateral uninjured elbow (difference ≤5°).'
    ],
    normalRange: '64° to 81° (mean 72°). >81° indicates cubitus varus; <64° indicates cubitus valgus.',
    reference: 'Baumann E. Beitr Klin Chir. 1929;146:1–50; Williamson DM et al. J Pediatr Orthop. 1992;12(5):636–639; Silva M et al. J Pediatr Orthop. 2010.'
  },
  elbow_carrying_angle: {
    subtitle: 'Carrying / humeroulnar angle in full extension (AP)',
    projection: 'AP elbow radiograph in full extension and forearm supination.',
    considerations: [
      'Valid only with the elbow fully extended; flexion masks physiologic valgus.',
      'Typically slightly greater in females (13°–15°) than in males (10°–12°).'
    ],
    normalRange: '5° to 15° of physiologic valgus (mean ~11°–13°).',
    reference: 'Beals RK. Clin Orthop Relat Res. 1976;(119):194–196; Goldfarb CA et al. JBJS Am. 2012;94(11):e74.'
  },
  elbow_articular_angle: {
    subtitle: 'Adult distal humeral articular angle (AP)',
    projection: 'True AP adult elbow radiograph (epicondyles parallel to the detector).',
    considerations: [
      'Draws the distal tangent across trochlea (medial) and capitellum (lateral) relative to the humeral shaft axis.',
      'Useful reference when reconstructing medial and lateral columns in AO 13-C distal humerus fractures.'
    ],
    normalRange: '82° to 85° (range 81°–86°; physiologic articular valgus ~5°–8°).',
    reference: 'Goldfarb CA, Patterson JMM, Sutter M et al. JBJS Am. 2012;94(11):e74; Morrey BF. The Elbow and Its Disorders, 4th ed.'
  },
  elbow_shaft_condylar: {
    subtitle: 'Humeral shaft–condylar angle / anterior tilt (Lateral)',
    projection: 'True lateral elbow radiograph at 90° flexion (clean hourglass / teardrop figure).',
    considerations: [
      'P1–P2 follow the distal humeral shaft axis; C1–C2 follow the major axis of the lateral condyle anteriorly and distally.',
      'Loss of anterior tilt directly restricts maximal elbow flexion.'
    ],
    normalRange: '30° to 40° of anterior tilt (ideal 35°).',
    reference: 'Skaggs DL, Flynn JM. Rockwood and Wilkins Fractures in Children; Morrey BF. The Elbow and Its Disorders.'
  },
  elbow_lcha: {
    subtitle: 'Lateral capitellohumeral angle — pediatric sagittal check (Shank, Lateral)',
    projection: 'True lateral elbow radiograph at 90° flexion with clean superimposition of the distal humeral palette.',
    considerations: [
      'Sagittal counterpart to Baumann angle in pediatric supracondylar fractures; uses the anterior humeral cortex (CA1–CA2) and capitellar physis (FP1–FP2).',
      'Quantifies residual extension or hyperflexion angulation after closed reduction and pinning.'
    ],
    normalRange: '45° to 57° (mean 51° ± 6°). <45° indicates residual extension; >57° indicates flexion angulation.',
    reference: 'Shank CF, Wiater BP, Pace JL et al. J Pediatr Orthop. 2011;31(3):266–271.'
  },
  elbow_ahl: {
    subtitle: 'Anterior humeral line and capitellar intersection (Lateral)',
    projection: 'True lateral elbow radiograph (90° flexion).',
    considerations: [
      'CA1–CA2 must lie strictly along the intact anterior cortex of the distal humerus (not the central canal).',
      'In children under 4 years old, the capitellar ossification center is small and the AHL may physiologically intersect its anterior third.'
    ],
    normalRange: 'Should intersect the middle third of the capitellum (33%–67%). Passing anteriorly (<0%) confirms posterior extension displacement.',
    reference: 'Rogers LF et al. Radiology. 1978;128(1):145–150; Herman MJ et al. JBJS Am. 2009;91(7):1722–1727.'
  },
  elbow_rcl: {
    subtitle: 'Radiocapitellar line & RCR ratio (rule out dislocation / Monteggia)',
    projection: 'Valid on EVERY elbow projection (AP, Lateral, and obliques).',
    considerations: [
      'The radial axis (R1–R2) must follow the radial neck and proximal shaft (not just a fractured head).',
      'Mandatory in every ulnar fracture or plastic bowing deformity so a Monteggia lesion is never missed.'
    ],
    normalRange: 'Must bisect the center of the capitellum (RCR ≤15% of diameter). RCR ≥50% indicates radial head dislocation.',
    reference: 'Storen G. Acta Chir Scand. 1959;116:144–147; Rouleau DM et al. J Am Acad Orthop Surg. 2014;22(10):615–624.'
  },
  elbow_puda: {
    subtitle: 'Proximal ulna dorsal angulation — PUDA (Lateral)',
    projection: 'True lateral elbow and proximal forearm radiograph.',
    considerations: [
      'The anatomic apex of this dorsal bow typically sits 4.5–5 cm distal to the olecranon tip.',
      'Ignoring PUDA when fixing proximal ulnar fractures with a straight plate can drive anterior radial head subluxation.'
    ],
    normalRange: '0° to 14° (mean 5.7°; very high side-to-side symmetry).',
    reference: 'Rouleau DM, Faber KJ, Athwal GS. J Shoulder Elbow Surg. 2010;19(1):26–30.'
  },
  elbow_puva: {
    subtitle: 'Proximal ulna varus angulation — PUVA (AP)',
    projection: 'True AP elbow and proximal forearm radiograph in supination.',
    considerations: [
      'The apex of this physiologic varus bow is usually located ~7–8 cm distal to the olecranon tip.',
      'Coronal companion to PUDA: straightening this bow with a flat plate can lateralize the radial head in Monteggia injuries.'
    ],
    normalRange: '11° to 20° (mean ~14°–17.5°). Always compare with the contralateral healthy forearm when unsure.',
    reference: 'Grechenig W et al. JBJS Br. 2007;89(6):836–838; Rouleau DM, Faber KJ, Athwal GS. J Shoulder Elbow Surg. 2010;19(1):26–30.'
  },
  elbow_radial_neck: {
    subtitle: 'Radial head and neck angulation — Judet classification (AP / Lat)',
    projection: 'AP, Lateral, and oblique radial head views (record the maximum angulation observed).',
    considerations: [
      'Measures the tilt of the radial head articular surface (B1–B2) relative to a perpendicular to the proximal radial shaft axis (R1–R2).',
      'Always evaluate radial translation and clinical pronosupination alongside the Judet angle.'
    ],
    normalRange: 'Physiologic ≤15° · Judet II: <30° · Judet III: 30°–60° (closed reduction / Metaizeau) · Judet IV: >60° (operative).',
    reference: 'Judet J, Judet R, Lefranc J. Presse Med. 1962;70:2685; O’Brien PI. JBJS Am. 1965; Metaizeau JP et al. J Pediatr Orthop. 1993.'
  },
  elbow_coronoid_pct: {
    subtitle: 'Coronoid fracture height percentage — Regan–Morrey (Lateral)',
    projection: 'True lateral elbow radiograph (no calibration required; supplement with 3D CT for O’Driscoll classification in complex fractures).',
    considerations: [
      'Mark the coronoid base (anterior cortical junction), the fracture line level (Fx), and the projected anatomic tip.',
      'In terrible triad injuries, even Type I–II fractures may require capsular repair or fixation if instability persists.'
    ],
    normalRange: 'Regan–Morrey Type I: ≤10% · Type II: 11%–50% · Type III: >50% (severe instability, internal fixation indicated).',
    reference: 'Regan W, Morrey BF. JBJS Am. 1989;71(9):1348–1354; O’Driscoll SW et al. Instr Course Lect. 2003;52:113–134.'
  },
  elbow_uhjs_drop: {
    subtitle: 'Ulnohumeral joint space / Drop Sign (Lateral — mm)',
    projection: 'Post-reduction true lateral elbow radiograph at 90° flexion (calibrated in mm).',
    considerations: [
      'Measure the vertical gap between the subchondral arc of the trochlea and the greater sigmoid notch of the ulna.',
      'A persistent drop sign after closed reduction usually reflects ligamentous insufficiency or intra-articular interposition.'
    ],
    normalRange: '≤ 3.0 mm congruent · ≥4.0 mm represents a positive Drop Sign (residual ulnohumeral subluxation / instability).',
    reference: 'Coonrad RW, Roush TF, Major NM, Basamania CJ. JBJS Am. 2005;87(12):2679–2684.'
  },
  elbow_radial_head_dia: {
    subtitle: 'Transverse radial head diameter — prosthetic sizing (AP — mm)',
    projection: 'AP elbow radiograph calibrated in millimeters (compare with contralateral healthy elbow in comminuted Mason III/IV fractures).',
    considerations: [
      'Measure from medial to lateral cortex at the widest portion of the radial head.',
      'Avoid oversizing ("overstuffing"), which widens the lateral ulnohumeral space and accelerates capitellar wear.'
    ],
    normalRange: '18.0 to 26.0 mm in adults (mean ~22 mm).',
    reference: 'King GJW, Zarzour ZDS, Patterson SD, Johnson JA. JBJS Am. 2001;83(4):527–533; van Riet RP et al. JBJS Am. 2003;85(10):1961–1967.'
  },

  /* ============================================================
     5. HIP & PELVIS (16 MEASUREMENTS)
     ============================================================ */
  hip_nsa: {
    subtitle: 'Femoral neck–shaft angle in the coronal plane (AP)',
    projection: 'AP pelvis or hip radiograph with 15° internal rotation of both lower limbs (compensates for femoral anteversion).',
    considerations: [
      'External rotation of the limb (common in unpositioned fractures) produces a false increase in angle (apparent coxa valga).',
      'Always compare with the healthy contralateral hip when planning a sliding hip screw (DHS) or cephalomedullary nail.'
    ],
    normalRange: '120° to 135° in adults (mean 128°). <120° = coxa vara; >135° = coxa valga.',
    reference: 'Hoaglund FT, Low WD. Clin Orthop Relat Res. 1980;(152):10–16; Paley D. Principles of Deformity Correction, 2002.'
  },
  hip_lcea: {
    subtitle: 'Corrected Wiberg Lateral Center–Edge Angle (AP pelvis)',
    projection: 'Well-centered standing or supine AP pelvis radiograph (symphysis aligned with sacrococcyx, symmetric obturator foramina).',
    considerations: [
      'Marking both teardrops (LC→LI) allows the algorithm to automatically correct pelvic obliquity on the radiograph.',
      'Place BA at the lateral edge of the sclerotic sourcil for the functional LCEA, avoiding marginal osteophytes.'
    ],
    normalRange: '25° to 40° (ideal 32°). <20° = acetabular dysplasia; 20°–25° = borderline; >40° = overcoverage / pincer.',
    reference: 'Wiberg G. Acta Chir Scand. 1939;83(Suppl 58):1–135; Tannast M et al. Clin Orthop Relat Res. 2015;473(4):1234–1246.'
  },
  hip_tonnis: {
    subtitle: 'Tönnis angle — acetabular roof inclination (AP pelvis)',
    projection: 'Centered AP pelvis radiograph without pelvic rotation.',
    considerations: [
      'L1–L2 correct horizontal pelvic tilt; BM is the medial edge of the weight-bearing sourcil and BL is its lateral edge.',
      'In infants with an open triradiate cartilage, this corresponds to the Hilgenreiner Acetabular Index (<30° newborn, <25° at 1 yr, <20° >2 yr).'
    ],
    normalRange: '0° to 10° in adults (ideal 5°). >10° indicates dysplastic sloping roof; <0° suggests pincer-type impingement.',
    reference: 'Tönnis D. Congenital Dysplasia and Dislocation of the Hip, 1987; Clohisy JC et al. JBJS Am. 2008;90(Suppl 4):47–66.'
  },
  hip_sharp_angle: {
    subtitle: 'Sharp global acetabular angle (AP pelvis)',
    projection: 'Well-centered AP pelvis radiograph showing both inferior teardrops and the superolateral acetabular rim.',
    considerations: [
      'Unlike the Tönnis angle, it uses the inferior teardrop (LI) as the vertex, remaining reproducible even when osteoarthritis obscures the sourcil.',
      'Following LC → LI → BL guarantees accurate calculation for either right or left hips.'
    ],
    normalRange: '33° to 38° normal · 39°–42° borderline · >42° global acetabular dysplasia.',
    reference: 'Sharp IK. JBJS Br. 1961;43-B(2):268–272; Tannast M et al. Clin Orthop Relat Res. 2015;473(4):1234–1246.'
  },
  hip_tad: {
    subtitle: 'Baumgaertner Tip–Apex Distance in cephalic fixation (mm)',
    projection: 'Calibrated AP and axial lateral hip radiographs (ideally calibrated directly from the known lag screw diameter on the same view).',
    considerations: [
      'The apex is where the longitudinal femoral neck axis intersects the subchondral bone of the femoral head.',
      'Each measurement reflects one view: sum TAD(AP) + TAD(Lateral) to obtain total TAD.'
    ],
    normalRange: 'Total TAD (AP + Lat) < 25 mm (≤12.5 mm per view; optimal ~15–20 mm). >25 mm significantly increases screw cut-out risk.',
    reference: 'Baumgaertner MR, Curtin SL, Lindskog DM, Keggi JM. JBJS Am. 1995;77(7):1058–1064; Kuzyk PRT et al. J Orthop Trauma. 2012.'
  },
  hip_pauwels: {
    subtitle: 'Pauwels angle — fracture verticality in femoral neck fractures (AP)',
    projection: 'AP pelvis radiograph with 15° internal rotation (or gentle traction view if the fracture line is overlapped).',
    considerations: [
      'Always measure relative to the true pelvic horizontal (teardrops or ischial tuberosities, H1–H2), not the screen edge.',
      'In Pauwels Type III fractures (>50°), high vertical shear favors fixed-angle fixation (DHS / FNS / medial buttress plate).'
    ],
    normalRange: 'Type I: <30° (stable compression) · Type II: 30°–50° (intermediate) · Type III: >50° (high shear / unstable).',
    reference: 'Pauwels F. Der Schenkelhalsbruch, 1935; Bartoníček J. J Orthop Trauma. 2001;15(5):358–360.'
  },
  hip_cup_inclination: {
    subtitle: 'Acetabular cup inclination / abduction — Lewinnek safe zone (AP pelvis)',
    projection: 'AP pelvis radiograph centered on the pubic symphysis (standing or standard post-op view).',
    considerations: [
      'Uses the interteardrop (or interischial) line L1–L2 to correct pelvic obliquity.',
      'Place CS and CI at the exact superior and inferior poles of the acetabular opening ellipse.'
    ],
    normalRange: 'Lewinnek safe zone: 30° to 50° (ideal 40°; Callanan strict zone: 30°–45°). >50° increases edge-loading wear and dislocation risk.',
    reference: 'Lewinnek GE et al. JBJS Am. 1978;60(2):217–220; Callanan MC et al. CORR. 2011;469(2):319–329.'
  },
  hip_femoral_offset: {
    subtitle: 'Femoral offset — abductor lever arm (AP — calibrated mm)',
    projection: 'AP pelvis radiograph with 15° internal rotation, calibrated in millimeters.',
    considerations: [
      'Femoral external rotation artificially foreshortens apparent offset by up to 20%–30%.',
      'During THA templating, measure the healthy contralateral side to replicate abductor tension and avoid instability or limp.'
    ],
    normalRange: '38.0 to 52.0 mm in adults (mean ~44 mm). THA target: restore within ±5 mm of the contralateral hip.',
    reference: 'Charles MN et al. JBJS Am. 2004;86(5):1078–1088; Lecerf G et al. Orthop Traumatol Surg Res. 2009;95(3):210–219.'
  },
  hip_acetabular_offset_cor: {
    subtitle: 'Horizontal acetabular offset & center of rotation height — COR (THA, mm)',
    projection: 'Centered AP pelvis radiograph calibrated in millimeters.',
    considerations: [
      'Simultaneously measures horizontal distance from the ipsilateral teardrop (LI) to the center of rotation (Acetabular Offset) and vertical height above the interteardrop line (COR Height).',
      'If reaming medializes the cup (smaller AO), compensate with a higher-offset stem to preserve global offset.'
    ],
    normalRange: 'Acetabular Offset: 28–40 mm (mean 34 mm) · COR Height: 12–24 mm. Aim for bilateral symmetry (±5 mm) in THA.',
    reference: 'Lecerf G et al. Orthop Traumatol Surg Res. 2009;95(3):210–219; Dastane M et al. CORR. 2011;469(2):429–436.'
  },
  hip_lld: {
    subtitle: 'Pelvic limb-length discrepancy (AP — calibrated mm)',
    projection: 'Symmetric AP pelvis radiograph with both limbs in equal abduction and neutral rotation (calibrated in mm).',
    considerations: [
      'Uses signed perpendicular projection to the interteardrop line, remaining accurate even with severe lesser trochanter migration (dislocation or Crowe III–IV).',
      'Asymmetric hip abduction/adduction skews lesser trochanter height; verify limb symmetry before measuring.'
    ],
    normalRange: 'Difference ≤ 10.0 mm is generally well tolerated (ideal THA target <5 mm).',
    reference: 'Woolson ST, Hartford JM, Sawyer A. J Arthroplasty. 1999;14(2):159–164; Meermans G et al. Bone Joint J. 2011;93-B(6):739–743.'
  },
  hip_dorr_ccr: {
    subtitle: 'Dorr Canal-to-Calcar Ratio — femoral morphology for stem choice (AP)',
    projection: 'AP hip and proximal femur radiograph (dimensionless endosteal ratio; no calibration required).',
    considerations: [
      'Mark A1–A2 across the inner cortices at the lesser trochanter level and B1–B2 at the isthmus (~10 cm distal to the lesser trochanter).',
      'Helps classify proximal femoral bone stock and guide uncemented vs. cemented stem fixation.'
    ],
    normalRange: 'Dorr A (<0.50, champagne flute): uncemented stem · Dorr B (0.50–0.75): intermediate · Dorr C (>0.75, stovepipe): favor cemented stem.',
    reference: 'Dorr LD, Faugere MC, Mackel AM, Gruen TA, Bognar B, Malluche HH. Bone. 1993;14(3):231–242.'
  },
  hip_alpha_angle: {
    subtitle: 'Nötzli Alpha Angle — CAM-type femoroacetabular impingement (Dunn / Axial)',
    projection: '45° or 90° Dunn view (or cross-table / frog-leg axial hip radiograph).',
    considerations: [
      'The guide circle centered on the femoral head (CF) with radius to the CAM point visually highlights where the head–neck junction exits sphericity.',
      'Combine with LCEA and Tönnis angle to distinguish isolated CAM from mixed-type FAI.'
    ],
    normalRange: '< 55° normal (optimal <50°) · 55°–59° borderline · ≥60° defines CAM-type morphology.',
    reference: 'Nötzli HP et al. JBJS Br. 2002;84(4):556–560; Agricola R et al. Am J Sports Med. 2014;42(4):798–806.'
  },
  hip_reimers_mp: {
    subtitle: 'Reimers Migration Percentage / lateral head extrusion (AP pelvis, %)',
    projection: 'Neutral AP pelvis radiograph with both lower limbs parallel (no calibration required).',
    considerations: [
      'Quantifies the horizontal percentage of the femoral head lying uncovered lateral to Perkins vertical line.',
      'Widely used for hip surveillance in cerebral palsy, developmental dysplasia (DDH), and adult femoral head extrusion.'
    ],
    normalRange: '< 25% normal (children <30%) · 25%–32% hip at risk · 33%–99% subluxation · ≥100% complete dislocation.',
    reference: 'Reimers J. Acta Orthop Scand Suppl. 1980;184:1–100; Heyman CH, Herndon CH. JBJS Am. 1950;32-A(4):767–778.'
  },
  hip_southwick_scfe: {
    subtitle: 'Southwick angle — slipped capital femoral epiphysis / SCFE (Frog-leg)',
    projection: 'Symmetric bilateral frog-leg lateral (Lauenstein) hip radiograph.',
    considerations: [
      'Measures the angle between the femoral shaft axis (D1–D2) and a line perpendicular to the epiphyseal base (E1–E2).',
      'In unilateral SCFE, subtract the unaffected hip angle to obtain true slip severity (in bilateral cases, subtract 12° as reference).'
    ],
    normalRange: '≤ 12° normal · Mild: <30° · Moderate: 30°–50° · Severe: >50°.',
    reference: 'Southwick WO. JBJS Am. 1967;49(5):807–835; Loder RT. J Am Acad Orthop Surg. 1998;6(3):153–161.'
  },
  hip_symphysis_diastasis: {
    subtitle: 'Pubic symphysis diastasis in pelvic trauma — Young–Burgess (AP pelvis, mm)',
    projection: 'Trauma AP pelvis radiograph (without tight pelvic binder if assessing baseline instability), calibrated in millimeters.',
    considerations: [
      'Remember that a properly applied pelvic binder or sheet can temporarily close an "open-book" injury (APC-II/III).',
      'Always correlate with sacroiliac joints on Inlet/Outlet radiographs and pelvic CT.'
    ],
    normalRange: '≤ 5.0 mm normal · 10–25 mm: APC-I (posterior ligaments intact) · >25 mm: APC-II / III ("open book", operative).',
    reference: 'Burgess AR, Eastridge BJ, Young JW et al. J Trauma. 1990;30(7):848–856; Tile M. Fractures of the Pelvis and Acetabulum.'
  },
  hip_joint_space: {
    subtitle: 'Minimum weight-bearing hip joint space (AP pelvis — mm)',
    projection: 'Standing weight-bearing AP pelvis radiograph calibrated in millimeters.',
    considerations: [
      'Measure at the narrowest point of the superolateral weight-bearing zone (or axial/medial if medial migration is present).',
      'Weight-bearing views reveal true cartilage loss more reliably than supine films.'
    ],
    normalRange: '3.0 to 5.5 mm (ideal 4.0 mm). <2.5 mm moderate narrowing; ≤2.0 mm indicates severe joint space loss (advanced OA Tönnis 2–3).',
    reference: 'Lanyon P, Muir K, Doherty S, Doherty M. Ann Rheum Dis. 2003;62(1):77–81; Tönnis D. 1987.'
  },

  /* ============================================================
     6. LONG BONE DIAPHYSIS (11 MEASUREMENTS)
     ============================================================ */
  diaph_angulation: {
    subtitle: 'Angulation between proximal and distal axes in diaphyseal fractures',
    projection: 'Orthogonal AP and Lateral radiographs including both adjacent joints (proximal and distal).',
    considerations: [
      'Place points along the center of each fragment’s medullary canal as far apart as possible to minimize tracing error.',
      'True maximum 3D deformity typically lies in an oblique plane between AP and Lateral.'
    ],
    normalRange: 'General tolerances: Tibia ≤5° coronal / ≤10° sagittal; Femur ≤5°–10°; Forearm ≤10°; Humerus up to 20° ant. / 30° varus (functional).',
    reference: 'Klenerman L. JBJS Br. 1966; Sarmiento A et al. JBJS Am. 1995; Paley D. 2002; AO Principles of Fracture Management, 3rd ed.'
  },
  diaph_translation: {
    subtitle: 'Percentage cortical translation and residual bone contact (%)',
    projection: 'AP and Lateral diaphyseal radiographs (no calibration needed for percentages).',
    considerations: [
      'C1–C2 measure 100% of intact cortical width; T1–T2 measure displacement between the same cortex at the same axial level (medial-to-medial or lateral-to-lateral).',
      'Always evaluate in both orthogonal views to confirm actual cortical contact.'
    ],
    normalRange: '≤ 50% translation (≥50% cortical contact). ≥100% indicates complete loss of contact (bayonet apposition).',
    reference: 'Court-Brown CM et al. Rockwood and Green’s Fractures in Adults; Sarmiento A et al. JBJS Am. 1995.'
  },
  diaph_shortening: {
    subtitle: 'Signed axial shortening / override or distraction (mm)',
    projection: 'AP or Lateral radiograph calibrated in millimeters.',
    considerations: [
      'Projects FP and FD with sign onto the diaphyseal axis (E1→E2): positive (+) indicates override/shortening and negative (−) indicates longitudinal distraction.',
      'In highly comminuted fractures, comparing total length against the healthy contralateral bone is preferable.'
    ],
    normalRange: 'Shortening ≤10 mm in adult femur and tibia (up to 20–30 mm in humerus) · Fracture gap distraction ≤2 mm.',
    reference: 'Winquist RA, Hansen ST Jr. JBJS Am. 1984; Sarmiento A et al. Clin Orthop Relat Res. 1995.'
  },
  diaph_canal_width: {
    subtitle: 'Minimum medullary canal diameter / isthmus for adult IM nail & TEN (mm)',
    projection: 'Calibrated full-length AP and Lateral radiographs (measure both views and use the narrower diameter).',
    considerations: [
      'Measure inner cortex to inner cortex (endosteum to endosteum) at the narrowest point of the isthmus.',
      'Automatically estimates both rigid adult nail sizing (reamed/unreamed) and the 40%-per-nail rule for pediatric elastic nailing (TEN/ESIN).'
    ],
    normalRange: 'Adult: ~1 mm smaller than isthmus (unreamed) / ream 1–1.5 mm over chosen nail · Pediatric TEN: ~40% of isthmus per nail.',
    reference: 'Browner BD et al. Skeletal Trauma; AO Principles of Fracture Management, 3rd ed.; Lascombes P et al. J Pediatr Orthop. 2006.'
  },
  diaph_implant_length: {
    subtitle: 'Estimated working length for IM nail or bridge plate (mm)',
    projection: 'Calibrated radiograph capturing the full bone segment (or contralateral intact bone when severely shortened).',
    considerations: [
      'For femoral/tibial nails, measure from the anatomic entry point to 1–2 cm proximal to the distal articular surface (physeal scar).',
      'For AO bridge plates, verify the Plate Span Ratio (2–3× the comminuted zone).'
    ],
    normalRange: 'Estimates the nearest commercial length (10 mm increments); always confirm intraoperatively with a ruler or guide wire.',
    reference: 'Gautier E, Sommer C. Injury. 2003;34(Suppl 2):B63–B76; AO Principles of Fracture Management, 3rd ed.'
  },
  diaph_gap: {
    subtitle: 'Interfragmentary diastasis or fracture gap (mm)',
    projection: 'Calibrated AP and Lateral radiographs in millimeters.',
    considerations: [
      'Measure at the point of greatest cortical separation between main fragments.',
      'In simple transverse fractures treated with rigid fixation, an uncompressed gap causes excessive strain and delayed union.'
    ],
    normalRange: '≤ 2.0 mm in simple anatomic reduction. Gaps >3–5 mm increase nonunion risk.',
    reference: 'Perren SM. JBJS Br. 2002;84(8):1093–1110; Claes LE et al. Clin Orthop Relat Res. 1998.'
  },
  diaph_plate_span_ratio: {
    subtitle: 'Plate Span Ratio (PSR) — plate length vs. fracture zone length (AO)',
    projection: 'Preoperative or postoperative AP/Lateral radiograph (no calibration required).',
    considerations: [
      'Quantifies the Gautier & Sommer biomechanical rule for bridge / MIPO plating by dividing total plate length by fracture zone length.',
      'An overly short plate concentrates stress across too few screws and elevates implant fatigue failure risk.'
    ],
    normalRange: 'Comminuted fractures: ≥2–3× · Simple fractures: ≥8–10× (PSR <2× is biomechanically insufficient).',
    reference: 'Gautier E, Sommer C. Injury. 2003;34(Suppl 2):B63–B76; Stoffel K et al. Injury. 2003.'
  },
  diaph_cortical_index: {
    subtitle: 'Diaphyseal Cortical Thickness Index — CTI (bone quality)',
    projection: 'AP diaphyseal radiograph (proximal/mid humerus, femur, or tibia); no calibration required (adds combined mm thickness if calibrated).',
    considerations: [
      'Computes (Outer Diameter − Endosteal Diameter) / Outer Diameter at the same perpendicular level.',
      'Helps anticipate local osteoporosis when choosing between standard fixation, locking screws (LCP), or augmentation.'
    ],
    normalRange: '≥ 0.45 good cortical stock · 0.40–0.44 borderline · <0.40 cortical thinning / marked osteopenia.',
    reference: 'Barnett E, Nordin BEC. Clin Radiol. 1960;11:166–174; Tingart MJ et al. JBJS Br. 2003;85(4):611–617.'
  },
  diaph_radial_bow: {
    subtitle: 'Maximum radial bow — magnitude (mm) & location (%) on AP forearm',
    projection: 'True supinated AP full-length forearm radiograph (including elbow and wrist), calibrated in millimeters.',
    considerations: [
      'Draw the baseline from the bicipital tuberosity (Tub.) to the ulnar border of the distal radius (RD), then mark the apex of maximum bow along the medial/interosseous cortex.',
      'Loss of radial bow >1.5–2 mm or longitudinal shift vs. the healthy forearm significantly impairs pronosupination and grip strength.'
    ],
    normalRange: 'Normal magnitude: 12 to 18 mm (mean ~15 mm) located at 55%–65% (mean ~60%) of radial length.',
    reference: 'Schemitsch EH, Richards RR. JBJS Am. 1992;74(7):1068–1078.'
  },
  diaph_anterior_bow: {
    subtitle: 'Femoral anterior bow / Radius of Curvature — ROC (Lateral — cm)',
    projection: 'Full-length lateral femur radiograph calibrated in millimeters.',
    considerations: [
      'Computes Radius of Curvature (ROC in cm), arc angle, and sagittal sagitta from 3 medullary canal center points (proximal, apex, distal).',
      'Crucial before long femoral or cephalomedullary nailing: a pronounced bow (ROC <95–100 cm) with a straighter nail risks distal anterior cortical impingement or perforation.'
    ],
    normalRange: 'Normal adult ROC: ~100 to 150 cm (mean ~120 cm). ROC <90–100 cm indicates pronounced anterior bowing.',
    reference: 'Egol KA, Chang EY, Cvitkovic J, Kummer FJ, Koval KJ. J Orthop Trauma. 2004;18(7):410–415.'
  },
  diaph_canal_fill: {
    subtitle: 'Intramedullary canal fill percentage — Nail / Isthmus (%)',
    projection: 'AP or Lateral radiograph centered on the diaphyseal isthmus (no calibration required).',
    considerations: [
      'Divides nail diameter (Cl1–Cl2) by endosteal isthmus diameter (CM1–CM2) at the same level.',
      'Audits isthmic fit for rigid adult nails or verifies the 40%-per-nail rule in pediatric elastic nailing (TEN).'
    ],
    normalRange: 'Rigid adult nail: ~75%–95% · Pediatric elastic nail TEN: ~40% per nail (~80% combined). >98% risks hoop stress fracture / incarceration.',
    reference: 'Lascombes P, Haumont T, Journeau P. J Pediatr Orthop. 2006;26(6):827–834; Millar MJ et al. Injury. 2018.'
  },

  /* ============================================================
     7. ANKLE & FOOT (16 MEASUREMENTS)
     ============================================================ */
  ankle_ldta: {
    subtitle: 'Lateral distal tibial angle in the coronal plane (AP — Paley)',
    projection: 'Weight-bearing AP ankle/tibia radiograph including at least the distal half of the tibia.',
    considerations: [
      'Trace T1–T2 along the central tibial shaft axis and the joint line across the tibial plafond (excluding the medial malleolar curve).',
      'Key parameter to quantify varus/valgus malunion and plan supramalleolar osteotomies.'
    ],
    normalRange: '86° to 92° (ideal 89°). >92° indicates distal tibial varus; <86° indicates distal tibial valgus.',
    reference: 'Paley D. Principles of Deformity Correction. Springer, 2002; Knupp M et al. Foot Ankle Int. 2011.'
  },
  ankle_adta: {
    subtitle: 'Anterior distal tibial angle in the sagittal plane (Lateral — Paley)',
    projection: 'Weight-bearing true lateral ankle radiograph (superimposed medial and lateral talar dome edges).',
    considerations: [
      'The tibial plafond physiologically tilts slightly anteriorly (ADTA ~80°).',
      'Increased ADTA (>82°, recurvatum) limits plantarflexion; <78° (procurvatum) causes anterior tibiotalar impingement.'
    ],
    normalRange: '78° to 82° (ideal 80°).',
    reference: 'Paley D. Principles of Deformity Correction, 2002; Magerkurth O et al. Foot Ankle Int. 2006.'
  },
  ankle_tca: {
    subtitle: 'Talocrural angle on AP mortise view (fibular length)',
    projection: 'AP ankle mortise radiograph (15°–20° internal rotation to clear the fibula).',
    considerations: [
      'Insufficient internal rotation alters the apparent distal height of the lateral malleolus.',
      'The most sensitive indicator of fibular shortening after fracture is a >2°–3° difference compared with the contralateral ankle.'
    ],
    normalRange: '79° to 87° (ideal 83° ± 4°). >87° suggests fibular shortening.',
    reference: 'Sarkisian JS, Cody GW. J Trauma. 1976;16(4):323–326; Rolfe B et al. Foot Ankle. 1989.'
  },
  ankle_mcs: {
    subtitle: 'Medial clear space of the ankle mortise (Mortise — calibrated mm)',
    projection: 'AP mortise radiograph in neutral dorsiflexion (or gravity/external-rotation stress view, calibrated in mm).',
    considerations: [
      'Plantarflexion artificially widens the medial clear space because the posterior talar dome is narrower.',
      'Always compare MCS with the superior tibiotalar clear space; both should normally be nearly equal.'
    ],
    normalRange: '≤ 4.0 mm (and ≤ superior clear space + 1 mm). >4–5 mm indicates deep deltoid ligament disruption and mortise instability.',
    reference: 'Park SS et al. JBJS Am. 2006;88(1):11–18; Egol KA et al. JBJS Am. 2004;86(11):2393–2398.'
  },
  ankle_tfcs: {
    subtitle: 'Tibiofibular clear space — syndesmosis (AP & Mortise — mm)',
    projection: 'AP or Mortise ankle radiograph calibrated in millimeters.',
    considerations: [
      'Measured exactly 1 cm proximal to the tibial plafond, between the lateral border of the posterior tibial tubercle (incisura) and the medial fibular cortex.',
      'Most reliable and rotation-resistant radiographic parameter for detecting distal syndesmotic diastasis.'
    ],
    normalRange: '< 6.0 mm (valid on both AP and Mortise views). ≥6.0 mm suggests distal tibiofibular syndesmotic injury/diastasis.',
    reference: 'Harper MC, Keller TS. Foot Ankle. 1989; Beumer A et al. Acta Orthop Scand. 2004.'
  },
  ankle_tfo: {
    subtitle: 'Tibiofibular overlap — syndesmosis (AP / Mortise — mm)',
    projection: 'True AP and/or Mortise ankle radiograph calibrated in millimeters.',
    considerations: [
      'Measured 1 cm proximal to the plafond, between the medial fibular cortex and the lateral border of the anterior tibial tubercle (Chaput).',
      'Rotation-dependent: interpret according to view (true AP ≥6 mm vs. Mortise ≥1 mm) and correlate with TFCS.'
    ],
    normalRange: 'True AP: ≥6.0 mm · Mortise (15°–20° int. rot.): ≥1.0 mm. Loss of overlap (<1 mm) indicates syndesmotic diastasis.',
    reference: 'Harper MC, Keller TS. Foot Ankle. 1989; Pneumaticos SG et al. Foot Ankle Int. 2002.'
  },
  ankle_talar_tilt: {
    subtitle: 'Talar tilt angle (AP / Mortise / Stress)',
    projection: 'Weight-bearing neutral AP/Mortise view, or varus (inversion) stress radiograph for chronic lateral instability.',
    considerations: [
      'Measures the angle between the subchondral tibial plafond line and the superior tangent of the talar dome.',
      'On varus stress testing, the most reliable criterion is side-to-side comparison with the healthy contralateral ankle (difference >5°).'
    ],
    normalRange: '≤ 2.0° neutral weight-bearing · On varus stress: >9°–10° (or >5° vs. healthy side) suggests lateral ligament instability (ATFL + CFL).',
    reference: 'Karlsson J et al. JBJS Am. 1988; Coughlin MJ, Saltzman CL. Mann’s Surgery of the Foot and Ankle.'
  },
  ankle_bohler: {
    subtitle: 'Böhler tuber–joint angle of the calcaneus (Lateral)',
    projection: 'True lateral calcaneus / ankle radiograph.',
    considerations: [
      'Three landmarks: superior tip of the anterior process (Ant.), highest peak of the posterior facet (Fac.), and posterosuperior tuberosity edge (Tub.).',
      'If the posterior facet collapses below the Ant–Tub line, the angle becomes negative (severe thalamic depression).'
    ],
    normalRange: '20° to 40° (ideal 30°). Values <20° or negative confirm posterior facet collapse (compare with contralateral calcaneus).',
    reference: 'Böhler L. JBJS Am. 1931;13(1):75–89; Loucks C, Buckley R. J Orthop Trauma. 1999;13(8):554–558.'
  },
  ankle_gissane: {
    subtitle: 'Crucial angle of Gissane at the sinus tarsi (Lateral Calcaneus)',
    projection: 'True lateral calcaneus radiograph.',
    considerations: [
      'Formed directly beneath the lateral process of the talus between the superior cortex of the anterior process and the posterior facet.',
      'Always evaluate alongside Böhler angle and CT (Sanders classification) in intra-articular calcaneal fractures.'
    ],
    normalRange: '120° to 145° (ideal 130°). Out-of-range values reflect displacement of the posterior subtalar facet.',
    reference: 'Essex-Lopresti P. Br J Surg. 1952;39(157):395–419; Knight JR et al. Foot Ankle Int. 2006.'
  },
  ankle_meary: {
    subtitle: 'Meary angle — talo–first metatarsal angle (Weight-bearing Lateral)',
    projection: 'Full weight-bearing standing lateral foot radiograph.',
    considerations: [
      'Evaluates medial longitudinal arch collinearity; the algorithm automatically assigns sign: negative (−, plantar apex) = pes planus; positive (+, dorsal apex) = pes cavus.',
      'Non-weight-bearing films underestimate flexible flatfoot collapse.'
    ],
    normalRange: '−4° to +4° (0° collinear). Flatfoot: mild 4°–15°, moderate 15°–30°, severe >30° (plantar apex). Cavus: > +4° (dorsal apex).',
    reference: 'Meary R. Rev Chir Orthop Reparatrice Appar Mot. 1967; Younger AS et al. Foot Ankle Int. 2005.'
  },
  ankle_calcaneal_pitch: {
    subtitle: 'Calcaneal pitch angle (Weight-bearing Lateral)',
    projection: 'Standing weight-bearing lateral foot radiograph.',
    considerations: [
      'Measured between the plantar cortex of the calcaneus (Tub.→Ant.) and the weight-bearing plantar line (Tub.→5th MT head), making it independent of film tilt.',
      'Combine with Meary angle to differentiate hindfoot vs. midfoot arch deformities.'
    ],
    normalRange: '20° to 30° (ideal 22°–25°). <18°–20° indicates pes planus / arch collapse; >30° indicates pes cavus.',
    reference: 'Coughlin MJ, Saltzman CL, Anderson RB. Mann’s Surgery of the Foot and Ankle; Younger AS et al. Foot Ankle Int. 2005.'
  },
  ankle_kite_ap: {
    subtitle: 'Kite talocalcaneal angle on weight-bearing AP (Hindfoot)',
    projection: 'Standing dorsoplantar (AP) foot radiograph (or forced dorsiflexion view in infants).',
    considerations: [
      'Draw the talar axis (A1–A2) and the calcaneal axis / lateral border (C1–C2).',
      'In clubfoot (talipes equinovarus), both axes converge toward parallel (<15°–20°); in planovalgus hindfoot they diverge (>38°–40°).'
    ],
    normalRange: '18° to 38° (adult ~15°–35° · child ~20°–40°). <18° = hindfoot varus; >38° = hindfoot valgus.',
    reference: 'Simons GW. JBJS Br. 1977; Vanderwilde R et al. JBJS Am. 1988.'
  },
  ankle_lisfranc_gap: {
    subtitle: 'Lisfranc C1–M2 interval — tarsometatarsal instability (AP foot — mm)',
    projection: 'Bilateral weight-bearing dorsoplantar (AP) foot radiograph calibrated in millimeters.',
    considerations: [
      'Measure between the lateral cortex of the medial cuneiform (C1) and the medial cortex of the 2nd metatarsal base (M2).',
      'Also inspect alignment of the medial border of M2 with the middle cuneiform and look for a fleck sign; obtain CT when doubtful.'
    ],
    normalRange: '≤ 2.0 mm normal · 2.1–2.7 mm borderline (compare bilaterally weight-bearing) · >2.7 mm highly suggestive of Lisfranc injury.',
    reference: 'Myerson MS et al. Foot Ankle. 1986; Nunley JA, Vertullo CJ. Am J Sports Med. 2002.'
  },
  ankle_hva: {
    subtitle: 'Hallux Valgus Angle on weight-bearing AP (Forefoot)',
    projection: 'Standing bilateral weight-bearing dorsoplantar (AP) foot radiograph.',
    considerations: [
      'Non-weight-bearing radiographs underestimate deformity; always trace the central diaphyseal axes of the 1st metatarsal and proximal phalanx.',
      'Combine with IMA and DMAA to select the optimal osteotomy level.'
    ],
    normalRange: 'Normal <15° · Mild 15°–20° · Moderate 20°–40° · Severe >40°.',
    reference: 'Coughlin MJ, Jones CP. Foot Ankle Int. 2007;28(7):759–777; Robinson AHN, Limbers JP. JBJS Br. 2005.'
  },
  ankle_ima: {
    subtitle: 'First–second intermetatarsal angle on weight-bearing AP (Forefoot)',
    projection: 'Standing weight-bearing dorsoplantar (AP) foot radiograph.',
    considerations: [
      'Trace each longitudinal axis through the centers of the proximal and distal metaphyses of the 1st and 2nd metatarsals.',
      'An IMA >13°–15° typically requires shaft/proximal osteotomies or Lapidus arthrodesis rather than isolated distal procedures.'
    ],
    normalRange: 'Normal <9° · Mild 9°–11° · Moderate 11°–16° · Severe >16°.',
    reference: 'Coughlin MJ, Jones CP. Foot Ankle Int. 2007;28(7):759–777; Mann RA, Coughlin MJ. JBJS Am. 1981.'
  },
  ankle_dmaa: {
    subtitle: 'Distal Metatarsal Articular Angle — DMAA / PASA (1st MT AP)',
    projection: 'Standing weight-bearing dorsoplantar (AP) foot radiograph.',
    considerations: [
      'Measures lateral tilt of the 1st metatarsal distal articular cartilage (ArtM–ArtL) relative to a perpendicular to its shaft axis (M1–M2).',
      'In congruent hallux valgus with DMAA >10°–15°, simple translational osteotomy risks incongruity or recurrence unless biplanar correction is performed (biplanar Chevron / Akin).'
    ],
    normalRange: '≤ 10° (ideal <8°). >10°–15° indicates significant lateral slope of the distal articular facet.',
    reference: 'Coughlin MJ, Jones CP. Foot Ankle Int. 2007;28(7):759–777; Richardson EG et al. Foot Ankle. 1993.'
  },

  /* ============================================================
     8. UNIVERSAL TOOLS (3 MEASUREMENTS)
     ============================================================ */
  free_angle_3pt: {
    subtitle: 'Free 3-point angular measurement with central vertex',
    projection: 'Applicable to any AP, Lateral, or oblique radiograph.',
    considerations: [
      'The second point (V) always acts as the angle vertex; any of the 3 points can be dragged after placement.',
      'Right-click (PC) or long-press (mobile) on the angle to rename it, change color, or adjust line thickness.'
    ],
    normalRange: 'Free value (0°–180°). Also displays the supplementary angle (180° − α) in the Data panel.',
    reference: 'Standard orthopedic radiographic geometry.'
  },
  free_two_axes: {
    subtitle: 'Angle between two separate anatomical axes (4 points)',
    projection: 'Applicable to any radiographic view.',
    considerations: [
      'Ideal for measuring angulation between two bones or fragments whose lines do not directly touch on screen.',
      'Automatically computes both the acute and obtuse angles between the two lines.'
    ],
    normalRange: 'Free reference between axes.',
    reference: 'Paley D. Principles of Deformity Correction. Springer, 2002.'
  },
  free_ruler_mm: {
    subtitle: 'Calibrated linear ruler in millimeters and centimeters',
    projection: 'Any radiograph previously calibrated with a known reference object.',
    considerations: [
      'Ensure the calibration marker (25 mm sphere, ruler, or known implant) sits at the same focal plane as the bone to avoid magnification error.',
      'You can adjust calibration endpoints live and all linear rulers recalculate automatically.'
    ],
    normalRange: 'Actual distance expressed in mm and cm.',
    reference: 'Standard 2D radiographic calibration protocol.'
  }
};

function isGuideEnglish() {
  if (typeof window !== 'undefined' && window.TraumaPlanI18n?.getLang) {
    return window.TraumaPlanI18n.getLang() === 'en';
  }
  return typeof document !== 'undefined' && document.documentElement?.lang === 'en';
}

const STEP_PHRASE_MAP_EN = [
  [/^Paso\s*\d+\/\d+:\s*/i, ''],
  [/\bMarque el\b/gi, 'Mark the'],
  [/\bMarque la\b/gi, 'Mark the'],
  [/\bMarque los\b/gi, 'Mark the'],
  [/\bMarque las\b/gi, 'Mark the'],
  [/\bMarque un\b/gi, 'Mark a'],
  [/\bMarque una\b/gi, 'Mark a'],
  [/\bMarque\b/gi, 'Mark'],
  [/\bToque el\b/gi, 'Tap the'],
  [/\bToque la\b/gi, 'Tap the'],
  [/\bToque\b/gi, 'Tap'],
  [/\bColoque el\b/gi, 'Place the'],
  [/\bColoque la\b/gi, 'Place the'],
  [/\bColoque\b/gi, 'Place'],
  [/\bTrace el\b/gi, 'Trace the'],
  [/\bTrace la\b/gi, 'Trace the'],
  [/\bSeleccione el\b/gi, 'Select the'],
  [/\bSeleccione la\b/gi, 'Select the'],
  [/\bpunto proximal del eje diafisario\b/gi, 'proximal point of the diaphyseal axis'],
  [/\bpunto distal del eje diafisario\b/gi, 'distal point of the diaphyseal axis'],
  [/\beje diafisario proximal\b/gi, 'proximal diaphyseal axis'],
  [/\beje diafisario distal\b/gi, 'distal diaphyseal axis'],
  [/\beje diafisario\b/gi, 'diaphyseal axis'],
  [/\beje mecánico\b/gi, 'mechanical axis'],
  [/\beje anatómico\b/gi, 'anatomic axis'],
  [/\beje longitudinal\b/gi, 'longitudinal axis'],
  [/\bcentro de la cabeza femoral\b/gi, 'center of the femoral head'],
  [/\bcentro de la cabeza humeral\b/gi, 'center of the humeral head'],
  [/\bcentro de la rodilla\b/gi, 'center of the knee'],
  [/\bcentro del tobillo\b/gi, 'center of the ankle'],
  [/\bcentro del canal medular\b/gi, 'center of the medullary canal'],
  [/\bcanal medular\b/gi, 'medullary canal'],
  [/\bcentro del capitellum\b/gi, 'center of the capitellum'],
  [/\bcentro de las espinas tibiales\b/gi, 'center of the tibial spines'],
  [/\bcentro del plafón tibial\b/gi, 'center of the tibial plafond'],
  [/\bplafón tibial\b/gi, 'tibial plafond'],
  [/\bplatillo tibial medial\b/gi, 'medial tibial plateau'],
  [/\bplatillo tibial lateral\b/gi, 'lateral tibial plateau'],
  [/\bplatillo tibial\b/gi, 'tibial plateau'],
  [/\bcóndilo femoral medial\b/gi, 'medial femoral condyle'],
  [/\bcóndilo femoral lateral\b/gi, 'lateral femoral condyle'],
  [/\bcóndilo medial\b/gi, 'medial condyle'],
  [/\bcóndilo lateral\b/gi, 'lateral condyle'],
  [/\btrocánter mayor\b/gi, 'greater trochanter'],
  [/\btrocánter menor\b/gi, 'lesser trochanter'],
  [/\bestiloides radial\b/gi, 'radial styloid'],
  [/\bestiloides cubital\b/gi, 'ulnar styloid'],
  [/\bfosa semilunar\b/gi, 'lunate fossa'],
  [/\bcabeza cubital\b/gi, 'ulnar head'],
  [/\bcabeza del cúbito\b/gi, 'ulnar head'],
  [/\bcabeza radial\b/gi, 'radial head'],
  [/\bcuello radial\b/gi, 'radial neck'],
  [/\bcuello femoral\b/gi, 'femoral neck'],
  [/\bcuello anatómico\b/gi, 'anatomic neck'],
  [/\blágrima contralateral\b/gi, 'contralateral teardrop'],
  [/\blágrima ipsilateral\b/gi, 'ipsilateral teardrop'],
  [/\blágrima volar\b/gi, 'volar teardrop'],
  [/\blágrima\b/gi, 'teardrop'],
  [/\bborde lateral\b/gi, 'lateral border'],
  [/\bborde medial\b/gi, 'medial border'],
  [/\bborde superior\b/gi, 'superior border'],
  [/\bborde inferior\b/gi, 'inferior border'],
  [/\bborde anterior\b/gi, 'anterior border'],
  [/\bborde posterior\b/gi, 'posterior border'],
  [/\bborde dorsal\b/gi, 'dorsal rim'],
  [/\bborde volar\b/gi, 'volar rim'],
  [/\blabio dorsal\b/gi, 'dorsal lip'],
  [/\blabio volar\b/gi, 'volar lip'],
  [/\breborde glenoideo superior\b/gi, 'superior glenoid rim'],
  [/\breborde glenoideo inferior\b/gi, 'inferior glenoid rim'],
  [/\bacromion\b/gi, 'acromion'],
  [/\bcoracoides\b/gi, 'coracoid'],
  [/\bclavícula\b/gi, 'clavicle'],
  [/\btroquíter\b/gi, 'greater tuberosity'],
  [/\bolécranon\b/gi, 'olecranon'],
  [/\bcoronoides\b/gi, 'coronoid'],
  [/\bescafoides\b/gi, 'scaphoid'],
  [/\bsemilunar\b/gi, 'lunate'],
  [/\bhueso grande\b/gi, 'capitate'],
  [/\brótula\b/gi, 'patella'],
  [/\bcalcáneo\b/gi, 'calcaneus'],
  [/\bastrágalo\b/gi, 'talus'],
  [/\bperoné\b/gi, 'fibula'],
  [/\bmaléolo medial\b/gi, 'medial malleolus'],
  [/\bmaléolo lateral\b/gi, 'lateral malleolus'],
  [/\bcortical anterior\b/gi, 'anterior cortex'],
  [/\bcortical posterior\b/gi, 'posterior cortex'],
  [/\bcortical medial\b/gi, 'medial cortex'],
  [/\bcortical lateral\b/gi, 'lateral cortex'],
  [/\bcortical interna\b/gi, 'inner cortex'],
  [/\bcortical externa\b/gi, 'outer cortex'],
  [/\bcortical\b/gi, 'cortex'],
  [/\bvértice\b/gi, 'vertex'],
  [/\bfragmento proximal\b/gi, 'proximal fragment'],
  [/\bfragmento distal\b/gi, 'distal fragment'],
  [/\bfragmento\b/gi, 'fragment'],
  [/\bsuperficie articular\b/gi, 'articular surface'],
  [/\bprimer metatarsiano\b/gi, '1st metatarsal'],
  [/\b1er metatarsiano\b/gi, '1st metatarsal'],
  [/\bsegundo metatarsiano\b/gi, '2nd metatarsal'],
  [/\b2do metatarsiano\b/gi, '2nd metatarsal'],
  [/\bfalange proximal\b/gi, 'proximal phalanx'],
  [/\bdiáfisis\b/gi, 'shaft'],
  [/\bfémur\b/gi, 'femur'],
  [/\bhúmero\b/gi, 'humerus'],
  [/\bcúbito\b/gi, 'ulna'],
  [/\bradio\b/gi, 'radius'],
  [/\bmuñeca\b/gi, 'wrist'],
  [/\bcodo\b/gi, 'elbow'],
  [/\bhombro\b/gi, 'shoulder'],
  [/\bcadera\b/gi, 'hip'],
  [/\brodilla\b/gi, 'knee'],
  [/\btobillo\b/gi, 'ankle'],
  [/\bpunta del\b/gi, 'tip of the'],
  [/\bpunta de la\b/gi, 'tip of the'],
  [/\bextremo proximal\b/gi, 'proximal end'],
  [/\bextremo distal\b/gi, 'distal end'],
  [/\bdel\b/gi, 'of the'],
  [/\bde la\b/gi, 'of the'],
  [/\ben el\b/gi, 'at the'],
  [/\ben la\b/gi, 'at the'],
  [/\bsobre el\b/gi, 'along the'],
  [/\bsobre la\b/gi, 'along the'],
  [/\bhacia el\b/gi, 'toward the'],
  [/\bhacia la\b/gi, 'toward the'],
  [/\by\b/gi, 'and']
];

function translateStepForGuide(step, isEn) {
  const cleaned = String(step || '').replace(/^Paso\s*\d+\/\d+:\s*/i, '');
  if (!isEn) return cleaned;
  if (typeof window !== 'undefined' && window.TraumaPlanI18n?.t) {
    const direct = window.TraumaPlanI18n.t(cleaned, 'en');
    if (direct !== cleaned) return direct;
  }
  let out = cleaned;
  for (const [rx, rep] of STEP_PHRASE_MAP_EN) {
    out = out.replace(rx, rep);
  }
  return out;
}

export function getClinicalGuide(tool, langOverride = null) {
  if (!tool) return null;
  const isEn = langOverride ? langOverride === 'en' : isGuideEnglish();
  const entryEs = CLINICAL_GUIDES[tool.id] || {};
  const entryEn = isEn ? CLINICAL_GUIDES_EN[tool.id] || null : null;
  const entry = entryEn || entryEs;

  const rawShort = tool.shortName || tool.name;
  const shortTitle =
    isEn && typeof window !== 'undefined' && window.TraumaPlanI18n?.t
      ? window.TraumaPlanI18n.t(rawShort, 'en')
      : rawShort;

  const fullName = isEn
    ? entryEn?.subtitle || shortTitle
    : tool.fullName || entryEs.subtitle || tool.name;

  const rawSteps = tool.promptSteps || [];
  const steps = rawSteps.map((s) => translateStepForGuide(s, isEn));

  return {
    id: tool.id,
    shortTitle,
    fullName,
    requiresCalibration: Boolean(tool.requiresCalibration),
    pointsRequired: tool.pointsRequired || 0,
    guideSvg: tool.guideSvg || '',
    projection:
      entry.projection ||
      (isEn
        ? 'Standard orthogonal radiograph of the anatomical region.'
        : 'Radiografía ortogonal estándar de la región anatómica.'),
    considerations:
      entry.considerations || (tool.guideText ? [translateStepForGuide(tool.guideText, isEn)] : []),
    steps,
    normalRange:
      entry.normalRange ||
      (isEn ? 'Consult clinical reference.' : tool.guideText || 'Consultar referencia clínica.'),
    reference: tool.reference || entry.reference || entryEs.reference || ''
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

    window.addEventListener('traumaplan:langchange', () => {
      if (this.isOpen() && this.currentTool) {
        this.open(this.currentTool);
      }
    });
  }

  open(tool) {
    if (!tool) return;
    this.currentTool = tool;
    const isEn = isGuideEnglish();
    const g = getClinicalGuide(tool, isEn ? 'en' : 'es');

    this.overlay.dataset.noI18n = '1';
    const headers = this.overlay.querySelectorAll('.tp-guide-block h4');
    const hLabels = isEn
      ? [
          '1. Radiographic Projection',
          '2. Key Considerations Before Measuring',
          '3. Step-by-Step Tracing Technique',
          '4. Normal Values & Interpretation',
          '5. Literature References'
        ]
      : [
          '1. Proyección Radiográfica',
          '2. Qué tomar en cuenta antes de medir',
          '3. Técnica de trazado paso a paso',
          '4. Valores normales e interpretación',
          '5. Referencia bibliográfica'
        ];
    headers.forEach((h, idx) => {
      if (hLabels[idx]) h.textContent = hLabels[idx];
    });

    this.titleEl.textContent = g.shortTitle;
    this.ptsEl.textContent = isEn ? `${g.pointsRequired} points` : `${g.pointsRequired} puntos`;
    this.calibEl.textContent = isEn ? 'Requires calibration (mm)' : 'Requiere calibración (mm)';
    this.calibEl.classList.toggle('hidden', !g.requiresCalibration);
    this.subEl.textContent = g.fullName;
    this.svgEl.innerHTML = g.guideSvg;
    this.projEl.textContent = g.projection;

    this.consEl.innerHTML = g.considerations
      .map((item) => `<li>${item}</li>`)
      .join('');

    this.stepsEl.innerHTML = g.steps
      .map((step) => `<li>${step}</li>`)
      .join('');

    this.normalEl.textContent = g.normalRange;
    this.cancelBtn.textContent = isEn ? 'Close' : 'Cerrar';
    this.startBtn.textContent = isEn ? 'Start this measurement' : 'Iniciar esta medición';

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
