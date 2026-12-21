create index audit_product_order_history_idx
  on system.audit_events (business_id, resource_id, occurred_at desc, id desc)
  where resource_type = 'PRODUCT_ORDER' and outcome in ('SUCCEEDED', 'UNKNOWN');
