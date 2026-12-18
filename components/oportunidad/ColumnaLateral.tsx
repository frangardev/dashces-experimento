"use client";

import { useState, type ReactNode } from "react";
import { ExternalLink, FileText, Plus, UserPlus } from "lucide-react";
import { Avatar, Button, Card, CardHeader, EmptyState, Textarea, useToast } from "@dashces/ui";
import { usePanelNuevo } from "@/components/nuevo/PanelNuevo";
import type { DatosCRM } from "@/lib/estado";
import { enlaceTexto } from "@/lib/estilos";
import { fechaMedia, monto } from "@/lib/formato";
import { guardarNotas } from "@/lib/oportunidad";
import type { Contacto, Oportunidad } from "@/lib/tipos";

interface Props {
  datos: DatosCRM;
  oportunidad: Oportunidad;
  onEditar: () => void;
}

/** Columna lateral: contactos, datos de la oportunidad, propuesta y notas. */
export function ColumnaLateral({ datos, oportunidad, onEditar }: Props) {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Contactos datos={datos} oportunidad={oportunidad} />
      <Datos oportunidad={oportunidad} />
      <PropuestaCard oportunidad={oportunidad} onEditar={onEditar} />
      <Notas key={oportunidad.id} oportunidad={oportunidad} />
    </div>
  );
}

// ── Contactos ──────────────────────────────────────────────────────────────

function enlaceExterno(url: string): string {
  return /^https?:\/\//.test(url) ? url : `https://${url}`;
}

function Canales({ contacto }: { contacto: Contacto }) {
  const canales: { id: string; texto: string; href: string; externo?: boolean; etiqueta: string }[] = [];
  if (contacto.correo) {
    canales.push({ id: "correo", texto: contacto.correo, href: `mailto:${contacto.correo}`, etiqueta: "Correo" });
  }
  if (contacto.telefono) {
    canales.push({
      id: "telefono",
      texto: contacto.telefono,
      href: `tel:${contacto.telefono.replace(/\s/g, "")}`,
      etiqueta: "Teléfono",
    });
  }
  if (contacto.linkedin) {
    canales.push({
      id: "linkedin",
      texto: "Perfil de LinkedIn",
      href: enlaceExterno(contacto.linkedin),
      externo: true,
      etiqueta: "LinkedIn",
    });
  }
  if (canales.length === 0) return <p className="text-caption text-text-muted">Sin canales registrados</p>;
  return (
    <ul className="flex flex-col gap-1">
      {canales.map((c) => (
        <li key={c.id} className="min-w-0 truncate text-caption text-text-muted">
          <span className="sr-only">{c.etiqueta}: </span>
          <a
            href={c.href}
            className={enlaceTexto}
            {...(c.externo ? { target: "_blank", rel: "noopener noreferrer" } : {})}
          >
            {c.texto}
          </a>
        </li>
      ))}
    </ul>
  );
}

function Contactos({ datos, oportunidad: o }: { datos: DatosCRM; oportunidad: Oportunidad }) {
  const { abrir } = usePanelNuevo();
  const abierta = o.estado === "Abierta";
  const contactos = datos.contactos
    .filter((c) => c.empresaId === o.empresaId)
    // El contacto principal de la oportunidad va primero.
    .sort((a, b) => Number(b.id === o.contactoId) - Number(a.id === o.contactoId));

  return (
    <Card inset="compact">
      <CardHeader
        variant="title"
        headingLevel={2}
        title="Contactos"
        actions={
          abierta ? (
            <Button
              variant="ghost"
              size="sm"
              icon={UserPlus}
              onClick={() => abrir("contacto", { empresaId: o.empresaId })}
            >
              Agregar
            </Button>
          ) : undefined
        }
      />
      {contactos.length === 0 ? (
        <EmptyState size="compact" title="La empresa no tiene contactos" />
      ) : (
        <ul className="flex flex-col divide-y divide-border px-card-inset-compact pb-2">
          {contactos.map((c) => (
            <li key={c.id} className="flex gap-3 py-3">
              <Avatar name={c.nombre} decorative />
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <div className="flex min-w-0 flex-col">
                  <span className="truncate text-label-strong text-text">{c.nombre}</span>
                  <span className="truncate text-caption text-text-muted">
                    {[c.puesto, c.id === o.contactoId ? "Contacto principal" : null].filter(Boolean).join(" · ")}
                  </span>
                </div>
                <Canales contacto={c} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

// ── Datos ──────────────────────────────────────────────────────────────────

function Lista({ filas }: { filas: { termino: string; valor: ReactNode }[] }) {
  return (
    <dl className="flex flex-col divide-y divide-border px-card-inset-default pb-3">
      {filas.map((f) => (
        <div key={f.termino} className="flex items-baseline justify-between gap-4 py-2-5">
          <dt className="shrink-0 text-label text-text-muted">{f.termino}</dt>
          <dd className="min-w-0 text-right text-label text-text">{f.valor}</dd>
        </div>
      ))}
    </dl>
  );
}

const SIN_DATO = <span className="text-text-muted">—</span>;

function Datos({ oportunidad: o }: { oportunidad: Oportunidad }) {
  return (
    <Card>
      <CardHeader variant="title" title="Datos" />
      <Lista
        filas={[
          { termino: "Servicio", valor: o.servicio },
          { termino: "Fuente", valor: o.fuente },
          { termino: "Creada", valor: fechaMedia(o.fechaCreacion) },
          {
            termino: "Cierre estimado",
            valor: o.fechaCierreEstimada ? fechaMedia(o.fechaCierreEstimada) : SIN_DATO,
          },
          ...(o.fechaCierre ? [{ termino: "Cerrada", valor: fechaMedia(o.fechaCierre) }] : []),
          { termino: "Responsable", valor: o.responsable },
        ]}
      />
    </Card>
  );
}

// ── Propuesta ──────────────────────────────────────────────────────────────

function PropuestaCard({ oportunidad: o, onEditar }: { oportunidad: Oportunidad; onEditar: () => void }) {
  const abierta = o.estado === "Abierta";
  const p = o.propuesta;
  return (
    <Card>
      <CardHeader variant="title" title="Propuesta" />
      {p ? (
        <Lista
          filas={[
            {
              termino: "Documento",
              valor: p.enlace ? (
                <a href={enlaceExterno(p.enlace)} target="_blank" rel="noopener noreferrer" className={enlaceTexto}>
                  Abrir propuesta
                  <ExternalLink aria-hidden className="ml-1 inline size-icon-sm" />
                  <span className="sr-only"> (se abre en otra pestaña)</span>
                </a>
              ) : (
                SIN_DATO
              ),
            },
            { termino: "Enviada", valor: p.fechaEnvio ? fechaMedia(p.fechaEnvio) : SIN_DATO },
            { termino: "Monto", valor: monto(p.monto) },
          ]}
        />
      ) : (
        <EmptyState
          size="compact"
          icon={FileText}
          title="Sin propuesta"
          description={abierta ? "Cuando la envíes, guarda aquí el enlace, la fecha y el monto." : undefined}
          action={
            abierta ? (
              <Button variant="ghost" size="sm" icon={Plus} onClick={onEditar}>
                Agregar propuesta
              </Button>
            ) : undefined
          }
        />
      )}
    </Card>
  );
}

// ── Notas ──────────────────────────────────────────────────────────────────

function Notas({ oportunidad: o }: { oportunidad: Oportunidad }) {
  const { toast } = useToast();
  const guardadas = o.notas ?? "";
  const [texto, setTexto] = useState(guardadas);
  const cambiaron = texto.trim() !== guardadas.trim();

  if (o.estado !== "Abierta") {
    return (
      <Card>
        <CardHeader variant="title" title="Notas" />
        <p className="whitespace-pre-line px-card-inset-default pb-5 text-label text-text-muted">
          {guardadas.trim() || "Sin notas."}
        </p>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader variant="title" title="Notas" />
      <form
        className="flex flex-col items-end gap-3 px-card-inset-default pb-5"
        onSubmit={(evento) => {
          evento.preventDefault();
          const anterior = guardadas;
          guardarNotas(o.id, texto.trim());
          toast({
            title: "Notas guardadas",
            tone: "success",
            action: { label: "Deshacer", onClick: () => {
              guardarNotas(o.id, anterior);
              setTexto(anterior);
            } },
          });
        }}
      >
        <Textarea
          label="Notas de la oportunidad"
          hideLabel
          rows={4}
          hint="Contexto que no cabe en una actividad: quién decide, presupuesto, objeciones."
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          className="w-full"
        />
        <Button type="submit" variant="secondary" size="sm" disabled={!cambiaron}>
          Guardar notas
        </Button>
      </form>
    </Card>
  );
}
