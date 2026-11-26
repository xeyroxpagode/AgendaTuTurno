# YOUNGKINGZ_CLOUD_FREE_DEPLOYMENT

Paquete único de cierre de la etapa Cloud, bajo presupuesto **USD 0**.

## Estado alcanzado

| Ítem | Estado | Evidencia |
|---|---|---|
| Checkpoint H09 | `3406bff` (reporting, 54 rutas) | rama `cloud/free-deployment` |
| Cloud readiness | `96478d3` | host/puerto, `/health`, `render.yaml`, start commands |
| Setup Render | `62e1dbd` | script idempotente por API |
| CI + backup | `4166f9d` | H04–H09 unitarias, dump/restore verificado |
| Supabase staging | aplicado | `ftgjwyfnpnpkhonienwk`, 37 migraciones, 101 tablas |
| Render staging | creado | Web + API, plan Free, health checks |
| Dominio | sin cambios | `agendatuturno.qd.je` existe; `api.` no existe |
| Producción | **NO declarada** | Sin cupo Supabase Free para proyecto separado; sin SMS; sin backups PITR |

## URLs públicas (staging)

- Web: `https://agendatuturno.qd.je` (dominio propio, HTTPS verificado)
- Web alterno: `https://youngkingz-web-staging.onrender.com`
- API: `https://youngkingz-api-staging.onrender.com` (`/health`, `/docs`)

## Índice

- `ARCHITECTURE.md` — topología, separación lógica y flujos de autenticación.
- `FREE_LIMITS.md` — límites reales verificados y consecuencias operativas.
- `ENVIRONMENTS.md` — staging, producción y cupo Supabase.
- `DEPLOYMENT.md` — pasos reproducibles, secretos y rollback.
- `QA_EVIDENCE.md` — builds, tests y navegador.
- `DOMAIN_CLOSURE.md` — DNS, certificado y QA desde el dominio final.
- `BACKUP_RESTORE.md` — exportación y restauración aislada probada.
- `A01_RECONCILIATION.md` — hallazgos vigentes y resueltos.
- `COSTS_AND_ROADMAP.md` — requisitos económicos reales para producción comercial.

## Regla de cierre

Este entorno es **staging gratuito**, no producción. No se promete disponibilidad continua:
Render suspende servicios Free tras 15 minutos de inactividad y Supabase pausa
proyectos Free tras una semana. No se declara PRODUCTION READY sin backup
confiable, SMS operativo y proyecto de producción aislado.
