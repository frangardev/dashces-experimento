import type { Metadata } from "next";
import { PaginaHoy } from "@/components/hoy/pagina-hoy";

export const metadata: Metadata = {
  title: "Hoy · CRM",
};

export default function Page() {
  return <PaginaHoy />;
}
