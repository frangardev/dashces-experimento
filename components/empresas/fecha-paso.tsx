// Fecha del próximo paso. Solo lo vencido va en danger.
import { diasEntre, fechaRelativa } from "@/lib/fechas";
import type { Tarea } from "@/lib/tipos";

export function textoFechaPaso(tarea: Tarea, hoy: string): { texto: string; vencida: boolean } {
  const d = diasEntre(hoy, tarea.vencimiento);
  if (d < 0) {
    return { texto: d === -1 ? "Vencida ayer" : `Vencida hace ${-d} días`, vencida: true };
  }
  const fecha = fechaRelativa(tarea.vencimiento, hoy);
  return { texto: tarea.hora ? `${fecha} · ${tarea.hora}` : fecha, vencida: false };
}

export function FechaPaso({ tarea, hoy }: { tarea: Tarea; hoy: string }) {
  const { texto, vencida } = textoFechaPaso(tarea, hoy);
  return (
    <span className={vencida ? "block text-caption text-danger" : "block text-caption text-text-muted"}>
      {texto}
    </span>
  );
}
