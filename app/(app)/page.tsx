import Link from "next/link";
import { getCorteAbierto, getExistencias, getVentas } from "@/lib/db";
import { nombreFila, resumir } from "@/lib/stats";
import { dayKey, money, moneyShort, num, percent, startOfDay, startOfNextDay, dateTime } from "@/lib/format";
import { Bars, Kpi, PageTop, StockPill } from "@/components/ui";

export default async function Inicio() {
  const hoy = dayKey();
  const [existencias, ventas, caja] = await Promise.all([getExistencias(), getVentas({}), getCorteAbierto()]);

  const todo = resumir(ventas);
  const deHoy = resumir(ventas.filter((v) => new Date(v.fecha) >= startOfDay(hoy) && new Date(v.fecha) < startOfNextDay(hoy)));
  const mes = hoy.slice(0, 7);
  const delMes = resumir(ventas.filter((v) => dayKey(v.fecha).startsWith(mes)));

  const invertido = existencias.reduce((s, p) => s + p.invertido, 0);
  const ingresado = existencias.reduce((s, p) => s + p.ingresado, 0);
  const quedan = existencias.reduce((s, p) => s + p.existencia, 0);
  const porVender = existencias.reduce((s, p) => s + Math.max(0, p.existencia) * p.precio, 0);
  const valorCosto = existencias.reduce((s, p) => s + Math.max(0, p.existencia) * p.costo, 0);
  const recuperado = invertido > 0 ? todo.total / invertido : 0;
  const reabastecer = existencias.filter((p) => p.activo && p.existencia <= p.stock_minimo);
  const nombre = new Map(existencias.map((p) => [p.id, p.nombre]));

  return (
    <>
      <PageTop
        title="Inicio"
        actions={<Link className="btn btn-primary" href="/vender">Vender</Link>}
      />
      <main className="content">
        <section className="kpis" aria-label="Resumen">
          <Kpi highlight label="Ventas de hoy" value={money(deHoy.total)} note={`${deHoy.ventas} ventas · ${num(deHoy.unidades)} unidades`} />
          <Kpi label="Ventas del mes" value={money(delMes.total)} note={`Ganancia bruta ${money(delMes.ganancia)}`} />
          <Kpi label="En existencia" value={num(quedan)} note={`${moneyShort(valorCosto)} al costo`} />
          <Kpi
            label="Caja"
            value={caja ? "Abierta" : "Cerrada"}
            note={caja ? `desde ${dateTime(caja.abierto_en)}` : <Link href="/cajas">Abrir caja</Link>}
          />
        </section>

        <div className="grid-2">
          <section className="card" aria-labelledby="rec">
            <div className="card-h">
              <h2 id="rec">Recuperación de la inversión</h2>
              <span className="muted small">{num(todo.unidades)} de {num(ingresado)} unidades vendidas</span>
            </div>
            <p style={{ fontSize: 30, fontWeight: 800, color: "var(--verde)" }}>{money(todo.total)}</p>
            <p className="muted">de {money(invertido)} invertidos · {percent(recuperado)} recuperado</p>
            <div className="meter"><i style={{ width: `${Math.min(100, recuperado * 100)}%` }} /></div>
            <table>
              <tbody>
                <tr><td>Falta por recuperar</td><td className="num">{money(Math.max(0, invertido - todo.total))}</td></tr>
                <tr><td>Costo de lo vendido</td><td className="num">{money(todo.costo)}</td></tr>
                <tr><td>Ganancia bruta real <span className="muted small">(ventas − costo)</span></td><td className="num pos"><b>{money(todo.ganancia)}</b></td></tr>
                <tr><td>Venta potencial de lo que queda</td><td className="num">{money(porVender)}</td></tr>
                <tr><td>Ganancia potencial de lo que queda</td><td className="num">{money(porVender - valorCosto)}</td></tr>
              </tbody>
            </table>
          </section>

          <section className="card" aria-labelledby="reab">
            <div className="card-h">
              <h2 id="reab">Por reabastecer</h2>
              <Link href="/existencias" className="small">Registrar compra →</Link>
            </div>
            {reabastecer.length === 0 ? (
              <p className="muted">Todo en orden: ningún producto está en su mínimo.</p>
            ) : (
              <table>
                <thead><tr><th>Producto</th><th className="num">Quedan</th><th className="num">Mínimo</th></tr></thead>
                <tbody>
                  {reabastecer.map((p) => (
                    <tr key={p.id}>
                      <td>{p.nombre}</td>
                      <td className="num"><StockPill existencia={p.existencia} minimo={p.stock_minimo} /></td>
                      <td className="num muted">{p.stock_minimo}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        </div>

        <div className="grid-2">
          <section className="card" aria-labelledby="lug">
            <div className="card-h"><h2 id="lug">Ventas por lugar</h2><Link href="/reportes" className="small">Ver reportes →</Link></div>
            <Bars rows={todo.porLugar.slice(0, 8).map((l) => ({ name: l.name, value: l.value, note: `${l.unidades} u.` }))} format={money} />
          </section>
          <section className="card" aria-labelledby="top">
            <div className="card-h"><h2 id="top">Lo más vendido</h2></div>
            <Bars
              tone="cafe"
              rows={[...todo.porProducto].sort((a, b) => b.unidades - a.unidades).slice(0, 8).map((p) => ({ name: nombreFila(p, nombre), value: p.unidades, note: money(p.total) }))}
              format={(n) => `${num(n)} u.`}
            />
          </section>
        </div>
      </main>
    </>
  );
}
