# CES — Reglas de composición responsive (T01.08 · CES-D14)

Fecha: 2026-12-08. Autoridad: contrato maestro CES §12.8. Estado: IN_PROGRESS (especificación, no materialización masiva).
Viewports de referencia: 320 / 360 / 390 (móvil principal) / 430 / 768 (tablet) / 1280 / 1440 (desktop).

Regla general: no estirar móvil en desktop; la composición responde a la finalidad de la superficie. Una edición breve conserva ancho controlado; una pantalla de supervisión usa varias columnas.

---

## 1. Reglas transversales

| Viewport | Trabajo de composición |
|---|---|
| 320 px | Evitar desbordamientos y controles inaccesibles; columna única; objetivo táctil ≥44px; foco visible |
| 360 px | Experiencia móvil estrecha; columna única; sin overflow horizontal |
| 390 px | Referencia móvil principal; columna única; objetivo táctil ≥44px; rows 44–48px |
| 430 px | Móviles grandes; columna única o dos columnas estrechas según contenido |
| 768 px | Transición de composición; dos columnas opcionales; navegación temporal con flechas visibles |
| 1280 px | Distribución desktop efectiva; dos columnas (resumen + listado); paneles laterales para sheets |
| 1440 px | Aprovechamiento de espacio y densidad; dos o tres columnas; paneles laterales anchos |

Elementos persistentes (shell, barra, contexto) permanecen; el cambio ocurre en la región de contenido. Sin saltos al top sin razón. Scroll preservado al volver.

---

## 2. Por familia de superficie

### Owner Finanzas (F01–F73)
- 320/360/390/430: columna única; métricas apiladas; filas 44–48px; selector segmentado de ancho completo.
- 768: transición a dos columnas para resumen + movimientos; tabla de movimientos con scroll horizontal si es necesario.
- 1280/1440: dos columnas (resumen izquierda + movimientos derecha); workbenches en panel lateral; fila de tabla con densidad media.

### Owner Equipo / Personal
- 320/360/390/430: lista de miembros apilada; perfil con pestañas verticales; formulario de edición en pantalla completa.
- 768: dos columnas (lista izquierda + ficha derecha); pestañas horizontales.
- 1280/1440: panel lateral de navegación + contenido principal; economía propia en columna separada.

### Owner Inventario (I1–I44)
- 320/360/390/430: columna única; selector segmentado Productos/Insumos; filas seleccionables 44–48px; detalle en sheet.
- 768: dos columnas (listado izquierda + detalle derecha).
- 1280/1440: tres columnas (filtros + listado + detalle); tabla de movimientos con densidad media.

### Owner Más (M1–83)
- 320/360/390/430: lista de destinos apilada; formulario en pantalla completa; sheet para creación/edición.
- 768: dos columnas (destinos + contenido).
- 1280/1440: panel lateral de categorías + contenido principal; galería de promociones en grid.

### Owner Agenda
- 320/360/390/430: lista de turnos apilada; navegación temporal con flechas; selector de fecha en sheet; filtros en overlay.
- 768: vista semana opcional; dos columnas (filtros + listado).
- 1280/1440: vista semana/grilla; panel lateral de filtros permanente; detalle en panel lateral.

---

## 3. Barber

### Agenda / Detalle / Nuevo turno
- 320/360/390/430: lista de turnos apilada; "PRÓXIMA RESERVA" destacada; navegación temporal con flechas; picker cliente/servicio/hora en sheets desde abajo.
- 768: dos columnas (turnos + detalle); picker en panel lateral.
- 1280/1440: vista semana; panel lateral de cliente/servicio/hora; detalle de turno en panel derecho.

### Insumos / Historial / Perfil / Horario / Ausencias
- 320/360/390/430: lista apilada; detalle en pantalla completa; formulario de consumo en sheet.
- 768: dos columnas (listado + detalle).
- 1280/1440: panel lateral de navegación + contenido principal; historial en dos columnas (atenciones/movimientos).

### Más / Notificaciones / Resultado
- 320/360/390/430: lista de opciones apilada; notificaciones en sheet desde abajo; resultado en dialog centrado.
- 768/1280/1440: panel lateral de más + contenido principal; notificaciones en panel lateral.

---

## 4. Reception

### Agenda / Detalle de turno / Nuevo turno
- 320/360/390/430: lista de turnos apilada; grupos de días (Presentes/Próximos/Finalizados); detalle de turno en ModalSurface (dialog); reserva guiada en sheet/página completa; filtros en overlay.
- 768: vista semana opcional; dos columnas (filtros + listado); detalle de turno en panel lateral.
- 1280/1440: vista semana/grilla; panel lateral de filtros permanente; detalle de turno en dialog ancho.

### Caja
- 320/360/390/430: columnas apiladas (resumen + historial); acciones contextuales en fila; sheet de checkout con medios de pago.
- 768: dos columnas (resumen + historial); checkout en panel lateral.
- 1280/1440: dos columnas anchas; checkout en panel lateral derecho; historial con densidad media.

### Inventario / Clientes / Más
- 320/360/390/430: columna única; selector segmentado Productos/Insumos/Pedidos; detalle en sheet.
- 768: dos columnas (listado + detalle).
- 1280/1440: tres columnas (filtros + listado + detalle); clientes con ficha en panel derecho.

### Shell (cabecera)
- 320/360/390/430: barra superior fija con negocio, operador, contador avisos, botón perfil, FloatingNavigationBar inferior (Agenda/Caja/Inventario/Más).
- 768/1280/1440: barra superior con navegación de raíces; overlays de notificaciones/cuenta en panel lateral.

---

## 5. Client

### Storefront / Servicios / Profesionales / Productos / Cursos
- 320/360/390/430: columna única; hero con imagen de portada o color de fondo; secciones apiladas; tarjetas de producto/servicio/profesional en grid de 1–2 columnas; target táctil 44–48px.
- 768: hero lado a lado con contenido; secciones en grid de 2–3 columnas.
- 1280/1440: hero grande lado a lado; grid de 3–4 columnas; secciones editoriales con ancho máximo controlado.

### Flujo de reserva
- 320/360/390/430: etapas en pantalla completa; selector de fecha/hora en sheet; revisión en pantalla completa.
- 768: etapas en panel lateral; revisión en dos columnas.
- 1280/1440: panel lateral de etapas + revisión principal; deep link conserva selección en URL.

### Mis reservas / Perfil / Acceso
- 320/360/390/430: lista de reservas apilada; formulario de perfil en pantalla completa; formulario de acceso centrado.
- 768: dos columnas (lista + detalle); formulario en panel lateral.
- 1280/1440: panel lateral de navegación + contenido principal; perfil en dos columnas.

---

## 6. Componentes compartidos

| Componente | 320–430 | 768 | 1280–1440 |
|---|---|---|---|
| SegmentedControl / Tabs | ancho completo, roving tabindex | ancho completo o contenido | contenido, indicador sincronizado |
| BottomNavigation | inferior fija, 3–4 destinos | inferior fija o lateral | lateral o superior según superficie |
| BottomSheet / Dialog | desde abajo, casi pantalla completa | panel lateral estrecho | panel lateral ancho |
| DatePicker / TimeSlot | input type date/time o sheet | input o sheet | input o popover |
| QuantityStepper | fila táctil, output visible | fila táctil | fila táctil con etiquetas |
| StatusIndicator | píldora con texto | píldora con texto | píldora con icono + texto |
| EmptyState | mensaje + acción principal | mensaje + acción | mensaje + acción con ancho controlado |

Motion: duraciones espaciales 650ms para cambio de vista; 120/180/250ms para estados locales; reduced motion desactiva desplazamientos animados y mantiene claridad sin animación.

Responsive no es solo ancho: los controles táctiles conservan target ≥44px en todos los viewports; el foco nunca se pierde al cerrar overlays; el scroll se preserva al volver.
