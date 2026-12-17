import type { Metadata } from "next";
import { Suspense } from "react";
import { PaginaMetricas } from "@/components/metricas/pagina-metricas";

export const metadata: Metadata = {
  title: "Métricas · CRM",
};

export default function Page() {
  return (
    <Suspense>
      <PaginaMetricas />
    </Suspense>
  );
}
