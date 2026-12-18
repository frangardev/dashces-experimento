import type { Metadata } from "next";
import { Suspense } from "react";
import { PaginaPipeline } from "@/components/pipeline/PaginaPipeline";

export const metadata: Metadata = {
  title: "Pipeline · CRM",
};

export default function Page() {
  // PaginaPipeline lee la vista y los filtros de la URL (useSearchParams).
  return (
    <Suspense>
      <PaginaPipeline />
    </Suspense>
  );
}
