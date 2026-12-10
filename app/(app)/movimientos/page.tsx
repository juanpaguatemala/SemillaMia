import type { Metadata } from "next";
import Link from "next/link";
import { getExistencias, getMovimientos } from "@/lib/db";
import { dateTime, money } from "@/lib/format";
import { PageTop } from "@/components/ui";
import { TIPOS } from "./tipos";

export const metadata: Metadata = { title: "Movimientos" };

export default async function MovimientosPage({ searchParams }: { searchParams: Promise<{ producto?: string; tipo?: string }> }) {
  const sp = await searchParams;
  const productoId = Number(sp.producto) || undefined;
  const [productos, movs] = await Promise.all([getExistencias(), getMovimientos({ productoId, limit: 500 })]);
  const nombre = new Map(productos.map((p) => [p.id, p.nombre]));
  const lista = sp.tipo ? movs.filter((m) => m.tipo === sp.tipo) : movs;

  return (
    <>
      <PageTop title="Movimientos" actions={<Link className="btn btn-light" href="/existencias">Registrar compra o ajuste</Link>} />
      <main className="content">
        <form className="card toolbar" method="get">
          <label>Producto
            <select name="producto" defaultValue={productoId ? String(productoId) : ""}>
              <option value="">Todos</option>
              {productos.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
            </select>
          </label>
          <label>Tipo
            <select name="tipo" defaultValue={sp.tipo ?? ""}>
              <option value="">Todos</option>
              {Object.entries(TIPOS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
          <button className="btn btn-dark" type="submit">Filtrar</button>
        </form>
        <p className="muted small">Cada entrada y salida de producto. Se muestran los últimos 500.</p>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Fecha</th><th>Producto</th><th>Tipo</th><th className="num">Cantidad</th><th className="num">Costo unit.</th><th>Detalle</th></tr></thead>
            <tbody>
              {lista.length === 0 && <tr><td colSpan={6} className="muted">Sin movimientos.</td></tr>}
              {lista.map((m) => (
                <tr key={m.id}>
                  <td style={{ whiteSpace: "nowrap" }}>{dateTime(m.fecha)}</td>
                  <td><Link href={`/productos/${m.producto_id}`}>{nombre.get(m.producto_id) ?? `#${m.producto_id}`}</Link></td>
                  <td>{TIPOS[m.tipo]}</td>
                  <td className={`num ${m.cantidad < 0 ? "neg" : "pos"}`}>{m.cantidad > 0 ? "+" : ""}{m.cantidad}</td>
                  <td className="num muted">{m.costo_unit != null ? money(m.costo_unit) : "—"}</td>
                  <td>{m.venta_id ? <Link href={`/ventas/${m.venta_id}`}>Venta #{m.venta_id}</Link> : m.nota ?? ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </>
  );
}
