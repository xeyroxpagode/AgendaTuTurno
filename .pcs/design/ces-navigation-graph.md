# CES — Grafo global de navegación y acciones (T01.08 · CES-D12)

Fecha: 2026-12-08. Autoridad: contrato maestro CES §12.6. Estado: IN_PROGRESS (especificación, no materialización).
Formato por arista: Origen → Destino · Condición de acceso · Comportamiento de retorno · SobreOverlay (sí/no) · Persistencia al volver.

Cada conexión indica su condición de acceso y el comportamiento del retorno. No existe superficie válida sin forma autorizada de acceso, ni destino sin composición correspondiente.

---

## 1. Owner

### Raíces
- Inicio (raíz) → Resumen · Público para OWNER/STAFF con grants · Retorno: nulo (raíz)
- Inicio → Equipo · OWNER/STAFF iam.staff.read · Retorno: a Inicio
- Inicio → Inventario · OWNER/STAFF inventory.read · Retorno: a Inicio
- Inicio → Finanzas · OWNER/STAFF cash.read/sales.read/obligations.read · Retorno: a Inicio
- Inicio → Más · OWNER/STAFF · Retorno: a Inicio

### Resumen / Finanzas (F01–F73)
- Finanzas Resumen (F01) → Período (F04) · cash.read · Retorno: a Resumen, período conservado
- Finanzas Resumen → Movimientos (F02) · cash.read/sales.read · Retorno: a Resumen, filtros conservados
- Finanzas Resumen → Pendientes (F03) · obligations.read · Retorno: a Resumen, filtros conservados
- Movimientos → Detalle movimiento (F08) · lectura · Retorno: a Movimientos, scroll preservado
- Pendientes → Detalle obligación (F25) · obligations.read · Retorno: a Pendientes
- Pendientes → Vencimientos (F61) · obligations.read · Retorno: a Pendientes
- Acciones financieras (F05) → Sheet acciones: cobro (F17), venta (F12), gasto (F35), pago (F26), retiro (F40), traslado (F42), cuenta por cobrar (F33), revisar operaciones (F64) · overlay, cierre con dirty pregunta descarte
- Venta (F12/F13–F16/F65) → Selección atención/cliente · sales.create/clients.read · Retorno: a Venta, selección conservada
- Venta → Incorporar productos (F14) · sales.create · Retorno: a Venta, líneas conservadas
- Venta → Revisar venta (F16) · sales.create · Retorno: a Venta, borrador en sessionStorage
- Cobro (F17–F21/F68/F69) → medios de pago · sales.confirm/payments.read · Retorno: a Cobro, borrador conservado si operación incierta
- Cobro → Detalle de cobro (F21) · lectura · Retorno: a Cobro
- Corrección venta (F22) / Reintegro (F23) → motivo/importe · sales.correct/money.refund · Retorno: a origen, operación incierta consultada por operationId
- Pago obligación (F26) / Liquidación P2 (F27) / Handoff liquidación (F58) / Handoff compra (F59) → medios · obligations.pay · Retorno: a obligaciones/origen
- Anticipo/Seña/Crédito (F29–F32/F72) → tipo/importe/cliente · sales.create/obligations.read · Retorno: a Finanzas
- Gastos (F34–F36/F39) → concepto/importe/categoría · cash.movement.create · Retorno: a Finanzas
- Caja (F40–F51/F67) → Abrir/Gasto/Ingreso/Movimiento manual/Arqueo/Cierre/Relevo · cash.open/close/movement.create · Retorno: a Caja, sesión conservada
- Caja → Detalle de movimiento (CashDetail) · lectura · Retorno: a Caja
- Fondos de terceros (F53/F54) → origen/destinatario/importe · cash.movement.create · Retorno: a Caja
- Corrección financiera/Recuperación/Historial (F55–F57) → operación/motivo/importe · money.refund · Retorno: a caja/historial
- Categorías (F62) → crear/editar · obligations.read · Retorno: a categorías, cambios sin guardar protegidos
- Permisos financieros (F63) → otorgar/revocar · iam.manage · Retorno: a permisos, server-side enforcement
- Comprobantes (F70) → detalle · cash.read/sales.read · Retorno: a comprobantes
- Autorizaciones (F71) → aprobar/rechazar · obligations.manage · Retorno: a autorizaciones

### Equipo / Personal (21 valores)
- Directorio → Perfil (profile) · iam.staff.read · Retorno: a Directorio, filtro conservado
- Directorio → Nuevo miembro (new) · iam.staff.write · Retorno: a Directorio
- Perfil → Editar perfil (profile-edit) · iam.staff.write · Retorno: a Perfil, cambios conservados si dirty
- Perfil → Actividad (activity-detail) · attendance.read/economy.self.read · Retorno: a Perfil, pestaña conservada
- Perfil → Economía propia (settlements/operations/payment) · economy.self.read · Retorno: a Perfil
- Perfil → Horario (schedule) · schedules.self.read · Retorno: a Perfil, semana conservada
- Horario → Ausencias (exceptions) · absence.read · Retorno: a Horario
- Ausencias → Nueva solicitud (absence-form) · absence.manage · Retorno: a Ausencias, borrador si dirty
- Perfil → Servicios (services) · catalog.read/staff-services.self.read · Retorno: a Perfil
- Servicios → Editar servicio · catalog.manage · Retorno: a Servicios
- Acuerdos (agreement/edit/review/history) → crear/editar/revisar · economy.settlement.read/economy.self.read · Retorno: a Acuerdos, borrador si dirty
- Liquidaciones/Operaciones/Pago (settlements/operations/payment) → detalle · economy.settlement.read/economy.self.read · Retorno: a liquidaciones
- Acceso (access) → Vincular cuenta · iam.manage · Retorno: a Acceso
- Acceso → Desactivar cuenta (deactivate) · iam.manage · Retorno: a Acceso, último Owner protegido
- Permisos (permissions/responsibilities) → editar · iam.manage · Retorno: a permisos, cambios protegidos

### Inventario (I1–I44)
- Inventario raíz → Detalle artículo (I8–I13) · inventory.read · Retorno: a raíz, filtro conservado
- Inventario raíz → Nuevo artículo (I5–I7) · inventory.manage · Retorno: a raíz, borrador si dirty
- Inventario raíz → Ubicaciones (I14) / Movimientos (I15–I17) · inventory.read/operate · Retorno: a raíz
- Ubicaciones → Detalle movimiento (I16) · lectura · Retorno: a Ubicaciones
- Movimientos → Registrar movimiento (I17) · inventory.operate · Retorno: a Movimientos, borrador si dirty
- Recepción/Compra (I18–I21) → líneas/recepción · inventory.operate/manage · Retorno: a recepción, borrador si dirty
- Consumo (I22–I24) → seleccionar atención · inventory.consume/attendance.read · Retorno: a consumo, atención vinculada conservada
- Traslado/Recuento/Pérdida/Cuarentena/Destino (I25–I30) → origen/destino/cantidad/motivo · inventory.operate/adjust · Retorno: a origen, operación incierta por operationId
- Pedidos (I31–I37) → detalle/preparar/listo/cobrar/entregar/cancelar · inventory.operate/orders.read/sales.read · Retorno: a pedidos, estado conservado
- Devoluciones/Faltante/Ubicación/Resultado (I38–I44) → operación/motivo · inventory.operate/adjust/sales.read · Retorno: a origen, operación incierta por operationId

### Más (M1–83)
- Más → Clientes (M02–M14) · clients.read/manage · Retorno: a Más, búsqueda conservada
- Clientes → Ficha/Alta/Edición/Fusión · clients.manage · Retorno: a Clientes, borrador si dirty
- Más → Servicios (M15–M25) · catalog.read/manage · Retorno: a Más
- Servicios → Crear/editar servicio · catalog.manage · Retorno: a Servicios, borrador si dirty
- Más → Cursos (M26–M42) · courses.read · Retorno: a Más, DISCOVERY_ONLY
- Cursos → Detalle/Sesiones/Instructor · courses.read · Retorno: a Cursos
- Más → Presencia/Promociones (M43–M54) · catalog.read/manage · Retorno: a Más
- Promociones → Crear/editar/pausar/finalizar · catalog.manage · Retorno: a Promociones, borrador si dirty
- Más → Horarios (M55–M65) · schedules.read/manage · Retorno: a Más, semana conservada
- Horarios → Excepciones/Reglas/Anticipación · schedules.manage · Retorno: a Horarios, borrador si dirty
- Más → Configuración (M66–M75) · iam.manage · Retorno: a Más
- Configuración → Datos cuentas/capacidades/permisos/suspender · iam.manage · Retorno: a Configuración, cambios protegidos
- Más → Actividad (M76–M83) · obligations.read/cash.read · Retorno: a Más
- Actividad → Avisos/Detalle · lectura · Retorno: a Actividad

### Agenda (18 valores)
- Agenda → Detalle de turno · bookings.read · Retorno: a Agenda, filtro conservado
- Agenda → Nuevo turno (servicio/profesional/fecha/hora/cliente/revisión) · bookings.create · Retorno: a Agenda, borrador en sessionStorage
- Detalle → Reprogramar/Cancelar/Ausencia · bookings.override.*/no_show · Retorno: a Detalle/Agenda, operación incierta por operationId
- Detalle → Registrar atención (atención presencial) · attendance.register · Retorno: a Detalle, estado conservado

---

## 2. Barber

### Raíces
- Agenda (raíz) · BARBER bookings.read · Retorno: nulo
- Agenda → Insumos · BARBER inventory.read · Retorno: a Agenda
- Agenda → Más · BARBER · Retorno: a Agenda

### Agenda
- Agenda → Detalle de turno (reservation) · bookings.read · Retorno: a Agenda, fecha conservada
- Agenda → Nuevo turno / Reprogramar (booking) · bookings.create/override.reschedule · Retorno: a Agenda, borrador si dirty
- Agenda → Atención presencial (walkin) · attendance.register · Retorno: a Agenda
- Detalle de turno → Finalizar atención (attendance) · attendance.register/inventory.consume · Retorno: a Detalle, estado conservado
- Detalle → Ver cliente (client) · clients.read · Retorno: a Detalle
- Detalle → Atención vinculada (attendance) · attendance.read · Retorno: a Detalle
- Sheets: filtros (todos/confirmadas/atendidas/canceladas), servicios, clientes, tiempo (horario), materiales, calendario · overlay, cierre con selección aplicada

### Insumos
- Insumos → Detalle artículo (inventory-item) · inventory.read · Retorno: a Insumos, filtro conservado
- Detalle artículo → Registrar consumo (movement-form) · inventory.consume · Retorno: a Detalle, operación incierta por operationId

### Más
- Más → Perfil / Editar perfil · iam.staff.read/write · Retorno: a Más
- Más → Mi horario (schedule) · schedules.self.read · Retorno: a Más, semana conservada
- Más → Ausencias y cambios · absence.read/manage · Retorno: a Más, borrador si dirty
- Más → Mi historial · attendance.read/economy.self.read · Retorno: a Más, pestaña conservada
- Overlays: avisos (notifications) · overlay, cierre al marcar leído; resultado de operación (result) · overlay, cierre tras verificar

---

## 3. Reception

### Raíces
- Agenda (raíz) · RECEPCIONISTA bookings.read · Retorno: nulo
- Agenda → Caja · RECEPCIONISTA cash.read · Retorno: a Agenda, intención de cobro conservada si borrador
- Agenda → Inventario · RECEPCIONISTA inventory.read · Retorno: a Agenda
- Agenda → Más · RECEPCIONISTA · Retorno: a Agenda

### Agenda
- Agenda → Detalle de turno (TurnoDetalle) · bookings.read · Retorno: a Agenda, filtro conservado
- Detalle → Registrar llegada · bookings.arrival/self.arrival · Retorno: a Detalle, estado Presente
- Detalle → Registrar atención realizada · attendance.register · Retorno: a Detalle, atención vinculada
- Detalle → No se presentó (no-show) · bookings.no_show/self.no_show · Retorno: a Detalle, estado Ausente
- Detalle → Reprogramar/Cancelar · bookings.override.* · Retorno: a Detalle, operación incierta por operationId
- Agenda → Nuevo turno (ReservaFlow/ClientePicker) · bookings.create/clients.read · Retorno: a Agenda, borrador en sessionStorage
- Sheets: filtros, fecha, profesional, estado · overlay, cierre con filtros aplicados

### Caja
- Caja → Abrir caja / Gasto / Ingreso / Cierre / Nueva venta · cash.open/close/movement.create/sales.create · Retorno: a Caja, sesión conservada
- Caja → Checkout (pago mixto) · sales.create/payments.read · Retorno: a Caja, borrador de venta conservado
- Caja → Historial de movimientos · cash.read · Retorno: a Caja
- Caja → Detalle de movimiento (CashDetail) · lectura · Retorno: a Caja

### Inventario
- Inventario → Productos/Insumos/Pedidos · inventory.read · Retorno: a Inventario, vista conservada
- Inventario → Detalle artículo · lectura · Retorno: a Inventario
- Inventario → Ingreso de mercadería · inventory.operate · Retorno: a Inventario, operación incierta por operationId
- Inventario → Detalle de pedido · orders.read · Retorno: a Pedidos

### Más
- Más → Clientes/Servicios/Cursos/Cuenta · clients.read/catalog.read/courses.read · Retorno: a Más
- Más → Clientes → Ficha/turnos/pedidos · clients.read/bookings.read/orders.read · Retorno: a Clientes

### Shell (sobre todas las raíces)
- Cabecera → Notificaciones (overlay) · obligations.read · Retorno: a raíz activa
- Cabecera → Cuenta (overlay) · iam.staff.read · Retorno: a raíz activa
- Cabecera → Más (destinos secundarios) · clientes/servicios/cursos/cuenta · Retorno: a raíz activa

---

## 4. Client

### Pública (sin cuenta obligatoria)
- Inicio (raíz) · público · Retorno: nulo
- Inicio → Trabajos · público · Retorno: a Inicio
- Trabajos → Detalle de trabajo · público · Retorno: a Trabajos, servicio conservado para reserva
- Inicio → Servicios · público · Retorno: a Inicio
- Servicios → Detalle de servicio · público · Retorno: a Servicios
- Inicio → Profesionales · público · Retorno: a Inicio
- Profesionales → Detalle profesional · público · Retorno: a Profesionales
- Inicio → Información · público · Retorno: a Inicio
- Inicio → Reservar (servicio/profesional/fecha) · público/bookings.create · Retorno: a Inicio, selección en URL
- Reservar → Reserva / Resultado · bookings.create · Retorno: a Mis reservas o Inicio
- Inicio → Productos · público · Retorno: a Inicio
- Productos → Detalle producto · público · Retorno: a Productos
- Productos → Cesta · público · Retorno: a Productos, cesta en sesión
- Cesta → Solicitud de pedido · orders.read · Retorno: a Cesta, solicitud conservada
- Solicitud → Resultado · órdenes · Retorno: a Mis pedidos o Inicio
- Inicio → Cursos · público · Retorno: a Inicio
- Cursos → Detalle curso · público · Retorno: a Cursos, DISCOVERY_ONLY

### Autenticada (invitado o registrado)
- Mis cosas → Mis reservas · bookings.read · Retorno: a Mis cosas
- Mis reservas → Detalle de reserva · bookings.read · Retorno: a Mis reservas
- Detalle → Reprogramar/Cancelar · bookings.override.* · Retorno: a Detalle, operación incierta por operationId
- Mis cosas → Perfil · clients.read/manage · Retorno: a Mis cosas
- Perfil → Editar perfil · clients.manage · Retorno: a Perfil, cambios si dirty
- Perfil → Cambiar teléfono · clients.manage · Retorno: a Perfil, verificación OTP
- Ingresar / Registro / Verificar / Recuperar · público · Retorno: a Inicio o Mis cosas según rol
- Acceso privado (token de reserva invitado) · público · Retorno: a reserva de invitado

---

## 5. Reglas de retorno y overlays

- El retorno conserva foco, scroll, filtro, selección y entidad si siguen válidos (T01.07 continuidad).
- Cambio de usuario o negocio invalida el contexto ajeno (H01 aislamiento).
- Los overlays (sheets/diálogos) devuelven el foco al disparador al cerrarse (F08).
- Cierre de sheet con borrador sucio pregunta descarte si el riesgo lo justifica (F08).
- No hay overlays encadenados sin razón funcional (REJ-05).
- Cambiar de raíz no apila "Más" como regreso obligado (REJ-05).
- Cada destino de navegación tiene una composición correspondiente (no destino sin superficie).

## 6. Condiciones de acceso por nivel

Para cada acción material se identifica: Identidad (contexto autenticado/público), Business scope (negocio), Role (OWNER/BARBER/RECEPCIONISTA/Cliente), Grant (delegación específica), Resource scope (entidad), Lifecycle state (estado permitido), Data visibility (información), Action availability (controles), Denial behavior (respuesta sin autorización), Enforcement (contrato real server-side H01–H09). La UI solo refleja capacidades, nunca sustituye el backend (H01).
