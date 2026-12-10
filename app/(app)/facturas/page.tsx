import type { Metadata } from "next";
import { getExistencias, getVentas } from "@/lib/db";
import { addDays, dateTime, dayKey, isDayKey, startOfDay, startOfNextDay } from "@/lib/format";
import { PageTop } from "@/components/ui";
import Facturador from "./Facturador";

export const metadata: Metadata = { title: "Generar facturas" };

type SP = { desde?: string; hasta?: string; estado?: string };

export default async function FacturasPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const hoy = dayKey();
  const desde = isDayKey(sp.desde) ? sp.desde : addDays(hoy, -29);
  const hasta = isDayKey(sp.hasta) ? sp.hasta : hoy;
  const estado = sp.estado === "facturadas" || sp.estado === "todas" ? sp.estado : "pendientes";

  const [ventas, productos] = await Promise.all([
    getVentas({ desde: startOfDay(desde), hasta: startOfNextDay(hasta) }),
    getExistencias(),
  ]);
  const nombre = new Map(productos.map((p) => [p.id, p.nombre]));
  const filas = ventas
    .filter((v) => v.estado === "completada")
    .filter((v) => (estado === "pendientes" ? !v.facturada_en : estado === "facturadas" ? !!v.facturada_en : true))
    .reverse()
    .map((v) => ({
      id: v.id,
      fecha: dateTime(v.fecha),
      lugar: v.lugar ?? "",
      nit: v.nit,
      total: v.total,
      productos: v.items.map((i) => `${i.cantidad} × ${nombre.get(i.producto_id) ?? "#" + i.producto_id}`).join(", "),
      facturada: v.facturada_en ? dateTime(v.facturada_en) : null,
    }));

  return (
    <>
      <PageTop title="Generar facturas" />
      <main className="content">
        <form className="card toolbar" method="get">
          <label>Desde<input type="date" name="desde" defaultValue={desde} /></label>
          <label>Hasta<input type="date" name="hasta" defaultValue={hasta} /></label>
          <label>Mostrar
            <select name="estado" defaultValue={estado}>
              <option value="pendientes">Sin facturar</option>
              <option value="facturadas">Ya facturadas</option>
              <option value="todas">Todas</option>
            </select>
          </label>
          <button className="btn btn-dark" type="submit">Ver</button>
        </form>
        <p className="muted small">
          Selecciona las ventas, revisa el NIT de cada una y descarga el archivo con el formato de carga masiva de la SAT
          (IdReceptor, B/S, TipoDTE, Cantidad, Descripción, Precio unitario, Descuento). Súbelo en la Agencia Virtual y, ya
          certificadas, márcalas como facturadas para que no se repitan.
        </p>
        <Facturador filas={filas} />
      </main>
    </>
  );
}
