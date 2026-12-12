# Patrón — Navegación raíz (DR-D07)

> Fuente: c02-four-pov-resolution.md §2.1, REC-D002, prototipos originales. Estado: pendiente de validación REC-G03.

## 1. Identidad
Navegación global de la aplicación, presente en todas las superficies Staff. Diferenciada de la navegación interna (dentro de un módulo).

## 2. Necesidad
Permitir al usuario cambiar entre módulos principales (Agenda, Caja, Inventario, Equipo, Finanzas, Más, etc.) sin perder el contexto de negocio, rol y sesión.

## 3. Fuentes
- Prototipos Barber, Reception, Owner, Client (navegación raíz de cada uno)
- `c02-four-pov-resolution.md` tabla de superficies
- `BottomNavigation.tsx` (5 slots, icon-only, mobile)
- `StaffDestinations.tsx`, `staff-navigation.tsx` (desktop/lateral)

## 4. Alternativas
| Alternativa | Ventaja | Desventaja | Decisión |
|-------------|---------|------------|----------|
| Bottom navigation mobile + rail lateral desktop | Coherente con prototipos, ergonómico | Requiere dos implementaciones | **Seleccionada** |
| Una sola navegación para todos los dispositivos | Simplicidad | No óptima en mobile ni desktop | Descartada |
| Cuatro navegaciones independientes (una por POV) | Máxima fidelidad por rol | Incoherencia, duplicación | Descartada |

## 5. Selección
Bottom navigation mobile (5 slots, icon-only, CTA de tarea sobre safe area) + navegación lateral compacta desktop (80px tablet, 200px desktop). Navegación raíz se oculta cuando corresponde (ej. en flujos full-screen de Client reserva).

## 6. Justificación
Preserva la diferenciación mobile/desktop sin estirar mobile. Coherente con los prototipos originales. Reduce fricción en cambio de módulo.

## 7. Roles
Owner, Barber, Reception (Staff). Client tiene navegación propia (comercial, no shell Staff).

## 8. Consumidores
AppShell, BottomNavigation, StaffHeader, StaffDestinations, staff-navigation.

## 9. Excepciones
- Client: no usa shell Staff; navegación comercial propia.
- Flujos full-screen (reserva Client): navegación raíz oculta.
- Pantallas de auth/login: sin navegación raíz.

## 10. Componentes
BottomNavigation, StaffHeader, StaffDestinations, staff-navigation, SegmentedControl (para selección de sección interna).

## 11. Árbol estructural
```
AppShell
├── Barra global (avatar, contexto rol, buscar, avisos)
├── Fila contextual (segmentos navegación grupo)
├── <main> shell-main (contenido de la ruta)
└── BottomNavigation (mobile) / staff-navigation (desktop)
```

## 12. Geometría
- Mobile: bottom navigation fija, safe area, área táctil 44px
- Tablet (768–1023): rail lateral 80px
- Desktop (1024+): rail lateral 200px, contenido máx 1160px

## 13. Jerarquía
Barra global > Fila contextual > Contenido principal > Bottom navigation (overlay inferior).

## 14. Copy
Etiquetas cortas en los destinos (Inicio, Agenda, Caja, Inventario, Más). Sin títulos duplicados.

## 15. Datos
Contexto de negocio, rol actual, permisos, sesión activa.

## 16. Interacciones
- Click en destino → cambio de ruta, preservar scroll y selección cuando válidos
- Indicador activo con cambio visual de icono (color)
- Blanco visual solo en región cubierta por indicador (no ligado abruptamente al destino)

## 17. Estados
Normal, activo, desactivado (sin permiso), carga.

## 18. Navegación
Cambio de raíz entre módulos. Profundidad avanza/vuelve en 220–260ms. Scroll/filtro/entidad preservados cuando válidos.

## 19. Retorno
Botón de volver conserva contexto y scroll. No apilar páginas innecesariamente.

## 20. Motion
Indicador espacial 650ms cubic-bezier(.22,.8,.25,1). Interrumpible desde posición actual, inversión sin salto. Reduced motion: cambio de estado sin desplazamiento.

## 21. Accesibilidad
ARIA semántica, navegación por teclado, focus visible, labels en iconos (no solo icono).

## 22. Responsive
Ver tabla de breakpoints en foundations/tokens.md.

## 23. Conservación de contexto
Cambio de tenant/rol invalida datos y borradores ajenos. Scroll y selección preservados entre módulos cuando válidos.

## 24. Estrategia técnica
Reutilizar BottomNavigation y staff-navigation existentes. Adaptar AppShell para mostrar/ocultar navegación raíz según contexto.

## 25. Pruebas
- Q04: superficie de navegación en 320/360/390/430/768/1280/1440
- Q10: accesibilidad y responsive de navegación
- Cross-POV: navegación diferente según rol (Owner vs Barber vs Reception)
