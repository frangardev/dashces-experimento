import type { Metadata } from "next";
import { oportunidades } from "@/lib/datos";
import { PaginaOportunidad } from "@/components/oportunidad/PaginaOportunidad";

// La ruta depende del id de la URL y el marco común lee usePathname(): se renderiza por petición.
// Los datos viven en el navegador, así que no hay un shell estático útil que adelantar.
export const instant = false;

export async function generateMetadata({ params }: PageProps<"/oportunidades/[id]">): Promise<Metadata> {
  const { id } = await params;
  const oportunidad = oportunidades.find((o) => o.id === id);
  return { title: `${oportunidad?.nombre ?? "Oportunidad"} · CRM` };
}

export default async function Page({ params }: PageProps<"/oportunidades/[id]">) {
  const { id } = await params;
  return <PaginaOportunidad id={id} />;
}
