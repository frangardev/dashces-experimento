import type { Metadata } from "next";
import { Marco } from "@/components/marco";
import { VistaProyectos } from "@/components/vista-proyectos";

export const metadata: Metadata = {
  title: "Proyectos · CRM",
};

export default function Page() {
  return (
    <Marco actual="proyectos">
      <VistaProyectos />
    </Marco>
  );
}
