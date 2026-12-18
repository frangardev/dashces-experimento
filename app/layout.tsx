import type { Metadata } from "next";
import "@fontsource/inter-tight/400.css";
import "@fontsource/inter-tight/500.css";
import "@fontsource/inter-tight/600.css";
import "@fontsource/inter-tight/700.css";
import "./globals.css";
import { Proveedores } from "@/components/app/Proveedores";

export const metadata: Metadata = {
  title: "CRM",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-MX" data-theme="dashces-dark">
      <body className="bg-canvas font-base text-text">
        <Proveedores>{children}</Proveedores>
      </body>
    </html>
  );
}
