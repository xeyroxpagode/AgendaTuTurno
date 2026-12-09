# C02 — dependencia comercial mínima

Fecha: 2026-12-03. Responsable: Architect/Product. Baseline inspeccionada: `85db6012eb250eab6f73325a80c7ac68d0832361`, rama `feature/h09-global-reporting-implementation`, worktree `C:\Users\thega\Desktop\YoungKingZ-H09-Implementation`.

**Estado: PROPUESTA TÉCNICA, no aprobación de Actor A ni aceptación de producto. REC-G03 continúa IN_PROGRESS.** Este mini-lote entrega solamente este informe: sin cambios de aplicación, backend, contratos ejecutables, migraciones, datos, prototipos, permisos efectivos ni producción. No se consultaron `.env` ni secretos; no se abrieron sesiones adicionales.

## 1. Resultado y frontera autorizada

**Recomendación propuesta:** reutilizar H02 para identidad/presentación profesional, H04/H06 para foto/publicación de productos y H01 para autorización/idempotencia. Para portada, ubicación pública, retratos y trabajos administrables falta persistencia comercial explícita. La extensión mínima recomendada es **dos tablas pequeñas y dos columnas sobre `team.professional_profiles`**, una capability Owner no delegable y proyecciones públicas aditivas. No hace falta uploader, bucket, proxy de imágenes, catálogo multimedia universal ni motor editorial de versiones.

La segunda tabla conserva Trabajos y sus profundas/vínculos a reserva; no es una biblioteca de assets. Sustituirla por fotos anónimas perdería información del prototipo; guardar `serviceId` dentro de JSON sin FK debilitaría el aislamiento que H02 ya implementa.

| Clasificación | Dependencia / límite |
|---|---|
| `INDEPENDENT_DATABASE_FIX` + `CONTRACT_CHANGE` | Persistencia aditiva de perfil comercial y trabajos; migración versionada únicamente en QA aislado, pendiente de implementar/verificar. No es defecto runtime reproducido. |
| `FRONTEND_DEPENDENT_FIX` | Transferencia fiel de cover/retrato/galerías, ficha comercial, publicación y administración mínima; no rediseño administrativo genérico. |
| `ENVIRONMENT_DEPENDENCY` | Comprobar base QA, esquema realmente aplicado y sesión de prueba antes de migrar/probar. No hay conexión DB ni evidencia runtime en este lote. |
| Contenido pendiente | Actor A no proporcionó fotos reales del negocio/equipo/productos. Fixtures identificados sirven en QA, no acreditan identidad, titularidad/licencia del material ni contenido real publicable. |

La autorización del encargo permite **proponer** capacidades pequeñas indispensables y migración QA mínima; no convierte estas elecciones técnicas en decisiones aprobadas. Producción, despliegue, cobros académicos, matrículas, uploader complejo y funcionalidad ajena quedan fuera.

## 2. Autoridad recuperada y contradicciones

Fuentes obligatorias leídas completas: `.pcs/identity.md`, `.pcs/decisions/index.json`, `.pcs/decisions/REC-D001-fidelity-first.md`, `.pcs/decisions/REC-D002-feedback-binding.md`, `.pcs/roadmap.md`, `.pcs/tech-debt.md`, `.pcs/design/c02-feedback.md`, `.pcs/design/c02-recovery-ledger.md` y `.pcs/sessions/actor-a-v3-source-excerpts.md`.

Orden aplicado: encargo actual y contrato explícito de Actor A → REC-D001/002 y feedback trazable → prototipo efectivo → contratos H01–H09/código existente → propuestas del agente. Seguridad e integridad no se subordinan a fidelidad estética.

| Decisión confirmada / discrepancia | Resolución propuesta, no nueva aprobación humana |
|---|---|
| Client necesita portada, fotografías, profesionales/trabajos y productos: extractos Actor A `:50–63`; FB-A-CLIENT en feedback `:56`. | Fuentes persistentes y administrables; no iniciales/gradientes presentados como cierre comercial. |
| Fotografías ajenas no representan un negocio real; fixtures QA identificados: extractos `:156–166`; feedback `:37`. | Dataset QA separado, procedencia/crédito visible; ningún seed comercial real automático. |
| Fidelity First con profundas: REC-D001 `:7–15`; REC-D002 `:15–20`. | Trabajos conserva título, estilo, profesional y enlace al servicio, no una galería genérica sin destino. |
| Restricción PRIME histórica N3 frente a autorización actual mínima: REC-D001 `:20–24`. | Registrar dependencia limitada y propuesta ejecutable; no modificar backend/DB en este lote. |
| «Perfil propio» frente a permisos existentes. | `self.update` autoriza nombre/bio, **no** título, retrato, trabajos ni publicación. No ampliar esa frontera implícitamente. |
| Publicar presentación frente a poder reservar. | Flags comerciales independientes de `public_booking_enabled`, servicios elegibles, agenda y acceso Staff; ninguna foto habilita/deshabilita una reserva. |
| H07 discovery frente a experiencia comercial completa. | Reutilizar cursos publicados y contacto existentes; no inferir matrícula, cupos comprables, precio académico ni pago. |

## 3. Evidencia estática verificable

Las referencias siguientes describen archivos presentes, **no** la estructura instalada ni resultados de pruebas actuales.

| Fuente exacta | Hecho comprobado y consecuencia |
|---|---|
| `apps/web/src/features/public-store/api.ts:5–13,38–58` | `PublicBusiness` solo `id/name`; `PublicProfessional` solo `id/name/serviceIds?`; reserva usa `staffMemberId`. Son tipos locales web, no DTOs públicos compartidos completos. |
| `apps/api/src/modules/booking/routes.ts:259–267,270–297` | Directorio filtra negocio ACTIVE + booking público. Servicios públicos tienen publicación/categoría/términos; `bookingWindow` puede ser `null`. No hay cover/dirección en estas respuestas. |
| `apps/api/src/modules/booking/routes.ts:301–323` | Profesional público usa **`sm.id`**, nombres de `iam.persons`, Staff activo/con acceso y servicios publicados. No hace join a `professional_profiles`; no cambiar ese ID por el ID del perfil. |
| `apps/api/src/modules/availability/queries.ts:63–68` | Elegibilidad usa Staff y asignaciones de servicios, no existencia/publicación del perfil H02. Un join nuevo obligatorio alteraría H03. |
| `supabase/migrations/202610280001_h01_foundation.sql:18–36`; `apps/api/src/app.ts:60–62` | Negocio tiene nombre/timezone/status/version/autorización, no ficha comercial; `iam.persons.phone` es personal. No reutilizar teléfono privado como contacto del local. |
| `supabase/migrations/202610300002_h02_u02_professionals.sql:3–26`; `packages/database/src/professionals.ts:11–27` | Ya existen `professional_display_name`, `bio`, `public_title`, `revision`, FK compuesta al Staff y RLS. No hay retrato/portfolio/publicación comercial. |
| `packages/contracts/src/professionals.ts:16–40`; `apps/api/src/modules/professionals/routes.ts:17–25` | Administración cambia nombre/bio/título; `/me` solo nombre/bio. Schemas strict y cabecera `x-operation-id`. |
| `apps/api/src/modules/professionals/commands.ts:11–24,27–68,71–94`; `domain.ts:9–14` en el mismo módulo | Lock tenant-scoped, expectedRevision, no-op semántico, `executeOperation`, auditoría y ciclo de vida reutilizables. La igualdad actual solo contempla tres campos: no reutilizarla sin comparar también cualquier campo nuevo pertinente. |
| `apps/api/src/modules/professionals/queries.ts:16–21,40–56` | Representación administrativa incluye Staff ID/status/revision/timestamps. **No** serializarla completa en endpoints públicos. |
| `supabase/migrations/202610300001_h02_u01_catalog.sql:22–39,46–79,81–88`; `docs/h02/DATABASE_CONTRACT.md:7–15` | Servicio y términos poseen claves/FKs tenant-safe, publicación y términos inmutables. Esquema privado servido por Fastify; no reescribir Terms para fotografías. |
| `supabase/migrations/202611150001_h04_inventory.sql:5–19` | Producto ya tiene `image_url`, `published`, `active`, `use`, revisión y checks de publicación. `inventory.locations` es ubicación de stock/atribución, **no dirección comercial del local**. |
| `packages/contracts/src/inventory.ts:11–27`; `apps/api/src/modules/inventory/commands.ts:10–17,20–68`; `domain.ts:5–16` en ese módulo | Foto usa `.url()` de hasta 2000 caracteres, no validador HTTPS/relativo específico. Update es valor completo, conserva costo si falta permiso; publish exige activo/no INTERNAL. Lock de inventario e idempotencia existentes. |
| `apps/api/src/modules/orders/queries.ts:21–64` | Catálogo público ya expone `imageUrl`; solo productos activos/publicados/no INTERNAL/con precio. No expone costos, posiciones, compromisos ni existencias exactas. |
| `apps/web/src/features/inventory/InventoryWorkspace.tsx:143–153,291`; `apps/web/src/features/orders/ProductCatalog.tsx:127–128,183` | Ya hay edición URL y render `<img>` de producto. El `input type="url"` actual no admite cómodamente rutas relativas: adaptación futura focalizada, no otra tabla de fotos de producto. |
| `packages/contracts/src/index.ts:28–44,117–160,258–308` | No existe capability de ficha comercial. Owner recibe todas salvo recuperación; Reception no tiene `inventory.manage` por defecto, aunque puede recibir grant; Barber tiene `professionals.self.*`, sin administración delegable. |
| `apps/api/src/modules/iam/authorization.ts:45–64,101–125,154–195` | Actor/tenant/rol efectivo se derivan de identidad verificada; grants no compatibles se ignoran y scopes se comprueban server-side. Multirol no suma capacidades de roles inactivos. |
| `apps/api/src/modules/system/operations.ts:36–73,255–257,260–331`; `apps/api/src/app.ts:110` | Idempotencia por operación/actor/negocio/hash, auditoría, recuperación y `revalidateAuthority` ya disponibles. Este último verifica identidad, negocio ACTIVE, rol/sesión/contextRevision y grants dentro de transacción. Backend no depende de RLS para aislar su service role. |
| `docs/h02/API_CONTRACT.md:3,13,25,42–48`; `tests/h02/integration/professionals.spec.ts:23–35` | Contrato de tenant derivado, 404 cruzado, replay/no-op/revisión y recuperación; tests existentes cubren frontera self/admin y carreras. Existencia del test no demuestra ejecución actual. |
| `apps/api/src/modules/courses/routes.ts:123–130`; `repository.ts:71–104` en ese módulo; `packages/contracts/src/index.ts:103–106` | H07 ya tiene discovery de publicados/negocio ACTIVE y sesiones confirmadas/reprogramadas futuras; ninguna capability habilita inscripción/pago. |

### Referencia comercial efectiva, read-only

Root Client: `C:\Users\thega\Desktop\YoungKingZ-Client-Design`. Referencias siguientes relativas a ese root:

- `src/engine/fixtures.ts:33–61`: `ShopIdentity` tiene cover, identidad, ciudad, dirección y contactos comerciales. Son **fixtures**, no datos del negocio comprobados.
- `src/engine/fixtures.ts:88–227`: retratos `A-PORTRAIT-01…03`, trabajos `A-WORK-01…06`, cover `A-ATMOS-01`, productos `A-PROD-01…04` incluyen `photoUrl` de `images.unsplash.com` y créditos de demostración. **`A-PORTRAIT-04` y `A-ATMOS-02` no tienen `photoUrl`**; no contarlos como fotos recuperadas.
- `src/engine/fixtures.ts:825–889`: `publicWorks` conserva ID, título, estilo, profesional, servicio, asset y fecha ilustrativa.
- `src/client/screens/home.tsx:67–98,136–137,210–333,518–649`: portada, profesionales, Trabajos/lista/detalle, retrato y trabajos rotativos, CTA contextual a reserva. Justifica persistir identidad del trabajo y su relación al servicio.
- `src/client/components/media.tsx:45–69,103–115` y `src/engine/types.ts:16–28`: foto opcional, crédito/fallback; el comentario del componente no prueba que todo asset tenga foto ni que pertenezca a una persona real.

## 4. Registro de decisiones técnicas — todas PROPUESTAS

| ID | Propuesta | Motivo / alternativa |
|---|---|---|
| CD-P01 | Referencias de imágenes HTTPS/relativas validadas, render directo del navegador. | Sin subida, storage nuevo, scraping, download automático ni fetch/proxy server-side. |
| CD-P02 | Perfil comercial de negocio separado de identidad/autorización y de ubicaciones de inventario. | Revisión propia; evita sobrecargar H01/H04 o reutilizar datos privados. |
| CD-P03 | Retrato en perfil H02 + trabajos relacionales bajo revisión agregada del mismo perfil. | Reutiliza identidad, locks y lifecycle; FK compuesta al servicio mantiene integridad/tenant isolation y profundas fieles. |
| CD-P04 | Publicación explícita Owner para nueva presentación; sin workflow editorial complejo. | Un flag por ficha y otro por perfil; cambiar un contenido publicado actualiza el contenido vivo, con aviso claro. Sin snapshots draft/live. |
| CD-P05 | Una capability nueva `business.commercial.manage`, Owner-only/no delegable, para administrar y publicar ficha/retrato/trabajos. | No reutilizar `iam.self.update`, `inventory.manage` o `professionals.update` como autoridad genérica de publicar el negocio. Roles/grants existentes no ganan autoridad nueva incidentalmente. |
| CD-P06 | Producto continúa en H04/H06, cursos en H07 `DISCOVERY_ONLY`; QA separado. | Ninguna foto altera stock, ledger, pedidos, disponibilidad, precios ni actividad académica. |

### Alternativa sin esquema: viable solo como puente QA

Un manifest de fixtures versionado por `businessId` QA y assets del prototipo puede alimentar un adaptador explícitamente QA. Permite resolver composición, motion y responsive sin tocar DB y sin fingir contenido real. También puede aprovechar ya `inventory.items.image_url` y proyectar nombre/bio/título H02 con autorización de exposición explícita.

**No satisface por sí solo el objetivo final:** manifest no es administración Owner persistente, no tiene revisión/auditoría de publicación de negocio y no incorpora trabajos tenant-safe. No guardar JSON en `bio`, `public_title`, `display_name`, `description`, Terms, auditoría, `operation_attempts.response_body` ni metadata de Auth para esquivar una migración. No convertir stock locations en dirección. No crear artículos falsos de inventario para cover/retrato.

Una configuración estática de fotos reales aportada por el negocio podría evitar esquema para lectura, pero seguiría requiriendo despliegue para editar y no cumple administración mínima. No se recomienda como contrato final. La decisión entre puente QA y extensión persistente pertenece al Orchestrator dentro del alcance autorizado; no es aprobación de Actor A.

## 5. Contrato mínimo de datos propuesto

### Tipos pequeños compartidos

- `MediaRef = { url: string; alt: string; credit: string | null }`, strict; URL ≤2000, alt no vacío ≤160 y crédito ≤240; trim, texto plano, sin HTML. `null` retira cover/retrato; ausencia en PATCH significa conservar.
- `GalleryEntry = { id: UUID; media: MediaRef; caption: string | null }`, caption ≤120. Lista ordenada, 0–12, IDs únicos; reemplazo completo de lista, no uploader ni operaciones por archivo.
- `WorkInput = { id: UUID; title: string; styleLabel: string | null; serviceId: UUID; media: MediaRef }`, título 1–120, estilo ≤80; lista ordenada 0–12, IDs únicos. Profesional/negocio derivan del recurso/Actor; no se aceptan en cada entrada. Timestamp de publicación solo servidor.
- Límites 12/longitudes son decisiones **propuestas** de control de alcance/payload, no límites solicitados por Actor A. Un body excedido devuelve 400, no truncamiento silencioso.

### Esquema exacto recomendado

**A. `business.commercial_profiles` (nueva)**

| Columna | Forma / invariantes |
|---|---|
| `business_id` | UUID PK/FK → `business.businesses(id)`, `ON DELETE RESTRICT`; una ficha por tenant. |
| `tagline`, `city`, `public_address` | TEXT nullable, trim; máximos 160/120/240. Solo datos comerciales ingresados deliberadamente, nunca derivados de personas. |
| `public_phone`, `public_whatsapp`, `public_instagram_handle` | TEXT nullable; teléfono/WhatsApp E.164 hasta 16 caracteres, handle normalizado sin `@`, ≤30 `[A-Za-z0-9._]`. Opcionales, por los accesos comerciales existentes del prototipo; no nuevos canales de soporte/integraciones. |
| `cover` | JSONB nullable `MediaRef`. |
| `gallery` | JSONB NOT NULL DEFAULT `[]`, `GalleryEntry[]` 0–12. |
| `published` | BOOLEAN NOT NULL DEFAULT false. No backfill publicado. |
| `revision`, `updated_at` | BIGINT NOT NULL DEFAULT 1, entre 1 y `9007199254740991`; TIMESTAMPTZ NOT NULL DEFAULT now(). Independientes de version/autorización H01. |

No duplicar nombre/timezone: salen de `business.businesses`. No agregar slug, coordenadas, geocoding, mapas embebidos, horarios comerciales paralelos o CMS. Dirección es texto; si se necesita mapa, construir enlace externo desde ese texto sin consulta backend y sin inventar coordenadas. Contactos ausentes no generan CTA. Horarios reales, si se muestran, proceden de configuración H03 existente, no de esta ficha.

**B. `team.professional_profiles` (aditiva)**

Solo `portrait JSONB NULL` (`MediaRef`) y `commercial_published BOOLEAN NOT NULL DEFAULT false`. Se conserva **la revisión existente**, el display name/bio/public_title, PK/FK y lifecycle. No `avatar` en Auth/personas, ni segunda identidad profesional. No se publica ningún bio/título preexistente automáticamente.

**C. `team.professional_works` (nueva)**

| Columna | Forma / invariantes |
|---|---|
| `id`, `business_id`, `professional_profile_id`, `service_id` | UUID NOT NULL; `id` PK. FK `(business_id,professional_profile_id)` → `team.professional_profiles(business_id,id)` y `(business_id,service_id)` → `catalog.services(business_id,id)`, ambas RESTRICT. |
| `title`, `style_label`, `media` | TEXT no vacío ≤120, TEXT nullable ≤80, JSONB NOT NULL `MediaRef`. |
| `position` | INTEGER 0–11; UNIQUE `(business_id,professional_profile_id,position)`, diferible para reordenamiento atómico. Índice de esta restricción sirve a lectura por padre. |
| `published_at` | TIMESTAMPTZ nullable. Fecha editorial asignada por servidor al publicar por primera vez ese trabajo; no significa fecha de atención ni prueba de autoría. No se acepta del cliente, no se copia la fecha ilustrativa del prototipo. |

Sin revisión independiente: cualquier alta/cambio/reordenamiento/retiro de trabajos consume `expectedRevision` del perfil y lo incrementa una sola vez en la misma transacción. No endpoints de hard-delete de perfil/servicio; el retiro editorial de una entrada de trabajo puede eliminar esa fila, con auditoría del ID/campo retirado; no tiene efectos transaccionales H03–H09. Los IDs de entradas nuevas se generan al crear el borrador y se conservan al reintentar.

**Defensa DB:** checks de longitud/trim, estructura strict de MediaRef/GalleryEntry, listas/IDs únicos y URLs de forma pública permitida; helpers puros acotados `business.valid_commercial_media(jsonb)` y `business.valid_commercial_gallery(jsonb)`, sin red/IO, search_path fijo. El parser URL/allowlist detallado sigue siendo autoridad API, no se presume que una expresión SQL equivale a un parser URL. Cota ≤12 trabajos mediante position único 0–11. RLS habilitado en ambas tablas nuevas; REVOKE ALL de anon/authenticated y GRANT de uso/tablas a service_role, sin policies públicas. Revocar ejecución pública de helpers y otorgarla solo al rol backend cuando corresponda. No abrir esquemas Supabase al browser.

## 6. API, permisos y proyección pública propuestos

### Administración mínima

| Ruta propuesta / existente | Contrato y autoridad |
|---|---|
| Nueva `GET /v1/businesses/current/commercial-profile` | Actor tenant + `business.commercial.manage`. Devuelve ficha privada o `profile:null, revision:0`; incluye base id/nombre solo de su tenant. |
| Nueva `PATCH /v1/businesses/current/commercial-profile` | Campos de A salvo publicación; `expectedRevision` entero seguro ≥0; 0 solo para ficha inexistente. Primera escritura crea UNPUBLISHED. Misma capability. |
| Nueva `POST /v1/businesses/current/commercial-profile/publication` | `{expectedRevision, published}`; ficha existente y misma capability. |
| Nueva `GET/PATCH /v1/professionals/:professionalProfileId/commercial-presentation` | Misma capability nueva **y** `professionals.read/update` respectivamente; GET devuelve portrait/works/publicación/revisión; PATCH admite `portrait?`, `works?`, expectedRevision ≥1, al menos un campo. No modifica nombre/bio/título ni permisos de Staff. |
| Nueva `POST /v1/professionals/:professionalProfileId/commercial-publication` | `{expectedRevision, published}`; `business.commercial.manage` + `professionals.update`. No confundir publicación con lifecycle profesional. |
| Existentes `/v1/professionals/:id`, `/v1/professionals/me` | Conservan schemas y autoridad H02 de nombre/bio/título. Self solo nombre/bio; no aceptar portrait/works/publication por estos endpoints. Nombre/bio de perfil publicado se actualizan en vivo: avisarlo antes de guardar, sin ampliar campos editables. |
| Existentes `/v1/inventory/items/:id` y `.../:id/publish` | Mantener `inventory.manage` y delegación actual; endurecer validación de `imageUrl`, no inventar autoridad nueva sobre stock/costos. No otorgar `inventory.manage` a Reception para probar fotos. |

Añadir `business.commercial.manage` al catálogo de capabilities; Owner la obtiene por su regla actual `roleCapabilities.OWNER`. **No** añadirla a `delegableCapabilities`, `grantableCapabilitiesByRole.RECEPTIONIST` ni roles base Reception/Barber. Grant manual fuera de compatibilidad sigue ineficaz. No exigir esta nueva capability a mutaciones existentes de bio/título/producto, ni revocar sus permisos actuales.

No hay autorización existente para autoeditar fotos/portfolio/publicación: **no habilitarla** en este mínimo. Mostrar una foto ya pública en el perfil propio no requiere dar autoridad para editarla; no devolver borradores Owner por `/me`. Eventual autoedición multimedia exigiría decisión específica de campos/publicación, no se necesita para desbloquear esta dependencia.

### Lectura pública y preservación de H03

1. Nueva `GET /v1/public/businesses/:businessId/commercial-profile`: negocio ACTIVE; respuesta allowlist `{business:{id,name}, presentation:null | {tagline,city,address,phone,whatsapp,instagramHandle,cover,gallery}}`. Sin fila o sin publicar → `presentation:null`, **sin** borrar portada real mediante fallback ficticio. Negocio inexistente/inactivo → 404 genérico. No exigir booking público para mostrar el negocio ya determinado; esta lectura no habilita reservar ni altera el directorio actual.
2. Enriquecer aditivamente el endpoint público de profesionales existente con `presentation:null | {bio,publicTitle,portrait,works}`. Mantener `id=StaffMemberId` y `serviceIds` actuales. `name` usa `professional_display_name` únicamente cuando la presentación H02 está autorizada para ser pública; fuera de ese caso conserva el nombre que ya devuelve el contrato vigente. No añadir IDs de cuenta/persona/perfil ni estados internos.
3. Join de presentación **opcional**, siempre por `(business_id,staff_member_id)`, perfil ACTIVE + `commercial_published=true` y ficha comercial publicada; si falta/inactivo/no publicado → presentación null, **no desaparecer de la selección de reserva por ese motivo**. El listado base y la elegibilidad siguen el SQL H03 citado. Una baja de empleo/acceso continúa filtrándose como ahora. Desactivar el perfil H02 retira su presentación, no introduce una regla nueva de reserva.
4. Trabajos públicos: `{id,title,styleLabel,media,publishedAt,serviceId:UUID|null}` bajo la misma condición de publicación; profesional es el `id` padre Staff. Solo exponer `serviceId` si el servicio sigue publicado/activo/con categoría y Terms válidos y asignado al profesional. Caso contrario `null`, sin nombre/UUID privado ni CTA falsa. Una foto nunca garantiza un slot; reserva/quote revalidan H03.
5. Nueva profunda `GET /v1/public/businesses/:businessId/works/:workId`: misma proyección y todos los joins/filtros padre/tenant/Staff/servicio publicable. Trabajo retirado/otro tenant/no publicado → mismo 404. El portfolio agregado puede aplanarse para la lista Trabajos sin otro catálogo global ni búsquedas N+1. No usar endpoints administrativos para resolver profundas públicas.
6. Productos: mantener `PublicProduct.imageUrl` y filtros/proyección de `orders/queries.ts:21–64`. URLs antiguas no válidas se proyectan como null, **sin reescritura automática de filas/snapshots**. No cambiar órdenes previas ni `image_url_snapshot` para actualizar una foto de catálogo.
7. Cursos: usar las rutas H07 citadas y su publicación actual, sin endpoint/migración académica nueva. No afirmar que portada de local es foto de un curso; ausencia de una foto específica no autoriza inventarla.

Publicación del negocio **no** se convierte en kill switch de H04/H06/H07 ni en nuevo requisito de booking: gobierna únicamente los campos comerciales nuevos y presentación profesional nueva. Catálogos existentes conservan sus flags/contratos propios. APIs públicas nunca devuelven `revision`, operationId, provisioning_key, authorization_revision, Staff employment/access, email/teléfono personal, grants, costos, existencias o metadata de QA privada. Los IDs públicos requeridos para navegación/reserva viajan por API, no se exhiben en UI.

### Semántica de publicación, revisión y recuperación

- Ficha inicialmente privada; publicar exige cover válida y tagline/ciudad/dirección no vacíos. Contactos opcionales. Profesional: publicar exige perfil/empleo ACTIVE y retrato válido; cero trabajos es un vacío real permitido, no evidencia de Commercial Completeness.
- Owner revisa exactamente lo que será público y confirma derechos/ausencia de datos privados antes de publicar. Esa confirmación no acredita derechos externos automáticamente; si no hay material autorizado, no se publica como negocio real.
- Un solo valor persistido por agregado: **no hay borrador privado separado mientras está publicado**. UI distingue «Guardar borrador» de «Guardar cambios públicos» y ofrece despublicar antes de editar en privado. No prometer staging inexistente. Una entrada nueva guardada en un perfil publicado queda pública tras éxito confirmado y recibe `published_at`; cambios/reordenamientos conservan su primera fecha editorial. Despublicar oculta en nuevas lecturas, no borra capturas/cachés externas ya difundidas.
- Toda mutación nueva: authenticate/require → parse strict/canonicalización → `executeOperation` → locks tenant-scoped → expectedRevision → validaciones del valor resultante → no-op o cambio+una revisión+audit → revalidar autoridad vigente antes de devolver/commit. Revalidar también no-ops. No extender la refactorización a todos los comandos históricos.
- Reutilizar `revalidateAuthority` dentro de cada transacción nueva, con capability nueva y las existentes pertinentes; no atribuir esa garantía a H02 actual, que no la invoca. En replay exitoso el handler no corre: las rutas nuevas deben comprobar autoridad vigente antes de invocar `executeOperation`, incluyendo la revalidación de contexto dentro de una transacción corta. Mantener respuesta persistida mínima `{id,revision,changed,published?}`, nunca borradores/contactos/URLs. No cambiar globalmente el núcleo de idempotencia en este lote.
- Para primera ficha, serializar por negocio mediante advisory lock dedicado estable (semilla distinta de 104/404), ya que no existe fila que bloquear. Para ficha existente bloquear su fila. Para profesional seguir orden H02 `StaffMember → ProfessionalProfile → trabajos/servicios ordenados`; bloquear perfil siempre, usar FK compuesta y validar/lockear servicios del mismo tenant. No insertar/upsert un Work ID perteneciente a otro perfil/tenant; error genérico sin revelar pertenencia. Auditoría y conjunto final de trabajos se confirman atómicamente.
- Revisión obsoleta → 409 `STALE_REVISION` incluso para no-op. Datos inválidos → 400 `VALIDATION_ERROR`; falta de capacidad → 403; recurso cruzado → 404; publicación incompleta → 409 `CONFLICT` con requisitos de **su** recurso. No introducir códigos nuevos si los existentes expresan el caso.
- Hash incorpora comando, recurso y payload normalizado incluyendo orden/IDs; replay exitoso mismo actor/tenant/payload devuelve resultado original sin otra revisión/auditoría. ID reutilizado con payload/actor/tenant distinto → `IDEMPOTENCY_CONFLICT`. Fallo consumido: nueva intención corregida usa ID nuevo. Timeout/recarga: consultar `/v1/operations/:operationId`; no generar otro intento ciego ni anunciar éxito por optimismo.
- No-op profundo de media/listas conserva revisión y no crea evento de dominio. Cualquier modificación publicada revalida requisitos; retirar cover/retrato obligatorio exige despublicar primero. No inferir atenciones/autoría/consumos de fotos.
- Caché: nuevas lecturas con `Cache-Control: no-store`, sin caché compartida de borradores. Tras confirmación, refrescar proyección afectada; invalidar borradores/consultas al cambiar negocio/rol/contextRevision, conservar solo borradores del contexto válido. Documento HTML/SSR tampoco debe retener presentación despublicada. No invalidar agenda/finanzas como si hubiera efecto de dominio.

## 7. Validación media y ausencia de SSRF — CD-P01

1. Parser compartido strict y probado para nuevas referencias y `inventory.imageUrl`: trim, ≤2000, sin controles, NUL, backslash, fragmento, userinfo ni esquemas `http:`, `data:`, `blob:`, `file:`, `javascript:`. No URLs de sesión/signed/private, parámetros de credenciales, tokens, cabeceras ni cookies guardadas como media.
2. HTTPS absoluto: `new URL`, puerto vacío/443 y hostname exacto de una allowlist de proveedores de assets autorizados por ambiente; sin comodines, IPs, localhost, redes internas ni hosts arbitrarios. Para QA se puede autorizar **solo** `images.unsplash.com` recuperado del prototipo. No hay host real del negocio autorizado aún. Queries únicamente transformaciones públicas tipadas del proveedor (`auto`, `fit`, `crop`, `w`, `h`, `q`, `fm`) con valores/cotas explícitos; rechazar claves desconocidas, duplicadas, tokens/firmas. Canonicalización determinista sin deformar el path. Las URLs de referencia deben pasar tests concretos, no asumirlo por extensión.
3. Relativa root-based: exclusivamente `/media/commercial/...` y, solo en QA, `/qa-fixtures/c02/...`; rutas ASCII de assets estáticos aprobados, extensión raster `.jpg/.jpeg/.png/.webp/.avif`, sin `//`, percent-encoding, `.`/`..` como segmento, query, fragmentos o enlaces a endpoints. Nunca resolverlas como rutas de filesystem a partir de input del usuario. No aceptar `/v1`, `/api`, páginas privadas o `/_next/image`. Esto no crea uploader: archivos controlados por repositorio/entrega autorizada.
4. **Cero fetch server-side de la URL:** sin HEAD para validar existencia, metadatos, descargas, proxy, OpenGraph ni optimización remota por `next/image`. Render `<img>` directo en browser, dimensiones/aspecto declarados, lazy salvo cover pertinente, referrerPolicy `no-referrer`; no reenviar headers de la app. Proveedor externo debe soportar carga anónima/CORS si se usa `crossOrigin="anonymous"`; si no, usar referencia estática autorizada, no proxy autenticado. CSP img-src restringida a self y hosts exactos permitidos, sin ampliar connect-src/frame-src. El browser aún contacta al proveedor: HTTPS/allowlist no prueban licencia, permanencia ni autenticidad.
5. No SVG/HTML externo, iframes, scripts de Instagram ni URL libre para WhatsApp/mapa. Enlaces de contacto se construyen desde valores tipados, con apertura externa segura; ninguna integración server-side.
6. Validar también al proyectar lectura (incluidos URLs históricos de producto), para no publicar valores legacy inseguros. Un valor histórico incompatible no se corrige silenciosamente; conservar en DB/snapshots y mostrar falta de foto hasta corrección deliberada. Update completo de producto con URL antigua inválida deberá explicar el error y permitir retirarla/sustituirla, sin perder el resto del formulario.
7. Error 404/imagen rota conserva layout y muestra estado honesto; no se cuenta como foto cargada. Créditos y etiqueta QA no desaparecen por fallback. Verificar carga real en browser/red: validar sintaxis no prueba que haya imagen ni que sea la imagen correcta.

## 8. Migración QA mínima, compatible y reversible — propuesta, no ejecutada

Nombre reservado **a confirmar contra árbol real antes de implementar**: `supabase/migrations/202612030001_c02_commercial_presentation.sql`. No modificar migraciones H01–H09 anteriores. La fuente instalada se comprobará mediante listado de columnas/constraints/migration versions sin datos personales; este informe solo verificó fuentes SQL.

Forward transaccional: helpers JSON/checks → nueva ficha → dos columnas aditivas de profesional → trabajos/FKs/índice → permisos/RLS. Defaults privados y vacíos; sin seeds ni backfill de información, sin cambiar revisiones existentes, nombres, precios, Terms, snapshots u operaciones previas. Sin triggers que muten dominios H03–H09. Requiere sincronizar modelos Drizzle nuevos/columnas existentes: no basta SQL (ver `packages/database/src/base.ts:16–27`, `professionals.ts:11–27`, y exports de esquema).

Compatibilidad: el código anterior sigue usando columnas existentes y sus inserts con listas explícitas funcionan; las respuestas públicas son aditivas. Ningún campo nuevo requerido en peticiones históricas. Despliegue QA futuro en orden esquema → API → UI; la API/UI nueva no arranca como si el esquema existiera cuando falta: verificar versión y reportar bloqueo, no sembrar/migrar al servir requests.

**Rollback QA versionado** fuera del directorio de forward migrations (por ejemplo `scripts/sql/rollback-202612030001-c02-commercial.sql`, archivo futuro, no creado aquí): retirar API/UI nueva primero, exportar únicamente tablas/campos nuevos QA si se requiere conservar trabajo; transacción con locks y `DROP` explícitos, sin CASCADE, en orden `team.professional_works` → columnas `portrait/commercial_published` del perfil → `business.commercial_profiles` → helpers JSON. Constraints de columnas/tablas se retiran con sus objetos. No borrar perfiles, servicios, productos, auditoría ni intentos. Retirar solo versión `202612030001` del registro **de esa DB QA** tras rollback exitoso para permitir reapply; no alterar el archivo forward histórico. Reversible de estructura, no recuperación mágica de contenido: sin exportación se perderían las nuevas entradas QA. No es rollback productivo.

Reutilización del runner requiere cautela: `scripts/apply-migrations.ts:59–70` limita loopback y nombres H01…H08; `:90–98` **borra el target existente cuando se usa `--template`**; `:136–157` crea base/shim/registro **antes** de atender `--dry-run` (`:173`). Por tanto **no tratar `--dry-run` como read-only, no ejecutar `--template` ni reset**. No se ejecutó aquí. El Orchestrator debe identificar y autorizar base QA vacía/desechable, puerto real, versiones y runner adecuado; ningún comando genérico `supabase db reset`, base `postgres` compartida o migración productiva.

Pruebas de migración futuras: upgrade sobre fixture QA con datos históricos → comparar invariantes/conteos no sensibles y revisiones previas → probar inserts/update con código anterior → roundtrip down/up en DB QA desechable y comprobar que catálogo/perfiles/stock/Terms siguen intactos. Permisos anon/authenticated deben seguir denegados antes y después. El runner con shim Auth no demuestra autenticación runtime real: esa validación requiere el stack QA y sus identidades verificadas.

## 9. Mini-lotes ejecutables posteriores (no ejecutados)

| Orden | Trabajo focalizado y salida verificable |
|---|---|
| M1 | Ratificar selección técnica/alcance con Orchestrator, inventariar fotos autorizadas o fixture QA y target DB; comprobar Git/guías Next instaladas antes de modificar web. Si no hay fuente real, registrar bloqueo de contenido real, no inventarlo. |
| M2 | Contratos/parser de media/DTOs públicos/permiso no delegable + tests unitarios; preparar migración forward/down y modelos Drizzle. Review read-only de aislamiento/compatibilidad antes de aplicar solo en QA autorizada. |
| M3 | Commands/queries/rutas de ficha y media profesional, reutilizando infraestructura; prueba real API/DB de auth, replay, revisión y publicación. Endurecimiento URL de producto focalizado, sin cambios de inventario. |
| M4 | Administración contextual Owner (ficha de negocio; Equipo → Personal → persona → presentación) y perfil propio limitado a lo ya autorizado. Formulario URL + preview/alt/crédito y lista corta ordenable de trabajos; alta con `+`, sin uploader, sin autoalta al entrar. Reutilizar editor de producto. |
| M5 | Transferencia Client fiel de portada/comercial/profesionales/trabajos/profundas/productos/cursos; motion y desktop en cada superficie, estados reales y retorno hacia reserva sin perder selección. Crítica/auditoría independientes; no aceptación humana presumida. |

Traza mínima: FB-A-CLIENT + FB-H1-12 → CD-P01…06 → portada/ficha/profesional/Trabajos/producto y administración Owner → componentes media/preview/colección compartidos → tests siguientes → evidencia UI/API/DB → aceptación pendiente. Ninguna fila es implementación.

### Plan focalizado de pruebas

Usar suites dentro de `tests/h02/{unit,integration,e2e}` para dependencia comercial; URL compartida añade cobertura H04, proyección pública/regresión H03/H06 y discovery H07. `vitest.config.ts:5–9` ya descubre H02 y serializa archivos. Casos y ficheros nuevos son propuestas; **no se ejecutaron tests de producto en este lote**.

| Prioridad | Caso y evidencia necesaria |
|---|---|
| P1 | Owner A intenta GET/PATCH/publicar perfil/trabajo de B, Work ID ajeno y serviceId B: 404/validación genérica, cero filas/revisiones/eventos de B alterados. Inserts SQL cruzados a Works fallan por ambas FKs compuestas. |
| P1 | JWT ausente/Client/Barber/Reception sin autoridad nueva no administra ni publica; grant incompatible no habilita. Multirol con rol Barber/Reception activo no usa derechos Owner inactivos. Cambiar rol/tenant revoca uso del borrador anterior. |
| P1 | Self permite nombre/bio únicamente; portrait/works/publication/publicTitle inyectados devuelven 400/403 y no cambian nada. Perfil inexistente no se crea desde self. Delegación actual de producto/profesionales sigue funcionando solo en sus fronteras previas. |
| P1 | Revocación de sesión/rol, negocio suspendido o contextRevision cambiada durante una mutación nueva: revalidación aborta dominio/audit de éxito; intento queda según núcleo existente. Probar además replay con autoridad revocada/cambiada: no revelar payload ni respuesta de otro contexto. |
| P1 | Dos escrituras con igual revisión (Owner/Owner; Owner media/self bio): exactamente una confirma, otra 409; colecciones y foto no se pierden parcialmente. Primera ficha concurrente expectedRevision 0: una creación; no duplicados. |
| P1 | Mismo operationId/payload: replay idéntico, una revisión y un evento. Otro payload/actor/tenant: conflicto. No-op profundo sin incremento/evento; revisión obsoleta no-op rechazada. Timeout tras commit recupera intento original; fallo consumido no se reejecuta automáticamente. |
| P1 | Draft de negocio/perfil no filtra cover, contactos, bio/título nuevos o trabajos por API pública, SSR, detalle directo ni caché; despublicar retira lista y profunda. Professional.id sigue siendo Staff ID; sin perfil comercial todavía puede reservar según H03. |
| P1 | Public payload allowlist exacta con sentinels privados en DB: sin email/phone personal, persona/cuenta/profile IDs, revisions, costos, stock/ubicaciones, grants, trazas ni operationId. Servicio retirado de un trabajo no filtra su UUID/nombre y no ofrece CTA inválida. |
| P1 | URLs: aceptar cada URL del manifest QA y ruta estática permitida; rechazar userinfo, tokens/firmas, puertos/hosts no autorizados, IPs locales codificadas, protocolos alternativos, `//`, backslashes, traversal simple/doble codificado, SVG, query duplicada/desconocida. Confirmar cero peticiones salientes del servidor/proxy/`/_next/image` al guardar/renderizar; en browser solo hosts de media autorizados, sin headers privados. |
| P1 | Media de producto no altera positions/movements/commitments/precios/ventas; retirar o cambiar imagen no reescribe snapshots previos de pedido. Publicación sigue excluyendo INTERNAL/inactivo/no publicado. H07 continúa sin CTA/endpoints de inscripción/pago. |
| P2 | Lista 0/1/12; duplicado de ID, 13 entradas, JSON extra, strings largos, alt vacío y cross-parent Work ID rechazados sin cambios parciales; reordenamiento mantiene IDs/fecha editorial, retiro devuelve 404. |
| P2 | Up/down/up QA y compatibilidad anterior; RLS/permisos de tablas/helpers; revisión/Terms/datos históricos intactos. Guardas de target y ausencia de operaciones productivas documentadas. |
| P2 | Recorrido real Owner borrador → preview → publicar → Client cover/profesional/Trabajo → reservar con selección preservada → Owner despublicar → profunda no disponible. Editar contenido vivo advierte efecto; self bio y título Owner reflejan la publicación autorizada sin otorgar nuevas acciones. |
| P2 | Producto con foto válida/rota/ausente; fixtures con créditos visibles; galerías teclado/foco/Escape/retorno y reduced motion. Comparar prototipo/corrección/runtime en 320/360/390/430/768/1024/1280/1440, no captura aislada. Teléfono físico solo si disponible. |

Comandos futuros focalizados, únicamente tras comprobar target/entorno de tests: `pnpm exec vitest run tests/h02/unit`, luego archivos de integración nuevos explícitos y regresiones `tests/h02/integration/professionals.spec.ts`, `tests/h03/integration`, `tests/h04/integration`, `tests/h06/integration`, `tests/h07/integration` según impacto. E2E focalizado con Playwright sobre QA verificada y posterior recorrido manual; los tests existentes crean/mutan datos y no deben apuntar a entornos no autorizados. Compilar/typecheck no certifica exposición pública ni comportamiento humano.

## 10. Fixtures y límites de cierre

- Recuperar inicialmente referencias de assets del prototipo, **no descargar/copiar binarios en este lote**. Futuro manifest QA registra root/archivo/línea, assetId, URL, crédito, destino y hash si se copia autorizado; nada de credenciales. No convertir licencia/comentario del prototipo en prueba de permiso del negocio.
- Dataset identificado en todo el recorrido: «Demostración QA — fotos y datos de referencia; no corresponden al negocio/equipo/productos reales»; conservar también crédito pertinente. No copiar teléfonos/direcciones/nombres ficticios como datos comerciales reales. Créditos de producto QA pueden proceder de ese manifest sin nueva columna de inventario; material real con atribución requerida exige fuente/atribución resuelta antes de usarlo.
- Seed QA futuro separado e idempotente por claves/IDs explícitos; guardas de ambiente **server-side**, tenant QA enumerado, no ejecutado desde request ni producción. No reutilizar tenants reales. Los flags de publicación QA solo exponen dentro del entorno QA aislado y rotulado; nunca promover fixtures a producción como contenido comercial. Sin manifiesto autorizado/carga real de fotos, no certificar Commercial Completeness.
- No rellenar `A-PORTRAIT-04`/`A-ATMOS-02` con otra persona por conveniencia ni afirmar que son fotos. Si no hay foto autorizada para ese sujeto, mostrar ausencia honesta y registrar dependencia pendiente.

**Verificación de este informe:** análisis estático y fuentes documentales; no reproducción runtime, no DB instalada comprobada, no tests nuevos/ejecutados, no migración aplicada, no aceptación visual/humana. Contenido real sigue pendiente; arquitectura propuesta requiere resolución serializada del Orchestrator y validación posterior. **No se emite PASS de REC-G03 ni se modifican sus estados.**

Estado Git inicial protegido: `.gitignore`, `apps/web/src/app/globals.css`, `supabase/config.toml` modificados; `.pcs/`, `AGENTS.md`, `scripts/c02-recovery-media.py`, `scripts/c02-reference-server.mjs`, `scripts/c02-runtime-observe.cjs` untracked. Índice inicialmente vacío. Esos cambios no pertenecen a este lote; única escritura propia: este archivo. Sin stage/commit/push, ramas ni worktrees nuevos.
