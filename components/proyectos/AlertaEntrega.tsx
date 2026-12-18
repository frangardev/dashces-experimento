import { CircleAlert, Clock } from "lucide-react";
import { textoAlerta, type FilaProyecto } from "@/lib/proyectos";

/** Pill de alerta cuando la entrega ya venció o vence en menos de 7 días. No dibuja nada si no aplica. */
export function AlertaEntrega({ fila }: { fila: FilaProyecto }) {
  if (!fila.alerta) return null;
  const vencida = fila.alerta === "vencida";
  const Icono = vencida ? CircleAlert : Clock;
  return (
    <span
      className={`inline-flex items-center gap-1 self-start whitespace-nowrap rounded-pill border px-2 py-0.5 text-label-sm-strong ${
        vencida ? "border-current text-deal-card-due-overdue-text" : "border-border-strong text-text"
      }`}
    >
      <Icono aria-hidden className="size-3.5 shrink-0" />
      {textoAlerta(fila)}
    </span>
  );
}
