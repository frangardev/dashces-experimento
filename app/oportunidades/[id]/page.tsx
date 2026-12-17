import type { Metadata } from "next";
import { Suspense } from "react";
import { PaginaOportunidad } from "@/components/oportunidad/pagina-oportunidad";

export const metadata: Metadata = {
  title: "Oportunidad · CRM",
};

export default function Page() {
  return (
    <Suspense>
      <PaginaOportunidad />
    </Suspense>
  );
}
