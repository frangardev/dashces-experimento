"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import {
  CalendarCheck,
  ChartColumn,
  Building,
  SquareKanban,
  FolderKanban,
  Settings,
  Plus,
} from "lucide-react";
import { AppShell, Avatar, Button, Sidebar, ToastProvider, type SidebarSection } from "@dashces/ui";
import { CrmProvider, useCrm, useDatos } from "@/lib/crm";
import type { Config } from "@/lib/tipos";
import { PanelesProvider, usePaneles } from "@/components/paneles/Paneles";
import { Buscador } from "./Buscador";

const MARCA = { name: "CRM", logo: <Avatar name="CRM" decorative /> };

function secciones(pendientesHoy?: number): SidebarSection[] {
  return [
    {
      id: "ventas",
      items: [
        { id: "hoy", label: "Hoy", icon: CalendarCheck, href: "/", count: pendientesHoy || undefined },
        { id: "metricas", label: "Métricas", icon: ChartColumn, href: "/metricas" },
        { id: "empresas", label: "Empresas", icon: Building, href: "/empresas" },
        { id: "pipeline", label: "Pipeline", icon: SquareKanban, href: "/pipeline" },
        { id: "proyectos", label: "Proyectos", icon: FolderKanban, href: "/proyectos" },
      ],
    },
    {
      id: "cuenta",
      items: [{ id: "ajustes", label: "Ajustes", icon: Settings, href: "/ajustes" }],
    },
  ];
}

function idDeRuta(ruta: string): string | undefined {
  if (ruta === "/") return "hoy";
  if (ruta.startsWith("/oportunidades")) return "pipeline";
  return ["metricas", "empresas", "pipeline", "proyectos", "ajustes"].find((id) => ruta.startsWith(`/${id}`));
}

/** Menú lateral. El conteo de Hoy son las tareas vencidas y de hoy. */
function Navegacion({ currentId }: { currentId?: string }) {
  const datos = useDatos();
  const { hoy } = useCrm();
  const pendientesHoy = datos?.tareas.filter((t) => t.estado === "Pendiente" && t.vencimiento <= hoy).length;
  return <Sidebar brand={MARCA} sections={secciones(pendientesHoy)} currentId={currentId} linkAs={Link} />;
}

// usePathname puede suspender en rutas dinámicas con Cache Components; por eso
// va en su propio Suspense con el menú sin selección como respaldo.
function NavegacionConRuta() {
  return <Navegacion currentId={idDeRuta(usePathname())} />;
}

function BarraSuperior() {
  const { abrir } = usePaneles();
  return (
    <div className="flex items-center justify-between gap-4 pb-2">
      <Buscador />
      <Button icon={Plus} variant="secondary" onClick={() => abrir({ tipo: "nuevo", formulario: "tarea" })}>
        Nuevo
      </Button>
    </div>
  );
}

export function Marco({ config, children }: { config: Config; children: ReactNode }) {
  return (
    <CrmProvider config={config}>
      <ToastProvider>
        <PanelesProvider>
          <AppShell
            brand="CRM"
            sidebar={
              <Suspense fallback={<Navegacion />}>
                <NavegacionConRuta />
              </Suspense>
            }
          >
            <BarraSuperior />
            {children}
          </AppShell>
        </PanelesProvider>
      </ToastProvider>
    </CrmProvider>
  );
}
