# Cuatro cuentas QA (DR-D18)

> Fuente: `scripts/cloud-qa-seed.mjs`, contratos H01–H09. No crear cuentas remotas durante este dry run. No documentar contraseñas, service-role keys ni secretos.

## Procedimiento técnico

1. Supabase Auth: identidades para Owner, Barber, Reception, Client
2. Perfiles: rol asociado a cada identidad
3. Roles/capabilities: según roleCapabilities en packages/contracts
4. Membresías: asociación a negocio/tenant
5. Negocio: tenant YoungKingz (ACTIVE)
6. Profesionales: staff members con roles
7. Contextos: negocio activo por sesión
8. Datos: fixtures QA isolados (no datos reales)
9. Rutas de acceso: login staff, login cliente, recuperación
10. Verificación de login: UI real, no solo API
11. Recorridos: cada cuenta recorre su POV completo
12. Entrega privada de credenciales: no documentar en este archivo

## Ajustes requeridos (pendiente de verificar)

- Inspeccionar `scripts/cloud-qa-seed.mjs` para mecanismo existente
- Determinar qué ajustes requiere el procedimiento para las cuatro cuentas
- Verificar Supabase Auth local y cloud

## Restricciones

- No reutilizar contraseñas locales de registros anteriores
- No documentar contraseñas ni secretos
- Preservar aislamiento y autorización entre cuentas
- Datos QA aislados, no datos reales de producción
