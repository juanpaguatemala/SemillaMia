-- Semilla Mía · datos iniciales (primer pedido del 1 de diciembre de 2026)
-- Ejecútalo UNA sola vez, después de schema.sql.
begin;

insert into productos (nombre, costo, precio, stock_minimo) values
  ('Pistacho', 18.45, 30.00, 5),
  ('Plataninas BBQ 2 oz', 5.45, 8.00, 5),
  ('Plataninas BBQ 4 oz', 9.95, 15.00, 5),
  ('Maní chile con limón', 4.45, 10.00, 5),
  ('Maní salado', 4.45, 10.00, 5),
  ('Maní barbacoa', 4.45, 10.00, 5),
  ('Maní japonés', 4.45, 10.00, 5),
  ('Maní horneado sin sal', 4.45, 10.00, 5),
  ('Maní garrapiñado', 4.45, 10.00, 5),
  ('Mix de gomitas', 8.45, 15.00, 5),
  ('Ositos', 8.45, 15.00, 5),
  ('Habas peladas con sal', 10.20, 20.00, 5),
  ('Macadamia', 11.45, 20.00, 5),
  ('Marañón', 18.45, 30.00, 5);

insert into movimientos (fecha, producto_id, tipo, cantidad, costo_unit, nota)
select '2026-12-01 09:00:00-06', p.id, 'inicial', v.cantidad, p.costo, 'Primer pedido'
  from (values
    ('Pistacho', 10),
    ('Plataninas BBQ 2 oz', 5),
    ('Plataninas BBQ 4 oz', 5),
    ('Maní chile con limón', 94),
    ('Maní salado', 24),
    ('Maní barbacoa', 39),
    ('Maní japonés', 74),
    ('Maní horneado sin sal', 14),
    ('Maní garrapiñado', 94),
    ('Mix de gomitas', 82),
    ('Ositos', 52),
    ('Habas peladas con sal', 17),
    ('Macadamia', 35),
    ('Marañón', 53)
  ) as v(nombre, cantidad) join productos p on p.nombre = v.nombre;

-- Ventas anotadas antes de la plataforma (forma de pago no registrada → efectivo).
do $$
declare v_id bigint; r jsonb; k int := 0; p record; ts timestamptz;
begin
  for r in select * from jsonb_array_elements('[["2026-12-03","Maní garrapiñado",4,"Cond Juan P"],["2026-12-03","Marañón",1,"Cond Juan P"],["2026-12-03","Maní chile con limón",1,"Cond Juan P"],["2026-12-03","Maní salado",1,"Cond Juan P"],["2026-12-03","Maní chile con limón",1,"Cris Araiz"],["2026-12-03","Maní japonés",2,"Cris Araiz"],["2026-12-03","Maní garrapiñado",3,"Cris Araiz"],["2026-12-03","Mix de gomitas",2,"Cris Araiz"],["2026-12-03","Marañón",2,"Cris Araiz"],["2026-12-03","Macadamia",1,"Cris Araiz"],["2026-12-03","Maní garrapiñado",2,"Casa"],["2026-12-03","Macadamia",1,"Cond Juan P"],["2026-12-04","Mix de gomitas",1,"Casa"],["2026-12-04","Ositos",1,"Casa"],["2026-12-05","Maní chile con limón",2,"Parque 7"],["2026-12-05","Ositos",1,"Parque 7"],["2026-12-05","Maní chile con limón",2,"Parque 7"],["2026-12-07","Macadamia",1,"Emisoras Unidas"],["2026-12-07","Maní chile con limón",1,"Paquito"],["2026-12-07","Maní salado",1,"Paquito"],["2026-12-07","Maní barbacoa",1,"Paquito"],["2026-12-07","Maní japonés",1,"Paquito"],["2026-12-07","Maní garrapiñado",1,"Paquito"],["2026-12-07","Mix de gomitas",1,"Paquito"],["2026-12-07","Maní chile con limón",1,"Paola"],["2026-12-07","Maní salado",1,"Paola"],["2026-12-07","Maní barbacoa",1,"Paola"],["2026-12-07","Maní garrapiñado",1,"Paola"],["2026-12-07","Ositos",1,"Paola"],["2026-12-07","Maní garrapiñado",1,"Emisoras Unidas"],["2026-12-07","Habas peladas con sal",3,"Contduent"],["2026-12-07","Maní chile con limón",4,"Contduent"],["2026-12-07","Maní garrapiñado",2,"Contduent"],["2026-12-07","Ositos",2,"Contduent"],["2026-12-07","Mix de gomitas",1,"Contduent"],["2026-12-07","Maní barbacoa",2,"Contduent"],["2026-12-07","Maní salado",2,"Contduent"],["2026-12-07","Maní horneado sin sal",1,"Contduent"],["2026-12-07","Maní japonés",4,"Contduent"],["2026-12-07","Maní chile con limón",1,"Contduent"],["2026-12-07","Maní salado",1,"Contduent"],["2026-12-08","Maní chile con limón",1,"Contduent"],["2026-12-08","Maní japonés",1,"Contduent"],["2026-12-08","Ositos",1,"Contduent"],["2026-12-08","Maní salado",1,"Contduent"],["2026-12-08","Maní japonés",1,"Contduent"],["2026-12-08","Maní japonés",1,"Contduent"],["2026-12-08","Habas peladas con sal",1,"Contduent"],["2026-12-08","Macadamia",1,"Contduent"],["2026-12-08","Maní barbacoa",1,"Contduent"],["2026-12-08","Ositos",1,"Contduent"],["2026-12-08","Mix de gomitas",7,"Contduent"],["2026-12-08","Ositos",5,"Contduent"],["2026-12-10","Maní japonés",1,"Juan Pablo"]]'::jsonb) loop
    select * into p from productos where nombre = r->>1;
    ts := ((r->>0) || ' 12:00:00-06')::timestamptz + make_interval(mins => k * 7);
    insert into ventas (fecha, lugar, forma_pago, subtotal, total, nota)
    values (ts, r->>3, 'efectivo', (r->>2)::int * p.precio, (r->>2)::int * p.precio, 'Importada de la hoja') returning id into v_id;
    insert into venta_items (venta_id, producto_id, cantidad, precio_unit, costo_unit) values (v_id, p.id, (r->>2)::int, p.precio, p.costo);
    insert into movimientos (fecha, producto_id, tipo, cantidad, costo_unit, venta_id) values (ts, p.id, 'venta', -(r->>2)::int, p.costo, v_id);
    k := k + 1;
  end loop;
end $$;

commit;
