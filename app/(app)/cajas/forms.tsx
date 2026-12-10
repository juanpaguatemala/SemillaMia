"use client";

import { useActionState, useState } from "react";
import { abrirCorte, cerrarCorte } from "@/lib/actions";
import { Msg } from "@/components/ui";
import { money, parseAmount } from "@/lib/format";

export function AbrirForm() {
  const [state, action, pending] = useActionState(abrirCorte, null);
  return (
    <form action={action} className="form-stack">
      <div className="fields">
        <label>Fondo inicial (Q)<input name="fondo" inputMode="decimal" placeholder="0.00" /></label>
        <label>Nota<input name="nota" maxLength={200} placeholder="Ej. venta en Contduent" /></label>
      </div>
      <Msg state={state} />
      <div><button className="btn btn-primary" type="submit" disabled={pending}>{pending ? "Abriendo…" : "Abrir caja"}</button></div>
    </form>
  );
}

export function CerrarForm({ id, esperado }: { id: number; esperado: number }) {
  const [state, action, pending] = useActionState(cerrarCorte, null);
  const [contado, setContado] = useState("");
  const c = parseAmount(contado);
  const dif = c == null ? null : Math.round((c - esperado) * 100) / 100;
  return (
    <form action={action} className="form-stack">
      <input type="hidden" name="id" value={id} />
      <div className="fields">
        <label>Efectivo contado (Q)<input name="contado" inputMode="decimal" value={contado} onChange={(e) => setContado(e.target.value)} required /></label>
        <label>Nota<input name="nota" maxLength={200} /></label>
      </div>
      {dif != null && (
        <p className={dif === 0 ? "pos" : "neg"}>
          <b>{dif === 0 ? "Cuadra exacto." : dif > 0 ? `Sobran ${money(dif)}` : `Faltan ${money(-dif)}`}</b>
        </p>
      )}
      <Msg state={state} />
      <div><button className="btn btn-dark" type="submit" disabled={pending}>{pending ? "Cerrando…" : "Cerrar caja"}</button></div>
    </form>
  );
}
