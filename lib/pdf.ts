import "server-only";

// Generador de PDF sencillo (texto, rectángulos, líneas y una imagen JPEG) sin dependencias externas.
// Usa las fuentes estándar Helvetica y Helvetica-Bold con codificación WinAnsi (acentos y ñ incluidos).

const W_REG: number[] = [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
const W_BOLD: number[] = [278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584];

const WINANSI_EXTRA: Record<string, number> = { "—": 0x97, "–": 0x96, "‘": 0x91, "’": 0x92, "“": 0x93, "”": 0x94, "•": 0x95, "…": 0x85, "€": 0x80 };

/** Convierte texto a bytes WinAnsi; lo que no existe en esa codificación se reemplaza. */
function encode(text: string): number[] {
  const out: number[] = [];
  for (const ch of text.replace(/★/g, "*").replace(/✓/g, "v")) {
    const code = ch.codePointAt(0)!;
    if (WINANSI_EXTRA[ch] != null) out.push(WINANSI_EXTRA[ch]);
    else if (code >= 32 && code <= 126) out.push(code);
    else if (code >= 160 && code <= 255) out.push(code);
    else out.push(63); // "?"
  }
  return out;
}

const BASE: Record<string, string> = { À: "A", Á: "A", Â: "A", Ä: "A", É: "E", Í: "I", Ñ: "N", Ó: "O", Ú: "U", Ü: "U", à: "a", á: "a", â: "a", ä: "a", é: "e", è: "e", í: "i", ñ: "n", ó: "o", ú: "u", ü: "u", "«": "<", "»": ">", "·": ".", " ": " " };

export function textWidth(text: string, size: number, bold = false) {
  const table = bold ? W_BOLD : W_REG;
  let w = 0;
  for (const raw of text) {
    const ch = BASE[raw] ?? raw;
    const c = ch.charCodeAt(0);
    w += c >= 32 && c <= 126 ? table[c - 32] : raw === "—" ? 1000 : 556;
  }
  return (w * size) / 1000;
}

type RGB = [number, number, number];
const hex = (n: number) => n.toString(16).padStart(2, "0");
const color = ([r, g, b]: RGB) => `${(r / 255).toFixed(3)} ${(g / 255).toFixed(3)} ${(b / 255).toFixed(3)}`;

export class Pdf {
  readonly width = 595.28;
  readonly height = 841.89;
  private pages: string[][] = [];
  private image: { data: Buffer; width: number; height: number } | null = null;

  constructor() {
    this.addPage();
  }

  get pageCount() {
    return this.pages.length;
  }

  addPage() {
    this.pages.push([]);
  }

  private get ops() {
    return this.pages[this.pages.length - 1];
  }

  /** Coordenadas con origen arriba a la izquierda (y crece hacia abajo). */
  text(x: number, y: number, text: string, opts: { size?: number; bold?: boolean; color?: RGB; align?: "left" | "right" | "center"; maxWidth?: number } = {}) {
    const size = opts.size ?? 10;
    let t = text;
    if (opts.maxWidth) {
      while (t.length > 1 && textWidth(t, size, opts.bold) > opts.maxWidth) t = t.slice(0, -2) + "…";
    }
    const w = textWidth(t, size, opts.bold);
    const xx = opts.align === "right" ? x - w : opts.align === "center" ? x - w / 2 : x;
    const bytes = encode(t).map(hex).join("");
    this.ops.push(`BT /${opts.bold ? "F2" : "F1"} ${size} Tf ${color(opts.color ?? [34, 38, 29])} rg ${xx.toFixed(2)} ${(this.height - y).toFixed(2)} Td <${bytes}> Tj ET`);
  }

  rect(x: number, y: number, w: number, h: number, fill: RGB, radius = 0) {
    const Y = this.height - y - h;
    if (!radius) {
      this.ops.push(`${color(fill)} rg ${x.toFixed(2)} ${Y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f`);
      return;
    }
    const r = Math.min(radius, w / 2, h / 2), k = 0.5523 * r;
    const p = (a: number, b: number) => `${a.toFixed(2)} ${b.toFixed(2)}`;
    this.ops.push(
      `${color(fill)} rg ${p(x + r, Y)} m ${p(x + w - r, Y)} l ${p(x + w - r + k, Y)} ${p(x + w, Y + r - k)} ${p(x + w, Y + r)} c ` +
        `${p(x + w, Y + h - r)} l ${p(x + w, Y + h - r + k)} ${p(x + w - r + k, Y + h)} ${p(x + w - r, Y + h)} c ` +
        `${p(x + r, Y + h)} l ${p(x + r - k, Y + h)} ${p(x, Y + h - r + k)} ${p(x, Y + h - r)} c ` +
        `${p(x, Y + r)} l ${p(x, Y + r - k)} ${p(x + r - k, Y)} ${p(x + r, Y)} c f`,
    );
  }

  line(x1: number, y1: number, x2: number, y2: number, stroke: RGB = [231, 226, 214], width = 0.6) {
    this.ops.push(`${color(stroke)} RG ${width} w ${x1.toFixed(2)} ${(this.height - y1).toFixed(2)} m ${x2.toFixed(2)} ${(this.height - y2).toFixed(2)} l S`);
  }

  /** Dibuja el JPEG (uno por documento). */
  jpeg(x: number, y: number, w: number, h: number, img: { data: Buffer; width: number; height: number }) {
    this.image = img;
    this.ops.push(`q ${w.toFixed(2)} 0 0 ${h.toFixed(2)} ${x.toFixed(2)} ${(this.height - y - h).toFixed(2)} cm /Im1 Do Q`);
  }

  /** Escribe en cada página lo que devuelva fn (por ejemplo, el pie con el número de página). */
  eachPage(fn: (page: number, total: number) => void) {
    const current = this.pages;
    current.forEach((ops, i) => {
      const saved = this.pages;
      this.pages = [ops];
      fn(i + 1, current.length);
      this.pages = saved;
    });
  }

  toBuffer(): Buffer {
    const objects: (Buffer | string)[] = [];
    const add = (o: Buffer | string) => objects.push(o) && objects.length;

    const catalog = add(""); // se rellena al final
    const pagesId = add("");
    const f1 = add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
    const f2 = add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");
    let imgId = 0;
    if (this.image) {
      imgId = add(
        Buffer.concat([
          Buffer.from(`<< /Type /XObject /Subtype /Image /Width ${this.image.width} /Height ${this.image.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${this.image.data.length} >>\nstream\n`, "latin1"),
          this.image.data,
          Buffer.from("\nendstream", "latin1"),
        ]),
      );
    }
    const resources = `<< /Font << /F1 ${f1} 0 R /F2 ${f2} 0 R >>${imgId ? ` /XObject << /Im1 ${imgId} 0 R >>` : ""} >>`;
    const pageIds: number[] = [];
    for (const ops of this.pages) {
      const content = Buffer.from(ops.join("\n"), "latin1");
      const contentId = add(Buffer.concat([Buffer.from(`<< /Length ${content.length} >>\nstream\n`, "latin1"), content, Buffer.from("\nendstream", "latin1")]));
      pageIds.push(add(`<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${this.width} ${this.height}] /Resources ${resources} /Contents ${contentId} 0 R >>`));
    }
    objects[catalog - 1] = `<< /Type /Catalog /Pages ${pagesId} 0 R >>`;
    objects[pagesId - 1] = `<< /Type /Pages /Kids [${pageIds.map((i) => `${i} 0 R`).join(" ")}] /Count ${pageIds.length} >>`;

    const chunks: Buffer[] = [Buffer.from("%PDF-1.4\n%\xe2\xe3\xcf\xd3\n", "latin1")];
    const offsets: number[] = [];
    let pos = chunks[0].length;
    objects.forEach((o, i) => {
      const body = typeof o === "string" ? Buffer.from(o, "latin1") : o;
      const obj = Buffer.concat([Buffer.from(`${i + 1} 0 obj\n`, "latin1"), body, Buffer.from("\nendobj\n", "latin1")]);
      offsets.push(pos);
      chunks.push(obj);
      pos += obj.length;
    });
    const xref = [`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`, ...offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`)].join("");
    chunks.push(Buffer.from(`${xref}trailer\n<< /Size ${objects.length + 1} /Root ${catalog} 0 R >>\nstartxref\n${pos}\n%%EOF\n`, "latin1"));
    return Buffer.concat(chunks);
  }
}
