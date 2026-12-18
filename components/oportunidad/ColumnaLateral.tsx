"use client";

import { useState, type ReactNode } from "react";
import { Button, Card, CardHeader, Textarea, formatAmount, useToast } from "@dashces/ui";
import { ExternalLink, FileText, Mail, Pencil, Phone, Plus, UserPlus } from "lucide-react";
import { usePanelNuevo } from "@/components/panel/PanelNuevo";
import { diaMes } from "@/lib/fechas";
import { urlExterna } from "@/lib/oportunidad";
import { useCrm } from "@/lib/store";
import type { Contacto, Oportunidad } from "@/lib/tipos";

interface Props {
  oportunidad: Oportunidad;
  contactos: Contacto[];
  soloLectura: boolean;
  onEditar: () => void;
}

export function ColumnaLateral({ oportunidad: o, contactos, soloLectura, onEditar }: Props) {
  return (
    <div className="flex flex-col gap-3">
      <Contactos oportunidad={o} contactos={contactos} soloLectura={soloLectura} />
      <Card>
        <CardHeader variant="title" headingLevel={2} title="Datos" />
        <dl className={`grid grid-cols-2 gap-x-4 gap-y-3 text-label ${CUERPO}`}>
          <Dato titulo="Servicio">{o.servicio}</Dato>
          <Dato titulo="Fuente">{o.fuente}</Dato>
          <Dato titulo="Creada">{fechaCorta(o.fechaCreacion)}</Dato>
          <Dato titulo="Cierre estimado">
            {o.fechaCierreEstimada ? fechaCorta(o.fechaCierreEstimada) : <span className="text-text-muted">Sin fecha</span>}
          </Dato>
          {o.fechaCierre && <Dato titulo="Cerrada">{fechaCorta(o.fechaCierre)}</Dato>}
        </dl>
      </Card>
      <Propuesta oportunidad={o} soloLectura={soloLectura} onEditar={onEditar} />
      <Notas key={o.id} oportunidad={o} soloLectura={soloLectura} />
    </div>
  );
}

/** Cuerpo de una tarjeta, alineado con la sangría de `CardHeader`. */
export const CUERPO = "px-3 pb-3 pt-1";

/** "14 ene 2027" */
export function fechaCorta(iso: string): string {
  return `${diaMes(iso)} ${iso.slice(0, 4)}`;
}

function Dato({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <dt className="text-caption text-text-muted">{titulo}</dt>
      <dd className="text-text">{children}</dd>
    </div>
  );
}

const enlaceCanal =
  "inline-flex min-w-0 items-center gap-1.5 text-caption text-text-muted hover:text-text hover:underline focus-visible:text-text";

function Contactos({ oportunidad, contactos, soloLectura }: { oportunidad: Oportunidad; contactos: Contacto[]; soloLectura: boolean }) {
  const { abrir } = usePanelNuevo();
  // El contacto de la oportunidad va primero.
  const ordenados = [...contactos].sort(
    (a, b) => Number(b.id === oportunidad.contactoId) - Number(a.id === oportunidad.contactoId),
  );

  return (
    <Card>
      <CardHeader
        variant="title"
        headingLevel={2}
        title="Contactos"
        meta={contactos.length ? String(contactos.length) : undefined}
        actions={
          !soloLectura && (
            <Button
              variant="ghost"
              size="sm"
              icon={UserPlus}
              onClick={() => abrir("contacto", { empresaId: oportunidad.empresaId })}
            >
              Agregar
            </Button>
          )
        }
      />
      <div className={CUERPO}>
        {ordenados.length === 0 ? (
          <p className="text-label text-text-muted">La empresa no tiene contactos registrados.</p>
        ) : (
          <ul className="flex flex-col gap-4">
            {ordenados.map((c) => (
              <li key={c.id} className="flex flex-col gap-1">
                <p className="flex flex-wrap items-baseline gap-x-2">
                  <span className="text-label-strong text-text">{c.nombre}</span>
                  {c.id === oportunidad.contactoId && <span className="text-caption text-text-muted">· Principal</span>}
                </p>
                {c.puesto && <p className="text-caption text-text-muted">{c.puesto}</p>}
                <div className="flex flex-col gap-1 pt-0.5">
                  {c.correo && (
                    <a href={`mailto:${c.correo}`} className={enlaceCanal}>
                      <Mail aria-hidden className="size-3.5 shrink-0" />
                      <span className="truncate">{c.correo}</span>
                    </a>
                  )}
                  {c.telefono && (
                    <a href={`tel:${c.telefono.replace(/\s+/g, "")}`} className={enlaceCanal}>
                      <Phone aria-hidden className="size-3.5 shrink-0" />
                      <span className="truncate">{c.telefono}</span>
                    </a>
                  )}
                  {c.linkedin && (
                    <a href={urlExterna(c.linkedin)} target="_blank" rel="noreferrer" className={enlaceCanal}>
                      <ExternalLink aria-hidden className="size-3.5 shrink-0" />
                      <span className="truncate">{c.linkedin.replace(/^https?:\/\/(www\.)?/i, "")}</span>
                      <span className="sr-only">(LinkedIn, se abre en otra pestaña)</span>
                    </a>
                  )}
                  {!c.correo && !c.telefono && !c.linkedin && (
                    <span className="text-caption text-text-faint">Sin canales registrados</span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
}

function Propuesta({ oportunidad: o, soloLectura, onEditar }: { oportunidad: Oportunidad; soloLectura: boolean; onEditar: () => void }) {
  const p = o.propuesta;
  const esEnlace = p ? /^(https?:\/\/|www\.)/i.test(p.enlace.trim()) : false;

  return (
    <Card>
      <CardHeader
        variant="title"
        headingLevel={2}
        title="Propuesta"
        actions={
          !soloLectura && (
            <Button variant="ghost" size="sm" icon={p ? Pencil : Plus} onClick={onEditar}>
              {p ? "Editar" : "Agregar"}
            </Button>
          )
        }
      />
      <div className={CUERPO}>
        {p ? (
          <div className="flex flex-col gap-3">
            {esEnlace ? (
              <a
                href={urlExterna(p.enlace)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-w-0 items-center gap-2 text-label-strong text-text hover:underline"
              >
                <FileText aria-hidden className="size-4 shrink-0" />
                <span className="truncate">Abrir propuesta</span>
                <ExternalLink aria-hidden className="size-3.5 shrink-0 text-text-muted" />
                <span className="sr-only">(se abre en otra pestaña)</span>
              </a>
            ) : (
              <p className="inline-flex min-w-0 items-center gap-2 text-label-strong text-text">
                <FileText aria-hidden className="size-4 shrink-0" />
                <span className="truncate">{p.enlace}</span>
              </p>
            )}
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-label">
              <Dato titulo="Enviada">{fechaCorta(p.fechaEnvio)}</Dato>
              <Dato titulo="Monto">{formatAmount(p.monto)}</Dato>
            </dl>
            {p.monto !== o.valor && (
              <p className="text-caption text-text-muted">
                El valor de la oportunidad es {formatAmount(o.valor)}.
              </p>
            )}
          </div>
        ) : (
          <p className="text-label text-text-muted">
            {soloLectura ? "No se registró propuesta." : "Todavía no envías propuesta."}
          </p>
        )}
      </div>
    </Card>
  );
}

function Notas({ oportunidad: o, soloLectura }: { oportunidad: Oportunidad; soloLectura: boolean }) {
  const { editarOportunidad } = useCrm();
  const { toast } = useToast();
  const [editando, setEditando] = useState(false);
  const [texto, setTexto] = useState(o.notas ?? "");
  const notas = o.notas?.trim() ?? "";

  const guardar = () => {
    const previo = o.notas ?? "";
    editarOportunidad(o.id, { notas: texto.trim() });
    setEditando(false);
    toast({
      title: "Notas guardadas",
      action: { label: "Deshacer", onClick: () => editarOportunidad(o.id, { notas: previo }) },
    });
  };

  return (
    <Card>
      <CardHeader
        variant="title"
        headingLevel={2}
        title="Notas"
        actions={
          !soloLectura &&
          !editando && (
            <Button
              variant="ghost"
              size="sm"
              icon={notas ? Pencil : Plus}
              onClick={() => {
                setTexto(o.notas ?? "");
                setEditando(true);
              }}
            >
              {notas ? "Editar" : "Agregar"}
            </Button>
          )
        }
      />
      <div className={CUERPO}>
        {editando ? (
          <form
            className="flex flex-col gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              guardar();
            }}
          >
            <Textarea
              label="Notas de la oportunidad"
              hideLabel
              rows={4}
              placeholder="Contexto, acuerdos, objeciones…"
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              autoFocus
            />
            <div className="flex justify-end gap-2">
              <Button variant="secondary" size="sm" onClick={() => setEditando(false)}>
                Cancelar
              </Button>
              <Button type="submit" size="sm">
                Guardar notas
              </Button>
            </div>
          </form>
        ) : notas ? (
          <p className="whitespace-pre-line text-body text-text">{notas}</p>
        ) : (
          <p className="text-label text-text-muted">Sin notas.</p>
        )}
      </div>
    </Card>
  );
}
