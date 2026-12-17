import type { Metadata } from "next";
import { Suspense } from "react";
import { PaginaPipeline } from "@/components/pipeline/pagina-pipeline";

export const metadata: Metadata = {
  title: "Pipeline · CRM",
};

export default function Page() {
  return (
    <Suspense>
      <PaginaPipeline />
    </Suspense>
  );
}
