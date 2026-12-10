"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { registrarVenta, type VentaResult } from "@/lib/actions";
import { FORMAS_PAGO, money, parseAmount, type FormaPago } from "@/lib/format";

type Prod = { id: number; nombre: string; precio: number; existencia: number; minimo: number };

const LAST_PLACE = "sm_ultimo_lugar";
const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export default function Pos({ productos, lugares }: { productos: Prod[]; lugares: string[] }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [cart, setCart] = useState<Record<number, number>>({});
  const [lugar, setLugar] = useState("");
  const [forma, setForma] = useState<FormaPago>("efectivo");
  const [desc, setDesc] = useState("");
  const [recibido, setRecibido] = useState("");
  const [nota, setNota] = useState("");
  const [nit, setNit] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<Extract<VentaResult, { ok: true }> | null>(null);
  const [pending, start] = useTransition();
  const cartRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const l = localStorage.getItem(LAST_PLACE);
      if (l) setLugar(l);
    } catch {}
  }, []);

  const byId = useMemo(() => new Map(productos.map((p) => [p.id, p])), [productos]);
  const visibles = useMemo(() => {
    const t = norm(q.trim());
    return t ? productos.filter((p) => norm(p.nombre).includes(t)) : productos;
  }, [q, productos]);

  const lines = Object.entries(cart)
    .map(([id, cant]) => ({ p: byId.get(Number(id)), cant }))
    .filter((l): l is { p: Prod; cant: number } => !!l.p && l.cant > 0);
  const unidades = lines.reduce((s, l) => s + l.cant, 0);
  const subtotal = lines.reduce((s, l) => s + l.cant * l.p.precio, 0);
  const descuento = Math.min(subtotal, Math.max(0, parseAmount(desc) ?? 0));
  const total = Math.round((subtotal - descuento) * 100) / 100;
  const rec = parseAmount(recibido);
  const vuelto = forma === "efectivo" && rec != null ? rec - total : null;
  const falta = vuelto != null && vuelto < 0;

  const add = (p: Prod, delta = 1) => {
    setError(null);
    setCart((c) => {
      const next = Math.max(0, Math.min(p.existencia, (c[p.id] ?? 0) + delta));
      const copy = { ...c };
      if (next === 0) delete copy[p.id];
      else copy[p.id] = next;
      return copy;
    });
  };

  const clear = () => {
    setCart({}); setDesc(""); setRecibido(""); setNota(""); setNit(""); setError(null); setForma("efectivo");
  };

  const cobrar = () => {
    if (lines.length === 0 || falta) return;
    setError(null);
    start(async () => {
      const res = await registrarVenta({
        items: lines.map((l) => ({ producto_id: l.p.id, cantidad: l.cant })),
        lugar,
        forma_pago: forma,
        descuento,
        recibido: forma === "efectivo" ? rec : null,
        nota,
        nit,
      });
      if (!res.ok) {
        setError(res.error);
        router.refresh();
        return;
      }
      try { if (lugar.trim()) localStorage.setItem(LAST_PLACE, lugar.trim()); } catch {}
      setDone(res);
      clear();
      router.refresh();
    });
  };

  const quick = useMemo(() => {
    if (total <= 0) return [];
    const opts = new Set<number>([total]);
    for (const b of [20, 50, 100, 200]) if (b > total) opts.add(Math.ceil(total / b) * b);
    return [...opts].sort((a, b) => a - b).slice(0, 4);
  }, [total]);

  return (
    <>
      <div className="pos-layout">
        <section>
          <label className="pos-search">
            <span className="sr">Buscar producto</span>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" /></svg>
            <input type="search" placeholder="Buscar producto…" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" />
          </label>
          <div className="pos-grid">
            {visibles.map((p) => {
              const enCarrito = cart[p.id] ?? 0;
              const sinStock = p.existencia - enCarrito <= 0;
              return (
                <button key={p.id} type="button" className="tile" onClick={() => add(p)} disabled={sinStock}>
                  <span className="tile-name">{p.nombre}</span>
                  <span className={`tile-stock${p.existencia <= p.minimo ? " low" : ""}`}>
                    {p.existencia <= 0 ? "Agotado" : `${p.existencia - enCarrito} disponibles`}
                  </span>
                  <span style={{ display: "flex", width: "100%", alignItems: "center", marginTop: "auto" }}>
                    <span className="tile-price">{money(p.precio)}</span>
                    {enCarrito > 0 && <span className="tile-qty" style={{ marginLeft: "auto" }}>×{enCarrito}</span>}
                  </span>
                </button>
              );
            })}
            {visibles.length === 0 && <p className="muted">No hay productos con ese nombre.</p>}
          </div>
        </section>

        <section className="card cart-box" ref={cartRef} id="carrito" aria-label="Venta">
          <div className="card-h" style={{ marginBottom: 0 }}>
            <h2>Venta {unidades > 0 && <span className="muted small">· {unidades} unidades</span>}</h2>
            {lines.length > 0 && <button className="link" type="button" onClick={clear}>Vaciar</button>}
          </div>

          <ul className="cart">
            {lines.length === 0 && <li className="empty">Toca los productos para agregarlos.</li>}
            {lines.map(({ p, cant }) => (
              <li key={p.id}>
                <span className="c-name">{p.nombre}</span>
                <span className="num"><b>{money(cant * p.precio)}</b></span>
                <span className="c-sub">{money(p.precio)} c/u</span>
                <span className="qty" aria-label={`Cantidad de ${p.nombre}`}>
                  <button type="button" onClick={() => add(p, -1)} aria-label="Quitar uno">−</button>
                  <span>{cant}</span>
                  <button type="button" onClick={() => add(p, 1)} disabled={cant >= p.existencia} aria-label="Agregar uno">+</button>
                </span>
              </li>
            ))}
          </ul>

          <label>
            Lugar o cliente
            <input list="lugares" value={lugar} onChange={(e) => setLugar(e.target.value)} placeholder="Contduent, Parque 7, Casa…" maxLength={80} />
            <datalist id="lugares">{lugares.map((l) => <option key={l} value={l} />)}</datalist>
          </label>

          <label>
            NIT para factura
            <input value={nit} onChange={(e) => setNit(e.target.value)} placeholder="CF" maxLength={15} inputMode="text" autoComplete="off" />
          </label>

          <div className="pay" role="radiogroup" aria-label="Forma de pago">
            {FORMAS_PAGO.map((f) => (
              <label key={f.value} className={forma === f.value ? "on" : ""}>
                <input type="radio" name="forma" value={f.value} checked={forma === f.value} onChange={() => setForma(f.value)} />
                {f.label}
              </label>
            ))}
          </div>

          <div className="totals">
            <div><span>Subtotal</span><span className="num">{money(subtotal)}</span></div>
            <div style={{ alignItems: "center" }}>
              <span>Descuento</span>
              <input inputMode="decimal" placeholder="0.00" value={desc} onChange={(e) => setDesc(e.target.value)} style={{ width: 110, textAlign: "right" }} aria-label="Descuento en quetzales" />
            </div>
            <div className="grand"><span>Total</span><span className="num">{money(total)}</span></div>
          </div>

          {forma === "efectivo" && total > 0 && (
            <div className="form-stack" style={{ gap: 8 }}>
              <label>
                Recibido (Q)
                <input inputMode="decimal" placeholder="Exacto" value={recibido} onChange={(e) => setRecibido(e.target.value)} />
              </label>
              <div className="quick">
                {quick.map((v) => (
                  <button key={v} type="button" className="btn btn-light btn-sm" onClick={() => setRecibido(String(v))}>
                    {v === total ? "Exacto" : money(v)}
                  </button>
                ))}
              </div>
              {vuelto != null && (
                <p className={`change ${falta ? "neg" : ""}`}>{falta ? `Faltan ${money(-vuelto)}` : `Vuelto: ${money(vuelto)}`}</p>
              )}
            </div>
          )}

          <label>
            Nota (opcional)
            <input value={nota} onChange={(e) => setNota(e.target.value)} maxLength={300} placeholder="Ej. pedido para entregar el viernes" />
          </label>

          {error && <p className="msg msg-bad" role="alert">{error}</p>}

          <button className="btn btn-primary btn-lg btn-block" type="button" onClick={cobrar} disabled={pending || lines.length === 0 || falta}>
            {pending ? "Registrando…" : `Cobrar ${total > 0 ? money(total) : ""}`}
          </button>
        </section>
      </div>

      {lines.length > 0 && (
        <a className="pos-jump" href="#carrito" onClick={(e) => { e.preventDefault(); cartRef.current?.scrollIntoView({ behavior: "smooth" }); }}>
          <span>Ver venta · {unidades} u.</span>
          <span>{money(total)}</span>
        </a>
      )}

      {done && (
        <div className="modal" role="dialog" aria-modal="true" aria-labelledby="done-title">
          <div className="card modal-box">
            <div className="done-icon" aria-hidden="true">✓</div>
            <h2 id="done-title">Venta #{done.id} registrada</h2>
            <p className="big-total">{money(done.total)}</p>
            {done.vuelto != null && done.vuelto > 0 && <p className="muted">Vuelto: <b>{money(done.vuelto)}</b></p>}
            <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
              <Link className="btn btn-light" href={`/ventas/${done.id}?ticket=1`}>Ver ticket</Link>
              <button className="btn btn-primary" type="button" onClick={() => setDone(null)} autoFocus>Nueva venta</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
