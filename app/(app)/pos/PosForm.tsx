"use client";

import { useActionState, useEffect, useRef } from "react";
import { crearCobro } from "@/lib/actions";
import { money } from "@/lib/format";
import PosShare from "./PosShare";

export default function PosForm() {
  const [state, action, pending] = useActionState(crearCobro, null);
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) formRef.current?.reset();
  }, [state]);

  return (
    <div className="grid-2" style={{ alignItems: "stretch" }}>
      <form ref={formRef} action={action} className="form-stack">
        <label>
          Concepto
          <input name="concepto" required maxLength={120} placeholder="Ej. Pedido de 5 bolsas de maní" />
        </label>
        <label>
          Monto (Q)
          <input name="monto" required inputMode="decimal" placeholder="0.00" style={{ fontSize: 20 }} />
          <span className="small muted" style={{ fontWeight: 600 }}>Mínimo Q5.00.</span>
        </label>
        <div className="fields">
          <label>
            Nombre del cliente <span className="muted">(opcional)</span>
            <input name="cliente" maxLength={120} />
          </label>
          <label>
            WhatsApp <span className="muted">(opcional)</span>
            <input name="telefono" inputMode="tel" placeholder="5555 5555" />
          </label>
        </div>
        <label>
          Nota interna <span className="muted">(opcional, no la ve el cliente)</span>
          <input name="nota" maxLength={500} />
        </label>
        {state && !state.ok && <p className="msg msg-bad" role="alert">{state.message}</p>}
        <div>
          <button type="submit" className="btn btn-primary" disabled={pending}>
            {pending ? "Creando link…" : "Crear link de cobro"}
          </button>
        </div>
      </form>

      <div
        style={{
          border: "2px dashed var(--hoja)",
          background: "var(--hoja-suave)",
          borderRadius: "var(--radio)",
          padding: 24,
          display: "grid",
          placeItems: "center",
          textAlign: "center",
        }}
      >
        {state?.ok && state.link ? (
          <div className="form-stack" style={{ alignItems: "center", width: "100%" }}>
            <p className="msg msg-ok">{state.message}</p>
            <p style={{ fontSize: 28, fontWeight: 800, color: "var(--verde)" }}>{money(state.link.monto)}</p>
            <p><b>{state.link.concepto}</b>{state.link.cliente ? ` · ${state.link.cliente}` : ""}</p>
            <input readOnly value={state.link.url} onFocus={(e) => e.currentTarget.select()} style={{ width: "100%", fontSize: 13 }} aria-label="Link de pago" />
            <PosShare
              url={state.link.url}
              concepto={state.link.concepto}
              monto={state.link.monto}
              nombre={state.link.cliente}
              telefono={state.link.telefono}
            />
          </div>
        ) : (
          <p className="muted">
            Llena el concepto y el monto, y toca <b>Crear link de cobro</b>.
            <br />
            Aquí aparecerá el link para copiarlo o mandarlo por WhatsApp.
          </p>
        )}
      </div>
    </div>
  );
}
