import type { Metadata } from "next";
import Link from "next/link";
import { getCortes, getTotalesPorCorte } from "@/lib/db";
import { dateTime, money } from "@/lib/format";
import { Kpi, PageTop } from "@/components/ui";
import { AbrirForm, CerrarForm } from "./forms";

export const metadata: Metadata = { title: "Cortes de caja" };

export default async function CajasPage() {
  const cortes = await getCortes();
  const totales = await getTotalesPorCorte(cortes.map((c) => c.id));
  const abierta = cortes.find((c) => !c.cerrado_en);
  const t = (id: number) => totales.get(id) ?? { ventas: 0, total: 0, efectivo: 0 };

  return (
    <>
      <PageTop title="Cortes de caja" />
      <main className="content">
        {abierta ? (
          <section className="card form-stack" aria-labelledby="abierta">
            <div className="card-h" style={{ marginBottom: 0 }}>
              <h2 id="abierta">Caja abierta desde {dateTime(abierta.abierto_en)}</h2>
              <Link href={`/cajas/${abierta.id}`} className="small">Ver ventas de esta caja →</Link>
            </div>
            <div className="kpis">
              <Kpi label="Ventas" value={money(t(abierta.id).total)} note={`${t(abierta.id).ventas} ventas`} />
              <Kpi label="Fondo inicial" value={money(abierta.fondo_inicial)} />
              <Kpi label="Ventas en efectivo" value={money(t(abierta.id).efectivo)} />
              <Kpi highlight label="Efectivo esperado" value={money(abierta.fondo_inicial + t(abierta.id).efectivo)} note="fondo + ventas en efectivo" />
            </div>
            <CerrarForm id={abierta.id} esperado={abierta.fondo_inicial + t(abierta.id).efectivo} />
          </section>
        ) : (
          <section className="card form-stack" aria-labelledby="abrir">
            <h2 id="abrir">Abrir caja</h2>
            <p className="muted">Abre la caja al empezar a vender (por ejemplo, cada día o en cada punto de venta). Las ventas se suman a la caja abierta y al cerrarla comparas el efectivo esperado con el que contaste.</p>
            <AbrirForm />
          </section>
        )}

        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>#</th><th>Apertura</th><th>Cierre</th><th className="num">Ventas</th><th className="num">Efectivo esperado</th><th className="num">Contado</th><th className="num">Diferencia</th></tr>
            </thead>
            <tbody>
              {cortes.length === 0 && <tr><td colSpan={7} className="muted">Todavía no hay cortes de caja.</td></tr>}
              {cortes.map((c) => {
                const esperado = c.fondo_inicial + t(c.id).efectivo;
                const dif = c.efectivo_contado != null ? c.efectivo_contado - esperado : null;
                return (
                  <tr key={c.id}>
                    <td><Link href={`/cajas/${c.id}`}>{c.id}</Link></td>
                    <td>{dateTime(c.abierto_en)}</td>
                    <td>{c.cerrado_en ? dateTime(c.cerrado_en) : <span className="pill pill-ok">Abierta</span>}</td>
                    <td className="num">{money(t(c.id).total)} <span className="muted small">({t(c.id).ventas})</span></td>
                    <td className="num">{money(esperado)}</td>
                    <td className="num">{c.efectivo_contado != null ? money(c.efectivo_contado) : "—"}</td>
                    <td className={`num ${dif != null && Math.abs(dif) >= 0.01 ? "neg" : ""}`}>{dif != null ? money(dif) : "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </main>
    </>
  );
}
