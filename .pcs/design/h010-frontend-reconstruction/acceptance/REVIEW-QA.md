# Revisión QA y auditoría de aceptación (DR-D19, F03)

> Estado: NOT_RUN. Pendiente de convocar a QA & Performance Agent y Acceptance Auditor.

## QA & Performance Agent verificaciones

- [ ] Cobertura de pruebas (Q01–Q12)
- [ ] Fixtures y datos QA
- [ ] Precondiciones de cada escenario
- [ ] Runners y comandos
- [ ] Assertions correspondientes a obligaciones materiales
- [ ] Entornos (local, QA, cloud)
- [ ] Evidencias vinculadas a cada veredicto
- [ ] Autorización y aislamiento (Q07)
- [ ] Persistencia de datos
- [ ] Escenarios negativos
- [ ] Cross-POV (QA-CROSS-POV.md)
- [ ] Rendimiento (baselines representativos)
- [ ] Publicación y rollback

## Acceptance Auditor verificaciones

- [ ] Grafo completo de cobertura (05-COVERAGE-GRAPH.json)
- [ ] Cada necesidad tiene: fuente, decisión, solución, composición, componentes, interacciones, operación, transformación, prueba, criterio
- [ ] Detección de contradicciones, referencias rotas, denominadores circulares, placeholders, decisiones no resueltas, dependencias no tratadas
- [ ] Existencia de un archivo ≠ evidencia de suficiencia

## Salida esperada

Informe independiente con veredicto PASS/FAIL/PARTIAL por cada condición del gate. El Acceptance Auditor no modifica código.
