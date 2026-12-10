import type { Metadata } from "next";
import LoginForm from "./LoginForm";

export const metadata: Metadata = { title: "Entrar" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <main className="login">
      <div className="card">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.png" alt="Semilla Mía — Snacks naturales y deliciosos" width={900} height={300} />
        <div>
          <h1>Bienvenidos</h1>
          <p className="muted">Escribe la contraseña para entrar al punto de venta.</p>
        </div>
        <LoginForm next={next ?? "/"} />
      </div>
    </main>
  );
}
