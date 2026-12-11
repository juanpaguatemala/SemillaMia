import type { Metadata } from "next";
import Link from "next/link";
import { getExistencias, getLugares, getVentas } from "@/lib/db";
import { costoVenta, resumir } from "@/lib/stats";
import { dateTime, money, num, percent } from "@/lib/format";
import { Kpi, PageTop } from "@/components/ui";
import EspecialForm, { type Plantilla } from "./EspecialForm";

export const metadata: Metadata = { title: "Ventas especiales" };

export default async function VentasEspecialesPage() {
  const [existencias, lugares, ventas] = await Promise.all([getExistencias(), getLugares(), getVentas({})]);
  const especiales = ventas.filter((v) => v.tipo === "especial");
  const r = resumir(especiales);
  const nombre = new Map(existencias.map((p) => [p.id, p.nombre]));

  // Las más recientes de cada nombre sirven de plantilla, con cantidades por unidad.
  const vistas = new Set<string>();
  const plantillas: Plantilla[] = [];
  for (const v of especiales) {
    if (v.estado !== "completada") continue;
    const n = v.cantidad_especial ?? 1;
    const firma = `${(v.nombre ?? "").toLowerCase()}|${v.total / n}`;
    if (vistas.has(firma) || plantillas.length >= 6) continue;
    vistas.add(firma);
    plantillas.push({
      id: v.id,
      nombre: v.nombre ?? "Venta especial",
      precio: v.total / n,
      items: v.items.map((i) => ({ producto_id: i.producto_id, cantidad: Math.max(1, Math.round(i.cantidad / n)) })),
      extras: v.extras.map((e) => ({ concepto: e.concepto, cantidad: Math.round((e.cantidad / n) * 100) / 100, costo: e.costo_unit })),
    });
  }

  return (
    <>
      <PageTop title="Ventas especiales" actions={<Link className="btn btn-light" href="/ventas">← Ventas</Link>} />
      <main className="content">
        <p className="muted" style={{ maxWidth: 760 }}>
          Para canastas, arreglos o combos: agrega los productos del inventario que lleva cada unidad (se descuentan de
          existencias) y los costos que no son inventario, como palangana, envoltorio, moña o papel. Todo se suma a las
          ventas, la ganancia y los reportes generales.
        </p>

        <div className="kpis">
          <Kpi highlight label="Vendido en ventas especiales" value={money(r.total)} note={`${r.especiales.unidades} unidades · ${r.ventas} ventas`} />
          <Kpi label="Costo total" value={money(r.costo)} note="productos + costos adicionales" />
          <Kpi label="Ganancia" value={money(r.ganancia)} note={r.total > 0 ? `margen ${percent(r.ganancia / r.total)}` : undefined} />
        </div>

        <EspecialForm
          productos={existencias.filter((p) => p.activo).map((p) => ({ id: p.id, nombre: p.nombre, costo: p.costo, precio: p.precio, existencia: p.existencia }))}
          lugares={lugares}
          plantillas={plantillas}
        />

        <section>
          <h2 style={{ marginBottom: 10 }}>Historial de ventas especiales</h2>
          <div className="table-wrap">
            <table>
              <thead><tr><th>#</th><th>Fecha</th><th>Venta</th><th>Contenido por unidad</th><th>Lugar</th><th className="num">Total</th><th className="num">Ganancia</th></tr></thead>
              <tbody>
                {especiales.length === 0 && <tr><td colSpan={7} className="muted">Todavía no hay ventas especiales.</td></tr>}
                {especiales.map((v) => {
                  const n = v.cantidad_especial ?? 1;
                  const contenido = [
                    ...v.items.map((i) => `${Math.round(i.cantidad / n)} × ${nombre.get(i.producto_id) ?? "#" + i.producto_id}`),
                    ...v.extras.map((e) => `${Math.round((e.cantidad / n) * 100) / 100} × ${e.concepto}`),
                  ].join(", ");
                  return (
                    <tr key={v.id} className={v.estado === "anulada" ? "dim" : ""}>
                      <td><Link href={`/ventas/${v.id}`}>{v.id}</Link></td>
                      <td style={{ whiteSpace: "nowrap" }}>{dateTime(v.fecha)}</td>
                      <td><b>★ {v.nombre}</b> × {num(n)}</td>
                      <td className="small">{contenido}</td>
                      <td>{v.lugar ?? <span className="muted">—</span>}</td>
                      <td className="num">{v.estado === "anulada" ? <><span className="pill pill-bad">Anulada</span> <s>{money(v.total)}</s></> : money(v.total)}</td>
                      <td className="num pos">{v.estado === "anulada" ? "—" : money(v.total - costoVenta(v))}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </>
  );
}
