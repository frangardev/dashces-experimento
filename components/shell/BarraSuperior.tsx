"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { rutas } from "@/lib/rutas";
import { useCRM } from "@/lib/store";
import { Boton, claseCampo } from "@/components/ui";
import { usePanel, type VistaPanel } from "@/components/panel/PanelProvider";

function normalizar(texto: string) {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
}

interface Resultado {
  id: string;
  grupo: "Empresas" | "Contactos" | "Oportunidades";
  titulo: string;
  detalle: string;
  href: string;
}

function Buscador() {
  const crm = useCRM();
  const [consulta, setConsulta] = useState("");
  const [abierto, setAbierto] = useState(false);
  const idLista = useId();
  const contenedor = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const alClic = (e: MouseEvent) => {
      if (!contenedor.current?.contains(e.target as Node)) setAbierto(false);
    };
    document.addEventListener("mousedown", alClic);
    return () => document.removeEventListener("mousedown", alClic);
  }, []);

  const q = normalizar(consulta.trim());
  let resultados: Resultado[] = [];
  if (q.length >= 2 && crm.estado === "listo") {
    const { empresas, contactos, oportunidades } = crm.datos;
    const nombreEmpresa = (id: string) => empresas.find((e) => e.id === id)?.nombre ?? "";
    resultados = [
      ...empresas
        .filter((e) => normalizar(`${e.nombre} ${e.sitioWeb} ${e.industria}`).includes(q))
        .slice(0, 5)
        .map<Resultado>((e) => ({
          id: e.id,
          grupo: "Empresas",
          titulo: e.nombre,
          detalle: `${e.estado} · ${e.industria}`,
          href: rutas.empresa(e.id),
        })),
      ...contactos
        .filter((c) => normalizar(`${c.nombre} ${c.correo} ${c.puesto}`).includes(q))
        .slice(0, 5)
        .map<Resultado>((c) => ({
          id: c.id,
          grupo: "Contactos",
          titulo: c.nombre,
          detalle: `${c.puesto} · ${nombreEmpresa(c.empresaId)}`,
          href: rutas.empresa(c.empresaId),
        })),
      ...oportunidades
        .filter((o) => normalizar(o.nombre).includes(q))
        .slice(0, 5)
        .map<Resultado>((o) => ({
          id: o.id,
          grupo: "Oportunidades",
          titulo: o.nombre,
          detalle: o.etapa,
          href: rutas.oportunidad(o.id),
        })),
    ];
  }

  const grupos = ["Empresas", "Contactos", "Oportunidades"] as const;

  return (
    <div ref={contenedor} className="relative w-full max-w-md">
      <input
        type="search"
        role="combobox"
        aria-expanded={abierto && q.length >= 2}
        aria-controls={idLista}
        aria-label="Buscar empresas, contactos y oportunidades"
        placeholder="Buscar empresas, contactos y oportunidades"
        className={claseCampo}
        value={consulta}
        onChange={(e) => {
          setConsulta(e.target.value);
          setAbierto(true);
        }}
        onFocus={() => setAbierto(true)}
        onKeyDown={(e) => e.key === "Escape" && setAbierto(false)}
      />
      {abierto && q.length >= 2 && (
        <div
          id={idLista}
          className="absolute inset-x-0 top-full z-30 mt-1 max-h-96 overflow-y-auto rounded-lg border border-zinc-200 bg-white py-2 shadow-lg"
        >
          {resultados.length === 0 ? (
            <p className="px-4 py-2 text-sm text-zinc-500">Sin resultados para “{consulta.trim()}”.</p>
          ) : (
            grupos.map((g) => {
              const items = resultados.filter((r) => r.grupo === g);
              if (items.length === 0) return null;
              return (
                <div key={g} className="py-1">
                  <p className="px-4 py-1 text-xs font-semibold uppercase tracking-wide text-zinc-500">{g}</p>
                  <ul>
                    {items.map((r) => (
                      <li key={r.id}>
                        <Link
                          href={r.href}
                          onClick={() => {
                            setAbierto(false);
                            setConsulta("");
                          }}
                          className="block px-4 py-1.5 hover:bg-zinc-50 focus:bg-zinc-50 focus:outline-none"
                        >
                          <span className="block text-sm text-zinc-900">{r.titulo}</span>
                          <span className="block text-xs text-zinc-500">{r.detalle}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}

const OPCIONES_NUEVO: { etiqueta: string; vista: VistaPanel }[] = [
  { etiqueta: "Nueva empresa", vista: { tipo: "nueva-empresa" } },
  { etiqueta: "Nueva oportunidad", vista: { tipo: "nueva-oportunidad" } },
  { etiqueta: "Nueva tarea", vista: { tipo: "nueva-tarea" } },
  { etiqueta: "Registrar actividad", vista: { tipo: "registrar-actividad" } },
];

function BotonNuevo() {
  const { abrir } = usePanel();
  const [abierto, setAbierto] = useState(false);
  const contenedor = useRef<HTMLDivElement>(null);
  const idMenu = useId();

  useEffect(() => {
    const alClic = (e: MouseEvent) => {
      if (!contenedor.current?.contains(e.target as Node)) setAbierto(false);
    };
    document.addEventListener("mousedown", alClic);
    return () => document.removeEventListener("mousedown", alClic);
  }, []);

  return (
    <div ref={contenedor} className="relative" onKeyDown={(e) => e.key === "Escape" && setAbierto(false)}>
      <Boton
        variante="primario"
        aria-haspopup="menu"
        aria-expanded={abierto}
        aria-controls={idMenu}
        onClick={() => setAbierto(!abierto)}
      >
        <span aria-hidden>＋</span> Nuevo
      </Boton>
      {abierto && (
        <ul
          id={idMenu}
          role="menu"
          className="absolute right-0 top-full z-30 mt-1 w-52 rounded-lg border border-zinc-200 bg-white py-1 shadow-lg"
        >
          {OPCIONES_NUEVO.map((o) => (
            <li key={o.etiqueta} role="none">
              <button
                type="button"
                role="menuitem"
                className="block w-full px-4 py-2 text-left text-sm text-zinc-800 hover:bg-zinc-50 focus:bg-zinc-50 focus:outline-none"
                onClick={() => {
                  setAbierto(false);
                  abrir(o.vista);
                }}
              >
                {o.etiqueta}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function BarraSuperior() {
  return (
    <header className="sticky top-0 z-20 flex items-center gap-4 border-b border-zinc-200 bg-white/90 px-6 py-3 backdrop-blur">
      <Buscador />
      <div className="ml-auto">
        <BotonNuevo />
      </div>
    </header>
  );
}
