# Superficies transversales — TARGET (DR-D13)

> Fuente: c02-four-pov-resolution.md, prototipos originales, contrato H01–H09. Estado: contratos especificados, materialización pendiente.

## Alcance
Login, Registro, Recuperación, Sesión expirada, Contexto de negocio, Identidad Staff, Perfil, Notificaciones, Navegación raíz, Navegación interna, Enlaces directos, Retorno, Acceso denegado, Estados de carga, Vacíos, Errores, Feedback, Confirmaciones, Overlays, Estados inciertos, Datos desactualizados, Accesibilidad, Responsive.

## Composiciones por superficie transversal

### Auth (staff)
- `/login`, `/activate`, `/recover`, `/reset-password`
- LoginForm, ActivationForm, NewPasswordForm, RecoveryForm
- Ruta: login UI real (evidencia c02-baseline)

### Auth (cliente)
- `/cliente/ingresar`, `/cliente/registro`, `/cliente/recuperar`, `/cliente/recuperar/codigo`, `/cliente/verificar`, `/cliente/seguridad/autenticador`, `/cliente/seguridad/codigos`, `/cliente/seguridad/verificar`
- ClientFrame (client-auth feature)

### Contexto de negocio
- `/context` (staff)
- Selección/cambio de negocio

### Perfil (staff)
- `/account`, `/account/schedule`, `/account/professional`, `/account/economia`, `/account/services`
- Perfil profesional y administrativo distintos por objetivo

### Perfil (cliente)
- `/cliente/cuenta` (cliente autenticado)

### Notificaciones
- Notificaciones organizadas según atención y actividad (Staff)
- Badge con contador (StaffHeader)

### Navegación raíz
- BottomNavigation (mobile), staff-navigation (desktop), AppShell
- Ver patterns/navigation-root.md

### Navegación interna
- SegmentedControl, SelectionRow
- Ver patterns/navigation-internal.md

### Enlaces directos / Deep links
- `/reservar`, `/productos/[sku]`, `/pedidos/[id]`, `/team/[staffMemberId]/...`

### Acceso denegado
- 403 genérico sin revelar pertenencia

### Estados de carga
- LoadingState (F11), skeleton con geometría de región

### Vacíos
- EmptyState (F06/F11), estado honesto sin datos

### Errores
- ErrorState (F11), mensaje honesto, recuperación

### Feedback
- SuccessState, UnknownState, PendingState, DisabledState, StaleState, ValidationState, RecoveryState (F11)

### Confirmaciones
- Confirmaciones basadas en resultados reales
- Diálogos con Escape, foco inicial, focus trap

### Overlays
- BottomSheet, Popover (F08), ModalSurface
- Scroll lock, foco inicial, Escape, cierre exterior

### Estados inciertos
- cobro-incierto, resultado incierto bloquea reenvío ciego

### Datos desactualizados
- StaleState, invalidación de caché

## Rutas efectivas
`/login`, `/activate`, `/recover`, `/reset-password`, `/cliente/ingresar`, `/cliente/registro`, `/cliente/recuperar`, `/cliente/cuenta`, `/context`, `/account`, `/account/*`

## Disposición (DR02)
Cada superficie transversal se clasifica KEEP/COPY/ADAPT/CORRECT/COMPLETE/CREATE/MERGE/REMOVE.

## Pruebas
- Q07: autenticación, autorización, aislamiento
- Q10: accesibilidad y responsive de todas las superficies transversales
- Q08: fidelidad visual de estados (carga, vacío, error)
