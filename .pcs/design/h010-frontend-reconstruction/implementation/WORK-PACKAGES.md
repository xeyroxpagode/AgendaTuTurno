# Paquetes de implementación (DR-D16)

> Cortes verticales ejecutables. Cada corte contiene todo lo necesario para materializar una porción completa del producto. No implementar durante este dry run.

## Principio de corte

Cada corte es vertical: superficies + patrones + componentes + datos + interacciones + operaciones + navegación + estilos + eliminación de legacy + pruebas + evidencia.

No repetir la estrategia fallida de construir toda una biblioteca aislada antes de utilizarla. Los contratos compartidos se resuelven anticipadamente; su implementación se valida mediante consumidores reales.

## Corte 0 — Fundamentos y shell (requisito previo)

**Alcance:** Fundamentos visuales, tokens, CSS, primitivas CES, shell AppShell, navegación raíz, BottomNavigation, StaffHeader, staff-navigation, DayRail, StaffDestinations.

**Archivos:**
- `apps/web/src/app/globals.css`
- `apps/web/src/app/unified.css`
- `apps/web/src/app/ces-components.css`
- `apps/web/src/app/layout.tsx`
- `apps/web/src/app/(staff)/layout.tsx`
- `apps/web/src/components/AppShell.tsx`
- `apps/web/src/components/BottomNavigation.tsx`
- `apps/web/src/components/StaffHeader.tsx`
- `apps/web/src/components/staff-navigation.tsx`
- `apps/web/src/components/StaffDestinations.tsx`
- `apps/web/src/components/DayRail.tsx`
- `packages/ui/src/*`

**Dependencias:** Ninguna (nivel 0-1).

**Criterio de aceptación:** Shell renderiza correctamente para público y staff; navegación raíz por POV; typecheck y build web PASS.

**Ownership:** Orchestrator + Design Engineer.

---

## Corte 1 — Auth y contexto (requisito previo)

**Alcance:** Login, registro, recuperación, activación, cambio de contraseña (staff y cliente); contexto de negocio; cuenta staff; cuenta cliente.

**Archivos:**
- `apps/web/src/features/auth/*`
- `apps/web/src/features/access/*`
- `apps/web/src/features/account/*`
- `apps/web/src/features/client-auth/*`
- Rutas: `/login`, `/activate`, `/recover`, `/reset-password`, `/cliente/ingresar`, `/cliente/registro`, `/cliente/recuperar`, `/cliente/cuenta`, `/context`, `/account/*`

**Dependencias:** Corte 0.

**Criterio de aceptación:** Login staff y cliente funcionan; contexto de negocio se resuelve; cuatro cuentas QA pueden autenticarse.

**Ownership:** Implementation Agent + QA.

---

## Corte 2 — Barber (vertical completo)

**Alcance:** B01–B14: Inicio y jornada, Agenda, Detalle de turno, Atención, Walk-in, Servicios, Insumos, Finalización, Inventario, Historial, Economía/caja, Horarios, Ausencias, Perfil.

**Archivos:**
- `apps/web/src/features/agenda/*` (vista Barber)
- `apps/web/src/features/attendance/*`
- `apps/web/src/features/inventory/*` (vista Barber)
- `apps/web/src/features/schedules/*`
- `apps/web/src/features/absence/*`
- `apps/web/src/features/professionals/*` (vista Barber)
- Rutas: `/agenda`, `/attendance`, `/historial`, `/insumos`, `/inventario`, `/services`, `/services/[serviceId]`, `/team/[staffMemberId]/schedule`, `/team/[staffMemberId]/economia`, `/absences`, `/account/schedule`, `/account/professional`

**Dependencias:** Corte 0, Corte 1.

**Datos:** H03 agenda, H04 consumos, H01 autenticación Barber.

**Criterio de aceptación:** Recorrido completo Barber (agenda → detalle de turno → atención → consumos → finalización) verificado en runtime; fidelidad visual vs prototipo Barber.

**Ownership:** Implementation Agent + Product & UX Designer.

---

## Corte 3 — Reception (vertical completo)

**Alcance:** R01–R17: Inicio operativo, Agenda diaria, Nuevo turno, Ticket editable, Detalle de turno, Reprogramación, Llegada, Cancelación, Walk-in, Atención, Cobros, Caja, Nueva venta, Clientes, Pedidos, Inventario, Perfil/notificaciones.

**Archivos:**
- `apps/web/src/features/agenda/*` (vista Reception)
- `apps/web/src/features/finance/*` (Reception cash)
- `apps/web/src/features/inventory/*` (vista Reception)
- `apps/web/src/features/clients/*`
- `apps/web/src/features/orders/*`
- `apps/web/src/features/booking/*`
- Rutas: `/agenda`, `/caja`, `/cobro`, `/cobro-incierto`, `/attendance`, `/historial`, `/inventario`, `/clients`, `/mas`, `/ventas`, `/ventas/[id]`, `/correcciones`, `/inventario/[...path]`

**Dependencias:** Corte 0, Corte 1.

**Datos:** H03 reservas, H05 caja/cobro, H04 inventario, H06 pedidos.

**Criterio de aceptación:** Recorrido completo Reception (nuevo turno → llegada → atención → cobro → cierre caja) verificado en runtime.

**Ownership:** Implementation Agent + Product & UX Designer.

---

## Corte 4 — Owner (vertical completo)

**Alcance:** O01–O17: Resumen, Agenda, Equipo, Personal, Horarios/ausencias, Servicios/oferta, Inventario productos, Inventario insumos, Movimientos, Finanzas, Caja/reporting, Pedidos, Cursos, Clientes, Acuerdos/obligaciones, Notificaciones, Configuración.

**Archivos:**
- `apps/web/src/features/team/*`
- `apps/web/src/features/finance/*` (vista Owner)
- `apps/web/src/features/economy/*`
- `apps/web/src/features/courses/*`
- `apps/web/src/features/reporting/*`
- `apps/web/src/features/history/*`
- Rutas: `/resumen`, `/team`, `/team/professionals`, `/team/economia`, `/team/[staffMemberId]/*`, `/services`, `/services/new`, `/services/[serviceId]`, `/services/categories`, `/inventario`, `/clients`, `/cursos`, `/ventas`, `/finanzas`, `/mas`, `/absences`, `/account/economia`

**Dependencias:** Corte 0, Corte 1.

**Datos:** H01–H09 (autorización Owner completa, H09 reporting).

**Criterio de aceptación:** Recorrido completo Owner (resumen → equipo → finanzas → inventario → cursos) verificado en runtime.

**Ownership:** Implementation Agent + Product & UX Designer.

---

## Corte 5 — Client (vertical completo)

**Alcance:** C01–C18: Entrada directa, Inicio comercial, Servicios/variantes, Profesionales, Galería, Disponibilidad, Reserva full-screen, Datos cliente, Productos adicionales, Revisión editable, Confirmación, Gestión privada, Reprogramación, Cancelación, Productos, Cursos, Mis cosas, Cuenta/auth/recuperación.

**Archivos:**
- `apps/web/src/features/public-store/*`
- `apps/web/src/features/client-auth/*`
- `apps/web/src/features/orders/*` (vista Cliente)
- Rutas: `/`, `/reservar`, `/mis-reservas`, `/cursos/publicos`, `/productos`, `/productos/[sku]`, `/pedidos/[id]`, `/cliente/ingresar`, `/cliente/registro`, `/cliente/recuperar`, `/cliente/cuenta`, `/cliente/mis-reservas`, `/cliente/mis-cosas`

**Dependencias:** Corte 0, Corte 1. **Además:** dependencia comercial mínima (c02-commercial-dependency.md, propuesta — migración QA mínima, media/galería, autoridad de publicación). No bloquear el corte si la dependencia comercial no está aprobada; documentar como requisito post-Campaña 02.

**Datos:** H02 catálogo, H03 quote/reserva, H01 client auth, H06 intención de productos, H07 discovery cursos.

**Criterio de aceptación:** Recorrido completo Client (descubrimiento → reserva guiada → confirmación → mis-cosas) verificado en runtime; carácter comercial/editorial preservado (no panel Staff).

**Ownership:** Implementation Agent + Product & UX Designer.

---

## Corte 6 — Superficies transversales y QA

**Alcance:** Estados de carga, vacíos, errores, feedback, confirmaciones, overlays, acces denegado, responsive, accesibilidad, pruebas Q01–Q12, cuentas QA, fixtures.

**Archivos:** Todos los archivos de estado (LoadingState, ErrorState, etc. ya en packages/ui), tests, playwright specs, fixtures.

**Dependencias:** Todos los cortes anteriores.

**Criterio de aceptación:** Q01–Q12 PASS; cuatro cuentas QA verificadas; accesibilidad WCAG 2.2 AA; responsive 320–1440.

**Ownership:** QA & Performance Agent.

---

## Corte 7 — Publicación y rollback

**Alcance:** render.yaml, variables de entorno, build, health checks, rollback strategy, cuatro cuentas remotas.

**Archivos:** `render.yaml`, scripts de despliegue, documentación de publicación.

**Dependencias:** Corte 6.

**Criterio de aceptación:** Build exitoso; health check /health responde; rollback documentado.

**Ownership:** Orchestrator + QA.

**Nota:** No ejecutar push ni despliegue durante este dry run. Este corte se prepara documentalmente para la implementación posterior.
