# Genera supabase/seed.sql con los productos y las ventas que ya llevaban anotadas.
import json, pathlib
base = pathlib.Path(__file__).resolve().parent
productos = [
  ("Pistacho",18.45,30,10),("Plataninas BBQ 2 oz",5.45,8,5),("Plataninas BBQ 4 oz",9.95,15,5),
  ("Maní chile con limón",4.45,10,94),("Maní salado",4.45,10,24),("Maní barbacoa",4.45,10,39),
  ("Maní japonés",4.45,10,74),("Maní horneado sin sal",4.45,10,14),("Maní garrapiñado",4.45,10,94),
  ("Mix de gomitas",8.45,15,82),("Ositos",8.45,15,52),("Habas peladas con sal",10.20,20,17),
  ("Macadamia",11.45,20,35),("Marañón",18.45,30,53)]
precio = {n:p for n,c,p,q in productos}
q = lambda s: "'" + s.replace("'", "''") + "'"
out = ["-- Semilla Mía · datos iniciales (primer pedido del 1 de diciembre de 2026)",
       "-- Ejecútalo UNA sola vez, después de schema.sql.", "begin;", ""]
out.append("insert into productos (nombre, costo, precio, stock_minimo) values")
out.append(",\n".join(f"  ({q(n)}, {c:.2f}, {p:.2f}, 5)" for n,c,p,_ in productos) + ";")
out.append("")
out.append("insert into movimientos (fecha, producto_id, tipo, cantidad, costo_unit, nota)")
out.append("select '2026-12-01 09:00:00-06', p.id, 'inicial', v.cantidad, p.costo, 'Primer pedido'")
out.append("  from (values")
out.append(",\n".join(f"    ({q(n)}, {qty})" for n,_,_,qty in productos))
out.append("  ) as v(nombre, cantidad) join productos p on p.nombre = v.nombre;")
out.append("")
ventas = json.load(open(base / "ventas_historicas.json", encoding="utf-8"))
ventas.sort(key=lambda v: v["fecha"])
out.append("-- Ventas anotadas antes de la plataforma (una por renglón de la hoja; forma de pago no registrada → efectivo).")
out.append("do $$ declare v_id bigint; begin")
for k, v in enumerate(ventas):
    n, u, l = v["producto"], v["unidades"], v["lugar"]
    t = u * precio[n]
    hora = f"{v['fecha']} {12 + k % 6:02d}:{(k*7) % 60:02d}:00-06"
    out.append(f"  insert into ventas (fecha, lugar, forma_pago, subtotal, total, nota) values ('{hora}', {q(l)}, 'efectivo', {t:.2f}, {t:.2f}, 'Importada de la hoja') returning id into v_id;")
    out.append(f"  insert into venta_items (venta_id, producto_id, cantidad, precio_unit, costo_unit) select v_id, id, {u}, precio, costo from productos where nombre = {q(n)};")
    out.append(f"  insert into movimientos (fecha, producto_id, tipo, cantidad, costo_unit, venta_id) select '{hora}', id, 'venta', -{u}, costo, v_id from productos where nombre = {q(n)};")
out.append("end $$;")
out.append("")
out.append("commit;")
(base.parent / "supabase" / "seed.sql").write_text("\n".join(out) + "\n", encoding="utf-8")
print("ok", len(ventas))
