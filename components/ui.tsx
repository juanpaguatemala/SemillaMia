import { MenuButton } from "@/components/Sidebar";

export function PageTop({ title, actions }: { title: string; actions?: React.ReactNode }) {
  return (
    <header className="top">
      <MenuButton />
      <h1>{title}</h1>
      {actions && <div className="top-actions">{actions}</div>}
    </header>
  );
}

export function Kpi({
  label,
  value,
  note,
  highlight,
}: {
  label: string;
  value: React.ReactNode;
  note?: React.ReactNode;
  highlight?: boolean;
}) {
  return (
    <div className={`kpi${highlight ? " destacado" : ""}`}>
      <span>{label}</span>
      <strong>{value}</strong>
      {note && <small>{note}</small>}
    </div>
  );
}

export function Bars({
  rows,
  format,
  tone,
}: {
  rows: { name: string; value: number; note?: string }[];
  format: (n: number) => string;
  tone?: "cafe";
}) {
  const total = rows.reduce((s, r) => s + r.value, 0);
  const max = Math.max(1, ...rows.map((r) => r.value));
  if (rows.length === 0) return <p className="muted">Sin datos en este periodo.</p>;
  return (
    <div className="bars">
      {rows.map((r) => (
        <div className={`bar-row${tone ? " " + tone : ""}`} key={r.name}>
          <span className="name">
            {r.name}
            {r.note && <span className="muted small"> · {r.note}</span>}
          </span>
          <span className="val">
            {format(r.value)}
            <em>{total > 0 ? ((r.value / total) * 100).toFixed(1) : "0"}%</em>
          </span>
          <span className="track">
            <b style={{ width: `${(r.value / max) * 100}%` }} />
          </span>
        </div>
      ))}
    </div>
  );
}

export function StockPill({ existencia, minimo }: { existencia: number; minimo: number }) {
  if (existencia <= 0) return <span className="pill pill-bad">Agotado</span>;
  if (existencia <= minimo) return <span className="pill pill-warn">{existencia}</span>;
  return <span>{existencia}</span>;
}

export function Msg({ state }: { state: { error?: string; ok?: string } | null }) {
  if (state?.error) return <p className="msg msg-bad" role="alert">{state.error}</p>;
  if (state?.ok) return <p className="msg msg-ok" role="status">{state.ok}</p>;
  return null;
}
