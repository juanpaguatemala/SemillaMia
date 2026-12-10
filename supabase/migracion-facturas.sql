-- Semilla Mía · agrega lo necesario para generar facturas (ejecutar una vez en bases creadas antes del 10 dic 2026).

alter table ventas add column if not exists nit text not null default 'CF';
alter table ventas add column if not exists facturada_en timestamptz;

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

revoke execute on function registrar_venta(jsonb) from public, anon, authenticated;
