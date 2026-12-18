"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { AppShell, Avatar, Button, Sidebar, useToast, type SidebarSection } from "@dashces/ui";
import { ChartColumn, Building, Columns3, FolderKanban, House, Plus, Settings } from "lucide-react";
import { BuscadorGlobal } from "@/components/app/BuscadorGlobal";
import { usePanelNuevo } from "@/components/panel/PanelNuevo";
import { useCrm } from "@/lib/store";

const MARCA = "Estudio";

function destinoActual(ruta: string): string {
  if (ruta === "/") return "hoy";
  if (ruta.startsWith("/oportunidades")) return "pipeline";
  return ruta.split("/")[1] ?? "hoy";
}

export function MarcoApp({ children }: { children: ReactNode }) {
  const ruta = usePathname();
  const { datos, carga, hoy } = useCrm();
  const { toast } = useToast();
  const { abrir } = usePanelNuevo();

  const pendientesHoy =
    carga === "listo" ? datos.tareas.filter((t) => t.estado === "Pendiente" && t.vencimiento <= hoy).length : undefined;

  const secciones: SidebarSection[] = [
    {
      id: "principal",
      items: [
        { id: "hoy", label: "Hoy", icon: House, href: "/", count: pendientesHoy || undefined },
        { id: "metricas", label: "Métricas", icon: ChartColumn, href: "/metricas" },
        { id: "empresas", label: "Empresas", icon: Building, href: "/empresas" },
        { id: "pipeline", label: "Pipeline", icon: Columns3, href: "/pipeline" },
        { id: "proyectos", label: "Proyectos", icon: FolderKanban, href: "/proyectos" },
      ],
    },
    { id: "cuenta", items: [{ id: "ajustes", label: "Ajustes", icon: Settings }] },
  ];

  return (
    <AppShell
      brand={MARCA}
      sidebar={
        <Sidebar
          brand={{ name: MARCA, logo: <Avatar name={MARCA} decorative /> }}
          sections={secciones}
          currentId={destinoActual(ruta)}
          linkAs={Link}
          onNavigate={(item) => {
            if (item.id === "ajustes") toast({ title: "Ajustes todavía no está disponible" });
          }}
        />
      }
    >
      <div className="flex flex-wrap items-start gap-2">
        <BuscadorGlobal />
        <Button variant="secondary" icon={Plus} onClick={() => abrir("empresa")}>
          Nuevo
        </Button>
      </div>
      {children}
    </AppShell>
  );
}
