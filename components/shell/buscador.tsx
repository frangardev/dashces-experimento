"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { normalizar } from "@/lib/formato";
import { enlaceEmpresa, enlaceOportunidad } from "@/lib/consultas";
import { useEstadoDatos } from "@/lib/store";
import { useClickFuera } from "@/components/use-click-fuera";

interface Resultado {
  grupo: "Empresas" | "Contactos" | "Oportunidades";
  id: string;
  titulo: string;
  detalle: string;
  href: string;
}

const POR_GRUPO = 5;

export function Buscador() {
  const estado = useEstadoDatos();
  const router = useRouter();
  const [texto, setTexto] = useState("");
  const [abierto, setAbierto] = useState(false);
  const [indice, setIndice] = useState(0);
  const contenedor = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const cerrar = useCallback(() => setAbierto(false), []);
  useClickFuera(contenedor, cerrar, abierto);

  // Atajo "/" para enfocar el buscador.
  useEffect(() => {
    const alTecla = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key === "/" && !["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName) && !t.isContentEditable) {
        e.preventDefault();
        input.current?.focus();
      }
    };
    window.addEventListener("keydown", alTecla);
    return () => window.removeEventListener("keydown", alTecla);
  }, []);

  const resultados = useMemo<Resultado[]>(() => {
    const q = normalizar(texto);
    if (q.length < 2 || estado.estado !== "listo") return [];
    const d = estado.datos;
    const coincide = (...campos: (string | null | undefined)[]) =>
      campos.some((c) => c && normalizar(c).includes(q));
    const nombreEmpresa = (id: string) => d.empresas.find((e) => e.id === id)?.nombre ?? "";

    const empresas = d.empresas
      .filter((e) => coincide(e.nombre, e.sitioWeb, e.industria))
      .slice(0, POR_GRUPO)
      .map<Resultado>((e) => ({
        grupo: "Empresas",
        id: e.id,
        titulo: e.nombre,
        detalle: `${e.estado} · ${e.industria}`,
        href: enlaceEmpresa(e.id),
      }));
    const contactos = d.contactos
      .filter((c) => coincide(c.nombre, c.correo, c.puesto))
      .slice(0, POR_GRUPO)
      .map<Resultado>((c) => ({
        grupo: "Contactos",
        id: c.id,
        titulo: c.nombre,
        detalle: `${c.puesto} · ${nombreEmpresa(c.empresaId)}`,
        href: enlaceEmpresa(c.empresaId),
      }));
    const oportunidades = d.oportunidades
      .filter((o) => coincide(o.nombre, nombreEmpresa(o.empresaId)))
      .slice(0, POR_GRUPO)
      .map<Resultado>((o) => ({
        grupo: "Oportunidades",
        id: o.id,
        titulo: o.nombre,
        detalle: o.etapa,
        href: enlaceOportunidad(o.id),
      }));
    return [...empresas, ...contactos, ...oportunidades];
  }, [texto, estado]);

  function ir(r: Resultado) {
    router.push(r.href);
    setAbierto(false);
    setTexto("");
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  }

  function alTecla(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setAbierto(true);
      setIndice((i) => Math.min(i + 1, resultados.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setIndice((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter" && resultados[indice]) {
      e.preventDefault();
      ir(resultados[indice]);
    }
  }

  const mostrar = abierto && normalizar(texto).length >= 2;

  return (
    <div ref={contenedor} className="relative w-full max-w-md">
      <svg viewBox="0 0 20 20" fill="currentColor" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" aria-hidden>
        <path fillRule="evenodd" d="M9 3.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11ZM2 9a7 7 0 1 1 12.45 4.39l3.08 3.08a.75.75 0 1 1-1.06 1.06l-3.08-3.08A7 7 0 0 1 2 9Z" clipRule="evenodd" />
      </svg>
      <input
        ref={input}
        type="search"
        role="combobox"
        aria-expanded={mostrar}
        aria-controls="buscador-resultados"
        aria-label="Buscar empresas, contactos y oportunidades"
        placeholder="Buscar empresas, contactos, oportunidades…"
        className="w-full rounded-md border border-slate-300 bg-white py-2 pl-9 pr-8 text-sm placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        value={texto}
        onChange={(e) => {
          setTexto(e.target.value);
          setIndice(0);
          setAbierto(true);
        }}
        onFocus={() => setAbierto(true)}
        onKeyDown={alTecla}
      />
      <kbd className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded border border-slate-200 px-1.5 text-xs text-slate-400 sm:block">
        /
      </kbd>
      {mostrar && (
        <div
          id="buscador-resultados"
          role="listbox"
          className="absolute left-0 right-0 top-full z-30 mt-1 max-h-96 overflow-y-auto rounded-lg border border-slate-200 bg-white py-1 shadow-lg"
        >
          {resultados.length === 0 ? (
            <p className="px-3 py-3 text-sm text-slate-500">Sin resultados para «{texto.trim()}».</p>
          ) : (
            resultados.map((r, i) => (
              <div key={`${r.grupo}-${r.id}`}>
                {(i === 0 || resultados[i - 1].grupo !== r.grupo) && (
                  <p className="px-3 pb-1 pt-2 text-xs font-semibold uppercase tracking-wide text-slate-400">{r.grupo}</p>
                )}
                <button
                  type="button"
                  role="option"
                  aria-selected={i === indice}
                  onMouseEnter={() => setIndice(i)}
                  onClick={() => ir(r)}
                  className={`block w-full px-3 py-2 text-left ${i === indice ? "bg-indigo-50" : ""}`}
                >
                  <span className="block text-sm font-medium text-slate-900">{r.titulo}</span>
                  <span className="block text-xs text-slate-500">{r.detalle}</span>
                </button>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
