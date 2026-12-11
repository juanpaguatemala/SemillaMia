import type { Metadata } from "next";
import Link from "next/link";
import { getExistencias, getVentas } from "@/lib/db";
import { nombreFila, resumir } from "@/lib/stats";
import { addDays, dayKey, dayLabel, formaPagoLabel, isDayKey, money, num, percent, startOfDay, startOfNextDay } from "@/lib/format";
import { Bars, Kpi, PageTop } from "@/components/ui";
import { resumenWhatsapp } from "@/lib/reporte";
import Acciones from "./Acciones";

export const metadata: Metadata = { title: "Reportes" };

export default async function ReportesPage({ searchParams }: { searchParams: Promise<{ desde?: string; hasta?: string }> }) {
  const sp = await searchParams;
  const hoy = dayKey();
  const todo = !sp.desde && !sp.hasta;
  const desde = isDayKey(sp.desde) ? sp.desde : null;
  const hasta = isDayKey(sp.hasta) ? sp.hasta : hoy;

  const [ventas, productos] = await Promise.all([
    getVentas(desde ? { desde: startOfDay(desde), hasta: startOfNextDay(hasta) } : { hasta: startOfNextDay(hasta) }),
    getExistencias(),
  ]);
  const nombre = new Map(productos.map((p) => [p.id, p.nombre]));
  const r = resumir(ventas);
  const margen = r.total > 0 ? r.ganancia / r.total : 0;
  const ticket = r.ventas > 0 ? r.total / r.ventas : 0;

  const presets = [
    { label: "Hoy", desde: hoy, hasta: hoy },
    { label: "7 días", desde: addDays(hoy, -6), hasta: hoy },
    { label: "Este mes", desde: `${hoy.slice(0, 7)}-01`, hasta: hoy },
  ];
  const isPreset = (p: { desde: string; hasta: string }) => p.desde === desde && p.hasta === hasta;
  const qs = new URLSearchParams({ ...(desde ? { desde } : {}), hasta }).toString();
  const archivo = `reporte-semilla-mia-${desde ? `${desde}-a-${hasta}` : `hasta-${hasta}`}.pdf`;

  return (
    <>
      <PageTop title="Reportes" actions={<Acciones pdfUrl={`/api/reporte-pdf?${qs}`} archivo={archivo} resumen={resumenWhatsapp(ventas, productos, desde, hasta)} />} />
      <main className="content">
        <form className="card toolbar" method="get">
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {presets.map((p) => (
              <Link key={p.label} className={`btn btn-sm ${isPreset(p) ? "btn-dark" : "btn-light"}`} href={`/reportes?desde=${p.desde}&hasta=${p.hasta}`}>{p.label}</Link>
            ))}
            <Link className={`btn btn-sm ${todo ? "btn-dark" : "btn-light"}`} href="/reportes">Todo</Link>
          </div>
          <label>Desde<input type="date" name="desde" defaultValue={desde ?? ""} /></label>
          <label>Hasta<input type="date" name="hasta" defaultValue={hasta} /></label>
          <button className="btn btn-dark" type="submit">Ver</button>
        </form>

        <p className="muted">{desde ? `Del ${dayLabel(desde)} al ${dayLabel(hasta)}` : "Desde el inicio"}</p>

        <div className="kpis">
          <Kpi highlight label="Ventas" value={money(r.total)} note={`${r.ventas} ventas · ${num(r.unidades)} unidades`} />
          <Kpi label="Ganancia bruta" value={money(r.ganancia)} note={`margen ${percent(margen)}`} />
          <Kpi label="Costo de lo vendido" value={money(r.costo)} note={r.descuentos > 0 ? `descuentos ${money(r.descuentos)}` : undefined} />
          <Kpi label="Venta promedio" value={money(ticket)} />
        </div>

        <div className="grid-2">
          <section className="card"><h2 style={{ marginBottom: 12 }}>Ventas por lugar</h2>
            <Bars rows={r.porLugar.map((l) => ({ name: l.name, value: l.value, note: `${l.unidades} u.` }))} format={money} />
          </section>
          <section className="card"><h2 style={{ marginBottom: 12 }}>Forma de pago</h2>
            <Bars tone="cafe" rows={r.porForma.map((f) => ({ name: formaPagoLabel(f.forma), value: f.total, note: `${f.ventas} ventas` }))} format={money} />
          </section>
        </div>

        <section>
          <h2 style={{ marginBottom: 10 }}>Por producto</h2>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Producto</th><th className="num">Unidades</th><th className="num">Ventas</th><th className="num">Costo</th><th className="num">Ganancia</th><th className="num">Margen</th></tr></thead>
              <tbody>
                {r.porProducto.length === 0 && <tr><td colSpan={6} className="muted">Sin ventas en este periodo.</td></tr>}
                {r.porProducto.map((p) => (
                  <tr key={p.id ?? `esp-${p.etiqueta}`}>
                    <td>{p.id ? <Link href={`/ventas?producto=${p.id}${desde ? `&desde=${desde}&hasta=${hasta}` : ""}`}>{nombreFila(p, nombre)}</Link> : <Link href="/ventas-especiales">{nombreFila(p, nombre)}</Link>}</td>
                    <td className="num">{num(p.unidades)}</td>
                    <td className="num">{money(p.total)}</td>
                    <td className="num muted">{money(p.costo)}</td>
                    <td className="num pos">{money(p.total - p.costo)}</td>
                    <td className="num">{p.total > 0 ? percent((p.total - p.costo) / p.total) : "—"}</td>
                  </tr>
                ))}
                {r.porProducto.length > 0 && (
                  <tr className="total"><td>Total</td><td className="num">{num(r.porProducto.reduce((s, p) => s + p.unidades, 0))}</td><td className="num">{money(r.total)}</td><td className="num">{money(r.costo)}</td><td className="num">{money(r.ganancia)}</td><td className="num">{percent(margen)}</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section>
          <h2 style={{ marginBottom: 10 }}>Por día</h2>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Día</th><th className="num">Ventas</th><th className="num">Total</th></tr></thead>
              <tbody>
                {r.porDia.length === 0 && <tr><td colSpan={3} className="muted">Sin ventas en este periodo.</td></tr>}
                {r.porDia.map((d) => (
                  <tr key={d.key}>
                    <td><Link href={`/ventas?desde=${d.key}&hasta=${d.key}`}>{dayLabel(d.key)}</Link></td>
                    <td className="num">{d.ventas}</td>
                    <td className="num">{money(d.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </>
  );
}
