"use client";

import Link from "next/link";
import { useId, useState, type FocusEvent } from "react";
import { Building2, Handshake, User, type LucideIcon } from "lucide-react";
import { SearchInput } from "@dashces/ui";
import { useCRM } from "@/lib/estado";
import { plural } from "@/lib/formato";

interface Resultado {
  id: string;
  titulo: string;
  detalle: string;
  href: string;
}

interface Grupo {
  id: string;
  titulo: string;
  icono: LucideIcon;
  resultados: Resultado[];
}

const MAXIMO_POR_GRUPO = 5;

function normalizar(texto: string): string {
  return texto.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

/** Buscador global de empresas, contactos y oportunidades. */
export function Buscador() {
  const crm = useCRM();
  const [consulta, setConsulta] = useState("");
  const [abierto, setAbierto] = useState(false);
  const idResultados = useId();

  const termino = normalizar(consulta.trim());
  const grupos: Grupo[] = [];
  if (termino.length >= 2 && crm.estado === "listo") {
    const { empresas, contactos, oportunidades } = crm.datos;
    const coincide = (...textos: string[]) => textos.some((t) => normalizar(t).includes(termino));
    const nombreEmpresa = (id: string) => empresas.find((e) => e.id === id)?.nombre ?? "";

    grupos.push(
      {
        id: "empresas",
        titulo: "Empresas",
        icono: Building2,
        resultados: empresas
          .filter((e) => coincide(e.nombre, e.industria, e.sitioWeb))
          .map((e) => ({
            id: e.id,
            titulo: e.nombre,
            detalle: [e.industria, e.estado === "Identificada" ? "Sin contacto" : e.estado]
              .filter(Boolean)
              .join(" · "),
            href: `/empresas?empresa=${e.id}`,
          })),
      },
      {
        id: "contactos",
        titulo: "Contactos",
        icono: User,
        resultados: contactos
          .filter((c) => coincide(c.nombre, c.puesto, c.correo))
          .map((c) => ({
            id: c.id,
            titulo: c.nombre,
            detalle: [c.puesto, nombreEmpresa(c.empresaId)].filter(Boolean).join(" · "),
            href: `/empresas?empresa=${c.empresaId}`,
          })),
      },
      {
        id: "oportunidades",
        titulo: "Oportunidades",
        icono: Handshake,
        resultados: oportunidades
          .filter((o) => coincide(o.nombre, nombreEmpresa(o.empresaId)))
          .map((o) => ({
            id: o.id,
            titulo: o.nombre,
            detalle: o.etapa,
            href: `/oportunidades/${o.id}`,
          })),
      },
    );
  }
  const visibles = grupos.filter((g) => g.resultados.length > 0);
  const total = visibles.reduce((suma, g) => suma + g.resultados.length, 0);
  const mostrar = abierto && termino.length >= 2;

  function alSalir(evento: FocusEvent<HTMLDivElement>) {
    if (!evento.currentTarget.contains(evento.relatedTarget)) setAbierto(false);
  }

  return (
    <div className="relative w-full max-w-widget" onFocus={() => setAbierto(true)} onBlur={alSalir}>
      <SearchInput
        label="Buscar empresas, contactos y oportunidades"
        placeholder="Buscar empresa, contacto u oportunidad"
        value={consulta}
        onValueChange={(valor) => {
          setConsulta(valor);
          setAbierto(true);
        }}
        aria-controls={idResultados}
      />
      <div
        id={idResultados}
        hidden={!mostrar}
        className="absolute inset-x-0 top-full z-20 mt-2 max-h-widget overflow-y-auto rounded-panel bg-surface p-2 shadow-overlay"
      >
        <p role="status" className="px-3 py-2 text-caption text-text-muted">
          {total === 0
            ? "Ningún resultado. Prueba con otro nombre."
            : plural(total, "resultado", "resultados")}
        </p>
        {visibles.map((grupo) => (
          <section key={grupo.id} aria-label={grupo.titulo} className="py-1">
            <h2 className="px-3 py-1 text-label-sm-strong text-text-muted">{grupo.titulo}</h2>
            <ul>
              {grupo.resultados.slice(0, MAXIMO_POR_GRUPO).map((r) => (
                <li key={r.id}>
                  <Link
                    href={r.href}
                    onClick={() => {
                      setConsulta("");
                      setAbierto(false);
                    }}
                    className="flex items-center gap-3 rounded-row px-3 py-2 transition-colors duration-(--ds-duration-fast) hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-focus-ring motion-reduce:transition-none"
                  >
                    <span className="flex size-control-sm shrink-0 items-center justify-center rounded-pill bg-surface-sunken text-text-muted">
                      <grupo.icono aria-hidden className="size-icon" strokeWidth={1.5} />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-label text-text">{r.titulo}</span>
                      <span className="block truncate text-caption text-text-muted">{r.detalle}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
