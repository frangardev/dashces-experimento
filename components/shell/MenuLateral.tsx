"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { rutas } from "@/lib/rutas";

const ENTRADAS = [
  { nombre: "Hoy", href: rutas.hoy },
  { nombre: "Métricas", href: rutas.metricas },
  { nombre: "Empresas", href: rutas.empresas },
  { nombre: "Pipeline", href: rutas.pipeline },
  { nombre: "Proyectos", href: rutas.proyectos },
] as const;

function claseEntrada(activa: boolean) {
  return `block rounded-md px-3 py-2 text-sm font-medium ${
    activa ? "bg-zinc-200/70 text-zinc-900" : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
  }`;
}

function Entradas({ activa }: { activa: string | null }) {
  return (
    <ul className="space-y-0.5">
      {ENTRADAS.map((e) => (
        <li key={e.href}>
          <Link href={e.href} className={claseEntrada(activa === e.href)} aria-current={activa === e.href ? "page" : undefined}>
            {e.nombre}
          </Link>
        </li>
      ))}
      <li>
        <span className="block cursor-not-allowed px-3 py-2 text-sm font-medium text-zinc-400" title="Próximamente">
          Ajustes
        </span>
      </li>
    </ul>
  );
}

function EntradasConRutaActiva() {
  const ruta = usePathname();
  const activa =
    ruta === "/"
      ? rutas.hoy
      : ruta.startsWith("/oportunidades")
        ? rutas.pipeline
        : (ENTRADAS.find((e) => e.href !== "/" && ruta.startsWith(e.href))?.href ?? null);
  return <Entradas activa={activa} />;
}

export function MenuLateral() {
  return (
    <nav aria-label="Principal" className="flex flex-col gap-6 px-3 py-5">
      <span className="px-3 text-base font-semibold tracking-tight text-zinc-900">CRM</span>
      {/* usePathname puede suspender en rutas con parámetros dinámicos (Cache Components). */}
      <Suspense fallback={<Entradas activa={null} />}>
        <EntradasConRutaActiva />
      </Suspense>
    </nav>
  );
}
