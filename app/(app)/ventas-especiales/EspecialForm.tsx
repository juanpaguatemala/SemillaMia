"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { registrarVentaEspecial, type VentaResult } from "@/lib/actions";
import { FORMAS_PAGO, money, parseAmount, percent, type FormaPago } from "@/lib/format";

type Prod = { id: number; nombre: string; costo: number; precio: number; existencia: number };
type ItemRow = { key: number; producto_id: string; cantidad: string };
type ExtraRow = { key: number; concepto: string; cantidad: string; costo: string };
export type Plantilla = {
  id: number;
  nombre: string;
  precio: number;
  items: { producto_id: number; cantidad: number }[];
  extras: { concepto: string; cantidad: number; costo: number }[];
};

const SUGERENCIAS = ["Palangana", "Envoltorio", "Moña", "Papel", "Celofán", "Tarjeta", "Canasta", "Listón"];
let seq = 1;
const nuevoItem = (): ItemRow => ({ key: seq++, producto_id: "", cantidad: "1" });
const nuevoExtra = (concepto = ""): ExtraRow => ({ key: seq++, concepto, cantidad: "1", costo: "" });
const entero = (s: string) => (/^\d+$/.test(s.trim()) ? Number(s) : 0);

export default function EspecialForm({ productos, lugares, plantillas }: { productos: Prod[]; lugares: string[]; plantillas: Plantilla[] }) {
  const router = useRouter();
  const [nombre, setNombre] = useState("Canasta navideña");
  const [cantidad, setCantidad] = useState("1");
  const [precio, setPrecio] = useState("");
  const [items, setItems] = useState<ItemRow[]>([nuevoItem()]);
  const [extras, setExtras] = useState<ExtraRow[]>([nuevoExtra("Palangana"), nuevoExtra("Envoltorio"), nuevoExtra("Moña"), nuevoExtra("Papel")]);
  const [lugar, setLugar] = useState("");
  const [nit, setNit] = useState("");
  const [forma, setForma] = useState<FormaPago>("efectivo");
  const [recibido, setRecibido] = useState("");
  const [nota, setNota] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<Extract<VentaResult, { ok: true }> | null>(null);
  const [pending, start] = useTransition();

  const byId = useMemo(() => new Map(productos.map((p) => [p.id, p])), [productos]);
  const n = Math.max(0, entero(cantidad));

  const costoProductos = items.reduce((s, r) => {
    const p = byId.get(Number(r.producto_id));
    return p ? s + entero(r.cantidad) * p.costo : s;
  }, 0);
  const costoExtras = extras.reduce((s, r) => s + (parseAmount(r.cantidad) ?? 0) * (parseAmount(r.costo) ?? 0), 0);
  const costoUnidad = costoProductos + costoExtras;
  const precioUnidad = parseAmount(precio) ?? 0;
  const ganancia = precioUnidad - costoUnidad;
  const total = Math.round(precioUnidad * n * 100) / 100;
  const rec = parseAmount(recibido);
  const vuelto = forma === "efectivo" && rec != null ? rec - total : null;

  // Productos que no alcanzan para todas las unidades.
  const faltantes = items
    .map((r) => {
      const p = byId.get(Number(r.producto_id));
      const necesita = entero(r.cantidad) * n;
      return p && necesita > p.existencia ? `${p.nombre} (se necesitan ${necesita}, quedan ${p.existencia})` : null;
    })
    .filter(Boolean);

  const usarPlantilla = (t: Plantilla) => {
    setNombre(t.nombre);
    setPrecio(t.precio.toFixed(2));
    setItems(t.items.length ? t.items.map((i) => ({ key: seq++, producto_id: String(i.producto_id), cantidad: String(i.cantidad) })) : [nuevoItem()]);
    setExtras(t.extras.map((e) => ({ key: seq++, concepto: e.concepto, cantidad: String(e.cantidad), costo: e.costo.toFixed(2) })));
    setError(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const limpiar = () => {
    setCantidad("1"); setLugar(""); setNit(""); setRecibido(""); setNota(""); setForma("efectivo"); setError(null);
  };

  const registrar = () => {
    setError(null);
    start(async () => {
      const res = await registrarVentaEspecial({
        nombre,
        cantidad: n,
        precio: precioUnidad,
        items: items.filter((r) => r.producto_id).map((r) => ({ producto_id: Number(r.producto_id), cantidad: entero(r.cantidad) })),
        extras: extras
          .filter((r) => r.concepto.trim() || parseAmount(r.costo))
          .map((r) => ({ concepto: r.concepto, cantidad: parseAmount(r.cantidad) ?? 0, costo: parseAmount(r.costo) ?? 0 })),
        lugar,
        forma_pago: forma,
        recibido: forma === "efectivo" ? rec : null,
        nota,
        nit,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setDone(res);
      limpiar();
      router.refresh();
    });
  };

  return (
    <>
      {plantillas.length > 0 && (
        <section className="card">
          <h2 style={{ marginBottom: 10 }}>Repetir una anterior</h2>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {plantillas.map((t) => (
              <button key={t.id} type="button" className="btn btn-light btn-sm" onClick={() => usarPlantilla(t)}>
                ★ {t.nombre} · {money(t.precio)}
              </button>
            ))}
          </div>
          <p className="muted small" style={{ marginTop: 8 }}>Carga los productos, costos y precio de esa venta para no escribirlos otra vez.</p>
        </section>
      )}

      <div className="pos-layout">
        <section className="form-stack">
          <div className="card form-stack">
            <h2>Qué se vende</h2>
            <div className="fields">
              <label style={{ gridColumn: "span 2" }}>
                Nombre
                <input value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={80} list="nombres-especiales" placeholder="Canasta navideña" />
                <datalist id="nombres-especiales">{[...new Set(plantillas.map((t) => t.nombre))].map((x) => <option key={x} value={x} />)}</datalist>
              </label>
              <label>
                Cantidad
                <input value={cantidad} onChange={(e) => setCantidad(e.target.value)} inputMode="numeric" />
              </label>
              <label>
                Precio de venta c/u (Q)
                <input value={precio} onChange={(e) => setPrecio(e.target.value)} inputMode="decimal" placeholder="0.00" />
              </label>
            </div>
          </div>

          <div className="card form-stack">
            <div className="card-h" style={{ marginBottom: 0 }}>
              <h2>Productos del inventario</h2>
              <span className="muted small">por cada unidad · se descuentan de existencias</span>
            </div>
            {items.map((r) => {
              const p = byId.get(Number(r.producto_id));
              return (
                <div key={r.key} style={{ display: "grid", gridTemplateColumns: "1fr 90px 110px 36px", gap: 8, alignItems: "end" }}>
                  <label>
                    Producto
                    <select value={r.producto_id} onChange={(e) => setItems((xs) => xs.map((x) => (x.key === r.key ? { ...x, producto_id: e.target.value } : x)))}>
                      <option value="">Elige…</option>
                      {productos.map((x) => (
                        <option key={x.id} value={x.id} disabled={x.existencia <= 0}>
                          {x.nombre} ({x.existencia})
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Cantidad
                    <input value={r.cantidad} inputMode="numeric" onChange={(e) => setItems((xs) => xs.map((x) => (x.key === r.key ? { ...x, cantidad: e.target.value } : x)))} />
                  </label>
                  <div className="num small" style={{ paddingBottom: 10 }}>{p ? money(entero(r.cantidad) * p.costo) : "—"}</div>
                  <button type="button" className="btn btn-light btn-sm" aria-label="Quitar producto" onClick={() => setItems((xs) => (xs.length > 1 ? xs.filter((x) => x.key !== r.key) : [nuevoItem()]))}>×</button>
                </div>
              );
            })}
            <div><button type="button" className="btn btn-light btn-sm" onClick={() => setItems((xs) => [...xs, nuevoItem()])}>+ Agregar producto</button></div>
          </div>

          <div className="card form-stack">
            <div className="card-h" style={{ marginBottom: 0 }}>
              <h2>Costos adicionales</h2>
              <span className="muted small">por cada unidad · lo que no está en el inventario</span>
            </div>
            {extras.map((r) => (
              <div key={r.key} style={{ display: "grid", gridTemplateColumns: "1fr 80px 110px 36px", gap: 8, alignItems: "end" }}>
                <label>
                  Concepto
                  <input value={r.concepto} list="sugerencias-costos" maxLength={80} onChange={(e) => setExtras((xs) => xs.map((x) => (x.key === r.key ? { ...x, concepto: e.target.value } : x)))} />
                </label>
                <label>
                  Cant.
                  <input value={r.cantidad} inputMode="decimal" onChange={(e) => setExtras((xs) => xs.map((x) => (x.key === r.key ? { ...x, cantidad: e.target.value } : x)))} />
                </label>
                <label>
                  Costo c/u (Q)
                  <input value={r.costo} inputMode="decimal" placeholder="0.00" onChange={(e) => setExtras((xs) => xs.map((x) => (x.key === r.key ? { ...x, costo: e.target.value } : x)))} />
                </label>
                <button type="button" className="btn btn-light btn-sm" aria-label="Quitar costo" onClick={() => setExtras((xs) => xs.filter((x) => x.key !== r.key))}>×</button>
              </div>
            ))}
            <datalist id="sugerencias-costos">{SUGERENCIAS.map((x) => <option key={x} value={x} />)}</datalist>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              <button type="button" className="btn btn-light btn-sm" onClick={() => setExtras((xs) => [...xs, nuevoExtra()])}>+ Agregar costo</button>
              {SUGERENCIAS.filter((s) => !extras.some((x) => x.concepto.toLowerCase() === s.toLowerCase())).slice(0, 4).map((s) => (
                <button key={s} type="button" className="link" onClick={() => setExtras((xs) => [...xs, nuevoExtra(s)])}>+ {s}</button>
              ))}
            </div>
          </div>
        </section>

        <section className="card cart-box" aria-label="Resumen">
          <h2>Resumen</h2>
          <table>
            <tbody>
              <tr><td>Productos del inventario</td><td className="num">{money(costoProductos)}</td></tr>
              <tr><td>Costos adicionales</td><td className="num">{money(costoExtras)}</td></tr>
              <tr><td><b>Costo por unidad</b></td><td className="num"><b>{money(costoUnidad)}</b></td></tr>
              <tr><td>Precio por unidad</td><td className="num">{money(precioUnidad)}</td></tr>
              <tr>
                <td>Ganancia por unidad</td>
                <td className={`num ${ganancia < 0 ? "neg" : "pos"}`}>
                  <b>{money(ganancia)}</b> {precioUnidad > 0 && <span className="muted small">({percent(ganancia / precioUnidad)})</span>}
                </td>
              </tr>
            </tbody>
          </table>
          <div className="totals">
            <div className="grand"><span>Total ({n})</span><span className="num">{money(total)}</span></div>
            <div><span className="muted">Ganancia total</span><span className={`num ${ganancia < 0 ? "neg" : "pos"}`}>{money(ganancia * n)}</span></div>
          </div>
          {faltantes.length > 0 && <p className="msg msg-bad">No alcanza: {faltantes.join(", ")}</p>}
          {precioUnidad > 0 && ganancia < 0 && <p className="msg msg-bad">El precio es menor que el costo.</p>}

          <label>
            Lugar o cliente
            <input list="lugares-esp" value={lugar} onChange={(e) => setLugar(e.target.value)} maxLength={80} />
            <datalist id="lugares-esp">{lugares.map((l) => <option key={l} value={l} />)}</datalist>
          </label>
          <label>
            NIT para factura
            <input value={nit} onChange={(e) => setNit(e.target.value)} placeholder="CF" maxLength={15} />
          </label>
          <div className="pay" role="radiogroup" aria-label="Forma de pago">
            {FORMAS_PAGO.map((f) => (
              <label key={f.value} className={forma === f.value ? "on" : ""}>
                <input type="radio" name="forma-esp" value={f.value} checked={forma === f.value} onChange={() => setForma(f.value)} />
                {f.label}
              </label>
            ))}
          </div>
          {forma === "efectivo" && total > 0 && (
            <label>
              Recibido (Q)
              <input inputMode="decimal" placeholder="Exacto" value={recibido} onChange={(e) => setRecibido(e.target.value)} />
              {vuelto != null && <span className={vuelto < 0 ? "neg" : "pos"} style={{ fontWeight: 800 }}>{vuelto < 0 ? `Faltan ${money(-vuelto)}` : `Vuelto: ${money(vuelto)}`}</span>}
            </label>
          )}
          <label>
            Nota (opcional)
            <input value={nota} onChange={(e) => setNota(e.target.value)} maxLength={300} placeholder="Ej. entregar el 20 de diciembre" />
          </label>
          {error && <p className="msg msg-bad" role="alert">{error}</p>}
          <button
            type="button"
            className="btn btn-primary btn-lg btn-block"
            onClick={registrar}
            disabled={pending || n < 1 || precioUnidad <= 0 || !nombre.trim() || faltantes.length > 0 || (vuelto != null && vuelto < 0)}
          >
            {pending ? "Registrando…" : `Registrar ${total > 0 ? money(total) : ""}`}
          </button>
        </section>
      </div>

      {done && (
        <div className="modal" role="dialog" aria-modal="true" aria-labelledby="esp-done">
          <div className="card modal-box">
            <div className="done-icon" aria-hidden="true">✓</div>
            <h2 id="esp-done">Venta #{done.id} registrada</h2>
            <p className="big-total">{money(done.total)}</p>
            {done.vuelto != null && done.vuelto > 0 && <p className="muted">Vuelto: <b>{money(done.vuelto)}</b></p>}
            <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
              <Link className="btn btn-light" href={`/ventas/${done.id}?ticket=1`}>Ver ticket</Link>
              <button className="btn btn-primary" type="button" onClick={() => setDone(null)} autoFocus>Otra venta especial</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
