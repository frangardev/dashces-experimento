import { Suspense } from "react";
import { ProveedorInterfaz } from "@/components/interfaz";
import { MenuLateral, Navegacion } from "./menu-lateral";
import { Buscador } from "./buscador";
import { BotonNuevo } from "./boton-nuevo";
import { PanelLateral } from "./panel-lateral";
import { Avisos } from "./avisos";

/** Estructura común: menú lateral, barra con buscador y botón Nuevo, panel y avisos. */
export function Estructura({ children }: { children: React.ReactNode }) {
  return (
    <ProveedorInterfaz>
      <div className="flex min-h-screen bg-slate-50 text-slate-900">
        <aside className="sticky top-0 hidden h-screen w-56 shrink-0 flex-col border-r border-slate-200 bg-white py-5 md:flex">
          <p className="mb-6 px-6 text-sm font-bold tracking-tight text-slate-900">CRM</p>
          <Suspense fallback={<Navegacion pathname={null} />}>
            <MenuLateral />
          </Suspense>
        </aside>
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur md:px-8">
            <Buscador />
            <div className="ml-auto">
              <BotonNuevo />
            </div>
          </header>
          <main className="flex-1 px-4 py-6 md:px-8">{children}</main>
        </div>
      </div>
      <PanelLateral />
      <Avisos />
    </ProveedorInterfaz>
  );
}
