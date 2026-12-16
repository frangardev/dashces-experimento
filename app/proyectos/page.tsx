import type { Metadata } from "next";
import { Suspense } from "react";
import { CargandoProyectos, PaginaProyectos } from "@/components/proyectos/PaginaProyectos";

export const metadata: Metadata = {
  title: "Proyectos · CRM",
};

export default function Page() {
  return (
    // La vista (tablero/tabla) y los filtros viven en la URL; useSearchParams necesita un Suspense.
    <Suspense fallback={<CargandoProyectos />}>
      <PaginaProyectos />
    </Suspense>
  );
}
