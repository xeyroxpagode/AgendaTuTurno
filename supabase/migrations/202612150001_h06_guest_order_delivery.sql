create table orders.guest_delivery_envelopes (
  operation_id uuid primary key,
  business_id uuid not null,
  order_id uuid not null,
  encrypted_token bytea not null,
  key_version text not null,
  expires_at timestamptz not null,
  foreign key (business_id, operation_id) references orders.product_orders (business_id, operation_id) on delete cascade,
  foreign key (business_id, order_id) references orders.product_orders (business_id, id) on delete cascade
);

alter table orders.guest_delivery_envelopes enable row level security;
revoke all on orders.guest_delivery_envelopes from public, anon, authenticated;
