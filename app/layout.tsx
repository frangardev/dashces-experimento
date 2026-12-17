import type { Metadata } from "next";
import { Estructura } from "@/components/shell/estructura";
import "./globals.css";

export const metadata: Metadata = {
  title: "CRM",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-MX">
      <body className="antialiased">
        <Estructura>{children}</Estructura>
      </body>
    </html>
  );
}
