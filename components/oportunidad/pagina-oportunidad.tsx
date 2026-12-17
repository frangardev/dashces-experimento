"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { HOY, config } from "@/lib/datos";
import { enlaceEmpresa } from "@/lib/consultas";
import { fechaDiaMes, haceDias, moneda, plural, vencimientoRelativo, diasEntre } from "@/lib/formato";
import {
  actividadesDe,
  editarOportunidad,
  guardarNotas,
  pasosEtapas,
  tareasPendientes,
  type CambiosOportunidad,
} from "@/lib/oportunidad";
import {
  entradaEtapa,
  marcarGanada,
  marcarPerdida,
  moverEtapa,
  responsables,
  type DatosProyecto,
} from "@/lib/pipeline";
import {
  actualizar,
  obtenerDatos,
  reemplazar,
  reintentarCarga,
  restablecerDatos,
  useEstadoDatos,
  type Datos,
} from "@/lib/store";
import type {
  Actividad,
  Contacto,
  Empresa,
  EtapaAbierta,
  MotivoPerdida,
  Oportunidad,
  Tarea,
  TipoActividad,
} from "@/lib/tipos";
import { useInterfaz } from "@/components/interfaz";
import { MenuPosponer } from "@/components/hoy/menu-posponer";
import { DialogoGanada, DialogoPerdida, type ResumenCierre } from "@/components/pipeline/dialogos-cierre";
import { claseInput } from "@/components/formularios/campos";
import { DialogoEditar } from "./dialogo-editar";

const TIPO_ETIQUETA: Record<TipoActividad, string> = {
  llamada: "Llamada",
  correo: "Correo",
  whatsapp: "WhatsApp",
  "mensaje de linkedin": "LinkedIn",
  reunión: "Reunión",
  nota: "Nota",
};

const TIPO_COLOR: Record<TipoActividad, string> = {
  llamada: "bg-sky-100 text-sky-800",
  correo: "bg-violet-100 text-violet-800",
  whatsapp: "bg-emerald-100 text-emerald-800",
  "mensaje de linkedin": "bg-blue-100 text-blue-800",
  reunión: "bg-amber-100 text-amber-800",
  nota: "bg-slate-100 text-slate-700",
};

export function PaginaOportunidad() {
  const params = useParams<{ id: string }>();
  const id = decodeURIComponent(params.id ?? "");
  const estado = useEstadoDatos();

  if (estado.estado === "cargando") return <Cargando />;
  if (estado.estado === "error") return <ErrorCarga mensaje={estado.mensaje} />;

  const o = estado.datos.oportunidades.find((x) => x.id === id);
  if (!o) return <NoEncontrada id={id} />;
  return <Contenido key={o.id} datos={estado.datos} o={o} />;
}

/* ---------- Contenido ---------- */

type Dialogo = "ganada" | "perdida" | "editar" | "propuesta" | null;

function Contenido({ datos, o }: { datos: Datos; o: Oportunidad }) {
  const { abrirPanel, avisar } = useInterfaz();
  const [dialogo, setDialogo] = useState<Dialogo>(null);

  const empresa = datos.empresas.find((e) => e.id === o.empresaId);
  const contactos = datos.contactos.filter((c) => c.empresaId === o.empresaId);
  const pendientes = useMemo(() => tareasPendientes(datos, o.id), [datos, o.id]);
  const actividades = useMemo(() => actividadesDe(datos, o.id), [datos, o.id]);
  const abierta = o.estado === "Abierta";
  const nombreEmpresa = empresa?.nombre ?? "Empresa";

  function conDeshacer(mensaje: string, cambio: (d: Datos) => Datos) {
    const antes = obtenerDatos();
    actualizar(cambio);
    avisar(mensaje, antes ? () => reemplazar(antes) : undefined);
  }

  const resumen: ResumenCierre = {
    id: o.id,
    empresa: nombreEmpresa,
    servicio: o.servicio,
    valor: o.valor,
    tareasPendientes: pendientes.length,
  };

  function mover(etapa: EtapaAbierta) {
    if (!abierta || o.etapa === etapa) return;
    conDeshacer(`Pasó a ${etapa} · ${config.probabilidadPorEtapa[etapa]}%`, (d) => moverEtapa(d, o.id, etapa));
  }

  function confirmarPerdida(motivo: MotivoPerdida, cancelar: boolean) {
    conDeshacer(`Marcada como perdida · ${motivo}`, (d) => marcarPerdida(d, o.id, motivo, { cancelarTareas: cancelar }));
    setDialogo(null);
  }

  function confirmarGanada(valor: number, proyecto: DatosProyecto | null, cancelar: boolean) {
    conDeshacer(
      `¡Ganada! ${nombreEmpresa} · ${moneda(valor)}${proyecto ? " · proyecto creado en Arranque" : ""}`,
      (d) => marcarGanada(d, o.id, valor, { proyecto, cancelarTareas: cancelar }).datos,
    );
    setDialogo(null);
  }

  function guardarEdicion(c: CambiosOportunidad) {
    conDeshacer("Cambios guardados", (d) => editarOportunidad(d, o.id, c));
    setDialogo(null);
  }

  const agendar = () =>
    abrirPanel({ tipo: "tarea", oportunidadId: o.id, empresaId: o.empresaId, titulo: "Agendar próximo paso" });

  return (
    <div className="space-y-5">
      <Encabezado
        o={o}
        empresa={empresa}
        onGanada={() => setDialogo("ganada")}
        onPerdida={() => setDialogo("perdida")}
        onEditar={() => setDialogo("editar")}
      />

      {!abierta && <AvisoCerrada o={o} />}

      <IndicadorEtapas o={o} onMover={mover} />

      {abierta && (
        <ProximoPaso
          tarea={pendientes[0] ?? null}
          otras={pendientes.length - 1}
          onCompletar={(t) => abrirPanel({ tipo: "completar", tareaId: t.id })}
          onAgendar={agendar}
        />
      )}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <Historial
          actividades={actividades}
          contactos={contactos}
          editable={abierta}
          onRegistrar={() => abrirPanel({ tipo: "actividad", oportunidadId: o.id })}
        />
        <aside className="space-y-4">
          <Contactos
            contactos={contactos}
            principalId={o.contactoId}
            onAgregar={abierta ? () => abrirPanel({ tipo: "contacto", empresaId: o.empresaId }) : undefined}
          />
          <DatosOportunidad o={o} />
          <BloquePropuesta o={o} onEditar={abierta ? () => setDialogo("propuesta") : undefined} />
          <Notas
            key={o.notas ?? ""}
            notas={o.notas ?? ""}
            editable={abierta}
            onGuardar={(n) => conDeshacer("Notas guardadas", (d) => guardarNotas(d, o.id, n))}
          />
        </aside>
      </div>

      {dialogo === "perdida" && (
        <DialogoPerdida op={resumen} onConfirmar={confirmarPerdida} onCancelar={() => setDialogo(null)} />
      )}
      {dialogo === "ganada" && (
        <DialogoGanada op={resumen} onConfirmar={confirmarGanada} onCancelar={() => setDialogo(null)} />
      )}
      {(dialogo === "editar" || dialogo === "propuesta") && (
        <DialogoEditar
          oportunidad={o}
          contactos={contactos}
          responsables={responsables(datos)}
          enfocarPropuesta={dialogo === "propuesta"}
          onGuardar={guardarEdicion}
          onCancelar={() => setDialogo(null)}
        />
      )}
    </div>
  );
}

/* ---------- Encabezado ---------- */

function Encabezado({
  o,
  empresa,
  onGanada,
  onPerdida,
  onEditar,
}: {
  o: Oportunidad;
  empresa: Empresa | undefined;
  onGanada: () => void;
  onPerdida: () => void;
  onEditar: () => void;
}) {
  const abierta = o.estado === "Abierta";
  const cierre = abierta ? o.fechaCierreEstimada : o.fechaCierre;
  const cierreVencido = abierta && o.fechaCierreEstimada !== null && o.fechaCierreEstimada < HOY;

  return (
    <header className="space-y-4">
      <nav aria-label="Ruta" className="text-sm text-slate-500">
        <Link href="/pipeline" className="hover:text-indigo-700 hover:underline">
          Pipeline
        </Link>
        <span aria-hidden> / </span>
        <span className="text-slate-700">{o.nombre}</span>
      </nav>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{o.nombre}</h1>
            <InsigniaEstado o={o} />
          </div>
          <p className="mt-1 text-sm text-slate-600">
            {empresa ? (
              <Link href={enlaceEmpresa(empresa.id)} className="font-medium text-indigo-700 hover:underline">
                {empresa.nombre}
              </Link>
            ) : (
              "Empresa no encontrada"
            )}
            {" · "}
            {o.servicio}
          </p>
        </div>
        {abierta && (
          <div className="flex flex-wrap gap-2">
            <button type="button" className="boton-secundario" onClick={onEditar}>
              Editar
            </button>
            <button
              type="button"
              onClick={onPerdida}
              className="inline-flex items-center rounded-md border border-red-200 bg-white px-3 py-2 text-sm font-medium text-red-700 shadow-xs hover:bg-red-50"
            >
              Marcar como perdida
            </button>
            <button
              type="button"
              onClick={onGanada}
              className="inline-flex items-center rounded-md bg-emerald-600 px-3 py-2 text-sm font-medium text-white shadow-xs hover:bg-emerald-500"
            >
              Marcar como ganada
            </button>
          </div>
        )}
      </div>

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Dato etiqueta={o.estado === "Ganada" ? "Valor final" : "Valor"} valor={moneda(o.valor)} />
        <Dato
          etiqueta="Probabilidad"
          valor={`${o.probabilidad}%`}
          nota={abierta ? `Ponderado ${moneda(Math.round((o.valor * o.probabilidad) / 100))}` : undefined}
        />
        <Dato
          etiqueta={abierta ? "Cierre estimado" : "Fecha de cierre"}
          valor={cierre ? fechaDiaMes(cierre) : "Sin fecha"}
          nota={
            cierreVencido
              ? `Pasó hace ${plural(-diasEntre(HOY, o.fechaCierreEstimada!), "día", "días")}`
              : abierta && cierre
                ? `En ${plural(diasEntre(HOY, cierre), "día", "días")}`
                : undefined
          }
          alerta={cierreVencido}
        />
        <Dato etiqueta="Responsable" valor={o.responsable || "Sin asignar"} />
      </dl>
    </header>
  );
}

function InsigniaEstado({ o }: { o: Oportunidad }) {
  const clase =
    o.estado === "Ganada"
      ? "bg-emerald-100 text-emerald-800"
      : o.estado === "Perdida"
        ? "bg-red-100 text-red-800"
        : "bg-indigo-50 text-indigo-700";
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${clase}`}>
      {o.estado === "Abierta" ? o.etapa : o.estado}
    </span>
  );
}

function Dato({ etiqueta, valor, nota, alerta }: { etiqueta: string; valor: string; nota?: string; alerta?: boolean }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{etiqueta}</dt>
      <dd className="mt-1 truncate text-lg font-semibold tabular-nums tracking-tight text-slate-900">{valor}</dd>
      {nota && <dd className={`mt-0.5 text-xs ${alerta ? "font-medium text-amber-700" : "text-slate-500"}`}>{nota}</dd>}
    </div>
  );
}

function AvisoCerrada({ o }: { o: Oportunidad }) {
  const ganada = o.estado === "Ganada";
  return (
    <div
      role="status"
      className={`rounded-xl border px-4 py-3 text-sm ${
        ganada ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-red-200 bg-red-50 text-red-900"
      }`}
    >
      <p className="font-semibold">
        {ganada ? "Ganada" : "Perdida"}
        {o.fechaCierre && ` el ${fechaDiaMes(o.fechaCierre)}`}
        {" · "}
        {ganada ? moneda(o.valor) : (o.motivoPerdida ?? "Sin motivo registrado")}
      </p>
      <p className="mt-0.5 opacity-80">Oportunidad cerrada: solo lectura.</p>
    </div>
  );
}

/* ---------- Etapas ---------- */

function IndicadorEtapas({ o, onMover }: { o: Oportunidad; onMover: (e: EtapaAbierta) => void }) {
  const abierta = o.estado === "Abierta";
  const pasos = pasosEtapas(o);
  const desdeActual = entradaEtapa(o);

  return (
    <section aria-labelledby="titulo-etapas" className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="titulo-etapas" className="text-sm font-semibold text-slate-900">
          Etapas
        </h2>
        <p className="text-xs text-slate-500">
          {abierta ? "Haz clic en una etapa para moverla; la probabilidad se ajusta sola." : "Última etapa antes del cierre."}
        </p>
      </div>
      <ol className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        {pasos.map((p) => {
          const pasada = !p.actual && p.dias !== null;
          const clase = p.actual
            ? abierta
              ? "border-indigo-600 bg-indigo-600 text-white"
              : "border-slate-400 bg-slate-100 text-slate-900"
            : pasada
              ? "border-indigo-200 bg-indigo-50 text-indigo-900"
              : "border-slate-200 bg-white text-slate-600";
          const dias =
            p.dias === null ? "Sin pasar" : p.dias === 0 ? "Menos de 1 día" : plural(p.dias, "día", "días");
          const contenido = (
            <>
              <span className="block text-sm font-medium leading-tight">{p.etapa}</span>
              <span className={`mt-1 block text-xs ${p.actual && abierta ? "text-indigo-100" : "opacity-75"}`}>
                {dias}
                {p.actual && abierta && " · actual"}
              </span>
            </>
          );
          return (
            <li key={p.etapa}>
              {abierta ? (
                <button
                  type="button"
                  aria-current={p.actual ? "step" : undefined}
                  disabled={p.actual}
                  onClick={() => onMover(p.etapa)}
                  title={
                    p.actual
                      ? `Etapa actual desde ${fechaDiaMes(desdeActual)}`
                      : `Mover a ${p.etapa} (${config.probabilidadPorEtapa[p.etapa]}%)`
                  }
                  className={`h-full w-full rounded-lg border px-3 py-2 text-left transition ${clase} ${
                    p.actual ? "cursor-default" : "hover:border-indigo-400 hover:shadow-sm"
                  }`}
                >
                  {contenido}
                </button>
              ) : (
                <div aria-current={p.actual ? "step" : undefined} className={`h-full rounded-lg border px-3 py-2 ${clase}`}>
                  {contenido}
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/* ---------- Próximo paso ---------- */

function ProximoPaso({
  tarea,
  otras,
  onCompletar,
  onAgendar,
}: {
  tarea: Tarea | null;
  otras: number;
  onCompletar: (t: Tarea) => void;
  onAgendar: () => void;
}) {
  if (!tarea) {
    return (
      <section
        aria-label="Próximo paso"
        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3"
      >
        <div>
          <p className="text-sm font-semibold text-amber-900">Sin próximo paso</p>
          <p className="text-sm text-amber-800">Esta oportunidad no tiene ninguna tarea pendiente. Agenda la siguiente para que no se enfríe.</p>
        </div>
        <button type="button" className="boton-primario" onClick={onAgendar}>
          Agendar próximo paso
        </button>
      </section>
    );
  }
  const vencida = tarea.vencimiento < HOY;
  return (
    <section
      aria-labelledby="titulo-proximo"
      className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-white px-4 py-3 ${
        vencida ? "border-red-200" : "border-slate-200"
      }`}
    >
      <div className="min-w-0">
        <h2 id="titulo-proximo" className="text-xs font-medium uppercase tracking-wide text-slate-500">
          Próximo paso
        </h2>
        <p className="mt-0.5 font-medium text-slate-900">{tarea.titulo}</p>
        <p className="text-sm">
          <span className={vencida ? "font-medium text-red-700" : "text-slate-600"}>
            {vencimientoRelativo(tarea.vencimiento, HOY)}
            {tarea.hora && ` · ${tarea.hora}`}
          </span>
          <span className="text-slate-500">
            {" · "}
            Prioridad {tarea.prioridad.toLowerCase()}
            {otras > 0 && ` · ${plural(otras, "tarea pendiente más", "tareas pendientes más")}`}
          </span>
        </p>
      </div>
      <div className="flex items-center gap-1">
        <MenuPosponer tarea={tarea} />
        <button type="button" className="boton-primario" onClick={() => onCompletar(tarea)}>
          Completar
        </button>
      </div>
    </section>
  );
}

/* ---------- Historial ---------- */

function Historial({
  actividades,
  contactos,
  editable,
  onRegistrar,
}: {
  actividades: Actividad[];
  contactos: Contacto[];
  editable: boolean;
  onRegistrar: () => void;
}) {
  const [filtro, setFiltro] = useState<TipoActividad | "">("");
  const conteo = useMemo(() => {
    const m = new Map<TipoActividad, number>();
    actividades.forEach((a) => m.set(a.tipo, (m.get(a.tipo) ?? 0) + 1));
    return m;
  }, [actividades]);
  const lista = filtro ? actividades.filter((a) => a.tipo === filtro) : actividades;
  const nombres = new Map(contactos.map((c) => [c.id, c.nombre]));

  return (
    <section aria-labelledby="titulo-historial" className="rounded-xl border border-slate-200 bg-white">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
        <h2 id="titulo-historial" className="text-sm font-semibold text-slate-900">
          Historial de actividades
          {actividades.length > 0 && <span className="ml-1.5 font-normal text-slate-500">({actividades.length})</span>}
        </h2>
        <div className="flex items-center gap-2">
          {actividades.length > 0 && (
            <select
              aria-label="Filtrar por tipo"
              className={`${claseInput} w-auto py-1.5`}
              value={filtro}
              onChange={(e) => setFiltro(e.target.value as TipoActividad | "")}
            >
              <option value="">Todos los tipos</option>
              {config.tiposActividad.map((t) => (
                <option key={t} value={t} disabled={!conteo.get(t)}>
                  {TIPO_ETIQUETA[t]} ({conteo.get(t) ?? 0})
                </option>
              ))}
            </select>
          )}
          {editable && (
            <button type="button" className="boton-primario py-1.5" onClick={onRegistrar}>
              Registrar actividad
            </button>
          )}
        </div>
      </header>

      {actividades.length === 0 ? (
        <div className="px-6 py-12 text-center">
          <p className="text-sm font-medium text-slate-900">Aún no hay actividades</p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-slate-600">
            {editable
              ? "Registra cada llamada, correo o reunión para saber en qué quedó la conversación."
              : "Esta oportunidad se cerró sin actividades registradas."}
          </p>
          {editable && (
            <button type="button" className="boton-secundario mt-4" onClick={onRegistrar}>
              Registrar la primera actividad
            </button>
          )}
        </div>
      ) : lista.length === 0 ? (
        <div className="px-6 py-10 text-center text-sm text-slate-600">
          No hay actividades de este tipo.
          <button type="button" className="boton-texto ml-1" onClick={() => setFiltro("")}>
            Ver todas
          </button>
        </div>
      ) : (
        <ol className="divide-y divide-slate-100">
          {lista.map((a) => (
            <li key={a.id} className="flex gap-3 px-4 py-3">
              <span className={`mt-0.5 h-fit shrink-0 rounded px-1.5 py-0.5 text-xs font-medium ${TIPO_COLOR[a.tipo]}`}>
                {TIPO_ETIQUETA[a.tipo]}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm text-slate-900">{a.resumen}</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  <time dateTime={a.fecha}>{fechaDiaMes(a.fecha)}</time>
                  {" · "}
                  {haceDias(diasEntre(a.fecha, HOY))}
                  {nombres.get(a.contactoId) && ` · con ${nombres.get(a.contactoId)}`}
                </p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

/* ---------- Columna lateral ---------- */

function Tarjeta({
  titulo,
  accion,
  children,
}: {
  titulo: string;
  accion?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-slate-900">{titulo}</h2>
        {accion}
      </div>
      {children}
    </section>
  );
}

function soloDigitos(s: string): string {
  return s.replace(/\D/g, "");
}

function Contactos({
  contactos,
  principalId,
  onAgregar,
}: {
  contactos: Contacto[];
  principalId: string;
  onAgregar?: () => void;
}) {
  const orden = [...contactos].sort((a, b) => Number(b.id === principalId) - Number(a.id === principalId));
  return (
    <Tarjeta
      titulo="Contactos"
      accion={
        onAgregar && (
          <button type="button" className="boton-texto -mr-2 text-xs" onClick={onAgregar}>
            Agregar
          </button>
        )
      }
    >
      {orden.length === 0 ? (
        <p className="text-sm text-slate-600">La empresa no tiene contactos registrados.</p>
      ) : (
        <ul className="space-y-3">
          {orden.map((c) => (
            <li key={c.id}>
              <p className="text-sm font-medium text-slate-900">
                {c.nombre}
                {c.id === principalId && (
                  <span className="ml-1.5 rounded bg-indigo-50 px-1.5 py-0.5 text-xs font-medium text-indigo-700">Principal</span>
                )}
              </p>
              <p className="text-xs text-slate-500">{c.puesto || "Sin puesto"}</p>
              <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs">
                {c.correo && (
                  <a href={`mailto:${c.correo}`} className="text-indigo-700 hover:underline" title={c.correo}>
                    Correo
                  </a>
                )}
                {c.telefono && (
                  <a href={`tel:${c.telefono.replace(/\s/g, "")}`} className="text-indigo-700 hover:underline" title={c.telefono}>
                    Teléfono
                  </a>
                )}
                {c.telefono && (
                  <a
                    href={`https://wa.me/${soloDigitos(c.telefono)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-indigo-700 hover:underline"
                  >
                    WhatsApp
                  </a>
                )}
                {c.linkedin && (
                  <a
                    href={c.linkedin.startsWith("http") ? c.linkedin : `https://${c.linkedin}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-indigo-700 hover:underline"
                  >
                    LinkedIn
                  </a>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </Tarjeta>
  );
}

function Fila({ etiqueta, children }: { etiqueta: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-3 py-1.5 text-sm">
      <dt className="text-slate-500">{etiqueta}</dt>
      <dd className="text-right text-slate-900">{children}</dd>
    </div>
  );
}

function DatosOportunidad({ o }: { o: Oportunidad }) {
  return (
    <Tarjeta titulo="Datos">
      <dl className="divide-y divide-slate-100">
        <Fila etiqueta="Servicio">{o.servicio}</Fila>
        <Fila etiqueta="Fuente">{o.fuente}</Fila>
        <Fila etiqueta="Creada">{fechaDiaMes(o.fechaCreacion)}</Fila>
        <Fila etiqueta="Cierre estimado">{o.fechaCierreEstimada ? fechaDiaMes(o.fechaCierreEstimada) : "Sin fecha"}</Fila>
        {o.fechaCierre && <Fila etiqueta="Cerrada">{fechaDiaMes(o.fechaCierre)}</Fila>}
      </dl>
    </Tarjeta>
  );
}

function BloquePropuesta({ o, onEditar }: { o: Oportunidad; onEditar?: () => void }) {
  const p = o.propuesta;
  const esUrl = p ? /^https?:\/\//i.test(p.enlace) : false;
  return (
    <Tarjeta
      titulo="Propuesta"
      accion={
        onEditar &&
        p && (
          <button type="button" className="boton-texto -mr-2 text-xs" onClick={onEditar}>
            Editar
          </button>
        )
      }
    >
      {p ? (
        <dl className="divide-y divide-slate-100">
          <Fila etiqueta="Archivo">
            {esUrl ? (
              <a href={p.enlace} target="_blank" rel="noopener noreferrer" className="break-all text-indigo-700 hover:underline">
                Abrir propuesta
              </a>
            ) : (
              <span className="break-all">{p.enlace}</span>
            )}
          </Fila>
          <Fila etiqueta="Enviada">{fechaDiaMes(p.fechaEnvio)}</Fila>
          <Fila etiqueta="Monto">
            <span className="font-medium tabular-nums">{moneda(p.monto)}</span>
          </Fila>
        </dl>
      ) : (
        <div className="text-sm text-slate-600">
          <p>Aún no se envía propuesta.</p>
          {onEditar && (
            <button type="button" className="boton-texto -ml-2 mt-1" onClick={onEditar}>
              Agregar propuesta
            </button>
          )}
        </div>
      )}
    </Tarjeta>
  );
}

function Notas({
  notas,
  editable,
  onGuardar,
}: {
  notas: string;
  editable: boolean;
  onGuardar: (n: string) => void;
}) {
  const [texto, setTexto] = useState(notas);
  const cambio = texto.trim() !== notas.trim();

  if (!editable) {
    return (
      <Tarjeta titulo="Notas">
        <p className="whitespace-pre-wrap text-sm text-slate-700">{notas || <span className="text-slate-500">Sin notas.</span>}</p>
      </Tarjeta>
    );
  }

  return (
    <Tarjeta titulo="Notas">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (cambio) onGuardar(texto.trim());
        }}
        className="space-y-2"
      >
        <textarea
          aria-label="Notas de la oportunidad"
          rows={4}
          className={claseInput}
          placeholder="Contexto, objeciones, quién decide…"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
        />
        {cambio && (
          <div className="flex justify-end gap-2">
            <button type="button" className="boton-texto" onClick={() => setTexto(notas)}>
              Descartar
            </button>
            <button type="submit" className="boton-primario py-1.5">
              Guardar notas
            </button>
          </div>
        )}
      </form>
    </Tarjeta>
  );
}

/* ---------- Estados de la página ---------- */

function Cargando() {
  return (
    <div className="animate-pulse space-y-5" aria-busy="true" aria-label="Cargando oportunidad">
      <div className="h-4 w-40 rounded bg-slate-200" />
      <div className="h-8 w-80 rounded bg-slate-200" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="h-20 rounded-xl border border-slate-200 bg-white" />
        ))}
      </div>
      <div className="h-24 rounded-xl border border-slate-200 bg-white" />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="h-80 rounded-xl border border-slate-200 bg-white" />
        <div className="h-80 rounded-xl border border-slate-200 bg-white" />
      </div>
    </div>
  );
}

function NoEncontrada({ id }: { id: string }) {
  return (
    <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
      <h1 className="text-base font-semibold text-slate-900">No encontramos esta oportunidad</h1>
      <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
        No existe ninguna oportunidad con el identificador <code className="rounded bg-slate-100 px-1">{id || "(vacío)"}</code>.
        Puede que el enlace esté mal o que se haya creado en otro navegador.
      </p>
      <div className="mt-5 flex justify-center gap-2">
        <Link href="/pipeline" className="boton-primario">
          Ir al Pipeline
        </Link>
        <Link href="/" className="boton-secundario">
          Volver a Hoy
        </Link>
      </div>
    </div>
  );
}

function ErrorCarga({ mensaje }: { mensaje: string }) {
  return (
    <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-6">
      <h1 className="text-base font-semibold text-red-900">No se pudo cargar la oportunidad</h1>
      <p className="mt-1 text-sm text-red-800">{mensaje}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className="boton-primario" onClick={reintentarCarga}>
          Reintentar
        </button>
        <button
          type="button"
          className="boton-secundario"
          onClick={() => {
            if (window.confirm("Se descartarán los cambios guardados en este navegador y se cargarán los datos originales. ¿Continuar?")) {
              restablecerDatos();
            }
          }}
        >
          Restablecer datos originales
        </button>
      </div>
    </div>
  );
}
