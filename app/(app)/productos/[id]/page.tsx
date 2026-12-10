import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getExistencias, getMovimientos } from "@/lib/db";
import { dateTime, money, num } from "@/lib/format";
import { Kpi, PageTop } from "@/components/ui";
import ProductoForm from "../ProductoForm";
import { TIPOS } from "../../movimientos/tipos";

export const metadata: Metadata = { title: "Producto" };

export default async function ProductoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const pid = Number(id);
  const p = Number.isInteger(pid) ? (await getExistencias()).find((x) => x.id === pid) : undefined;
  if (!p) notFound();
  const movs = await getMovimientos({ productoId: p.id, limit: 50 });

  return (
    <>
      <PageTop title={p.nombre} actions={<Link className="btn btn-light" href="/productos">← Productos</Link>} />
      <main className="content">
        <div className="kpis">
          <Kpi highlight label="Existencia" value={num(p.existencia)} note={`mínimo ${p.stock_minimo}`} />
          <Kpi label="Invertido" value={money(p.invertido)} note={`${num(p.ingresado)} unidades compradas`} />
          <Kpi label="Valor al costo" value={money(Math.max(0, p.existencia) * p.costo)} />
          <Kpi label="Valor a precio de venta" value={money(Math.max(0, p.existencia) * p.precio)} />
        </div>
        <ProductoForm producto={p} />
        <section>
          <h2 style={{ marginBottom: 10 }}>Últimos movimientos</h2>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Fecha</th><th>Tipo</th><th className="num">Cantidad</th><th>Detalle</th></tr></thead>
              <tbody>
                {movs.map((m) => (
                  <tr key={m.id}>
                    <td>{dateTime(m.fecha)}</td>
                    <td>{TIPOS[m.tipo]}</td>
                    <td className={`num ${m.cantidad < 0 ? "neg" : "pos"}`}>{m.cantidad > 0 ? "+" : ""}{m.cantidad}</td>
                    <td>{m.venta_id ? <Link href={`/ventas/${m.venta_id}`}>Venta #{m.venta_id}</Link> : m.nota ?? ""}</td>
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
