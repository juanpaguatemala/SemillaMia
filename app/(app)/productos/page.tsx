import type { Metadata } from "next";
import Link from "next/link";
import { getExistencias } from "@/lib/db";
import { money, percent } from "@/lib/format";
import { PageTop, StockPill } from "@/components/ui";

export const metadata: Metadata = { title: "Productos" };

export default async function ProductosPage({ searchParams }: { searchParams: Promise<{ inactivos?: string }> }) {
  const { inactivos } = await searchParams;
  const todos = await getExistencias();
  const lista = inactivos ? todos : todos.filter((p) => p.activo);
  const ocultos = todos.length - todos.filter((p) => p.activo).length;

  return (
    <>
      <PageTop title="Productos" actions={<Link className="btn btn-primary" href="/productos/nuevo">+ Nuevo producto</Link>} />
      <main className="content">
        <p className="muted">
          {lista.length} productos
          {ocultos > 0 && (inactivos ? <> · <Link href="/productos">ocultar inactivos</Link></> : <> · <Link href="/productos?inactivos=1">ver {ocultos} inactivos</Link></>)}
        </p>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Producto</th><th className="num">Precio</th><th className="num">Costo</th><th className="num">Margen</th><th className="num">Existencia</th><th></th></tr></thead>
            <tbody>
              {lista.length === 0 && <tr><td colSpan={6} className="muted">No hay productos todavía.</td></tr>}
              {lista.map((p) => (
                <tr key={p.id} className={p.activo ? "" : "dim"}>
                  <td><Link href={`/productos/${p.id}`}>{p.nombre}</Link>{!p.activo && <> <span className="pill pill-gray">Inactivo</span></>}</td>
                  <td className="num">{money(p.precio)}</td>
                  <td className="num muted">{money(p.costo)}</td>
                  <td className="num">{p.precio > 0 ? percent((p.precio - p.costo) / p.precio) : "—"}</td>
                  <td className="num"><StockPill existencia={p.existencia} minimo={p.stock_minimo} /></td>
                  <td className="num"><Link className="btn btn-light btn-sm" href={`/productos/${p.id}`}>Editar</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </>
  );
}
