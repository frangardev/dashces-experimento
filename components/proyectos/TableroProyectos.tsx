"use client";

import { useEffect, useId, useRef, useState, type DragEvent, type KeyboardEvent } from "react";
import { formatAmount } from "@dashces/ui";
import { TarjetaProyecto } from "@/components/proyectos/TarjetaProyecto";
import type { OpcionMenu } from "@/components/pipeline/MenuTarjeta";
import { config } from "@/lib/datos";
import { plural } from "@/lib/hoy";
import { ordenProyectos, type FilaProyecto } from "@/lib/proyectos";
import type { EtapaProyecto } from "@/lib/tipos";

interface Props {
  filas: FilaProyecto[];
  onMover: (f: FilaProyecto, etapa: EtapaProyecto) => void;
  onAbrirOportunidad: (f: FilaProyecto) => void;
}

const TIPO_ARRASTRE = "application/x-crm-proyecto";

export function TableroProyectos({ filas, onMover, onAbrirOportunidad }: Props) {
  const baseId = useId();
  const raiz = useRef<HTMLDivElement>(null);
  const [arrastrando, setArrastrando] = useState<string | null>(null);
  const [sobre, setSobre] = useState<EtapaProyecto | null>(null);
  const enfocarDespues = useRef<string | null>(null);

  // Tras mover con el teclado, el foco sigue a la tarjeta en su nueva columna.
  useEffect(() => {
    const id = enfocarDespues.current;
    if (!id) return;
    enfocarDespues.current = null;
    raiz.current?.querySelector<HTMLElement>(`[data-proyecto="${CSS.escape(id)}"] article`)?.focus();
  }, [filas]);

  const porId = new Map(filas.map((f) => [f.proyecto.id, f]));

  const zona = (etapa: EtapaProyecto) => ({
    onDragOver: (e: DragEvent) => {
      if (!arrastrando) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = "move";
      if (sobre !== etapa) setSobre(etapa);
    },
    onDragLeave: (e: DragEvent) => {
      if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
      setSobre((s) => (s === etapa ? null : s));
    },
    onDrop: (e: DragEvent) => {
      e.preventDefault();
      const id = e.dataTransfer.getData(TIPO_ARRASTRE) || arrastrando;
      const f = id ? porId.get(id) : undefined;
      setArrastrando(null);
      setSobre(null);
      if (f && f.proyecto.etapa !== etapa) onMover(f, etapa);
    },
  });

  const alTeclear = (f: FilaProyecto, e: KeyboardEvent) => {
    if (!e.altKey || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
    e.preventDefault();
    const i = config.etapasProyecto.indexOf(f.proyecto.etapa);
    const destino = config.etapasProyecto[i + (e.key === "ArrowRight" ? 1 : -1)];
    if (!destino) return;
    enfocarDespues.current = f.proyecto.id;
    onMover(f, destino);
  };

  const opcionesDe = (f: FilaProyecto): OpcionMenu[] => [
    ...(f.proyecto.oportunidadId
      ? [{ id: "abrir", label: "Abrir oportunidad de origen", onSelect: () => onAbrirOportunidad(f) }]
      : []),
    ...config.etapasProyecto
      .filter((et) => et !== f.proyecto.etapa)
      .map((et, i) => ({
        id: `mover-${et}`,
        label: `Mover a ${et}`,
        separada: i === 0 && !!f.proyecto.oportunidadId,
        onSelect: () => onMover(f, et),
      })),
  ];

  return (
    <div ref={raiz} className="flex flex-col gap-3">
      <p id={`${baseId}-ayuda`} className="sr-only">
        Alt + flecha izquierda o derecha para cambiar de etapa. Más acciones en el botón de la tarjeta.
      </p>
      <div
        role="region"
        aria-label="Proyectos por etapa"
        tabIndex={0}
        className="w-full overflow-x-auto pb-2 outline-none focus-visible:outline-2 focus-visible:outline-focus-ring"
      >
        <div className="flex w-max items-start gap-kanban-board-gap">
          {config.etapasProyecto.map((etapa) => {
            const deEtapa = filas.filter((f) => f.proyecto.etapa === etapa).sort(ordenProyectos);
            const valor = deEtapa.reduce((s, f) => s + f.proyecto.valor, 0);
            const tituloId = `${baseId}-${etapa}`;
            return (
              <section
                key={etapa}
                aria-labelledby={tituloId}
                {...zona(etapa)}
                className={`flex w-kanban-board-column-width shrink-0 flex-col gap-kanban-board-column-gap rounded-(--ds-kanban-board-column-radius) p-kanban-board-column-padding transition-colors ${
                  sobre === etapa ? "bg-kanban-board-drop-background" : "bg-kanban-board-column-background"
                }`}
              >
                <header className="px-kanban-board-header-padding-x py-kanban-board-header-padding-y">
                  <h2
                    id={tituloId}
                    className="text-kanban-board-header-title-typography text-kanban-board-header-title-text"
                  >
                    {etapa}
                  </h2>
                  <p className="text-kanban-board-header-meta-typography text-kanban-board-header-meta-text tabular-nums">
                    <span className="sr-only">{plural(deEtapa.length, "proyecto", "proyectos")}, </span>
                    <span aria-hidden>{deEtapa.length} · </span>
                    {formatAmount(valor)}
                  </p>
                </header>
                {deEtapa.length === 0 ? (
                  <p className="rounded-deal-card-radius border border-dashed border-border py-kanban-board-empty-padding-y text-center text-kanban-board-empty-typography text-kanban-board-empty-text">
                    {arrastrando ? "Suelta aquí" : "Sin proyectos en esta etapa"}
                  </p>
                ) : (
                  <ul className="flex flex-col gap-kanban-board-column-gap">
                    {deEtapa.map((f) => (
                      <li
                        key={f.proyecto.id}
                        data-proyecto={f.proyecto.id}
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer.setData(TIPO_ARRASTRE, f.proyecto.id);
                          e.dataTransfer.effectAllowed = "move";
                          setArrastrando(f.proyecto.id);
                        }}
                        onDragEnd={() => {
                          setArrastrando(null);
                          setSobre(null);
                        }}
                        onKeyDown={(e) => alTeclear(f, e)}
                        className={`cursor-grab active:cursor-grabbing ${
                          arrastrando === f.proyecto.id ? "opacity-(--ds-deal-card-dragging-opacity)" : ""
                        }`}
                      >
                        <TarjetaProyecto fila={f} opciones={opcionesDe(f)} ayudaId={`${baseId}-ayuda`} />
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}
