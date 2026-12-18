"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { Ban, Handshake, ListPlus, UserPlus } from "lucide-react";
import { Avatar, IconButton, RecordTable, SignalBadge, StatusLabel } from "@dashces/ui";
import { HOY, PAISES, tareaBuscarContacto, tituloConVerbo } from "@/lib/crm";
import { ESTADO_ETIQUETA, recortar, type FilaEmpresa } from "@/lib/empresas";
import { haceCuanto, monto, vencimientoRelativo } from "@/lib/formato";
import { enlaceTexto } from "@/lib/estilos";
import type { Empresa, Tarea } from "@/lib/tipos";

interface Props {
  filas: FilaEmpresa[];
  tareas: Tarea[];
  seleccion: string[];
  onSeleccion: (ids: string[]) => void;
  /** Empresa cuya señal de compra se marca (una sola por tabla). */
  senalDestacada: string | null;
  vacio: ReactNode;
  onAgregarContacto: (empresa: Empresa) => void;
  onCrearTarea: (empresa: Empresa) => void;
  onCrearOportunidad: (empresa: Empresa) => void;
  onDescartar: (empresa: Empresa) => void;
}

const Nada = () => <span className="text-text-muted">—</span>;

export function TablaEmpresas({
  filas,
  tareas,
  seleccion,
  onSeleccion,
  senalDestacada,
  vacio,
  onAgregarContacto,
  onCrearTarea,
  onCrearOportunidad,
  onDescartar,
}: Props) {
  return (
    <RecordTable
      caption="Empresas"
      rows={filas}
      getRowId={(f) => f.empresa.id}
      getRowLabel={(f) => f.empresa.nombre}
      selectable
      selectedIds={seleccion}
      onSelectionChange={onSeleccion}
      selectAllLabel="Seleccionar todas las empresas visibles"
      empty={vacio}
      columns={[
        {
          id: "empresa",
          header: "Empresa",
          rowHeader: true,
          cell: ({ empresa: e }) => (
            <span className="flex items-center gap-3">
              <Avatar name={e.nombre} decorative />
              <span>
                <span className="block">{e.nombre}</span>
                {e.sitioWeb ? (
                  <a
                    href={`https://${e.sitioWeb}`}
                    target="_blank"
                    rel="noreferrer"
                    className={`block text-caption text-text-muted ${enlaceTexto}`}
                  >
                    {e.sitioWeb}
                  </a>
                ) : (
                  <span className="block text-caption text-text-muted">Sin sitio web</span>
                )}
              </span>
            </span>
          ),
        },
        { id: "industria", header: "Industria", cell: ({ empresa: e }) => e.industria || <Nada /> },
        {
          id: "tamano",
          header: "Tamaño",
          cell: ({ empresa: e }) =>
            e.tamano ? (
              <>
                {e.tamano}
                <span className="block text-caption text-text-muted">personas</span>
              </>
            ) : (
              <Nada />
            ),
        },
        { id: "pais", header: "País", cell: ({ empresa: e }) => (e.pais ? PAISES[e.pais] ?? e.pais : <Nada />) },
        { id: "fuente", header: "Fuente", cell: ({ empresa: e }) => e.fuente },
        {
          id: "estado",
          header: "Estado",
          cell: ({ empresa: e, abiertas }) => {
            const principal = abiertas[0];
            return (
              <>
                <StatusLabel status={ESTADO_ETIQUETA[e.estado]} />
                {principal ? (
                  <Link
                    href={`/oportunidades/${principal.id}`}
                    className={`block text-caption text-text-muted ${enlaceTexto}`}
                  >
                    {`${principal.etapa} · ${monto(principal.valor)}`}
                    {abiertas.length > 1 ? ` · +${abiertas.length - 1}` : ""}
                  </Link>
                ) : e.estado === "Descartada" && e.motivoDescarte ? (
                  <span className="block text-caption text-text-muted">{e.motivoDescarte}</span>
                ) : null}
              </>
            );
          },
        },
        {
          id: "contactos",
          header: "Contactos",
          align: "end",
          cell: ({ contactos }) => (contactos ? contactos.toLocaleString("es-MX") : <Nada />),
        },
        {
          id: "encaja",
          header: "Por qué encaja",
          cell: ({ empresa: e }) => (
            <>
              {e.porQueEncaja ? (
                <span className="block" title={e.porQueEncaja}>
                  {recortar(e.porQueEncaja)}
                </span>
              ) : (
                <Nada />
              )}
              {e.senalDeCompra &&
                (e.id === senalDestacada ? (
                  <span className="mt-1 block">
                    <SignalBadge>{e.senalDeCompra}</SignalBadge>
                  </span>
                ) : (
                  <span className="block text-caption text-text-muted">{`Señal: ${e.senalDeCompra}`}</span>
                ))}
            </>
          ),
        },
        {
          id: "actividad",
          header: "Última actividad",
          cell: ({ empresa: e }) => <span className="text-text-muted">{haceCuanto(e.ultimaActividad, HOY)}</span>,
        },
        {
          id: "paso",
          header: "Próximo paso",
          cell: ({ proximoPaso: t }) => {
            if (!t) return <span className="text-text-muted">Sin próximo paso</span>;
            const vencida = t.vencimiento < HOY;
            const cuando = vencimientoRelativo(t.vencimiento, HOY, t.hora);
            return (
              <>
                {tituloConVerbo(t.titulo)}
                <span className={vencida ? "block text-caption text-danger" : "block text-caption text-text-muted"}>
                  {vencida ? `Vencida · ${cuando}` : cuando}
                </span>
              </>
            );
          },
        },
        {
          id: "acciones",
          header: "Acciones",
          hideHeader: true,
          align: "end",
          cell: ({ empresa: e, contactos }) => {
            const tarea = tareaBuscarContacto(tareas, e.id);
            const descartada = e.estado === "Descartada";
            return (
              <span className="flex items-center justify-end gap-1">
                <IconButton
                  size="sm"
                  icon={UserPlus}
                  label={`Agregar contacto a ${e.nombre}`}
                  onClick={() => onAgregarContacto(e)}
                />
                <IconButton
                  size="sm"
                  icon={ListPlus}
                  label={
                    tarea
                      ? `${e.nombre} ya tiene la tarea “Buscar contacto” (${vencimientoRelativo(tarea.vencimiento, HOY, tarea.hora)})`
                      : `Crear tarea “Buscar contacto” para ${e.nombre}`
                  }
                  disabled={Boolean(tarea) || descartada}
                  onClick={() => onCrearTarea(e)}
                />
                <IconButton
                  size="sm"
                  icon={Handshake}
                  label={
                    contactos
                      ? `Crear oportunidad con ${e.nombre}`
                      : `Agrega un contacto a ${e.nombre} para crear una oportunidad`
                  }
                  disabled={!contactos || descartada}
                  onClick={() => onCrearOportunidad(e)}
                />
                <IconButton
                  size="sm"
                  variant="ghost"
                  icon={Ban}
                  label={descartada ? `${e.nombre} ya está descartada` : `Descartar ${e.nombre}`}
                  disabled={descartada}
                  onClick={() => onDescartar(e)}
                />
              </span>
            );
          },
        },
      ]}
    />
  );
}
