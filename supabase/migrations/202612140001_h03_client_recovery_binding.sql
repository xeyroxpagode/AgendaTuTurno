-- Vincula nuevos intentos de recuperación a su contenido sin guardar credenciales.
-- Los intentos históricos conservan NULL y no se reproducen con identidad dudosa.
alter table iam.client_recovery_operations
  add column request_mac text
  check (request_mac is null or request_mac ~ '^[0-9a-f]{64}$');
