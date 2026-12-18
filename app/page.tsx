import type { Metadata } from "next";
import { Marco } from "@/components/marco";
import { VistaHoy } from "@/components/vista-hoy";

export const metadata: Metadata = {
  title: "Hoy · CRM",
};

export default function Page() {
  return (
    <Marco actual="hoy">
      <VistaHoy />
    </Marco>
  );
}
