"use client";

// Estructura común: estado del CRM, avisos, menú lateral, buscador y botón Nuevo.
import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AppShell,
  Avatar,
  Button,
  Sidebar,
  ToastProvider,
  useToast,
  type SidebarSection,
} from "@dashces/ui";
import {
  Building2,
  ChartColumn,
  FolderKanban,
  House,
  SquareKanban,
  Plus,
  Settings,
} from "lucide-react";
import { CrmProvider } from "@/lib/estado";
import { Buscador } from "@/components/buscador";
import { PanelNuevoProvider, usePanelNuevo } from "@/components/panel-nuevo";
import { RESPONSABLE } from "@/components/opciones";

const MARCA = "CRM";

const SECCIONES: SidebarSection[] = [
  {
    id: "principal",
    items: [
      { id: "hoy", label: "Hoy", icon: House, href: "/" },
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

function destinoActual(ruta: string): string {
  if (ruta === "/") return "hoy";
  if (ruta.startsWith("/oportunidades")) return "pipeline";
  return ruta.split("/")[1] ?? "hoy";
}

function Estructura({ children }: { children: ReactNode }) {
  const ruta = usePathname();
  const { toast } = useToast();
  const { abrir } = usePanelNuevo();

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
          sections={SECCIONES}
          currentId={destinoActual(ruta)}
          linkAs={Link}
          onNavigate={(item) => {
            if (item.id === "ajustes") {
              toast({ title: "Ajustes todavía no está disponible" });
            }
          }}
          footer={({ collapsed }) => (
            <span className="flex items-center gap-3">
              <Avatar name={RESPONSABLE} size="lg" decorative />
              {!collapsed && <span className="truncate text-label">{RESPONSABLE}</span>}
            </span>
          )}
        />
      }
    >
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <Buscador />
        </div>
        <Button variant="secondary" icon={Plus} onClick={() => abrir("empresa")}>
          Nuevo
        </Button>
      </div>
      {children}
    </AppShell>
  );
}

export function AppCliente({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <CrmProvider>
        <PanelNuevoProvider>
          <Estructura>{children}</Estructura>
        </PanelNuevoProvider>
      </CrmProvider>
    </ToastProvider>
  );
}
