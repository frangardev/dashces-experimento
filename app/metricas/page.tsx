import type { Metadata } from "next";
import { Suspense } from "react";
import { CargandoMetricas, PaginaMetricas } from "@/components/metricas/PaginaMetricas";

export const metadata: Metadata = {
  title: "Métricas · CRM",
};

export default function Page() {
  return (
    // El periodo vive en la URL (?periodo=); useSearchParams necesita un Suspense.
    <Suspense fallback={<CargandoMetricas />}>
      <PaginaMetricas />
    </Suspense>
  );
}
