"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { HOY, config } from "@/lib/datos";
import { fechaCorta, fechaLarga, fechaRelativa } from "@/lib/fechas";
import { capitalizar, moneda, plural, tituloLegible } from "@/lib/formato";
import { historial, numeroWhatsApp, proximoPaso, tramosEtapas, urlAbsoluta } from "@/lib/oportunidad";
import { rutas } from "@/lib/rutas";
import {
  editarOportunidad,
  instantanea,
  moverEtapa,
  posponerTarea,
  reintentar,
  restablecer,
  useCRM,
  type CambiosOportunidad,
  type Datos,
} from "@/lib/store";
import type {
  Actividad,
  Contacto,
  Empresa,
  EtapaAbierta,
  Fuente,
  Oportunidad,
  Servicio,
  TipoActividad,
} from "@/lib/tipos";
import { Boton, Campo, EtiquetaPrioridad, Insignia, claseCampo } from "@/components/ui";
import { usePanel } from "@/components/panel/PanelProvider";
import { Posponer } from "@/components/hoy/Posponer";
import { DialogoGanada, DialogoPerdida } from "@/components/pipeline/DialogosCierre";

export function PaginaOportunidad({ id }: { id: string }) {
  const crm = useCRM();
  if (crm.estado === "cargando") return <CargandoOportunidad />;
  if (crm.estado === "error") return <ErrorAlCargar mensaje={crm.mensaje} />;
  const oportunidad = crm.datos.oportunidades.find((o) => o.id === id);
  if (!oportunidad) return <NoEncontrada id={id} />;
  return <Contenido datos={crm.datos} oportunidad={oportunidad} />;
}

function Contenedor({ children }: { children: ReactNode }) {
  return <main className="mx-auto w-full max-w-7xl space-y-6 px-6 py-8">{children}</main>;
}

type Dialogo = "ganada" | "perdida" | "editar" | null;

// ─── Contenido ────────────────────────────────────────────────────────────

function Contenido({ datos, oportunidad: o }: { datos: Datos; oportunidad: Oportunidad }) {
  const [dialogo, setDialogo] = useState<Dialogo>(null);
  const empresa = datos.empresas.find((e) => e.id === o.empresaId);
  const nombreEmpresa = empresa?.nombre ?? "Empresa";
  const contactos = datos.contactos.filter((c) => c.empresaId === o.empresaId);
  const abierta = o.estado === "Abierta";

  return (
    <Contenedor>
      <nav aria-label="Ruta" className="text-sm text-zinc-500">
        <Link href={rutas.pipeline} className="hover:text-zinc-900 hover:underline">
          Pipeline
        </Link>
        <span aria-hidden className="mx-2 text-zinc-300">/</span>
        <span className="text-zinc-700">{o.nombre}</span>
      </nav>

      <Encabezado oportunidad={o} empresa={empresa} onDialogo={setDialogo} />

      {!abierta && <ResultadoCierre oportunidad={o} datos={datos} />}

      <IndicadorEtapas oportunidad={o} empresa={nombreEmpresa} />

      {abierta && <ProximoPaso datos={datos} oportunidad={o} />}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <Historial datos={datos} oportunidad={o} contactos={contactos} />
        <aside className="space-y-4" aria-label="Datos de la oportunidad">
          <Contactos contactos={contactos} principalId={o.contactoId} empresaId={o.empresaId} abierta={abierta} />
          <DatosOportunidad oportunidad={o} />
          <PropuestaTarjeta oportunidad={o} onEditar={() => setDialogo("editar")} />
          <Notas key={`${o.id}:${o.notas ?? ""}`} oportunidad={o} />
        </aside>
      </div>

      {dialogo === "ganada" && abierta && (
        <DialogoGanada oportunidad={o} empresa={nombreEmpresa} onCerrar={() => setDialogo(null)} />
      )}
      {dialogo === "perdida" && abierta && (
        <DialogoPerdida oportunidad={o} empresa={nombreEmpresa} onCerrar={() => setDialogo(null)} />
      )}
      {dialogo === "editar" && abierta && (
        <DialogoEditar oportunidad={o} contactos={contactos} onCerrar={() => setDialogo(null)} />
      )}
    </Contenedor>
  );
}

// ─── Encabezado ───────────────────────────────────────────────────────────

function Encabezado({
  oportunidad: o,
  empresa,
  onDialogo,
}: {
  oportunidad: Oportunidad;
  empresa: Empresa | undefined;
  onDialogo: (d: Dialogo) => void;
}) {
  const abierta = o.estado === "Abierta";
  const cierreVencido = abierta && o.fechaCierreEstimada !== null && o.fechaCierreEstimada < HOY;

  return (
    <header className="space-y-5 border-b border-zinc-200 pb-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">{o.nombre}</h1>
            <EstadoInsignia oportunidad={o} />
          </div>
          {empresa ? (
            <Link
              href={rutas.empresa(empresa.id)}
              className="text-sm font-medium text-indigo-700 hover:underline"
            >
              {empresa.nombre}
            </Link>
          ) : (
            <p className="text-sm text-zinc-500">Empresa no encontrada</p>
          )}
        </div>
        {abierta && (
          <div className="flex flex-wrap gap-2">
            <Boton onClick={() => onDialogo("editar")}>Editar</Boton>
            <Boton
              onClick={() => onDialogo("perdida")}
              className="text-red-700! hover:bg-red-50!"
            >
              Marcar como perdida
            </Boton>
            <Boton
              variante="primario"
              onClick={() => onDialogo("ganada")}
              className="bg-emerald-600! hover:bg-emerald-700!"
            >
              Marcar como ganada
            </Boton>
          </div>
        )}
      </div>

      <dl className="grid grid-cols-2 gap-x-8 gap-y-4 sm:flex sm:flex-wrap">
        <Dato etiqueta={o.estado === "Ganada" ? "Valor final" : "Valor"}>
          <span className="text-lg font-semibold tabular-nums text-zinc-900">{moneda(o.valor)}</span>
        </Dato>
        <Dato etiqueta="Probabilidad">
          <span className="text-lg font-semibold tabular-nums text-zinc-900">{o.probabilidad}%</span>
          {abierta && (
            <span className="ml-2 text-xs text-zinc-500">
              Ponderado {moneda((o.valor * o.probabilidad) / 100)}
            </span>
          )}
        </Dato>
        <Dato etiqueta={abierta ? "Cierre estimado" : "Fecha de cierre"}>
          {abierta ? (
            o.fechaCierreEstimada ? (
              <time
                dateTime={o.fechaCierreEstimada}
                className={`text-lg font-semibold ${cierreVencido ? "text-red-700" : "text-zinc-900"}`}
                title={fechaLarga(o.fechaCierreEstimada)}
              >
                {capitalizar(fechaCorta(o.fechaCierreEstimada))}
                {cierreVencido && <span className="ml-2 text-xs font-medium">Ya pasó</span>}
              </time>
            ) : (
              <span className="text-lg text-zinc-400">Sin fecha</span>
            )
          ) : (
            <span className="text-lg font-semibold text-zinc-900">
              {o.fechaCierre ? capitalizar(fechaCorta(o.fechaCierre)) : "—"}
            </span>
          )}
        </Dato>
        <Dato etiqueta="Responsable">
          <span className="text-lg font-semibold text-zinc-900">{o.responsable || "Sin asignar"}</span>
        </Dato>
      </dl>
    </header>
  );
}

function Dato({ etiqueta, children }: { etiqueta: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-zinc-500">{etiqueta}</dt>
      <dd className="mt-0.5">{children}</dd>
    </div>
  );
}

function EstadoInsignia({ oportunidad: o }: { oportunidad: Oportunidad }) {
  if (o.estado === "Ganada")
    return (
      <span className="rounded bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
        Ganada
      </span>
    );
  if (o.estado === "Perdida")
    return (
      <span className="rounded bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-700 ring-1 ring-inset ring-red-600/20">
        Perdida
      </span>
    );
  return <Insignia>{o.etapa}</Insignia>;
}

function ResultadoCierre({ oportunidad: o, datos }: { oportunidad: Oportunidad; datos: Datos }) {
  const fecha = o.fechaCierre ? ` el ${fechaLarga(o.fechaCierre).toLowerCase()}` : "";
  if (o.estado === "Ganada") {
    const proyecto = datos.proyectos.find((p) => p.oportunidadId === o.id);
    return (
      <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
        <p>
          <strong className="font-semibold">Ganada{fecha}</strong> por{" "}
          <strong className="font-semibold tabular-nums">{moneda(o.valor)}</strong>.
          {proyecto ? (
            <>
              {" "}
              Proyecto en{" "}
              <Link href={rutas.proyectos} className="font-medium underline hover:text-emerald-950">
                {proyecto.etapa}
              </Link>
              .
            </>
          ) : (
            " Sin proyecto creado."
          )}
        </p>
        <p className="mt-1 text-emerald-800">Esta oportunidad está cerrada y se muestra en modo de solo lectura.</p>
      </div>
    );
  }
  return (
    <div role="status" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
      <p>
        <strong className="font-semibold">Perdida{fecha}</strong>. Motivo:{" "}
        <strong className="font-semibold">{o.motivoPerdida ?? "Sin motivo registrado"}</strong>.
      </p>
      <p className="mt-1 text-red-800">Esta oportunidad está cerrada y se muestra en modo de solo lectura.</p>
    </div>
  );
}

// ─── Indicador de etapas ──────────────────────────────────────────────────

function IndicadorEtapas({ oportunidad: o, empresa }: { oportunidad: Oportunidad; empresa: string }) {
  const { avisar } = usePanel();
  const abierta = o.estado === "Abierta";
  const tramos = tramosEtapas(o, HOY);

  function cambiar(etapa: EtapaAbierta) {
    if (!abierta || etapa === o.etapa) return;
    const antes = instantanea();
    moverEtapa(o.id, etapa);
    avisar(`${empresa} pasó a ${etapa} · probabilidad ${config.probabilidadPorEtapa[etapa]}%`, antes);
  }

  return (
    <section aria-labelledby="titulo-etapas">
      <h2 id="titulo-etapas" className="sr-only">
        Etapas
      </h2>
      <ol className="grid grid-cols-2 gap-1 sm:grid-cols-3 lg:grid-cols-6">
        {tramos.map((t, i) => {
          const clases = t.actual
            ? abierta
              ? "border-indigo-600 bg-indigo-600 text-white"
              : "border-zinc-400 bg-zinc-100 text-zinc-900"
            : t.pasada
              ? "border-indigo-200 bg-indigo-50 text-indigo-900"
              : "border-zinc-200 bg-white text-zinc-600";
          const interactivo = abierta && !t.actual;
          const dias = t.dias === null ? "Sin pasar" : t.dias === 0 && t.actual ? "Desde hoy" : plural(t.dias, "día", "días");
          return (
            <li key={t.etapa}>
              <button
                type="button"
                disabled={!abierta}
                aria-current={t.actual ? "step" : undefined}
                aria-label={`${t.etapa}: ${dias}${t.actual ? " (etapa actual)" : interactivo ? `. Cambiar a ${t.etapa}` : ""}`}
                onClick={() => cambiar(t.etapa)}
                className={`flex h-full w-full flex-col items-start rounded-md border px-3 py-2 text-left transition-colors
                  focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600
                  disabled:cursor-default ${clases} ${interactivo ? "hover:border-indigo-400 hover:bg-indigo-50" : ""}`}
              >
                <span className="text-xs opacity-70">
                  {i + 1} · {config.probabilidadPorEtapa[t.etapa]}%
                </span>
                <span className="text-sm font-semibold">{t.etapa}</span>
                <span className={`text-xs ${t.actual && abierta ? "text-indigo-100" : "text-zinc-500"}`}>{dias}</span>
              </button>
            </li>
          );
        })}
      </ol>
      {abierta && (
        <p className="mt-2 text-xs text-zinc-500">Haz clic en una etapa para mover la oportunidad.</p>
      )}
    </section>
  );
}

// ─── Próximo paso ─────────────────────────────────────────────────────────

function ProximoPaso({ datos, oportunidad: o }: { datos: Datos; oportunidad: Oportunidad }) {
  const { abrir, avisar } = usePanel();
  const { tarea, otras } = proximoPaso(datos, o.id);

  if (!tarea) {
    return (
      <section
        aria-labelledby="titulo-paso"
        className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3"
      >
        <div>
          <h2 id="titulo-paso" className="text-sm font-semibold text-amber-900">
            Sin próximo paso
          </h2>
          <p className="text-sm text-amber-800">Toda oportunidad abierta necesita una tarea pendiente.</p>
        </div>
        <Boton
          variante="primario"
          onClick={() => abrir({ tipo: "nueva-tarea", empresaId: o.empresaId, oportunidadId: o.id })}
        >
          Agendar próximo paso
        </Boton>
      </section>
    );
  }

  const vencida = tarea.vencimiento < HOY;
  const titulo = tituloLegible(tarea.titulo);
  return (
    <section
      aria-labelledby="titulo-paso"
      className={`flex flex-wrap items-center gap-x-4 gap-y-3 rounded-lg border px-4 py-3 ${
        vencida ? "border-red-200 bg-red-50/50" : "border-zinc-200 bg-white"
      }`}
    >
      <div className="min-w-0 flex-1">
        <h2 id="titulo-paso" className="text-xs font-medium uppercase tracking-wide text-zinc-500">
          Próximo paso
        </h2>
        <p className="mt-0.5 font-medium text-zinc-900">{titulo}</p>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-sm text-zinc-600">
          <span>{capitalizar(tarea.tipo)}</span>
          <span aria-hidden className="text-zinc-300">·</span>
          <time dateTime={tarea.vencimiento} className={vencida ? "font-medium text-red-700" : undefined}>
            {vencida ? `Venció ${fechaRelativa(tarea.vencimiento).toLowerCase()}` : fechaRelativa(tarea.vencimiento)}
            {tarea.hora && `, ${tarea.hora}`}
          </time>
          {otras > 0 && (
            <>
              <span aria-hidden className="text-zinc-300">·</span>
              <span>{plural(otras, "tarea pendiente más", "tareas pendientes más")}</span>
            </>
          )}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <EtiquetaPrioridad prioridad={tarea.prioridad} />
        <Posponer
          onPosponer={(fecha) => {
            const antes = instantanea();
            posponerTarea(tarea.id, fecha);
            avisar(`Pospuesta para ${fechaRelativa(fecha).toLowerCase()}`, antes);
          }}
        />
        <Boton variante="primario" tamano="sm" onClick={() => abrir({ tipo: "completar-tarea", tareaId: tarea.id })}>
          Completar
        </Boton>
      </div>
    </section>
  );
}

// ─── Historial de actividades ─────────────────────────────────────────────

const ESTILO_TIPO: Record<TipoActividad, { icono: string; clase: string }> = {
  llamada: { icono: "☎", clase: "bg-sky-100 text-sky-700" },
  correo: { icono: "✉", clase: "bg-indigo-100 text-indigo-700" },
  whatsapp: { icono: "◉", clase: "bg-emerald-100 text-emerald-700" },
  "mensaje de linkedin": { icono: "in", clase: "bg-blue-100 text-blue-700" },
  reunión: { icono: "◷", clase: "bg-violet-100 text-violet-700" },
  nota: { icono: "✎", clase: "bg-zinc-200 text-zinc-700" },
};

function Historial({
  datos,
  oportunidad: o,
  contactos,
}: {
  datos: Datos;
  oportunidad: Oportunidad;
  contactos: Contacto[];
}) {
  const { abrir } = usePanel();
  const [tipo, setTipo] = useState<TipoActividad | "">("");
  const idFiltro = useId();
  const abierta = o.estado === "Abierta";
  const todas = historial(datos, o.id);
  const visibles = tipo ? todas.filter((a) => a.tipo === tipo) : todas;
  const nombreContacto = (id: string) =>
    contactos.find((c) => c.id === id)?.nombre ?? datos.contactos.find((c) => c.id === id)?.nombre;
  const registrar = () => abrir({ tipo: "registrar-actividad", empresaId: o.empresaId, oportunidadId: o.id });

  return (
    <section aria-labelledby="titulo-historial" className="min-w-0 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="titulo-historial" className="text-base font-semibold text-zinc-900">
          Historial de actividades
          <span className="ml-2 text-sm font-normal text-zinc-500">{todas.length}</span>
        </h2>
        <div className="flex items-center gap-2">
          {todas.length > 0 && (
            <>
              <label htmlFor={idFiltro} className="sr-only">
                Filtrar por tipo
              </label>
              <select
                id={idFiltro}
                className={`${claseCampo} w-auto py-1.5`}
                value={tipo}
                onChange={(e) => setTipo(e.target.value as TipoActividad | "")}
              >
                <option value="">Todos los tipos</option>
                {config.tiposActividad.map((t) => {
                  const n = todas.filter((a) => a.tipo === t).length;
                  return (
                    <option key={t} value={t} disabled={n === 0}>
                      {capitalizar(t)} ({n})
                    </option>
                  );
                })}
              </select>
            </>
          )}
          {abierta && (
            <Boton variante="primario" onClick={registrar}>
              Registrar actividad
            </Boton>
          )}
        </div>
      </div>

      {todas.length === 0 ? (
        <div className="rounded-lg border border-dashed border-zinc-300 px-4 py-10 text-center">
          <p className="font-medium text-zinc-900">Aún no hay actividades</p>
          <p className="mt-1 text-sm text-zinc-600">
            {abierta
              ? "Registra llamadas, correos, mensajes y reuniones para tener el contexto a la mano."
              : "Esta oportunidad se cerró sin actividades registradas."}
          </p>
          {abierta && (
            <Boton className="mt-4" onClick={registrar}>
              Registrar la primera actividad
            </Boton>
          )}
        </div>
      ) : visibles.length === 0 ? (
        <div className="rounded-lg border border-dashed border-zinc-300 px-4 py-8 text-center text-sm text-zinc-600">
          <p>No hay actividades de tipo {tipo}.</p>
          <Boton variante="fantasma" tamano="sm" className="mt-2" onClick={() => setTipo("")}>
            Ver todas
          </Boton>
        </div>
      ) : (
        <ol className="relative space-y-0">
          {visibles.map((a, i) => (
            <FilaActividad
              key={a.id}
              actividad={a}
              contacto={nombreContacto(a.contactoId)}
              ultima={i === visibles.length - 1}
            />
          ))}
        </ol>
      )}
    </section>
  );
}

function FilaActividad({
  actividad: a,
  contacto,
  ultima,
}: {
  actividad: Actividad;
  contacto: string | undefined;
  ultima: boolean;
}) {
  const estilo = ESTILO_TIPO[a.tipo] ?? ESTILO_TIPO.nota;
  return (
    <li className="relative flex gap-3 pb-5">
      {!ultima && <span aria-hidden className="absolute left-4 top-9 -bottom-0 w-px bg-zinc-200" />}
      <span
        aria-hidden
        className={`flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${estilo.clase}`}
      >
        {estilo.icono}
      </span>
      <div className="min-w-0 flex-1 pt-1">
        <p className="flex flex-wrap items-baseline gap-x-2 text-sm">
          <span className="font-medium text-zinc-900">{capitalizar(a.tipo)}</span>
          {contacto && <span className="text-zinc-600">con {contacto}</span>}
          <span aria-hidden className="text-zinc-300">·</span>
          <time dateTime={a.fecha} title={fechaLarga(a.fecha)} className="text-zinc-500">
            {fechaRelativa(a.fecha)}
          </time>
        </p>
        <p className="mt-1 whitespace-pre-line text-sm text-zinc-700">{a.resumen}</p>
      </div>
    </li>
  );
}

// ─── Columna lateral ──────────────────────────────────────────────────────

function Tarjeta({ titulo, accion, children }: { titulo: string; accion?: ReactNode; children: ReactNode }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="rounded-lg border border-zinc-200 bg-white p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 id={id} className="text-sm font-semibold text-zinc-900">
          {titulo}
        </h2>
        {accion}
      </div>
      {children}
    </section>
  );
}

const claseEnlace = "text-indigo-700 hover:underline break-all";

function Contactos({
  contactos,
  principalId,
  empresaId,
  abierta,
}: {
  contactos: Contacto[];
  principalId: string;
  empresaId: string;
  abierta: boolean;
}) {
  const { abrir } = usePanel();
  const ordenados = [...contactos].sort((a, b) => Number(b.id === principalId) - Number(a.id === principalId));
  const agregar = abierta ? (
    <Boton variante="fantasma" tamano="sm" onClick={() => abrir({ tipo: "agregar-contacto", empresaId })}>
      Agregar
    </Boton>
  ) : undefined;

  return (
    <Tarjeta titulo="Contactos" accion={agregar}>
      {ordenados.length === 0 ? (
        <p className="text-sm text-zinc-600">Esta empresa no tiene contactos registrados.</p>
      ) : (
        <ul className="divide-y divide-zinc-100">
          {ordenados.map((c) => (
            <li key={c.id} className="py-3 first:pt-0 last:pb-0">
              <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-zinc-900">
                {c.nombre}
                {c.id === principalId && (
                  <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[11px] font-medium text-indigo-700">
                    Principal
                  </span>
                )}
              </p>
              {c.puesto && <p className="text-sm text-zinc-600">{c.puesto}</p>}
              <ul className="mt-1.5 space-y-0.5 text-sm">
                {c.correo && (
                  <li>
                    <a href={`mailto:${c.correo}`} className={claseEnlace}>
                      {c.correo}
                    </a>
                  </li>
                )}
                {c.telefono && (
                  <li className="flex flex-wrap gap-x-3">
                    <a href={`tel:${c.telefono.replace(/\s/g, "")}`} className={claseEnlace}>
                      {c.telefono}
                    </a>
                    <a
                      href={`https://wa.me/${numeroWhatsApp(c.telefono)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={claseEnlace}
                    >
                      WhatsApp
                    </a>
                  </li>
                )}
                {c.linkedin && (
                  <li>
                    <a href={urlAbsoluta(c.linkedin)} target="_blank" rel="noopener noreferrer" className={claseEnlace}>
                      LinkedIn
                    </a>
                  </li>
                )}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </Tarjeta>
  );
}

function Fila({ etiqueta, children }: { etiqueta: string; children: ReactNode }) {
  return (
    <div className="flex justify-between gap-3 py-1.5 text-sm">
      <dt className="text-zinc-500">{etiqueta}</dt>
      <dd className="text-right font-medium text-zinc-900">{children}</dd>
    </div>
  );
}

function DatosOportunidad({ oportunidad: o }: { oportunidad: Oportunidad }) {
  return (
    <Tarjeta titulo="Datos de la oportunidad">
      <dl className="divide-y divide-zinc-100">
        <Fila etiqueta="Servicio">{o.servicio}</Fila>
        <Fila etiqueta="Fuente">{o.fuente}</Fila>
        <Fila etiqueta="Creada">
          <time dateTime={o.fechaCreacion}>{capitalizar(fechaCorta(o.fechaCreacion))}</time>
        </Fila>
        <Fila etiqueta="Cierre estimado">
          {o.fechaCierreEstimada ? (
            <time dateTime={o.fechaCierreEstimada}>{capitalizar(fechaCorta(o.fechaCierreEstimada))}</time>
          ) : (
            <span className="text-zinc-400">Sin fecha</span>
          )}
        </Fila>
      </dl>
    </Tarjeta>
  );
}

function PropuestaTarjeta({ oportunidad: o, onEditar }: { oportunidad: Oportunidad; onEditar: () => void }) {
  const abierta = o.estado === "Abierta";
  const p = o.propuesta;
  return (
    <Tarjeta
      titulo="Propuesta"
      accion={
        abierta ? (
          <Boton variante="fantasma" tamano="sm" onClick={onEditar}>
            {p ? "Editar" : "Agregar"}
          </Boton>
        ) : undefined
      }
    >
      {p ? (
        <dl className="divide-y divide-zinc-100">
          <Fila etiqueta="Archivo">
            <a href={urlAbsoluta(p.enlace)} target="_blank" rel="noopener noreferrer" className={claseEnlace}>
              Abrir propuesta ↗
            </a>
          </Fila>
          <Fila etiqueta="Enviada">
            <time dateTime={p.fechaEnvio}>{capitalizar(fechaCorta(p.fechaEnvio))}</time>
          </Fila>
          <Fila etiqueta="Monto">
            <span className="tabular-nums">{moneda(p.monto)}</span>
          </Fila>
        </dl>
      ) : (
        <p className="text-sm text-zinc-600">Aún no se ha enviado una propuesta.</p>
      )}
    </Tarjeta>
  );
}

function Notas({ oportunidad: o }: { oportunidad: Oportunidad }) {
  const { avisar } = usePanel();
  const guardadas = o.notas ?? "";
  const [texto, setTexto] = useState(guardadas);
  const id = useId();
  const abierta = o.estado === "Abierta";
  const cambiado = texto.trim() !== guardadas.trim();

  if (!abierta) {
    return (
      <Tarjeta titulo="Notas">
        {guardadas ? (
          <p className="whitespace-pre-line text-sm text-zinc-700">{guardadas}</p>
        ) : (
          <p className="text-sm text-zinc-500">Sin notas.</p>
        )}
      </Tarjeta>
    );
  }

  return (
    <Tarjeta titulo="Notas">
      <form
        className="space-y-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!cambiado) return;
          const antes = instantanea();
          editarOportunidad(o.id, { notas: texto.trim() });
          avisar("Notas guardadas", antes);
        }}
      >
        <label htmlFor={id} className="sr-only">
          Notas de la oportunidad
        </label>
        <textarea
          id={id}
          rows={4}
          className={claseCampo}
          placeholder="Contexto, acuerdos, objeciones…"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
        />
        {cambiado && (
          <div className="flex justify-end gap-2">
            <Boton tamano="sm" variante="fantasma" onClick={() => setTexto(guardadas)}>
              Descartar
            </Boton>
            <Boton tamano="sm" type="submit" variante="primario">
              Guardar notas
            </Boton>
          </div>
        )}
      </form>
    </Tarjeta>
  );
}

// ─── Editar ───────────────────────────────────────────────────────────────

function DialogoEditar({
  oportunidad: o,
  contactos,
  onCerrar,
}: {
  oportunidad: Oportunidad;
  contactos: Contacto[];
  onCerrar: () => void;
}) {
  const { avisar } = usePanel();
  const ref = useRef<HTMLDialogElement>(null);
  const idTitulo = useId();
  const [f, setF] = useState({
    nombre: o.nombre,
    valor: String(o.valor),
    probabilidad: String(o.probabilidad),
    fechaCierreEstimada: o.fechaCierreEstimada ?? "",
    responsable: o.responsable,
    servicio: o.servicio,
    fuente: o.fuente,
    contactoId: o.contactoId,
    enlace: o.propuesta?.enlace ?? "",
    fechaEnvio: o.propuesta?.fechaEnvio ?? "",
    monto: o.propuesta ? String(o.propuesta.monto) : "",
  });
  const set = (parcial: Partial<typeof f>) => setF({ ...f, ...parcial });

  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);

  const valor = Number(f.valor);
  const probabilidad = Number(f.probabilidad);
  const conPropuesta = f.enlace.trim() !== "" || f.fechaEnvio !== "" || f.monto !== "";
  const propuestaValida = !conPropuesta || (f.enlace.trim() !== "" && f.fechaEnvio !== "" && Number(f.monto) > 0);
  const errores = [
    !f.nombre.trim() && "Escribe un nombre.",
    !(valor > 0) && "El valor debe ser mayor a cero.",
    !(f.probabilidad !== "" && probabilidad >= 0 && probabilidad <= 100) && "La probabilidad va de 0 a 100.",
    !propuestaValida && "Para la propuesta, completa enlace, fecha de envío y monto (o deja los tres vacíos).",
  ].filter(Boolean) as string[];
  const etapa = o.etapa as EtapaAbierta;
  const porDefecto = config.probabilidadPorEtapa[etapa];

  function guardar() {
    if (errores.length > 0) return;
    const cambios: CambiosOportunidad = {
      nombre: f.nombre.trim(),
      valor,
      probabilidad: Math.round(probabilidad),
      fechaCierreEstimada: f.fechaCierreEstimada || null,
      responsable: f.responsable.trim(),
      servicio: f.servicio,
      fuente: f.fuente,
      contactoId: f.contactoId,
      propuesta: conPropuesta ? { enlace: f.enlace.trim(), fechaEnvio: f.fechaEnvio, monto: Number(f.monto) } : null,
    };
    const antes = instantanea();
    editarOportunidad(o.id, cambios);
    avisar("Oportunidad actualizada", antes);
    onCerrar();
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby={idTitulo}
      onClose={onCerrar}
      onClick={(e) => e.target === e.currentTarget && onCerrar()}
      className="m-auto w-full max-w-xl rounded-xl bg-white p-0 shadow-2xl backdrop:bg-zinc-900/30"
    >
      <form
        className="space-y-5 p-6"
        onSubmit={(e) => {
          e.preventDefault();
          guardar();
        }}
      >
        <h2 id={idTitulo} className="text-base font-semibold text-zinc-900">
          Editar oportunidad
        </h2>

        <Campo etiqueta="Nombre">
          <input required className={claseCampo} value={f.nombre} onChange={(e) => set({ nombre: e.target.value })} />
        </Campo>

        <div className="grid grid-cols-2 gap-3">
          <Campo etiqueta="Valor (MXN)">
            <input
              required
              type="number"
              min={1}
              step={1000}
              inputMode="numeric"
              className={claseCampo}
              value={f.valor}
              onChange={(e) => set({ valor: e.target.value })}
            />
          </Campo>
          <Campo
            etiqueta="Probabilidad (%)"
            ayuda={probabilidad !== porDefecto ? `Por defecto en ${etapa}: ${porDefecto}%` : undefined}
          >
            <input
              required
              type="number"
              min={0}
              max={100}
              step={5}
              inputMode="numeric"
              className={claseCampo}
              value={f.probabilidad}
              onChange={(e) => set({ probabilidad: e.target.value })}
            />
          </Campo>
          <Campo etiqueta="Cierre estimado">
            <input
              type="date"
              className={claseCampo}
              value={f.fechaCierreEstimada}
              onChange={(e) => set({ fechaCierreEstimada: e.target.value })}
            />
          </Campo>
          <Campo etiqueta="Responsable">
            <input className={claseCampo} value={f.responsable} onChange={(e) => set({ responsable: e.target.value })} />
          </Campo>
          <Campo etiqueta="Servicio">
            <select
              className={claseCampo}
              value={f.servicio}
              onChange={(e) => set({ servicio: e.target.value as Servicio })}
            >
              {config.servicios.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </Campo>
          <Campo etiqueta="Fuente">
            <select className={claseCampo} value={f.fuente} onChange={(e) => set({ fuente: e.target.value as Fuente })}>
              {config.fuentes.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </Campo>
        </div>

        {contactos.length > 0 && (
          <Campo etiqueta="Contacto principal">
            <select className={claseCampo} value={f.contactoId} onChange={(e) => set({ contactoId: e.target.value })}>
              {!contactos.some((c) => c.id === f.contactoId) && <option value={f.contactoId}>Sin asignar</option>}
              {contactos.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nombre}
                  {c.puesto ? ` · ${c.puesto}` : ""}
                </option>
              ))}
            </select>
          </Campo>
        )}

        <fieldset className="space-y-3 rounded-lg border border-zinc-200 p-4">
          <legend className="px-1 text-sm font-semibold text-zinc-900">Propuesta</legend>
          <Campo etiqueta="Archivo o enlace">
            <input
              type="text"
              inputMode="url"
              placeholder="https://…"
              className={claseCampo}
              value={f.enlace}
              onChange={(e) => set({ enlace: e.target.value })}
            />
          </Campo>
          <div className="grid grid-cols-2 gap-3">
            <Campo etiqueta="Fecha de envío">
              <input
                type="date"
                className={claseCampo}
                value={f.fechaEnvio}
                onChange={(e) => set({ fechaEnvio: e.target.value })}
              />
            </Campo>
            <Campo etiqueta="Monto (MXN)">
              <input
                type="number"
                min={1}
                step={1000}
                inputMode="numeric"
                className={claseCampo}
                value={f.monto}
                onChange={(e) => set({ monto: e.target.value })}
              />
            </Campo>
          </div>
          {conPropuesta && (
            <Boton
              variante="fantasma"
              tamano="sm"
              onClick={() => set({ enlace: "", fechaEnvio: "", monto: "" })}
            >
              Quitar propuesta
            </Boton>
          )}
        </fieldset>

        {errores.length > 0 && (
          <ul className="space-y-1 text-xs text-red-700" aria-live="polite">
            {errores.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        )}

        <div className="flex justify-end gap-2 border-t border-zinc-200 pt-4">
          <Boton onClick={onCerrar}>Cancelar</Boton>
          <Boton type="submit" variante="primario" disabled={errores.length > 0}>
            Guardar cambios
          </Boton>
        </div>
      </form>
    </dialog>
  );
}

// ─── Estados de la página ─────────────────────────────────────────────────

export function CargandoOportunidad() {
  return (
    <Contenedor>
      <div aria-busy="true" aria-live="polite" className="space-y-6">
        <span className="sr-only">Cargando oportunidad…</span>
        <div className="h-4 w-48 animate-pulse rounded bg-zinc-100" />
        <div className="flex justify-between gap-4 border-b border-zinc-200 pb-6">
          <div className="space-y-3">
            <div className="h-8 w-80 max-w-full animate-pulse rounded bg-zinc-200" />
            <div className="h-4 w-32 animate-pulse rounded bg-zinc-100" />
            <div className="flex gap-8 pt-2">
              {Array.from({ length: 4 }, (_, i) => (
                <div key={i} className="h-10 w-28 animate-pulse rounded bg-zinc-100" />
              ))}
            </div>
          </div>
          <div className="h-9 w-72 animate-pulse rounded-md bg-zinc-100" />
        </div>
        <div className="grid grid-cols-6 gap-1">
          {config.etapas.map((e) => (
            <div key={e} className="h-16 animate-pulse rounded-md bg-zinc-100" />
          ))}
        </div>
        <div className="h-16 animate-pulse rounded-lg bg-zinc-100" />
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <div className="space-y-4">
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="h-14 animate-pulse rounded bg-zinc-100" />
            ))}
          </div>
          <div className="space-y-4">
            {Array.from({ length: 3 }, (_, i) => (
              <div key={i} className="h-32 animate-pulse rounded-lg bg-zinc-100" />
            ))}
          </div>
        </div>
      </div>
    </Contenedor>
  );
}

function NoEncontrada({ id }: { id: string }) {
  return (
    <Contenedor>
      <div className="rounded-lg border border-zinc-200 px-6 py-12 text-center">
        <h1 className="text-lg font-semibold text-zinc-900">No encontramos esta oportunidad</h1>
        <p className="mt-1 text-sm text-zinc-600">
          No existe una oportunidad con el identificador <code className="rounded bg-zinc-100 px-1">{id}</code>. Puede
          que se haya borrado o que el enlace esté mal escrito.
        </p>
        <Link
          href={rutas.pipeline}
          className="mt-4 inline-flex rounded-md bg-indigo-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-indigo-700"
        >
          Ir al pipeline
        </Link>
      </div>
    </Contenedor>
  );
}

function ErrorAlCargar({ mensaje }: { mensaje: string }) {
  return (
    <Contenedor>
      <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-6 py-8 text-center">
        <h1 className="text-lg font-semibold text-red-900">No pudimos cargar la oportunidad</h1>
        <p className="mt-1 text-sm text-red-800">{mensaje}</p>
        <div className="mt-4 flex justify-center gap-2">
          <Boton variante="primario" onClick={reintentar}>
            Reintentar
          </Boton>
          <Boton
            onClick={() => {
              if (
                window.confirm(
                  "Se borrarán los cambios guardados en este navegador y se cargarán los datos originales. ¿Continuar?",
                )
              ) {
                restablecer();
              }
            }}
          >
            Restablecer datos
          </Boton>
        </div>
      </div>
    </Contenedor>
  );
}
