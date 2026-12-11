import { cookies } from "next/headers";
import { getExistencias, getVentas } from "@/lib/db";
import { addDays, dayKey, isDayKey, startOfDay, startOfNextDay, TZ } from "@/lib/format";
import { SESSION_COOKIE, isValidSessionToken } from "@/lib/session";
import { costoVenta } from "@/lib/stats";

export const dynamic = "force-dynamic";

const cell = (v: unknown) => {
  let s = v == null ? "" : String(v);
  if (/^[=+\-@]/.test(s)) s = "'" + s; // evita fórmulas al abrir en Excel
  return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export async function GET(req: Request) {
  const jar = await cookies();
  if (!(await isValidSessionToken(jar.get(SESSION_COOKIE)?.value))) {
    return new Response("No autorizado", { status: 401 });
  }
  const url = new URL(req.url);
  const hoy = dayKey();
  const desde = isDayKey(url.searchParams.get("desde")) ? url.searchParams.get("desde")! : addDays(hoy, -29);
  const hasta = isDayKey(url.searchParams.get("hasta")) ? url.searchParams.get("hasta")! : hoy;
  const lugar = url.searchParams.get("lugar");
  const forma = url.searchParams.get("forma");

  const [ventas, productos] = await Promise.all([
    getVentas({ desde: startOfDay(desde), hasta: startOfNextDay(hasta) }),
    getExistencias(),
  ]);
  const nombre = new Map(productos.map((p) => [p.id, p.nombre]));
  const fmt = new Intl.DateTimeFormat("sv-SE", { timeZone: TZ, dateStyle: "short", timeStyle: "short" });

  const rows = [["Venta", "Fecha", "Estado", "Lugar", "Forma de pago", "Producto", "Cantidad", "Precio unitario", "Costo unitario", "Descuento de la venta", "Total de la venta"]];
  for (const v of [...ventas].reverse()) {
    if (lugar && (v.lugar ?? "") !== lugar) continue;
    if (forma && v.forma_pago !== forma) continue;
    if (v.tipo === "especial") {
      const n = v.cantidad_especial ?? 1;
      rows.push([
        String(v.id), fmt.format(new Date(v.fecha)), v.estado, v.lugar ?? "", v.forma_pago,
        `★ ${v.nombre ?? "Venta especial"}`, String(n),
        (v.total / n).toFixed(2), (costoVenta(v) / n).toFixed(2), "0.00", v.total.toFixed(2),
      ]);
      continue;
    }
    v.items.forEach((i, k) => {
      rows.push([
        String(v.id), fmt.format(new Date(v.fecha)), v.estado, v.lugar ?? "", v.forma_pago,
        nombre.get(i.producto_id) ?? String(i.producto_id), String(i.cantidad),
        i.precio_unit.toFixed(2), i.costo_unit.toFixed(2),
        k === 0 ? v.descuento.toFixed(2) : "", k === 0 ? v.total.toFixed(2) : "",
      ]);
    });
  }
  const body = "﻿" + rows.map((r) => r.map(cell).join(",")).join("\r\n");
  return new Response(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="ventas-semilla-mia-${desde}-a-${hasta}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
