import type { Metadata } from "next";
import { cancelarCobro, verificarCobro } from "@/lib/actions";
import { conciliarCobro, getCobros } from "@/lib/cobros";
import { dateTime, money } from "@/lib/format";
import { recurrenteConfigurado } from "@/lib/recurrente";
import { Kpi, PageTop } from "@/components/ui";
import PosForm from "./PosForm";
import PosShare from "./PosShare";

export const metadata: Metadata = { title: "POS" };

const PILL: Record<string, string> = {
  pendiente: "pill-warn",
  pagado: "pill-ok",
  fallido: "pill-bad",
  cancelado: "pill-gray",
};

export default async function PosPage() {
  let cobros = await getCobros(100);

  // Revisa con Recurrente los pendientes más recientes por si ya los pagaron.
  const pendientes = cobros.filter((c) => c.estado === "pendiente" && c.checkout_id).slice(0, 8);
  if (pendientes.length) {
    const revisados = await Promise.all(pendientes.map((c) => conciliarCobro(c.id).catch(() => null)));
    const porId = new Map(revisados.filter(Boolean).map((c) => [c!.id, c!]));
    cobros = cobros.map((c) => porId.get(c.id) ?? c);
  }

  const cobrado = cobros.filter((c) => c.estado === "pagado").reduce((s, c) => s + c.monto, 0);
  const pendiente = cobros.filter((c) => c.estado === "pendiente").reduce((s, c) => s + c.monto, 0);

  return (
    <>
      <PageTop title="POS" />
      <main className="content">
        <p className="muted" style={{ maxWidth: 700 }}>
          Crea un link de pago de Recurrente para cobrar con tarjeta: pedidos por WhatsApp, entregas a domicilio o ventas al
          por mayor. El cliente paga desde su celular y aquí ves si ya pagó.
        </p>

        {!recurrenteConfigurado() && (
          <p className="msg msg-bad">
            Falta la llave de Recurrente. En Vercel → semillamia → Environment Variables agrega <b>RECURRENTE_SECRET_KEY</b> y
            vuelve a publicar.
          </p>
        )}

        <section className="card">
          <h2 style={{ marginBottom: 16 }}>Nuevo cobro</h2>
          <PosForm />
        </section>

        <div className="kpis">
          <Kpi highlight label="Cobrado" value={money(cobrado)} note="últimos 100 links" />
          <Kpi label="Pendiente de pago" value={money(pendiente)} />
        </div>

        <section className="card">
          <h2 style={{ marginBottom: 12 }}>Historial</h2>
          {cobros.length === 0 ? (
            <p className="muted">Todavía no hay cobros.</p>
          ) : (
            <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
              {cobros.map((c) => (
                <li key={c.id} style={{ padding: "14px 0", borderTop: "1px solid var(--linea)" }}>
                  <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "4px 14px" }}>
                    <span style={{ fontSize: 20, fontWeight: 800, color: "var(--verde)" }}>{money(c.monto)}</span>
                    <b>{c.concepto}</b>
                    <span className={`pill ${PILL[c.estado] ?? "pill-gray"}`}>{c.estado}</span>
                    <span className="muted small" style={{ marginLeft: "auto" }}>
                      {dateTime(c.creado_en)}
                      {c.pagado_en ? ` · pagado ${dateTime(c.pagado_en)}` : ""}
                    </span>
                  </div>
                  {(c.cliente || c.telefono || c.nota) && (
                    <p className="small muted" style={{ marginTop: 2 }}>
                      {[c.cliente, c.telefono].filter(Boolean).join(" · ")}
                      {c.nota ? ` — ${c.nota}` : ""}
                    </p>
                  )}
                  {c.estado === "pendiente" && c.checkout_url && (
                    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12, marginTop: 10 }}>
                      <PosShare url={c.checkout_url} concepto={c.concepto} monto={c.monto} nombre={c.cliente} telefono={c.telefono} compact />
                      <form action={verificarCobro.bind(null, c.id)}>
                        <button type="submit" className="link">Verificar pago</button>
                      </form>
                      <form action={cancelarCobro.bind(null, c.id)}>
                        <button type="submit" className="link" style={{ color: "var(--rojo)" }}>Cancelar</button>
                      </form>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </>
  );
}
