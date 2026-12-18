"use client";

import { useToast } from "@dashces/ui";
import { usePanelNuevo } from "@/components/panel/PanelNuevo";
import type { FilaEmpresa } from "@/lib/empresas";
import { diaCorto, sumarDias } from "@/lib/fechas";
import { plural } from "@/lib/hoy";
import { useCrm, type CambioEstadoEmpresa } from "@/lib/store";
import type { EstadoEmpresa } from "@/lib/tipos";

/** Acciones de fila y de lote de la página Empresas, con sus avisos y "Deshacer". */
export function useAccionesEmpresa() {
  const { hoy, crearTarea, eliminarTarea, fijarEstadoEmpresas } = useCrm();
  const { abrir } = usePanelNuevo();
  const { toast } = useToast();

  const agregarContacto = (fila: FilaEmpresa) => abrir("contacto", { empresaId: fila.empresa.id });

  const crearOportunidad = (fila: FilaEmpresa) => abrir("oportunidad", { empresaId: fila.empresa.id });

  /** Crea "Buscar contacto" para mañana en cada empresa que no tenga una pendiente ni esté descartada. */
  const buscarContacto = (filas: FilaEmpresa[]) => {
    const aptas = filas.filter((f) => !f.buscandoContacto && f.empresa.estado !== "Descartada");
    const omitidas = filas.length - aptas.length;
    if (!aptas.length) {
      toast({
        title: "No se creó ninguna tarea",
        description:
          filas.length === 1
            ? "Esta empresa ya tiene una tarea “Buscar contacto” pendiente o está descartada."
            : "Todas ya tienen una tarea “Buscar contacto” pendiente o están descartadas.",
      });
      return;
    }
    const vence = sumarDias(hoy, 1);
    const creadas = aptas.map((f) =>
      crearTarea({
        titulo: `Buscar contacto en ${f.empresa.nombre}`,
        tipo: "buscar contacto",
        empresaId: f.empresa.id,
        oportunidadId: null,
        vencimiento: vence,
        hora: null,
        prioridad: "Media",
      }),
    );
    const detalle =
      aptas.length === 1
        ? `Buscar contacto en ${aptas[0].empresa.nombre} · ${diaCorto(vence)}`
        : `Vencen ${diaCorto(vence)}${omitidas ? ` · ${plural(omitidas, "empresa omitida", "empresas omitidas")} (ya tenían tarea o están descartadas)` : ""}`;
    toast({
      title: aptas.length === 1 ? "Tarea creada" : `${aptas.length} tareas creadas`,
      description: detalle,
      tone: "success",
      action: { label: "Deshacer", onClick: () => creadas.forEach((t) => eliminarTarea(t.id)) },
    });
  };

  /** Aplica un estado a varias empresas y ofrece deshacer con sus estados previos. */
  const cambiarEstado = (
    filas: FilaEmpresa[],
    estado: EstadoEmpresa,
    motivo: string | null,
    titulo: string,
    nota?: string,
  ) => {
    if (!filas.length) return;
    const previos: CambioEstadoEmpresa[] = filas.map((f) => ({
      id: f.empresa.id,
      estado: f.empresa.estado,
      motivoDescarte: f.empresa.motivoDescarte ?? null,
    }));
    fijarEstadoEmpresas(
      filas.map((f) => ({ id: f.empresa.id, estado, motivoDescarte: estado === "Descartada" ? motivo : null })),
    );
    toast({
      title: titulo,
      description: [filas.length === 1 ? filas[0].empresa.nombre : plural(filas.length, "empresa", "empresas"), nota]
        .filter(Boolean)
        .join(" · "),
      tone: "success",
      action: { label: "Deshacer", onClick: () => fijarEstadoEmpresas(previos) },
    });
  };

  return { agregarContacto, crearOportunidad, buscarContacto, cambiarEstado };
}
