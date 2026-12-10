import type { Metadata } from "next";
import Link from "next/link";
import { PageTop } from "@/components/ui";
import ProductoForm from "../ProductoForm";

export const metadata: Metadata = { title: "Nuevo producto" };

export default function NuevoProducto() {
  return (
    <>
      <PageTop title="Nuevo producto" actions={<Link className="btn btn-light" href="/productos">← Productos</Link>} />
      <main className="content"><ProductoForm /></main>
    </>
  );
}
