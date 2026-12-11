"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { parseAmount } from "@/lib/format";
import { normalizarNit } from "@/lib/facturas";
import { crearCheckout, recurrenteConfigurado } from "@/lib/recurrente";
import { conciliarCobro } from "@/lib/cobros";
import {
  SESSION_COOKIE,
  SESSION_DAYS,
  createSessionToken,
  isValidSessionToken,
  passwordMatches,
} from "@/lib/session";

export type FormState = { error?: string; ok?: string } | null;

async function requireSession() {
  const jar = await cookies();
  if (!(await isValidSessionToken(jar.get(SESSION_COOKIE)?.value))) {
    redirect("/login");
  }
}

const text = (v: FormDataEntryValue | null, max = 200) => {
  const s = String(v ?? "").trim().replace(/\s+/g, " ");
  return s === "" ? null : s.slice(0, max);
};

const wholeNumber = (v: FormDataEntryValue | null) => {
  const s = String(v ?? "").trim();
  if (!/^-?\d+$/.test(s)) return null;
  return Number(s);
};

function safeNext(v: FormDataEntryValue | null) {
  const s = String(v ?? "");
  return s.startsWith("/") && !s.startsWith("//") && !s.startsWith("/login") ? s : "/";
}

function refreshAll() {
  revalidatePath("/", "layout");
}

// ───────────── Sesión ─────────────

export async function login(_prev: FormState, form: FormData): Promise<FormState> {
  const password = String(form.get("password") ?? "");
  if (!password) return { error: "Escribe la contraseña." };
  let ok = false;
  try {
    ok = await passwordMatches(password);
  } catch (e) {
    return { error: (e as Error).message };
  }
  if (!ok) {
    await new Promise((r) => setTimeout(r, 600));
    return { error: "Contraseña incorrecta." };
  }
  const jar = await cookies();
  jar.set(SESSION_COOKIE, await createSessionToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
  redirect(safeNext(form.get("next")));
}

export async function logout() {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
  redirect("/login");
}

// ───────────── Ventas ─────────────

export type VentaInput = {
  items: { producto_id: number; cantidad: number }[];
  lugar: string;
  forma_pago: "efectivo" | "transferencia" | "tarjeta";
  descuento: number;
  recibido: number | null;
  nota: string;
  nit?: string;
};

export type VentaResult =
  | { ok: true; id: number; total: number; vuelto: number | null }
  | { ok: false; error: string };

export async function registrarVenta(input: VentaInput): Promise<VentaResult> {
  await requireSession();
  const items = (input.items ?? [])
    .map((i) => ({ producto_id: Math.trunc(Number(i.producto_id)), cantidad: Math.trunc(Number(i.cantidad)) }))
    .filter((i) => i.producto_id > 0 && i.cantidad > 0);
  if (items.length === 0) return { ok: false, error: "Agrega al menos un producto." };
  if (!["efectivo", "transferencia", "tarjeta"].includes(input.forma_pago)) {
    return { ok: false, error: "Elige la forma de pago." };
  }
  const nit = normalizarNit(input.nit);
  if (!nit) return { ok: false, error: "El NIT no es válido. Escribe solo números (con K al final si la tiene) o CF." };
  const descuento = Math.max(0, Number(input.descuento) || 0);
  const recibido = input.forma_pago === "efectivo" && input.recibido != null ? Number(input.recibido) : null;

  const { data, error } = await db().rpc("registrar_venta", {
    p: {
      items,
      lugar: (input.lugar ?? "").trim().slice(0, 80),
      forma_pago: input.forma_pago,
      descuento,
      recibido,
      nota: (input.nota ?? "").trim().slice(0, 300),
      nit,
    },
  });
  if (error) return { ok: false, error: error.message };

  const id = Number(data);
  const { data: v } = await db().from("ventas").select("total, recibido").eq("id", id).single();
  const total = Number(v?.total ?? 0);
  refreshAll();
  return {
    ok: true,
    id,
    total,
    vuelto: v?.recibido != null ? Math.round((Number(v.recibido) - total) * 100) / 100 : null,
  };
}

export async function anularVenta(_prev: FormState, form: FormData): Promise<FormState> {
  await requireSession();
  const id = wholeNumber(form.get("id"));
  if (!id) return { error: "Venta no válida." };
  const { error } = await db().rpc("anular_venta", { p_id: id, p_motivo: text(form.get("motivo"), 200) });
  if (error) return { error: error.message };
  refreshAll();
  return { ok: "Venta anulada. Sus productos regresaron a existencias." };
}

// ───────────── Cortes de caja ─────────────

export async function abrirCorte(_prev: FormState, form: FormData): Promise<FormState> {
  await requireSession();
  const fondo = parseAmount(form.get("fondo")) ?? 0;
  if (fondo < 0) return { error: "El fondo no puede ser negativo." };
  const { error } = await db().from("cortes").insert({ fondo_inicial: fondo, nota: text(form.get("nota")) });
  if (error) {
    return { error: error.code === "23505" ? "Ya hay una caja abierta. Ciérrala antes de abrir otra." : error.message };
  }
  refreshAll();
  return { ok: "Caja abierta. Las ventas en efectivo se suman a esta caja." };
}

export async function cerrarCorte(_prev: FormState, form: FormData): Promise<FormState> {
  await requireSession();
  const id = wholeNumber(form.get("id"));
  const contado = parseAmount(form.get("contado"));
  if (!id) return { error: "Caja no válida." };
  if (contado == null || contado < 0) return { error: "Escribe cuánto efectivo contaste." };
  const { data, error } = await db()
    .from("cortes")
    .update({ cerrado_en: new Date().toISOString(), efectivo_contado: contado, nota: text(form.get("nota")) })
    .eq("id", id)
    .is("cerrado_en", null)
    .select("id");
  if (error) return { error: error.message };
  if (!data?.length) return { error: "Esa caja ya estaba cerrada." };
  refreshAll();
  return { ok: "Caja cerrada." };
}

// ───────────── Productos ─────────────

export async function guardarProducto(_prev: FormState, form: FormData): Promise<FormState> {
  await requireSession();
  const id = wholeNumber(form.get("id"));
  const nombre = text(form.get("nombre"), 80);
  const costo = parseAmount(form.get("costo"));
  const precio = parseAmount(form.get("precio"));
  const minimo = wholeNumber(form.get("stock_minimo"));
  const activo = form.get("activo") === "on";
  if (!nombre) return { error: "Escribe el nombre del producto." };
  if (costo == null || costo < 0) return { error: "Escribe el costo (puede ser 0)." };
  if (precio == null || precio <= 0) return { error: "Escribe el precio de venta." };
  if (minimo == null || minimo < 0) return { error: "El stock mínimo debe ser un número entero." };

  const row = { nombre, costo, precio, stock_minimo: minimo, activo };
  if (id) {
    const { error } = await db().from("productos").update(row).eq("id", id);
    if (error) return { error: error.code === "23505" ? "Ya existe un producto con ese nombre." : error.message };
    refreshAll();
    return { ok: "Cambios guardados." };
  }

  const inicial = wholeNumber(form.get("inicial")) ?? 0;
  if (inicial < 0) return { error: "La cantidad inicial no puede ser negativa." };
  const { data, error } = await db().from("productos").insert(row).select("id").single();
  if (error) return { error: error.code === "23505" ? "Ya existe un producto con ese nombre." : error.message };
  if (inicial > 0) {
    const r = await db().from("movimientos").insert({
      producto_id: data.id,
      tipo: "inicial",
      cantidad: inicial,
      costo_unit: costo,
      nota: "Existencia inicial",
    });
    if (r.error) return { error: r.error.message };
  }
  refreshAll();
  redirect("/productos");
}

// ───────────── Inventario ─────────────

export async function registrarCompra(_prev: FormState, form: FormData): Promise<FormState> {
  await requireSession();
  const productoId = wholeNumber(form.get("producto_id"));
  const cantidad = wholeNumber(form.get("cantidad"));
  const costo = parseAmount(form.get("costo"));
  if (!productoId) return { error: "Elige el producto." };
  if (!cantidad || cantidad <= 0) return { error: "La cantidad debe ser un número entero mayor que 0." };
  if (costo == null || costo < 0) return { error: "Escribe el costo por unidad." };

  const { error } = await db().from("movimientos").insert({
    producto_id: productoId,
    tipo: "compra",
    cantidad,
    costo_unit: costo,
    nota: text(form.get("nota")),
  });
  if (error) return { error: error.message };
  if (form.get("actualizar_costo") === "on") {
    await db().from("productos").update({ costo }).eq("id", productoId);
  }
  refreshAll();
  return { ok: `Compra registrada: +${cantidad} unidades.` };
}

export async function registrarAjuste(_prev: FormState, form: FormData): Promise<FormState> {
  await requireSession();
  const productoId = wholeNumber(form.get("producto_id"));
  const cantidad = wholeNumber(form.get("cantidad"));
  const motivo = text(form.get("nota"));
  if (!productoId) return { error: "Elige el producto." };
  if (!cantidad) return { error: "Escribe cuántas unidades sumar (+) o restar (−)." };
  if (!motivo) return { error: "Escribe el motivo del ajuste (merma, regalo, conteo…)." };

  if (cantidad < 0) {
    const { data } = await db().from("v_existencias").select("existencia, nombre").eq("id", productoId).single();
    if (data && Number(data.existencia) + cantidad < 0) {
      return { error: `Solo quedan ${data.existencia} de ${data.nombre}.` };
    }
  }
  const { error } = await db().from("movimientos").insert({
    producto_id: productoId,
    tipo: "ajuste",
    cantidad,
    nota: motivo,
  });
  if (error) return { error: error.message };
  refreshAll();
  return { ok: `Ajuste registrado: ${cantidad > 0 ? "+" : ""}${cantidad} unidades.` };
}

// ───────────── Facturas ─────────────

export async function guardarNit(id: number, valor: string): Promise<{ ok: boolean; nit?: string; error?: string }> {
  await requireSession();
  const nit = normalizarNit(valor);
  if (!nit) return { ok: false, error: "NIT no válido: solo números (con K al final si la tiene) o CF." };
  const { error } = await db().from("ventas").update({ nit }).eq("id", Math.trunc(id));
  if (error) return { ok: false, error: error.message };
  revalidatePath("/facturas");
  return { ok: true, nit };
}

export async function marcarFacturadas(ids: number[], facturadas: boolean): Promise<{ ok: boolean; error?: string }> {
  await requireSession();
  const limpios = ids.map((i) => Math.trunc(Number(i))).filter((i) => i > 0).slice(0, 1000);
  if (limpios.length === 0) return { ok: false, error: "Selecciona al menos una venta." };
  const { error } = await db()
    .from("ventas")
    .update({ facturada_en: facturadas ? new Date().toISOString() : null })
    .in("id", limpios);
  if (error) return { ok: false, error: error.message };
  refreshAll();
  return { ok: true };
}

// ───────────── POS: links de pago de Recurrente ─────────────

export type PosState = {
  ok: boolean;
  message: string;
  link?: { id: string; url: string; concepto: string; monto: number; cliente: string | null; telefono: string | null };
} | null;

async function siteUrl() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "semillamia.vercel.app";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

export async function crearCobro(_prev: PosState, form: FormData): Promise<PosState> {
  await requireSession();
  const concepto = text(form.get("concepto"), 120);
  const monto = parseAmount(form.get("monto"));
  const cliente = text(form.get("cliente"), 120);
  const telefono = String(form.get("telefono") ?? "").replace(/[^\d+]/g, "").slice(0, 20) || null;
  const nota = text(form.get("nota"), 500);

  if (!concepto) return { ok: false, message: "Escribe el concepto del cobro." };
  if (monto == null || monto < 5) return { ok: false, message: "El monto debe ser de al menos Q5.00 (mínimo de Recurrente)." };
  if (monto > 100000) return { ok: false, message: "El monto es demasiado alto. Revisa la cantidad." };
  if (!recurrenteConfigurado()) return { ok: false, message: "Falta configurar la llave de Recurrente (RECURRENTE_SECRET_KEY) en Vercel." };

  const { data: row, error } = await db()
    .from("cobros")
    .insert({ concepto, monto, cliente, telefono, nota })
    .select("id")
    .single();
  if (error || !row) return { ok: false, message: `No se pudo guardar el cobro: ${error?.message ?? "error desconocido"}` };

  const site = await siteUrl();
  try {
    const checkout = await crearCheckout({
      nombre: `Semilla Mía · ${concepto}`,
      centavos: Math.round(monto * 100),
      successUrl: `${site}/pago/gracias?cobro=${row.id}`,
      cancelUrl: `${site}/pago/cancelado`,
      metadata: { cobro_id: String(row.id), negocio: "semillamia" },
    });
    await db().from("cobros").update({ checkout_id: checkout.id || null, checkout_url: checkout.url }).eq("id", row.id);
    revalidatePath("/pos");
    return {
      ok: true,
      message: "Link de cobro creado.",
      link: { id: String(row.id), url: checkout.url, concepto, monto, cliente, telefono },
    };
  } catch (e) {
    await db().from("cobros").update({ estado: "fallido" }).eq("id", row.id);
    return { ok: false, message: `Recurrente no generó el link: ${e instanceof Error ? e.message : "error"}` };
  }
}

export async function cancelarCobro(id: string) {
  await requireSession();
  await db().from("cobros").update({ estado: "cancelado" }).eq("id", id).eq("estado", "pendiente");
  revalidatePath("/pos");
}

export async function verificarCobro(id: string) {
  await requireSession();
  await conciliarCobro(id);
  revalidatePath("/pos");
}

// ───────────── Ventas especiales (canastas) ─────────────

export type EspecialInput = {
  nombre: string;
  cantidad: number;
  precio: number;
  items: { producto_id: number; cantidad: number }[];
  extras: { concepto: string; cantidad: number; costo: number }[];
  lugar: string;
  forma_pago: "efectivo" | "transferencia" | "tarjeta";
  recibido: number | null;
  nota: string;
  nit?: string;
};

export async function registrarVentaEspecial(input: EspecialInput): Promise<VentaResult> {
  await requireSession();
  const nombre = (input.nombre ?? "").trim().slice(0, 80);
  if (!nombre) return { ok: false, error: "Escribe el nombre, por ejemplo «Canasta navideña»." };
  const cantidad = Math.trunc(Number(input.cantidad));
  if (!(cantidad >= 1 && cantidad <= 1000)) return { ok: false, error: "La cantidad debe ser entre 1 y 1000." };
  const precio = Math.round(Number(input.precio) * 100) / 100;
  if (!(precio > 0)) return { ok: false, error: "Escribe el precio de venta por unidad." };
  if (!["efectivo", "transferencia", "tarjeta"].includes(input.forma_pago)) return { ok: false, error: "Elige la forma de pago." };
  const nit = normalizarNit(input.nit);
  if (!nit) return { ok: false, error: "El NIT no es válido. Escribe solo números (con K al final si la tiene) o CF." };

  const items = (input.items ?? [])
    .map((i) => ({ producto_id: Math.trunc(Number(i.producto_id)), cantidad: Math.trunc(Number(i.cantidad)) }))
    .filter((i) => i.producto_id > 0 && i.cantidad > 0);
  const extras = (input.extras ?? [])
    .map((e) => ({
      concepto: String(e.concepto ?? "").trim().slice(0, 80),
      cantidad: Math.round(Number(e.cantidad) * 100) / 100,
      costo: Math.round(Number(e.costo) * 100) / 100,
    }))
    .filter((e) => e.concepto !== "" || e.costo > 0);
  if (extras.some((e) => !e.concepto || !(e.cantidad > 0) || !(e.costo >= 0))) {
    return { ok: false, error: "Cada costo adicional necesita concepto, cantidad y costo." };
  }
  if (items.length === 0 && extras.length === 0) return { ok: false, error: "Agrega al menos un producto o un costo." };

  const recibido = input.forma_pago === "efectivo" && input.recibido != null ? Number(input.recibido) : null;
  const { data, error } = await db().rpc("registrar_venta_especial", {
    p: {
      nombre, cantidad, precio, items, extras, nit, recibido,
      lugar: (input.lugar ?? "").trim().slice(0, 80),
      forma_pago: input.forma_pago,
      nota: (input.nota ?? "").trim().slice(0, 300),
    },
  });
  if (error) return { ok: false, error: error.message };
  const id = Number(data);
  const total = Math.round(precio * cantidad * 100) / 100;
  refreshAll();
  return { ok: true, id, total, vuelto: recibido != null ? Math.round((recibido - total) * 100) / 100 : null };
}
