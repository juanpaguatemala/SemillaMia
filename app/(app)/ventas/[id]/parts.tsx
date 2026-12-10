"use client";

import { useActionState, useState } from "react";
import { anularVenta } from "@/lib/actions";
import { Msg } from "@/components/ui";

export function PrintButton({ auto }: { auto?: boolean }) {
  return (
    <button type="button" className="btn btn-light" onClick={() => window.print()} autoFocus={auto}>
      Imprimir ticket
    </button>
  );
}

export function AnularForm({ id }: { id: number }) {
  const [state, action, pending] = useActionState(anularVenta, null);
  const [sure, setSure] = useState(false);
  return (
    <form action={action} className="form-stack">
      <input type="hidden" name="id" value={id} />
      <label>
        Motivo
        <input name="motivo" maxLength={200} placeholder="Ej. se cobró dos veces" />
      </label>
      <label className="check">
        <input type="checkbox" checked={sure} onChange={(e) => setSure(e.target.checked)} />
        Sí, quiero anular la venta #{id}
      </label>
      <Msg state={state} />
      <div>
        <button className="btn btn-danger" type="submit" disabled={!sure || pending}>
          {pending ? "Anulando…" : "Anular venta"}
        </button>
      </div>
    </form>
  );
}
