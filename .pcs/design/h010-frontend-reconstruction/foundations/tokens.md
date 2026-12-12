# Fundamentos visuales — Tokens (DR-D06)

> Fuente: reconciliación de prototipos originales + CURRENT + `c02-four-pov-resolution.md` §2.1. Sin imponer estética HomePlus.

## 1. Identidad y paleta

| Token | Valor | Uso | Fuente |
|-------|-------|-----|--------|
| `--color-background` | `#0B0A09` (negro profundo) | Fondo principal | RootLayout viewport themeColor `#0B0A09`; prototipos |
| `--color-surface` | gris muy oscuro | Tarjetas, superficies elevadas | Prototipos |
| `--color-text-primary` | blanco/gris claro | Texto principal | Prototipos |
| `--color-text-secondary` | gris medio | Texto secundario | Prototipos |
| `--color-accent-violeta` | violeta | Accentos primarios, indicadores | Identidad negro/violeta (CES), prototipos |
| `--color-success` | verde | Estados éxito | Estados F11 |
| `--color-error` | rojo | Estados error | Estados F11 |
| `--color-warning` | ámbar | Estados pendiente/incierto | Estados F11 |
| `--color-disabled` | gris desaturado | Estados disabled | Estados F11 |

No se imponen valores numéricos exactos de color sin medición sobre capturas de los prototipos. Los valores definitivos se extraen con herramientas de navegador (computed styles) durante DR01-DR04 y se registran aquí.

## 2. Tipografía

| Token | Valor | Uso |
|-------|-------|-----|
| `--font-family` | DM Sans / Lucide (iconografía) | CES foundations |
| `--font-size-base` | 16px | Texto base |
| `--font-size-sm` | 14px | Texto secundario |
| `--font-size-lg` | 18px | Títulos de sección |
| `--font-size-xl` | 24px | Títulos de página |
| `--font-weight-regular` | 400 | Normal |
| `--font-weight-medium` | 500 | Énfasis |
| `--font-weight-semibold` | 600 | Títulos |
| `--line-height-base` | 1.5 | Interlineado |

Fuente: CES component registry (Foundations DM Sans/Lucide/negro-violeta/tokens semánticos).

## 3. Geometría y espaciado

| Token | Valor | Uso |
|-------|-------|-----|
| `--space-xs` | 4px | Espaciado mínimo |
| `--space-sm` | 8px | Espaciado compacto |
| `--space-md` | 16px | Espaciado estándar |
| `--space-lg` | 24px | Espaciado amplio |
| `--space-xl` | 32px | Espaciado sección |
| `--radius-sm` | 6px | Radios pequeños |
| `--radius-md` | 12px | Radios estándar |
| `--radius-lg` | 16px | Radios grandes |
| `--radius-full` | 9999px | Círculos (avatar, pills) |
| `--border-width` | 1px | Bordes estándar |
| `--elevation-low` | sombra baja | Tarjetas, popovers |
| `--elevation-medium` | sombra media | Dialogs, sheets |
| `--elevation-high` | sombra alta | Modales, overlays |

## 4. Densidad

| Contexto | Densidad | Justificación |
|----------|----------|---------------|
| Barber (jornada repetitiva) | Compacta | Comodidad en uso repetitivo |
| Reception (operación multiactor) | Compacta | Eficiencia en múltiples turnos |
| Owner (dirección/administración) | Estándar | Legibilidad de información densa |
| Client (descubrimiento comercial) | Espaciada | Jerarquía editorial, hero fotográfico |

## 5. Estados (F11)

Cada estado debe tener representación visual y semántica: normal, vacío, carga, error, denegado, borrador, revisión, procesando, confirmado, fallido, incierto, disabled, pending, success, recovery, stale.

## 6. Responsive (breakpoints)

| Breakpoint | Rango | Contexto |
|------------|-------|----------|
| xs | 320–359 px | Mobile pequeño |
| sm | 360–389 px | Mobile |
| md | 390–429 px | Mobile grande |
| lg | 430–767 px | Mobile/tablet pequeña |
| xl | 768–1023 px | Tablet/desktop compacto (Staff rail 80px) |
| xxl | 1024–1279 px | Desktop (Staff rail 200px, contenido máx 1160px) |
| xxxl | 1280+ px | Desktop amplio (contenido máx 1200px Client) |

Ver `ces-responsive-rules.md` para reglas detalladas.

## 7. Iconografía

Iconografía Lucide. Los iconos cambian de color según estado activo/inactivo (navbar con indicador coordinado y cambio visual de iconos — corrección ratificada REC-D002).

## 8. Motion (tokens)

| Token | Valor | Uso |
|-------|-------|-----|
| `--duration-spatial` | 650ms | Navbar, indicadores, cambio de raíz |
| `--ease-spatial` | cubic-bezier(.22,.8,.25,1) | Curva espacial |
| `--duration-overlay` | 240–260ms | Entrada sheet/dialog |
| `--duration-overlay-out` | 180–200ms | Salida sheet/dialog |
| `--duration-scrim` | 160–200ms | Scrim overlay |
| `--duration-segmented` | 240–320ms | Píldora segmentada |
| `--duration-press` | 60–100ms | Feedback de presión/cantidad |
| `--duration-depth` | 220–260ms | Cambio de profundidad |

Ver `c02-four-pov-resolution.md` §2.2 (MOT-REC-01 a MOT-REC-06).

## 9. Decisiones pendientes de medición

- Valores exactos de color, padding, margin, gap, radio de cada superficie: extraer con computed styles de los prototipos durante DR01-DR04.
- Dimensiones de componentes específicos (botones, inputs, avatares): medir en runtime de prototipos.
