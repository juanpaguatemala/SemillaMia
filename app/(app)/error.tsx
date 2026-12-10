"use client";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="content" style={{ paddingTop: 40 }}>
      <div className="card form-stack" style={{ maxWidth: 560 }}>
        <h1>Algo no salió bien</h1>
        <p className="muted">
          No se pudo cargar esta página. Si acabas de publicar la plataforma, revisa que las variables de entorno de
          Supabase estén puestas en Vercel y que ya corriste <b>schema.sql</b> y <b>seed.sql</b>.
        </p>
        {error.message && <p className="msg msg-bad">{error.message}</p>}
        <div><button className="btn btn-primary" onClick={reset}>Intentar de nuevo</button></div>
      </div>
    </main>
  );
}
