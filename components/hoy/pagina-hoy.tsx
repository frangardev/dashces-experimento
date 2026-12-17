"use client";

import Link from "next/link";
import { HOY, config } from "@/lib/datos";
import {
  agruparTareas,
  empresasIdentificadas,
  enlaceEmpresa,
  enlaceOportunidad,
  oportunidadesSinProximoPaso,
  type OportunidadSinPaso,
} from "@/lib/consultas";
import { crearTarea, tituloSugerido } from "@/lib/acciones";
import { fechaDiaMes, fechaLarga, haceDias, moneda, plural, sumarDias, vencimientoRelativo, diasEntre } from "@/lib/formato";
import {
  actualizar,
  obtenerDatos,
  reemplazar,
  reintentarCarga,
  restablecerDatos,
  useEstadoDatos,
  type Datos,
} from "@/lib/store";
import type { Empresa, Tarea } from "@/lib/tipos";
import { useInterfaz } from "@/components/interfaz";
import { FilaTarea } from "./fila-tarea";

const ENLACE_SIN_CONTACTO = "/empresas?estado=sin-contacto";

export function PaginaHoy() {
  const estado = useEstadoDatos();
  const { abrirPanel } = useInterfaz();

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{fechaLarga(HOY)}</h1>
          <p className="mt-1 text-sm text-slate-600">
            {estado.estado === "listo" ? <Resumen datos={estado.datos} /> : estado.estado === "cargando" ? "Cargando tu día…" : "\u00a0"}
          </p>
        </div>
        <button
          type="button"
          className="boton-primario"
          disabled={estado.estado !== "listo"}
          onClick={() => abrirPanel({ tipo: "tarea" })}
        >
          Nueva tarea
        </button>
      </header>

      {estado.estado === "cargando" && <Cargando />}
      {estado.estado === "error" && <ErrorCarga mensaje={estado.mensaje} />}
      {estado.estado === "listo" && (
        <>
          <BloqueTareas datos={estado.datos} />
          <BloqueSinProximoPaso datos={estado.datos} />
          <BloqueEmpresas datos={estado.datos} />
        </>
      )}
    </div>
  );
}

function Resumen({ datos }: { datos: Datos }) {
  const g = agruparTareas(datos, HOY);
  const sinPaso = oportunidadesSinProximoPaso(datos, HOY).length;
  const partes = [
    g.hoy.length ? plural(g.hoy.length, "tarea para hoy", "tareas para hoy") : "Sin tareas para hoy",
  ];
  if (g.vencidas.length) partes.push(plural(g.vencidas.length, "vencida", "vencidas"));
  if (sinPaso) partes.push(plural(sinPaso, "oportunidad sin próximo paso", "oportunidades sin próximo paso"));
  return <>{partes.join(" · ")}</>;
}

/* ---------- Bloque 2: Tareas ---------- */

function BloqueTareas({ datos }: { datos: Datos }) {
  const g = agruparTareas(datos, HOY);
  const haySinPaso = oportunidadesSinProximoPaso(datos, HOY).length > 0;

  return (
    <section aria-labelledby="titulo-tareas" className="rounded-xl border border-slate-200 bg-white">
      <h2 id="titulo-tareas" className="border-b border-slate-200 px-5 py-3 text-base font-semibold text-slate-900">
        Tareas
      </h2>
      <div className="divide-y divide-slate-100">
        {g.vencidas.length > 0 && (
          <GrupoTareas titulo="Vencidas" tono="rojo" tareas={g.vencidas} datos={datos} />
        )}
        <GrupoTareas titulo="Hoy" tareas={g.hoy} datos={datos}>
          <div className="py-6 text-center">
            <p className="text-sm font-medium text-slate-900">No tienes tareas para hoy.</p>
            {haySinPaso ? (
              <a href="#sin-proximo-paso" className="mt-1 inline-block text-sm text-indigo-700 hover:underline">
                Agenda el próximo paso de las oportunidades que no tienen uno
              </a>
            ) : (
              <p className="mt-1 text-sm text-slate-500">Todas tus oportunidades tienen próximo paso.</p>
            )}
          </div>
        </GrupoTareas>
        <GrupoTareas titulo="Próximos 7 días" tareas={g.proximos} datos={datos}>
          <p className="py-4 text-sm text-slate-500">Nada programado para los próximos 7 días.</p>
        </GrupoTareas>
      </div>
      {g.masAdelante > 0 && (
        <p className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
          {plural(g.masAdelante, "tarea más adelante", "tareas más adelante")}.
        </p>
      )}
    </section>
  );
}

function GrupoTareas({
  titulo,
  tareas,
  datos,
  tono,
  children,
}: {
  titulo: string;
  tareas: Tarea[];
  datos: Datos;
  tono?: "rojo";
  /** Contenido cuando el grupo está vacío. */
  children?: React.ReactNode;
}) {
  return (
    <div className="px-5 py-3">
      <h3 className={`flex items-center gap-2 text-xs font-semibold uppercase tracking-wide ${tono === "rojo" ? "text-red-700" : "text-slate-500"}`}>
        {titulo}
        <span className={`rounded-full px-1.5 py-0.5 text-[11px] ${tono === "rojo" ? "bg-red-50" : "bg-slate-100"}`}>
          {tareas.length}
        </span>
      </h3>
      {tareas.length > 0 ? (
        <ul className="divide-y divide-slate-100">
          {tareas.map((t) => (
            <FilaTarea key={t.id} tarea={t} datos={datos} />
          ))}
        </ul>
      ) : (
        children
      )}
    </div>
  );
}

/* ---------- Bloque 3: Oportunidades sin próximo paso ---------- */

function BloqueSinProximoPaso({ datos }: { datos: Datos }) {
  const lista = oportunidadesSinProximoPaso(datos, HOY);
  return (
    <section id="sin-proximo-paso" aria-labelledby="titulo-sin-paso" className="scroll-mt-20 rounded-xl border border-slate-200 bg-white">
      <div className="border-b border-slate-200 px-5 py-3">
        <h2 id="titulo-sin-paso" className="text-base font-semibold text-slate-900">
          Oportunidades sin próximo paso
          <span className="ml-2 text-sm font-normal text-slate-500">{lista.length}</span>
        </h2>
        <p className="text-xs text-slate-500">Toda oportunidad abierta necesita una tarea pendiente.</p>
      </div>
      {lista.length === 0 ? (
        <p className="px-5 py-6 text-center text-sm text-slate-500">
          Todas las oportunidades abiertas tienen un próximo paso.
        </p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {lista.map((x) => (
            <FilaSinPaso key={x.oportunidad.id} item={x} />
          ))}
        </ul>
      )}
    </section>
  );
}

function FilaSinPaso({ item }: { item: OportunidadSinPaso }) {
  const { abrirPanel } = useInterfaz();
  const { oportunidad: o, empresa, diasSinActividad } = item;
  const estancada = diasSinActividad >= config.diasParaEstancada;
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3">
      <div className="min-w-0 flex-1">
        <Link href={enlaceOportunidad(o.id)} className="text-sm font-medium text-slate-900 hover:text-indigo-700 hover:underline">
          {o.nombre}
        </Link>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
          <span className="rounded bg-slate-100 px-1.5 py-0.5 font-medium text-slate-700">{o.etapa}</span>
          {empresa && (
            <Link href={enlaceEmpresa(empresa.id)} className="hover:underline">
              {empresa.nombre}
            </Link>
          )}
        </p>
      </div>
      <p className="w-28 text-right text-sm font-medium tabular-nums text-slate-900">{moneda(o.valor)}</p>
      <p
        className={`w-36 text-right text-xs ${estancada ? "font-semibold text-amber-700" : "text-slate-500"}`}
        title={`Última actividad: ${haceDias(diasSinActividad)}`}
      >
        {diasSinActividad === 0 ? "Con actividad hoy" : `${plural(diasSinActividad, "día", "días")} sin actividad`}
      </p>
      <button
        type="button"
        className="boton-secundario py-1.5"
        onClick={() =>
          abrirPanel({ tipo: "tarea", oportunidadId: o.id, titulo: "Agendar próximo paso" })
        }
      >
        Agendar próximo paso
      </button>
    </li>
  );
}

/* ---------- Bloque 4: Empresas por investigar ---------- */

function BloqueEmpresas({ datos }: { datos: Datos }) {
  const { abrirPanel } = useInterfaz();
  const todas = empresasIdentificadas(datos);
  const recientes = todas.slice(0, 5);

  return (
    <section aria-labelledby="titulo-empresas" className="rounded-xl border border-slate-200 bg-white">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200 px-5 py-3">
        <div>
          <h2 id="titulo-empresas" className="text-base font-semibold text-slate-900">
            Empresas por investigar
          </h2>
          <p className="text-xs text-slate-500">Las más recientes sin contacto.</p>
        </div>
        {todas.length > 0 && (
          <Link href={ENLACE_SIN_CONTACTO} className="text-sm font-medium text-indigo-700 hover:underline">
            Ver todas sin contacto ({todas.length})
          </Link>
        )}
      </div>
      {recientes.length === 0 ? (
        <div className="px-5 py-6 text-center">
          <p className="text-sm text-slate-500">No hay empresas por investigar.</p>
          <button type="button" className="boton-texto mt-2" onClick={() => abrirPanel({ tipo: "empresa" })}>
            Agregar empresa
          </button>
        </div>
      ) : (
        <ul className="divide-y divide-slate-100">
          {recientes.map((e) => (
            <FilaEmpresa key={e.id} empresa={e} datos={datos} />
          ))}
        </ul>
      )}
    </section>
  );
}

function FilaEmpresa({ empresa: e, datos }: { empresa: Empresa; datos: Datos }) {
  const { abrirPanel, avisar } = useInterfaz();
  const tareaBuscar = datos.tareas.find(
    (t) => t.estado === "Pendiente" && t.empresaId === e.id && t.tipo === "buscar contacto",
  );

  function crearTareaBuscar() {
    const antes = obtenerDatos();
    const vence = sumarDias(HOY, 1);
    actualizar((d) =>
      crearTarea(d, {
        titulo: tituloSugerido("buscar contacto", e.nombre),
        tipo: "buscar contacto",
        vencimiento: vence,
        hora: null,
        prioridad: "Media",
        oportunidadId: null,
        empresaId: e.id,
      }),
    );
    avisar(`Tarea creada: buscar contacto en ${e.nombre}`, antes ? () => reemplazar(antes) : undefined);
  }

  const diasAlta = diasEntre(e.fechaAlta, HOY);

  return (
    <li className="flex flex-wrap items-start gap-x-4 gap-y-2 px-5 py-3">
      <div className="min-w-0 flex-1 basis-64">
        <Link href={enlaceEmpresa(e.id)} className="text-sm font-medium text-slate-900 hover:text-indigo-700 hover:underline">
          {e.nombre}
        </Link>
        <p className="mt-0.5 text-xs text-slate-500">
          {[e.industria, e.tamano && `${e.tamano} personas`, e.fuente].filter(Boolean).join(" · ")} · Agregada{" "}
          <span title={fechaDiaMes(e.fechaAlta)}>{haceDias(diasAlta)}</span>
        </p>
        {e.porQueEncaja && <p className="mt-1 line-clamp-2 text-xs text-slate-600">{e.porQueEncaja}</p>}
        {e.senalDeCompra && (
          <p className="mt-1 inline-block rounded bg-emerald-50 px-1.5 py-0.5 text-xs font-medium text-emerald-800">
            Señal: {e.senalDeCompra}
          </p>
        )}
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        <button type="button" className="boton-secundario py-1.5" onClick={() => abrirPanel({ tipo: "contacto", empresaId: e.id })}>
          Agregar contacto
        </button>
        {tareaBuscar ? (
          <span className="px-2 text-xs text-slate-500">
            Tarea «Buscar contacto»: {vencimientoRelativo(tareaBuscar.vencimiento, HOY).toLowerCase()}
          </span>
        ) : (
          <button type="button" className="boton-texto" onClick={crearTareaBuscar}>
            Crear tarea «Buscar contacto»
          </button>
        )}
      </div>
    </li>
  );
}

/* ---------- Estados ---------- */

function Cargando() {
  return (
    <div className="space-y-8" aria-busy="true" aria-label="Cargando">
      {[5, 3, 3].map((filas, i) => (
        <div key={i} className="animate-pulse rounded-xl border border-slate-200 bg-white p-5">
          <div className="h-4 w-40 rounded bg-slate-200" />
          <div className="mt-5 space-y-4">
            {Array.from({ length: filas }, (_, j) => (
              <div key={j} className="flex items-center gap-3">
                <div className="size-5 rounded bg-slate-200" />
                <div className="h-3 flex-1 rounded bg-slate-100" />
                <div className="h-3 w-16 rounded bg-slate-100" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function ErrorCarga({ mensaje }: { mensaje: string }) {
  return (
    <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-6">
      <h2 className="text-base font-semibold text-red-900">No se pudieron cargar tus datos</h2>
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
