"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import {
  Building2,
  ChartColumn,
  FolderKanban,
  House,
  Kanban,
  Plus,
  Settings,
} from "lucide-react";
import { AppShell, Avatar, Button, Sidebar, ToastProvider, type SidebarSection } from "@dashces/ui";
import { PanelNuevoProvider, usePanelNuevo } from "@/components/nuevo/PanelNuevo";
import { HOY } from "@/lib/crm";
import { useCRM } from "@/lib/estado";
import { Buscador } from "./Buscador";

const MARCA = "CRM";
const USUARIO = "Fran";

function destinoActual(ruta: string): string {
  if (ruta === "/") return "hoy";
  if (ruta.startsWith("/oportunidades")) return "pipeline";
  return ruta.split("/")[1] ?? "hoy";
}

function BarraSuperior() {
  const { abrir } = usePanelNuevo();
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <Buscador />
      <Button variant="secondary" icon={Plus} onClick={() => abrir("tarea", {}, true)}>
        Nuevo
      </Button>
    </div>
  );
}

function Navegacion() {
  const ruta = usePathname();
  const crm = useCRM();
  // Conteo que pide acción: tareas pendientes que vencen hoy o ya vencieron.
  const pendientesHoy =
    crm.estado === "listo"
      ? crm.datos.tareas.filter((t) => t.estado === "Pendiente" && t.vencimiento <= HOY).length
      : undefined;

  const secciones: SidebarSection[] = [
    {
      id: "principal",
      items: [
        { id: "hoy", label: "Hoy", icon: House, href: "/", count: pendientesHoy || undefined },
        { id: "metricas", label: "Métricas", icon: ChartColumn, href: "/metricas" },
      ],
    },
    {
      id: "ventas",
      label: "Ventas",
      items: [
        { id: "empresas", label: "Empresas", icon: Building2, href: "/empresas" },
        { id: "pipeline", label: "Pipeline", icon: Kanban, href: "/pipeline" },
        { id: "proyectos", label: "Proyectos", icon: FolderKanban, href: "/proyectos" },
      ],
    },
    {
      id: "cuenta",
      label: "Cuenta",
      items: [{ id: "ajustes", label: "Ajustes", icon: Settings, href: "/ajustes" }],
    },
  ];

  return (
    <Sidebar
      brand={{ name: MARCA, logo: <Avatar name={MARCA} size="lg" decorative /> }}
      sections={secciones}
      currentId={destinoActual(ruta)}
      linkAs={Link}
      footer={({ collapsed }) => (
        <span className="flex items-center gap-3">
          <Avatar name={USUARIO} size="lg" decorative />
          {!collapsed && <span className="truncate text-label">{USUARIO}</span>}
        </span>
      )}
    />
  );
}

/** Estructura común de todas las páginas: navegación, buscador y botón Nuevo. */
export function Shell({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <PanelNuevoProvider>
        <AppShell
          sidebar={<Navegacion />}
          brand={
            <span className="flex items-center gap-2">
              <Avatar name={MARCA} decorative /> {MARCA}
            </span>
          }
        >
          <BarraSuperior />
          {children}
        </AppShell>
      </PanelNuevoProvider>
    </ToastProvider>
  );
}
