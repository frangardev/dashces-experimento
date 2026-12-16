import type { Metadata } from "next";
import { Suspense } from "react";
import { Cargando, PaginaOportunidad } from "@/components/oportunidad/PaginaOportunidad";

export const metadata: Metadata = {
  title: "Oportunidad · CRM",
};

// El id solo se conoce al pedir la página (las oportunidades nuevas viven en el
// navegador), así que la lectura de params va en Suspense.
export default function Page({ params }: PageProps<"/oportunidades/[id]">) {
  return (
    <Suspense fallback={<Cargando />}>
      <PaginaOportunidad params={params} />
    </Suspense>
  );
}
