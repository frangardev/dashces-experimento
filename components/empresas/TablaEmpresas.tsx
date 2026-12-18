"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { IconButton, RecordTable, StatusLabel, type RecordTableColumn } from "@dashces/ui";
import { ArrowUpRight, Ban, BriefcaseBusiness, Search, UserPlus } from "lucide-react";
import { ETIQUETA_ESTADO, STATUS_UI, dominio, haceCuanto, nombrePais, urlSitio, type FilaEmpresa } from "@/lib/empresas";
import { diaMes, vencimientoRelativo } from "@/lib/fechas";
import { hrefEmpresa } from "@/lib/rutas";

interface Props {
  filas: FilaEmpresa[];
  hoy: string;
  seleccion: string[];
  onSeleccion: (ids: string[]) => void;
  onAbrir: (fila: FilaEmpresa) => void;
  onAgregarContacto: (fila: FilaEmpresa) => void;
  onBuscarContacto: (fila: FilaEmpresa) => void;
  onCrearOportunidad: (fila: FilaEmpresa) => void;
  onDescartar: (fila: FilaEmpresa) => void;
  vacio: ReactNode;
}

const Vacio = () => <span className="text-text-muted">—</span>;

export function TablaEmpresas(p: Props) {
  const columnas: RecordTableColumn<FilaEmpresa>[] = [
    {
      id: "empresa",
      header: "Empresa",
      rowHeader: true,
      cell: ({ empresa: e }) => (
        <div className="flex min-w-44 flex-col">
          <Link href={hrefEmpresa(e.id)} scroll={false} className="text-label-strong text-text hover:underline">
            {e.nombre}
          </Link>
          <a
            href={urlSitio(e.sitioWeb)}
            target="_blank"
            rel="noreferrer"
            className="w-fit text-caption text-text-muted hover:text-text hover:underline"
          >
            {dominio(e.sitioWeb)}
            <span className="sr-only"> (se abre en otra pestaña)</span>
          </a>
        </div>
      ),
    },
    { id: "industria", header: "Industria", cell: ({ empresa: e }) => e.industria || <Vacio /> },
    { id: "tamano", header: "Tamaño", cell: ({ empresa: e }) => <span className="whitespace-nowrap">{e.tamano || <Vacio />}</span> },
    { id: "pais", header: "País", cell: ({ empresa: e }) => (e.pais ? nombrePais(e.pais) : <Vacio />) },
    { id: "fuente", header: "Fuente", cell: ({ empresa: e }) => <span className="whitespace-nowrap">{e.fuente}</span> },
    {
      id: "estado",
      header: "Estado",
      cell: ({ empresa: e }) => (
        <span className="whitespace-nowrap" title={e.estado === "Descartada" && e.motivoDescarte ? e.motivoDescarte : undefined}>
          <StatusLabel status={STATUS_UI[e.estado]} label={ETIQUETA_ESTADO[e.estado]} />
        </span>
      ),
    },
    { id: "contactos", header: "Contactos", align: "end", cell: (f) => <span className="tabular-nums">{f.contactos.length}</span> },
    {
      id: "encaja",
      header: "Por qué encaja",
      cell: ({ empresa: e }) =>
        e.porQueEncaja ? (
          <span className="line-clamp-2 block max-w-64 min-w-48 text-text-muted" title={e.porQueEncaja}>
            {e.porQueEncaja}
          </span>
        ) : (
          <Vacio />
        ),
    },
    {
      id: "actividad",
      header: "Última actividad",
      cell: ({ empresa: e }) => <span className="whitespace-nowrap">{haceCuanto(e.ultimaActividad, p.hoy)}</span>,
    },
    {
      id: "paso",
      header: "Próximo paso",
      cell: (f) => {
        const t = f.proximoPaso;
        if (!t) return <span className="whitespace-nowrap text-text-muted">Sin próximo paso</span>;
        const vencida = t.vencimiento < p.hoy;
        return (
          <div className="flex max-w-60 min-w-44 flex-col">
            <span className="truncate" title={f.proximoPasoTitulo}>
              {f.proximoPasoTitulo}
            </span>
            <span className={`text-caption ${vencida ? "text-danger" : "text-text-muted"}`}>
              {vencida ? `Vencida · ${diaMes(t.vencimiento)}` : vencimientoRelativo(t.vencimiento, p.hoy, t.hora)}
            </span>
          </div>
        );
      },
    },
    {
      id: "acciones-fila",
      header: "Acciones rápidas",
      hideHeader: true,
      cell: (f) => <AccionesFila fila={f} {...p} />,
    },
  ];

  return (
    <RecordTable
      caption="Empresas"
      columns={columnas}
      rows={p.filas}
      getRowId={(f) => f.empresa.id}
      getRowLabel={(f) => f.empresa.nombre}
      selectable
      selectedIds={p.seleccion}
      onSelectionChange={p.onSeleccion}
      selectAllLabel="Seleccionar todas las empresas visibles"
      rowAction={{ icon: ArrowUpRight, label: (f) => `Abrir ${f.empresa.nombre}`, onAction: p.onAbrir }}
      empty={p.vacio}
    />
  );
}

function AccionesFila({ fila, ...p }: { fila: FilaEmpresa } & Props) {
  const { empresa: e } = fila;
  const descartada = e.estado === "Descartada";
  const sinContactos = fila.contactos.length === 0;
  return (
    <div className="flex items-center gap-1">
      <IconButton size="sm" variant="ghost" icon={UserPlus} label={`Agregar contacto a ${e.nombre}`} onClick={() => p.onAgregarContacto(fila)} />
      <IconButton
        size="sm"
        variant="ghost"
        icon={Search}
        label={
          fila.buscandoContacto
            ? `${e.nombre} ya tiene una tarea “Buscar contacto” pendiente`
            : `Crear tarea “Buscar contacto” para ${e.nombre}`
        }
        disabled={fila.buscandoContacto || descartada}
        onClick={() => p.onBuscarContacto(fila)}
      />
      <IconButton
        size="sm"
        variant="ghost"
        icon={BriefcaseBusiness}
        label={sinContactos ? `Crear oportunidad: primero agrega un contacto a ${e.nombre}` : `Crear oportunidad con ${e.nombre}`}
        disabled={sinContactos}
        onClick={() => p.onCrearOportunidad(fila)}
      />
      <IconButton
        size="sm"
        variant="ghost"
        icon={Ban}
        label={descartada ? `${e.nombre} ya está descartada` : `Descartar ${e.nombre}`}
        disabled={descartada}
        onClick={() => p.onDescartar(fila)}
      />
    </div>
  );
}
