# H010 — Baseline técnico y operativo (DR00)

> Estado observado en runtime del workspace `YoungKingZ-Cloud-Free-Deployment`. Sin modificaciones al código productivo.

## 1. Identidad del repositorio

| Campo | Valor |
|-------|-------|
| Workspace | `C:\Users\thega\Desktop\YoungKingZ-Cloud-Free-Deployment` |
| Git root | Confirmado (repositorio) |
| Rama actual | `cloud/free-deployment` |
| HEAD | `7e866896845beb9886dc279fcd8ad2ab98548065` |
| Último commit | `7e86689 chore: incluir next-env.d.ts generado por build` |
| Commit anterior | `e1ef71d H010: Etapa 1 - Integrar diseño terminado con patrón HomePlus en cloud/free-deployment` |
| Remote origin | `https://github.com/xeyroxpagode/YoungKingzBarber.git` (fetch + push) |
| Remote secundario | `h09-impl` → `C:\Users\thega\Desktop\YoungKingZ-H09-Implementation` (local path) |
| Working tree | Limpio (sin cambios sin commit) |
| Worktrees relacionados | Ninguno creado en este workspace |

## 2. Estructura del monorepo

| Paquete | Ruta | Tecnología |
|---------|------|------------|
| Web (frontend) | `apps/web` | Next.js 16.4.5, React 19, TypeScript |
| API (backend) | `apps/api` | Fastify, TypeScript |
| Contratos compartidos | `packages/contracts` | TypeScript |
| Base de datos | `packages/database` | TypeScript (Drizzle/Supabase) |
| UI library | `packages/ui` | React components + CSS (`ces-components.css`) |
| Config compartida | `packages/config` | TypeScript |

## 3. Scripts y configuración clave

- `package.json` (root): pnpm workspace, scripts `dev`, `build`, `typecheck`, `lint`, `test`, `test:e2e` (Playwright), `supabase:start/stop/status`, `db:reset`, `db:verify`, `evidence`.
- `render.yaml`: despliegue en Render Free, dos servicios (`youngkingz-api-staging`, `youngkingz-web-staging`), rama `cloud/free-deployment`, `autoDeploy: false`, healthCheckPath `/health`, build commands `pnpm --filter @youngkingz/api build` y `pnpm --filter @youngkingz/web build`.
- `playwright.config.ts`, `playwright.g01.config.ts`, `vitest.config.ts`, `tsconfig.json`, `postcss.config.mjs`, `.env.example`.

## 4. Puertos y entornos conocidos (históricos, verificar efectivo)

| Servicio | Puerto | Nota |
|----------|--------|------|
| Frontend local | 3100 | `http://127.0.0.1:3100` |
| API local | 4100 | `http://127.0.0.1:4100` |
| Supabase API/Auth local | 55321 | Verificar |
| PostgreSQL local | 55322 | Verificar |
| Referencias de diseño | 5311–5315 | Owner/Barber/Reception/Client/HomePlus |

## 5. Cambios preexistentes protegidos (no son trabajo propio)

| Archivo | Cambio | SHA256 |
|---------|--------|--------|
| `apps/web/src/app/globals.css` | Navbar active | `E6555A3A3D75AD79426F56F96997B2E57222D8E7137B803DD707169F83F4656F` |
| `supabase/config.toml` | local_smtp comentado | `2147F623FCE1735CF62387D2A069A492055F13C8F7132820766FE743A88C702E` |

## 6. PCS existente (reutilizable)

| Directorio | Contenido |
|------------|-----------|
| `.pcs/identity.md` | Identidad vigente del producto |
| `.pcs/roadmap.md` | Campaña activa H010/CES/Campaña 01 |
| `.pcs/tech-debt.md` | Problemas y validación pendiente |
| `.pcs/decisions/index.json` | Índice de decisiones (CES-AUTH-001, REC-D001, REC-D002) |
| `.pcs/decisions/REC-D001-fidelity-first.md` | Fidelity First |
| `.pcs/decisions/REC-D002-feedback-binding.md` | Correcciones vinculantes Actor A |
| `.pcs/design/c02-recovery-ledger.md` | Ledger operativo C02-RECOVERY |
| `.pcs/design/ces-campaign-01.md` | Contrato maestro CES Campaña 01 |
| `.pcs/design/ces-component-registry.md` | 39 componentes, madurez M0-M7 |
| `.pcs/design/ces-coverage-denominator.md` | 94 IDs únicos de superficie |
| `.pcs/design/c02-four-pov-resolution.md` | Resolución 4 experiencias |
| `.pcs/architecture/paw-adoption.md` | Adopción PAW local |
| `.pcs/architecture/c02-commercial-dependency.md` | Dependencia comercial mínima (propuesta) |
| `.pcs/evidence/` | Evidencias REC-G01 a REC-G06 |
| `.pcs/sessions/checkpoints/` | c02-recovery.json, ces-campaign-01.json |

## 7. Prototipos originales (Desktop, read-only)

| POV | Ruta | Tecnología |
|-----|------|------------|
| Owner | `C:\Users\thega\Desktop\YoungKingZ-Owner-Design` | Git, HEAD `35aa650`, rama `a03-o-r2-baseline` |
| Barber | `C:\Users\thega\Desktop\YoungKingZ-Barber-Design` | Git, HEAD `44936c8`, rama `design/barber-l8-final` |
| Reception | `C:\Users\thega\Desktop\YoungKingZ-Reception-Design` | Git, HEAD `44936c8`, rama `design/reception-v1` |
| Client | `C:\Users\thega\Desktop\YoungKingZ-Client-Design` | Sin Git, `src/client`, `src/engine`, `src/review` |
| HomePlus (referencia) | `C:\Users\thega\Desktop\figma-app` | Patrón técnico, no identidad obligatoria |

## 8. Fuentes multimedia (Hex)

| Fuente | Ruta | Estado |
|--------|------|--------|
| LAMASIMPORTANTE (HEX-01) | `C:\Users\thega\AppData\Local\hex\annotations\1796263966813-9c33502f28ba8057980aef68e540e39e.hexannotation` | 515829 ms, 12 keyframes, transcripción con errores |
| ELRESTO (HEX-02/03) | `C:\Users\thega\AppData\Local\hex\annotations\1796264535498-*.hexannotation` y `1796309964875-*.hexannotation` | 317934 ms y prioridad vigente; no se afirma escucha WAV ni reproducción continua |

## 9. Estado de puertas (gates) previas

| Gate | Estado | Nota |
|------|--------|------|
| REC-G01 | PASS | Infraestructura local, aceptación limitada |
| REC-G02 | PASS | 22 críticas Hex + 6 grupos directos |
| REC-G03 | REVIEW_REQUIRED | Cobertura profunda incompleta |
| REC-G04 | REVIEW_REQUIRED | Sin auditoría independiente |
| REC-G05 | REVIEW_REQUIRED | Transferencia parcial |
| REC-G06 | REVIEW_REQUIRED | FULL PASS no certificado |
| CES g01 | R1_REQUIRED | Pendiente revisión post correctivos |

## 10. Conclusión DR00

Baseline reproducible identificado. Código productivo preservado (árbol limpio). Cambios preexistentes documentados y protegidos. PCS existente rico (CES con 94 contratos de superficie, 39 componentes, resolución 4-POV) pero gates de aceptación pendientes. El dry run DR00-DR12 debe completarse sobre este baseline sin alterar código productivo.
