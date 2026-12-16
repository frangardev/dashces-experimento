import { CalendarX, Clock } from "lucide-react";
import { DIAS_ALERTA, textoAlerta, type AlertaEntrega } from "@/lib/proyectos";

/** Marca de entrega vencida o próxima. Se distingue por ícono y texto, no solo por color. */
export function AlertaEntregaBadge({ alerta }: { alerta: AlertaEntrega }) {
  const vencida = alerta.tipo === "vencida";
  const Icono = vencida ? CalendarX : Clock;
  return (
    <span
      className={[
        "inline-flex items-center gap-1 rounded-pill border px-2 py-0.5 text-label-sm-strong",
        vencida ? "border-current text-deal-card-due-overdue-text" : "border-border-strong text-text",
      ].join(" ")}
      title={vencida ? "La fecha de entrega ya pasó" : `La entrega vence en menos de ${DIAS_ALERTA} días`}
    >
      <Icono aria-hidden className="size-3.5 shrink-0" />
      {textoAlerta(alerta)}
    </span>
  );
}
