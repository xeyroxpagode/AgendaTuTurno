# CES — reconciliación de decisiones, rechazos y deltas funcionales

Fecha: 2026-12-07. Responsable de consolidación: Context Maintainer, sobre la recuperación Product & UX T01.02/T01.03 de esta sesión, sin repetir la investigación.

## 1. Estado, autoridad y alcance

| Objeto | Estado de esta entrega | Cobertura / límite |
|---|---|---|
| CES-D03 — Design Decision Registry | PARTIAL | Anotaciones L/H1/H2/H3/H4 e historial pertinente reconciliados; no sustituye la comparación completa de familias y cuatro prototipos. |
| CES-D04 — Rejected Patterns Registry | PARTIAL | Rechazos trazados con alcance y límites; verificación en consumidores e independiente pendiente. |
| CES-D17 — Functional Delta Ledger | PARTIAL | Deltas de estas fuentes clasificados; no inventario global de capacidades ni autorización de cambios de dominio. |
| Revisión independiente | PENDING / NOT_RUN en este artefacto | No se atribuye a esta consolidación un auditor ni aprobación humana. |
| Aceptación de producto / runtime | NOT_VERIFIED | Esta recuperación no ejecutó recorridos actuales, mutaciones ni comprobaciones API/DB. |

Contrato rector: [H010_CES_CAMPANA_01_MASTER_EXECUTION_V1.0.md](H010_CES_CAMPANA_01_MASTER_EXECUTION_V1.0.md), ratificado por el usuario; copia PCS identificada por el Orchestrator como SHA idéntico al original de Downloads. No se recalculó el hash como parte de esta consolidación.

Aplicar §§00.3, 00.4, 6.2, 7.1–7.4 y 22–23: últimas decisiones explícitas de Actor A; anotación prioritaria dentro de su alcance; decisiones anteriores no sustituidas; prototipos aprobados por POV; HomePlus autorizado; CURRENT como autoridad de integración, no ganador visual; criterio del agente para vacíos delegados. Los contratos funcionales H01–H09 y sus addenda siguen gobernando negocio, permisos, aislamiento y efectos.

LAMASIMPORTANTE prevalece sobre críticas anteriores en aquello que expresamente rectifica. No se interpreta su prioridad como derogación indiscriminada de decisiones no contradichas.

CES exige biblioteca e interacción productivas, contratos de composición íntegros y consumidores representativos de los cuatro POV. No autoriza aquí transferencia masiva de Campaña 02, capacidades nuevas de Campaña 03, push ni deployment. Las obligaciones históricas de C02 y el ledger recuperado no amplían el contrato actual.

### 1.1. Etiquetas de procedencia y clasificación

- **A-D**: instrucción/decisión explícita de Actor A recuperada; no significa aceptación de implementación.
- **A-R**: rechazo explícito de Actor A, circunscrito al patrón y contexto indicados.
- **A-P**: preferencia o propuesta de Actor A; no equivale a diseño técnico definitivo aprobado.
- **I**: inferencia del agente, incluida una atribución de superficie que no quedó cerrada.
- **REC**: recomendación u operacionalización técnica; no decisión aprobada de producto.
- **CL**: corrección localizada; **RT**: regla transversal; **RC**: referencia de comportamiento; **RE**: rechazo explícito; **PP**: preferencia de producto; **EI**: ejemplo ilustrativo; **DF**: decisión funcional a contrastar con contratos vigentes.

P1/P2/P3 de las tablas son recomendaciones de prioridad UX del recuperador, no severidades runtime demostradas. No se certifica ausencia global de P0 ni corrección de defectos por clasificar estas fuentes.

## 2. Fuentes recuperadas y reloj verificable

Root canónico observado: `C:\Users\thega\Desktop\YoungKingZ-H09-Implementation`.

Base de fuentes: `.tmp/ces-campaign-01/sources/`. Cada carpeta contiene `summary.md`, `annotation.json`, `recording.mp4`, `audio.wav`, keyframes y contact sheets. Los IDs completos permiten recuperarlas sin depender de una aceptación histórica.

| ID local | Carpeta relativa a la base / identidad | Annotation ms | videoOffsetMs | MP4 s, ffprobe | WAV s, ffprobe |
|---|---|---:|---:|---:|---:|
| L | `LAMASIMPORTANTE`; annotation `1796614526619-f6a6386deda6df1086000cdc39236c74` | 650174 | 237 | 649.966567 | 650.160000 |
| H1 | `ELRESTO/1796263966813-9c33502f28ba8057980aef68e540e39e.hexannotation` | 515829 | 571 | 515.292867 | 515.820000 |
| H2 | `ELRESTO/1796264535498-ea7c74a4f5250208a55c293eb4c50e0d.hexannotation` | 317934 | 549 | 317.418767 | 317.857938 |
| H3 | `ELRESTO/1796309964875-c0172612682d1aa9ae024957a184ea55.hexannotation` | 146022 | 281 | 145.774500 | 146.020000 |
| H4 | `ELRESTO/1796506310054-6d8ad5b545391582b2c79f6a5021ef70.hexannotation` | 24076 | 1269 | 22.838967 | 24.080000 |

Comprobación efectuada durante la recuperación: `ffprobe -v error -show_entries format=duration:stream=codec_name,codec_type,width,height,sample_rate,channels,start_time,duration -of json <archivo>` para los cinco MP4 y WAV. MP4: H.264, video de 1920×1072, inicio 0; no stream de audio incorporado. WAV: audio separado PCM s16le mono 16000 Hz.

### 2.1. Método efectivamente realizado

- Lectura de cinco summaries completos y cinco transcripciones completas: 100 segmentos, 3684 entradas `words`.
- Lectura de metadatos de los 49 keyframes: L 12, H1 12, H2 12, H3 9, H4 4.
- Inspección con `read` de las cinco contact sheets y 31 imágenes ampliadas: L 12, H3 9, H4 4, H1 3 y H2 3. No afirmar que se ampliaron individualmente los 49 originales.
- Correlación de segmentos, palabras, marcas, imágenes y offset del video. Se consultaron selectivamente las fuentes PCS y el historial indicados más abajo.
- **No se escucharon WAV ni se reprodujo video continuo.** No se certifican fluidez, duración perceptual de animaciones ni sincronización audiovisual precisa mediante este fallback.
- La transcripción automática `parakeet_v3` contiene errores. No se convierten frases dudosas en terminología de dominio ni en nuevas decisiones.

### 2.2. Convención temporal

Todos los tiempos A/V siguientes están en segundos, con tres decimales cuando la fuente los proporciona:

- **A**: reloj de `annotation.json`, campos `t`, `t0` y `t1`, en ms convertidos a segundos.
- **V**: posición correspondiente del MP4, calculada como `V = A − videoOffsetMs / 1000`.
- **fNN**: `frames-full/frame-NN.png`; L/f01 también fue inspeccionado en `frames/`.
- Una ventana de contexto no es una alineación palabra a palabra. Los cortes redondos se identifican expresamente.

**No usar el timestamp tardío del summary como inicio del comentario.** L/f01 está en A 173.787 / V 173.550, pero `said` reúne comentarios desde el comienzo; L/f09 está en A 553.988 / V 553.751 y contiene comentarios anteriores sobre consumos y confirmación. Son referencias visuales acumuladas, no imágenes de cada frase incluida. Las marcas rojas ocultan partes del contenido.

Las imágenes contienen browser chrome, contactos y paneles de desarrollo. Se referencian en `.tmp/`; no se incorporaron ni copiaron indiscriminadamente a evidencia versionable.

## 3. CES-D03 — decisiones y correcciones de LAMASIMPORTANTE

Las instrucciones recuperadas son fuente de autoridad dentro de su alcance. Las atribuciones ambiguas y propuestas técnicas permanecen identificadas como tales.

| ID / prioridad REC | Fuente y tiempo A → V | Superficie / alcance | Clase / procedencia | Corrección y límites |
|---|---|---|---|---|
| L-01 / P1 | A 3.600–14.320; V = A − 0.237 | Cuatro prototipos / sistema | RT / A-D; contexto explícito | Actor A reconoce diferencias estéticas y déficits de los propios prototipos. Recuperar su UX y reconciliar componentes, no conservar toda discrepancia por fidelidad literal. No autoriza rediseño libre. |
| L-02 / P2 | A 14.320–28.400 → V 14.083–28.163; m1–m3 | Controles del recorrido inicial, predominantemente Owner | CL, RE / A-D, A-R; consumidor exacto I | Pide `+`, mejorar filtros y selector; cuestiona resolución mediante botones/cards. f01 es posterior y está sobreanotado: geometría y consumidor exactos pendientes. No prohibir universalmente botones. |
| L-03 / P1 | A 28.989–54.269 → V 28.752–54.032; reiteración A 84.159–95.279 | Selectores / navegación espacial | RC, RT / A-D | No basta mover indicador: solicita movimiento de pantalla/contenido completo y retorno direccional equivalente. Recuperar el desplazamiento pertinente de cada consumidor; este registro no fija una técnica nueva. |
| L-04 / P2 | A 54.269–83.512; m9–m14; V = A − 0.237 | Cierre y superficie temporal del recorrido inicial | CL, RE / A-D, A-R; referente I | Cuestiona botón de cerrar, barra de navegación y contenido repetido. Referente local pendiente: no quitar navbar global ni imponer un icono concreto desde ASR. |
| L-05 / P1 | A 95.279–125.527 → V 95.042–125.290 | Owner: descripciones, Agenda/Equipo | CL, RT / A-D, A-R | Reducir descripciones reiteradas; recuperar acceso cómodo a Equipo y operaciones sobre integrantes. Agrupación contextual no elimina información necesaria ni autoridad administrativa. |
| L-06 / P1 | A 130.727–158.291 → V 130.490–158.054; reiteración A 569.149–575.789 | Client: entrada comercial / Cursos | CL, RE / A-D, A-R | Entrada directa a reservar, servicios y profesionales. La presentación/oferta de cursos sigue mal resuelta. Completarla sin inferir matrícula, cobro académico ni capacidades nuevas. |
| L-07 / P1 | A 163.853–223.415 → V 163.616–223.178; f02 | CURRENT: Equipo, navegación y salida | RE, CL / A-R; observación | Rechazo material de navegación, acumulación de información y controles percibidos como nativos/genéricos. Relata salida accidental. Es fricción observada, no vulnerabilidad demostrada ni permiso para debilitar seguridad. |
| L-08 / P1 | A 226.295–280.312 → V 226.058–280.075; f03 A 239.901 | Client: reserva guiada, selección y edición | PP, CL / A-P, A-D | Valora método por pasos y edición de selecciones; pide claridad y acabado. Conservar el recorrido aprobado; no sustituirlo por formulario administrativo. |
| L-09 / P1 | A 286.152–330.745 → V 285.915–330.508; f04/f05 | Menús y selección equivalentes | RT, RC / A-D; ejemplo no definitivo | Todos deben compartir un idioma. El menú mostrado no se declara definitivo. Misma solución para necesidades equivalentes y desplazamiento izquierda/derecha; no idénticos destinos, permisos o composición en cuatro POV. |
| L-10 / P1 | A 331.311–359.151 → V 331.074–358.914 | Reception: turno → preparar cobro / Caja | RE, DF / A-R, A-P | Rechaza cadena larga de iniciar/gestionar atención y preparar cobro; propone acceso desde el turno. Simplificar acceso, sin fingir realización ni fusionar reserva, atención, venta y cobro. Contraste funcional obligatorio. |
| L-11 / P1 | A 359.261–382.941 → V 359.024–382.704 | Reprogramación / operaciones del turno | CL, RE / A-R | Rechaza selección torpe, exceso de button cards y cantidad de taps. Recuperar selección contextual y datos conocidos. No hay límite numérico de taps aprobado. |
| L-12 / P1 | A 383.021–399.549 → V 382.784–399.312 | Handoff hacia Caja / reanudación | PP, RC / A-P; alcance de redirección I | Valora retomar operaciones dentro de una crítica al recorrido y navegación automática. Conservar continuidad; no dar por aprobada toda redirección automática a Caja. |
| L-13 / P1 | A 399.549–437.740 → V 399.312–437.503; f06/f07 | Menús / top bar Staff | RT, PP, CL / A-D, A-P; geometría fina I | Rechaza tres resoluciones diferentes de patrones equivalentes; pide cabecera coherente, centralidad e identidad de persona/barbería. Dueño aparece también como nombre literal del fixture, no identidad universal. Distribución fina avatar/campana/calendario pendiente de reconciliación visual. |
| L-14 / P1 | A 439.123–471.022 → V 438.886–470.785; f08/f09 | Cabecera Staff / Avisos | CL, RT / A-D; relación con H2 contextual | Reclama que Avisos tenga la otra parte; converge con Atención/Actividad de H2. Recuperar ambas perspectivas y acceso pertinente; no inventar eventos ni fuentes de avisos. |
| L-15 / P1 | A 473.022–489.982 → V 472.785–489.745; A 537.409–548.609 | Barber: finalización / insumos | PP, RC / A-P | Experiencia mejor valorada: revisar trabajo, añadir consumos extra cuando existen, consultar existencias y horario. Preservar método y pulir componentes, no reemplazarlo por administración de inventario. |
| L-16 / P1 | A 498.306–510.066 → V 498.069–509.829 | Barber: confirmación | RC, CL / A-D; Mercado Pago EI | Solicita feedback animado de finalización. Mercado Pago es analogía perceptual, no orden de copiar estética ni de anunciar éxito antes del resultado backend. |
| L-17 / P1 | A 510.066–521.506 → V 509.829–521.269; f09 acumulado | Barber: lista operativa Agenda | CL, DF / A-D | Ya atendidos fuera de trabajo pendiente; mostrar los que continúan y vacío real al terminar. No borrar historial ni equiparar atendido con cobrado. |
| L-18 / P2 | A 523.249–537.009 → V 523.012–536.772 | Barber: resultado / cierre | RC, CL / A-D; mecanismo I | Pide estado perceptible de completado y menciona que no sea automático. Feedback claro; mecanismo exacto de cierre/auto-dismiss no cerrado. No inventar duración ni confirmación adicional universal. |
| L-19 / P1 | A 548.909–575.789 → V 548.672–575.552; f10/f11 | Cuatro POV; Barber / Cursos | PP, CL / A-P, A-D | Barber requiere principalmente pulido; Reception/Owner están próximos en su referencia. Cursos mantiene déficit localizado. Valora prototipos, no acepta CURRENT ni certifica implementación final. |
| L-20 / P1 | A 576.003–638.710 → V 575.766–638.473; f12 | Login → configuración; todas las acciones | RT, RE / A-D, A-R | UX definida: transferir y representar acciones necesarias con identidad continua. Rechaza redefinición general. CES materializa esto mediante biblioteca, contratos y consumidores representativos; no adelantar transferencia masiva de Campaña 02. |

## 4. HEX-03 — siete correcciones adicionales

H3 tiene prioridad histórica sobre H1/H2 en lo que corrige y queda subordinado a L y al contrato CES actual. Las ventanas con extremos redondos no son límites exactos de frase ASR.

| ID / prioridad REC | Fuente y tiempo | Superficie / imagen | Clase / procedencia | Resolución y límite |
|---|---|---|---|---|
| H3-01 / P1 | A 0.960–30.009 → V 0.679–29.728 | Agenda Reception; f01–f03 | CL, RE / A-D, A-R | Recuperar cabecera superior, cuenta rápida, avisos, calendario y jornada organizada. Rechaza capas Agenda/Atención/Disponibilidad como traslación automática de módulos técnicos. |
| H3-02 / P1 | Contexto A 30.009–48.000 → V 29.728–47.719; f04 A 42.920 / V 42.639; f05 A 45.608 / V 45.327 | Nuevo turno Staff; muestra revisión Client | CL, RC / A-D | Revisión editable Client como referencia de DIRECT Staff; compartir selectores/componentes e identificación contextual de cliente. No imponer recorrido comercial completo a Staff. |
| H3-03 / P1 | Contexto A 48.000–64.000 → V 47.719–63.719; f06 A 64.740 / V 64.459 | Caja del prototipo | CL, PP / A-P; déficit reconocido | Recuperar jornada económica: estado, importes, venta, egreso, pendientes y movimientos. Actor A reconoce que el propio prototipo no está completo: no copiar sus huecos como contrato final. |
| H3-04 / P1 | Palabras/contexto A 64.000–75.845 → V 63.719–75.564 | Atención / cobro | RE, DF / A-D, A-R | No exigir inicio manual innecesario; registrar realización y acceso al cobro con menos fricción, bajo contratos vigentes. No automatizar hechos físicos/económicos. |
| H3-05 / P1 | A 76.393–113.643; V = A − 0.281; f07/f08 | Productos, Insumos y organización | CL, RE / A-D, A-R | Recuperar secciones/finalidad del prototipo, no conservar esencialmente estructura administrativa rechazada. No igualar permisos de Productos e Insumos. |
| H3-06 / P1 | A 113.643–127.723 → V 113.362–127.442 | Criterio transversal | RT, RE / A-D, A-R | Quiere el prototipo, no reinterpretación del agente. Corrección estructural, no cosmética. |
| H3-07 / P1 | A 127.777–145.937 → V 127.496–145.656; f09 | Más → Inventario → retorno / Caja excepcional | CL, RE / A-D, A-R | Rechaza navegación múltiple y retorno Inventario→Mi cuenta→Más. Cambio de raíz no es detalle apilado. Recuperaciones excepcionales no se vuelven automáticamente tabs permanentes. |

## 5. HEX-04 — ilustración, no capacidad aprobada

| ID / prioridad REC | Fuente y tiempo | Evidencia / clase / procedencia | Tratamiento |
|---|---|---|---|
| H4-01 / P3 | A 1.440–7.200 → V 0.171–5.931; f02 A 4.449 / V 3.180; f03 A 16.375 / V 15.106 | HomePlus Familia→Mapa; después configuración de Hex. EI; referente de aplicación I | Hay un quiero que aparezca directo esto, sin vínculo suficiente con una superficie de AgendaTuTurno. No aprueba Mapa como entrada, geolocalización, permisos ni otra organización del producto. Conservar como demostración de anotación, no requisito productivo. |

## 6. H1/H2 — 22 referencias reutilizables, sin extender su aceptación

Registro previo: [c02-feedback.md](c02-feedback.md), tabla material, y [REC-D002](../decisions/REC-D002-feedback-binding.md). Los tiempos siguientes son A del registro previo, contrastado en contexto mediante transcripciones y capturas durante la recuperación; conversión MP4 por offsets H1 0.571 s y H2 0.549 s. No se presenta la precisión ASR como escucha humana.

| Referencia canónica | Fuente / tiempo A | Regla o corrección reutilizable | Clase / límite |
|---|---|---|---|
| FB-H1-01 | H1 34.890–46.410 | Fecha navegable y cabecera Resumen del prototipo | PP, RE; no fijar gesto exacto desde ASR. |
| FB-H1-02 | H1 76.370–99.470 | Quitar fechas repetidas, etiquetas y dump de datos | CL, RE; preservar ZERO/UNKNOWN y semántica financiera. |
| FB-H1-03 | H1 102.270–108.030 | Contador de Requiere atención y acceso | CL, A-D; cantidad real, no alertas ficticias. |
| FB-H1-04 | H1 110.460–147.260 | Jerarquía limpia y opciones descubribles | PP, RE; menos fragmentación no oculta capacidades. |
| FB-H1-05 | H1 148.700–186.330 | Responsive como adaptación real | RT, RE; no móvil estirado. |
| FB-H1-06 | H1 191.990–233.190 | Equipo → Agenda/Personal; economía en persona | A-D, RE; agrupación no fusiona permisos. |
| FB-H1-07 | H1 258.860–285.550; 328.320–332.420 | Retorno contextual, sin duplicación Cuenta/Más | CL, RE; referente inicial ambiguo resuelto por contrato. |
| FB-H1-08 | H1 288.670–323.510 | Horarios conjuntos con accesos contextuales | PP, luego A-D por contrato; no acceso exclusivamente central. |
| FB-H1-09 | H1 350.960–368.890 | Alta de cursos deliberada mediante acción explícita | CL, A-D, RE; no formulario de alta como entrada obligada. |
| FB-H1-10 | H1 373.530–388.230 | Publicación de curso por reproducir; Finanzas rechazado | CL, RE; observación no demuestra fallo backend. |
| FB-H1-11 | H1 403.020–442.790 | Recuperar Client comercial y navegación | CL, RE; visualizador externo no decide navbar desktop. |
| FB-H1-12 | H1 475.340–503.950 | Contenido completo y volumen ordenado | RT, A-D; referente específico ambiguo, sin orden de seed desde ASR. |
| FB-H2-01 | H2 0.880–29.930 | Agenda/Caja operativas; excepción causal | CL, RE; venta, cobro y caja siguen distintos. |
| FB-H2-02 | H2 44.170–59.680 | Servicios asignados Staff / cuenta | CL, RE; atribución a catálogo Client descartada como I. |
| FB-H2-03 | H2 74.390–109.730 | Recuperar navbar HomePlus y mejorar fluidez | RC, PP, RE; no identidad naranja ni nueva aplicación. |
| FB-H2-04 | H2 109.970–129.970 | Blanco visual acompaña región del indicador | RC, A-D, RE; semántica accesible inmediata permitida, no obligatoria por Actor A. |
| FB-H2-05 | H2 130.450–139.380 | Selector compartido de píldora deslizante | RT, A-D; no variantes arbitrarias/subrayados sustitutos. |
| FB-H2-06 | H2 139.380–169.450 | Básicos primero, Más detalles para extras | RT, A-D; límites/pagos ilustrativos no amplían negocio. |
| FB-H2-07 | H2 188.180–215.300 | Aparición contextual y filtros de calendario | RC, PP; no todos los overlays deben ser popovers. |
| FB-H2-08 | H2 217.230–243.470 | Economía ligada a personas; reuso selectivo | PP, límite explícito; no Planes/Familia ni cambio a HomePlus. |
| FB-H2-09 | H2 252.830–277.870 | Atención/Actividad diferenciadas | RT, A-D; no fuente ficticia ni infinite scroll impuesto sin datos. |
| FB-H2-10 | H2 285.550–317.800 | Calco del prototipo con modificaciones / Fidelity First | PP ratificada por contrato; no aceptación de CURRENT. |

### 6.1. Deltas frente a c02-feedback.md

- `c02-feedback.md:11–16` procesa H1/H2, no las cinco fuentes de este registro. Su PASS REC-G02 es histórico, de interpretación/trazabilidad; no cubre automáticamente L/H3/H4 ni implementación.
- Las 22 filas anteriores se reutilizan por referencia; no constituyen 22 decisiones nuevas aprobadas por este documento.
- La observación histórica de que Barber no aparece evaluado operativamente aplica a H1/H2. L sí evalúa el método Barber: L-15–L-19. No reescribir la historia para fingir cobertura previa.
- H3 concreta Agenda Reception, DIRECT basado en Client, Caja contextual y retorno. El ledger anterior solo acreditaba inspección limitada de H3; este artefacto incorpora su recuperación posterior.
- L añade continuidad del contenido, cabecera Staff, feedback de finalización, atendidos fuera de pendientes y límites de auto-dismiss. Añade crítica comercial de cursos, no solo formulario Owner.
- `REC-D002:22` describe un momento histórico sin cambios asociados; no debe copiarse como estado de código actual. Se preserva su distinción entre decisiones explícitas y propuestas técnicas.

## 7. Historial recuperado y autoridad de cada afirmación

Fuente externa de consulta: `C:\Users\thega\Downloads\YKZ H010.md`. Las referencias de línea corresponden al archivo inspeccionado; se leyeron por bloques y búsquedas pertinentes. Los mensajes de Actor A en líneas largas 41942 y 47580 se recuperaron completos mediante salida fragmentada, no solo preview truncado.

| ID | Fuente / autoridad | Contenido vigente y tratamiento |
|---|---|---|
| HIST-01 | Líneas 31447–31592; Actor A en 31449, concreción Actor B posterior | A-P: elige motion cámara lenta. Actor B concreta 650 ms; [fuente canónica PCS](../sessions/actor-a-v3-source-excerpts.md), §03.3, conserva `650ms cubic-bezier(.22,.8,.25,1)`, feedback inmediato y sin bloqueo. No duración universal ni espera artificial. |
| HIST-02 | Línea 41942 completa; mensaje directo Actor A | A-D: violeta apagado pero reconociblemente violeta, iconos identificables, menos ruido, revisión editable Client como DIRECT Staff, una biblioteca y relación atención/consumos/cobro. Formulación informal de automatismo no deroga confirmación ni contratos. |
| HIST-03 | Línea 47580 completa; mensaje directo Actor A | A-D: Motion, Commercial Completeness y Adaptive Desktop son condiciones simultáneas. Su desarrollo posterior en el mismo mensaje resuelve la formulación inicial ambigua de más adelante. |
| HIST-04 | Líneas 50083–50087; mensaje directo Actor A | A-D/A-R: reducir complejidad del frontend; cambio concreto y definido, no otra investigación general. Petición audiovisual no autoriza fingir escucha/reproducción. |
| HIST-05 | Líneas 50768–51099; contrato correctivo histórico Actor B, contrastado con PCS | Prototipo→correcciones→integración existente; actividades antes que entidades; DIRECT compartido; sin inicio manual innecesario; Caja contextual. Conservar reglas compatibles, sin importar permisos de campañas históricas. |
| HIST-06 | Líneas 51663–51750; petición histórica Actor A y handoff asociado | Publicación solicitada históricamente. Sustituida para ejecución CES por §§00.4 y 23 del contrato actual: no push/deployment/producción. No reutilizar autorización histórica como permiso actual. |
| HIST-07 | Líneas 51991–52060; evaluación/recomendación Actor B | REC histórica: liberar trabajos visuales independientes del bloqueo completo de Reception. No aprobación humana de diseños. CES §§00.5/00.6 y CES-DEC-10 sí habilitan continuidad independiente actual. |
| HIST-08 | Líneas 52088–52090; veredicto histórico Actor B | Implementación parcial y fidelidad visual no certificada; el propio análisis declara no inspeccionar working tree/apariencia actual. No trasladar pruebas históricas a aceptación runtime presente. |

Fuentes PCS contrastadas: [identity](../identity.md), [índice de decisiones](../decisions/index.json), [roadmap](../roadmap.md), [tech-debt](../tech-debt.md), [ledger recuperado](c02-recovery-ledger.md), [feedback](c02-feedback.md), [REC-D002](../decisions/REC-D002-feedback-binding.md), [extractos primarios Actor A](../sessions/actor-a-v3-source-excerpts.md) y [dependencia comercial](../architecture/c02-commercial-dependency.md).

## 8. CES-D04 — Rejected Patterns Registry parcial

Los criterios de verificación siguientes son REC técnicas para ejecutar las decisiones; no nuevas aprobaciones humanas. Verificar mediante consumidor real y comparación pertinente, no por captura aislada o compilación.

| ID | Patrón rechazado / fuente | Alcance | Criterio de verificación futura REC / no extrapolar |
|---|---|---|---|
| REJ-01 | Embellecer CURRENT sin recuperar TARGET; L-07/L-20, H3-05/06, HIST-04/05 | Superficies ya diseñadas de cuatro POV | Composición comparable a referencia + correcciones; cambios solo de color/borde no prueban sustitución. |
| REJ-02 | Patrones equivalentes distintos por POV sin justificación; L-01/L-09/L-13 | Familias semánticamente equivalentes | Componente canónico/variante justificada. No imponer Owner ni identidad Staff a composición comercial Client. |
| REJ-03 | Formularios administrativos/controles genéricos como método principal; L-07/L-08, H3-02, FB-H2-06 | Reserva y operaciones frecuentes pertinentes | Selección contextual, revisión editable, datos conocidos reutilizados y extras progresivos. No prohibición absoluta de campos o controles nativos accesibles. |
| REJ-04 | Cards/botones indiscriminados y descripciones repetidas; L-02/L-05/L-11, FB-H1-02/04 | Jerarquía e información equivalentes | Primer vistazo sin redundancia; información necesaria recuperable. No prohibición de todas las cards, botones o textos. |
| REJ-05 | Capas de navegación y retornos irrelevantes; H3-01/07, FB-H1-07 | Raíces, detalles y operaciones temporales | Cambiar raíz no apila Mi cuenta como regreso obligado; retorno conserva origen pertinente. No eliminación de capacidades. |
| REJ-06 | Transiciones técnicas como tareas humanas innecesarias; L-10/L-11, H3-04 | Atención / preparación de cobro | Recorrido contextual sin repetir datos/transiciones innecesarias; contratos, confirmaciones y autoridad intactos. |
| REJ-07 | Atendidos dentro de trabajo pendiente; L-17 | Jornada operativa Barber | Confirmación real retira de pendientes y conserva historial. Atendido no significa cobrado. |
| REJ-08 | Resultado sin feedback comprensible; L-16/L-18 | Finalización Barber y equivalentes justificados | Éxito/fallo/incierto distinguibles, sin éxito optimista. Auto-dismiss exacto no aprobado aquí. |
| REJ-09 | Estado visual adelantado respecto del indicador; FB-H2-04 | Navbar y consumidores equivalentes | Secuencia inicio/intermedio/destino y cambios rápidos coherentes; semántica accesible separada de representación visual. |
| REJ-10 | Móvil estirado en desktop; FB-H1-05, HIST-03 | Cuatro POV adaptativos | Composición apropiada y continuidad; no copiar el marco de teléfono del visualizador como diseño desktop. |
| REJ-11 | Violeta estridente o convertido en gris; HIST-02, fuente Actor A §02.4 | Identidad compartida / estados pertinentes | Violeta moderado reconocible, jerarquía y contraste. No color hexadecimal nuevo aprobado por este registro. |
| REJ-12 | Alta impuesta al entrar y excepción como módulo permanente; FB-H1-09, FB-H2-01, H3-07 | Cursos Owner / Caja y operaciones pertinentes | Crear deliberadamente; recuperación solo causal y descubrible cuando corresponde. No ocultar incertidumbre real. |
| REJ-13 | Redefinir toda la UX o importar HomePlus como producto; L-20, FB-H2-08/10, H4-01 | Sistema / referencias externas | Recuperación fiel y selectiva; sin Planes/Familia/Mapa/geolocalización inferidos. |

## 9. Contradicciones reconciliadas y vacíos localizados

### 9.1. Resoluciones por autoridad

| ID | Conflicto | Resolución / procedencia |
|---|---|---|
| CON-01 | PCS dice campaña activa C02; usuario ratifica CES Campaña 01 | Contrato CES actual gobierna. PCS recuperado conserva historia/evidencia, no autoriza Campaña 02/03. |
| CON-02 | Historia exige cuatro POV completos; CES distingue contratos y transferencia masiva | CES §1.1 y CES-DEC-09: contratos íntegros + consumidores representativos ahora; transferencia masiva después. No reducir obligaciones propias de CES. |
| CON-03 | Calco de prototipos vs componentes inconsistentes | L-01/L-09 y CES §7.2: preservar composición, reconciliar por familia. Ni Owner ni Barber ganan universalmente. |
| CON-04 | Mismo idioma vs diferencias Staff/Client | CES §7.3: fundamentos, selección y continuidad comunes; composición/entrada diferenciables por finalidad, no cuatro bibliotecas. |
| CON-05 | Sin barra de navegación en L vs navbar canónica | L-04 es corrección localizada con referente pendiente; no prohibición global de navbar. |
| CON-06 | Menos cards/texto vs riesgos y datos necesarios | Quitar redundancia; preservar consecuencias, validaciones, incertidumbre e información imprescindible. ZERO no pasa a UNKNOWN por limpiar copy. |
| CON-07 | Acceso directo a cobro vs atención real | L-10/H3-04 simplifican acceso/handoff. Contratos preservan reserva ≠ atención ≠ venta ≠ cobro ≠ caja; no automatismo económico/físico. |
| CON-08 | Barber mejor valorado vs aceptación final | L-15/L-19 valoran método de prototipo; no PASS de CURRENT ni aceptación humana integral. |
| CON-09 | Mercado Pago como referencia vs copia o éxito anticipado | L-16 usa analogía perceptual. Feedback sigue resultado verificado; no estética importada ni éxito optimista. |
| CON-10 | HomePlus Mapa y otros dominios mostrados vs alcance AgendaTuTurno | H4 es ilustración; FB-H2-08 limita reuso. No capacidades nuevas aprobadas. |
| CON-11 | Publicación histórica vs prohibición CES | Contrato actual §§00.4/23 prevalece para esta campaña. No push/deployment. |
| CON-12 | Gate histórico Reception bloquea otros POV vs continuidad autorizada | CES §§00.5/00.6, CES-DEC-10: bloquear solo unidad dependiente. Defecto funcional localizado no detiene ingeniería visual independiente; tampoco permite aceptar unidad afectada. |

### 9.2. Vacíos de resolución sin bloqueo global

| ID | Fuente / pendiente | Qué sí está determinado | Acción posterior REC / impacto localizado |
|---|---|---|---|
| VAC-01 | L-02: consumidor y geometría de `+`/filtro/selector | Mejorar control contextual y evitar solución torpe | Contrastar recorrido inicial con referencia ejecutable y, si hace falta, muestras temporales autorizadas. No congelar geometría de ese consumidor desde f01 tardío. Resto independiente continúa. |
| VAC-02 | L-04: cierre/barra/contenido duplicado | Rechazo localizado real; no prohibición universal | Identificar superficie exacta antes de alterar su navegación; conservar contrato global de navbar. No bloquear familias ajenas. |
| VAC-03 | L-13: distribución fina avatar/campana/calendario | Identidad persona/barbería y coherencia de cabecera | Comparar referencias/código por función y viewport. No fijar lados/slots definitivos desde deícticos ASR. |
| VAC-04 | L-18: auto-dismiss/cierre exacto | Feedback perceptible de finalización y continuidad | Resolver mecanismo dentro del patrón aprobado o escalar solo si hay contradicción material de producto. No inventar duración/confirmación universal. |
| VAC-05 | L-12: alcance de redirección automática | Continuidad/reanudación valoradas | Distinguir cambio de raíz deliberado y handoff contextual; no aprobar redirección incondicional. |

Estos vacíos impiden congelar sus alcances particulares, no constituyen BLOCKED global de T01.02/T01.03 ni autorización para omitirlos. CES-DEC-03 permite autonomía localizada dentro de patrones aprobados con procedencia y límites; una decisión material fuera de autoridad permanece pendiente de Actor A.

### 9.3. Correctivo de recuperación temporal posterior — Orchestrator

Se extrajeron e inspeccionaron 18 muestras adicionales directamente del MP4 de L, sin marcas acumuladas. Archivos ignorados: `sources/LAMASIMPORTANTE/local-reference-sheet.png` y `local-detail-sheet.png` bajo `.tmp/ces-campaign-01/`. Cada celda identifica A y V; seek `V=A−0.237`, crop `400:850:695:140`, escala `320:680`. Son muestras temporales, no visionado continuo ni escucha. Precisión limitada al seek/frame del video.

- **VAC-01, referente recuperado:** A14.400/20.200/27.000 muestran **Owner → Equipo → Agenda**, con buscador y dos controles compactos de vista. La petición de `+`, filtros y selección se vincula ahora a esta cabecera operativa, no a una prohibición global de cards ni a Inventario por asociación. Geometría definitiva sigue pendiente de comparación del consumidor.
- **VAC-02, separadas dos observaciones:** A54/56/58 muestran **Owner → Avisos/Actividad**, incluido el botón de pie `× Cerrar`; coincide con las palabras sobre el botón de cerrar. A60/62 muestran el popover de perfil. A64 vuelve a Equipo; A66/68/72 muestran **Más**, coincidiendo con la frase sobre barra de navegación y descripciones repetidas. Se reduce la ambigüedad de los referentes visuales, pero no se inventa icono de reemplazo ni se elimina la navbar global. La interpretación exacta de la crítica a la barra en Más sigue siendo una resolución localizada pendiente, no instrucción de retirar navegación de todas las raíces.
- A80/85/90 muestran **Owner → Inventario**, con Productos/Insumos y cambio de perspectiva: confirma el segundo ejemplo de continuidad direccional L-03. Ninguna muestra demuestra que la implementación actual haya corregido el comportamiento.

Este addendum mejora la procedencia sin reescribir lo que el primer recuperador pudo observar. No transforma las preferencias de cierre/distribución en aceptación humana.

## 10. CES-D17 — Functional Delta Ledger parcial

Este ledger distingue intención aprobada de UX, evidencia estática recuperada y validación pendiente. No certifica backend ni permite cambios de dominio por aparecer una capacidad en un prototipo. `CONNECT_EXISTING` exige comprobar contrato/permiso y runtime antes de aceptación. `PRODUCT_GAP_REQUIRES_APPROVAL` es condicional cuando la capacidad no exista, no diagnóstico inventado.

| ID | Actividad / fuente | Clasificación y evidencia recuperada | Límite funcional / siguiente validación |
|---|---|---|---|
| FD-01 | DIRECT Staff basado en revisión Client; H3-02, HIST-02 | CONNECT_EXISTING, N1/N2. `apps/web/src/features/booking/BookingDirect.tsx` contiene revisión y editores del método directo. Evidencia estática, no recorrido/fidelidad actual. | Compartir selectores; conservar diferencias de identidad, autoridad y entrada Staff/Client. Verificar datos preseleccionados, edición, disponibilidad real y retorno sin pérdida. |
| FD-02 | Productos dentro de reserva; H3/f04–05, L-08 | Integración parcial y posible CROSS_TRACK_DEPENDENCY. `BookingDirect.tsx:159–166` guarda intención de productos en `sessionStorage`; su comentario distingue intención de venta/stock. | No venta ni compromiso de existencias. Persistencia entre dispositivos/sesiones no demostrada; mejora de dominio que la requiera es delta para Campaña 03, no migración CES automática. Revisar contrato antes de clasificar gap definitivo. |
| FD-03 | Registrar realización sin inicio manual obligatorio; H3-04, L-10 | CONNECT_EXISTING, N1/N2 por verificar. `apps/web/src/features/agenda/ReceptionReservationDetail.tsx:84–94` permite revisar servicios realizados y usa `/v1/attendance`. | El código explicita que no cobra ni descuenta insumos. Verificar autorización, vínculo a reserva, estados, idempotencia y persistencia; no automatizar hechos por transcurso horario. |
| FD-04 | Turno → atención → preparar cobro; L-10/L-12 | FRONTEND_DEPENDENT_FIX si contratos existentes bastan; CONTRACT_CHANGE si exige semántica nueva. Clasificación condicional, no backend nuevo autorizado. | Reutilizar identidad/contexto; no cobrar por mera reserva o paso del tiempo. Verificar handoff sin duplicar atención/venta/cobro; si falta dominio, registrar dependencia y continuar independientes. |
| FD-05 | Consumos contextuales editables; L-15, fuente Actor A §03.3 | CONNECT_EXISTING sujeto a H04 y autoridad; no nueva aprobación de cantidades automáticas. | Sugerencia editable no es consumo confirmado. Verificar declaración, edición, extras, cantidades y efecto único al confirmar; no stock automático al abrir o terminar horario. |
| FD-06 | Retirar atendidos de pendientes; L-17 | REFINE, N1/N2 de presentación/consulta, con estados reales por verificar. | Conservar historial; atendido no significa cobrado. Comprobar vacío real, filtros/contadores y acceso a historia; no borrar registros para limpiar lista. |
| FD-07 | Feedback de confirmación; L-16/L-18 | N1/N2, RC aprobada; mecanismo técnico aún no congelado. | Distinguir éxito confirmado/fallo probado/incierto. No éxito por animación, ocultación de incertidumbre ni reintento ciego; probar recuperación e interrupción. |
| FD-08 | Avisos y Actividad; FB-H2-09, L-14 | Composición autorizada; CONNECT_EXISTING para fuentes vigentes. Nuevos eventos/push/reglas, si no existen, PRODUCT_GAP_REQUIRES_APPROVAL. | No inventar alertas. Verificar fuentes, contadores, distinción intervención/historia, permisos y deep links; no infinite scroll impuesto sin necesidad. |
| FD-09 | Cursos comercialmente completos; L-06/L-19 | COMPLETE de presentación sobre H07 vigente. `.pcs/architecture/c02-commercial-dependency.md:62` registra discovery de publicados y sesiones; no inscripción/pago. | Mantener DISCOVERY_ONLY; no matrícula/cobro académico. Verificar publicación/consulta existente y contenido pertinente, sin fixtures como negocio real. |
| FD-10 | Continuidad de borradores/selecciones y retorno; L-08/L-12, H3-07 | N1/N2, CONNECT_EXISTING; no persistencia universal aprobada. | Conservar contexto válido de actividad, limpiar al cambiar identidad/negocio cuando corresponda; probar recarga/error/retorno sin mezclar tenants o roles. |
| FD-11 | Salida accidental y queja de seguridad; L-07 | Observación de fricción; ENVIRONMENT/FRONTEND_DEPENDENT_FIX solo tras reproducción. No vulnerabilidad demostrada. | Reproducir acceso/salida en QA sin desactivar MFA, sesiones o autoridad server-side. No inferir fallo de seguridad del comentario ni corregir backend sin evidencia. |

### 10.1. Frontera de ejecución

CES-DEC-05: conectar capacidades existentes y corregir integración propia de CES ahora; diferir mejoras funcionales de dominio a Campaña 03 como deltas concretos. No se autoriza aquí material backend, migraciones, nuevos permisos, automatización de hechos físicos/económicos ni nuevos dominios. Una dependencia localizada no bloquea trabajos sin relación.

Para cada consumidor, vincular en los objetos siguientes: fuente/decisión → superficie → componente → consulta/mutación y permiso vigentes → prueba → evidencia → aceptación. Los criterios de este documento no reemplazan esa cadena ni constituyen ejecución de pruebas.

## 11. Baseline, preservación y condición de revisión

Antes de crear este documento se verificaron root Git, worktrees, rama, HEAD y `git status --short`. Root efectivo y rama coinciden con la recuperación: `feature/h09-global-reporting-implementation`, HEAD `85db6012eb250eab6f73325a80c7ac68d0832361`.

El working tree ya contenía numerosas modificaciones de frontend, API, contratos, configuración, pruebas y artefactos; `.pcs/` y otros archivos estaban untracked. Son cambios preexistentes/ajenos a este ownership y se preservan. La autorización nueva permite escribir únicamente este archivo; no staging, commit ni edición de otros registros.

Limitaciones de aceptación:

1. No hay runtime actual, mutaciones, comprobaciones API/DB, prueba de fluidez, accesibilidad ni responsive de esta recuperación.
2. Los resultados de sesiones previas son evidencia histórica con su alcance, no recertificación del árbol presente.
3. CES-D03/D04/D17 son parciales: faltan comparación por familia/prototipo, cobertura global, resolución localizada y revisión independiente.
4. Un revisor independiente debe contrastar autoridad, citas, relojes, alcance de extrapolaciones y deltas; no se atribuye PASS ni freeze mediante este documento.
5. Continuar unidades independientes bajo CES. Resolver los vacíos particulares antes de congelar sus consumidores, sin convertirlos en bloqueo general ni omitir requisitos.

**Veredicto de consolidación: PARTIAL / REVIEW_REQUIRED. No FULL PASS, no aceptación artística humana y no autorización de Campaña 02/03.**
