import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCorte, getExistencias, getVentas } from "@/lib/db";
import { nombreFila, resumir } from "@/lib/stats";
import { dateTime, formaPagoLabel, money, num } from "@/lib/format";
import { Bars, Kpi, PageTop } from "@/components/ui";

export const metadata: Metadata = { title: "Caja" };

export default async function CajaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const corte = Number.isInteger(Number(id)) ? await getCorte(Number(id)) : null;
  if (!corte) notFound();
  const [ventas, productos] = await Promise.all([getVentas({ corteId: corte.id }), getExistencias()]);
  const nombre = new Map(productos.map((p) => [p.id, p.nombre]));
  const r = resumir(ventas);
  const efectivo = r.porForma.find((f) => f.forma === "efectivo")?.total ?? 0;
  const esperado = corte.fondo_inicial + efectivo;

  return (
    <>
      <PageTop title={`Caja #${corte.id}`} actions={<Link className="btn btn-light" href="/cajas">← Cortes</Link>} />
      <main className="content">
        <p className="muted">
          Abierta {dateTime(corte.abierto_en)} · {corte.cerrado_en ? `cerrada ${dateTime(corte.cerrado_en)}` : "sigue abierta"}
          {corte.nota ? ` · ${corte.nota}` : ""}
        </p>
        <div className="kpis">
          <Kpi highlight label="Ventas" value={money(r.total)} note={`${r.ventas} ventas · ${num(r.unidades)} u.`} />
          <Kpi label="Ganancia bruta" value={money(r.ganancia)} />
          <Kpi label="Efectivo esperado" value={money(esperado)} note={`fondo ${money(corte.fondo_inicial)}`} />
          <Kpi
            label="Diferencia"
            value={corte.efectivo_contado != null ? money(corte.efectivo_contado - esperado) : "—"}
            note={corte.efectivo_contado != null ? `contado ${money(corte.efectivo_contado)}` : "al cerrar la caja"}
          />
        </div>
        <div className="grid-2">
          <section className="card"><h2 style={{ marginBottom: 12 }}>Por forma de pago</h2>
            <Bars rows={r.porForma.map((f) => ({ name: formaPagoLabel(f.forma), value: f.total, note: `${f.ventas} ventas` }))} format={money} />
          </section>
          <section className="card"><h2 style={{ marginBottom: 12 }}>Productos</h2>
            <Bars tone="cafe" rows={r.porProducto.map((p) => ({ name: nombreFila(p, nombre), value: p.unidades, note: money(p.total) }))} format={(n) => `${num(n)} u.`} />
          </section>
        </div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>#</th><th>Hora</th><th>Lugar</th><th>Pago</th><th className="num">Total</th></tr></thead>
            <tbody>
              {ventas.length === 0 && <tr><td colSpan={5} className="muted">Sin ventas en esta caja.</td></tr>}
              {ventas.map((v) => (
                <tr key={v.id} className={v.estado === "anulada" ? "dim" : ""}>
                  <td><Link href={`/ventas/${v.id}`}>{v.id}</Link></td>
                  <td>{dateTime(v.fecha)}</td>
                  <td>{v.lugar ?? "—"}</td>
                  <td>{formaPagoLabel(v.forma_pago)}</td>
                  <td className="num">{v.estado === "anulada" ? <><span className="pill pill-bad">Anulada</span> <s>{money(v.total)}</s></> : money(v.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </>
  );
}
