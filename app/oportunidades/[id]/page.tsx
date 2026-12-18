import { Suspense } from "react";
import type { Metadata } from "next";
import { CargandoOportunidad, PaginaOportunidad } from "@/components/oportunidad/PaginaOportunidad";
import { oportunidades } from "@/lib/datos";

export const metadata: Metadata = {
  title: "Oportunidad · CRM",
};

// Las oportunidades de data/ se generan al compilar; las creadas en el navegador se resuelven al abrirlas.
export function generateStaticParams() {
  return oportunidades.map((o) => ({ id: o.id }));
}

async function Detalle({ params }: { params: PageProps<"/oportunidades/[id]">["params"] }) {
  const { id } = await params;
  return <PaginaOportunidad id={id} />;
}

export default function Page({ params }: PageProps<"/oportunidades/[id]">) {
  return (
    <Suspense fallback={<CargandoOportunidad />}>
      <Detalle params={params} />
    </Suspense>
  );
}
