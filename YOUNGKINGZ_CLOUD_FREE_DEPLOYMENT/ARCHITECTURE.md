# Arquitectura desplegada

## Topología

```
Navegador
   │ HTTPS
   ├─ Web (Next.js 16, Render Free) ── /health
   │     ├─ SSR + @supabase/ssr (cookies host-only en el origen Web)
   │     └─ NEXT_PUBLIC_API_URL → API
   └─ API (Fastify 5, Render Free) ── /health, /docs
         ├─ DATABASE_URL → PostgreSQL Supabase (rol de conexión)
         ├─ SUPABASE_URL + SERVICE_ROLE_KEY → GoTrue/Admin
         ├─ DATABASE_URL → pooler regional IPv4 (6543) → PostgreSQL Supabase
         └─ CORS_ALLOWLIST = origen Web (+ localhost para QA)

Supabase Free `ftgjwyfnpnpkhonienwk` (us-east-1)
   ├─ Auth/GoTrue
   └─ 37 migraciones / 101 tablas de dominio
```

Los servicios Web y API **siguen separados**: dos servicios Render, dos URLs,
dos conjuntos de variables. No se fusionaron. La separación permite migrar
cada servicio por separado y conserva la opción SaaS multi-business.

## Decisiones técnicas

1. **API start con `tsx`, no `node dist/server.js`.** Los workspaces
   (`@youngkingz/contracts`, `@youngkingz/ui`, etc.) exponen TypeScript en
   `exports`; Node 24 en modo strip-types falla con *parameter properties*
   (`ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX`). `tsx src/server.ts` arranca y responde
   `/health`. `tsc` se conserva como comprobación de tipos, no como artefacto
   ejecutable. Documentado como deuda técnica consciente, no oculta.
2. **Host/puerto:** la API lee `PORT` (inyectado por Render) y enlaza
   `0.0.0.0` en producción; mantiene `API_HOST`/`API_PORT` para QA local.
   El Web usa `next start` sin `-p` porque Next 16 respeta `PORT` (verificado
   en `node_modules/next/dist/docs/01-app/03-api-reference/06-cli/next.md`).
3. **Health checks:** `/health` en ambos servicios; el del Web está excluido
   del proxy para no depender de Supabase Auth.
4. **CORS:** allowlist explícita; `credentials: true`. El service-role key
   solo existe en la API; el anon key solo en el Web.
5. **Conexión DB:** Render Free no tiene salida IPv6 y el host directo
   `db.<ref>.supabase.co` solo publica AAAA (`ENETUNREACH`). El runtime usa el
   pooler regional `aws-0-us-east-1.pooler.supabase.com:6543` (modo transacción,
   IPv4). Las migraciones se aplican por el host directo desde la CLI local.
6. **Auth:** cookies gestionadas por `@supabase/ssr` en el origen Web. No se
   configuró cookie cross-subdomain porque no se creó `api.agendatuturno.qd.je`.
7. **SMS:** canal `BOOKING_RECOVERY_DELIVERY_CHANNEL=ENVELOPE`. No se integró
   Twilio: su trial no es USD 0 permanente. Los flujos que exigen SMS real
   quedan documentados como no disponibles en el plan gratuito.
8. **Email:** Resend Free aprobado (3.000/mes, 100/día) como SMTP de Supabase
   Auth. Pendiente de verificación de dominio `qd.je` en DigitalPlat antes de
   activarlo; mientras tanto rige el límite integrado de 2 emails/hora.

## RLS y aislamiento

Las migraciones habilitan RLS sin políticas `CREATE POLICY`; `service_role`
bypasa RLS. El aislamiento por `business_id` depende del backend (Fastify),
no de PostgreSQL. Es un riesgo arquitectónico heredado de A01, no introducido
por Cloud, y debe resolverse antes de producción comercial multi-business.
