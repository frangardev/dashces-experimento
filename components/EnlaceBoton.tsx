import Link from "next/link";
import type { ComponentProps } from "react";
import type { LucideIcon } from "lucide-react";

// Enlace con la apariencia de `Button` de @dashces/ui (mismos tokens). Para
// navegar se usa un enlace, no un botón.

const base =
  "inline-flex items-center justify-center gap-button-gap shrink-0 whitespace-nowrap select-none rounded-button-radius font-base text-button-typography transition-colors duration-(--ds-button-transition-duration) ease-button-transition-easing focus-visible:outline-solid focus-visible:outline-(length:--ds-border-width-focus) focus-visible:outline-offset-(--ds-border-focus-offset) focus-visible:outline-button-focus-ring";

const variantes = {
  secondary: "bg-button-secondary-background text-button-secondary-text hover:bg-button-secondary-background-hover",
  ghost:
    "bg-button-ghost-background text-button-ghost-text hover:bg-button-ghost-background-hover hover:text-button-ghost-text-hover",
};

const tamanos = {
  md: "h-button-height-md px-button-padding-x-md",
  sm: "h-button-height-sm px-button-padding-x-sm",
};

const claseIcono = "size-button-icon-size shrink-0 stroke-(length:--ds-button-icon-stroke-width)";

export function EnlaceBoton({
  variant = "secondary",
  size = "md",
  icon: Icono,
  iconPosition = "start",
  className,
  children,
  ...rest
}: ComponentProps<typeof Link> & {
  variant?: keyof typeof variantes;
  size?: keyof typeof tamanos;
  icon?: LucideIcon;
  iconPosition?: "start" | "end";
}) {
  return (
    <Link className={[base, variantes[variant], tamanos[size], className].filter(Boolean).join(" ")} {...rest}>
      {Icono && iconPosition === "start" && <Icono aria-hidden className={claseIcono} />}
      {children}
      {Icono && iconPosition === "end" && <Icono aria-hidden className={claseIcono} />}
    </Link>
  );
}

/** Enlace en línea dentro de texto (filas, celdas). */
export const claseEnlace =
  "rounded-sm underline decoration-border-strong underline-offset-4 hover:text-text hover:decoration-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring";
