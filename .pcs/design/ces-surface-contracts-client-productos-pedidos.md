# CES — Contratos Client Productos/Pedidos/Cursos (T01.08 · CES-D11 complementario)

Fecha: 2026-12-08. Formato igual a ces-surface-contracts.md.

---

## CES-SUR-CLIENT-PRODUCTOS — Client · Productos y catálogo (productos / productos/:sku / cesta / pedidos / pedidos/:id)

Surface ID: CES-SUR-CLIENT-PRODUCTOS
POV: Client
Capability IDs: public.read, orders.read
Activity IDs: ver-productos, ver-detalle-producto, solicitar-producto, ver-pedido, rastrear-pedido
Source: C src/client/screens/products.tsx (ProductsScreen, ProductDetailScreen, CartScreen, OrderRequestScreen, OrderResultScreen, OrdersScreen, OrderTrackingScreen); apps/web/src/features/orders/OrdersWorkspace.tsx y ProductCatalog.tsx; .pcs/design/ces-inventory.md §6
Decision IDs: L-06, REJ-02
Classification: ADAPT (descubrimiento de productos, solicitud de pedido, seguimiento invitado)
Entry conditions: desde storefront sección Productos o "/productos" o "/pedidos"; público o invitado.
Composition:
  1. Lista de productos: nombre, precio, imagen o placeholder.
  2. Detalle de producto: descripción, precio, cantidad.
  3. Cesta: productos seleccionados, cantidades, total.
  4. Solicitud de pedido: revisión y envío (intención, no venta confirmada).
  5. Resultado de solicitud: éxito / fallo / incierto.
  6. Mis pedidos: lista con estado.
  7. Seguimiento de pedido: detalle y estado.
Component IDs: ProductPreview (F12), EntityRow (F06), Amount (F07), QuantityStepper (F03), Button (F02), Link, EmptyState (F06), Dialog (F08).
Content rules: producto, precio, cantidad, estado del pedido; solicitud de pedido ≠ pedido confirmado ≠ pago ≠ entrega.
Geometry: móvil 390px lista/detalle/cesta; desktop 1280px/1440px grid; fila mínima 44–48px.
Data contract: productos desde /v1/public/* o /v1/catalog/*; pedidos desde /v1/orders/*; lectura real.
Actions: ver lista productos; ver detalle; agregar a cesta; solicitar pedido; ver mis pedidos; rastrear pedido; volver a inicio.
Authorization: public.read para productos; orders.read para pedidos propios; server-side (H01/H06).
State model: loading, empty, normal, error, pending (solicitud en curso).
Navigation: producto → detalle; cesta → solicitud; solicitud → resultado; pedido → detalle/tracking; volver a inicio.
Interaction: fila de producto táctil; cantidad en cesta con QuantityStepper; solicitud con revisión previa.
Motion: transición de lista/detalle/cesta; feedback inmediato sin éxito falso; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: cesta conservada en sesión; operación incierta consultada por operationId; error de carga con reintentar.
Implementation mapping: apps/web/src/features/orders/OrdersWorkspace.tsx y ProductCatalog.tsx; C ProductsScreen/ProductDetailScreen/CartScreen/OrderRequestScreen/OrderResultScreen/OrdersScreen/OrderTrackingScreen.
Acceptance: lista vacía/uno/muchos; detalle producto; cesta; solicitud; seguimiento; operación incierta; teclado; reduced motion; comparación visual vs prototipo Client.

---

## CES-SUR-CLIENT-CURSOS — Client · Cursos públicos (cursos / cursos/:id)

Surface ID: CES-SUR-CLIENT-CURSOS
POV: Client
Capability IDs: public.read, courses.read
Activity IDs: ver-cursos, ver-detalle-curso
Source: C src/client/screens/courses.tsx (CoursesScreen, CourseDetailScreen); apps/web/src/features/courses/CoursesWorkspace.tsx; .pcs/design/ces-inventory.md §6; H07 DISCOVERY_ONLY
Decision IDs: L-06, L-19, HIST-03
Classification: ADAPT (descubrimiento de cursos públicos; sin matrícula ni cobro académico)
Entry conditions: desde storefront sección Cursos o "/cursos" o "/cursos/:id"; público.
Composition:
  1. Lista de cursos públicos: título, programa, sesiones, capacidad.
  2. Detalle de curso: descripción, programa, sesiones.
  3. Sin matrícula, ni cobro académico, ni simulaciones como negocio real.
Component IDs: CoursePreview (F12), EntityRow (F06), Button (F02), Link, EmptyState (F06).
Content rules: curso, programa, sesiones, capacidad; descubrimiento comercial; sin matrícula ni cobro académico.
Geometry: móvil 390px lista/detalle; desktop 1280px/1440px grid; fila mínima 44–48px.
Data contract: cursos desde /v1/public/* o /v1/courses/*; lectura real; sin escritura de matrícula/pago.
Actions: ver lista cursos; ver detalle curso; volver a inicio.
Authorization: public.read/courses.read; server-side (H01/H07).
State model: loading, empty, normal, error.
Navigation: curso → detalle; volver a inicio.
Interaction: fila de curso táctil.
Motion: transición de detalle; reduced motion.
Responsive: 320/360/390/430 móvil; 768/1280/1440 desktop.
Recovery: error de carga con reintentar.
Implementation mapping: apps/web/src/features/courses/CoursesWorkspace.tsx; C CoursesScreen/CourseDetailScreen.
Acceptance: lista vacía/uno/muchos; detalle curso; sin matrícula/cobro académico; teclado; reduced motion; comparación visual vs prototipo Client.
