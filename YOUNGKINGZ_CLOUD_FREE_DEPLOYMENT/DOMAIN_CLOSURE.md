# Cierre del dominio — `https://agendatuturno.qd.je`

Fecha: 2026-11-26. Estado: **verificado en HTTPS**. Sin costo adicional.

## Topología final

| Servicio | URL | Dominio personalizado |
|---|---|---|
| Web (Render Free) | `https://agendatuturno.qd.je` | `agendatuturno.qd.je` (`verified`) |
| API (Render Free) | `https://youngkingz-api-staging.onrender.com` | Sin cambio (separación lógica conservada) |
| Supabase | `ftgjwyfnpnpkhonienwk` | `site_url` y redirects apuntan al dominio final |

La API sigue en su URL de Render: el objetivo era el dominio principal y no se
reemplazaron servicios. El Web llama a la API por `NEXT_PUBLIC_API_URL`.

## DNS

- Zona: `agendatuturno.qd.je`, modo `hosted`, NS `dns1.digitalplat.org` y
  `dns2.digitalplat.org`, SOA `dns1.digitalplat.org`. **No hay delegación a Cloudflare.**
- Registro agregado: `A  @  216.24.57.1  TTL 300` ( operación
  `6597f7ef-74d2-40a9-9232-935b0429fa9c` ). No se agregó AAAA ni CNAME en la raíz.
- Zona reconciliada: `generation=2`, `applied_generation=2`,
  `serial=2026112601`, `last_error=null`.
- Propagación confirmada en `1.1.1.1`, `8.8.8.8` y el servidor autoritativo.
- Render: `verificationStatus=verified`, certificado TLS emitido y renovado
  automáticamente; `HTTP → HTTPS` forzado por Render.

## Configuración actualizada

- Render API: `WEB_ORIGIN=https://agendatuturno.qd.je`;
  `CORS_ALLOWLIST=https://agendatuturno.qd.je,https://youngkingz-web-staging.onrender.com,http://localhost:3100`.
- Se hizo un deploy controlado del API (`dep-dc47v1eq1p3s73d6jp3g`, `succeeded`)
  para que las variables tomaran efecto.
- Supabase Auth (Management API): `site_url=https://agendatuturno.qd.je`;
  `uri_allow_list` con `https://agendatuturno.qd.je/**` y los orígenes anteriores.
- No se modificó DNS de `qd.je` ni se creó `api.agendatuturno.qd.je`.

## QA desde el dominio final

| Verificación | Resultado |
|---|---|
| `GET https://agendatuturno.qd.je/health` | 200 `youngkingz-web` (TLS válido) |
| `/`, `/reservar`, `/cursos/publicos`, `/cliente/ingresar` | Sin alertas de error ni errores de consola |
| `OPTIONS` API con `Origin: https://agendatuturno.qd.je` | 204, `allow-origin` correcto |
| Login Staff con cuenta QA `qa-owner-cloud@example.test` | Redirige a `/team`, navegación completa, rol Dueño |
| `/resumen` (H09) autenticado | Datos reales del servidor: fecha local, zona, bloques Comercial/Operativo/Intervenciones |
| `/historial`, `/ventas` autenticados | Sin errores de consola |
| `/v1/reporting/*` con token QA y origen final | 200 en los 5 endpoints |
| `/v1/iam/me`, `/v1/businesses/current`, `/v1/audit` | 200 (persistencia verificada) |

Se creó un negocio y un OWNER **de prueba** (`Young Kingz QA`) mediante
`scripts/cloud-qa-seed.mjs`. No se usaron usuarios reales. La contraseña de esa
cuenta quedó solo en un archivo temporal, nunca en el repo.

## Limitaciones que permanecen

- Render Free sigue suspendiendo por inactividad: el dominio no ofrece SLA.
- No se declara PRODUCTION READY: falta proyecto Supabase de producción,
  backup PITR, SMS real y verificación DNS de Resend.
- Los resolvers internos tardaron en descartar el NXDOMAIN previo; se validó con
  resolvers públicos y luego desde el navegador en el dominio final.
