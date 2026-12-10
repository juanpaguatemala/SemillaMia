import "server-only";
import { db } from "@/lib/db";
import { estadoCheckout } from "@/lib/recurrente";

export type Cobro = {
  id: string;
  concepto: string;
  monto: number;
  cliente: string | null;
  telefono: string | null;
  nota: string | null;
  estado: "pendiente" | "pagado" | "fallido" | "cancelado";
  checkout_id: string | null;
  checkout_url: string | null;
  creado_en: string;
  pagado_en: string | null;
};

const toCobro = (r: Record<string, unknown>): Cobro => ({
  id: String(r.id),
  concepto: String(r.concepto),
  monto: Number(r.monto),
  cliente: (r.cliente as string) ?? null,
  telefono: (r.telefono as string) ?? null,
  nota: (r.nota as string) ?? null,
  estado: r.estado as Cobro["estado"],
  checkout_id: (r.checkout_id as string) ?? null,
  checkout_url: (r.checkout_url as string) ?? null,
  creado_en: String(r.creado_en),
  pagado_en: (r.pagado_en as string) ?? null,
});

export async function getCobros(limit = 100): Promise<Cobro[]> {
  const { data, error } = await db().from("cobros").select("*").order("creado_en", { ascending: false }).limit(limit);
  if (error) throw new Error(error.message);
  return (data ?? []).map(toCobro);
}

/** Marca un cobro como pagado (idempotente). */
async function marcarPagado(id: string, paymentId: string | null) {
  await db()
    .from("cobros")
    .update({ estado: "pagado", pagado_en: new Date().toISOString(), payment_id: paymentId })
    .eq("id", id)
    .in("estado", ["pendiente", "fallido"]);
}

/** Pregunta a Recurrente si un cobro pendiente ya se pagó. */
export async function conciliarCobro(id: string): Promise<Cobro | null> {
  const { data } = await db().from("cobros").select("*").eq("id", id).maybeSingle();
  if (!data) return null;
  const c = toCobro(data);
  if (c.estado === "pendiente" && c.checkout_id) {
    const remoto = await estadoCheckout(c.checkout_id).catch(() => null);
    if (remoto?.status === "paid") {
      await marcarPagado(c.id, remoto.paymentId);
      return { ...c, estado: "pagado", pagado_en: new Date().toISOString() };
    }
  }
  return c;
}
