import type { Metadata } from "next";
import { conciliarCobro } from "@/lib/cobros";
import { money } from "@/lib/format";

export const metadata: Metadata = { title: "¡Gracias por tu pago!" };
export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function Gracias({ searchParams }: { searchParams: Promise<{ cobro?: string }> }) {
  const { cobro } = await searchParams;
  const c = cobro && UUID.test(cobro) ? await conciliarCobro(cobro).catch(() => null) : null;
  const pagado = c?.estado === "pagado";

  return (
    <main className="login">
      <div className="card" style={{ textAlign: "center" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.png" alt="Semilla Mía — Snacks naturales y deliciosos" width={900} height={300} />
        <div className="done-icon" aria-hidden="true">✓</div>
        <h1>{pagado ? "¡Pago recibido!" : "¡Gracias!"}</h1>
        {c ? (
          <p className="muted">
            {pagado ? "Recibimos tu pago" : "Estamos confirmando tu pago"} de <b>{money(c.monto)}</b> por «{c.concepto}».
          </p>
        ) : (
          <p className="muted">Tu pago fue procesado por Recurrente.</p>
        )}
        <p>Gracias por preferir Semilla Mía: snacks naturales y deliciosos.</p>
      </div>
    </main>
  );
}
