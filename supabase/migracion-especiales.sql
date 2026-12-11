-- Semilla Mía · Ventas especiales (canastas): productos del inventario + costos manuales (ejecutar una vez).

alter table ventas add column if not exists tipo text not null default 'normal';
alter table ventas drop constraint if exists ventas_tipo_check;
alter table ventas add constraint ventas_tipo_check check (tipo in ('normal','especial'));
alter table ventas add column if not exists nombre text;
alter table ventas add column if not exists cantidad_especial integer;

-- Costos que no son productos del inventario: palangana, envoltorio, moña, papel…
create table if not exists venta_costos (
  id          bigint generated always as identity primary key,
  venta_id    bigint not null references ventas(id) on delete cascade,
  concepto    text not null,
  cantidad    numeric(10,2) not null default 1 check (cantidad > 0),
  costo_unit  numeric(10,2) not null check (costo_unit >= 0)
);
create index if not exists venta_costos_venta on venta_costos (venta_id);
alter table venta_costos enable row level security;

-- Registra una venta especial de una sola vez.
-- p = {"nombre": "Canasta navideña", "cantidad": 2, "precio": 150,
--      "items": [{"producto_id": 1, "cantidad": 2}],            ← por canasta, salen del inventario
--      "extras": [{"concepto": "Palangana", "cantidad": 1, "costo": 12}],  ← por canasta
--      "lugar": "...", "forma_pago": "efectivo", "recibido": 300, "nota": "...", "nit": "CF"}
create or replace function registrar_venta_especial(p jsonb)
returns bigint
language plpgsql
set search_path = public
as $$
declare
  v_id      bigint;
  v_corte   bigint;
  v_n       integer := coalesce(nullif(p->>'cantidad', '')::integer, 1);
  v_precio  numeric(10,2) := nullif(p->>'precio', '')::numeric;
  v_nombre  text := nullif(trim(p->>'nombre'), '');
  v_forma   text := coalesce(nullif(p->>'forma_pago', ''), 'efectivo');
  v_items   jsonb := coalesce(p->'items', '[]'::jsonb);
  v_extras  jsonb := coalesce(p->'extras', '[]'::jsonb);
  r         record;
begin
  if v_nombre is null then raise exception 'Escribe el nombre de la venta especial.'; end if;
  if v_n is null or v_n < 1 or v_n > 1000 then raise exception 'La cantidad debe ser entre 1 y 1000.'; end if;
  if v_precio is null or v_precio <= 0 then raise exception 'Escribe el precio de venta.'; end if;
  if jsonb_typeof(v_items) <> 'array' or jsonb_typeof(v_extras) <> 'array' then raise exception 'Datos no válidos.'; end if;
  if jsonb_array_length(v_items) = 0 and jsonb_array_length(v_extras) = 0 then
    raise exception 'Agrega al menos un producto o un costo.';
  end if;

  perform 1 from productos
   where id in (select (i->>'producto_id')::bigint from jsonb_array_elements(v_items) i)
   for update;

  for r in
    select pr.id, pr.nombre, sum((i->>'cantidad')::int) * v_n as cant,
           (select coalesce(sum(m.cantidad), 0) from movimientos m where m.producto_id = pr.id) as stock
      from jsonb_array_elements(v_items) i
      join productos pr on pr.id = (i->>'producto_id')::bigint
     group by pr.id
  loop
    if r.cant is null or r.cant <= 0 then raise exception 'Cantidad no válida para %.', r.nombre; end if;
    if r.cant > r.stock then raise exception 'Sin existencia suficiente de % (se necesitan %, quedan %).', r.nombre, r.cant, r.stock; end if;
  end loop;

  if (select count(distinct (i->>'producto_id')) from jsonb_array_elements(v_items) i)
     <> (select count(*) from productos where id in (select (i->>'producto_id')::bigint from jsonb_array_elements(v_items) i)) then
    raise exception 'Uno de los productos ya no existe.';
  end if;

  if exists (select 1 from jsonb_array_elements(v_extras) e
              where nullif(trim(e->>'concepto'), '') is null
                 or coalesce(nullif(e->>'cantidad', '')::numeric, 1) <= 0
                 or coalesce(nullif(e->>'costo', '')::numeric, -1) < 0) then
    raise exception 'Revisa los costos adicionales: cada uno necesita concepto, cantidad y costo.';
  end if;

  if v_forma = 'efectivo' and nullif(p->>'recibido', '') is not null
     and (p->>'recibido')::numeric < v_precio * v_n then
    raise exception 'El efectivo recibido es menor que el total.';
  end if;

  select id into v_corte from cortes where cerrado_en is null limit 1;

  insert into ventas (tipo, nombre, cantidad_especial, lugar, forma_pago, subtotal, descuento, total, recibido, corte_id, nota, nit)
  values ('especial', left(v_nombre, 80), v_n, nullif(trim(p->>'lugar'), ''), v_forma, v_precio * v_n, 0, v_precio * v_n,
          nullif(p->>'recibido', '')::numeric, v_corte, nullif(trim(p->>'nota'), ''),
          coalesce(nullif(upper(trim(p->>'nit')), ''), 'CF'))
  returning id into v_id;

  insert into venta_items (venta_id, producto_id, cantidad, precio_unit, costo_unit)
  select v_id, pr.id, sum((i->>'cantidad')::int) * v_n, pr.precio, pr.costo
    from jsonb_array_elements(v_items) i
    join productos pr on pr.id = (i->>'producto_id')::bigint
   group by pr.id;

  insert into movimientos (producto_id, tipo, cantidad, costo_unit, venta_id, nota)
  select producto_id, 'venta', -cantidad, costo_unit, v_id, 'Venta especial: ' || left(v_nombre, 60)
    from venta_items where venta_id = v_id;

  insert into venta_costos (venta_id, concepto, cantidad, costo_unit)
  select v_id, left(trim(e->>'concepto'), 80),
         coalesce(nullif(e->>'cantidad', '')::numeric, 1) * v_n,
         (e->>'costo')::numeric
    from jsonb_array_elements(v_extras) e;

  return v_id;
end;
$$;

revoke execute on function registrar_venta_especial(jsonb) from public, anon, authenticated;
