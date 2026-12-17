"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Building2, ChartColumn, FolderKanban, House, Plus, Settings, SquareKanban } from "lucide-react";
import { AppShell, Avatar, Button, Sidebar, ToastProvider, useToast, type SidebarSection } from "@dashces/ui";
import { HOY } from "@/lib/datos";
import { useCrm } from "@/lib/estado";
import { BuscadorGlobal } from "@/components/BuscadorGlobal";
import { PanelNuevoProvider, usePanelNuevo } from "@/components/PanelNuevo";

const MARCA = "Estudio";

function destinoActual(ruta: string): string {
  if (ruta === "/") return "hoy";
  if (ruta.startsWith("/oportunidades")) return "pipeline";
  return ruta.split("/")[1] ?? "hoy";
}

/** Estructura común de todas las páginas: menú lateral, buscador y botón Nuevo. */
export function Marco({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <PanelNuevoProvider>
        <MarcoInterno>{children}</MarcoInterno>
      </PanelNuevoProvider>
    </ToastProvider>
  );
}

function MarcoInterno({ children }: { children: ReactNode }) {
  const ruta = usePathname();
  const { estado } = useCrm();
  const { toast } = useToast();
  const { abrir } = usePanelNuevo();

  const pendientesHoy =
    estado.estado === "listo"
      ? estado.datos.tareas.filter((t) => t.estado === "Pendiente" && t.vencimiento <= HOY).length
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
        { id: "pipeline", label: "Pipeline", icon: SquareKanban, href: "/pipeline" },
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
          currentId={destinoActual(ruta)}
          linkAs={Link}
          onNavigate={(item) => {
            if (item.id === "ajustes") toast({ title: "Ajustes todavía no está disponible" });
          }}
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
        <BuscadorGlobal />
        <Button variant="secondary" icon={Plus} onClick={() => abrir()}>
          Nuevo
        </Button>
      </div>
      {children}
    </AppShell>
  );
}
