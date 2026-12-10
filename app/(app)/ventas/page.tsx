import type { Metadata } from "next";
import Link from "next/link";
import { getExistencias, getLugares, getVentas } from "@/lib/db";
import { resumir } from "@/lib/stats";
import { FORMAS_PAGO, addDays, dateTime, dayKey, formaPagoLabel, isDayKey, money, num, startOfDay, startOfNextDay } from "@/lib/format";
import { PageTop } from "@/components/ui";

export const metadata: Metadata = { title: "Ventas" };

type SP = { desde?: string; hasta?: string; lugar?: string; forma?: string; estado?: string; producto?: string };

export default async function VentasPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const hoy = dayKey();
  const desde = isDayKey(sp.desde) ? sp.desde : addDays(hoy, -29);
  const hasta = isDayKey(sp.hasta) ? sp.hasta : hoy;
  const productoId = Number(sp.producto) || 0;

  const [ventas, lugares, productos] = await Promise.all([
    getVentas({ desde: startOfDay(desde), hasta: startOfNextDay(hasta) }),
    getLugares(),
    getExistencias(),
  ]);
  const nombre = new Map(productos.map((p) => [p.id, p.nombre]));

  const filtradas = ventas.filter(
    (v) =>
      (!sp.lugar || (v.lugar ?? "") === sp.lugar) &&
      (!sp.forma || v.forma_pago === sp.forma) &&
      (!sp.estado || v.estado === sp.estado) &&
      (!productoId || v.items.some((i) => i.producto_id === productoId)),
  );
  const r = resumir(filtradas);
  const csv = new URLSearchParams({ desde, hasta, ...(sp.lugar ? { lugar: sp.lugar } : {}), ...(sp.forma ? { forma: sp.forma } : {}) });

  return (
    <>
      <PageTop title="Ventas" actions={<Link className="btn btn-primary" href="/vender">Vender</Link>} />
      <main className="content">
        <form className="card toolbar" method="get">
          <label>Desde<input type="date" name="desde" defaultValue={desde} /></label>
          <label>Hasta<input type="date" name="hasta" defaultValue={hasta} /></label>
          <label>Lugar
            <select name="lugar" defaultValue={sp.lugar ?? ""}>
              <option value="">Todos</option>
              {lugares.map((l) => <option key={l} value={l}>{l}</option>)}
            </select>
          </label>
          <label>Producto
            <select name="producto" defaultValue={productoId ? String(productoId) : ""}>
              <option value="">Todos</option>
              {productos.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
            </select>
          </label>
          <label>Pago
            <select name="forma" defaultValue={sp.forma ?? ""}>
              <option value="">Todas</option>
              {FORMAS_PAGO.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
            </select>
          </label>
          <label>Estado
            <select name="estado" defaultValue={sp.estado ?? ""}>
              <option value="">Todos</option>
              <option value="completada">Completadas</option>
              <option value="anulada">Anuladas</option>
            </select>
          </label>
          <button className="btn btn-dark" type="submit">Filtrar</button>
          <a className="btn btn-light" href={`/api/ventas-csv?${csv}`}>Descargar CSV</a>
        </form>

        <p className="muted">
          <b>{r.ventas}</b> ventas completadas · <b>{num(r.unidades)}</b> unidades · Total <b>{money(r.total)}</b> · Ganancia bruta <b>{money(r.ganancia)}</b>
        </p>

        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>#</th><th>Fecha</th><th>Productos</th><th>Lugar</th><th>Pago</th><th className="num">Total</th></tr>
            </thead>
            <tbody>
              {filtradas.length === 0 && (
                <tr><td colSpan={6} className="muted">No hay ventas con esos filtros.</td></tr>
              )}
              {filtradas.map((v) => (
                <tr key={v.id} className={v.estado === "anulada" ? "dim" : ""}>
                  <td><Link href={`/ventas/${v.id}`}>{v.id}</Link></td>
                  <td style={{ whiteSpace: "nowrap" }}>{dateTime(v.fecha)}</td>
                  <td>{v.items.map((i) => `${i.cantidad} × ${nombre.get(i.producto_id) ?? "#" + i.producto_id}`).join(", ")}</td>
                  <td>{v.lugar ?? <span className="muted">—</span>}</td>
                  <td>{formaPagoLabel(v.forma_pago)}</td>
                  <td className="num">
                    {v.estado === "anulada" ? <><span className="pill pill-bad">Anulada</span> <s>{money(v.total)}</s></> : money(v.total)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </>
  );
}
