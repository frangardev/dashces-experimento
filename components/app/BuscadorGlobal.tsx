"use client";

import Link from "next/link";
import { useId, useMemo, useRef, useState } from "react";
import { SearchInput } from "@dashces/ui";
import { hrefEmpresa, hrefOportunidad } from "@/lib/rutas";
import { useCrm } from "@/lib/store";

interface Resultado {
  id: string;
  tipo: "Empresa" | "Contacto" | "Oportunidad";
  titulo: string;
  detalle: string;
  href: string;
}

const MAX = 8;

const normalizar = (t: string) =>
  t
    .toLocaleLowerCase("es-MX")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

export function BuscadorGlobal() {
  const { datos, carga } = useCrm();
  const [consulta, setConsulta] = useState("");
  const [abierto, setAbierto] = useState(false);
  const contenedor = useRef<HTMLDivElement>(null);
  const idResultados = useId();

  const resultados = useMemo<Resultado[]>(() => {
    const q = normalizar(consulta.trim());
    if (q.length < 2 || carga !== "listo") return [];
    const coincide = (...campos: (string | null | undefined)[]) => campos.some((c) => c && normalizar(c).includes(q));
    const empresas = new Map(datos.empresas.map((e) => [e.id, e]));

    const deEmpresas: Resultado[] = datos.empresas
      .filter((e) => coincide(e.nombre, e.industria, e.sitioWeb))
      .map((e) => ({ id: e.id, tipo: "Empresa", titulo: e.nombre, detalle: `${e.industria} · ${e.estado}`, href: hrefEmpresa(e.id) }));
    const deContactos: Resultado[] = datos.contactos
      .filter((c) => coincide(c.nombre, c.correo, c.puesto))
      .map((c) => ({
        id: c.id,
        tipo: "Contacto",
        titulo: c.nombre,
        detalle: [c.puesto, empresas.get(c.empresaId)?.nombre].filter(Boolean).join(" · "),
        href: hrefEmpresa(c.empresaId),
      }));
    const deOportunidades: Resultado[] = datos.oportunidades
      .filter((o) => coincide(o.nombre, empresas.get(o.empresaId)?.nombre))
      .map((o) => ({ id: o.id, tipo: "Oportunidad", titulo: o.nombre, detalle: o.etapa, href: hrefOportunidad(o.id) }));

    return [...deEmpresas, ...deContactos, ...deOportunidades];
  }, [consulta, datos, carga]);

  const visibles = resultados.slice(0, MAX);
  const mostrar = abierto && consulta.trim().length >= 2;

  return (
    <div
      ref={contenedor}
      className="relative min-w-0 flex-1"
      onBlur={(e) => {
        if (!contenedor.current?.contains(e.relatedTarget as Node | null)) setAbierto(false);
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") setAbierto(false);
      }}
    >
      <SearchInput
        label="Buscar empresas, contactos y oportunidades"
        placeholder="Buscar empresa, contacto u oportunidad"
        value={consulta}
        onValueChange={(v) => {
          setConsulta(v);
          setAbierto(true);
        }}
        onFocus={() => setAbierto(true)}
        aria-controls={mostrar ? idResultados : undefined}
      />
      {mostrar && (
        <div
          id={idResultados}
          className="absolute inset-x-0 top-full z-30 mt-2 overflow-hidden rounded-card bg-surface-raised p-2 shadow-lg"
        >
          <p className="sr-only" role="status">
            {resultados.length === 0 ? "Sin resultados" : `${resultados.length} resultados`}
          </p>
          {visibles.length === 0 ? (
            <p className="px-3 py-2 text-label text-text-muted">Nada coincide con “{consulta.trim()}”.</p>
          ) : (
            <ul className="flex flex-col">
              {visibles.map((r) => (
                <li key={`${r.tipo}-${r.id}`}>
                  <Link
                    href={r.href}
                    onClick={() => setAbierto(false)}
                    className="flex items-baseline justify-between gap-3 rounded-control px-3 py-2 outline-none hover:bg-surface-hover focus-visible:ring-2 focus-visible:ring-focus-ring"
                  >
                    <span className="min-w-0 truncate">
                      <span className="text-label-strong text-text">{r.titulo}</span>
                      {r.detalle && <span className="text-caption text-text-muted"> · {r.detalle}</span>}
                    </span>
                    <span className="shrink-0 text-caption text-text-muted">{r.tipo}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {resultados.length > MAX && (
            <p className="px-3 pt-1 text-caption text-text-muted">
              {resultados.length - MAX} resultados más. Escribe más para afinar.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
