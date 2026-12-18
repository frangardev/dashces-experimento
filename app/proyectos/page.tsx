import type { Metadata } from "next";
import { Suspense } from "react";
import { PaginaProyectos } from "@/components/proyectos/PaginaProyectos";

export const metadata: Metadata = {
  title: "Proyectos · CRM",
};

export default function Page() {
  // PaginaProyectos lee la vista y los filtros de la URL (useSearchParams).
  return (
    <Suspense>
      <PaginaProyectos />
    </Suspense>
  );
}
