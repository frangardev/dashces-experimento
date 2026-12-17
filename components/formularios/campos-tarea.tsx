"use client";

// Campos reutilizables para definir una tarea (nueva o "siguiente tarea").

import { HOY, config } from "@/lib/datos";
import { sumarDias } from "@/lib/formato";
import { tituloSugerido } from "@/lib/acciones";
import type { Prioridad, TipoTarea } from "@/lib/tipos";
import { Campo, claseInput } from "./campos";

export interface ValoresTarea {
  tipo: TipoTarea;
  titulo: string;
  /** El título se generó automáticamente y puede reemplazarse al cambiar el tipo. */
  tituloAuto: boolean;
  vencimiento: string;
  hora: string;
  prioridad: Prioridad;
}

export function valoresTareaIniciales(
  tipo: TipoTarea,
  empresa: string,
  diasHasta = 2,
): ValoresTarea {
  return {
    tipo,
    titulo: empresa ? tituloSugerido(tipo, empresa) : "",
    tituloAuto: true,
    vencimiento: sumarDias(HOY, diasHasta),
    hora: "",
    prioridad: "Media",
  };
}

export function errorTarea(v: ValoresTarea): string | null {
  if (!v.titulo.trim()) return "Escribe el título de la tarea.";
  if (!v.vencimiento) return "Elige la fecha de vencimiento.";
  return null;
}

export function CamposTarea({
  valores,
  onCambio,
  empresa,
  prefijo,
  autoFocus,
}: {
  valores: ValoresTarea;
  onCambio: (v: ValoresTarea) => void;
  empresa: string;
  prefijo: string;
  autoFocus?: boolean;
}) {
  const cambiar = (parcial: Partial<ValoresTarea>) => onCambio({ ...valores, ...parcial });

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <Campo etiqueta="Tipo" htmlFor={`${prefijo}-tipo`}>
          <select
            id={`${prefijo}-tipo`}
            className={claseInput}
            value={valores.tipo}
            onChange={(e) => {
              const tipo = e.target.value as TipoTarea;
              cambiar(
                valores.tituloAuto && empresa
                  ? { tipo, titulo: tituloSugerido(tipo, empresa) }
                  : { tipo },
              );
            }}
          >
            {config.tiposTarea.map((t) => (
              <option key={t} value={t}>
                {t.charAt(0).toUpperCase() + t.slice(1)}
              </option>
            ))}
          </select>
        </Campo>
        <Campo etiqueta="Prioridad" htmlFor={`${prefijo}-prioridad`}>
          <select
            id={`${prefijo}-prioridad`}
            className={claseInput}
            value={valores.prioridad}
            onChange={(e) => cambiar({ prioridad: e.target.value as Prioridad })}
          >
            <option>Alta</option>
            <option>Media</option>
            <option>Baja</option>
          </select>
        </Campo>
      </div>
      <Campo
        etiqueta="Título"
        htmlFor={`${prefijo}-titulo`}
        requerido
        ayuda="Empieza con un verbo: Enviar, Llamar, Dar seguimiento…"
      >
        <input
          id={`${prefijo}-titulo`}
          className={claseInput}
          value={valores.titulo}
          autoFocus={autoFocus}
          onChange={(e) => cambiar({ titulo: e.target.value, tituloAuto: false })}
        />
      </Campo>
      <div className="grid grid-cols-2 gap-3">
        <Campo etiqueta="Vence" htmlFor={`${prefijo}-vence`} requerido>
          <input
            id={`${prefijo}-vence`}
            type="date"
            className={claseInput}
            value={valores.vencimiento}
            onChange={(e) => cambiar({ vencimiento: e.target.value })}
          />
        </Campo>
        <Campo etiqueta="Hora (opcional)" htmlFor={`${prefijo}-hora`}>
          <input
            id={`${prefijo}-hora`}
            type="time"
            className={claseInput}
            value={valores.hora}
            onChange={(e) => cambiar({ hora: e.target.value })}
          />
        </Campo>
      </div>
    </div>
  );
}
