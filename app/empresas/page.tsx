import type { Metadata } from "next";
import { Suspense } from "react";
import { PaginaEmpresas } from "@/components/empresas/pagina-empresas";

export const metadata: Metadata = {
  title: "Empresas · CRM",
};

export default function Page() {
  return (
    <Suspense>
      <PaginaEmpresas />
    </Suspense>
  );
}
