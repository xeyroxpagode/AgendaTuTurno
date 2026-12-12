# Escenarios Cross-POV (DR-D18)

> Fuente: contrato H010 §11.04. No sustituir operación Cross-POV por comprobación de carga de agenda. No sustituir prueba de interacción UI por llamada directa a API cuando elimine cobertura requerida.

## Escenarios materiales

1. **Client reserva y Owner observa el resultado** — Reserva de cliente aparece en resumen/agenda de Owner
2. **Client reserva y Barber observa el resultado** — Reserva aparece en agenda de Barber
3. **Client reserva y Reception observa el resultado** — Reserva aparece en agenda de Reception
4. **Client reprograma y Staff observa el cambio** — Cambio de horario reflejado en staff
5. **Client cancela y Staff observa el resultado** — Cancelación reflejada en staff
6. **Reception crea un turno y Barber observa el resultado** — Turno creado por Reception visible para Barber
7. **Una operación denegada preserva el estado** — Operación sin permiso no muta estado

## Escenarios ampliados (contratos vigentes)

- Llegada: client llega, staff marca llegada
- Inasistencia: turno no atendido se marca como inasistencia
- Atención: barber inicia atención, estado cambia
- Finalización: atención finalizada, consumos registrados
- Cobro: cobro procesado, caja actualizada
- Caja: apertura, venta, mixto, egreso, cierre con arqueo
- Inventario: consumo de insumos, stock actualizado
- Oferta: servicio publicado, visible para client
- Disponibilidad: horario de profesional afecta reservas
- Persistencia: datos sobreviven a recarga
- Autorización: operación denegada por rol
- Aislamiento: tenant A no ve datos de tenant B
- Recuperación ante resultados inciertos: replay bloqueado, intento conservado

## Requisitos de prueba

Cada escenario debe ejecutarse en UI real (Playwright), no solo API directa. Datos QA aislados. Limpieza de datos tras cada prueba.
