"use client";

import { useState } from "react";

/** Botones para descargar el reporte en PDF y mandarlo por WhatsApp. */
export default function Acciones({ pdfUrl, archivo, resumen }: { pdfUrl: string; archivo: string; resumen: string }) {
  const [estado, setEstado] = useState<string | null>(null);

  const enviar = async () => {
    setEstado("Preparando el PDF…");
    try {
      const res = await fetch(pdfUrl);
      if (!res.ok) throw new Error("No se pudo generar el PDF.");
      const blob = await res.blob();
      const file = new File([blob], archivo, { type: "application/pdf" });
      // En el celular: compartir el archivo directo a WhatsApp.
      if (typeof navigator !== "undefined" && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: "Reporte de ventas · Semilla Mía", text: resumen });
        setEstado(null);
        return;
      }
      // En la computadora: descarga el PDF y abre WhatsApp con el resumen para adjuntarlo.
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = archivo;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.open(`https://wa.me/?text=${encodeURIComponent(resumen)}`, "_blank", "noopener");
      setEstado("Se descargó el PDF: adjúntalo en el chat de WhatsApp que se abrió.");
    } catch (e) {
      if ((e as Error)?.name === "AbortError") setEstado(null);
      else setEstado((e as Error).message || "No se pudo compartir.");
    }
  };

  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
      <a className="btn btn-dark btn-sm" href={pdfUrl}>Descargar PDF</a>
      <button type="button" className="btn btn-sm" style={{ background: "#25D366", color: "#fff" }} onClick={enviar}>
        Enviar por WhatsApp
      </button>
      {estado && <span className="small muted">{estado}</span>}
    </div>
  );
}
