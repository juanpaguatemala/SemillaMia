import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getExistencias, getVenta } from "@/lib/db";
import { dateLong, formaPagoLabel, money } from "@/lib/format";
import { PageTop } from "@/components/ui";
import { AnularForm, PrintButton } from "./parts";
import { costoExtras, costoVenta } from "@/lib/stats";

export const metadata: Metadata = { title: "Venta" };

export default async function VentaPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ticket?: string }>;
}) {
  const { id } = await params;
  const { ticket } = await searchParams;
  const venta = Number.isInteger(Number(id)) ? await getVenta(Number(id)) : null;
  if (!venta) notFound();
  const productos = await getExistencias();
  const nombre = new Map(productos.map((p) => [p.id, p.nombre]));
  const costo = costoVenta(venta);
  const especial = venta.tipo === "especial";
  const n = venta.cantidad_especial ?? 1;
  const vuelto = venta.recibido != null ? venta.recibido - venta.total : null;

  return (
    <>
      <PageTop title={`Venta #${venta.id}`} actions={<Link className="btn btn-light" href="/ventas">← Ventas</Link>} />
      <main className="content">
        <div className="grid-2" style={{ alignItems: "start" }}>
          <section className="card ticket" aria-label="Ticket">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.png" alt="Semilla Mía" width={900} height={300} />
            <p className="muted small" style={{ textAlign: "center" }}>Venta #{venta.id} · {dateLong(venta.fecha)}</p>
            {venta.estado === "anulada" && <p className="msg msg-bad" style={{ textAlign: "center" }}>VENTA ANULADA</p>}
            <hr />
            <table>
              <tbody>
                {especial && (
                  <tr>
                    <td>{n} × {venta.nombre ?? "Venta especial"}<br /><span className="muted small">{money(venta.total / n)} c/u</span></td>
                    <td className="num">{money(venta.total)}</td>
                  </tr>
                )}
                {!especial && venta.items.map((i) => (
                  <tr key={i.id}>
                    <td>{i.cantidad} × {nombre.get(i.producto_id) ?? `#${i.producto_id}`}<br /><span className="muted small">{money(i.precio_unit)} c/u</span></td>
                    <td className="num">{money(i.cantidad * i.precio_unit)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <hr />
            <table>
              <tbody>
                {venta.descuento > 0 && (
                  <>
                    <tr><td>Subtotal</td><td className="num">{money(venta.subtotal)}</td></tr>
                    <tr><td>Descuento</td><td className="num">−{money(venta.descuento)}</td></tr>
                  </>
                )}
                <tr><td><b>Total</b></td><td className="num"><b>{money(venta.total)}</b></td></tr>
                <tr><td>Pago</td><td className="num">{formaPagoLabel(venta.forma_pago)}</td></tr>
                {venta.recibido != null && <tr><td>Recibido</td><td className="num">{money(venta.recibido)}</td></tr>}
                {vuelto != null && vuelto > 0 && <tr><td>Vuelto</td><td className="num">{money(vuelto)}</td></tr>}
              </tbody>
            </table>
            <hr />
            <p className="small" style={{ textAlign: "center" }}>¡Gracias por tu compra! Snacks naturales y deliciosos.</p>
          </section>

          <section className="form-stack no-print">
            <div className="card form-stack">
              <h2>Detalle</h2>
              <table>
                <tbody>
                  <tr><td>Lugar o cliente</td><td className="num">{venta.lugar ?? "—"}</td></tr>
                  <tr><td>NIT</td><td className="num">{venta.nit}</td></tr>
                  <tr><td>Factura</td><td className="num">{venta.facturada_en ? <span className="pill pill-ok">Facturada</span> : <Link href="/facturas">Pendiente</Link>}</td></tr>
                  {especial && <tr><td>Costo de productos del inventario</td><td className="num">{money(costo - costoExtras(venta))}</td></tr>}
                  {especial && <tr><td>Costos adicionales</td><td className="num">{money(costoExtras(venta))}</td></tr>}
                  <tr><td>{especial ? "Costo total" : "Costo de los productos"}</td><td className="num">{money(costo)}</td></tr>
                  <tr><td>Ganancia bruta</td><td className="num pos"><b>{money(venta.total - costo)}</b></td></tr>
                  <tr><td>Caja</td><td className="num">{venta.corte_id ? <Link href={`/cajas/${venta.corte_id}`}>#{venta.corte_id}</Link> : "Sin caja"}</td></tr>
                </tbody>
              </table>
              {especial && (
                <div className="small">
                  <p><b>Contenido ({n} {n === 1 ? "unidad" : "unidades"} en total):</b></p>
                  <ul style={{ margin: "4px 0 0", paddingLeft: 18 }}>
                    {venta.items.map((i) => <li key={i.id}>{i.cantidad} × {nombre.get(i.producto_id) ?? `#${i.producto_id}`} <span className="muted">({money(i.cantidad * i.costo_unit)})</span></li>)}
                    {venta.extras.map((e, k) => <li key={k}>{e.cantidad} × {e.concepto} <span className="muted">({money(e.cantidad * e.costo_unit)})</span></li>)}
                  </ul>
                </div>
              )}
              {venta.nota && <p className="muted">Nota: {venta.nota}</p>}
              <PrintButton auto={ticket === "1"} />
            </div>
            {venta.estado === "completada" && (
              <div className="card form-stack">
                <h2>Anular venta</h2>
                <p className="muted small">Úsalo si la venta se registró por error. Los productos regresan a existencias y la venta deja de contar en los reportes.</p>
                <AnularForm id={venta.id} />
              </div>
            )}
          </section>
        </div>
      </main>
    </>
  );
}
