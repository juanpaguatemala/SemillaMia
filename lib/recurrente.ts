import "server-only";

/** Integración con Recurrente (https://docs.recurrente.com). Montos en centavos de GTQ. */
const BASE = process.env.RECURRENTE_API_URL || "https://app.recurrente.com/api";

/** Basta la llave secreta (sk_…). La pública es opcional. */
export const recurrenteConfigurado = () => Boolean(process.env.RECURRENTE_SECRET_KEY);

function headers(): Record<string, string> {
  const h: Record<string, string> = {
    "Content-Type": "application/json",
    "X-SECRET-KEY": process.env.RECURRENTE_SECRET_KEY ?? "",
  };
  if (process.env.RECURRENTE_PUBLIC_KEY) h["X-PUBLIC-KEY"] = process.env.RECURRENTE_PUBLIC_KEY;
  return h;
}

export async function crearCheckout(input: {
  nombre: string;
  centavos: number;
  successUrl: string;
  cancelUrl: string;
  metadata?: Record<string, string>;
}): Promise<{ id: string; url: string }> {
  const res = await fetch(`${BASE}/checkouts`, {
    method: "POST",
    headers: headers(),
    cache: "no-store",
    body: JSON.stringify({
      items: [{ name: input.nombre, amount_in_cents: input.centavos, quantity: 1, currency: "GTQ" }],
      success_url: input.successUrl,
      cancel_url: input.cancelUrl,
      metadata: input.metadata,
    }),
  });
  const body = (await res.json().catch(() => ({}))) as { id?: string; checkout_url?: string; error?: string };
  if (!res.ok || !body.checkout_url) {
    throw new Error(`Recurrente respondió ${res.status}: ${body.error ?? "sin checkout_url"}`);
  }
  const id = body.id ?? body.checkout_url.match(/(ch_[a-z0-9]+)/i)?.[1] ?? "";
  return { id, url: body.checkout_url };
}

export async function estadoCheckout(id: string): Promise<{ status: string; paymentId: string | null } | null> {
  const res = await fetch(`${BASE}/checkouts/${encodeURIComponent(id)}`, { headers: headers(), cache: "no-store" });
  if (!res.ok) return null;
  const body = (await res.json()) as { status?: string; payment?: { id?: string } | null };
  return { status: body.status ?? "unknown", paymentId: body.payment?.id ?? null };
}
