"use client";

import Link from "next/link";
import { useId, useState, type FocusEvent } from "react";
import { SearchInput } from "@dashces/ui";
import { useCrm } from "@/lib/estado";

interface Resultado {
  id: string;
  href: string;
  titulo: string;
  detalle: string;
}

const MAX_POR_GRUPO = 5;

function normalizar(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

/** Buscador de empresas, contactos y oportunidades, presente en todas las páginas. */
export function BuscadorGlobal() {
  const { estado } = useCrm();
  const [consulta, setConsulta] = useState("");
  const [abierto, setAbierto] = useState(false);
  const idResultados = useId();

  const q = normalizar(consulta.trim());
  const grupos: { titulo: string; resultados: Resultado[] }[] = [];

  if (q && estado.estado === "listo") {
    const { empresas, contactos, oportunidades } = estado.datos;
    const nombreEmpresa = new Map(empresas.map((e) => [e.id, e.nombre]));
    grupos.push(
      {
        titulo: "Empresas",
        resultados: empresas
          .filter((e) => normalizar(`${e.nombre} ${e.sitioWeb} ${e.industria}`).includes(q))
          .slice(0, MAX_POR_GRUPO)
          .map((e) => ({
            id: e.id,
            href: `/empresas?q=${encodeURIComponent(e.nombre)}`,
            titulo: e.nombre,
            detalle: [e.industria, e.estado].filter(Boolean).join(" · "),
          })),
      },
      {
        titulo: "Contactos",
        resultados: contactos
          .filter((c) => normalizar(`${c.nombre} ${c.correo} ${c.puesto}`).includes(q))
          .slice(0, MAX_POR_GRUPO)
          .map((c) => ({
            id: c.id,
            href: `/empresas?q=${encodeURIComponent(nombreEmpresa.get(c.empresaId) ?? "")}`,
            titulo: c.nombre,
            detalle: [c.puesto, nombreEmpresa.get(c.empresaId)].filter(Boolean).join(" · "),
          })),
      },
      {
        titulo: "Oportunidades",
        resultados: oportunidades
          .filter((o) => normalizar(`${o.nombre} ${nombreEmpresa.get(o.empresaId) ?? ""}`).includes(q))
          .slice(0, MAX_POR_GRUPO)
          .map((o) => ({
            id: o.id,
            href: `/oportunidades/${o.id}`,
            titulo: o.nombre,
            detalle: o.etapa,
          })),
      },
    );
  }

  const total = grupos.reduce((n, g) => n + g.resultados.length, 0);
  const mostrar = abierto && q.length > 0;

  const alSalir = (e: FocusEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget)) setAbierto(false);
  };

  const elegir = () => {
    setConsulta("");
    setAbierto(false);
  };

  return (
    <div className="relative w-full max-w-widget" onFocus={() => setAbierto(true)} onBlur={alSalir}>
      <SearchInput
        label="Buscar empresas, contactos y oportunidades"
        placeholder="Buscar empresa, contacto u oportunidad"
        value={consulta}
        onValueChange={(v) => {
          setConsulta(v);
          setAbierto(true);
        }}
        aria-controls={idResultados}
        aria-expanded={mostrar}
      />
      <div
        id={idResultados}
        role="region"
        aria-label="Resultados de búsqueda"
        hidden={!mostrar}
        className="absolute inset-x-0 top-full z-20 mt-2 flex flex-col gap-3 rounded-card bg-surface p-3 shadow-overlay"
      >
        <p role="status" className="px-2 pt-1 text-caption text-text-muted">
          {total === 0 ? "Sin resultados. Prueba con otro nombre." : `${total} ${total === 1 ? "resultado" : "resultados"}`}
        </p>
        {grupos
          .filter((g) => g.resultados.length > 0)
          .map((g) => (
            <div key={g.titulo} className="flex flex-col gap-1">
              <h2 className="px-2 text-label-sm-strong text-text-muted">{g.titulo}</h2>
              <ul className="flex flex-col">
                {g.resultados.map((r) => (
                  <li key={r.id}>
                    <Link
                      href={r.href}
                      onClick={elegir}
                      className="flex flex-col rounded-row px-2 py-2 hover:bg-surface-hover focus-visible:bg-surface-hover"
                    >
                      <span className="truncate text-body-strong text-text">{r.titulo}</span>
                      <span className="truncate text-caption text-text-muted">{r.detalle}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
      </div>
    </div>
  );
}
