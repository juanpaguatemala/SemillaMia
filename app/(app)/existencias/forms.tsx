"use client";

import { useActionState, useState } from "react";
import { registrarAjuste, registrarCompra } from "@/lib/actions";
import { Msg } from "@/components/ui";

type P = { id: number; nombre: string; costo: number };

export function CompraForm({ productos }: { productos: P[] }) {
  const [state, action, pending] = useActionState(registrarCompra, null);
  const [pid, setPid] = useState("");
  const [costo, setCosto] = useState("");
  return (
    <form action={action} className="form-stack">
      <label>Producto
        <select name="producto_id" required value={pid} onChange={(e) => {
          setPid(e.target.value);
          const p = productos.find((x) => String(x.id) === e.target.value);
          if (p) setCosto(p.costo.toFixed(2));
        }}>
          <option value="" disabled>Elige…</option>
          {productos.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
        </select>
      </label>
      <div className="fields">
        <label>Unidades<input name="cantidad" inputMode="numeric" required placeholder="Ej. 24" /></label>
        <label>Costo por unidad (Q)<input name="costo" inputMode="decimal" required value={costo} onChange={(e) => setCosto(e.target.value)} /></label>
      </div>
      <label>Proveedor o nota<input name="nota" maxLength={200} placeholder="Ej. pedido 15 dic" /></label>
      <label className="check"><input type="checkbox" name="actualizar_costo" defaultChecked /> Usar este costo para las próximas ventas</label>
      <Msg state={state} />
      <div><button className="btn btn-primary" type="submit" disabled={pending}>{pending ? "Guardando…" : "Registrar compra"}</button></div>
    </form>
  );
}

export function AjusteForm({ productos }: { productos: P[] }) {
  const [state, action, pending] = useActionState(registrarAjuste, null);
  return (
    <form action={action} className="form-stack">
      <label>Producto
        <select name="producto_id" required defaultValue="">
          <option value="" disabled>Elige…</option>
          {productos.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
        </select>
      </label>
      <label>Unidades (+ suma, − resta)<input name="cantidad" inputMode="numeric" required placeholder="Ej. -2" /></label>
      <label>Motivo<input name="nota" required maxLength={200} placeholder="Merma, regalo, conteo físico…" /></label>
      <Msg state={state} />
      <div><button className="btn btn-light" type="submit" disabled={pending}>{pending ? "Guardando…" : "Registrar ajuste"}</button></div>
    </form>
  );
}
