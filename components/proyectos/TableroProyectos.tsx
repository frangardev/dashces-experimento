"use client";

// Tablero de proyectos por etapa. Usa los mismos tokens que el tablero del
// Pipeline. Se mueve de etapa arrastrando, con Alt + flechas o desde el menú.

import Link from "next/link";
import { useEffect, useId, useRef, useState, type DragEvent, type KeyboardEvent } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, CalendarClock, Ellipsis } from "lucide-react";
import { IconButton, ProgressBar, formatAmount, formatCount } from "@dashces/ui";
import { fechaCorta } from "@/lib/fechas";
import type { FilaProyecto } from "@/lib/proyectos";
import type { EtapaProyecto } from "@/lib/tipos";
import { AlertaEntregaBadge } from "./AlertaEntrega";

export interface PropsTableroProyectos {
  etapas: EtapaProyecto[];
  columnas: Map<EtapaProyecto, FilaProyecto[]>;
  onMover: (id: string, etapa: EtapaProyecto) => void;
  textoVacia?: string;
}

export function TableroProyectos({ etapas, columnas, onMover, textoVacia = "Sin proyectos" }: PropsTableroProyectos) {
  const idBase = useId();
  const tableroRef = useRef<HTMLDivElement>(null);
  const [arrastrando, setArrastrando] = useState<string | null>(null);
  const [sobre, setSobre] = useState<EtapaProyecto | null>(null);
  const [aviso, setAviso] = useState("");
  const enfocar = useRef<string | null>(null);

  const todas = [...columnas.values()].flat();
  const buscar = (id: string) => todas.find((f) => f.proyecto.id === id);

  // Tras mover con el teclado o el menú, el foco sigue a la tarjeta en su nueva columna.
  useEffect(() => {
    if (!enfocar.current) return;
    tableroRef.current
      ?.querySelector<HTMLElement>(`[data-proyecto="${CSS.escape(enfocar.current)}"] [data-foco]`)
      ?.focus();
    enfocar.current = null;
  });

  function mover(f: FilaProyecto, etapa: EtapaProyecto) {
    if (f.proyecto.etapa === etapa) return;
    onMover(f.proyecto.id, etapa);
    setAviso(`${f.proyecto.nombre} pasó a ${etapa}.`);
  }

  function terminar() {
    setArrastrando(null);
    setSobre(null);
  }

  const zona = (etapa: EtapaProyecto) => ({
    onDragOver: (e: DragEvent) => {
      if (!arrastrando) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = "move";
      if (sobre !== etapa) setSobre(etapa);
    },
    onDragLeave: (e: DragEvent) => {
      if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setSobre((s) => (s === etapa ? null : s));
    },
    onDrop: (e: DragEvent) => {
      e.preventDefault();
      const id = e.dataTransfer.getData("text/plain") || arrastrando;
      const f = id ? buscar(id) : undefined;
      terminar();
      if (f) mover(f, etapa);
    },
  });

  function teclas(f: FilaProyecto, evento: KeyboardEvent) {
    if (!evento.altKey || (evento.key !== "ArrowRight" && evento.key !== "ArrowLeft")) return;
    evento.preventDefault();
    const i = etapas.indexOf(f.proyecto.etapa);
    const destino = etapas[i + (evento.key === "ArrowRight" ? 1 : -1)];
    if (!destino) return;
    enfocar.current = f.proyecto.id;
    mover(f, destino);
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
        aria-label="Proyectos por etapa"
        tabIndex={0}
        className="w-full overflow-x-auto pb-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
      >
        <div className="flex w-max items-stretch gap-kanban-board-gap">
          {etapas.map((etapa, i) => {
            const lista = columnas.get(etapa) ?? [];
            const total = lista.reduce((s, f) => s + f.proyecto.valor, 0);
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
                  <h3 id={idTitulo} className="text-kanban-board-header-title-typography text-kanban-board-header-title-text">
                    {etapa}
                  </h3>
                  <p className="text-kanban-board-header-meta-typography text-kanban-board-header-meta-text tabular-nums">
                    <span className="sr-only">{lista.length === 1 ? "1 proyecto" : `${lista.length} proyectos`}, </span>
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
                    {lista.map((f) => (
                      <li
                        key={f.proyecto.id}
                        data-proyecto={f.proyecto.id}
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer.setData("text/plain", f.proyecto.id);
                          e.dataTransfer.effectAllowed = "move";
                          setTimeout(() => setArrastrando(f.proyecto.id), 0);
                        }}
                        onDragEnd={terminar}
                        onKeyDown={(e) => teclas(f, e)}
                        className={[
                          "cursor-grab active:cursor-grabbing",
                          arrastrando === f.proyecto.id ? "opacity-(--ds-deal-card-dragging-opacity)" : "",
                        ].join(" ")}
                      >
                        <TarjetaProyecto
                          fila={f}
                          etapas={etapas}
                          idAyuda={`${idBase}-ayuda`}
                          onMover={(destino) => {
                            enfocar.current = f.proyecto.id;
                            mover(f, destino);
                          }}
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
    </div>
  );
}

// ---------------------------------------------------------------------------
// Tarjeta

function TarjetaProyecto({
  fila: f,
  etapas,
  idAyuda,
  onMover,
}: {
  fila: FilaProyecto;
  etapas: EtapaProyecto[];
  idAyuda: string;
  onMover: (etapa: EtapaProyecto) => void;
}) {
  const { proyecto: p } = f;
  const i = etapas.indexOf(p.etapa);
  const hrefOrigen = p.oportunidadId && f.oportunidad ? `/oportunidades/${p.oportunidadId}` : null;

  return (
    <article className="relative flex flex-col gap-deal-card-gap rounded-deal-card-radius bg-deal-card-background p-deal-card-padding">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h4 className="text-deal-card-title-typography text-deal-card-title-text">{p.nombre}</h4>
          <p className="truncate text-deal-card-company-typography text-deal-card-company-text">
            {f.cliente?.nombre ?? "Cliente sin registrar"}
          </p>
        </div>
        <MenuProyecto
          nombre={p.nombre}
          etapa={p.etapa}
          anterior={etapas[i - 1]}
          siguiente={etapas[i + 1]}
          etapas={etapas}
          hrefOrigen={hrefOrigen}
          idAyuda={idAyuda}
          onMover={onMover}
        />
      </div>

      <p className="text-deal-card-amount-typography text-deal-card-amount-text tabular-nums">{formatAmount(p.valor)}</p>

      <ProgressBar label={`Avance de ${p.nombre}`} value={p.avance} valueText={`${p.avance}%`} />

      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-deal-card-due-typography text-deal-card-due-text">
        <span className="inline-flex items-center gap-1.5">
          <CalendarClock aria-hidden className="size-3.5 shrink-0" />
          Entrega: {fechaCorta(p.fechaEntrega)}
        </span>
        {f.alerta && <AlertaEntregaBadge alerta={f.alerta} />}
      </p>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2 text-caption text-text-muted">
        <span>{p.responsable}</span>
        {hrefOrigen ? (
          <Link href={hrefOrigen} draggable={false} className="inline-flex items-center gap-1 rounded-sm hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring">
            Oportunidad
            <ArrowUpRight aria-hidden className="size-3.5" />
            <span className="sr-only"> de origen de {p.nombre}</span>
          </Link>
        ) : (
          <span>Sin oportunidad de origen</span>
        )}
      </div>
    </article>
  );
}

// ---------------------------------------------------------------------------
// Menú de la tarjeta

function MenuProyecto({
  nombre,
  etapa,
  anterior,
  siguiente,
  etapas,
  hrefOrigen,
  idAyuda,
  onMover,
}: {
  nombre: string;
  etapa: EtapaProyecto;
  anterior: EtapaProyecto | undefined;
  siguiente: EtapaProyecto | undefined;
  etapas: EtapaProyecto[];
  hrefOrigen: string | null;
  idAyuda: string;
  onMover: (etapa: EtapaProyecto) => void;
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

  function teclas(e: KeyboardEvent<HTMLDivElement>) {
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
  const otras = etapas.filter((e) => e !== etapa && e !== anterior && e !== siguiente);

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
        aria-describedby={idAyuda}
        data-foco
        draggable={false}
        onClick={() => setAbierto((a) => !a)}
      />
      {abierto && (
        <div
          id={id}
          role="menu"
          aria-label={`Acciones de ${nombre}`}
          className="absolute right-0 top-full z-20 mt-1 flex w-64 flex-col gap-0.5 rounded-card border border-border bg-surface-raised p-1.5 shadow-overlay"
        >
          {hrefOrigen && (
            <>
              <Link role="menuitem" tabIndex={-1} href={hrefOrigen} className={claseItem} draggable={false}>
                <ArrowUpRight aria-hidden className="size-4 text-text-muted" />
                Abrir oportunidad de origen
              </Link>
              <div role="separator" className="my-1 border-t border-border" />
            </>
          )}
          {anterior && (
            <button role="menuitem" tabIndex={-1} type="button" className={claseItem} onClick={() => { cerrar(false); onMover(anterior); }}>
              <ArrowLeft aria-hidden className="size-4 text-text-muted" />
              Regresar a {anterior}
            </button>
          )}
          {siguiente && (
            <button role="menuitem" tabIndex={-1} type="button" className={claseItem} onClick={() => { cerrar(false); onMover(siguiente); }}>
              <ArrowRight aria-hidden className="size-4 text-text-muted" />
              Pasar a {siguiente}
            </button>
          )}
          {otras.map((destino) => (
            <button key={destino} role="menuitem" tabIndex={-1} type="button" className={claseItem} onClick={() => { cerrar(false); onMover(destino); }}>
              <span aria-hidden className="size-4" />
              Mover a {destino}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
