import type { Metadata } from "next";
import "./globals.css";
import { PanelProvider } from "@/components/panel/PanelProvider";
import { MenuLateral } from "@/components/shell/MenuLateral";
import { BarraSuperior } from "@/components/shell/BarraSuperior";

export const metadata: Metadata = {
  title: "CRM",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-MX">
      <body className="bg-zinc-50 text-zinc-900 antialiased">
        <PanelProvider>
          <div className="flex min-h-dvh">
            <aside className="sticky top-0 hidden h-dvh w-56 shrink-0 border-r border-zinc-200 bg-zinc-50 md:block">
              <MenuLateral />
            </aside>
            <div className="flex min-w-0 flex-1 flex-col bg-white">
              <BarraSuperior />
              <div className="flex-1">{children}</div>
            </div>
          </div>
        </PanelProvider>
      </body>
    </html>
  );
}
