import { Suspense } from "react";
import type { Metadata } from "next";
import { CargandoEmpresas, PaginaEmpresas } from "@/components/empresas/pagina-empresas";

export const metadata: Metadata = {
  title: "Empresas · CRM",
};

export default function Page() {
  return (
    <Suspense fallback={<CargandoEmpresas />}>
      <PaginaEmpresas />
    </Suspense>
  );
}
