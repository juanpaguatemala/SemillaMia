import type { Metadata } from "next";
import Link from "next/link";
import { getCorteAbierto, getExistencias, getLugares } from "@/lib/db";
import { PageTop } from "@/components/ui";
import Pos from "./Pos";

export const metadata: Metadata = { title: "Vender" };

export default async function VenderPage() {
  const [existencias, lugares, caja] = await Promise.all([getExistencias(), getLugares(), getCorteAbierto()]);
  const productos = existencias
    .filter((p) => p.activo)
    .map((p) => ({ id: p.id, nombre: p.nombre, precio: p.precio, existencia: p.existencia, minimo: p.stock_minimo }));

  return (
    <>
      <PageTop
        title="Vender"
        actions={
          <span className="small muted">
            {caja ? "Caja abierta" : <>Caja cerrada · <Link href="/cajas">abrir</Link></>}
          </span>
        }
      />
      <main className="content">
        <Pos productos={productos} lugares={lugares} />
      </main>
    </>
  );
}
