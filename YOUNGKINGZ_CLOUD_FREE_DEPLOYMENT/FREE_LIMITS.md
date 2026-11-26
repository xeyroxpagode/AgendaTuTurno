# Límites reales del plan Free (verificados 2026-11-26)

Fuentes: documentación oficial de Render y Supabase, y Resend.

| Servicio | Límite | Consecuencia para YoungKingZ |
|---|---|---|
| Render Web Free | 750 horas/workspace/mes compartidas | Dos servicios + otro servicio ajeno comparten cupo. |
| Render Web Free | Suspensión tras 15 min de inactividad; ~1 min de reactivación | **No prometer disponibilidad continua.** Primer request lento. |
| Render Postgres Free | 1 GB, expira a los 30 días | **No usado.** Se usa Supabase como DB. |
| Render dominios | 2 dominios propios + TLS sin costo | Posible para `agendatuturno.qd.je`, hoy sin configurar. |
| Supabase Free | 500 MB DB, 5 GB egress, 1 GB storage | Suficiente para QA; no para producción comercial. |
| Supabase Free | **Máx. 2 proyectos activos** | Ocupados por `ftgjwyfnpnpkhonienwk` y `familyhub`. Sin cupo para proyecto de producción. |
| Supabase Free | Pausa tras 1 semana de inactividad | Requiere monitorización/calentamiento; no apto para SLA. |
| Supabase Auth email integrado | 2 emails/hora | Solo QA. Se aprobó Resend Free para producción eventual. |
| Resend Free | 3.000 emails/mes, 100/día, 1–3 dominios | Requiere verificación DNS de `qd.je`. Sin sobrecargo. |
| SMS | Ningún proveedor gratuito sostenible con números reales | Canal `ENVELOPE`; flujos SMS quedan fuera del alcance Free. |

## Efectos confirmados en el despliegue

- Los builds iniciales son manuales (`autoDeploy: no`) para no consumir
  minutos de build por cada commit de QA.
- La API usa `tsx` en producción para sortear la resolución de workspaces TS;
  ver `ARCHITECTURE.md`.
- El proyecto Supabase existente fue auditado antes de usarse: 0 usuarios,
  0 migraciones, solo schemas por defecto. No se sobrescribió información.
- No se modificó DNS. `agendatuturno.qd.je` resuelve; `api.` no existe.
