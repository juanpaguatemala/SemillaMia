import type { Metadata } from "next";
import Link from "next/link";
import { getExistencias } from "@/lib/db";
import { money, num } from "@/lib/format";
import { Kpi, PageTop, StockPill } from "@/components/ui";
import { AjusteForm, CompraForm } from "./forms";

export const metadata: Metadata = { title: "Existencias" };

export default async function ExistenciasPage({ searchParams }: { searchParams: Promise<{ bajo?: string }> }) {
  const { bajo } = await searchParams;
  const todos = (await getExistencias()).filter((p) => p.activo);
  const lista = bajo ? todos.filter((p) => p.existencia <= p.stock_minimo) : todos;
  const unidades = todos.reduce((s, p) => s + Math.max(0, p.existencia), 0);
  const alCosto = todos.reduce((s, p) => s + Math.max(0, p.existencia) * p.costo, 0);
  const alPrecio = todos.reduce((s, p) => s + Math.max(0, p.existencia) * p.precio, 0);
  const bajos = todos.filter((p) => p.existencia <= p.stock_minimo).length;
  const opciones = todos.map((p) => ({ id: p.id, nombre: p.nombre, costo: p.costo }));

  return (
    <>
      <PageTop title="Existencias" actions={<Link className="btn btn-light" href="/movimientos">Movimientos</Link>} />
      <main className="content">
        <div className="kpis">
          <Kpi highlight label="Inventario al costo" value={money(alCosto)} note={`${num(unidades)} unidades`} />
          <Kpi label="A precio de venta" value={money(alPrecio)} note={`ganancia posible ${money(alPrecio - alCosto)}`} />
          <Kpi label="Por reabastecer" value={num(bajos)} note={bajos ? <Link href="/existencias?bajo=1">ver cuáles</Link> : "todo en orden"} />
        </div>

        <div className="table-wrap">
          <table>
            <thead><tr><th>Producto</th><th className="num">Existencia</th><th className="num">Mínimo</th><th className="num">Costo</th><th className="num">Valor</th></tr></thead>
            <tbody>
              {lista.length === 0 && <tr><td colSpan={5} className="muted">{bajo ? "Ningún producto está en su mínimo." : "No hay productos."}</td></tr>}
              {lista.map((p) => (
                <tr key={p.id}>
                  <td><Link href={`/productos/${p.id}`}>{p.nombre}</Link></td>
                  <td className="num"><StockPill existencia={p.existencia} minimo={p.stock_minimo} /></td>
                  <td className="num muted">{p.stock_minimo}</td>
                  <td className="num">{money(p.costo)}</td>
                  <td className="num">{money(Math.max(0, p.existencia) * p.costo)}</td>
                </tr>
              ))}
              {!bajo && (
                <tr className="total"><td>Total</td><td className="num">{num(unidades)}</td><td /><td /><td className="num">{money(alCosto)}</td></tr>
              )}
            </tbody>
          </table>
        </div>
        {bajo && <p><Link href="/existencias">Ver todos los productos</Link></p>}

        <div className="grid-2" style={{ alignItems: "start" }}>
          <section className="card form-stack" aria-labelledby="compra">
            <h2 id="compra">Registrar compra</h2>
            <p className="muted small">Cuando llega producto nuevo. Suma a la existencia y a lo invertido.</p>
            <CompraForm productos={opciones} />
          </section>
          <section className="card form-stack" aria-labelledby="ajuste">
            <h2 id="ajuste">Ajuste de inventario</h2>
            <p className="muted small">Para corregir lo que no es venta ni compra: bolsas dañadas, regalos o un conteo físico distinto.</p>
            <AjusteForm productos={opciones} />
          </section>
        </div>
      </main>
    </>
  );
}
