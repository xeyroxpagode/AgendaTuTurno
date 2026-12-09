# CES — Contratos Client Inicio/Descubrimiento (T01.08 · CES-D11 complementario)

Fecha: 2026-12-08. Formato igual a ces-surface-contracts.md.

---

## CES-SUR-CLIENT-HOME — Client · Inicio (portada comercial)

Surface ID: CES-SUR-CLIENT-HOME
POV: Client
Capability IDs: public.read, bookings.create
Activity IDs: descubrir-negocio, ver-servicios, ver-profesionales, reservar-turno, ver-productos, ver-cursos
Source: C ClientApp (home, router /); apps/web/src/features/public-store/Storefront.tsx; .pcs/design/ces-inventory.md §6; L-06, L-19
Decision IDs: L-06, L-19, REJ-02, REJ-10, HIST-02, HIST-03
Classification: ADAPT (portada editorial Client; componentes canónicos F12 compartidos con Staff)
Entry conditions: acceso público `/` o `/?tienda=1&businessId=...`; sin cuenta obligatoria.
Composition:
  1. Header: palabra de marca "AgendaTuTurno", acceso staff independiente.
  2. Hero de portada: negocio, ubicación, tagline, botón "Reservar turno" o cerrado.
  3. Cambiar barbería (si directorio múltiple).
  4. Sección Servicios (desglose con profesionales que lo realizan).
  5. Sección Quién te atiende (tarjetas de profesional con servicios elegibles).
  6. Sección Productos (vista previa, 3 primeros).
  7. Sección Cursos (descubrimiento, discovery-only, sin matrícula).
  8. Footer: buscar reserva de invitado, ingresar a cuenta.
Component IDs: CommercialHero (F12), ServicePreview (F12), ProfessionalPreview (F12), ProductPreview (F12), CoursePreview (F12), Button (F02), Link, EmptyState (F06).
Content rules: nombre, tagline, ubicación, servicios, profesionales, productos, cursos; no inventar datos comerciales reales; fallbacks honestos sin datos ficticios.
Geometry: móvil 390px columna única; desktop 1280px/1440px hero lado a lado + secciones en grid; target táctil 44–48px.
Data contract: negocio, servicios, profesionales, productos, cursos desde APIs públicas reales; lectura sin autenticación obligatoria.
Actions: reservar turno; ver catálogo productos; ver cursos; cambiar barbería; buscar reserva invitado; ingresar cuenta.
Authorization: público para lectura; bookings.create para reserva (invitado o autenticado); server-side (H01/H03).
State model: loading, empty, error, normal.
Navigation: servicio → detail; profesional → detail; producto → detail; curso → discovery; reserva → flujo de reserva; cuenta → login/registro.
Interaction: enlace de servicio/profesional conserva contexto de selección; botón reservar principal.
Motion: transición de página nativa Next.js; reduced motion respeta preferencia; sin animación artificial de entrada.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: selección de servicio/profesional conservada en URL (deep link); error de carga con reintentar.
Implementation mapping: apps/web/src/features/public-store/Storefront.tsx; apps/web/src/features/public-store/CommercialComponents.tsx; C ClientApp home.
Acceptance: portada carga servicios/productos/cursos reales; reserva habilitada si bookingOpen; estados vacío/error; teclado; reduced motion; comparación visual vs prototipo Client; no matrícula/cobro académico (H07 DISCOVERY_ONLY).

---

## CES-SUR-CLIENT-WORKS — Client · Trabajos y detalle de trabajo (trabajos / trabajos/:workId)

Surface ID: CES-SUR-CLIENT-WORKS
POV: Client
Capability IDs: public.read
Activity IDs: descargar-trabajos, ver-detalle-trabajo, reservar-desde-trabajo
Source: C src/client/screens/home.tsx (WorksScreen, WorkDetailScreen); apps/web/src/features/public-store/Storefront.tsx; .pcs/design/ces-inventory.md §6
Decision IDs: L-06, REJ-02
Classification: ADAPT (descubrimiento de trabajos públicos)
Entry conditions: desde inicio "/trabajos" o desde detalle de trabajo "/trabajos/:workId"; público.
Composition:
  1. Lista de trabajos publicados: título, imagen o fallback, fecha.
  2. Detalle de trabajo público: descripción, servicios relacionados.
  3. Entrada contextual a reserva conservando servicio.
Component IDs: EntityRow (F06), ImageUpload (F07), Button (F02), Link, EmptyState (F06).
Content rules: trabajo, descripción, servicios relacionados; sin likes/comentarios/seguidores.
Geometry: móvil 390px lista/detalle; desktop 1280px/1440px grid; fila mínima 44–48px.
Data contract: trabajos desde API pública; lectura real.
Actions: ver lista; ver detalle; reservar desde trabajo; volver a inicio.
Authorization: public.read; server-side (H01).
State model: loading, empty, normal, error.
Navigation: detalle trabajo → reserva con servicio preservado; volver a inicio.
Interaction: fila de trabajo táctil; enlace a reserva conserva contexto.
Motion: transición de detalle; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: error de carga con reintentar.
Implementation mapping: apps/web/src/features/public-store/Storefront.tsx; C WorksScreen/WorkDetailScreen.
Acceptance: lista vacía/uno/muchos; detalle; reservar desde trabajo; teclado; reduced motion; comparación visual vs prototipo Client.

---

## CES-SUR-CLIENT-SERVICES-PROFESSIONALS — Client · Servicios y profesionales (servicios / profesionales / profesionales/:id)

Surface ID: CES-SUR-CLIENT-SERVICES-PROFESSIONALS
POV: Client
Capability IDs: public.read, catalog.read
Activity IDs: ver-servicios, ver-profesionales, reservar-desde-servicio, reservar-desde-profesional
Source: C src/client/screens/home.tsx (ServicesScreen, ServiceDetailScreen, ProfessionalsScreen, ProfessionalScreen); apps/web/src/features/public-store/Storefront.tsx; .pcs/design/ces-inventory.md §6
Decision IDs: L-06, REJ-02
Classification: ADAPT (catálogo de servicios y profesionales públicos)
Entry conditions: desde inicio "/servicios" o "/profesionales" o detalle; público.
Composition:
  1. Lista de servicios: nombre, duración, precio, profesionales que lo realizan.
  2. Detalle de servicio: descripción, condiciones, profesionales elegibles.
  3. Lista de profesionales: nombre, título, bio, servicios elegibles, imagen o iniciales.
  4. Perfil profesional: detalle, servicios, disponibilidad pública.
  5. Botón reservar desde servicio o profesional.
Component IDs: ServicePreview (F12), ProfessionalPreview (F12), EntityRow (F06), Amount (F07), Button (F02), Link, EmptyState (F06).
Content rules: servicio, duración, precio, profesionales; profesional, bio, servicios elegibles; imagen pública o fallback con iniciales.
Geometry: móvil 390px lista/detalle; desktop 1280px/1440px grid; fila mínima 44–48px.
Data contract: servicios desde /v1/public/*; profesionales desde /v1/public/*; lectura real.
Actions: ver lista servicios; ver detalle servicio; ver lista profesionales; ver detalle profesional; reservar; volver a inicio.
Authorization: public.read/catalog.read; server-side (H01/H02).
State model: loading, empty, normal, error.
Navigation: servicio → detail; profesional → detail; reservar → flujo de reserva; volver a inicio.
Interaction: fila de servicio/profesional táctil; enlace reserva conserva contexto.
Motion: transición de detalle; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: error de carga con reintentar.
Implementation mapping: apps/web/src/features/public-store/Storefront.tsx; C ServicesScreen/ServiceDetailScreen/ProfessionalsScreen/ProfessionalScreen.
Acceptance: lista vacía/uno/muchos; detalle servicio/profesional; reservar desde servicio/profesional; teclado; reduced motion; comparación visual vs prototipo Client.

---

## CES-SUR-CLIENT-INFO — Client · Información del local (informacion)

Surface ID: CES-SUR-CLIENT-INFO
POV: Client
Capability IDs: public.read
Activity IDs: ver-informacion-local, ver-politicas
Source: C src/client/screens/home.tsx (InfoScreen); apps/web/src/features/public-store/Storefront.tsx; .pcs/design/ces-inventory.md §6
Decision IDs: L-06, REJ-02
Classification: ADAPT (información del local y políticas)
Entry conditions: desde inicio "/informacion"; público.
Composition:
  1. Información del local: ubicación, horario, políticas.
  2. Sin "Abierto ahora" sin cálculo de excepciones.
Component IDs: EntityRow (F06), TextArea (F03), Button (F02), EmptyState (F06).
Content rules: ubicación, horario, políticas; sin estado de apertura sin cálculo real.
Geometry: móvil 390px columna única; desktop 1280px/1440px panel lateral.
Data contract: información desde API pública; lectura real.
Actions: ver información; volver a inicio.
Authorization: public.read; server-side (H01).
State model: loading, empty, normal, error.
Navigation: volver a inicio.
Interaction: lectura de información.
Motion: transición de página; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: error de carga con reintentar.
Implementation mapping: apps/web/src/features/public-store/Storefront.tsx; C InfoScreen.
Acceptance: información local; políticas; sin "abierto ahora" sin cálculo; teclado; reduced motion; comparación visual vs prototipo Client.
