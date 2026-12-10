-- Semilla Mía · POS: links de pago de Recurrente (ejecutar una vez).

create table if not exists cobros (
  id            uuid primary key default gen_random_uuid(),
  concepto      text not null,
  monto         numeric(12,2) not null check (monto >= 5),
  cliente       text,
  telefono      text,
  nota          text,
  estado        text not null default 'pendiente'
                check (estado in ('pendiente','pagado','fallido','cancelado')),
  checkout_id   text unique,
  checkout_url  text,
  payment_id    text,
  creado_en     timestamptz not null default now(),
  pagado_en     timestamptz
);
create index if not exists cobros_creado on cobros (creado_en desc);

alter table cobros enable row level security;
