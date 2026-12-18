"use client";

import { useEffect, useId, useRef, useState, type DragEvent, type KeyboardEvent, type ReactNode } from "react";
import { formatAmount } from "@dashces/ui";
import { Trophy, XCircle } from "lucide-react";
import { TarjetaOportunidad } from "@/components/pipeline/TarjetaOportunidad";
import type { OpcionMenu } from "@/components/pipeline/MenuTarjeta";
import { config } from "@/lib/datos";
import { plural } from "@/lib/hoy";
import { ordenColumna, type TarjetaPipeline } from "@/lib/pipeline";
import type { EtapaAbierta } from "@/lib/tipos";

type Destino = EtapaAbierta | "Ganada" | "Perdida";

interface Props {
  tarjetas: TarjetaPipeline[];
  hoy: string;
  /** Etapa a resaltar y mostrar (viene de un enlace, por ejemplo desde Métricas). */
  etapaResaltada: EtapaAbierta | null;
  onMover: (t: TarjetaPipeline, etapa: EtapaAbierta) => void;
  onGanar: (t: TarjetaPipeline) => void;
  onPerder: (t: TarjetaPipeline) => void;
  onAbrir: (t: TarjetaPipeline) => void;
}

const TIPO_ARRASTRE = "application/x-crm-oportunidad";

export function Tablero({ tarjetas, hoy, etapaResaltada, onMover, onGanar, onPerder, onAbrir }: Props) {
  const baseId = useId();
  const raiz = useRef<HTMLDivElement>(null);
  const [arrastrando, setArrastrando] = useState<string | null>(null);
  const [sobre, setSobre] = useState<Destino | null>(null);
  const enfocarDespues = useRef<string | null>(null);

  // Tras mover con el teclado, el foco sigue a la tarjeta en su nueva columna.
  useEffect(() => {
    const id = enfocarDespues.current;
    if (!id) return;
    enfocarDespues.current = null;
    raiz.current?.querySelector<HTMLButtonElement>(`[data-oportunidad="${CSS.escape(id)}"] button`)?.focus();
  }, [tarjetas]);

  useEffect(() => {
    if (!etapaResaltada) return;
    raiz.current
      ?.querySelector(`[data-etapa="${CSS.escape(etapaResaltada)}"]`)
      ?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  }, [etapaResaltada]);

  const porId = new Map(tarjetas.map((t) => [t.oportunidad.id, t]));

  const soltar = (destino: Destino, e: DragEvent) => {
    e.preventDefault();
    const id = e.dataTransfer.getData(TIPO_ARRASTRE) || arrastrando;
    const t = id ? porId.get(id) : undefined;
    setArrastrando(null);
    setSobre(null);
    if (!t) return;
    if (destino === "Ganada") onGanar(t);
    else if (destino === "Perdida") onPerder(t);
    else if (destino !== t.oportunidad.etapa) onMover(t, destino);
  };

  const zona = (destino: Destino) => ({
    onDragOver: (e: DragEvent) => {
      if (!arrastrando) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = "move";
      if (sobre !== destino) setSobre(destino);
    },
    onDragLeave: (e: DragEvent) => {
      if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
      setSobre((s) => (s === destino ? null : s));
    },
    onDrop: (e: DragEvent) => soltar(destino, e),
  });

  const alTeclear = (t: TarjetaPipeline, e: KeyboardEvent) => {
    if (!e.altKey || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
    e.preventDefault();
    const i = config.etapas.indexOf(t.oportunidad.etapa as EtapaAbierta);
    const destino = config.etapas[i + (e.key === "ArrowRight" ? 1 : -1)];
    if (!destino) return;
    enfocarDespues.current = t.oportunidad.id;
    onMover(t, destino);
  };

  const opcionesDe = (t: TarjetaPipeline): OpcionMenu[] => [
    { id: "abrir", label: "Abrir detalle", onSelect: () => onAbrir(t) },
    ...config.etapas
      .filter((et) => et !== t.oportunidad.etapa)
      .map((et, i) => ({
        id: `mover-${et}`,
        label: `Mover a ${et}`,
        separada: i === 0,
        onSelect: () => onMover(t, et),
      })),
    { id: "ganada", label: "Marcar como Ganada…", separada: true, onSelect: () => onGanar(t) },
    { id: "perdida", label: "Marcar como Perdida…", onSelect: () => onPerder(t) },
  ];

  return (
    <div ref={raiz} className="flex flex-col gap-3">
      <p id={`${baseId}-ayuda`} className="sr-only">
        Alt + flecha izquierda o derecha para cambiar de etapa. Más acciones en el botón de la tarjeta.
      </p>
      <div
        role="region"
        aria-label="Oportunidades abiertas por etapa"
        tabIndex={0}
        className="w-full overflow-x-auto pb-2 outline-none focus-visible:outline-2 focus-visible:outline-focus-ring"
      >
        <div className="flex w-max items-start gap-kanban-board-gap">
          {config.etapas.map((etapa) => {
            const deEtapa = tarjetas.filter((t) => t.oportunidad.etapa === etapa).sort(ordenColumna);
            const valor = deEtapa.reduce((s, t) => s + t.oportunidad.valor, 0);
            const tituloId = `${baseId}-${etapa}`;
            const resaltada = etapaResaltada === etapa;
            return (
              <section
                key={etapa}
                data-etapa={etapa}
                aria-labelledby={tituloId}
                {...zona(etapa)}
                className={`flex w-kanban-board-column-width shrink-0 flex-col gap-kanban-board-column-gap rounded-(--ds-kanban-board-column-radius) p-kanban-board-column-padding transition-colors ${
                  sobre === etapa ? "bg-kanban-board-drop-background" : "bg-kanban-board-column-background"
                } ${resaltada ? "ring-2 ring-focus-ring" : ""}`}
              >
                <header className="px-kanban-board-header-padding-x py-kanban-board-header-padding-y">
                  <h2 id={tituloId} className="flex items-baseline justify-between gap-2">
                    <span className="text-kanban-board-header-title-typography text-kanban-board-header-title-text">
                      {etapa}
                    </span>
                    <span className="text-label-sm text-text-faint tabular-nums">
                      {config.probabilidadPorEtapa[etapa]}%
                    </span>
                  </h2>
                  <p className="text-kanban-board-header-meta-typography text-kanban-board-header-meta-text tabular-nums">
                    <span className="sr-only">{plural(deEtapa.length, "oportunidad", "oportunidades")}, </span>
                    <span aria-hidden>{deEtapa.length} · </span>
                    {formatAmount(valor)}
                  </p>
                </header>
                {deEtapa.length === 0 ? (
                  <p className="rounded-deal-card-radius border border-dashed border-border py-kanban-board-empty-padding-y text-center text-kanban-board-empty-typography text-kanban-board-empty-text">
                    {arrastrando ? "Suelta aquí" : "Sin oportunidades en esta etapa"}
                  </p>
                ) : (
                  <ul className="flex flex-col gap-kanban-board-column-gap">
                    {deEtapa.map((t) => (
                      <li
                        key={t.oportunidad.id}
                        data-oportunidad={t.oportunidad.id}
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer.setData(TIPO_ARRASTRE, t.oportunidad.id);
                          e.dataTransfer.effectAllowed = "move";
                          setArrastrando(t.oportunidad.id);
                        }}
                        onDragEnd={() => {
                          setArrastrando(null);
                          setSobre(null);
                        }}
                        onKeyDown={(e) => alTeclear(t, e)}
                        className={`cursor-grab active:cursor-grabbing ${
                          arrastrando === t.oportunidad.id ? "opacity-(--ds-deal-card-dragging-opacity)" : ""
                        }`}
                      >
                        <TarjetaOportunidad
                          tarjeta={t}
                          hoy={hoy}
                          opciones={opcionesDe(t)}
                          onAbrir={() => onAbrir(t)}
                          ayudaId={`${baseId}-ayuda`}
                        />
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      </div>

      {/* Zonas de cierre: aparecen solo mientras se arrastra una tarjeta, fijas al pie de la pantalla. */}
      {arrastrando && (
        <div className="sticky bottom-4 z-20 grid grid-cols-2 gap-3" aria-hidden>
          <ZonaCierre
            etiqueta="Ganada"
            detalle="Confirmas el valor final"
            icono={<Trophy className="size-5" />}
            activa={sobre === "Ganada"}
            {...zona("Ganada")}
          />
          <ZonaCierre
            etiqueta="Perdida"
            detalle="Eliges el motivo"
            icono={<XCircle className="size-5" />}
            activa={sobre === "Perdida"}
            {...zona("Perdida")}
          />
        </div>
      )}
    </div>
  );
}

function ZonaCierre({
  etiqueta,
  detalle,
  icono,
  activa,
  ...eventos
}: {
  etiqueta: string;
  detalle: string;
  icono: ReactNode;
  activa: boolean;
  onDragOver: (e: DragEvent) => void;
  onDragLeave: (e: DragEvent) => void;
  onDrop: (e: DragEvent) => void;
}) {
  return (
    <div
      {...eventos}
      className={`flex items-center justify-center gap-3 rounded-card border-2 border-dashed px-4 py-5 shadow-overlay transition-colors ${
        activa ? "border-text bg-surface-hover text-text" : "border-border-strong bg-surface-raised text-text-muted"
      }`}
    >
      {icono}
      <span className="flex flex-col">
        <span className="text-body-strong text-text">Soltar como {etiqueta}</span>
        <span className="text-label-sm">{detalle}</span>
      </span>
    </div>
  );
}
