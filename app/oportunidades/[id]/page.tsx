import type { Metadata } from "next";
import { PaginaOportunidad } from "@/components/oportunidad/PaginaOportunidad";
import { oportunidades } from "@/lib/datos";

// El id es dinámico y el menú lateral lee la ruta (usePathname): esta página se renderiza por
// petición. El contenido sale del estado del navegador, así que no hay un shell estático útil.
export const instant = false;

// El título sale de los datos de ejemplo; las oportunidades creadas en el navegador usan el genérico.
export async function generateMetadata({ params }: PageProps<"/oportunidades/[id]">): Promise<Metadata> {
  const { id } = await params;
  const oportunidad = oportunidades.find((o) => o.id === id);
  return { title: `${oportunidad?.nombre ?? "Oportunidad"} · CRM` };
}

export default async function Page({ params }: PageProps<"/oportunidades/[id]">) {
  const { id } = await params;
  return <PaginaOportunidad id={decodeURIComponent(id)} />;
}
