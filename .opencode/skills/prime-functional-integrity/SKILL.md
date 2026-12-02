---
name: Prime Functional Integrity
description: Preservar contratos H01–H09, autorización, tenant isolation, seguridad e integridad mientras se reconstruye el frontend de AgendaTuTurno. Usar antes de cualquier cambio N1/N2, integración, mutación, caché o checkpoint Git.
metadata:
  opencode/autoinvoke: true
---

# PRIME · Functional Integrity

Gobierna **qué no se puede romper**. El rediseño ocurre sobre el producto real; esta skill protege los contratos H01–H09 y delimita los niveles de intervención.

## Límites de intervención

- **N1 Visual Experience:** composición, jerarquía, navegación, shell, componentes, tipografía, color, espaciado, iconografía, formularios, presentación de datos, motion, responsive, accesibilidad, copy, interacción. Autorización completa.
- **N2 Frontend Functional Integration:** rutas, consultas, adaptadores, estado, caché, invalidación, formularios, errores, feedback, recuperación, capacidades existentes, defectos frontend comprendidos. Autorizado **con verificación**.
- **N3 Business / Backend / Database:** reglas de negocio, contratos API, permisos, autenticación, RLS, transacciones, esquema, ledger financiero/de inventario, semántica de estados. **No autorizado** en esta campaña. Una necesidad aquí es *dependencia funcional*.

No modificar un contrato para simplificar la interfaz. No crear endpoints nuevos sin autorización. No simular capacidades inexistentes. No implementar F01.

## Invariantes H01–H09

- **H01 Identidad:** autoridad server-side, contextos, roles, permisos, privacidad, sesiones, revocación, separación entre negocios.
- **H02 Negocio:** configuración válida, elegibilidad, dependencias, estados.
- **H03 Agenda:** disponibilidad, temporalidad, reserva ≠ atención, cancelación/reprogramación, privacidad de reservas, invitado ≠ cliente registrado.
- **H04 Inventario:** ledger, trazabilidad, cantidades declaradas, finalidad de existencias, stock inicial ≠ gasto, discrepancia, compromisos, atribución.
- **H05 Finanzas:** venta ≠ cobro ≠ caja, pagos mixtos, correcciones, devoluciones, integridad, recuperación por `operationId`, idempotencia.
- **H06 Pedidos:** estados, compromisos, preparación, entrega, consecuencias.
- **H07 Cursos:** preservar `DISCOVERY_ONLY`; sin transacciones no aprobadas.
- **H08 Clientes/acuerdos:** asociación autorizada, privacidad, snapshots, atribución, `PAYABLE` ≠ `RECEIVABLE` sin neteo.
- **H09 Reporting:** temporalidad, indicadores, autorización, trazabilidad, `ZERO` ≠ `EMPTY` ≠ `NOT_CONFIGURED` ≠ `UNKNOWN`.

## Seguridad y contexto

- Authorization **server-side**; la UI solo refleja capacidades, nunca las sustituye.
- Tenant isolation: cambiar de negocio/rol invalida cachés, borradores y datos sensibles del contexto anterior. Deep links protegidos.
- No desactivar MFA, AAL, token invitado ni controles de identidad para facilitar pruebas.
- No exponer IDs internos, `operationId`, E.164, `CAP-*`, secretos ni datos privados en UI o evidencia.

## Mutaciones e integridad

- `draft → review → processing → éxito confirmado / fallo probado / incierto`.
- Idempotencia por `operationId`; timeout → **consultar** el intento original, nunca reintentar a ciegas.
- Concurrencia: no dobles reservas; rotación actualiza **solo al confirmar** y excluye al último profesional asignado cuando existe alternativa elegible.
- Cantidades y consumos: **declarados**, nunca inferidos del transcurso del turno. Sin transacciones conjuntas falsas si las operaciones son semánticamente independientes.
- Caché con invalidación explícita; sin fetch duplicado; sin feedback de éxito falso.

## Trazabilidad

Relacionar `ACTIVIDAD ↔ CAPACIDAD ↔ ACCIÓN ↔ SUPERFICIE TARGET ↔ COMPONENTE ↔ INTERACCIÓN ↔ TEST ↔ EVIDENCIA`. Ninguna capacidad material desaparece accidentalmente; ninguna superficie redundante se conserva por obligación.

## Checkpoints y regresiones

- Antes de escribir: verificar worktree, rama, HEAD, `git status --short`, cambios preexistentes.
- Preservar cambios ajenos; no restaurar, no limpiar, no reset, no push, no merge remoto, no deploy.
- Stagear por rutas explícitas; revisar `git diff --cached --name-only`.
- Diferenciar: regresión introducida por A03 · defecto preexistente · dependencia N3 · fallo ambiental · prueba no ejecutada · prueba válidamente excluida.
- Cerrar con `git diff --check`.

## Clasificación de dependencias

`INDEPENDENT_BACKEND_FIX` · `INDEPENDENT_DATABASE_FIX` · `FRONTEND_DEPENDENT_FIX` · `CONTRACT_CHANGE` · `CROSS_TRACK_DEPENDENCY` · `PRODUCT_GAP_REQUIRES_APPROVAL` · `ENVIRONMENT_DEPENDENCY`.

## Preguntas obligatorias

1. ¿ Este cambio toca N1, N2 o N3?
2. ¿Existe contrato/permiso que lo habilite?
3. ¿Puede duplicar un efecto financiero o de inventario?
4. ¿Qué caché o borrador se invalida al cambiar contexto?
5. ¿Es regresión nueva o defecto preexistente?

## Antipatrones

- Cambiar semántica para que la UI quede "más simple".
- Simular backend con mocks y declarar PASS.
- Reintentos financieros ciegos.
- Hardcodear consumos como configuración universal.
- Hardcodear códigos OTP productivos.
- Mezclar varios problemas independientes en un mismo lote.

## Criterios de cierre

- [ ] Alcance N1/N2 declarado por cambio; N3 registrado como dependencia.
- [ ] Invariantes H01–H09 intactas y comprobadas.
- [ ] Mutaciones idempotentes y sin efecto duplicado.
- [ ] Git verificado sin cambios fuera de alcance.
