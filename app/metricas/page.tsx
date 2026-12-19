import type { Metadata } from "next";
import { PaginaMetricas } from "@/components/metricas/pagina-metricas";

export const metadata: Metadata = {
  title: "Métricas · CRM",
};

export default function Page() {
  return <PaginaMetricas />;
}
