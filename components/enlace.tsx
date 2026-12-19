// Enlaces de navegación. El sistema no tiene componente de enlace: se compone con clases de los tokens.
import type { ComponentProps } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

const FOCO =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring";

/** Enlace dentro de un texto: registro relacionado, nombre de una empresa. */
export function EnlaceTexto({ className = "", ...props }: ComponentProps<typeof Link>) {
  return (
    <Link
      {...props}
      className={`rounded-checkbox text-text underline decoration-border-strong underline-offset-4 hover:decoration-text ${FOCO} ${className}`}
    />
  );
}

/** Enlace con aspecto de acción terciaria ("Ver todas →"), para el pie de una tarjeta. */
export function EnlaceAccion({ children, className = "", ...props }: ComponentProps<typeof Link>) {
  return (
    <Link
      {...props}
      className={`inline-flex h-control-sm shrink-0 items-center gap-2 rounded-control px-control-padding-x-sm text-label-strong text-text-muted hover:bg-surface-hover hover:text-text ${FOCO} ${className}`}
    >
      {children}
      <ArrowRight aria-hidden className="size-icon" strokeWidth={1.5} />
    </Link>
  );
}
