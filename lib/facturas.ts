import type { VentaConItems } from "@/lib/db";

// Reglas para armar el archivo de carga masiva de la SAT (FEL).

export const COLUMNAS_SAT = ["IdReceptor", "B/S", "TipoDTE", "Cantidad", "Descripcion", "PrecioUnitario", "Descuento"];

export const TIPOS_DTE = [
  { value: "FACT", label: "FACT · Factura" },
  { value: "FPEQ", label: "FPEQ · Factura de pequeño contribuyente" },
] as const;

/** Monto a partir del cual la SAT no acepta "CF" y pide NIT o CUI. */
export const TOPE_CF = 2500;

/** Deja el NIT como lo pide la SAT: "CF", o solo dígitos con K final opcional. Devuelve null si no es válido. */
export function normalizarNit(v: unknown): string | null {
  const s = String(v ?? "").toUpperCase().replace(/[\s\-.]/g, "");
  if (s === "" || s === "CF" || s === "C/F") return "CF";
  if (/^\d{1,12}K?$/.test(s) || /^\d{13}$/.test(s)) return s;
  return null;
}

/** Filas del archivo para una venta: una por producto, con el descuento repartido. */
export function filasDeVenta(
  v: VentaConItems,
  nombre: Map<number, string>,
  tipoDte: string,
): (string | number)[][] {
  const id = v.nit && v.nit !== "CF" && /^\d+$/.test(v.nit) ? Number(v.nit) : v.nit || "CF";
  if (v.tipo === "especial") {
    const n = v.cantidad_especial ?? 1;
    return [[id, "bien", tipoDte, n, v.nombre ?? "Venta especial", Math.round((v.total / n) * 100) / 100, 0]];
  }
  const brutos = v.items.map((i) => i.cantidad * i.precio_unit);
  const totalBruto = brutos.reduce((s, x) => s + x, 0);
  let restante = Math.round(v.descuento * 100);
  return v.items.map((i, k) => {
    let desc = 0;
    if (restante > 0 && totalBruto > 0) {
      desc = k === v.items.length - 1 ? restante : Math.round((v.descuento * brutos[k] * 100) / totalBruto);
      desc = Math.min(desc, restante);
      restante -= desc;
    }
    return [id, "bien", tipoDte, i.cantidad, nombre.get(i.producto_id) ?? `Producto ${i.producto_id}`, i.precio_unit, desc / 100];
  });
}
