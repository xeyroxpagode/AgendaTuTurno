# Patrón — Navegación interna (DR-D07)

> Fuente: c02-four-pov-resolution.md, REC-D002. Estado: pendiente de validación REC-G03.

## 1. Identidad
Navegación dentro de un módulo específico (pestañas, segmentos, selectores de vista). Diferenciada de la navegación raíz.

## 2. Necesidad
Permitir al usuario moverse entre vistas relacionadas dentro de un mismo módulo (ej. dentro de Equipo: Agenda/Personal; dentro de Finanzas: Resumen/Movimientos/Pendientes).

## 3. Fuentes
- Prototipos originales (selectores de vistas dentro de cada superficie)
- `c02-four-pov-resolution.md` (O-TEAM, O-FINANCE, O-MORE, etc.)
- `SegmentedControl` (píldora segmentada compartida)

## 4. Alternativas
| Alternativa | Ventaja | Desventaja | Decisión |
|-------------|---------|------------|----------|
| Píldora segmentada (SegmentedControl) | Compacta, clara, sincronizada con contenido | Espacio horizontal limitado | **Seleccionada** |
| Tabs horizontales con scroll | Más espacio para etiquetas | Más fricción visual | Descartada para casos compactos |
| Menú lateral secundario | Muchas opciones | Ocupa espacio de contenido | Solo para Owner Más |

## 5. Selección
Píldora segmentada compartida (un componente; thumb sigue geometría real, no ancho supuesto). Duración 240–320ms, misma curva. Sin bordecitos/subrayados.

## 6. Justificación
Coherente con REC-D002 (píldora segmentada compartida). Reduce fricción en cambio de vista interna.

## 7. Roles
Todos los roles Staff. Client usa selectores internos en reserva guiada y mis-cosas.

## 8. Consumidores
O-TEAM, O-FINANCE, O-MORE, R-MAS, B-PROFILE, C-MY-THINGS, y todas las superficies con vistas internas.

## 9. Excepciones
- Cuando hay más de 4-5 opciones internas, usar lista vertical en lugar de píldora.
- Mobile: píldora puede desplazarse horizontalmente con el contenido sincronizado.

## 10. Componentes
SegmentedControl, SelectionRow (para selección exclusiva de valores con desplazamiento sincronizado).

## 11. Árbol estructural
```
SegmentedControl
├── Segmento 1 (activo/inactivo)
├── Segmento 2
└── ... (thumb sigue selección)
```

## 12. Geometría
Thumb sigue geometría real del segmento activo. Altura consistente con tokens.

## 13. Jerarquía
SegmentedControl sobre el contenido de la vista activa.

## 14. Copy
Etiquetas cortas y claras por segmento. Sin aclaraciones repetidas.

## 15. Datos
Vista activa, opciones disponibles, permisos.

## 16. Interacciones
- Click en segmento → cambiar vista, desplazamiento sincronizado del contenido
- Selección exclusiva de un valor a la vez
- Teclado según semántica real (radio/tab/navegación)

## 17. Estados
Activo, inactivo, disabled.

## 18. Navegación
Cambio de vista interna sin cambiar ruta (o con query param para deep link).

## 19. Retorno
No aplica (cambio de vista dentro de misma superficie).

## 20. Motion
Thumb animación 240–320ms. Contenido se desplaza sincronizado. No usar 650ms para feedback cotidiano.

## 21. Accesibilidad
Role radiogroup o tabs según contexto. ARIA honesto (no aria-haspopup inexistente). Focus visible.

## 22. Responsive
En mobile, píldora con scroll horizontal si las etiquetas no caben.

## 23. Conservación de contexto
Selección interna preservada al volver a la superficie.

## 24. Estrategia técnica
Reutilizar SegmentedControl existente (corregido R04: ARIA honesto). Añadir SelectionRow con aria-pressed (corregido R04).

## 25. Pruebas
- Q04: superficies con navegación interna (O-TEAM, O-FINANCE, R-MAS)
- Q10: accesibilidad (ARIA, teclado)
