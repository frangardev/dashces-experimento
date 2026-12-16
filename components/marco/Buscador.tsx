"use client";

import Link from "next/link";
import { useId, useMemo, useRef, useState } from "react";
import { SearchInput } from "@dashces/ui";
import { useDatos } from "@/lib/crm";

const MAX_POR_GRUPO = 5;

function normalizar(texto: string): string {
  return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

interface Resultado {
  id: string;
  titulo: string;
  detalle: string;
  href: string;
}

/** Busca empresas, contactos y oportunidades y lleva al registro. */
export function Buscador() {
  const datos = useDatos();
  const [consulta, setConsulta] = useState("");
  const [abierto, setAbierto] = useState(false);
  const contenedor = useRef<HTMLDivElement>(null);
  const idResultados = useId();

  const grupos = useMemo(() => {
    const q = normalizar(consulta.trim());
    if (!datos || q.length < 2) return [];
    const coincide = (...textos: string[]) => textos.some((t) => normalizar(t).includes(q));
    const nombreEmpresa = (id: string) => datos.empresas.find((e) => e.id === id)?.nombre ?? "";

    const empresas: Resultado[] = datos.empresas
      .filter((e) => coincide(e.nombre, e.sitioWeb, e.industria))
      .map((e) => ({
        id: e.id,
        titulo: e.nombre,
        detalle: `${e.estado} · ${e.industria}`,
        href: `/empresas?empresa=${e.id}`,
      }));
    const contactos: Resultado[] = datos.contactos
      .filter((c) => coincide(c.nombre, c.correo, c.puesto))
      .map((c) => ({
        id: c.id,
        titulo: c.nombre,
        detalle: `${c.puesto} · ${nombreEmpresa(c.empresaId)}`,
        href: `/empresas?empresa=${c.empresaId}`,
      }));
    const oportunidades: Resultado[] = datos.oportunidades
      .filter((o) => coincide(o.nombre, nombreEmpresa(o.empresaId)))
      .map((o) => ({
        id: o.id,
        titulo: o.nombre,
        detalle: o.etapa,
        href: `/oportunidades/${o.id}`,
      }));

    return [
      { titulo: "Empresas", resultados: empresas },
      { titulo: "Contactos", resultados: contactos },
      { titulo: "Oportunidades", resultados: oportunidades },
    ].filter((g) => g.resultados.length > 0);
  }, [consulta, datos]);

  const mostrar = abierto && consulta.trim().length >= 2;

  return (
    <div
      ref={contenedor}
      className="relative w-full max-w-md"
      onFocus={() => setAbierto(true)}
      onBlur={(e) => {
        if (!contenedor.current?.contains(e.relatedTarget as Node | null)) setAbierto(false);
      }}
    >
      <SearchInput
        label="Buscar empresas, contactos y oportunidades"
        placeholder="Buscar empresa, contacto u oportunidad"
        value={consulta}
        onValueChange={(valor) => {
          setConsulta(valor);
          setAbierto(true);
        }}
        aria-controls={mostrar ? idResultados : undefined}
        aria-expanded={mostrar}
        disabled={!datos}
      />
      {mostrar && (
        <div
          id={idResultados}
          className="absolute inset-x-0 top-full z-30 mt-2 max-h-96 overflow-y-auto rounded-card bg-surface-raised p-2 shadow-overlay"
        >
          {grupos.length === 0 ? (
            <p className="px-3 py-2 text-body text-text-muted" role="status">
              Nada coincide con “{consulta.trim()}”.
            </p>
          ) : (
            grupos.map((grupo) => (
              <section key={grupo.titulo} aria-label={grupo.titulo} className="py-1">
                <h2 className="px-3 pb-1 text-label-sm text-text-muted">
                  {grupo.titulo}
                  {grupo.resultados.length > MAX_POR_GRUPO && ` · ${grupo.resultados.length}`}
                </h2>
                <ul>
                  {grupo.resultados.slice(0, MAX_POR_GRUPO).map((r) => (
                    <li key={r.id}>
                      <Link
                        href={r.href}
                        onClick={() => setAbierto(false)}
                        className="flex flex-col rounded-row px-3 py-2 hover:bg-surface-hover focus-visible:bg-surface-hover focus-visible:outline-2 focus-visible:outline-focus-ring"
                      >
                        <span className="text-body text-text">{r.titulo}</span>
                        <span className="text-caption text-text-muted">{r.detalle}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ))
          )}
        </div>
      )}
    </div>
  );
}
