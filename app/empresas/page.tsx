import type { Metadata } from "next";
import { Suspense } from "react";
import { PaginaEmpresas } from "@/components/empresas/PaginaEmpresas";

export const metadata: Metadata = {
  title: "Empresas · CRM",
};

export default function Page() {
  // PaginaEmpresas lee los filtros de la URL (useSearchParams).
  return (
    <Suspense>
      <PaginaEmpresas />
    </Suspense>
  );
}
