"use client";

import { useActionState } from "react";
import { guardarProducto } from "@/lib/actions";
import { Msg } from "@/components/ui";
import type { Producto } from "@/lib/db";

export default function ProductoForm({ producto }: { producto?: Producto }) {
  const [state, action, pending] = useActionState(guardarProducto, null);
  return (
    <form action={action} className="card form-stack" style={{ maxWidth: 640 }}>
      {producto && <input type="hidden" name="id" value={producto.id} />}
      <label>Nombre<input name="nombre" required maxLength={80} defaultValue={producto?.nombre} placeholder="Ej. Maní salado 4 oz" /></label>
      <div className="fields">
        <label>Costo por unidad (Q)<input name="costo" inputMode="decimal" required defaultValue={producto?.costo.toFixed(2)} /></label>
        <label>Precio de venta (Q)<input name="precio" inputMode="decimal" required defaultValue={producto?.precio.toFixed(2)} /></label>
        <label>Stock mínimo<input name="stock_minimo" inputMode="numeric" required defaultValue={producto?.stock_minimo ?? 5} /></label>
        {!producto && <label>Existencia inicial<input name="inicial" inputMode="numeric" defaultValue={0} /></label>}
      </div>
      <label className="check">
        <input type="checkbox" name="activo" defaultChecked={producto?.activo ?? true} />
        Activo (aparece en Vender)
      </label>
      {producto && (
        <p className="muted small">Cambiar el costo o el precio solo afecta las ventas nuevas; las anteriores guardan el precio con que se vendieron. Para sumar unidades usa “Registrar compra” en Existencias.</p>
      )}
      <Msg state={state} />
      <div><button className="btn btn-primary" type="submit" disabled={pending}>{pending ? "Guardando…" : producto ? "Guardar cambios" : "Crear producto"}</button></div>
    </form>
  );
}
