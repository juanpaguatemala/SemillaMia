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

-- Ventas anotadas antes de la plataforma (una por renglón de la hoja; forma de pago no registrada → efectivo).
do $$ declare v_id bigint; begin
  insert into ventas (fecha, lugar, forma_pago, subtotal, total, nota) values ('2026-12-03 12:00:00-06', 'Cond Juan P', 'efectivo', 40.00, 40.00, 'Importada de la hoja') returning id into v_id;
  insert into venta_items (venta_id, producto_id, cantidad, precio_unit, costo_unit) select v_id, id, 4, precio, costo from productos where nombre = 'Maní garrapiñado';
  insert into movimientos (fecha, producto_id, tipo, cantidad, costo_unit, venta_id) select '2026-12-03 12:00:00-06', id, 'venta', -4, costo, v_id from productos where nombre = 'Maní garrapiñado';
  insert into ventas (fecha, lugar, forma_pago, subtotal, total, nota) values ('2026-12-03 13:07:00-06', 'Cond Juan P', 'efectivo', 30.00, 30.00, 'Importada de la hoja') returning id into v_id;
  insert into venta_items (venta_id, producto_id, cantidad, precio_unit, costo_unit) select v_id, id, 1, precio, costo from productos where nombre = 'Marañón';
  insert into movimientos (fecha, producto_id, tipo, cantidad, costo_unit, venta_id) select '2026-12-03 13:07:00-06', id, 'venta', -1, costo, v_id from productos where nombre = 'Marañón';
  insert into ventas (fecha, lugar, forma_pago, subtotal, total, nota) values ('2026-12-03 14:14:00-06', 'Cond Juan P', 'efectivo', 10.00, 10.00, 'Importada de la hoja') returning id into v_id;
  insert into venta_items (venta_id, producto_id, cantidad, precio_unit, costo_unit) select v_id, id, 1, precio, costo from productos where nombre = 'Maní chile con limón';
  insert into movimientos (fecha, producto_id, tipo, cantidad, costo_unit, venta_id) select '2026-12-03 14:14:00-06', id, 'venta', -1, costo, v_id from productos where nombre = 'Maní chile con limón';
  insert into ventas (fecha, lugar, forma_pago, subtotal, total, nota) values ('2026-12-03 15:21:00-06', 'Cond Juan P', 'efectivo', 10.00, 10.00, 'Importada de la hoja') returning id into v_id;
  insert into venta_items (venta_id, producto_id, cantidad, precio_unit, costo_unit) select v_id, id, 1, precio, costo from productos where nombre = 'Maní salado';
  insert into movimientos (fecha, producto_id, tipo, cantidad, costo_unit, venta_id) select '2026-12-03 15:21:00-06', id, 'venta', -1, costo, v_id from productos where nombre = 'Maní salado';
  insert into ventas (fecha, lugar, forma_pago, subtotal, total, nota) values ('2026-12-03 16:28:00-06', 'Cris Araiz', 'efectivo', 10.00, 10.00, 'Importada de la hoja') returning id into v_id;
  insert into venta_items (venta_id, producto_id, cantidad, precio_unit, costo_unit) select v_id, id, 1, precio, costo from productos where nombre = 'Maní chile con limón';
  insert into movimientos (fecha, producto_id, tipo, cantidad, costo_unit, venta_id) select '2026-12-03 16:28:00-06', id, 'venta', -1, costo, v_id from productos where nombre = 'Maní chile con limón';
  insert into ventas (fecha, lugar, forma_pago, subtotal, total, nota) values ('2026-12-03 17:35:00-06', 'Cris Araiz', 'efectivo', 20.00, 20.00, 'Importada de la hoja') returning id into v_id;
  insert into venta_items (venta_id, producto_id, cantidad, precio_unit, costo_unit) select v_id, id, 2, precio, costo from productos where nombre = 'Maní japonés';
  insert into movimientos (fecha, producto_id, tipo, cantidad, costo_unit, venta_id) select '2026-12-03 17:35:00-06', id, 'venta', -2, costo, v_id from productos where nombre = 'Maní japonés';
  insert into ventas (fecha, lugar, forma_pago, subtotal, total, nota) values ('2026-12-03 12:42:00-06', 'Cris Araiz', 'efectivo', 30.00, 30.00, 'Importada de la hoja') returning id into v_id;
  insert into venta_items (venta_id, producto_id, cantidad, precio_unit, costo_unit) select v_id, id, 3, precio, costo from productos where nombre = 'Maní garrapiñado';
  insert into movimientos (fecha, producto_id, tipo, cantidad, costo_unit, venta_id) select '2026-12-03 12:42:00-06', id, 'venta', -3, costo, v_id from productos where nombre = 'Maní garrapiñado';
  insert into ventas (fecha, lugar, forma_pago, subtotal, total, nota) values ('2026-12-03 13:49:00-06', 'Cris Araiz', 'efectivo', 30.00, 30.00, 'Importada de la hoja') returning id into v_id;
  insert into venta_items (venta_id, producto_id, cantidad, precio_unit, costo_unit) select v_id, id, 2, precio, costo from productos where nombre = 'Mix de gomitas';
  insert into movimientos (fecha, producto_id, tipo, cantidad, costo_unit, venta_id) select '2026-12-03 13:49:00-06', id, 'venta', -2, costo, v_id from productos where nombre = 'Mix de gomitas';
  insert into ventas (fecha, lugar, forma_pago, subtotal, total, nota) values ('2026-12-03 14:56:00-06', 'Cris Araiz', 'efectivo', 60.00, 60.00, 'Importada de la hoja') returning id into v_id;
  insert into venta_items (venta_id, producto_id, cantidad, precio_unit, costo_unit) select v_id, id, 2, precio, costo from productos where nombre = 'Marañón';
  insert into movimientos (fecha, producto_id, tipo, cantidad, costo_unit, venta_id) select '2026-12-03 14:56:00-06', id, 'venta', -2, costo, v_id from productos where nombre = 'Marañón';
  insert into ventas (fecha, lugar, forma_pago, subtotal, total, nota) values ('2026-12-03 15:03:00-06', 'Cris Araiz', 'efectivo', 20.00, 20.00, 'Importada de la hoja') returning id into v_id;
  insert into venta_items (venta_id, producto_id, cantidad, precio_unit, costo_unit) select v_id, id, 1, precio, costo from productos where nombre = 'Macadamia';
  insert into movimientos (fecha, producto_id, tipo, cantidad, costo_unit, venta_id) select '2026-12-03 15:03:00-06', id, 'venta', -1, costo, v_id from productos where nombre = 'Macadamia';
  insert into ventas (fecha, lugar, forma_pago, subtotal, total, nota) values ('2026-12-03 16:10:00-06', 'Casa', 'efectivo', 20.00, 20.00, 'Importada de la hoja') returning id into v_id;
  insert into venta_items (venta_id, producto_id, cantidad, precio_unit, costo_unit) select v_id, id, 2, precio, costo from productos where nombre = 'Maní garrapiñado';
  insert into movimientos (fecha, producto_id, tipo, cantidad, costo_unit, venta_id) select '2026-12-03 16:10:00-06', id, 'venta', -2, costo, v_id from productos where nombre = 'Maní garrapiñado';
  insert into ventas (fecha, lugar, forma_pago, subtotal, total, nota) values ('2026-12-03 17:17:00-06', 'Cond Juan P', 'efectivo', 20.00, 20.00, 'Importada de la hoja') returning id into v_id;
  insert into venta_items (venta_id, producto_id, cantidad, precio_unit, costo_unit) select v_id, id, 1, precio, costo from productos where nombre = 'Macadamia';
  insert into movimientos (fecha, producto_id, tipo, cantidad, costo_unit, venta_id) select '2026-12-03 17:17:00-06', id, 'venta', -1, costo, v_id from productos where nombre = 'Macadamia';
  insert into ventas (fecha, lugar, forma_pago, subtotal, total, nota) values ('2026-12-04 12:24:00-06', 'Casa', 'efectivo', 15.00, 15.00, 'Importada de la hoja') returning id into v_id;
  insert into venta_items (venta_id, producto_id, cantidad, precio_unit, costo_unit) select v_id, id, 1, precio, costo from productos where nombre = 'Mix de gomitas';
  insert into movimientos (fecha, producto_id, tipo, cantidad, costo_unit, venta_id) select '2026-12-04 12:24:00-06', id, 'venta', -1, costo, v_id from productos where nombre = 'Mix de gomitas';
  insert into ventas (fecha, lugar, forma_pago, subtotal, total, nota) values ('2026-12-04 13:31:00-06', 'Casa', 'efectivo', 15.00, 15.00, 'Importada de la hoja') returning id into v_id;
  insert into venta_items (venta_id, producto_id, cantidad, precio_unit, costo_unit) select v_id, id, 1, precio, costo from productos where nombre = 'Ositos';
  insert into movimientos (fecha, producto_id, tipo, cantidad, costo_unit, venta_id) select '2026-12-04 13:31:00-06', id, 'venta', -1, costo, v_id from productos where nombre = 'Ositos';
  insert into ventas (fecha, lugar, forma_pago, subtotal, total, nota) values ('2026-12-05 14:38:00-06', 'Parque 7', 'efectivo', 20.00, 20.00, 'Importada de la hoja') returning id into v_id;
  insert into venta_items (venta_id, producto_id, cantidad, precio_unit, costo_unit) select v_id, id, 2, precio, costo from productos where nombre = 'Maní chile con limón';
  insert into movimientos (fecha, producto_id, tipo, cantidad, costo_unit, venta_id) select '2026-12-05 14:38:00-06', id, 'venta', -2, costo, v_id from productos where nombre = 'Maní chile con limón';
  insert into ventas (fecha, lugar, forma_pago, subtotal, total, nota) values ('2026-12-05 15:45:00-06', 'Parque 7', 'efectivo', 15.00, 15.00, 'Importada de la hoja') returning id into v_id;
  insert into venta_items (venta_id, producto_id, cantidad, precio_unit, costo_unit) select v_id, id, 1, precio, costo from productos where nombre = 'Ositos';
  insert into movimientos (fecha, producto_id, tipo, cantidad, costo_unit, venta_id) select '2026-12-05 15:45:00-06', id, 'venta', -1, costo, v_id from productos where nombre = 'Ositos';
  insert into ventas (fecha, lugar, forma_pago, subtotal, total, nota) values ('2026-12-05 16:52:00-06', 'Parque 7', 'efectivo', 20.00, 20.00, 'Importada de la hoja') returning id into v_id;
  insert into venta_items (venta_id, producto_id, cantidad, precio_unit, costo_unit) select v_id, id, 2, precio, costo from productos where nombre = 'Maní chile con limón';
  insert into movimientos (fecha, producto_id, tipo, cantidad, costo_unit, venta_id) select '2026-12-05 16:52:00-06', id, 'venta', -2, costo, v_id from productos where nombre = 'Maní chile con limón';
  insert into ventas (fecha, lugar, forma_pago, subtotal, total, nota) values ('2026-12-07 17:59:00-06', 'Emisoras Unidas', 'efectivo', 20.00, 20.00, 'Importada de la hoja') returning id into v_id;
  insert into venta_items (venta_id, producto_id, cantidad, precio_unit, costo_unit) select v_id, id, 1, precio, costo from productos where nombre = 'Macadamia';
  insert into movimientos (fecha, producto_id, tipo, cantidad, costo_unit, venta_id) select '2026-12-07 17:59:00-06', id, 'venta', -1, costo, v_id from productos where nombre = 'Macadamia';
  insert into ventas (fecha, lugar, forma_pago, subtotal, total, nota) values ('2026-12-07 12:06:00-06', 'Paquito', 'efectivo', 10.00, 10.00, 'Importada de la hoja') returning id into v_id;
  insert into venta_items (venta_id, producto_id, cantidad, precio_unit, costo_unit) select v_id, id, 1, precio, costo from productos where nombre = 'Maní chile con limón';
  insert into movimientos (fecha, producto_id, tipo, cantidad, costo_unit, venta_id) select '2026-12-07 12:06:00-06', id, 'venta', -1, costo, v_id from productos where nombre = 'Maní chile con limón';
  insert into ventas (fecha, lugar, forma_pago, subtotal, total, nota) values ('2026-12-07 13:13:00-06', 'Paquito', 'efectivo', 10.00, 10.00, 'Importada de la hoja') returning id into v_id;
  insert into venta_items (venta_id, producto_id, cantidad, precio_unit, costo_unit) select v_id, id, 1, precio, costo from productos where nombre = 'Maní salado';
  insert into movimientos (fecha, producto_id, tipo, cantidad, costo_unit, venta_id) select '2026-12-07 13:13:00-06', id, 'venta', -1, costo, v_id from productos where nombre = 'Maní salado';
  insert into ventas (fecha, lugar, forma_pago, subtotal, total, nota) values ('2026-12-07 14:20:00-06', 'Paquito', 'efectivo', 10.00, 10.00, 'Importada de la hoja') returning id into v_id;
  insert into venta_items (venta_id, producto_id, cantidad, precio_unit, costo_unit) select v_id, id, 1, precio, costo from productos where nombre = 'Maní barbacoa';
  insert into movimientos (fecha, producto_id, tipo, cantidad, costo_unit, venta_id) select '2026-12-07 14:20:00-06', id, 'venta', -1, costo, v_id from productos where nombre = 'Maní barbacoa';
  insert into ventas (fecha, lugar, forma_pago, subtotal, total, nota) values ('2026-12-07 15:27:00-06', 'Paquito', 'efectivo', 10.00, 10.00, 'Importada de la hoja') returning id into v_id;
  insert into venta_items (venta_id, producto_id, cantidad, precio_unit, costo_unit) select v_id, id, 1, precio, costo from productos where nombre = 'Maní japonés';
  insert into movimientos (fecha, producto_id, tipo, cantidad, costo_unit, venta_id) select '2026-12-07 15:27:00-06', id, 'venta', -1, costo, v_id from productos where nombre = 'Maní japonés';
  insert into ventas (fecha, lugar, forma_pago, subtotal, total, nota) values ('2026-12-07 16:34:00-06', 'Paquito', 'efectivo', 10.00, 10.00, 'Importada de la hoja') returning id into v_id;
  insert into venta_items (venta_id, producto_id, cantidad, precio_unit, costo_unit) select v_id, id, 1, precio, costo from productos where nombre = 'Maní garrapiñado';
  insert into movimientos (fecha, producto_id, tipo, cantidad, costo_unit, venta_id) select '2026-12-07 16:34:00-06', id, 'venta', -1, costo, v_id from productos where nombre = 'Maní garrapiñado';
  insert into ventas (fecha, lugar, forma_pago, subtotal, total, nota) values ('2026-12-07 17:41:00-06', 'Paquito', 'efectivo', 15.00, 15.00, 'Importada de la hoja') returning id into v_id;
  insert into venta_items (venta_id, producto_id, cantidad, precio_unit, costo_unit) select v_id, id, 1, precio, costo from productos where nombre = 'Mix de gomitas';
  insert into movimientos (fecha, producto_id, tipo, cantidad, costo_unit, venta_id) select '2026-12-07 17:41:00-06', id, 'venta', -1, costo, v_id from productos where nombre = 'Mix de gomitas';
  insert into ventas (fecha, lugar, forma_pago, subtotal, total, nota) values ('2026-12-07 12:48:00-06', 'Paola', 'efectivo', 10.00, 10.00, 'Importada de la hoja') returning id into v_id;
  insert into venta_items (venta_id, producto_id, cantidad, precio_unit, costo_unit) select v_id, id, 1, precio, costo from productos where nombre = 'Maní chile con limón';
  insert into movimientos (fecha, producto_id, tipo, cantidad, costo_unit, venta_id) select '2026-12-07 12:48:00-06', id, 'venta', -1, costo, v_id from productos where nombre = 'Maní chile con limón';
  insert into ventas (fecha, lugar, forma_pago, subtotal, total, nota) values ('2026-12-07 13:55:00-06', 'Paola', 'efectivo', 10.00, 10.00, 'Importada de la hoja') returning id into v_id;
  insert into venta_items (venta_id, producto_id, cantidad, precio_unit, costo_unit) select v_id, id, 1, precio, costo from productos where nombre = 'Maní salado';
  insert into movimientos (fecha, producto_id, tipo, cantidad, costo_unit, venta_id) select '2026-12-07 13:55:00-06', id, 'venta', -1, costo, v_id from productos where nombre = 'Maní salado';
  insert into ventas (fecha, lugar, forma_pago, subtotal, total, nota) values ('2026-12-07 14:02:00-06', 'Paola', 'efectivo', 10.00, 10.00, 'Importada de la hoja') returning id into v_id;
  insert into venta_items (venta_id, producto_id, cantidad, precio_unit, costo_unit) select v_id, id, 1, precio, costo from productos where nombre = 'Maní barbacoa';
  insert into movimientos (fecha, producto_id, tipo, cantidad, costo_unit, venta_id) select '2026-12-07 14:02:00-06', id, 'venta', -1, costo, v_id from productos where nombre = 'Maní barbacoa';
  insert into ventas (fecha, lugar, forma_pago, subtotal, total, nota) values ('2026-12-07 15:09:00-06', 'Paola', 'efectivo', 10.00, 10.00, 'Importada de la hoja') returning id into v_id;
  insert into venta_items (venta_id, producto_id, cantidad, precio_unit, costo_unit) select v_id, id, 1, precio, costo from productos where nombre = 'Maní garrapiñado';
  insert into movimientos (fecha, producto_id, tipo, cantidad, costo_unit, venta_id) select '2026-12-07 15:09:00-06', id, 'venta', -1, costo, v_id from productos where nombre = 'Maní garrapiñado';
  insert into ventas (fecha, lugar, forma_pago, subtotal, total, nota) values ('2026-12-07 16:16:00-06', 'Paola', 'efectivo', 15.00, 15.00, 'Importada de la hoja') returning id into v_id;
  insert into venta_items (venta_id, producto_id, cantidad, precio_unit, costo_unit) select v_id, id, 1, precio, costo from productos where nombre = 'Ositos';
  insert into movimientos (fecha, producto_id, tipo, cantidad, costo_unit, venta_id) select '2026-12-07 16:16:00-06', id, 'venta', -1, costo, v_id from productos where nombre = 'Ositos';
  insert into ventas (fecha, lugar, forma_pago, subtotal, total, nota) values ('2026-12-07 17:23:00-06', 'Emisoras Unidas', 'efectivo', 10.00, 10.00, 'Importada de la hoja') returning id into v_id;
  insert into venta_items (venta_id, producto_id, cantidad, precio_unit, costo_unit) select v_id, id, 1, precio, costo from productos where nombre = 'Maní garrapiñado';
  insert into movimientos (fecha, producto_id, tipo, cantidad, costo_unit, venta_id) select '2026-12-07 17:23:00-06', id, 'venta', -1, costo, v_id from productos where nombre = 'Maní garrapiñado';
  insert into ventas (fecha, lugar, forma_pago, subtotal, total, nota) values ('2026-12-07 12:30:00-06', 'Contduent', 'efectivo', 60.00, 60.00, 'Importada de la hoja') returning id into v_id;
  insert into venta_items (venta_id, producto_id, cantidad, precio_unit, costo_unit) select v_id, id, 3, precio, costo from productos where nombre = 'Habas peladas con sal';
  insert into movimientos (fecha, producto_id, tipo, cantidad, costo_unit, venta_id) select '2026-12-07 12:30:00-06', id, 'venta', -3, costo, v_id from productos where nombre = 'Habas peladas con sal';
  insert into ventas (fecha, lugar, forma_pago, subtotal, total, nota) values ('2026-12-07 13:37:00-06', 'Contduent', 'efectivo', 40.00, 40.00, 'Importada de la hoja') returning id into v_id;
  insert into venta_items (venta_id, producto_id, cantidad, precio_unit, costo_unit) select v_id, id, 4, precio, costo from productos where nombre = 'Maní chile con limón';
  insert into movimientos (fecha, producto_id, tipo, cantidad, costo_unit, venta_id) select '2026-12-07 13:37:00-06', id, 'venta', -4, costo, v_id from productos where nombre = 'Maní chile con limón';
  insert into ventas (fecha, lugar, forma_pago, subtotal, total, nota) values ('2026-12-07 14:44:00-06', 'Contduent', 'efectivo', 20.00, 20.00, 'Importada de la hoja') returning id into v_id;
  insert into venta_items (venta_id, producto_id, cantidad, precio_unit, costo_unit) select v_id, id, 2, precio, costo from productos where nombre = 'Maní garrapiñado';
  insert into movimientos (fecha, producto_id, tipo, cantidad, costo_unit, venta_id) select '2026-12-07 14:44:00-06', id, 'venta', -2, costo, v_id from productos where nombre = 'Maní garrapiñado';
  insert into ventas (fecha, lugar, forma_pago, subtotal, total, nota) values ('2026-12-07 15:51:00-06', 'Contduent', 'efectivo', 30.00, 30.00, 'Importada de la hoja') returning id into v_id;
  insert into venta_items (venta_id, producto_id, cantidad, precio_unit, costo_unit) select v_id, id, 2, precio, costo from productos where nombre = 'Ositos';
  insert into movimientos (fecha, producto_id, tipo, cantidad, costo_unit, venta_id) select '2026-12-07 15:51:00-06', id, 'venta', -2, costo, v_id from productos where nombre = 'Ositos';
  insert into ventas (fecha, lugar, forma_pago, subtotal, total, nota) values ('2026-12-07 16:58:00-06', 'Contduent', 'efectivo', 15.00, 15.00, 'Importada de la hoja') returning id into v_id;
  insert into venta_items (venta_id, producto_id, cantidad, precio_unit, costo_unit) select v_id, id, 1, precio, costo from productos where nombre = 'Mix de gomitas';
  insert into movimientos (fecha, producto_id, tipo, cantidad, costo_unit, venta_id) select '2026-12-07 16:58:00-06', id, 'venta', -1, costo, v_id from productos where nombre = 'Mix de gomitas';
  insert into ventas (fecha, lugar, forma_pago, subtotal, total, nota) values ('2026-12-07 17:05:00-06', 'Contduent', 'efectivo', 20.00, 20.00, 'Importada de la hoja') returning id into v_id;
  insert into venta_items (venta_id, producto_id, cantidad, precio_unit, costo_unit) select v_id, id, 2, precio, costo from productos where nombre = 'Maní barbacoa';
  insert into movimientos (fecha, producto_id, tipo, cantidad, costo_unit, venta_id) select '2026-12-07 17:05:00-06', id, 'venta', -2, costo, v_id from productos where nombre = 'Maní barbacoa';
  insert into ventas (fecha, lugar, forma_pago, subtotal, total, nota) values ('2026-12-07 12:12:00-06', 'Contduent', 'efectivo', 20.00, 20.00, 'Importada de la hoja') returning id into v_id;
  insert into venta_items (venta_id, producto_id, cantidad, precio_unit, costo_unit) select v_id, id, 2, precio, costo from productos where nombre = 'Maní salado';
  insert into movimientos (fecha, producto_id, tipo, cantidad, costo_unit, venta_id) select '2026-12-07 12:12:00-06', id, 'venta', -2, costo, v_id from productos where nombre = 'Maní salado';
  insert into ventas (fecha, lugar, forma_pago, subtotal, total, nota) values ('2026-12-07 13:19:00-06', 'Contduent', 'efectivo', 10.00, 10.00, 'Importada de la hoja') returning id into v_id;
  insert into venta_items (venta_id, producto_id, cantidad, precio_unit, costo_unit) select v_id, id, 1, precio, costo from productos where nombre = 'Maní horneado sin sal';
  insert into movimientos (fecha, producto_id, tipo, cantidad, costo_unit, venta_id) select '2026-12-07 13:19:00-06', id, 'venta', -1, costo, v_id from productos where nombre = 'Maní horneado sin sal';
  insert into ventas (fecha, lugar, forma_pago, subtotal, total, nota) values ('2026-12-07 14:26:00-06', 'Contduent', 'efectivo', 40.00, 40.00, 'Importada de la hoja') returning id into v_id;
  insert into venta_items (venta_id, producto_id, cantidad, precio_unit, costo_unit) select v_id, id, 4, precio, costo from productos where nombre = 'Maní japonés';
  insert into movimientos (fecha, producto_id, tipo, cantidad, costo_unit, venta_id) select '2026-12-07 14:26:00-06', id, 'venta', -4, costo, v_id from productos where nombre = 'Maní japonés';
  insert into ventas (fecha, lugar, forma_pago, subtotal, total, nota) values ('2026-12-07 15:33:00-06', 'Contduent', 'efectivo', 10.00, 10.00, 'Importada de la hoja') returning id into v_id;
  insert into venta_items (venta_id, producto_id, cantidad, precio_unit, costo_unit) select v_id, id, 1, precio, costo from productos where nombre = 'Maní chile con limón';
  insert into movimientos (fecha, producto_id, tipo, cantidad, costo_unit, venta_id) select '2026-12-07 15:33:00-06', id, 'venta', -1, costo, v_id from productos where nombre = 'Maní chile con limón';
  insert into ventas (fecha, lugar, forma_pago, subtotal, total, nota) values ('2026-12-07 16:40:00-06', 'Contduent', 'efectivo', 10.00, 10.00, 'Importada de la hoja') returning id into v_id;
  insert into venta_items (venta_id, producto_id, cantidad, precio_unit, costo_unit) select v_id, id, 1, precio, costo from productos where nombre = 'Maní salado';
  insert into movimientos (fecha, producto_id, tipo, cantidad, costo_unit, venta_id) select '2026-12-07 16:40:00-06', id, 'venta', -1, costo, v_id from productos where nombre = 'Maní salado';
  insert into ventas (fecha, lugar, forma_pago, subtotal, total, nota) values ('2026-12-08 17:47:00-06', 'Contduent', 'efectivo', 10.00, 10.00, 'Importada de la hoja') returning id into v_id;
  insert into venta_items (venta_id, producto_id, cantidad, precio_unit, costo_unit) select v_id, id, 1, precio, costo from productos where nombre = 'Maní chile con limón';
  insert into movimientos (fecha, producto_id, tipo, cantidad, costo_unit, venta_id) select '2026-12-08 17:47:00-06', id, 'venta', -1, costo, v_id from productos where nombre = 'Maní chile con limón';
  insert into ventas (fecha, lugar, forma_pago, subtotal, total, nota) values ('2026-12-08 12:54:00-06', 'Contduent', 'efectivo', 10.00, 10.00, 'Importada de la hoja') returning id into v_id;
  insert into venta_items (venta_id, producto_id, cantidad, precio_unit, costo_unit) select v_id, id, 1, precio, costo from productos where nombre = 'Maní japonés';
  insert into movimientos (fecha, producto_id, tipo, cantidad, costo_unit, venta_id) select '2026-12-08 12:54:00-06', id, 'venta', -1, costo, v_id from productos where nombre = 'Maní japonés';
  insert into ventas (fecha, lugar, forma_pago, subtotal, total, nota) values ('2026-12-08 13:01:00-06', 'Contduent', 'efectivo', 15.00, 15.00, 'Importada de la hoja') returning id into v_id;
  insert into venta_items (venta_id, producto_id, cantidad, precio_unit, costo_unit) select v_id, id, 1, precio, costo from productos where nombre = 'Ositos';
  insert into movimientos (fecha, producto_id, tipo, cantidad, costo_unit, venta_id) select '2026-12-08 13:01:00-06', id, 'venta', -1, costo, v_id from productos where nombre = 'Ositos';
  insert into ventas (fecha, lugar, forma_pago, subtotal, total, nota) values ('2026-12-08 14:08:00-06', 'Contduent', 'efectivo', 10.00, 10.00, 'Importada de la hoja') returning id into v_id;
  insert into venta_items (venta_id, producto_id, cantidad, precio_unit, costo_unit) select v_id, id, 1, precio, costo from productos where nombre = 'Maní salado';
  insert into movimientos (fecha, producto_id, tipo, cantidad, costo_unit, venta_id) select '2026-12-08 14:08:00-06', id, 'venta', -1, costo, v_id from productos where nombre = 'Maní salado';
  insert into ventas (fecha, lugar, forma_pago, subtotal, total, nota) values ('2026-12-08 15:15:00-06', 'Contduent', 'efectivo', 10.00, 10.00, 'Importada de la hoja') returning id into v_id;
  insert into venta_items (venta_id, producto_id, cantidad, precio_unit, costo_unit) select v_id, id, 1, precio, costo from productos where nombre = 'Maní japonés';
  insert into movimientos (fecha, producto_id, tipo, cantidad, costo_unit, venta_id) select '2026-12-08 15:15:00-06', id, 'venta', -1, costo, v_id from productos where nombre = 'Maní japonés';
  insert into ventas (fecha, lugar, forma_pago, subtotal, total, nota) values ('2026-12-08 16:22:00-06', 'Contduent', 'efectivo', 10.00, 10.00, 'Importada de la hoja') returning id into v_id;
  insert into venta_items (venta_id, producto_id, cantidad, precio_unit, costo_unit) select v_id, id, 1, precio, costo from productos where nombre = 'Maní japonés';
  insert into movimientos (fecha, producto_id, tipo, cantidad, costo_unit, venta_id) select '2026-12-08 16:22:00-06', id, 'venta', -1, costo, v_id from productos where nombre = 'Maní japonés';
  insert into ventas (fecha, lugar, forma_pago, subtotal, total, nota) values ('2026-12-08 17:29:00-06', 'Contduent', 'efectivo', 20.00, 20.00, 'Importada de la hoja') returning id into v_id;
  insert into venta_items (venta_id, producto_id, cantidad, precio_unit, costo_unit) select v_id, id, 1, precio, costo from productos where nombre = 'Habas peladas con sal';
  insert into movimientos (fecha, producto_id, tipo, cantidad, costo_unit, venta_id) select '2026-12-08 17:29:00-06', id, 'venta', -1, costo, v_id from productos where nombre = 'Habas peladas con sal';
  insert into ventas (fecha, lugar, forma_pago, subtotal, total, nota) values ('2026-12-08 12:36:00-06', 'Contduent', 'efectivo', 20.00, 20.00, 'Importada de la hoja') returning id into v_id;
  insert into venta_items (venta_id, producto_id, cantidad, precio_unit, costo_unit) select v_id, id, 1, precio, costo from productos where nombre = 'Macadamia';
  insert into movimientos (fecha, producto_id, tipo, cantidad, costo_unit, venta_id) select '2026-12-08 12:36:00-06', id, 'venta', -1, costo, v_id from productos where nombre = 'Macadamia';
  insert into ventas (fecha, lugar, forma_pago, subtotal, total, nota) values ('2026-12-08 13:43:00-06', 'Contduent', 'efectivo', 10.00, 10.00, 'Importada de la hoja') returning id into v_id;
  insert into venta_items (venta_id, producto_id, cantidad, precio_unit, costo_unit) select v_id, id, 1, precio, costo from productos where nombre = 'Maní barbacoa';
  insert into movimientos (fecha, producto_id, tipo, cantidad, costo_unit, venta_id) select '2026-12-08 13:43:00-06', id, 'venta', -1, costo, v_id from productos where nombre = 'Maní barbacoa';
  insert into ventas (fecha, lugar, forma_pago, subtotal, total, nota) values ('2026-12-08 14:50:00-06', 'Contduent', 'efectivo', 15.00, 15.00, 'Importada de la hoja') returning id into v_id;
  insert into venta_items (venta_id, producto_id, cantidad, precio_unit, costo_unit) select v_id, id, 1, precio, costo from productos where nombre = 'Ositos';
  insert into movimientos (fecha, producto_id, tipo, cantidad, costo_unit, venta_id) select '2026-12-08 14:50:00-06', id, 'venta', -1, costo, v_id from productos where nombre = 'Ositos';
  insert into ventas (fecha, lugar, forma_pago, subtotal, total, nota) values ('2026-12-08 15:57:00-06', 'Contduent', 'efectivo', 105.00, 105.00, 'Importada de la hoja') returning id into v_id;
  insert into venta_items (venta_id, producto_id, cantidad, precio_unit, costo_unit) select v_id, id, 7, precio, costo from productos where nombre = 'Mix de gomitas';
  insert into movimientos (fecha, producto_id, tipo, cantidad, costo_unit, venta_id) select '2026-12-08 15:57:00-06', id, 'venta', -7, costo, v_id from productos where nombre = 'Mix de gomitas';
  insert into ventas (fecha, lugar, forma_pago, subtotal, total, nota) values ('2026-12-08 16:04:00-06', 'Contduent', 'efectivo', 75.00, 75.00, 'Importada de la hoja') returning id into v_id;
  insert into venta_items (venta_id, producto_id, cantidad, precio_unit, costo_unit) select v_id, id, 5, precio, costo from productos where nombre = 'Ositos';
  insert into movimientos (fecha, producto_id, tipo, cantidad, costo_unit, venta_id) select '2026-12-08 16:04:00-06', id, 'venta', -5, costo, v_id from productos where nombre = 'Ositos';
  insert into ventas (fecha, lugar, forma_pago, subtotal, total, nota) values ('2026-12-10 17:11:00-06', 'Juan Pablo', 'efectivo', 10.00, 10.00, 'Importada de la hoja') returning id into v_id;
  insert into venta_items (venta_id, producto_id, cantidad, precio_unit, costo_unit) select v_id, id, 1, precio, costo from productos where nombre = 'Maní japonés';
  insert into movimientos (fecha, producto_id, tipo, cantidad, costo_unit, venta_id) select '2026-12-10 17:11:00-06', id, 'venta', -1, costo, v_id from productos where nombre = 'Maní japonés';
end $$;

commit;
