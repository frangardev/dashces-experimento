import type { Metadata } from "next";
import { Marco } from "@/components/marco";
import { VistaMetricas } from "@/components/vista-metricas";

export const metadata: Metadata = {
  title: "Métricas · CRM",
};

export default function Page() {
  return (
    <Marco actual="metricas">
      <VistaMetricas />
    </Marco>
  );
}
