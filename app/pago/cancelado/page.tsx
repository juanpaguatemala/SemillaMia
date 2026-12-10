import type { Metadata } from "next";

export const metadata: Metadata = { title: "Pago no completado" };

export default function Cancelado() {
  return (
    <main className="login">
      <div className="card" style={{ textAlign: "center" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.png" alt="Semilla Mía — Snacks naturales y deliciosos" width={900} height={300} />
        <h1>El pago no se completó</h1>
        <p className="muted">No se hizo ningún cargo. Puedes volver a abrir el link que te enviamos para intentarlo otra vez.</p>
      </div>
    </main>
  );
}
