"use client";

import { useState } from "react";
import { HOY, config } from "@/lib/datos";
import {
  completarTarea,
  crearTarea,
  registrarActividad,
  tipoActividadPara,
} from "@/lib/acciones";
import { quedaSinProximoPaso } from "@/lib/consultas";
import { actualizar, obtenerDatos, reemplazar, type Datos } from "@/lib/store";
import type { TipoActividad } from "@/lib/tipos";
import { useInterfaz } from "@/components/interfaz";
import { Botones, Campo, ErrorFormulario, Seccion, claseInput } from "./campos";
import { CamposTarea, errorTarea, valoresTareaIniciales } from "./campos-tarea";

export function FormCompletar({
  datos,
  tareaId,
  onListo,
}: {
  datos: Datos;
  tareaId: string;
  onListo: () => void;
}) {
  const { avisar, abrirPanel } = useInterfaz();
  const tarea = datos.tareas.find((t) => t.id === tareaId);
  const opp = datos.oportunidades.find((o) => o.id === tarea?.oportunidadId);
  const empresa = datos.empresas.find((e) => e.id === tarea?.empresaId);
  const contactos = datos.contactos.filter((c) => c.empresaId === tarea?.empresaId);
  const sinPaso = tarea ? quedaSinProximoPaso(datos, tarea) : false;

  const [registrar, setRegistrar] = useState(!!opp);
  const [tipoAct, setTipoAct] = useState<TipoActividad>(
    tarea ? tipoActividadPara(tarea.tipo) : "nota",
  );
  const [contactoId, setContactoId] = useState(opp?.contactoId ?? contactos[0]?.id ?? "");
  const [resumen, setResumen] = useState("");
  const [siguiente, setSiguiente] = useState(sinPaso);
  const [valores, setValores] = useState(() =>
    valoresTareaIniciales("seguimiento", empresa?.nombre ?? "", 3),
  );
  const [error, setError] = useState<string | null>(null);

  if (!tarea || tarea.estado !== "Pendiente") {
    return <p className="text-sm text-slate-600">Esta tarea ya no está pendiente.</p>;
  }

  const puedeRegistrar = !!opp && !!contactoId;

  function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (!tarea) return;
    if (registrar && puedeRegistrar && !resumen.trim()) {
      return setError("Escribe qué pasó o desmarca «Registrar actividad».");
    }
    const errSig = siguiente ? errorTarea(valores) : null;
    if (errSig) return setError(errSig);

    const antes = obtenerDatos();
    actualizar((d) => {
      let r = completarTarea(d, tarea.id);
      if (registrar && puedeRegistrar && opp) {
        r = registrarActividad(r, {
          tipo: tipoAct,
          fecha: HOY,
          resumen: resumen.trim(),
          oportunidadId: opp.id,
          empresaId: tarea.empresaId,
          contactoId,
        });
      }
      if (siguiente) {
        r = crearTarea(r, {
          titulo: valores.titulo.trim(),
          tipo: valores.tipo,
          vencimiento: valores.vencimiento,
          hora: valores.hora || null,
          prioridad: valores.prioridad,
          oportunidadId: tarea.oportunidadId,
          empresaId: tarea.empresaId,
        });
      }
      return r;
    });
    avisar(
      siguiente ? "Tarea completada y siguiente paso agendado" : "Tarea completada",
      antes ? () => reemplazar(antes) : undefined,
    );
    onListo();
  }

  return (
    <form onSubmit={enviar} className="space-y-4" noValidate>
      <div className="rounded-lg bg-slate-50 p-4">
        <p className="font-medium text-slate-900">{tarea.titulo}</p>
        <p className="mt-1 text-sm text-slate-600">
          {opp ? opp.nombre : empresa?.nombre}
          {opp && ` · ${opp.etapa}`}
        </p>
      </div>

      {opp ? (
        <Seccion
          titulo="Registrar actividad"
          accion={<Interruptor activo={registrar} onCambio={setRegistrar} etiqueta="Registrar actividad" />}
        >
          {registrar ? (
            puedeRegistrar ? (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <Campo etiqueta="Tipo" htmlFor="comp-act-tipo">
                    <select
                      id="comp-act-tipo"
                      className={claseInput}
                      value={tipoAct}
                      onChange={(e) => setTipoAct(e.target.value as TipoActividad)}
                    >
                      {config.tiposActividad.map((t) => (
                        <option key={t} value={t}>
                          {t.charAt(0).toUpperCase() + t.slice(1)}
                        </option>
                      ))}
                    </select>
                  </Campo>
                  <Campo etiqueta="Con" htmlFor="comp-act-contacto">
                    <select
                      id="comp-act-contacto"
                      className={claseInput}
                      value={contactoId}
                      onChange={(e) => setContactoId(e.target.value)}
                    >
                      {contactos.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.nombre}
                        </option>
                      ))}
                    </select>
                  </Campo>
                </div>
                <Campo etiqueta="¿Qué pasó?" htmlFor="comp-act-resumen" requerido>
                  <textarea
                    id="comp-act-resumen"
                    rows={3}
                    autoFocus
                    className={claseInput}
                    placeholder="Ej. Confirmó que revisa la propuesta con su socio el lunes."
                    value={resumen}
                    onChange={(e) => setResumen(e.target.value)}
                  />
                </Campo>
              </>
            ) : (
              <p className="text-sm text-slate-600">
                La empresa no tiene contactos; agrega uno para registrar actividad.
              </p>
            )
          ) : (
            <p className="text-sm text-slate-500">No se registrará actividad.</p>
          )}
        </Seccion>
      ) : (
        tarea.tipo === "buscar contacto" &&
        empresa?.estado === "Identificada" && (
          <div className="rounded-lg border border-indigo-200 bg-indigo-50 p-4 text-sm text-indigo-900">
            ¿Encontraste a alguien en {empresa.nombre}?{" "}
            <button
              type="button"
              className="font-medium underline underline-offset-2"
              onClick={() => abrirPanel({ tipo: "contacto", empresaId: empresa.id })}
            >
              Agregar contacto
            </button>{" "}
            y la tarea se marca como hecha.
          </div>
        )
      )}

      <Seccion
        titulo="Siguiente tarea"
        accion={<Interruptor activo={siguiente} onCambio={setSiguiente} etiqueta="Crear siguiente tarea" />}
      >
        {siguiente ? (
          <CamposTarea
            valores={valores}
            onCambio={setValores}
            empresa={empresa?.nombre ?? ""}
            prefijo="comp-sig"
          />
        ) : sinPaso ? (
          <p className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800">
            {opp?.nombre} quedará sin próximo paso. Toda oportunidad abierta necesita una tarea
            pendiente.
          </p>
        ) : (
          <p className="text-sm text-slate-500">No se creará otra tarea.</p>
        )}
      </Seccion>

      <ErrorFormulario mensaje={error} />
      <Botones textoEnviar="Completar tarea" onCancelar={onListo} />
    </form>
  );
}

function Interruptor({
  activo,
  onCambio,
  etiqueta,
}: {
  activo: boolean;
  onCambio: (v: boolean) => void;
  etiqueta: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={activo}
      aria-label={etiqueta}
      onClick={() => onCambio(!activo)}
      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 ${
        activo ? "bg-indigo-600" : "bg-slate-300"
      }`}
    >
      <span
        className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${
          activo ? "translate-x-4.5" : "translate-x-0.5"
        }`}
      />
    </button>
  );
}
