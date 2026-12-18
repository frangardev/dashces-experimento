"use client";

import type { ReactNode } from "react";
import { ToastProvider } from "@dashces/ui";
import { MarcoApp } from "@/components/app/MarcoApp";
import { PanelNuevoProvider } from "@/components/panel/PanelNuevo";
import { CrmProvider } from "@/lib/store";

/** Estado del CRM, avisos, panel Nuevo y la estructura con menú lateral. */
export function Proveedores({ children }: { children: ReactNode }) {
  return (
    <CrmProvider>
      <ToastProvider>
        <PanelNuevoProvider>
          <MarcoApp>{children}</MarcoApp>
        </PanelNuevoProvider>
      </ToastProvider>
    </CrmProvider>
  );
}
