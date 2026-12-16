import type { Metadata } from "next";
import { Suspense } from "react";
import { PaginaEmpresas } from "@/components/empresas/PaginaEmpresas";

export const metadata: Metadata = {
  title: "Empresas · CRM",
};

// PaginaEmpresas lee los parámetros de la URL (?filtro=, ?empresa=), así que va en Suspense.
export default function Page() {
  return (
    <Suspense>
      <PaginaEmpresas />
    </Suspense>
  );
}
