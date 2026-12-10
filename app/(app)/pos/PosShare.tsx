"use client";

import { useState } from "react";
import { money } from "@/lib/format";

export function whatsappUrl(url: string, concepto: string, monto: number, nombre?: string | null, telefono?: string | null) {
  const texto = `Hola${nombre ? ` ${nombre}` : ""}, te comparto el enlace para pagar «${concepto}» de Semilla Mía por ${money(monto)}:\n${url}\n\nPuedes pagar con tarjeta de forma segura a través de Recurrente. ¡Gracias!`;
  const digitos = (telefono ?? "").replace(/\D/g, "");
  const completo = digitos.length === 8 ? `502${digitos}` : digitos;
  return `https://wa.me/${completo}?text=${encodeURIComponent(texto)}`;
}

/** Botones para compartir un link de cobro. */
export default function PosShare({
  url,
  concepto,
  monto,
  nombre,
  telefono,
  compact = false,
}: {
  url: string;
  concepto: string;
  monto: number;
  nombre?: string | null;
  telefono?: string | null;
  compact?: boolean;
}) {
  const [copiado, setCopiado] = useState(false);
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const t = document.createElement("textarea");
      t.value = url;
      document.body.appendChild(t);
      t.select();
      document.execCommand("copy");
      t.remove();
    }
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  };
  const size = compact ? "btn-sm" : "";
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
      <button type="button" onClick={copiar} className={`btn btn-light ${size}`}>
        {copiado ? "✓ Copiado" : "Copiar link"}
      </button>
      <a
        href={whatsappUrl(url, concepto, monto, nombre, telefono)}
        target="_blank"
        rel="noopener noreferrer"
        className={`btn ${size}`}
        style={{ background: "#25D366", color: "#fff" }}
      >
        Enviar por WhatsApp
      </a>
      {!compact && (
        <a href={url} target="_blank" rel="noopener noreferrer" className={`btn btn-light ${size}`}>
          Abrir
        </a>
      )}
    </div>
  );
}
