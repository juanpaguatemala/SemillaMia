import type { VentaConItems } from "@/lib/db";
import { dayKey } from "@/lib/format";

export type FilaProducto = {
  /** Producto del inventario, o null para una venta especial (canasta). */
  id: number | null;
  /** Nombre de la venta especial; para productos se busca por id. */
  etiqueta: string | null;
  unidades: number;
  total: number;
  costo: number;
};

export type Resumen = {
  ventas: number;
  /** Bolsas que salieron del inventario (incluye las que van dentro de canastas). */
  unidades: number;
  total: number;
  costo: number;
  ganancia: number;
  descuentos: number;
  especiales: { ventas: number; unidades: number; total: number; costo: number };
  porLugar: { name: string; value: number; unidades: number; ventas: number }[];
  porProducto: FilaProducto[];
  porDia: { key: string; total: number; ventas: number }[];
  porForma: { forma: string; total: number; ventas: number }[];
};

/** Costo de los costos adicionales de una venta especial (palangana, moña…). */
export const costoExtras = (v: VentaConItems) => v.extras.reduce((s, e) => s + e.cantidad * e.costo_unit, 0);

/** Costo total de una venta: productos del inventario + costos adicionales. */
export const costoVenta = (v: VentaConItems) =>
  v.items.reduce((s, i) => s + i.cantidad * i.costo_unit, 0) + costoExtras(v);

/** Nombre a mostrar del producto de una fila del reporte. */
export const nombreFila = (p: FilaProducto, nombres: Map<number, string>) =>
  p.etiqueta ? `★ ${p.etiqueta}` : nombres.get(p.id ?? 0) ?? `#${p.id}`;

/** Texto corto de lo que se vendió: "2 × Ositos, 1 × Maní salado" o "★ Canasta navideña × 2". */
export function describirVenta(v: VentaConItems, nombres: Map<number, string>) {
  if (v.tipo === "especial") return `★ ${v.nombre ?? "Venta especial"} × ${v.cantidad_especial ?? 1}`;
  return v.items.map((i) => `${i.cantidad} × ${nombres.get(i.producto_id) ?? "#" + i.producto_id}`).join(", ");
}

/** Suma las ventas completadas. Las anuladas no cuentan. */
export function resumir(ventas: VentaConItems[]): Resumen {
  const r: Resumen = {
    ventas: 0, unidades: 0, total: 0, costo: 0, ganancia: 0, descuentos: 0,
    especiales: { ventas: 0, unidades: 0, total: 0, costo: 0 },
    porLugar: [], porProducto: [], porDia: [], porForma: [],
  };
  const lugar = new Map<string, { value: number; unidades: number; ventas: number }>();
  const prod = new Map<string, FilaProducto>();
  const dia = new Map<string, { total: number; ventas: number }>();
  const forma = new Map<string, { total: number; ventas: number }>();

  for (const v of ventas) {
    if (v.estado !== "completada") continue;
    const unidades = v.items.reduce((s, i) => s + i.cantidad, 0);
    const costo = costoVenta(v);
    r.ventas += 1;
    r.unidades += unidades;
    r.total += v.total;
    r.costo += costo;
    r.descuentos += v.descuento;

    const l = v.lugar?.trim() || "Sin lugar";
    const lg = lugar.get(l) ?? { value: 0, unidades: 0, ventas: 0 };
    lg.value += v.total; lg.unidades += unidades; lg.ventas += 1;
    lugar.set(l, lg);

    if (v.tipo === "especial") {
      // La canasta cuenta como su propia línea; sus productos ya salieron del inventario.
      const nombre = v.nombre?.trim() || "Venta especial";
      const key = `esp:${nombre.toLowerCase()}`;
      const p = prod.get(key) ?? { id: null, etiqueta: nombre, unidades: 0, total: 0, costo: 0 };
      p.unidades += v.cantidad_especial ?? 1;
      p.total += v.total;
      p.costo += costo;
      prod.set(key, p);
      r.especiales.ventas += 1;
      r.especiales.unidades += v.cantidad_especial ?? 1;
      r.especiales.total += v.total;
      r.especiales.costo += costo;
    } else {
      // El descuento se reparte entre los productos según lo que pesa cada uno en la venta.
      const factor = v.subtotal > 0 ? v.total / v.subtotal : 1;
      for (const i of v.items) {
        const key = `p:${i.producto_id}`;
        const p = prod.get(key) ?? { id: i.producto_id, etiqueta: null, unidades: 0, total: 0, costo: 0 };
        p.unidades += i.cantidad;
        p.total += i.cantidad * i.precio_unit * factor;
        p.costo += i.cantidad * i.costo_unit;
        prod.set(key, p);
      }
    }

    const k = dayKey(v.fecha);
    const d = dia.get(k) ?? { total: 0, ventas: 0 };
    d.total += v.total; d.ventas += 1;
    dia.set(k, d);

    const f = forma.get(v.forma_pago) ?? { total: 0, ventas: 0 };
    f.total += v.total; f.ventas += 1;
    forma.set(v.forma_pago, f);
  }
  r.ganancia = r.total - r.costo;
  r.porLugar = [...lugar.entries()].map(([name, x]) => ({ name, ...x })).sort((a, b) => b.value - a.value);
  r.porProducto = [...prod.values()].sort((a, b) => b.total - a.total || b.unidades - a.unidades);
  r.porDia = [...dia.entries()].map(([key, x]) => ({ key, ...x })).sort((a, b) => (a.key < b.key ? 1 : -1));
  r.porForma = [...forma.entries()].map(([f, x]) => ({ forma: f, ...x })).sort((a, b) => b.total - a.total);
  return r;
}
