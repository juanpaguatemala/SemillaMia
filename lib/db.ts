import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;

/** Cliente de Supabase con la llave service_role. Solo se usa en el servidor. */
export function db() {
  if (client) return client;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error("Faltan SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en las variables de entorno.");
  }
  client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
  });
  return client;
}

export type Producto = {
  id: number;
  nombre: string;
  costo: number;
  precio: number;
  stock_minimo: number;
  activo: boolean;
};

export type Existencia = Producto & {
  existencia: number;
  ingresado: number;
  invertido: number;
};

export type Venta = {
  id: number;
  fecha: string;
  lugar: string | null;
  forma_pago: string;
  subtotal: number;
  descuento: number;
  total: number;
  recibido: number | null;
  estado: "completada" | "anulada";
  corte_id: number | null;
  nota: string | null;
  nit: string;
  facturada_en: string | null;
  tipo: "normal" | "especial";
  nombre: string | null;
  cantidad_especial: number | null;
};

export type CostoExtra = { concepto: string; cantidad: number; costo_unit: number };

export type VentaItem = {
  id: number;
  venta_id: number;
  producto_id: number;
  cantidad: number;
  precio_unit: number;
  costo_unit: number;
};

export type Corte = {
  id: number;
  abierto_en: string;
  cerrado_en: string | null;
  fondo_inicial: number;
  efectivo_contado: number | null;
  nota: string | null;
};

export type Movimiento = {
  id: number;
  fecha: string;
  producto_id: number;
  tipo: "inicial" | "compra" | "venta" | "anulacion" | "ajuste";
  cantidad: number;
  costo_unit: number | null;
  venta_id: number | null;
  nota: string | null;
};

const n = (v: unknown) => (v == null ? 0 : Number(v));

function check<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data as T;
}

/** Trae todas las filas de una consulta, de 1000 en 1000 (el tope de Supabase). */
async function all<T>(
  build: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>,
) {
  const out: T[] = [];
  for (let from = 0; ; from += 1000) {
    const rows = check(await build(from, from + 999)) ?? [];
    out.push(...rows);
    if (rows.length < 1000) return out;
  }
}

export async function getExistencias(): Promise<Existencia[]> {
  const rows = check(await db().from("v_existencias").select("*").order("nombre"));
  return (rows ?? []).map((r: Record<string, unknown>) => ({
    id: n(r.id),
    nombre: String(r.nombre),
    costo: n(r.costo),
    precio: n(r.precio),
    stock_minimo: n(r.stock_minimo),
    activo: Boolean(r.activo),
    existencia: n(r.existencia),
    ingresado: n(r.ingresado),
    invertido: n(r.invertido),
  }));
}

export async function getProducto(id: number): Promise<Producto | null> {
  const r = check(await db().from("productos").select("*").eq("id", id).maybeSingle()) as Record<
    string,
    unknown
  > | null;
  if (!r) return null;
  return {
    id: n(r.id),
    nombre: String(r.nombre),
    costo: n(r.costo),
    precio: n(r.precio),
    stock_minimo: n(r.stock_minimo),
    activo: Boolean(r.activo),
  };
}

const toVenta = (r: Record<string, unknown>): Venta => ({
  id: n(r.id),
  fecha: String(r.fecha),
  lugar: (r.lugar as string) ?? null,
  forma_pago: String(r.forma_pago),
  subtotal: n(r.subtotal),
  descuento: n(r.descuento),
  total: n(r.total),
  recibido: r.recibido == null ? null : n(r.recibido),
  estado: r.estado as Venta["estado"],
  corte_id: r.corte_id == null ? null : n(r.corte_id),
  nota: (r.nota as string) ?? null,
  nit: (r.nit as string) || "CF",
  facturada_en: (r.facturada_en as string) ?? null,
  tipo: r.tipo === "especial" ? "especial" : "normal",
  nombre: (r.nombre as string) ?? null,
  cantidad_especial: r.cantidad_especial == null ? null : n(r.cantidad_especial),
});

const toExtras = (r: Record<string, unknown>): CostoExtra[] =>
  ((r.venta_costos as Record<string, unknown>[]) ?? []).map((c) => ({
    concepto: String(c.concepto),
    cantidad: n(c.cantidad),
    costo_unit: n(c.costo_unit),
  }));

const toItem = (r: Record<string, unknown>): VentaItem => ({
  id: n(r.id),
  venta_id: n(r.venta_id),
  producto_id: n(r.producto_id),
  cantidad: n(r.cantidad),
  precio_unit: n(r.precio_unit),
  costo_unit: n(r.costo_unit),
});

export type VentaConItems = Venta & { items: VentaItem[]; extras: CostoExtra[] };

/** Ventas entre dos instantes (desde incluido, hasta excluido), con sus productos. */
export async function getVentas(opts: {
  desde?: Date;
  hasta?: Date;
  corteId?: number;
}): Promise<VentaConItems[]> {
  const rows = await all<Record<string, unknown>>((from, to) => {
    let q = db().from("ventas").select("*, venta_items(*), venta_costos(*)").order("fecha", { ascending: false }).order("id", { ascending: false });
    if (opts.desde) q = q.gte("fecha", opts.desde.toISOString());
    if (opts.hasta) q = q.lt("fecha", opts.hasta.toISOString());
    if (opts.corteId) q = q.eq("corte_id", opts.corteId);
    return q.range(from, to);
  });
  return rows.map((r) => ({
    ...toVenta(r),
    items: ((r.venta_items as Record<string, unknown>[]) ?? []).map(toItem),
    extras: toExtras(r),
  }));
}

export async function getVenta(id: number): Promise<VentaConItems | null> {
  const r = check(
    await db().from("ventas").select("*, venta_items(*), venta_costos(*)").eq("id", id).maybeSingle(),
  ) as Record<string, unknown> | null;
  if (!r) return null;
  return { ...toVenta(r), items: ((r.venta_items as Record<string, unknown>[]) ?? []).map(toItem), extras: toExtras(r) };
}

export async function getLugares(): Promise<string[]> {
  const rows = await all<{ lugar: string | null }>((from, to) =>
    db().from("ventas").select("lugar").not("lugar", "is", null).range(from, to),
  );
  const count = new Map<string, number>();
  for (const r of rows) if (r.lugar) count.set(r.lugar, (count.get(r.lugar) ?? 0) + 1);
  return [...count.entries()].sort((a, b) => b[1] - a[1]).map(([l]) => l);
}

const toCorte = (r: Record<string, unknown>): Corte => ({
  id: n(r.id),
  abierto_en: String(r.abierto_en),
  cerrado_en: (r.cerrado_en as string) ?? null,
  fondo_inicial: n(r.fondo_inicial),
  efectivo_contado: r.efectivo_contado == null ? null : n(r.efectivo_contado),
  nota: (r.nota as string) ?? null,
});

export async function getCortes(): Promise<Corte[]> {
  const rows = check(await db().from("cortes").select("*").order("abierto_en", { ascending: false }).limit(200));
  return (rows ?? []).map(toCorte);
}

export async function getCorteAbierto(): Promise<Corte | null> {
  const r = check(await db().from("cortes").select("*").is("cerrado_en", null).maybeSingle()) as Record<
    string,
    unknown
  > | null;
  return r ? toCorte(r) : null;
}

export async function getCorte(id: number): Promise<Corte | null> {
  const r = check(await db().from("cortes").select("*").eq("id", id).maybeSingle()) as Record<
    string,
    unknown
  > | null;
  return r ? toCorte(r) : null;
}

/** Totales de las ventas completadas de cada corte. */
export async function getTotalesPorCorte(ids: number[]) {
  const out = new Map<number, { ventas: number; total: number; efectivo: number }>();
  if (ids.length === 0) return out;
  const rows = await all<Record<string, unknown>>((from, to) =>
    db().from("ventas").select("corte_id, forma_pago, total").in("corte_id", ids).eq("estado", "completada").range(from, to),
  );
  for (const r of rows) {
    const id = n(r.corte_id);
    const t = out.get(id) ?? { ventas: 0, total: 0, efectivo: 0 };
    t.ventas += 1;
    t.total += n(r.total);
    if (r.forma_pago === "efectivo") t.efectivo += n(r.total);
    out.set(id, t);
  }
  return out;
}

export async function getMovimientos(opts: { productoId?: number; limit?: number }): Promise<Movimiento[]> {
  let q = db().from("movimientos").select("*").order("fecha", { ascending: false }).order("id", { ascending: false });
  if (opts.productoId) q = q.eq("producto_id", opts.productoId);
  const rows = check(await q.limit(opts.limit ?? 300));
  return (rows ?? []).map((r: Record<string, unknown>) => ({
    id: n(r.id),
    fecha: String(r.fecha),
    producto_id: n(r.producto_id),
    tipo: r.tipo as Movimiento["tipo"],
    cantidad: n(r.cantidad),
    costo_unit: r.costo_unit == null ? null : n(r.costo_unit),
    venta_id: r.venta_id == null ? null : n(r.venta_id),
    nota: (r.nota as string) ?? null,
  }));
}

export async function getVentasPorIds(ids: number[]): Promise<VentaConItems[]> {
  if (ids.length === 0) return [];
  const rows = await all<Record<string, unknown>>((from, to) =>
    db().from("ventas").select("*, venta_items(*), venta_costos(*)").in("id", ids).order("fecha").order("id").range(from, to),
  );
  return rows.map((r) => ({
    ...toVenta(r),
    items: ((r.venta_items as Record<string, unknown>[]) ?? []).map(toItem),
    extras: toExtras(r),
  }));
}
