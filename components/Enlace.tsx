import Link from "next/link";
import type { ComponentProps } from "react";
import { ArrowRight } from "lucide-react";

const FOCO = "rounded-checkbox focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring";

/** Enlace a un registro dentro de un texto: "Design system · Nova Logística". */
export function Enlace({ className = "", ...props }: ComponentProps<typeof Link>) {
  return (
    <Link
      {...props}
      className={`text-text underline decoration-text-faint underline-offset-2 hover:decoration-text ${FOCO} ${className}`}
    />
  );
}

/** Enlace de navegación con flecha, para pies de tarjeta: "Ver empresas sin contacto →". */
export function EnlaceAccion({ children, className = "", ...props }: ComponentProps<typeof Link>) {
  return (
    <Link
      {...props}
      className={`inline-flex items-center gap-2 text-label-strong text-text-muted hover:text-text ${FOCO} ${className}`}
    >
      {children}
      <ArrowRight aria-hidden className="h-icon w-icon" />
    </Link>
  );
}
