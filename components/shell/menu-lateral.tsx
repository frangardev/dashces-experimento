"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ENTRADAS = [
  { href: "/", etiqueta: "Hoy", icono: "M8 2v3m8-3v3M3.5 9h17M5 4.5h14A1.5 1.5 0 0 1 20.5 6v13a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 19V6A1.5 1.5 0 0 1 5 4.5Z" },
  { href: "/metricas", etiqueta: "Métricas", icono: "M4 20V10m6 10V4m6 16v-7m4 7H3" },
  { href: "/empresas", etiqueta: "Empresas", icono: "M4 21V5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v16m0-10h4a1 1 0 0 1 1 1v9M3 21h18M8 8h3m-3 4h3m-3 4h3" },
  { href: "/pipeline", etiqueta: "Pipeline", icono: "M4 5h4v14H4zm6 0h4v9h-4zm6 0h4v5h-4z" },
  { href: "/proyectos", etiqueta: "Proyectos", icono: "M3 7.5A1.5 1.5 0 0 1 4.5 6H9l2 2h8.5A1.5 1.5 0 0 1 21 9.5v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5v-11Z" },
];

function Icono({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" className="size-5 shrink-0" aria-hidden>
      <path d={d} />
    </svg>
  );
}

function activa(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  if (href === "/pipeline" && pathname.startsWith("/oportunidades")) return true;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function MenuLateral() {
  const pathname = usePathname();
  return <Navegacion pathname={pathname} />;
}

/** Versión sin ruta activa, para el fallback de Suspense. */
export function Navegacion({ pathname }: { pathname: string | null }) {
  return (
    <nav aria-label="Principal" className="flex flex-col gap-1 px-3">
      {ENTRADAS.map((e) => {
        const esActiva = pathname !== null && activa(pathname, e.href);
        return (
          <Link
            key={e.href}
            href={e.href}
            aria-current={esActiva ? "page" : undefined}
            className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium ${
              esActiva
                ? "bg-indigo-50 text-indigo-700"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            }`}
          >
            <Icono d={e.icono} />
            {e.etiqueta}
          </Link>
        );
      })}
      <span
        className="mt-4 flex cursor-not-allowed items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-slate-400"
        title="Próximamente"
      >
        <Icono d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm7.4-3a7.4 7.4 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7.6 7.6 0 0 0-2-1.2L14.5 3h-4l-.4 2.6a7.6 7.6 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6a7.4 7.4 0 0 0 0 2.4l-2 1.6 2 3.4 2.4-1a7.6 7.6 0 0 0 2 1.2l.4 2.6h4l.4-2.6a7.6 7.6 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2Z" />
        Ajustes
        <span className="ml-auto rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
          Pronto
        </span>
      </span>
    </nav>
  );
}
