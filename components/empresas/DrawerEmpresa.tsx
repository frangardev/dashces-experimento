"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { Button, Drawer, SignalBadge, StatusLabel } from "@dashces/ui";
import { Ban, BriefcaseBusiness, ExternalLink, Search, UserPlus } from "lucide-react";
import {
  ETIQUETA_ESTADO,
  STATUS_UI,
  dominio,
  haceCuanto,
  nombrePais,
  urlSitio,
  type FilaEmpresa,
} from "@/lib/empresas";
import { diaMes, vencimientoRelativo } from "@/lib/fechas";
import { tituloTarea } from "@/lib/hoy";
import { hrefOportunidad } from "@/lib/rutas";
import { useCrm } from "@/lib/store";

const mxn = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 0 });

interface Props {
  fila: FilaEmpresa | undefined;
  onCerrar: () => void;
  onAgregarContacto: (fila: FilaEmpresa) => void;
  onBuscarContacto: (fila: FilaEmpresa) => void;
  onCrearOportunidad: (fila: FilaEmpresa) => void;
  onDescartar: (fila: FilaEmpresa) => void;
}

/** Detalle de una empresa (`/empresas?empresa=…`): datos, contactos, oportunidades y tareas. */
export function DrawerEmpresa({ fila, onCerrar, ...acciones }: Props) {
  const { datos, hoy } = useCrm();
  if (!fila) return <Drawer open={false} onOpenChange={onCerrar} title="Empresa">{null}</Drawer>;

  const { empresa: e, contactos } = fila;
  const oportunidades = datos.oportunidades
    .filter((o) => o.empresaId === e.id)
    .sort((a, b) => Number(b.estado === "Abierta") - Number(a.estado === "Abierta") || b.fechaCreacion.localeCompare(a.fechaCreacion));
  const tareas = datos.tareas
    .filter((t) => t.empresaId === e.id && t.estado === "Pendiente")
    .sort((a, b) => a.vencimiento.localeCompare(b.vencimiento));
  const descripcion = [e.industria, nombrePais(e.pais), e.tamano && `${e.tamano} personas`].filter(Boolean).join(" · ");
  const accion = (f: (fila: FilaEmpresa) => void) => () => {
    onCerrar();
    f(fila);
  };

  return (
    <Drawer
      open
      onOpenChange={(o) => !o && onCerrar()}
      title={e.nombre}
      description={descripcion || undefined}
      footer={
        <div className="flex flex-wrap justify-end gap-2">
          {e.estado !== "Descartada" && (
            <Button variant="ghost" icon={Ban} onClick={accion(acciones.onDescartar)}>
              Descartar
            </Button>
          )}
          {contactos.length ? (
            <Button variant="secondary" icon={BriefcaseBusiness} onClick={accion(acciones.onCrearOportunidad)}>
              Crear oportunidad
            </Button>
          ) : (
            !fila.buscandoContacto && (
              <Button variant="secondary" icon={Search} onClick={accion(acciones.onBuscarContacto)}>
                Buscar contacto
              </Button>
            )
          )}
          <Button icon={UserPlus} onClick={accion(acciones.onAgregarContacto)}>
            Agregar contacto
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <StatusLabel status={STATUS_UI[e.estado]} label={ETIQUETA_ESTADO[e.estado]} />
          <a
            href={urlSitio(e.sitioWeb)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-label text-text-muted hover:text-text hover:underline"
          >
            {dominio(e.sitioWeb)}
            <ExternalLink aria-hidden className="size-3.5" />
            <span className="sr-only">(se abre en otra pestaña)</span>
          </a>
          {e.senalDeCompra && <SignalBadge>{e.senalDeCompra}</SignalBadge>}
        </div>

        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-label">
          <Dato titulo="Fuente">{e.fuente}</Dato>
          <Dato titulo="Alta">{haceCuanto(e.fechaAlta, hoy)}</Dato>
          <Dato titulo="Última actividad">{haceCuanto(e.ultimaActividad, hoy)}</Dato>
          <Dato titulo="Responsable">{e.responsable}</Dato>
          {e.estado === "Descartada" && (
            <div className="col-span-2">
              <Dato titulo="Motivo de descarte">{e.motivoDescarte || "Sin motivo registrado"}</Dato>
            </div>
          )}
        </dl>

        <Seccion titulo="Por qué encaja">
          <p className="text-body text-text">{e.porQueEncaja || <span className="text-text-muted">Sin anotar.</span>}</p>
        </Seccion>

        <Seccion titulo={`Contactos (${contactos.length})`}>
          {contactos.length === 0 ? (
            <p className="text-label text-text-muted">Todavía no tienes a quién escribirle.</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {contactos.map((c) => (
                <li key={c.id} className="flex flex-col">
                  <span className="text-label-strong text-text">{c.nombre}</span>
                  <span className="text-caption text-text-muted">
                    {[c.puesto, c.correo, c.telefono].filter(Boolean).join(" · ")}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Seccion>

        <Seccion titulo={`Oportunidades (${oportunidades.length})`}>
          {oportunidades.length === 0 ? (
            <p className="text-label text-text-muted">Sin oportunidades.</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {oportunidades.map((o) => (
                <li key={o.id} className="flex items-baseline justify-between gap-3">
                  <Link href={hrefOportunidad(o.id)} className="min-w-0 truncate text-label-strong text-text hover:underline">
                    {o.nombre}
                  </Link>
                  <span className="shrink-0 text-caption text-text-muted">
                    {o.etapa} · {mxn.format(o.valor)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Seccion>

        <Seccion titulo={`Tareas pendientes (${tareas.length})`}>
          {tareas.length === 0 ? (
            <p className="text-label text-text-muted">Sin próximo paso.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {tareas.map((t) => (
                <li key={t.id} className="flex items-baseline justify-between gap-3">
                  <span className="min-w-0 text-label text-text">{tituloTarea(t)}</span>
                  <span className={`shrink-0 text-caption ${t.vencimiento < hoy ? "text-danger" : "text-text-muted"}`}>
                    {t.vencimiento < hoy ? `Vencida · ${diaMes(t.vencimiento)}` : vencimientoRelativo(t.vencimiento, hoy, t.hora)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Seccion>
      </div>
    </Drawer>
  );
}

function Dato({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-caption text-text-muted">{titulo}</dt>
      <dd className="text-text">{children}</dd>
    </div>
  );
}

function Seccion({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2 border-t border-border pt-4">
      <h3 className="text-label-strong text-text">{titulo}</h3>
      {children}
    </section>
  );
}
