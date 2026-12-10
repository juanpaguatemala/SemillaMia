// Formatos y fechas en hora de Guatemala (UTC-6, sin horario de verano).

export const TZ = "America/Guatemala";
const OFFSET = "-06:00";

const q = new Intl.NumberFormat("es-GT", {
  style: "currency",
  currency: "GTQ",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const qShort = new Intl.NumberFormat("es-GT", {
  style: "currency",
  currency: "GTQ",
  maximumFractionDigits: 0,
});
const int = new Intl.NumberFormat("es-GT", { maximumFractionDigits: 0 });
const pct = new Intl.NumberFormat("es-GT", { style: "percent", maximumFractionDigits: 1 });

export const money = (n: number | string | null | undefined) => q.format(Number(n ?? 0));
export const moneyShort = (n: number | string | null | undefined) => qShort.format(Number(n ?? 0));
export const num = (n: number | string | null | undefined) => int.format(Number(n ?? 0));
export const percent = (n: number) => pct.format(Number.isFinite(n) ? n : 0);

/** YYYY-MM-DD de una fecha, en hora de Guatemala. */
export function dayKey(d: Date | string = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(d));
}

/** Instante en que empieza un día local (YYYY-MM-DD). */
export const startOfDay = (key: string) => new Date(`${key}T00:00:00${OFFSET}`);

/** Instante en que empieza el día siguiente a uno local. */
export function startOfNextDay(key: string) {
  const d = startOfDay(key);
  d.setUTCDate(d.getUTCDate() + 1);
  return d;
}

export function addDays(key: string, days: number) {
  const d = startOfDay(key);
  d.setUTCDate(d.getUTCDate() + days);
  return dayKey(d);
}

export const isDayKey = (s: unknown): s is string =>
  typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(startOfDay(s).getTime());

export function dateTime(d: Date | string) {
  return new Intl.DateTimeFormat("es-GT", {
    timeZone: TZ,
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(d));
}

export function dateLong(d: Date | string) {
  return new Intl.DateTimeFormat("es-GT", {
    timeZone: TZ,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(d));
}

export function dayLabel(key: string) {
  return new Intl.DateTimeFormat("es-GT", {
    timeZone: TZ,
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(startOfDay(key));
}

export const FORMAS_PAGO = [
  { value: "efectivo", label: "Efectivo" },
  { value: "transferencia", label: "Transferencia" },
  { value: "tarjeta", label: "Tarjeta" },
] as const;

export type FormaPago = (typeof FORMAS_PAGO)[number]["value"];

export const formaPagoLabel = (v: string) => FORMAS_PAGO.find((f) => f.value === v)?.label ?? v;

/** Convierte texto escrito por la persona ("12.50", "Q12,50") en número, o null. */
export function parseAmount(v: FormDataEntryValue | string | null | undefined): number | null {
  if (v == null) return null;
  const s = String(v).replace(/[Qq\s]/g, "").replace(",", ".").trim();
  if (s === "") return null;
  const n = Number(s);
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : null;
}
