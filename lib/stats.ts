import type { VentaConItems } from "@/lib/db";
import { dayKey } from "@/lib/format";

export type Resumen = {
  ventas: number;
  unidades: number;
  total: number;
  costo: number;
  ganancia: number;
  descuentos: number;
  porLugar: { name: string; value: number; unidades: number; ventas: number }[];
  porProducto: { id: number; unidades: number; total: number; costo: number }[];
  porDia: { key: string; total: number; ventas: number }[];
  porForma: { forma: string; total: number; ventas: number }[];
};

/** Suma las ventas completadas. Las anuladas no cuentan. */
export function resumir(ventas: VentaConItems[]): Resumen {
  const r: Resumen = {
    ventas: 0, unidades: 0, total: 0, costo: 0, ganancia: 0, descuentos: 0,
    porLugar: [], porProducto: [], porDia: [], porForma: [],
  };
  const lugar = new Map<string, { value: number; unidades: number; ventas: number }>();
  const prod = new Map<number, { unidades: number; total: number; costo: number }>();
  const dia = new Map<string, { total: number; ventas: number }>();
  const forma = new Map<string, { total: number; ventas: number }>();

  for (const v of ventas) {
    if (v.estado !== "completada") continue;
    const unidades = v.items.reduce((s, i) => s + i.cantidad, 0);
    const costo = v.items.reduce((s, i) => s + i.cantidad * i.costo_unit, 0);
    r.ventas += 1;
    r.unidades += unidades;
    r.total += v.total;
    r.costo += costo;
    r.descuentos += v.descuento;

    const l = v.lugar?.trim() || "Sin lugar";
    const lg = lugar.get(l) ?? { value: 0, unidades: 0, ventas: 0 };
    lg.value += v.total; lg.unidades += unidades; lg.ventas += 1;
    lugar.set(l, lg);

    // El descuento se reparte entre los productos según lo que pesa cada uno en la venta.
    const factor = v.subtotal > 0 ? v.total / v.subtotal : 1;
    for (const i of v.items) {
      const p = prod.get(i.producto_id) ?? { unidades: 0, total: 0, costo: 0 };
      p.unidades += i.cantidad;
      p.total += i.cantidad * i.precio_unit * factor;
      p.costo += i.cantidad * i.costo_unit;
      prod.set(i.producto_id, p);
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
  r.porProducto = [...prod.entries()].map(([id, x]) => ({ id, ...x })).sort((a, b) => b.unidades - a.unidades || b.total - a.total);
  r.porDia = [...dia.entries()].map(([key, x]) => ({ key, ...x })).sort((a, b) => (a.key < b.key ? 1 : -1));
  r.porForma = [...forma.entries()].map(([f, x]) => ({ forma: f, ...x })).sort((a, b) => b.total - a.total);
  return r;
}
