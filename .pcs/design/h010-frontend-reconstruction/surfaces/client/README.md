# Composiciones TARGET — Client (C01–C18) (DR-D12)

> Fuente: c02-four-pov-resolution.md tabla de superficies (filas C-*), prototipo YoungKingZ-Client-Design/src/client. Estado: contratos especificados, dependencia comercial mínima pendiente (c02-commercial-dependency.md).

## Alcance
18 grupos funcionales: C01 Entrada directa, C02 Inicio comercial, C03 Servicios y variantes, C04 Profesionales, C05 Galería de trabajos, C06 Disponibilidad, C07 Reserva full-screen, C08 Datos del cliente, C09 Productos adicionales, C10 Revisión editable, C11 Confirmación, C12 Gestión privada, C13 Reprogramación, C14 Cancelación, C15 Productos, C16 Cursos, C17 Mis cosas, C18 Cuenta/auth/recuperación.

## Composiciones por grupo (destacados)

### C01 — Entrada directa al negocio identificado
- Contexto de negocio ya determinado → hero fotografía/copy del negocio → CTA
- No landing de selección si ya existe contexto
- Ruta: `/reservar` (public), o ruta con businessId

### C02 — Inicio comercial (C-HOME · C/screens/home.tsx)
- Identidad del negocio → hero fotografía/copy → servicios → profesionales/trabajos → productos → cursos/información
- Componentes: CommercialHeader, HeroMedia, ServiceRow, ProfessionalCard/Gallery, ProductPreview, CoursePreview
- Ruta: `/` o `/productos` (public)
- Datos: Catálogo H02/H06/H07 + dependencia media

### C03 — Servicios y variantes (C-SERVICE)
- Lista editorial y detalle de servicio/variantes con precio/duración/condiciones
- Reservar conserva servicio
- Cambiar variante recalcula quote por servidor

### C04 — Profesionales (C-PROFESSIONAL)
- Retrato, presentación, servicios/trabajos, galería
- Reservar con profesional seleccionado

### C05 — Galería de trabajos
- Galería editorial, no grid administrativo

### C06 — Disponibilidad
- Próxima disponibilidad

### C07 — Reserva full-screen (C-GUIDED · C/screens/booking-flow.tsx)
- Cinco decisiones: Servicio → Profesional → Fecha/hora → Productos → Revisión
- Resultado aparte
- Revisión editable, autenticación contextual, retorno desde MFA
- Ruta: `/reservar` (public, full-screen)
- Datos: H03 quote/reserva/invitado/recuperación + H01 client auth; productos aquí intención (no H06 confirmado)

### C08 — Datos del cliente
- Datos de cliente para reserva

### C09 — Productos adicionales e intenciones autorizadas
- Intenciones de productos sin efectos comerciales no autorizados

### C10 — Revisión editable
- Ticket editable antes de confirmar

### C11 — Confirmación
- Confirmación de reserva

### C12 — Gestión privada (C-MY-THINGS · C/screens/mis-cosas/reservas/pedidos)
- Próximo turno, solicitudes/pedidos, historial
- Reprogramación/cancelación en entidad
- Ruta: `/cliente/mis-reservas`, `/cliente/mis-cosas` (cliente autenticado)

### C13 — Reprogramación
- Reprogramación de reserva

### C14 — Cancelación
- Cancelación de reserva

### C15 — Productos (C-PRODUCT)
- Catálogo fotográfico, variantes/detalle/cantidad
- Intención ≠ pedido confirmado

### C16 — Cursos (C-COURSE)
- Oferta publicada y sesiones/información/contacto
- Sin prometer inscripción/pago

### C17 — Mis cosas
- Gestión personal

### C18 — Cuenta, autenticación y recuperación
- `/cliente/ingresar`, `/cliente/registro`, `/cliente/recuperar`, `/cliente/cuenta`, `/cliente/seguridad/...`

## Principios de diseño Client
- Carácter comercial y editorial (no panel Staff)
- Entrada directa a barbería cuando contexto ya identificado
- Descubrimiento de productos y cursos
- Ancho comercial máx 1200px, hero fotográfico editorial
- Reserva desktop: main minmax(0,640px) + resumen contextual hasta 320px; mobile una etapa visible

## Rutas efectivas
`/`, `/reservar`, `/mis-reservas`, `/cursos/publicos`, `/productos`, `/productos/[sku]`, `/pedidos/[id]`, `/cliente/ingresar`, `/cliente/registro`, `/cliente/recuperar`, `/cliente/cuenta`, `/cliente/mis-reservas`, `/cliente/mis-cosas`

## Dependencia comercial mínima (pendiente)
- c02-commercial-dependency.md: propuesta de dos tablas pequeñas (business.commercial_profiles, team.professional_works) + media/galería
- NO implementar durante dry run; documentar como requisito para implementación posterior

## Disposición (DR02)
Cada superficie se clasifica KEEP/COPY/ADAPT/CORRECT/COMPLETE/CREATE/MERGE/REMOVE.

## Pruebas
- Q04: superficies Client (home, reserva, productos, mis-cosas)
- Q05: recorrido completo Client (descubrimiento → reserva → confirmación → mis-cosas)
- Q06: Cross-POV (Client reserva → Barber/Reception/Owner observan)
- Q07: autorización Client (invitado vs registrado, MFA)
- Q08: fidelidad visual vs prototipo Client
- Q10: responsive comercial 320–1440
