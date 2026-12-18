import type { Metadata } from "next";
import { Suspense } from "react";
import { Marco } from "@/components/marco";
import { CargandoOportunidad, VistaOportunidad } from "@/components/vista-oportunidad";
import { oportunidades } from "@/lib/datos";

type Props = PageProps<"/oportunidades/[id]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const opp = oportunidades.find((o) => o.id === id);
  return { title: `${opp?.nombre ?? "Oportunidad"} · CRM` };
}

// Las oportunidades creadas en el navegador tienen ids que no existen en data/,
// así que el id se lee al pedir la página, dentro de Suspense.
async function Contenido({ params }: Pick<Props, "params">) {
  const { id } = await params;
  return <VistaOportunidad id={id} />;
}

export default function Page({ params }: Props) {
  return (
    <Marco actual="pipeline">
      <Suspense fallback={<CargandoOportunidad />}>
        <Contenido params={params} />
      </Suspense>
    </Marco>
  );
}
