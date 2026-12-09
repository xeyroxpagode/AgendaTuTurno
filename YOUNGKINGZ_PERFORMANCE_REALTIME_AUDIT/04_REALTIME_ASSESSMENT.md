# 04 — REALTIME_ASSESSMENT

Estado CURRENT de la sincronización y propuesta fundamentada. **No se implementó
nada.** Las decisiones del encargo se separan de las recomendaciones.

## 1. Hallazgo central

**No existe Realtime en la aplicación.** Tampoco polling, refetch al recuperar
el foco ni invalidación automática de caché. La sincronización entre dispositivos
hoy depende de que el usuario recargue, navegue o cambie un filtro.

Evidencia verificada en `apps/`, `packages/` y `supabase/`:

| Mecanismo | Resultado de la búsqueda |
|---|---|
| `.channel(`, `postgres_changes`, `broadcast`, `presence`, `WebSocket`, `EventSource` | 0 coincidencias en código de aplicación. Únicos `websocket` en un backup de Vite en `artifacts/` y en tests de fault-injection. |
| `setInterval`, `refetchOnWindowFocus`, `visibilitychange`, `focus` | 0 coincidencias en `apps/` (los `setInterval` están en tests). |
| `router.refresh()`, `revalidatePath`, `revalidateTag` | Solo un caso: `AppShell.tsx:59`. |
| `useSWR`, `useQuery`, `invalidateQueries`, `optimistic` | 0 coincidencias; no hay React Query ni SWR en dependencias. |
| `CREATE PUBLICATION` / `ALTER PUBLICATION ... ADD` | 0 en migraciones; el dump solo contiene `ALTER PUBLICATION "supabase_realtime" OWNER TO "postgres"`. |

`supabase/config.toml:79-84` habilita el servicio Realtime localmente, pero
ninguna tabla de dominio está publicada. En Cloud no hay evidencia en el repo
de publicación de tablas; ese extremo queda como **no verificado** (no se
consultó la configuración remota de Realtime).

### Único mecanismo existente

`apps/web/src/components/AppShell.tsx:59` registra `window.addEventListener("storage", ...)`
y, si `event.key === "yk-context-revision"`, llama `router.refresh()`.
`features/access/ContextWorkspace.tsx:15` escribe esa clave tras un
`PUT /v1/iam/context` confirmado.

Limitaciones confirmadas:

1. El evento `storage` **no cruza dispositivos** (solo pestañas del mismo navegador).
2. `router.refresh()` no cambia `pathname`, por lo que no vuelve a disparar el
   `useEffect` de `AppShell.tsx:45-57` ni los `useEffect` de los workspaces.
3. Las listas operativas (agenda, atenciones, pedidos, stock, caja, reporting)
   viven en estado de Client Components y no se re-ejecutan por este evento.

## 2. Comportamiento por escenario y dominio

| Escenario del encargo | Comportamiento CURRENT | Evidencia |
|---|---|---|
| Cliente reserva mientras Recepción tiene abierta la Agenda | Recepción **no ve** la reserva hasta recargar/cambiar filtro. | `AgendaWorkspace.tsx:85-103` (`load` en `useEffect`), `:127-148` (recarga tras propia mutación). |
| Barbero completa una atención desde otro dispositivo | Recepción/Barber **no lo ve**; solo se detecta conflicto al escribir (`STALE_REVISION`). | `AttendanceWorkspace.tsx:69-88,117-137`. |
| Se modifica o cancela una reserva | Igual; el cliente actualiza su propia vista tras su operación. | `ClientReservations.tsx:98-109,149-167`. |
| Se crea/actualiza un pedido | Recepción solo tras mount/filtro/acción propia; seguimiento público **una sola consulta** al montar. | `OrdersWorkspace.tsx:34-52,54-96`; `ProductCatalog.tsx:180-194`. |
| Cambia el stock | Recarga manual; botones «Actualizar» para datos stale; reconciliación manual. | `InventoryWorkspace.tsx:88-89,113-116,142,154,197`. |
| Se registra un movimiento de caja | Solo tras propia mutación (`reloadToken`). | `FinanceWorkspace.tsx:40,66-71,121-126`. |
| Cambia información de Reporting | Solo al cambiar vista/filtros/URL o reintento manual ante error. | `ReportingWorkspace.tsx:92-119,129,208`. |

**Prueba con dos sesiones independientes:** no aplicable en CURRENT porque no
existe canal ni publicación que suscribir. La medición de "tiempo hasta
sincronización en otros dispositivos" no produce un número: el valor es
"indefinido hasta recarga manual" (hecho verificado por código, no por prueba
de dos navegadores).

El servidor sí dispone de detección de conflictos por revisión
(`STALE_REVISION` en agenda, asistencia e inventario). Esa detección ocurre
**al escribir**, no es sincronización.

## 3. Datos sensibles

Hoy no se publica nada: no hay canales y las tablas `cash.*`, `money.*`,
`sales.*` y `clients.*` no están en la publicación Realtime del repo. Por tanto
**no hay fuga actual**. El riesgo es latente: si se habilitara `postgres_changes`
sobre esas tablas sin filtros por `business_id`, se expondrían importes, cobros,
liquidaciones y datos personales.

Regla derivada del encargo (no negociable): **no publicar tablas financieras,
de clientes ni de personal en canales públicos**; todo evento debe pasar por un
canal privado autenticado y filtrado por negocio.

## 4. Propuesta de Realtime selectivo (recomendación, no implementación)

### 4.1 Modelo recomendado (mecanismo único: Broadcast, sin CDC)

```
Mutación confirmada (PostgreSQL COMMIT)  →  system.audit_events (ya existe)
        │
        └─ publicador EN PROCESO en la API (sin recurso nuevo)
                 └─ Broadcast privado `business:{businessId}:{domain}`
                          └─ cliente: invalidación selectiva → refetch
```

**No se propone una tabla *outbox* nueva:** `system.audit_events` ya es el log
durable por negocio, con `business_id`, `resourceType`, `resourceId`, `changes` y
`occurredAt` (ver `packages/database/src/schema.ts:26`). Si hiciera falta
estado de entrega, se añadiría una columna `delivered_at` o una tabla de estado
por `(business_id, audit_event_id)`, **no** una segunda tabla de eventos.

**Decisión del encargo:** no implementar ahora. Lo siguiente es diseño para una
fase posterior, condicionado a que C2/C4 del plan estén medidos.

### 4.2 Canales y autorización

- Un canal privado por negocio y dominio: `business:{businessId}:{domain}`.
  **Nunca** `public:*` ni tablas financieras/de clientes en `postgres_changes`.
- El token del canal lo emite Fastify **después** de `getUser`, perfil,
  `business_id` y capability de lectura. Debe firmarse con el **JWT secret del
  proyecto Supabase** (o regularse con políticas RLS sobre
  `realtime.channels`), con `aud = canal` y `exp ≤ 5 min`; el cliente lo
  instala con `realtime.setAuth` y el servidor lo verifica. No se asume que un
  token arbitrario firmado por Fastify sea aceptado: extremo **por verificar**.
- Revocación: al cambiar roles/grants o revocar sesión, se invalidan
  `accessSessionId` + `sessions_valid_after` (fuentes reales de autoridad en
  `system/operations.ts:299-306` y `authorization.ts:125`). `authorization_revision`
  de `business.businesses` **no basta**: `switchContext` y `admin-recovery` no lo
  incrementan. El `signOut` global actual no lo ejecuta el frontend
  (`AppShell.tsx:60` usa `scope:"local"`), por lo que no se depende de él.
- **Revocación <1 s solo con la API despierta**; si está suspendida, el token
  expira localmente y el cliente deja de recibir antes de que pase 1 s.

### 4.3 Eventos después del commit y anfitrión del publicador

- El publicador corre **en el proceso Fastify** con una cola en memoria
  acotada; no se crea un servicio ni un worker externo (prohibido por USD 0).
- Emite solo tras COMMIT; nunca desde el frontend ni desde un trigger
  sincrónico dentro de la transacción.
- Durante la suspensión de Render no hay eventos. Al despertar, la cola se
  colapsa por `resource_id` y se limita el burst; los huecos se resuelven con
  refetch completo (§4.5). **La disponibilidad continua no es alcanzable con
  USD 0**: se excluye de este diseño y se documenta en `06`.
- Las operaciones `UNKNOWN` requieren un estado de UI explícito
  («verificando…») y una reconsulta idempotente; nunca éxito anticipado.

### 4.4 Invalidación selectiva (solo después de C2/C4 medidos)

| Dominio | Acción del cliente al recibir evento |
|---|---|
| Agenda / reservas | Invalidar lista del rango visible; sin actualización optimista. |
| Atención | Invalidar detalle y lista; recargar la fila afectada. |
| Pedidos | Invalidar lista filtrada por estado y detalle. |
| Inventario | Invalidar snapshot; recargar movimientos y cantidades. |
| Caja / finanzas | **Solo refetch**; nunca aplicar importes optimistas. |
| Reporting | Invalidar bloque y vista activa; conservar filtros y cursor. |

La clave de caché, **si se crea**, es `(accessSessionId, contextRevision,
capability, filtros)` con `exp ≤ exp del JWT`. Para que el cliente conozca la
revisión sin un RTT extra, toda respuesta debe incluir `X-Auth-Revision` y
`/v1/iam/context` debe exponerla; si la revisión local es desconocida, el
cliente hace **refetch obligatorio**. Nunca se sirve una respuesta autorizada
sin revalidar `revoked_at`/`sessions_valid_after` en servidor.

### 4.5 Recuperación, duplicados y orden

- `eventId` (UUID) + `sequence` obtenida con `nextval()` de una secuencia de
  base de datos (no un `UPDATE` por evento, que recrearía la fila caliente de
  BT-12). TTL del store local de `eventId` **≥ 2 × la suspensión máxima
  observada** (>140 s), para no tratar duplicados como nuevos.
- **No existe replay en Broadcast ni en `postgres_changes`**: la reconexión
  siempre hace refetch completo del dominio activo; el watermark es la
  `sequence` del snapshot obtenido. No se usa `since` sobre el canal.
- Si hay hueco, se descarta el evento, se hace refetch completo y se fija el
  watermark al snapshot; nunca se aplica un evento a medias.
- `visibilitychange` → refetch de dominios críticos como red de seguridad.
- Los eventos son señales de "invalidar", nunca comandos de escritura.

### 4.6 Límites Free, dimensionamiento y alternativas

| Opción | Evaluación |
|---|---|
| Supabase Broadcast | **Opción preferida pero NO dimensionada.** No publica tablas. Requiere verificar `realtime.setAuth`, JWT secret y cupos. |
| Supabase Realtime (`postgres_changes`) | Solo sobre `system.audit_events` con publicación limitada a `INSERT`; riesgo de exponer `changes` JSONB. No sobre `cash.*`, `money.*`, `sales.*`, `clients.*`. |
| Presence | No necesario (no hay edición concurrente del mismo registro). |
| WebSockets propios | Exigiría otra superficie en Render Free; no recomendado. |
| Polling 15–30 s | Respaldos para dominios no financieros; no cumple p95 ≤1 s. |
| Refetch al enfocar | Red de seguridad complementaria. |

**Plan B obligatorio:** un feature flag por dominio activa Broadcast solo
mientras `canales_activos` esté por debajo del límite observado; al agotarse,
degrada a polling. Los cupos concretos y el coste por negocio están
**sin verificar** (no se crearon recursos para medirlos).

### 4.7 Criterio de aceptación para una futura implementación

1. Dos sesiones QA independientes, mismo `business_id`, distinto actor.
2. p95 de «evento → dato visible» ≤1 s **en steady-state**, excluyendo
   ventanas de suspensión de Render/Supabase (disponibilidad se mide aparte).
3. Cero eventos con datos financieros o personales en canales públicos.
4. Revocación cierra la suscripción en <1 s **con la API despierta**; si no,
   expira localmente por `exp`.
5. Reconexión tras corte hace refetch y consume duplicados sin corrupción.
6. Ninguna mutación muestra «confirmado» antes del COMMIT.
7. El cliente tolera la ausencia de eventos durante la suspensión **sin
   mostrar datos stale como frescos**.

## 5. Confianza de este assessment

- **Verificado:** ausencia de código Realtime/polling/refetch; único `storage`
  event; ausencia de tablas publicadas en repo y dump; comportamiento por
  dominio deducido de los `useEffect`.
- **No verificado:** configuración Realtime remota del proyecto Supabase;
  cupos concretos del plan Free para canales/conexiones; comportamiento real
  con dos sesiones (no existe mecanismo que medir).
- La propuesta es una recomendación de arquitectura, **no una decisión
  autorizada**; Actor B debe aprobarla antes de cualquier implementación.
