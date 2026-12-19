"use client";

// Buscador de empresas, contactos y oportunidades, presente en todas las páginas.
import { useId, useMemo, useState, type FocusEvent } from "react";
import Link from "next/link";
import { SearchInput } from "@dashces/ui";
import { useCrm } from "@/lib/estado";
import { rutaEmpresa, rutaOportunidad } from "@/lib/consultas";

interface Resultado {
  id: string;
  titulo: string;
  detalle: string;
  href: string;
}

const MAXIMO = 5;

function normalizar(texto: string): string {
  return texto.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

export function Buscador() {
  const { datos: d } = useCrm();
  const [consulta, setConsulta] = useState("");
  const [abierto, setAbierto] = useState(false);
  const idResultados = useId();

  const grupos = useMemo(() => {
    const q = normalizar(consulta.trim());
    if (q.length < 2) return [];
    const coincide = (...textos: string[]) => textos.some((t) => normalizar(t).includes(q));
    const nombreEmpresa = (id: string) => d.empresas.find((e) => e.id === id)?.nombre ?? "";

    const empresas: Resultado[] = d.empresas
      .filter((e) => coincide(e.nombre, e.industria, e.sitioWeb))
      .slice(0, MAXIMO)
      .map((e) => ({
        id: e.id,
        titulo: e.nombre,
        detalle: [e.industria, e.estado].filter(Boolean).join(" · "),
        href: rutaEmpresa(e.id),
      }));
    const contactos: Resultado[] = d.contactos
      .filter((c) => coincide(c.nombre, c.correo, c.puesto))
      .slice(0, MAXIMO)
      .map((c) => ({
        id: c.id,
        titulo: c.nombre,
        detalle: [c.puesto, nombreEmpresa(c.empresaId)].filter(Boolean).join(" · "),
        href: rutaEmpresa(c.empresaId),
      }));
    const oportunidades: Resultado[] = d.oportunidades
      .filter((o) => coincide(o.nombre, nombreEmpresa(o.empresaId)))
      .slice(0, MAXIMO)
      .map((o) => ({
        id: o.id,
        titulo: o.nombre,
        detalle: o.etapa,
        href: rutaOportunidad(o.id),
      }));

    return [
      { titulo: "Empresas", resultados: empresas },
      { titulo: "Contactos", resultados: contactos },
      { titulo: "Oportunidades", resultados: oportunidades },
    ].filter((g) => g.resultados.length > 0);
  }, [consulta, d]);

  const total = grupos.reduce((n, g) => n + g.resultados.length, 0);
  const mostrar = abierto && consulta.trim().length >= 2;

  function alSalir(evento: FocusEvent<HTMLDivElement>) {
    if (!evento.currentTarget.contains(evento.relatedTarget as Node | null)) setAbierto(false);
  }

  function limpiar() {
    setConsulta("");
    setAbierto(false);
  }

  return (
    <div className="relative w-full" onFocus={() => setAbierto(true)} onBlur={alSalir}>
      <SearchInput
        label="Buscar empresas, contactos y oportunidades"
        placeholder="Buscar empresa, contacto u oportunidad"
        value={consulta}
        onValueChange={(v) => {
          setConsulta(v);
          setAbierto(true);
        }}
        aria-controls={mostrar ? idResultados : undefined}
      />
      <p className="sr-only" role="status">
        {mostrar ? `${total} resultados` : ""}
      </p>
      {mostrar && (
        <div
          id={idResultados}
          className="absolute inset-x-0 top-full z-20 mt-2 flex flex-col gap-3 rounded-panel bg-surface p-2 shadow-overlay"
        >
          {grupos.length === 0 ? (
            <p className="px-3 py-2 text-label text-text-muted">
              Nada coincide con “{consulta.trim()}”.
            </p>
          ) : (
            grupos.map((g) => (
              <section key={g.titulo} aria-label={g.titulo} className="flex flex-col gap-1">
                <h2 className="px-3 pt-1 text-caption text-text-muted">{g.titulo}</h2>
                <ul className="flex flex-col">
                  {g.resultados.map((r) => (
                    <li key={r.id}>
                      <Link
                        href={r.href}
                        onClick={limpiar}
                        className="flex flex-col rounded-row px-3 py-2 hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-focus-ring"
                      >
                        <span className="text-label-strong text-text">{r.titulo}</span>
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
