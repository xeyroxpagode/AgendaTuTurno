# 06 — INFRASTRUCTURE_EVOLUTION

Qué problemas se resuelven con código y cuáles exigirían mejores recursos.
No se contrató nada, no se migró nada y no se modificó DNS.

## 1. Estado estructural verificado

| Capa | Configuración efectiva | Limitación medida o documentada |
|---|---|---|
| Web Render Free | `oregon`, 1 instancia, `no-cache`, `autoDeploy=no` | Suspensión tras 15 min; **42.8 s** medidos en frío. |
| API Render Free | `oregon`, 1 instancia, start `tsx` | Sin respuesta en **70 s** de timeout en frío (latencia real ≥70 s, no determinada). |
| Supabase Free `ftgjwyfnpnpkhonienwk` | `us-east-1`, PostgreSQL 17.11.0.003, `ACTIVE_HEALTHY` | 500 MB DB, pausa tras 1 semana, 2 emails/h, sin PITR. |
| Red | Cliente AR → Render Oregón → Supabase Virginia | RTT interregional en cada auth/query. |
| Pooler | `aws-0-us-east-1.pooler.supabase.com:6543`, tx mode, `max:10` | IPv4 obligatorio; host directo AAAA `ENETUNREACH` desde Render. |
| CPU/memoria | No consultables (`/metrics` 404 con el token disponible) | `UNVERIFIED`: sin afirmaciones de uso. |

## 2. Problemas que **persistirían** contratando mejores servidores

Estos son defectos de código/datos; un servidor mayor solo los hace más visibles
o los paga más rápido, pero no los elimina:

| ID | Problema | Por qué persiste |
|---|---|---|
| BT-01 | N+1 de ~900 queries/día en `availability/search` | Más CPU no reduce el número de roundtrips ni evita bloqueo del event loop. |
| BT-02 | `getUser()` remoto por request | Sigue siendo un RTT a GoTrue por cada GET mientras no se reutilice/revalide localmente. |
| BT-03 | 44–55 revalidaciones por endpoint H09 | Una instancia mayor ejecutará las mismas queries redundantes. |
| BT-08 | Fan-out 5–11 requests por navegación | Más ancho de banda no quita cascadas ni duplicados. |
| BT-06 | `no-store` global sin caché | Siempre paga el camino completo. |
| BT-10/BT-11 | Índices ausentes y `UNION ALL` sin pushdown | Un plan seq scan sigue siendo seq scan con más RAM; solo cambia el tiempo absoluto. |
| BT-15 | Sin Realtime | Ningún plan pagado crea la suscripción por sí solo. |
| BT-16 | Sin optimismo/feedback en finanzas | Es diseño de UX, independiente del hosting. |
| BT-23 | RLS sin políticas | Más capacidad no corrige el aislamiento. |
| BT-14 | `scryptSync`/`Intl` en el event loop | Un hilo sigue siendo un hilo; ayuda el perfil, no el plan. |

**Conclusión matizada (tras revisión EGM):**
existe trabajo redundante **demostrado por código** (BT-01/02/03/07/08), pero
su contribución al tiempo total es una **hipótesis no instrumentada** (BT-25).
No se puede afirmar que sea «la mayor parte» de los 1.5–1.8 s y 6–8 s medidos
hasta ejecutar la Fase 0. Lo que sí es defendible es la distinción de
**propiedad presupuestaria**: estos ítems se corrigen con código y USD 0,
mientras que la suspensión y el RTT interregional son del plan contratado.
Contratar más servidor sin corregir los ítems de código produciría una mejora
limitada e incierta; corregir el código sin cambiar el plan no elimina cold
starts ni latencia geográfica.

## 3. Problemas que sí mejorarían con otros recursos

| Necesidad | Mejora esperada | Coste estimado | Evidencia de este audit |
|---|---|---|---|
| Instancia Render siempre activa | Elimina el **despertar por inactividad** (42.8 s Web; API ≥70 s); el arranque por deploy/reinicio sigue sujeto a BT-13 | **≈USD 14/mes mínimo** (2 servicios × USD 7), sin incluir Supabase | BT-04 medido |
| Región de Render cercana a Supabase/usuarios | Reduce RTT de cada auth/query | requiere crear servicio en otra región | BT-05 confirmado topológicamente |
| Supabase Pro | PITR, más DB/egress, projectos adicionales,SMTP | USD 25/mes | `FREE_LIMITS.md`, `ENVIRONMENTS.md` |
| Resend verificado / SMS | Supera 2 emails/h y habilita recuperación real | USD 0–20/mes + variable SMS | `ARCHITECTURE.md:51-53` |
| Monitoring/SLA | Métricas de CPU/memoria y alertas | variable | `/metrics` 404; BT-25 |

**Importante:** estos recursos tampoco arreglan por sí solos BT-01/02/03/10/11;
son complementarios, no sustitutos del trabajo de código.

## 4. Alternativas geográficas gratuitas (investigación, sin crear recursos)

El encargo pide investigar alternativas de proximidad **sin crear recursos ni
migrar datos**. Resultado:

| Alternativa | Viabilidad USD 0 sin crear recursos | Conclusión |
|---|---|---|
| Cambiar región del Web/API Render | No: exige crear un servicio nuevo en otra región y migrar el dominio. | Descartada por restricciones. |
| Crear proyecto Supabase en `sa-east-1` (Brasil) | Exigiría liberar cupo Free o crear proyecto; hay 3 inactivos pero no se autorizó reactivar/migrar. | Descartada; anotada como opción futura. |
| Usar pooler regional más cercano al usuario | El pooler disponible es `us-east-1`; el host directo es IPv6-inalcanzable desde Render Free. | Sin cambio posible hoy. |
| CDN/edge caching de recursos estáticos en el dominio | No se configuró ni se autorizó cambiar DNS; el Web ya sirve `_next/static` desde Render. | Pendiente de decisión; no implementar. |
| Reducir roundtrips (BT-02/03/07/08) | Sí, 100 % de código. | **Única vía geográfica disponible con USD 0.** |

No se creó ningún recurso, no se cambió DNS y no se migraron datos.

## 5. Cuándo justificaría contratar

Criterios sugeridos (decisión de Actor B, no recomendación autorizada):

1. Tras Fase 0–3 del plan gratuito, los GET staff siguen con p95 >500 ms y se
   demostró que el tiempo restante es red/hosting, no código.
2. Se requiere disponibilidad comercial con SLA: el cold start medido deja de
   ser aceptable.
3. Existen datos reales (hoy no) y se necesita PITR/backups automáticos.
4. El volumen supera 500 MB DB o 5 GB egress del plan Free.
5. Se requiere SMS o email por encima de los límites integrados.

Antes de eso, la evidencia indica que **la optimización de código es la palanca
correcta y gratuita**.

## 6. Riesgos de infraestructura no resueltos por este audit

- Sin CPU/memoria de Render: no se puede descartar saturación de la instancia
  única bajo cargas mayores a las probadas (20 concurrentes en `/health`, 10 en auth).
- Sin métricas de conexiones del pooler: el papel exacto de `max:10` en la
  degradación observada (BT-12) queda como hipótesis.
- Sin cupos Realtime verificados en el proyecto remoto: la propuesta de
  `04_REALTIME_ASSESSMENT.md` no puede dimensionarse hoy.
- La pausa de Supabase por inactividad no se provocó (sería destructiva para la
  continuidad del staging); su efecto se toma de la documentación oficial ya
  citada en el paquete Cloud.

## 7. Modelo de capacidad por negocio (pendiente, crítico para SaaS)

La auditoría **no encontró** cotas por tenant. Para una propuesta SaaS
multi-business hacen falta y se registran como trabajo pendiente:

| Dimensión | Estado | Necesidad |
|---|---|---|
| QPS y filas/día por `business_id` | No medido | Definir cota antes de prometer multitenancy. |
| Crecimiento de `system.audit_events` frente al límite de 500 MB | No proyectado | Política de retención/particionado antes de usarlo como fuente de eventos. |
| Reparto del pool `max:10` entre negocios | No medido | Umbral de saturación con N negocios simultáneos. |
| Canales/mensajes Realtime por negocio | No verificado | El diseño de `04` crea hasta 5 canales por negocio: 100 negocios = 500 canales sin cupo confirmado. |
| Aislamiento | `service_role` + filtros `business_id`; RLS sin políticas | Políticas RLS por `business_id` o tests de invariante que prohíban query sin filtro de tenant. |

Nota adicional: el dump contiene 97 `CREATE TABLE` pero solo 68 con RLS. Las
**29 tablas restantes no fueron enumeradas ni clasificadas** en esta auditoría;
su exposición potencial queda como verificación pendiente, no como hallazgo
cerrado. Tampoco se confirmó el cupo Realtime remoto.

Coste de recurso (no facturado, pero real): los índices propuestos en BT-10
añaden B-trees por fila escrita y ocupan espacio dentro de los 500 MB; las
estimaciones de bytes por fila requieren medición con volumen sintético.
`USD 0` significa **coste facturado cero**, no coste de recurso cero.
