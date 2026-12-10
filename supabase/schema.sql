-- Semilla Mía · Punto de venta
-- Ejecuta este archivo completo en Supabase → SQL Editor → New query → Run.
-- Después ejecuta seed.sql para cargar los productos y las ventas que ya llevan.

-- ───────────────────────── Tablas ─────────────────────────

create table if not exists productos (
  id            bigint generated always as identity primary key,
  nombre        text not null unique,
  costo         numeric(10,2) not null default 0 check (costo >= 0),
  precio        numeric(10,2) not null default 0 check (precio >= 0),
  stock_minimo  integer not null default 5 check (stock_minimo >= 0),
  activo        boolean not null default true,
  creado_en     timestamptz not null default now()
);

create table if not exists cortes (
  id                bigint generated always as identity primary key,
  abierto_en        timestamptz not null default now(),
  cerrado_en        timestamptz,
  fondo_inicial     numeric(10,2) not null default 0 check (fondo_inicial >= 0),
  efectivo_contado  numeric(10,2),
  nota              text
);
-- Solo puede haber una caja abierta a la vez.
create unique index if not exists cortes_una_abierta on cortes ((cerrado_en is null)) where cerrado_en is null;

create table if not exists ventas (
  id          bigint generated always as identity primary key,
  fecha       timestamptz not null default now(),
  lugar       text,
  forma_pago  text not null default 'efectivo'
              check (forma_pago in ('efectivo','transferencia','tarjeta')),
  subtotal    numeric(10,2) not null,
  descuento   numeric(10,2) not null default 0,
  total       numeric(10,2) not null,
  recibido    numeric(10,2),
  estado      text not null default 'completada' check (estado in ('completada','anulada')),
  corte_id    bigint references cortes(id),
  nota        text,
  anulada_en  timestamptz,
  nit         text not null default 'CF',
  facturada_en timestamptz
);
create index if not exists ventas_fecha on ventas (fecha desc);

create table if not exists venta_items (
  id           bigint generated always as identity primary key,
  venta_id     bigint not null references ventas(id) on delete cascade,
  producto_id  bigint not null references productos(id),
  cantidad     integer not null check (cantidad > 0),
  precio_unit  numeric(10,2) not null,
  costo_unit   numeric(10,2) not null
);
create index if not exists venta_items_venta on venta_items (venta_id);

-- Cada entrada o salida de producto. La existencia es la suma de "cantidad".
create table if not exists movimientos (
  id           bigint generated always as identity primary key,
  fecha        timestamptz not null default now(),
  producto_id  bigint not null references productos(id),
  tipo         text not null check (tipo in ('inicial','compra','venta','anulacion','ajuste')),
  cantidad     integer not null check (cantidad <> 0),
  costo_unit   numeric(10,2),
  venta_id     bigint references ventas(id) on delete cascade,
  nota         text
);
create index if not exists movimientos_producto on movimientos (producto_id);
create index if not exists movimientos_fecha on movimientos (fecha desc);

-- ───────────────────────── Vista de existencias ─────────────────────────

create or replace view v_existencias as
select
  p.id, p.nombre, p.costo, p.precio, p.stock_minimo, p.activo,
  coalesce(sum(m.cantidad), 0)::integer as existencia,
  coalesce(sum(m.cantidad) filter (where m.tipo in ('inicial','compra')), 0)::integer as ingresado,
  coalesce(sum(m.cantidad * coalesce(m.costo_unit, p.costo)) filter (where m.tipo in ('inicial','compra')), 0)::numeric(12,2) as invertido
from productos p
left join movimientos m on m.producto_id = p.id
group by p.id;

-- ───────────────────────── Funciones ─────────────────────────

-- Registra una venta completa de una sola vez: revisa existencias, guarda la venta,
-- sus productos y descuenta el inventario. Si algo falla no se guarda nada.
-- p = {"lugar": "...", "forma_pago": "efectivo", "descuento": 0, "recibido": 50,
--      "nota": "...", "items": [{"producto_id": 1, "cantidad": 2}, ...]}
create or replace function registrar_venta(p jsonb)
returns bigint
language plpgsql
set search_path = public
as $$
declare
  v_id       bigint;
  v_corte    bigint;
  v_sub      numeric(10,2) := 0;
  v_desc     numeric(10,2) := coalesce((p->>'descuento')::numeric, 0);
  v_forma    text := coalesce(nullif(p->>'forma_pago', ''), 'efectivo');
  r          record;
begin
  if jsonb_typeof(p->'items') <> 'array' or jsonb_array_length(p->'items') = 0 then
    raise exception 'La venta no tiene productos.';
  end if;

  -- Bloquea los productos de la venta para que dos cobros a la vez no vendan lo mismo.
  perform 1 from productos
   where id in (select (i->>'producto_id')::bigint from jsonb_array_elements(p->'items') i)
   for update;

  for r in
    select pr.id, pr.nombre, pr.precio, pr.costo, pr.activo, sum((i->>'cantidad')::int) as cant,
           (select coalesce(sum(m.cantidad), 0) from movimientos m where m.producto_id = pr.id) as stock
      from jsonb_array_elements(p->'items') i
      join productos pr on pr.id = (i->>'producto_id')::bigint
     group by pr.id
  loop
    if r.cant is null or r.cant <= 0 then
      raise exception 'Cantidad no válida para %.', r.nombre;
    end if;
    if r.cant > r.stock then
      raise exception 'Sin existencia suficiente de % (quedan %).', r.nombre, r.stock;
    end if;
    v_sub := v_sub + r.cant * r.precio;
  end loop;

  if (select count(distinct (i->>'producto_id')) from jsonb_array_elements(p->'items') i)
     <> (select count(*) from productos where id in (select (i->>'producto_id')::bigint from jsonb_array_elements(p->'items') i)) then
    raise exception 'Uno de los productos ya no existe.';
  end if;

  if v_desc < 0 or v_desc > v_sub then
    raise exception 'El descuento no puede ser mayor que el subtotal.';
  end if;

  if v_forma = 'efectivo' and nullif(p->>'recibido', '') is not null
     and (p->>'recibido')::numeric < v_sub - v_desc then
    raise exception 'El efectivo recibido es menor que el total.';
  end if;

  select id into v_corte from cortes where cerrado_en is null limit 1;

  insert into ventas (lugar, forma_pago, subtotal, descuento, total, recibido, corte_id, nota, nit)
  values (nullif(trim(p->>'lugar'), ''), v_forma, v_sub, v_desc, v_sub - v_desc,
          nullif(p->>'recibido', '')::numeric, v_corte, nullif(trim(p->>'nota'), ''),
          coalesce(nullif(upper(trim(p->>'nit')), ''), 'CF'))
  returning id into v_id;

  insert into venta_items (venta_id, producto_id, cantidad, precio_unit, costo_unit)
  select v_id, pr.id, sum((i->>'cantidad')::int), pr.precio, pr.costo
    from jsonb_array_elements(p->'items') i
    join productos pr on pr.id = (i->>'producto_id')::bigint
   group by pr.id;

  insert into movimientos (producto_id, tipo, cantidad, costo_unit, venta_id)
  select producto_id, 'venta', -cantidad, costo_unit, v_id from venta_items where venta_id = v_id;

  return v_id;
end;
$$;

-- Anula una venta y regresa sus productos al inventario.
create or replace function anular_venta(p_id bigint, p_motivo text default null)
returns void
language plpgsql
set search_path = public
as $$
begin
  update ventas set estado = 'anulada', anulada_en = now(),
         nota = nullif(concat_ws(' · ', nota, 'Anulada: ' || nullif(trim(p_motivo), '')), '')
   where id = p_id and estado = 'completada';
  if not found then
    raise exception 'La venta no existe o ya estaba anulada.';
  end if;
  insert into movimientos (producto_id, tipo, cantidad, costo_unit, venta_id, nota)
  select producto_id, 'anulacion', cantidad, costo_unit, p_id, 'Anulación de la venta #' || p_id
    from venta_items where venta_id = p_id;
end;
$$;

-- ───────────────────────── POS: links de pago de Recurrente ─────────────────────────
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

-- ───────────────────────── Seguridad ─────────────────────────
-- La app entra solo desde el servidor con la llave service_role.
-- Con RLS activo y sin políticas, nadie puede leer ni escribir con la llave pública.

alter table productos   enable row level security;
alter table cortes      enable row level security;
alter table ventas      enable row level security;
alter table venta_items enable row level security;
alter table movimientos enable row level security;

revoke all on v_existencias from anon, authenticated;
revoke execute on function registrar_venta(jsonb) from public, anon, authenticated;
revoke execute on function anular_venta(bigint, text) from public, anon, authenticated;
