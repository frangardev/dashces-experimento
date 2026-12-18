import type { Metadata } from "next";
import { PaginaMetricas } from "@/components/metricas/PaginaMetricas";

export const metadata: Metadata = {
  title: "Métricas · CRM",
};

export default function Page() {
  return <PaginaMetricas />;
}
