"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { HOY } from "@/lib/datos";
import { fechaCorta, fechaLarga, fechaRelativa, sumarDias } from "@/lib/fechas";
import { capitalizar, moneda, plural, tituloLegible, tituloSugerido } from "@/lib/formato";
import { agruparTareas, empresasPorInvestigar, oportunidadesSinProximoPaso } from "@/lib/hoy";
import { rutas } from "@/lib/rutas";
import {
  crearTarea,
  instantanea,
  posponerTarea,
  reintentar,
  restablecer,
  useCRM,
  type Datos,
} from "@/lib/store";
import type { Tarea } from "@/lib/tipos";
import { Boton, EtiquetaPrioridad, Insignia } from "@/components/ui";
import { usePanel } from "@/components/panel/PanelProvider";
import { Posponer } from "@/components/hoy/Posponer";

export function PaginaHoy() {
  const crm = useCRM();
  if (crm.estado === "cargando") return <Cargando />;
  if (crm.estado === "error") return <ErrorAlCargar mensaje={crm.mensaje} />;
  return <Contenido datos={crm.datos} />;
}

function Contenedor({ children }: { children: ReactNode }) {
  return <main className="mx-auto w-full max-w-4xl space-y-10 px-6 py-8">{children}</main>;
}

function Contenido({ datos }: { datos: Datos }) {
  const { abrir } = usePanel();
  const grupos = agruparTareas(datos.tareas, HOY);
  const sinPaso = oportunidadesSinProximoPaso(datos, HOY);
  const porInvestigar = empresasPorInvestigar(datos);

  const resumen = [
    plural(grupos.hoy.length, "tarea para hoy", "tareas para hoy"),
    grupos.vencidas.length > 0 && plural(grupos.vencidas.length, "vencida"),
    sinPaso.length > 0 &&
      plural(sinPaso.length, "oportunidad sin próximo paso", "oportunidades sin próximo paso"),
  ].filter(Boolean);

  return (
    <Contenedor>
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm text-zinc-500">
            <time dateTime={HOY}>{fechaLarga(HOY)}</time>
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-zinc-900">Hoy</h1>
          <p className="mt-1 text-zinc-700">{resumen.join(" · ")}</p>
        </div>
        <Boton variante="primario" onClick={() => abrir({ tipo: "nueva-tarea" })}>
          Nueva tarea
        </Boton>
      </header>

      <section aria-labelledby="titulo-tareas" className="space-y-6">
        <h2 id="titulo-tareas" className="sr-only">
          Tareas
        </h2>
        {grupos.vencidas.length > 0 && (
          <GrupoTareas titulo="Vencidas" tono="alerta" tareas={grupos.vencidas} datos={datos} />
        )}
        <GrupoTareas
          titulo="Hoy"
          tareas={grupos.hoy}
          datos={datos}
          vacio={
            <>
              No tienes tareas para hoy.{" "}
              {sinPaso.length > 0 ? (
                <a href="#sin-proximo-paso" className="font-medium text-indigo-700 hover:underline">
                  Revisa las {plural(sinPaso.length, "oportunidad sin próximo paso", "oportunidades sin próximo paso")}
                </a>
              ) : (
                "Todas tus oportunidades tienen un próximo paso."
              )}
            </>
          }
        />
        <GrupoTareas
          titulo="Próximos 7 días"
          tareas={grupos.proximos}
          datos={datos}
          vacio="Nada programado para los próximos 7 días."
          pie={
            grupos.masAdelante > 0
              ? `${plural(grupos.masAdelante, "tarea más", "tareas más")} después del ${fechaCorta(sumarDias(HOY, 7))}.`
              : undefined
          }
        />
      </section>

      <SinProximoPaso items={sinPaso} />
      <PorInvestigar items={porInvestigar} />
    </Contenedor>
  );
}

// ─── Tareas ───────────────────────────────────────────────────────────────

function GrupoTareas({
  titulo,
  tareas,
  datos,
  tono,
  vacio,
  pie,
}: {
  titulo: string;
  tareas: Tarea[];
  datos: Datos;
  tono?: "alerta";
  vacio?: ReactNode;
  pie?: string;
}) {
  const id = `grupo-${titulo.toLowerCase().replace(/\s+/g, "-")}`;
  return (
    <div aria-labelledby={id} role="group">
      <h3 id={id} className={`mb-2 flex items-center gap-2 text-sm font-semibold ${tono === "alerta" ? "text-red-700" : "text-zinc-900"}`}>
        {titulo}
        <span className={`rounded-full px-2 py-0.5 text-xs ${tono === "alerta" ? "bg-red-50" : "bg-zinc-100 text-zinc-600"}`}>
          {tareas.length}
        </span>
      </h3>
      {tareas.length === 0 ? (
        <p className="rounded-lg border border-dashed border-zinc-300 px-4 py-6 text-center text-sm text-zinc-600">{vacio}</p>
      ) : (
        <ul className={`divide-y divide-zinc-100 rounded-lg border ${tono === "alerta" ? "border-red-200" : "border-zinc-200"}`}>
          {tareas.map((t) => (
            <FilaTarea key={t.id} tarea={t} datos={datos} vencida={tono === "alerta"} />
          ))}
        </ul>
      )}
      {pie && <p className="mt-2 text-xs text-zinc-500">{pie}</p>}
    </div>
  );
}

function FilaTarea({ tarea, datos, vencida }: { tarea: Tarea; datos: Datos; vencida: boolean }) {
  const { abrir, avisar } = usePanel();
  const titulo = tituloLegible(tarea.titulo);
  const oportunidad = tarea.oportunidadId ? datos.oportunidades.find((o) => o.id === tarea.oportunidadId) : undefined;
  const empresa = datos.empresas.find((e) => e.id === tarea.empresaId);
  const relacionado = oportunidad
    ? { texto: oportunidad.nombre, href: rutas.oportunidad(oportunidad.id) }
    : empresa
      ? { texto: empresa.nombre, href: rutas.empresa(empresa.id) }
      : null;

  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <input
        type="checkbox"
        checked={false}
        onChange={() => abrir({ tipo: "completar-tarea", tareaId: tarea.id })}
        aria-label={`Completar: ${titulo}`}
        className="mt-0.5 size-5 shrink-0 cursor-pointer rounded border-zinc-300 accent-indigo-600"
      />
      <div className="min-w-0 flex-1">
        <p className="font-medium text-zinc-900">{titulo}</p>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-zinc-600">
          <span>{capitalizar(tarea.tipo)}</span>
          {relacionado && (
            <>
              <span aria-hidden className="text-zinc-300">·</span>
              <Link href={relacionado.href} className="text-indigo-700 hover:underline">
                {relacionado.texto}
              </Link>
            </>
          )}
          <span aria-hidden className="text-zinc-300">·</span>
          <time dateTime={tarea.vencimiento} className={vencida ? "font-medium text-red-700" : undefined}>
            {vencida ? `Venció ${fechaRelativa(tarea.vencimiento).toLowerCase()}` : fechaRelativa(tarea.vencimiento)}
            {tarea.hora && `, ${tarea.hora}`}
          </time>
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
      </div>
    </li>
  );
}

// ─── Oportunidades sin próximo paso ───────────────────────────────────────

function SinProximoPaso({ items }: { items: ReturnType<typeof oportunidadesSinProximoPaso> }) {
  const { abrir } = usePanel();
  return (
    <section id="sin-proximo-paso" aria-labelledby="titulo-sin-paso" className="scroll-mt-20">
      <Encabezado
        id="titulo-sin-paso"
        titulo="Oportunidades sin próximo paso"
        descripcion="Toda oportunidad abierta necesita una tarea pendiente."
        cuenta={items.length}
      />
      {items.length === 0 ? (
        <p className="rounded-lg border border-dashed border-zinc-300 px-4 py-6 text-center text-sm text-zinc-600">
          Todas tus oportunidades abiertas tienen un próximo paso.
        </p>
      ) : (
        <ul className="divide-y divide-zinc-100 rounded-lg border border-zinc-200">
          {items.map(({ oportunidad: o, diasSinActividad }) => (
            <li key={o.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
              <div className="min-w-0 flex-1">
                <Link href={rutas.oportunidad(o.id)} className="font-medium text-zinc-900 hover:text-indigo-700 hover:underline">
                  {o.nombre}
                </Link>
                <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-sm text-zinc-600">
                  <Insignia>{o.etapa}</Insignia>
                  <span className="font-medium tabular-nums text-zinc-900">{moneda(o.valor)}</span>
                  <span aria-hidden className="text-zinc-300">·</span>
                  <span>
                    {diasSinActividad === 0
                      ? "Con actividad hoy"
                      : `${plural(diasSinActividad, "día", "días")} sin actividad`}
                  </span>
                </p>
              </div>
              <Boton
                tamano="sm"
                onClick={() => abrir({ tipo: "nueva-tarea", oportunidadId: o.id })}
              >
                Agendar próximo paso
              </Boton>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

// ─── Empresas por investigar ──────────────────────────────────────────────

function PorInvestigar({ items }: { items: ReturnType<typeof empresasPorInvestigar> }) {
  const { abrir, avisar } = usePanel();
  return (
    <section aria-labelledby="titulo-investigar">
      <Encabezado
        id="titulo-investigar"
        titulo="Empresas por investigar"
        descripcion="Identificadas más recientes, todavía sin contacto."
        accion={
          <Link href={rutas.empresasSinContacto} className="text-sm font-medium text-indigo-700 hover:underline">
            Ver todas sin contacto →
          </Link>
        }
      />
      {items.length === 0 ? (
        <p className="rounded-lg border border-dashed border-zinc-300 px-4 py-6 text-center text-sm text-zinc-600">
          No hay empresas sin contacto. Agrega nuevas desde el botón Nuevo.
        </p>
      ) : (
        <ul className="divide-y divide-zinc-100 rounded-lg border border-zinc-200">
          {items.map(({ empresa: e, tareaBuscar }) => (
            <li key={e.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2">
                  <Link href={rutas.empresa(e.id)} className="font-medium text-zinc-900 hover:text-indigo-700 hover:underline">
                    {e.nombre}
                  </Link>
                  {e.senalDeCompra && (
                    <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-xs font-medium text-emerald-800 ring-1 ring-inset ring-emerald-600/20">
                      {e.senalDeCompra}
                    </span>
                  )}
                </p>
                <p className="mt-0.5 text-sm text-zinc-600">
                  {e.industria} · Alta {fechaCorta(e.fechaAlta)}
                  {e.porQueEncaja && <> · {e.porQueEncaja}</>}
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <Boton tamano="sm" onClick={() => abrir({ tipo: "agregar-contacto", empresaId: e.id })}>
                  Agregar contacto
                </Boton>
                {tareaBuscar ? (
                  <span className="px-2 text-xs text-zinc-500">
                    Buscar contacto: {fechaRelativa(tareaBuscar.vencimiento).toLowerCase()}
                  </span>
                ) : (
                  <Boton
                    tamano="sm"
                    variante="fantasma"
                    onClick={() => {
                      const antes = instantanea();
                      const vencimiento = sumarDias(HOY, 1);
                      crearTarea({
                        titulo: tituloSugerido("buscar contacto", e.nombre),
                        tipo: "buscar contacto",
                        vencimiento,
                        hora: null,
                        prioridad: "Media",
                        empresaId: e.id,
                        oportunidadId: null,
                      });
                      avisar(`Tarea creada para ${fechaRelativa(vencimiento).toLowerCase()}: buscar contacto en ${e.nombre}`, antes);
                    }}
                  >
                    Crear tarea “Buscar contacto”
                  </Boton>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Encabezado({
  id,
  titulo,
  descripcion,
  cuenta,
  accion,
}: {
  id: string;
  titulo: string;
  descripcion: string;
  cuenta?: number;
  accion?: ReactNode;
}) {
  return (
    <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
      <div>
        <h2 id={id} className="flex items-center gap-2 text-lg font-semibold text-zinc-900">
          {titulo}
          {cuenta !== undefined && (
            <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-600">{cuenta}</span>
          )}
        </h2>
        <p className="text-sm text-zinc-500">{descripcion}</p>
      </div>
      {accion}
    </div>
  );
}

// ─── Estados de carga y error ─────────────────────────────────────────────

function Cargando() {
  return (
    <Contenedor>
      <div aria-busy="true" aria-live="polite" className="space-y-10">
        <span className="sr-only">Cargando tus tareas…</span>
        <div className="space-y-2">
          <div className="h-4 w-48 animate-pulse rounded bg-zinc-100" />
          <div className="h-7 w-24 animate-pulse rounded bg-zinc-200" />
          <div className="h-4 w-96 max-w-full animate-pulse rounded bg-zinc-100" />
        </div>
        {[3, 4, 3].map((filas, i) => (
          <div key={i} className="space-y-2">
            <div className="h-4 w-32 animate-pulse rounded bg-zinc-200" />
            <div className="divide-y divide-zinc-100 rounded-lg border border-zinc-200">
              {Array.from({ length: filas }, (_, j) => (
                <div key={j} className="flex items-center gap-3 px-4 py-4">
                  <div className="size-5 animate-pulse rounded bg-zinc-100" />
                  <div className="h-4 flex-1 animate-pulse rounded bg-zinc-100" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </Contenedor>
  );
}

function ErrorAlCargar({ mensaje }: { mensaje: string }) {
  return (
    <Contenedor>
      <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-6 py-8 text-center">
        <h1 className="text-lg font-semibold text-red-900">No pudimos cargar tu día</h1>
        <p className="mt-1 text-sm text-red-800">{mensaje}</p>
        <div className="mt-4 flex justify-center gap-2">
          <Boton variante="primario" onClick={reintentar}>
            Reintentar
          </Boton>
          <Boton
            onClick={() => {
              if (window.confirm("Se borrarán los cambios guardados en este navegador y se cargarán los datos originales. ¿Continuar?")) {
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
