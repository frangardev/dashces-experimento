import type { Metadata } from "next";
import { Suspense } from "react";
import { CargandoEmpresas, PaginaEmpresas } from "@/components/empresas/PaginaEmpresas";

export const metadata: Metadata = {
  title: "Empresas · CRM",
};

export default function Page() {
  return (
    // El filtro de estado y la empresa abierta viven en la URL; useSearchParams necesita un Suspense.
    <Suspense fallback={<CargandoEmpresas />}>
      <PaginaEmpresas />
    </Suspense>
  );
}
