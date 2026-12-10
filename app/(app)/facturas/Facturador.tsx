"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";
import { guardarNit, marcarFacturadas } from "@/lib/actions";
import { TIPOS_DTE, TOPE_CF } from "@/lib/facturas";
import { money } from "@/lib/format";

type Fila = {
  id: number;
  fecha: string;
  lugar: string;
  nit: string;
  total: number;
  productos: string;
  facturada: string | null;
};

const TIPO_KEY = "sm_tipo_dte";

export default function Facturador({ filas }: { filas: Fila[] }) {
  const router = useRouter();
  const [sel, setSel] = useState<Set<number>>(new Set());
  const [nits, setNits] = useState<Record<number, string>>({});
  const [errores, setErrores] = useState<Record<number, string>>({});
  const [tipo, setTipo] = useState("FACT");
  const [msg, setMsg] = useState<{ ok?: string; error?: string } | null>(null);
  const [pending, start] = useTransition();

  useEffect(() => {
    try {
      const t = localStorage.getItem(TIPO_KEY);
      if (t === "FACT" || t === "FPEQ") setTipo(t);
    } catch {}
  }, []);
  useEffect(() => {
    setNits(Object.fromEntries(filas.map((f) => [f.id, f.nit])));
    setSel((s) => new Set([...s].filter((id) => filas.some((f) => f.id === id))));
  }, [filas]);

  const elegidas = filas.filter((f) => sel.has(f.id));
  const total = elegidas.reduce((s, f) => s + f.total, 0);
  const todas = filas.length > 0 && elegidas.length === filas.length;
  const cfAlto = elegidas.filter((f) => (nits[f.id] ?? f.nit) === "CF" && f.total >= TOPE_CF);
  const ids = useMemo(() => elegidas.map((f) => f.id).join(","), [elegidas]);
  const hayErrores = elegidas.some((f) => errores[f.id]);

  const toggle = (id: number) =>
    setSel((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  const saveNit = (f: Fila) => {
    const valor = (nits[f.id] ?? "").trim() || "CF";
    if (valor === f.nit) return;
    start(async () => {
      const r = await guardarNit(f.id, valor);
      if (r.ok) {
        setNits((m) => ({ ...m, [f.id]: r.nit! }));
        setErrores((e) => { const c = { ...e }; delete c[f.id]; return c; });
        router.refresh();
      } else {
        setErrores((e) => ({ ...e, [f.id]: r.error ?? "NIT no válido" }));
      }
    });
  };

  const marcar = (facturadas: boolean) => {
    setMsg(null);
    start(async () => {
      const r = await marcarFacturadas(elegidas.map((f) => f.id), facturadas);
      if (r.ok) {
        setMsg({ ok: facturadas ? `${elegidas.length} ventas marcadas como facturadas.` : `${elegidas.length} ventas regresaron a pendientes.` });
        setSel(new Set());
        router.refresh();
      } else setMsg({ error: r.error });
    });
  };

  const descargar = (modo: "xlsx" | "zip") => {
    try { localStorage.setItem(TIPO_KEY, tipo); } catch {}
    window.location.href = `/api/facturas-sat?ids=${ids}&tipo=${tipo}${modo === "zip" ? "&modo=zip" : ""}`;
  };

  return (
    <>
      <section className="card form-stack" aria-label="Acciones">
        <div className="toolbar">
          <label>Tipo de documento
            <select value={tipo} onChange={(e) => setTipo(e.target.value)}>
              {TIPOS_DTE.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </label>
          <span className="muted" style={{ alignSelf: "center" }}>
            <b>{elegidas.length}</b> ventas seleccionadas · <b>{money(total)}</b>
          </span>
        </div>
        <div className="toolbar">
          <button className="btn btn-primary" type="button" disabled={!elegidas.length || hayErrores || pending} onClick={() => descargar("xlsx")}>
            Descargar Excel para la SAT
          </button>
          <button className="btn btn-light" type="button" disabled={!elegidas.length || hayErrores || pending} onClick={() => descargar("zip")}>
            Un archivo por venta (.zip)
          </button>
          <button className="btn btn-dark" type="button" disabled={!elegidas.length || pending} onClick={() => marcar(true)}>
            Marcar como facturadas
          </button>
          {elegidas.some((f) => f.facturada) && (
            <button className="link" type="button" disabled={pending} onClick={() => marcar(false)}>Regresar a pendientes</button>
          )}
        </div>
        {cfAlto.length > 0 && (
          <p className="msg msg-bad">
            {cfAlto.map((f) => `#${f.id}`).join(", ")}: la SAT pide NIT o CUI cuando el total es de {money(TOPE_CF)} o más. Escribe el NIT antes de descargar.
          </p>
        )}
        {msg?.ok && <p className="msg msg-ok">{msg.ok}</p>}
        {msg?.error && <p className="msg msg-bad">{msg.error}</p>}
      </section>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th style={{ width: 36 }}>
                <input
                  type="checkbox"
                  aria-label="Seleccionar todas"
                  checked={todas}
                  onChange={() => setSel(todas ? new Set() : new Set(filas.map((f) => f.id)))}
                />
              </th>
              <th>#</th><th>Fecha</th><th>Productos</th><th>Lugar</th><th>NIT</th><th className="num">Total</th><th>Estado</th>
            </tr>
          </thead>
          <tbody>
            {filas.length === 0 && <tr><td colSpan={8} className="muted">No hay ventas en este periodo.</td></tr>}
            {filas.map((f) => (
              <tr key={f.id}>
                <td><input type="checkbox" checked={sel.has(f.id)} onChange={() => toggle(f.id)} aria-label={`Seleccionar venta ${f.id}`} /></td>
                <td><Link href={`/ventas/${f.id}`}>{f.id}</Link></td>
                <td style={{ whiteSpace: "nowrap" }}>{f.fecha}</td>
                <td>{f.productos}</td>
                <td>{f.lugar || <span className="muted">—</span>}</td>
                <td>
                  <input
                    value={nits[f.id] ?? f.nit}
                    onChange={(e) => setNits((m) => ({ ...m, [f.id]: e.target.value }))}
                    onBlur={() => saveNit(f)}
                    onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }}
                    aria-label={`NIT de la venta ${f.id}`}
                    style={{ width: 110, padding: "6px 8px" }}
                    maxLength={15}
                  />
                  {errores[f.id] && <div className="neg small">{errores[f.id]}</div>}
                </td>
                <td className="num">{money(f.total)}</td>
                <td>{f.facturada ? <span className="pill pill-ok">Facturada</span> : <span className="pill pill-gray">Pendiente</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
