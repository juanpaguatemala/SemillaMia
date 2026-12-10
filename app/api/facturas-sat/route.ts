import { cookies } from "next/headers";
import { getExistencias, getVentasPorIds } from "@/lib/db";
import { COLUMNAS_SAT, filasDeVenta } from "@/lib/facturas";
import { dayKey } from "@/lib/format";
import { SESSION_COOKIE, isValidSessionToken } from "@/lib/session";
import { xlsx, zip } from "@/lib/xlsx";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const ANCHOS = [14, 10, 10, 10, 34, 16, 12];

export async function GET(req: Request) {
  const jar = await cookies();
  if (!(await isValidSessionToken(jar.get(SESSION_COOKIE)?.value))) {
    return new Response("No autorizado", { status: 401 });
  }
  const url = new URL(req.url);
  const ids = (url.searchParams.get("ids") ?? "")
    .split(",")
    .map((x) => Math.trunc(Number(x)))
    .filter((x) => x > 0)
    .slice(0, 1000);
  const tipo = url.searchParams.get("tipo") === "FPEQ" ? "FPEQ" : "FACT";
  const porVenta = url.searchParams.get("modo") === "zip";
  if (ids.length === 0) return new Response("Selecciona al menos una venta.", { status: 400 });

  const [ventas, productos] = await Promise.all([getVentasPorIds(ids), getExistencias()]);
  const nombre = new Map(productos.map((p) => [p.id, p.nombre]));
  const validas = ventas.filter((v) => v.estado === "completada");
  if (validas.length === 0) return new Response("No hay ventas completadas en la selección.", { status: 400 });

  const hoy = dayKey();
  const headers = (name: string, type: string) => ({
    "Content-Type": type,
    "Content-Disposition": `attachment; filename="${name}"`,
    "Cache-Control": "no-store",
  });

  if (porVenta) {
    const files = validas.map((v) => ({
      name: `factura-venta-${v.id}.xlsx`,
      data: xlsx("formato_carga_masiva", [COLUMNAS_SAT, ...filasDeVenta(v, nombre, tipo)], ANCHOS),
    }));
    return new Response(new Uint8Array(zip(files)), { headers: headers(`facturas-semilla-mia-${hoy}.zip`, "application/zip") });
  }

  const rows = [COLUMNAS_SAT, ...validas.flatMap((v) => filasDeVenta(v, nombre, tipo))];
  return new Response(new Uint8Array(xlsx("formato_carga_masiva", rows, ANCHOS)), {
    headers: headers(
      `carga-masiva-sat-semilla-mia-${hoy}.xlsx`,
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ),
  });
}
