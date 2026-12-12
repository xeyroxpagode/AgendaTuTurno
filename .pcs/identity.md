# AgendaTuTurno — identidad vigente

Fecha de recuperación: 2026-12-03. Producto: AgendaTuTurno; YoungKingZ es un tenant, no la identidad universal del producto.

Workspace efectivo desde 2026-12-11: `C:\Users\thega\Desktop\YoungKingZ-Cloud-Free-Deployment`.
Git root confirmado; remote `https://github.com/xeyroxpagode/YoungKingzBarber.git`.
Rama vigente: `cloud/free-deployment`; HEAD vigente al inicio de H010 V4: `08ffd8c9f098da3edcbec2205be81725964416e2`. El workspace H09 se conserva como referencia histórica.

## Actividad y actores

Cliente descubre y reserva; Reception coordina agenda, ventas, cobros y caja; Barber realiza atención y declara consumos; Owner supervisa y administra con autoridad server-side. Multirol no fusiona permisos.

## Arquitectura confirmada en manifests

Monorepo pnpm: `apps/web` (Next.js 16.4.5, React 19), `apps/api` (Fastify, TypeScript), `packages/contracts`, `packages/database`, `packages/ui`. PostgreSQL y GoTrue/Supabase requieren comprobación runtime separada.

## Autoridad y recuperación selectiva

- Estado, fuentes y gates únicos: [ledger C02](design/c02-recovery-ledger.md).
- Decisiones: [índice](decisions/index.json).
- Entorno y capacidades PAW: [adopción](architecture/paw-adoption.md).
- Restricciones y alcance funcional: [decisión REC-D001](decisions/REC-D001-fidelity-first.md).

El PCS de `YoungKingZBarber` describe otro árbol Vite (HEAD `86a7eb9`); se consulta como historia, no se copia ni se altera. Antiguas aceptaciones visuales no anulan el rechazo actual.
