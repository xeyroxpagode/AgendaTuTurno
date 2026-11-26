# Costos reales y camino a producción comercial

## Estado económico actual

| Recurso | Plan | Costo |
|---|---|---|
| Render Web × 2 | Free | USD 0 (con límites de suspensión y 750 h/mes) |
| Supabase DB/Auth | Free | USD 0 (500 MB, 1 semana de inactividad) |
| Resend | Free (aprobado, no activado) | USD 0 hasta 3.000 emails/mes |
| Dominio `agendatuturno.qd.je` | DigitalPlat existente | USD 0 ya pagado/poseído |
| Railway | No usado | USD 0 |

No se contrató ningún plan, no se activó facturación ni se usaron recursos
de prueba con cargo automático.

## Requisitos para transformar esto en producción comercial

| Necesidad | Opción | Costo estimado |
|---|---|---|
| Proyecto Supabase separado para producción | Crear proyecto Free liberando cupo (autorización del otro Owner) | USD 0 |
| Proyecto Supabase separado sin negociar con terceros | Supabase Pro | USD 25/mes |
| Evitar suspensión por inactividad en Web/API | Render Starter (instancia siempre activa) | desde USD 7/mes por servicio |
| Backups point-in-time | Supabase Pro (PITR) | incluido en USD 25/mes |
| Email transaccional sobre 100/día | Resend Pro | USD 20/mes |
| SMS real para recuperación/guest delivery | Proveedor SMS de pago | variable por mensaje |
| Dominio y subdominio API | Registro DNS en DigitalPlat | USD 0 si el panel lo permite |
| Monitoring/SLA | Proveedor externo o plan pagado | variable |

## Bloqueos que impiden declarar PRODUCTION READY hoy

1. No hay proyecto Supabase de producción aislado (cupo Free agotado).
2. No hay PITR; el backup es lógico y manual.
3. SMS no existe en el plan Free (canal `ENVELOPE`).
4. Auth_email integrado permite 2 correos/hora; Resend aún no verifica dominio.
5. Render Free se suspende: no se puede prometer disponibilidad continua.
6. RLS sin políticas: el aislamiento depends solo del backend.
7. `/docs` (Swagger) sigue expuesto.

## Criterio de aceptación para el siguiente nivel

Migrar a producción recién cuando: existan dos proyectos Supabase separados,
backup automático verificado con datos reales, SMTP verificado, SMS Resuelto o
flujo rediseñado sin SMS, health checks estables sin suspensión, DNS apuntando
a servicios estables y autorización expresa de Actor A para incurrir en costo.
