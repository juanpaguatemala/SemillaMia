import { cookies } from "next/headers";
import { getExistencias, getVentas } from "@/lib/db";
import { dayKey, isDayKey, startOfDay, startOfNextDay } from "@/lib/format";
import { reportePdf } from "@/lib/reporte";
import { SESSION_COOKIE, isValidSessionToken } from "@/lib/session";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(req: Request) {
  const jar = await cookies();
  if (!(await isValidSessionToken(jar.get(SESSION_COOKIE)?.value))) {
    return new Response("No autorizado", { status: 401 });
  }
  const url = new URL(req.url);
  const desde = isDayKey(url.searchParams.get("desde")) ? url.searchParams.get("desde")! : null;
  const hasta = isDayKey(url.searchParams.get("hasta")) ? url.searchParams.get("hasta")! : dayKey();
  const [ventas, productos] = await Promise.all([
    getVentas(desde ? { desde: startOfDay(desde), hasta: startOfNextDay(hasta) } : { hasta: startOfNextDay(hasta) }),
    getExistencias(),
  ]);
  const pdf = reportePdf(ventas, productos, desde, hasta);
  const nombre = `reporte-semilla-mia-${desde ? `${desde}-a-${hasta}` : `hasta-${hasta}`}.pdf`;
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${url.searchParams.get("ver") ? "inline" : "attachment"}; filename="${nombre}"`,
      "Cache-Control": "no-store",
    },
  });
}
