import type { Metadata } from "next";
import { Suspense } from "react";
import { Marco } from "@/components/marco";
import { VistaEmpresas } from "@/components/vista-empresas";

export const metadata: Metadata = {
  title: "Empresas · CRM",
};

export default function Page() {
  return (
    <Marco actual="empresas">
      <Suspense>
        <VistaEmpresas />
      </Suspense>
    </Marco>
  );
}
