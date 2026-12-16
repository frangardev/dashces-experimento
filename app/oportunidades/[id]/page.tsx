import type { Metadata } from "next";
import { Suspense } from "react";
import { oportunidades } from "@/lib/datos";
import { CargandoOportunidad, PaginaOportunidad } from "@/components/oportunidad/PaginaOportunidad";

type Props = PageProps<"/oportunidades/[id]">;

// Las oportunidades de data/ se prerenderizan; las creadas en el navegador se resuelven al vuelo.
export function generateStaticParams() {
  return oportunidades.map((o) => ({ id: o.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const o = oportunidades.find((x) => x.id === id);
  return { title: `${o?.nombre ?? "Oportunidad"} · CRM` };
}

async function Detalle({ params }: { params: Props["params"] }) {
  const { id } = await params;
  return <PaginaOportunidad id={decodeURIComponent(id)} />;
}

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<CargandoOportunidad />}>
      <Detalle params={params} />
    </Suspense>
  );
}
