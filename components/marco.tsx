"use client";

// Estructura común de las vistas: navegación lateral, buscador global y botón Nuevo.

import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import { BarChart3, Building2, FolderKanban, House, KanbanSquare, Plus, Settings } from "lucide-react";
import { AppShell, Avatar, Button, SearchInput, Sidebar, ToastProvider, type SidebarSection } from "@dashces/ui";
import { HOY } from "@/lib/datos";
import { ProveedorCRM, useCRM } from "@/lib/estado";
import { rutaEmpresa, rutaOportunidad } from "@/lib/consultas";
import { ProveedorPanel, usePanel } from "@/components/panel-nuevo";

export type Destino = "hoy" | "metricas" | "empresas" | "pipeline" | "proyectos";

export function Marco({ actual, children }: { actual: Destino; children: ReactNode }) {
  return (
    <ToastProvider>
      <ProveedorCRM>
        <ProveedorPanel>
          <Estructura actual={actual}>{children}</Estructura>
        </ProveedorPanel>
      </ProveedorCRM>
    </ToastProvider>
  );
}

const MARCA = "Estudio";

function Estructura({ actual, children }: { actual: Destino; children: ReactNode }) {
  const { datos, carga } = useCRM();
  const { abrir } = usePanel();

  const pendientesHoy =
    carga === "listo"
      ? datos.tareas.filter((t) => t.estado === "Pendiente" && t.vencimiento <= HOY).length
      : undefined;

  const secciones: SidebarSection[] = [
    {
      id: "principal",
      items: [
        { id: "hoy", label: "Hoy", icon: House, href: "/", count: pendientesHoy || undefined },
        { id: "metricas", label: "Métricas", icon: BarChart3, href: "/metricas" },
      ],
    },
    {
      id: "ventas",
      label: "Ventas",
      items: [
        { id: "empresas", label: "Empresas", icon: Building2, href: "/empresas" },
        { id: "pipeline", label: "Pipeline", icon: KanbanSquare, href: "/pipeline" },
        { id: "proyectos", label: "Proyectos", icon: FolderKanban, href: "/proyectos" },
      ],
    },
    {
      id: "cuenta",
      label: "Cuenta",
      items: [{ id: "ajustes", label: "Ajustes", icon: Settings }],
    },
  ];

  return (
    <AppShell
      brand={
        <span className="flex items-center gap-2">
          <Avatar name={MARCA} decorative /> {MARCA}
        </span>
      }
      sidebar={
        <Sidebar
          brand={{ name: MARCA, logo: <Avatar name={MARCA} size="lg" decorative /> }}
          sections={secciones}
          currentId={actual}
          linkAs={Link}
          footer={({ collapsed }) => (
            <span className="flex items-center gap-3">
              <Avatar name="Fran" size="lg" decorative />
              {!collapsed && <span className="truncate text-label">Fran</span>}
            </span>
          )}
        />
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Buscador />
        <Button icon={Plus} onClick={() => abrir({ tipo: "empresa" })}>
          Nuevo
        </Button>
      </div>
      {children}
    </AppShell>
  );
}

interface Resultado {
  id: string;
  tipo: "Empresa" | "Contacto" | "Oportunidad";
  nombre: string;
  detalle: string;
  href: string;
}

function normalizar(texto: string): string {
  return texto.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

function Buscador() {
  const { datos } = useCRM();
  const [consulta, setConsulta] = useState("");
  const [abierto, setAbierto] = useState(false);

  const resultados = useMemo<Resultado[]>(() => {
    const q = normalizar(consulta.trim());
    if (q.length < 2) return [];
    const nombreEmpresa = new Map(datos.empresas.map((e) => [e.id, e.nombre]));
    const coincide = (...campos: string[]) => campos.some((c) => normalizar(c).includes(q));
    const empresas: Resultado[] = datos.empresas
      .filter((e) => coincide(e.nombre, e.sitioWeb, e.industria))
      .map((e) => ({ id: e.id, tipo: "Empresa", nombre: e.nombre, detalle: `${e.industria} · ${e.estado}`, href: rutaEmpresa(e.id) }));
    const contactos: Resultado[] = datos.contactos
      .filter((c) => coincide(c.nombre, c.correo, c.puesto))
      .map((c) => ({
        id: c.id,
        tipo: "Contacto",
        nombre: c.nombre,
        detalle: `${c.puesto} · ${nombreEmpresa.get(c.empresaId) ?? ""}`,
        href: rutaEmpresa(c.empresaId),
      }));
    const oportunidades: Resultado[] = datos.oportunidades
      .filter((o) => coincide(o.nombre))
      .map((o) => ({ id: o.id, tipo: "Oportunidad", nombre: o.nombre, detalle: o.etapa, href: rutaOportunidad(o.id) }));
    return [...empresas.slice(0, 4), ...contactos.slice(0, 3), ...oportunidades.slice(0, 4)];
  }, [consulta, datos]);

  const mostrar = abierto && consulta.trim().length >= 2;

  return (
    <div
      className="relative w-full md:max-w-widget"
      onFocus={() => setAbierto(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setAbierto(false);
      }}
    >
      <SearchInput
        label="Buscar empresas, contactos y oportunidades"
        placeholder="Buscar empresas, contactos y oportunidades"
        value={consulta}
        onValueChange={(v) => {
          setConsulta(v);
          setAbierto(true);
        }}
      />
      {mostrar && (
        <div className="absolute inset-x-0 top-full z-20 mt-2 rounded-card bg-surface p-2 shadow-overlay">
          {resultados.length === 0 ? (
            <p className="px-3 py-2 text-label text-text-muted" role="status">
              Nada coincide con “{consulta.trim()}”.
            </p>
          ) : (
            <ul aria-label="Resultados de búsqueda" className="flex flex-col">
              {resultados.map((r) => (
                <li key={`${r.tipo}-${r.id}`}>
                  <Link
                    href={r.href}
                    onClick={() => setAbierto(false)}
                    className="flex items-center justify-between gap-3 rounded-row px-3 py-2 hover:bg-surface-hover focus-visible:bg-surface-hover"
                  >
                    <span className="flex min-w-0 flex-col">
                      <span className="truncate text-body-strong text-text">{r.nombre}</span>
                      <span className="truncate text-caption text-text-muted">{r.detalle}</span>
                    </span>
                    <span className="shrink-0 text-label-sm text-text-muted">{r.tipo}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
