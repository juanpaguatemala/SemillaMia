import "server-only";
import type { Existencia, VentaConItems } from "@/lib/db";
import { dateLong, dayLabel, formaPagoLabel, money, num, percent } from "@/lib/format";
import { LOGO_JPG } from "@/lib/logo-jpg";
import { Pdf } from "@/lib/pdf";
import { nombreFila, resumir } from "@/lib/stats";

const VERDE: [number, number, number] = [47, 93, 28];
const HOJA: [number, number, number] = [121, 181, 31];
const SUAVE: [number, number, number] = [238, 246, 224];
const GRIS: [number, number, number] = [107, 111, 99];
const CAFE: [number, number, number] = [122, 61, 18];
const BLANCO: [number, number, number] = [255, 255, 255];
const FONDO: [number, number, number] = [250, 248, 243];

export function periodoTexto(desde: string | null, hasta: string) {
  return desde ? (desde === hasta ? dayLabel(desde) : `Del ${dayLabel(desde)} al ${dayLabel(hasta)}`) : `Desde el inicio hasta el ${dayLabel(hasta)}`;
}

/** Resumen en texto para mandar por WhatsApp. */
export function resumenWhatsapp(ventas: VentaConItems[], productos: Existencia[], desde: string | null, hasta: string) {
  const r = resumir(ventas);
  const nombre = new Map(productos.map((p) => [p.id, p.nombre]));
  const margen = r.total > 0 ? r.ganancia / r.total : 0;
  const lineas = [
    `*Semilla Mía · Reporte de ventas*`,
    periodoTexto(desde, hasta),
    ``,
    `💰 Ventas: *${money(r.total)}* (${r.ventas} ventas, ${num(r.unidades)} unidades)`,
    `📈 Ganancia bruta: *${money(r.ganancia)}* (margen ${percent(margen)})`,
    `🧾 Costo de lo vendido: ${money(r.costo)}`,
  ];
  if (r.especiales.ventas > 0) lineas.push(`🎁 Ventas especiales: ${money(r.especiales.total)} (${r.especiales.unidades} unidades)`);
  if (r.porLugar.length) {
    lineas.push(``, `*Por lugar*`);
    r.porLugar.slice(0, 5).forEach((l) => lineas.push(`• ${l.name}: ${money(l.value)}`));
  }
  if (r.porProducto.length) {
    lineas.push(``, `*Lo más vendido*`);
    r.porProducto.slice(0, 5).forEach((p) => lineas.push(`• ${nombreFila(p, nombre)}: ${num(p.unidades)} u. · ${money(p.total)}`));
  }
  return lineas.join("\n");
}

type Col = { title: string; width: number; align?: "left" | "right" };

/** PDF del reporte con resumen, lugares, formas de pago, productos y días. */
export function reportePdf(ventas: VentaConItems[], productos: Existencia[], desde: string | null, hasta: string): Buffer {
  const r = resumir(ventas);
  const nombre = new Map(productos.map((p) => [p.id, p.nombre]));
  const margen = r.total > 0 ? r.ganancia / r.total : 0;
  const pdf = new Pdf();
  const M = 40;
  const ancho = pdf.width - M * 2;
  let y = 0;

  const encabezado = () => {
    const lw = 150, lh = (lw * LOGO_JPG.height) / LOGO_JPG.width;
    pdf.jpeg(M, 28, lw, lh, { data: Buffer.from(LOGO_JPG.base64, "base64"), width: LOGO_JPG.width, height: LOGO_JPG.height });
    pdf.text(pdf.width - M, 48, "Reporte de ventas", { size: 18, bold: true, color: VERDE, align: "right" });
    pdf.text(pdf.width - M, 66, periodoTexto(desde, hasta), { size: 10, color: GRIS, align: "right" });
    pdf.line(M, 28 + lh + 10, pdf.width - M, 28 + lh + 10, HOJA, 1.5);
    y = 28 + lh + 30;
  };

  const espacio = (alto: number) => {
    if (y + alto > pdf.height - 50) {
      pdf.addPage();
      encabezado();
    }
  };

  const titulo = (t: string) => {
    espacio(50);
    pdf.text(M, y, t, { size: 13, bold: true, color: VERDE });
    y += 12;
  };

  const tabla = (cols: Col[], filas: string[][], total?: string[]) => {
    const fila = 20;
    const head = () => {
      pdf.rect(M, y, ancho, fila, FONDO);
      let x = M;
      cols.forEach((c) => {
        pdf.text(c.align === "right" ? x + c.width - 6 : x + 6, y + 13.5, c.title.toUpperCase(), { size: 7.5, bold: true, color: GRIS, align: c.align === "right" ? "right" : "left" });
        x += c.width;
      });
      y += fila;
    };
    espacio(fila * 2);
    head();
    const pintar = (celdas: string[], bold = false) => {
      if (y + fila > pdf.height - 50) {
        pdf.addPage();
        encabezado();
        head();
      }
      let x = M;
      celdas.forEach((v, i) => {
        const c = cols[i];
        pdf.text(c.align === "right" ? x + c.width - 6 : x + 6, y + 13.5, v, { size: 9, bold, align: c.align === "right" ? "right" : "left", maxWidth: c.width - 12 });
        x += c.width;
      });
      y += fila;
      pdf.line(M, y, M + ancho, y);
    };
    if (filas.length === 0) pintar(["Sin ventas en este periodo.", ...cols.slice(1).map(() => "")]);
    filas.forEach((f) => pintar(f));
    if (total) {
      pdf.rect(M, y, ancho, fila, FONDO);
      pintar(total, true);
    }
    y += 18;
  };

  encabezado();

  // Tarjetas de resumen
  const kpis: [string, string, string][] = [
    ["Ventas", money(r.total), `${r.ventas} ventas · ${num(r.unidades)} u.`],
    ["Ganancia bruta", money(r.ganancia), `margen ${percent(margen)}`],
    ["Costo de lo vendido", money(r.costo), r.descuentos > 0 ? `descuentos ${money(r.descuentos)}` : "productos + costos"],
    ["Venta promedio", money(r.ventas ? r.total / r.ventas : 0), "por venta"],
  ];
  const kw = (ancho - 3 * 10) / 4;
  kpis.forEach(([k, v, nota], i) => {
    const x = M + i * (kw + 10);
    pdf.rect(x, y, kw, 62, i === 0 ? VERDE : SUAVE, 8);
    const txt = i === 0 ? BLANCO : [34, 38, 29] as [number, number, number];
    pdf.text(x + 10, y + 17, k, { size: 8, bold: true, color: i === 0 ? BLANCO : GRIS });
    pdf.text(x + 10, y + 38, v, { size: 15, bold: true, color: txt, maxWidth: kw - 20 });
    pdf.text(x + 10, y + 53, nota, { size: 7.5, color: i === 0 ? BLANCO : GRIS, maxWidth: kw - 20 });
  });
  y += 84;

  if (r.especiales.ventas > 0) {
    pdf.text(M, y, `Ventas especiales (canastas): ${money(r.especiales.total)} · ${r.especiales.unidades} unidades · ganancia ${money(r.especiales.total - r.especiales.costo)}`, { size: 9.5, color: CAFE, bold: true });
    y += 22;
  }

  titulo("Ventas por lugar");
  tabla(
    [{ title: "Lugar", width: ancho - 300 }, { title: "Ventas", width: 70, align: "right" }, { title: "Unidades", width: 70, align: "right" }, { title: "Total", width: 95, align: "right" }, { title: "%", width: 65, align: "right" }],
    r.porLugar.map((l) => [l.name, String(l.ventas), num(l.unidades), money(l.value), percent(r.total ? l.value / r.total : 0)]),
  );

  titulo("Por producto");
  tabla(
    [{ title: "Producto", width: ancho - 375 }, { title: "Unidades", width: 65, align: "right" }, { title: "Ventas", width: 85, align: "right" }, { title: "Costo", width: 80, align: "right" }, { title: "Ganancia", width: 85, align: "right" }, { title: "Margen", width: 60, align: "right" }],
    r.porProducto.map((p) => [nombreFila(p, nombre), num(p.unidades), money(p.total), money(p.costo), money(p.total - p.costo), p.total ? percent((p.total - p.costo) / p.total) : "—"]),
    r.porProducto.length ? ["Total", num(r.porProducto.reduce((s, p) => s + p.unidades, 0)), money(r.total), money(r.costo), money(r.ganancia), percent(margen)] : undefined,
  );

  titulo("Forma de pago");
  tabla(
    [{ title: "Forma de pago", width: ancho - 260 }, { title: "Ventas", width: 80, align: "right" }, { title: "Total", width: 110, align: "right" }, { title: "%", width: 70, align: "right" }],
    r.porForma.map((f) => [formaPagoLabel(f.forma), String(f.ventas), money(f.total), percent(r.total ? f.total / r.total : 0)]),
  );

  titulo("Por día");
  tabla(
    [{ title: "Día", width: ancho - 190 }, { title: "Ventas", width: 80, align: "right" }, { title: "Total", width: 110, align: "right" }],
    r.porDia.map((d) => [dayLabel(d.key), String(d.ventas), money(d.total)]),
  );

  const generado = dateLong(new Date());
  pdf.eachPage((page, total) => {
    pdf.line(M, pdf.height - 36, pdf.width - M, pdf.height - 36);
    pdf.text(M, pdf.height - 22, `Semilla Mía · Snacks naturales y deliciosos · Generado el ${generado}`, { size: 7.5, color: GRIS });
    pdf.text(pdf.width - M, pdf.height - 22, `Página ${page} de ${total}`, { size: 7.5, color: GRIS, align: "right" });
  });

  return pdf.toBuffer();
}
