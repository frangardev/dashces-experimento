import type { Metadata } from "next";
import { oportunidades } from "@/lib/datos";
import { PaginaOportunidad } from "@/components/oportunidad/pagina-oportunidad";

// El id llega en la URL y la estructura común lee la ruta: la página puede esperar a la petición.
// Las oportunidades creadas en el navegador no existen en el servidor, así que no se prerenderizan.
export const instant = false;

export async function generateMetadata({ params }: PageProps<"/oportunidades/[id]">): Promise<Metadata> {
  const { id } = await params;
  const o = oportunidades.find((x) => x.id === decodeURIComponent(id));
  return { title: `${o?.nombre ?? "Oportunidad"} · CRM` };
}

export default async function Page({ params }: PageProps<"/oportunidades/[id]">) {
  const { id } = await params;
  return <PaginaOportunidad id={decodeURIComponent(id)} />;
}
