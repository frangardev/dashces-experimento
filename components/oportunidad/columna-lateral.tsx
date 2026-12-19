"use client";

// Columna lateral del detalle: contactos de la empresa, datos de la oportunidad, propuesta y notas.
import { useState, type ReactNode } from "react";
import { Avatar, Button, Card, CardHeader, EmptyState, Textarea } from "@dashces/ui";
import { FileText, Link as IconoEnlace, Mail, Phone, UserPlus } from "lucide-react";
import { formatoMonto } from "@/lib/formato";
import { fechaMedia } from "@/lib/oportunidad";
import type { Contacto, Oportunidad } from "@/lib/tipos";
import { EnlaceAccion, EnlaceTexto } from "@/components/enlace";

function Dato({ etiqueta, children }: { etiqueta: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-caption text-text-muted">{etiqueta}</dt>
      <dd className="text-label text-text">{children}</dd>
    </div>
  );
}

function SinDato({ children = "—" }: { children?: ReactNode }) {
  return <span className="text-text-faint">{children}</span>;
}

function urlExterna(valor: string): string {
  return /^https?:\/\//.test(valor) ? valor : `https://${valor}`;
}

function Canal({ icono: Icono, href, children, externo = false }: {
  icono: typeof Mail;
  href: string;
  children: ReactNode;
  externo?: boolean;
}) {
  return (
    <li className="flex min-w-0 items-center gap-2 text-caption text-text-muted">
      <Icono aria-hidden strokeWidth={1.5} className="size-icon-sm shrink-0" />
      <EnlaceTexto
        href={href}
        className="truncate"
        {...(externo ? { target: "_blank", rel: "noreferrer" } : {})}
      >
        {children}
      </EnlaceTexto>
    </li>
  );
}

// ── Contactos ───────────────────────────────────────────────────────────────

export function TarjetaContactos({
  contactos,
  principalId,
  empresa,
  hrefEmpresa,
}: {
  contactos: Contacto[];
  principalId: string;
  empresa: string;
  hrefEmpresa: string;
}) {
  const ordenados = [...contactos].sort((a, b) =>
    a.id === principalId ? -1 : b.id === principalId ? 1 : 0,
  );
  return (
    <Card>
      <CardHeader variant="title" title="Contactos" headingLevel={2} meta={String(contactos.length)} />
      {ordenados.length === 0 ? (
        <EmptyState
          size="compact"
          icon={UserPlus}
          title="Sin contactos"
          description={`Agrega a la persona con quien hablas en ${empresa} desde la página de Empresas.`}
          action={<EnlaceAccion href={hrefEmpresa}>Ir a la empresa</EnlaceAccion>}
        />
      ) : (
        <ul className="flex flex-col gap-5 px-card-inset-default pb-5">
          {ordenados.map((c) => (
            <li key={c.id} className="flex min-w-0 gap-3">
              <Avatar name={c.nombre} decorative />
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <div className="flex flex-col">
                  <span className="text-body-strong text-text">{c.nombre}</span>
                  <span className="text-caption text-text-muted">
                    {[c.puesto, c.id === principalId ? "Contacto principal" : null].filter(Boolean).join(" · ") ||
                      "Sin puesto"}
                  </span>
                </div>
                {(c.correo || c.telefono || c.linkedin) && (
                  <ul className="flex flex-col gap-1" aria-label={`Canales de ${c.nombre}`}>
                    {c.correo && (
                      <Canal icono={Mail} href={`mailto:${c.correo}`}>
                        {c.correo}
                      </Canal>
                    )}
                    {c.telefono && (
                      <Canal icono={Phone} href={`tel:${c.telefono.replace(/\s/g, "")}`}>
                        {c.telefono}
                      </Canal>
                    )}
                    {c.linkedin && (
                      <Canal icono={IconoEnlace} href={urlExterna(c.linkedin)} externo>
                        {c.linkedin.replace(/^https?:\/\/(www\.)?/, "")}
                      </Canal>
                    )}
                  </ul>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

// ── Datos ───────────────────────────────────────────────────────────────────

export function TarjetaDatos({ oportunidad: o }: { oportunidad: Oportunidad }) {
  return (
    <Card>
      <CardHeader variant="title" title="Datos" />
      <dl className="grid grid-cols-2 gap-4 px-card-inset-default pb-5">
        <Dato etiqueta="Servicio">{o.servicio}</Dato>
        <Dato etiqueta="Fuente">{o.fuente}</Dato>
        <Dato etiqueta="Creada">{fechaMedia(o.fechaCreacion)}</Dato>
        <Dato etiqueta="Cierre estimado">
          {o.fechaCierreEstimada ? fechaMedia(o.fechaCierreEstimada) : <SinDato>Sin fecha</SinDato>}
        </Dato>
        {o.fechaCierre && <Dato etiqueta="Cerrada">{fechaMedia(o.fechaCierre)}</Dato>}
      </dl>
    </Card>
  );
}

// ── Propuesta ───────────────────────────────────────────────────────────────

export function TarjetaPropuesta({
  oportunidad: o,
  alAgregar,
}: {
  oportunidad: Oportunidad;
  alAgregar?: () => void;
}) {
  const p = o.propuesta;
  return (
    <Card>
      <CardHeader variant="title" title="Propuesta" />
      {p ? (
        <dl className="flex flex-col gap-4 px-card-inset-default pb-5">
          <Dato etiqueta="Archivo o enlace">
            {p.enlace ? (
              <span className="flex min-w-0 items-center gap-2">
                <FileText aria-hidden strokeWidth={1.5} className="size-icon-sm shrink-0 text-text-muted" />
                <EnlaceTexto href={urlExterna(p.enlace)} target="_blank" rel="noreferrer" className="truncate">
                  {p.enlace.replace(/^https?:\/\/(www\.)?/, "")}
                </EnlaceTexto>
              </span>
            ) : (
              <SinDato>Sin enlace</SinDato>
            )}
          </Dato>
          <div className="grid grid-cols-2 gap-4">
            <Dato etiqueta="Enviada">{p.fechaEnvio ? fechaMedia(p.fechaEnvio) : <SinDato />}</Dato>
            <Dato etiqueta="Monto">{formatoMonto(p.monto)}</Dato>
          </div>
        </dl>
      ) : (
        <EmptyState
          size="compact"
          icon={FileText}
          title="Sin propuesta"
          description={alAgregar ? "Cuando envíes la cotización, guarda aquí el enlace, la fecha y el monto." : undefined}
          action={
            alAgregar ? (
              <Button variant="ghost" size="sm" onClick={alAgregar}>
                Agregar propuesta
              </Button>
            ) : undefined
          }
        />
      )}
    </Card>
  );
}

// ── Notas ───────────────────────────────────────────────────────────────────

export function TarjetaNotas({
  notas,
  alGuardar,
}: {
  notas: string;
  /** Sin esta función las notas son de solo lectura. */
  alGuardar?: (notas: string) => void;
}) {
  const [texto, setTexto] = useState(notas);
  const [base, setBase] = useState(notas);
  // Si las notas cambian por fuera (deshacer, otra pestaña), se toma el valor nuevo.
  if (notas !== base) {
    setBase(notas);
    setTexto(notas);
  }
  const cambio = texto.trim() !== notas.trim();

  return (
    <Card>
      <CardHeader variant="title" title="Notas" />
      <div className="flex flex-col gap-3 px-card-inset-default pb-5">
        {alGuardar ? (
          <>
            <Textarea
              label="Notas de la oportunidad"
              hideLabel
              rows={4}
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              hint="Lo que hay que recordar: decisores, presupuesto, objeciones."
            />
            {cambio && (
              <div className="flex justify-end gap-2">
                <Button variant="ghost" size="sm" onClick={() => setTexto(notas)}>
                  Descartar
                </Button>
                <Button variant="secondary" size="sm" onClick={() => alGuardar(texto.trim())}>
                  Guardar notas
                </Button>
              </div>
            )}
          </>
        ) : notas ? (
          <p className="whitespace-pre-line text-label text-text">{notas}</p>
        ) : (
          <p className="text-label text-text-faint">Sin notas.</p>
        )}
      </div>
    </Card>
  );
}
