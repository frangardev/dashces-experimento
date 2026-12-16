// Piezas de interfaz compartidas.

import type { ComponentProps, ReactNode } from "react";
import type { Prioridad } from "@/lib/tipos";

export const claseCampo =
  "w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-xs " +
  "placeholder:text-zinc-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20";

export function Campo({
  etiqueta,
  ayuda,
  children,
  className = "",
}: {
  etiqueta: string;
  ayuda?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={`block space-y-1 ${className}`}>
      <span className="text-sm font-medium text-zinc-700">{etiqueta}</span>
      {children}
      {ayuda && <span className="block text-xs text-zinc-500">{ayuda}</span>}
    </label>
  );
}

type Variante = "primario" | "secundario" | "fantasma";

const clasesBoton: Record<Variante, string> = {
  primario: "bg-indigo-600 text-white hover:bg-indigo-700 shadow-xs",
  secundario: "border border-zinc-300 bg-white text-zinc-800 hover:bg-zinc-50 shadow-xs",
  fantasma: "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900",
};

export function Boton({
  variante = "secundario",
  tamano = "md",
  className = "",
  ...props
}: ComponentProps<"button"> & { variante?: Variante; tamano?: "sm" | "md" }) {
  const t = tamano === "sm" ? "px-2.5 py-1 text-xs" : "px-3.5 py-2 text-sm";
  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center gap-1.5 rounded-md font-medium transition-colors
        focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600
        disabled:cursor-not-allowed disabled:opacity-50 ${t} ${clasesBoton[variante]} ${className}`}
      {...props}
    />
  );
}

const clasesPrioridad: Record<Prioridad, string> = {
  Alta: "bg-red-50 text-red-700 ring-red-600/20",
  Media: "bg-amber-50 text-amber-800 ring-amber-600/20",
  Baja: "bg-zinc-100 text-zinc-600 ring-zinc-500/20",
};

export function EtiquetaPrioridad({ prioridad }: { prioridad: Prioridad }) {
  return (
    <span
      className={`inline-flex items-center rounded px-1.5 py-0.5 text-xs font-medium ring-1 ring-inset ${clasesPrioridad[prioridad]}`}
    >
      {prioridad}
    </span>
  );
}

export function Insignia({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center rounded bg-zinc-100 px-1.5 py-0.5 text-xs font-medium text-zinc-700">
      {children}
    </span>
  );
}
