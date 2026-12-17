import type { Metadata } from "next";
import { Suspense } from "react";
import { PaginaProyectos } from "@/components/proyectos/pagina-proyectos";

export const metadata: Metadata = {
  title: "Proyectos · CRM",
};

export default function Page() {
  return (
    <Suspense>
      <PaginaProyectos />
    </Suspense>
  );
}
