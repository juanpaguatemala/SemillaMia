"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { logout } from "@/lib/actions";

const P = {
  inicio: "M3 11 12 4l9 7M5 10v10h14V10",
  vender: "M2 3h3l2.5 12h12L22 7H6M9 20h.01M18 20h.01",
  ventas: "M6 2h12v20l-3-2-3 2-3-2-3 2zM9 7h6M9 11h6M9 15h4",
  cajas: "M2 6h20v12H2zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5",
  productos: "M21 8 12 3 3 8v8l9 5 9-5zM3 8l9 5 9-5M12 13v8",
  existencias: "M12 3 2 8l10 5 10-5zM2 13l10 5 10-5",
  movimientos: "M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7",
  especiales: "M4 9h16l-1.5 11h-13zM8 9l4-6 4 6M9 13v4M15 13v4",
  pos: "M2 5h20v14H2zM2 10h20M6 15h4",
  facturas: "M14 2H6v20h12V6zM14 2v4h4M9 13h6M9 17h6M9 9h2",
  reportes: "M4 20V10M10 20V4M16 20v-7M22 20H2",
  menu: "M3 6h18M3 12h18M3 18h18",
};

function Icon({ d }: { d: string }) {
  return (
    <svg className="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

const LINKS = [
  { href: "/", label: "Inicio", icon: P.inicio },
  { href: "/vender", label: "Vender", icon: P.vender, cls: "vender" },
  { href: "/ventas", label: "Ventas", icon: P.ventas },
  { href: "/ventas-especiales", label: "Ventas especiales", icon: P.especiales },
  { href: "/cajas", label: "Cortes de caja", icon: P.cajas },
  { href: "/productos", label: "Productos", icon: P.productos },
  { href: "/existencias", label: "Existencias", icon: P.existencias },
  { href: "/movimientos", label: "Movimientos", icon: P.movimientos },
  { href: "/pos", label: "POS", icon: P.pos },
  { href: "/facturas", label: "Generar facturas", icon: P.facturas },
  { href: "/reportes", label: "Reportes", icon: P.reportes },
];

export function MenuButton() {
  return (
    <button
      type="button"
      className="menu-btn"
      aria-label="Abrir menú"
      onClick={() => window.dispatchEvent(new Event("sm-menu"))}
    >
      <Icon d={P.menu} />
    </button>
  );
}

export default function Sidebar() {
  const path = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const toggle = () => setOpen((o) => !o);
    window.addEventListener("sm-menu", toggle);
    return () => window.removeEventListener("sm-menu", toggle);
  }, []);
  useEffect(() => setOpen(false), [path]);

  const isOn = (href: string) => (href === "/" ? path === "/" : path === href || path.startsWith(href + "/"));

  return (
    <>
      {open && <div className="scrim" onClick={() => setOpen(false)} />}
      <aside className={`side${open ? " open" : ""}`} aria-label="Menú">
        <Link href="/" className="brand" aria-label="Inicio">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="Semilla Mía" width={900} height={300} />
        </Link>
        <nav>
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className={`${l.cls ?? ""}${isOn(l.href) ? " on" : ""}`}>
              <Icon d={l.icon} />
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="side-foot">
          <form action={logout}>
            <button type="submit">Salir</button>
          </form>
          <span>Semilla Mía · snacks naturales</span>
        </div>
      </aside>
    </>
  );
}
