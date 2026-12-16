import type { Metadata } from "next";
import { Suspense } from "react";
import { CargandoPipeline, PaginaPipeline } from "@/components/pipeline/PaginaPipeline";

export const metadata: Metadata = {
  title: "Pipeline · CRM",
};

export default function Page() {
  return (
    // La vista (abiertas/ganadas/perdidas) y los filtros viven en la URL; useSearchParams necesita un Suspense.
    <Suspense fallback={<CargandoPipeline />}>
      <PaginaPipeline />
    </Suspense>
  );
}
