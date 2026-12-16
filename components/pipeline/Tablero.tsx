"use client";

// Tablero kanban de oportunidades abiertas. Usa los mismos tokens que
// KanbanBoard de @dashces/ui, pero la tarjeta lleva días en la etapa, marca de
// estancada y menú, y al arrastrar aparecen las zonas Ganada y Perdida.

import Link from "next/link";
import { useEffect, useId, useRef, useState, type DragEvent, type KeyboardEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CircleExclamationPoint,
  CircleX,
  Ellipsis,
  Hourglass,
  Trophy,
} from "lucide-react";
import { IconButton, formatAmount, formatCount } from "@dashces/ui";
import { vencimientoRelativo } from "@/lib/fechas";
import type { TarjetaOportunidad } from "@/lib/pipeline";
import type { EtapaAbierta } from "@/lib/tipos";

type Destino = EtapaAbierta | "ganada" | "perdida";

export interface PropsTablero {
  etapas: EtapaAbierta[];
  columnas: Map<EtapaAbierta, TarjetaOportunidad[]>;
  hoy: string;
  diasParaEstancada: number;
  onMover: (id: string, etapa: EtapaAbierta) => void;
  onGanar: (id: string) => void;
  onPerder: (id: string) => void;
  /** Texto de una columna vacía. */
  textoVacia?: string;
}

function nombreDe(t: TarjetaOportunidad): string {
  return t.empresa?.nombre ?? t.oportunidad.nombre;
}

export function Tablero({
  etapas,
  columnas,
  hoy,
  diasParaEstancada,
  onMover,
  onGanar,
  onPerder,
  textoVacia = "Sin oportunidades",
}: PropsTablero) {
  const idBase = useId();
  const tableroRef = useRef<HTMLDivElement>(null);
  const [arrastrando, setArrastrando] = useState<string | null>(null);
  const [sobre, setSobre] = useState<Destino | null>(null);
  const [aviso, setAviso] = useState("");
  const enfocar = useRef<string | null>(null);

  const todas = [...columnas.values()].flat();
  const buscar = (id: string) => todas.find((t) => t.oportunidad.id === id);

  // Tras mover con el teclado, el foco sigue a la tarjeta en su nueva columna.
  useEffect(() => {
    if (!enfocar.current) return;
    tableroRef.current
      ?.querySelector<HTMLElement>(`[data-oportunidad="${CSS.escape(enfocar.current)}"] [data-abrir]`)
      ?.focus();
    enfocar.current = null;
  });

  function mover(t: TarjetaOportunidad, etapa: EtapaAbierta) {
    if (t.oportunidad.etapa === etapa) return;
    onMover(t.oportunidad.id, etapa);
    setAviso(`${nombreDe(t)} pasó a ${etapa}.`);
  }

  function terminar() {
    setArrastrando(null);
    setSobre(null);
  }

  function soltar(destino: Destino, evento: DragEvent) {
    evento.preventDefault();
    const id = evento.dataTransfer.getData("text/plain") || arrastrando;
    const t = id ? buscar(id) : undefined;
    terminar();
    if (!t) return;
    if (destino === "ganada") onGanar(t.oportunidad.id);
    else if (destino === "perdida") onPerder(t.oportunidad.id);
    else mover(t, destino);
  }

  const zona = (destino: Destino) => ({
    onDragOver: (e: DragEvent) => {
      if (!arrastrando) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = "move";
      if (sobre !== destino) setSobre(destino);
    },
    onDragLeave: (e: DragEvent) => {
      if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setSobre((s) => (s === destino ? null : s));
    },
    onDrop: (e: DragEvent) => soltar(destino, e),
  });

  function teclas(t: TarjetaOportunidad, evento: KeyboardEvent) {
    if (!evento.altKey || (evento.key !== "ArrowRight" && evento.key !== "ArrowLeft")) return;
    evento.preventDefault();
    const i = etapas.indexOf(t.oportunidad.etapa as EtapaAbierta);
    const destino = etapas[i + (evento.key === "ArrowRight" ? 1 : -1)];
    if (!destino) return;
    enfocar.current = t.oportunidad.id;
    mover(t, destino);
  }

  return (
    <div className="flex flex-col gap-4">
      <p id={`${idBase}-ayuda`} className="sr-only">
        Alt + flecha izquierda o derecha para cambiar de etapa. El menú de la tarjeta tiene más acciones.
      </p>
      <p role="status" className="sr-only">
        {aviso}
      </p>
      <div
        ref={tableroRef}
        role="region"
        aria-label="Oportunidades abiertas por etapa"
        tabIndex={0}
        className="w-full overflow-x-auto pb-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
      >
        <div className="flex w-max items-stretch gap-kanban-board-gap">
          {etapas.map((etapa, i) => {
            const lista = columnas.get(etapa) ?? [];
            const total = lista.reduce((s, t) => s + t.oportunidad.valor, 0);
            const idTitulo = `${idBase}-col-${i}`;
            return (
              <section
                key={etapa}
                aria-labelledby={idTitulo}
                {...zona(etapa)}
                className={[
                  "flex min-h-64 w-kanban-board-column-width shrink-0 flex-col gap-kanban-board-column-gap rounded-(--ds-kanban-board-column-radius) p-kanban-board-column-padding",
                  "transition-colors duration-(--ds-duration-fast) ease-standard",
                  sobre === etapa ? "bg-kanban-board-drop-background" : "bg-kanban-board-column-background",
                ].join(" ")}
              >
                <header className="px-kanban-board-header-padding-x py-kanban-board-header-padding-y">
                  <h3
                    id={idTitulo}
                    className="text-kanban-board-header-title-typography text-kanban-board-header-title-text"
                  >
                    {etapa}
                  </h3>
                  <p className="text-kanban-board-header-meta-typography text-kanban-board-header-meta-text tabular-nums">
                    <span className="sr-only">{lista.length === 1 ? "1 oportunidad" : `${lista.length} oportunidades`}, </span>
                    <span aria-hidden>{formatCount(lista.length)} · </span>
                    {formatAmount(total)}
                  </p>
                </header>
                {lista.length === 0 ? (
                  <p className="py-kanban-board-empty-padding-y text-center text-kanban-board-empty-typography text-kanban-board-empty-text">
                    {arrastrando ? "Suelta aquí" : textoVacia}
                  </p>
                ) : (
                  <ul className="flex flex-col gap-kanban-board-column-gap">
                    {lista.map((t) => (
                      <li
                        key={t.oportunidad.id}
                        data-oportunidad={t.oportunidad.id}
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer.setData("text/plain", t.oportunidad.id);
                          e.dataTransfer.effectAllowed = "move";
                          // Se difiere para no cambiar el DOM mientras el navegador arma la imagen arrastrada.
                          setTimeout(() => setArrastrando(t.oportunidad.id), 0);
                        }}
                        onDragEnd={terminar}
                        onKeyDown={(e) => teclas(t, e)}
                        className={[
                          "cursor-grab active:cursor-grabbing",
                          arrastrando === t.oportunidad.id ? "opacity-(--ds-deal-card-dragging-opacity)" : "",
                        ].join(" ")}
                      >
                        <Tarjeta
                          tarjeta={t}
                          hoy={hoy}
                          diasParaEstancada={diasParaEstancada}
                          idAyuda={`${idBase}-ayuda`}
                          anterior={etapas[i - 1]}
                          siguiente={etapas[i + 1]}
                          onMover={(destino) => {
                            enfocar.current = t.oportunidad.id;
                            mover(t, destino);
                          }}
                          onGanar={() => onGanar(t.oportunidad.id)}
                          onPerder={() => onPerder(t.oportunidad.id)}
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

      {arrastrando && (
        <div
          className="sticky bottom-4 z-10 grid grid-cols-2 gap-4"
          role="group"
          aria-label="Cerrar la oportunidad"
        >
          <ZonaCierre icono={Trophy} titulo="Ganada" texto="Confirmas el valor y creas el proyecto" activa={sobre === "ganada"} {...zona("ganada")} />
          <ZonaCierre icono={CircleX} titulo="Perdida" texto="Eliges el motivo" activa={sobre === "perdida"} {...zona("perdida")} />
        </div>
      )}
    </div>
  );
}

function ZonaCierre({
  icono: Icono,
  titulo,
  texto,
  activa,
  ...eventos
}: {
  icono: typeof Trophy;
  titulo: string;
  texto: string;
  activa: boolean;
  onDragOver: (e: DragEvent) => void;
  onDragLeave: (e: DragEvent) => void;
  onDrop: (e: DragEvent) => void;
}) {
  return (
    <div
      {...eventos}
      className={[
        "flex min-h-20 items-center justify-center gap-3 rounded-card border-2 border-dashed px-5 py-4 shadow-overlay transition-colors duration-(--ds-duration-fast) ease-standard",
        activa ? "border-text bg-surface-hover text-text" : "border-border-strong bg-surface-raised text-text-muted",
      ].join(" ")}
    >
      <Icono aria-hidden className="size-6 shrink-0" />
      <span className="flex flex-col">
        <span className="text-label-strong text-text">{titulo}</span>
        <span className="text-caption">{texto}</span>
      </span>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Tarjeta

function Tarjeta({
  tarjeta: t,
  hoy,
  diasParaEstancada,
  idAyuda,
  anterior,
  siguiente,
  onMover,
  onGanar,
  onPerder,
}: {
  tarjeta: TarjetaOportunidad;
  hoy: string;
  diasParaEstancada: number;
  idAyuda: string;
  anterior: EtapaAbierta | undefined;
  siguiente: EtapaAbierta | undefined;
  onMover: (etapa: EtapaAbierta) => void;
  onGanar: () => void;
  onPerder: () => void;
}) {
  const { oportunidad: o, proximoPaso: paso } = t;
  const empresa = nombreDe(t);
  const vencido = paso ? paso.vencimiento < hoy : false;

  return (
    <article className="relative flex flex-col gap-deal-card-gap rounded-deal-card-radius bg-deal-card-background p-deal-card-padding">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <Link
            href={`/oportunidades/${o.id}`}
            draggable={false}
            data-abrir
            aria-describedby={idAyuda}
            className={[
              "block text-start text-deal-card-title-typography text-deal-card-title-text outline-none",
              "after:absolute after:inset-0 after:rounded-deal-card-radius",
              "focus-visible:after:outline-solid focus-visible:after:outline-(length:--ds-border-width-focus) focus-visible:after:outline-offset-(--ds-border-focus-offset) focus-visible:after:outline-focus-ring",
            ].join(" ")}
          >
            {empresa}
          </Link>
          <p className="truncate text-deal-card-company-typography text-deal-card-company-text">{o.servicio}</p>
        </div>
        <MenuTarjeta
          nombre={empresa}
          anterior={anterior}
          siguiente={siguiente}
          onMover={onMover}
          onGanar={onGanar}
          onPerder={onPerder}
          href={`/oportunidades/${o.id}`}
        />
      </div>

      <p className="text-deal-card-amount-typography text-deal-card-amount-text tabular-nums">{formatAmount(o.valor)}</p>

      {paso ? (
        <p className="text-deal-card-due-typography text-deal-card-due-text">
          <span className="line-clamp-2">{paso.titulo}</span>
          <span className={vencido ? "text-deal-card-due-overdue-text" : undefined}>
            {vencido ? "Vencido: " : ""}
            {vencimientoRelativo(paso.vencimiento, hoy, paso.hora)}
          </span>
        </p>
      ) : (
        <p className="flex items-center gap-1.5 text-label-sm-strong text-text">
          <CircleExclamationPoint aria-hidden className="size-4 shrink-0" />
          Sin próximo paso
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2 text-caption text-text-muted">
        <span>
          {t.diasEnEtapa === 0 ? "Entró hoy" : t.diasEnEtapa === 1 ? "1 día en la etapa" : `${t.diasEnEtapa} días en la etapa`}
        </span>
        {t.estancada && (
          <span
            className="inline-flex items-center gap-1 rounded-pill border border-border-strong px-2 py-0.5 text-label-sm-strong text-text"
            title={`Más de ${diasParaEstancada} días sin actividad`}
          >
            <Hourglass aria-hidden className="size-3.5" />
            Estancada
            <span className="sr-only">: {t.diasSinActividad} días sin actividad</span>
          </span>
        )}
      </div>
    </article>
  );
}

// ---------------------------------------------------------------------------
// Menú de la tarjeta

function MenuTarjeta({
  nombre,
  anterior,
  siguiente,
  href,
  onMover,
  onGanar,
  onPerder,
}: {
  nombre: string;
  anterior: EtapaAbierta | undefined;
  siguiente: EtapaAbierta | undefined;
  href: string;
  onMover: (etapa: EtapaAbierta) => void;
  onGanar: () => void;
  onPerder: () => void;
}) {
  const id = useId();
  const [abierto, setAbierto] = useState(false);
  const raiz = useRef<HTMLDivElement>(null);
  const boton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!abierto) return;
    raiz.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
    const fuera = (e: PointerEvent) => {
      if (!raiz.current?.contains(e.target as Node)) setAbierto(false);
    };
    document.addEventListener("pointerdown", fuera);
    return () => document.removeEventListener("pointerdown", fuera);
  }, [abierto]);

  function cerrar(devolverFoco = true) {
    setAbierto(false);
    if (devolverFoco) boton.current?.focus();
  }

  function elegir(accion: () => void, devolverFoco = false) {
    cerrar(devolverFoco);
    accion();
  }

  function teclas(e: KeyboardEvent<HTMLDivElement>) {
    // Que Alt + flechas del menú no muevan la tarjeta.
    e.stopPropagation();
    const items = [...(raiz.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])];
    const actual = items.indexOf(document.activeElement as HTMLElement);
    if (e.key === "Escape") {
      e.preventDefault();
      cerrar();
    } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const paso = e.key === "ArrowDown" ? 1 : -1;
      items[(actual + paso + items.length) % items.length]?.focus();
    } else if (e.key === "Home" || e.key === "End") {
      e.preventDefault();
      items[e.key === "Home" ? 0 : items.length - 1]?.focus();
    } else if (e.key === "Tab") {
      cerrar(false);
    }
  }

  const claseItem =
    "flex w-full items-center gap-2 rounded-row px-3 py-2 text-start text-body text-text outline-none hover:bg-surface-hover focus-visible:bg-surface-hover";

  return (
    <div ref={raiz} className="relative z-10 -mr-1 -mt-1" onKeyDown={abierto ? teclas : undefined}>
      <IconButton
        ref={boton}
        icon={Ellipsis}
        size="sm"
        variant="ghost"
        label={`Acciones de ${nombre}`}
        showTooltip={false}
        aria-haspopup="menu"
        aria-expanded={abierto}
        aria-controls={abierto ? id : undefined}
        draggable={false}
        onClick={() => setAbierto((a) => !a)}
      />
      {abierto && (
        <div
          id={id}
          role="menu"
          aria-label={`Acciones de ${nombre}`}
          className="absolute right-0 top-full z-20 mt-1 flex w-60 flex-col gap-0.5 rounded-card border border-border bg-surface-raised p-1.5 shadow-overlay"
        >
          <Link role="menuitem" tabIndex={-1} href={href} className={claseItem} draggable={false}>
            <ArrowUpRight aria-hidden className="size-4 text-text-muted" />
            Abrir detalle
          </Link>
          {anterior && (
            <button role="menuitem" tabIndex={-1} type="button" className={claseItem} onClick={() => elegir(() => onMover(anterior))}>
              <ArrowLeft aria-hidden className="size-4 text-text-muted" />
              Regresar a {anterior}
            </button>
          )}
          {siguiente && (
            <button role="menuitem" tabIndex={-1} type="button" className={claseItem} onClick={() => elegir(() => onMover(siguiente))}>
              <ArrowRight aria-hidden className="size-4 text-text-muted" />
              Pasar a {siguiente}
            </button>
          )}
          <div role="separator" className="my-1 border-t border-border" />
          <button role="menuitem" tabIndex={-1} type="button" className={claseItem} onClick={() => elegir(onGanar)}>
            <Trophy aria-hidden className="size-4 text-text-muted" />
            Marcar como ganada
          </button>
          <button role="menuitem" tabIndex={-1} type="button" className={claseItem} onClick={() => elegir(onPerder)}>
            <CircleX aria-hidden className="size-4 text-text-muted" />
            Marcar como perdida
          </button>
        </div>
      )}
    </div>
  );
}
