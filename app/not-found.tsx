import Link from "next/link";

export default function NotFound() {
  return (
    <main className="login">
      <div className="card">
        <h1>No encontramos esa página</h1>
        <p className="muted">Puede que la venta o el producto ya no exista.</p>
        <Link className="btn btn-primary" href="/">Ir al inicio</Link>
      </div>
    </main>
  );
}
