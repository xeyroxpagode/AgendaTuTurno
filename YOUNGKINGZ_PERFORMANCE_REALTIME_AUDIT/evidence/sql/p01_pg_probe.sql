\set ON_ERROR_STOP on
-- Base aislada creada comoplantilla de un QA local. Solo datos sintéticos.
SELECT count(*) AS audit_before FROM system.audit_events;

-- Semilla: 200k eventos de auditoría de un único negocio sintético.
INSERT INTO system.audit_events (business_id, action, resource_type, resource_id, outcome, changes, occurred_at)
SELECT b.id, 'order.status.changed', 'PRODUCT_ORDER', gen_random_uuid(), 'SUCCEEDED', '{}'::jsonb,
       now() - (g || ' seconds')::interval
FROM business.businesses b
CROSS JOIN generate_series(1, 200000) g
WHERE b.id = (SELECT id FROM business.businesses ORDER BY id LIMIT 1)
ON CONFLICT DO NOTHING;

VACUUM ANALYZE system.audit_events;

\echo '=== EXPLAIN ANTES: busqueda por (business_id, resource_id) ==='
EXPLAIN (ANALYZE, BUFFERS, TIMING OFF, SUMMARY ON)
SELECT id, action, occurred_at FROM system.audit_events
WHERE business_id = (SELECT id FROM business.businesses ORDER BY id LIMIT 1)
  AND resource_type = 'PRODUCT_ORDER'
  AND resource_id = (SELECT resource_id FROM system.audit_events WHERE resource_id IS NOT NULL ORDER BY resource_id LIMIT 1)
ORDER BY occurred_at DESC LIMIT 20;

-- Indice propuesto SOLO en esta base aislada.
CREATE INDEX IF NOT EXISTS p01_audit_resource_probe
  ON system.audit_events (business_id, resource_id, occurred_at DESC)
  WHERE resource_type = 'PRODUCT_ORDER';
ANALYZE system.audit_events;

\echo '=== EXPLAIN DESPUES: busqueda por (business_id, resource_id) ==='
EXPLAIN (ANALYZE, BUFFERS, TIMING OFF, SUMMARY ON)
SELECT id, action, occurred_at FROM system.audit_events
WHERE business_id = (SELECT id FROM business.businesses ORDER BY id LIMIT 1)
  AND resource_type = 'PRODUCT_ORDER'
  AND resource_id = (SELECT resource_id FROM system.audit_events WHERE resource_id IS NOT NULL ORDER BY resource_id LIMIT 1)
ORDER BY occurred_at DESC LIMIT 20;

-- Semilla: 50k clientes activos del mismo negocio sintético.
INSERT INTO clients.client_profiles (business_id, name, lifecycle_state, created_at, updated_at)
SELECT b.id, 'QA synthetic ' || g, 'active', now() - (g || ' seconds')::interval, now() - (g || ' seconds')::interval
FROM business.businesses b
CROSS JOIN generate_series(1, 50000) g
WHERE b.id = (SELECT id FROM business.businesses ORDER BY id LIMIT 1);

VACUUM ANALYZE clients.client_profiles;

\echo '=== EXPLAIN ANTES: listado clients (business_id, lifecycle_state, updated_at DESC, id ASC) ==='
EXPLAIN (ANALYZE, BUFFERS, TIMING OFF, SUMMARY ON)
SELECT id, name, updated_at FROM clients.client_profiles
WHERE business_id = (SELECT id FROM business.businesses ORDER BY id LIMIT 1)
  AND lifecycle_state = 'active'
ORDER BY updated_at DESC, id ASC LIMIT 21;

CREATE INDEX IF NOT EXISTS p01_clients_list_probe
  ON clients.client_profiles (business_id, lifecycle_state, updated_at DESC, id ASC);
ANALYZE clients.client_profiles;

\echo '=== EXPLAIN DESPUES: listado clients ==='
EXPLAIN (ANALYZE, BUFFERS, TIMING OFF, SUMMARY ON)
SELECT id, name, updated_at FROM clients.client_profiles
WHERE business_id = (SELECT id FROM business.businesses ORDER BY id LIMIT 1)
  AND lifecycle_state = 'active'
ORDER BY updated_at DESC, id ASC LIMIT 21;
