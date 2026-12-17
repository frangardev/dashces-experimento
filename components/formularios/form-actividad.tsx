"use client";

import { useState } from "react";
import { HOY, config } from "@/lib/datos";
import { crearTarea, registrarActividad } from "@/lib/acciones";
import { actualizar, type Datos } from "@/lib/store";
import type { TipoActividad } from "@/lib/tipos";
import { useInterfaz } from "@/components/interfaz";
import { Botones, Campo, ErrorFormulario, Seccion, claseInput } from "./campos";
import { CamposTarea, errorTarea, valoresTareaIniciales } from "./campos-tarea";

export function FormActividad({
  datos,
  oportunidadId: oppInicial,
  onListo,
}: {
  datos: Datos;
  oportunidadId?: string;
  onListo: () => void;
}) {
  const { avisar } = useInterfaz();
  const abiertas = datos.oportunidades.filter((o) => o.estado === "Abierta");
  const [oportunidadId, setOportunidadId] = useState(oppInicial ?? "");
  const opp = datos.oportunidades.find((o) => o.id === oportunidadId);
  const empresa = datos.empresas.find((e) => e.id === opp?.empresaId);
  const contactos = datos.contactos.filter((c) => c.empresaId === opp?.empresaId);
  const tienePendiente = datos.tareas.some(
    (t) => t.estado === "Pendiente" && t.oportunidadId === oportunidadId,
  );

  const [contactoId, setContactoId] = useState(opp?.contactoId ?? "");
  const [tipo, setTipo] = useState<TipoActividad>("correo");
  const [fecha, setFecha] = useState(HOY);
  const [resumen, setResumen] = useState("");
  const [siguiente, setSiguiente] = useState(false);
  const [valores, setValores] = useState(() =>
    valoresTareaIniciales("seguimiento", empresa?.nombre ?? "", 3),
  );
  const [error, setError] = useState<string | null>(null);

  function elegirOportunidad(id: string) {
    setOportunidadId(id);
    const o = datos.oportunidades.find((x) => x.id === id);
    setContactoId(o?.contactoId ?? "");
    const nombre = datos.empresas.find((e) => e.id === o?.empresaId)?.nombre ?? "";
    setValores(valoresTareaIniciales("seguimiento", nombre, 3));
  }

  function enviar(e: React.FormEvent) {
    e.preventDefault();
    let err: string | null = null;
    if (!opp) err = "Elige la oportunidad.";
    else if (!contactoId) err = "Elige con quién fue la actividad.";
    else if (!resumen.trim()) err = "Escribe qué pasó.";
    else if (fecha > HOY) err = "La fecha no puede ser futura; para eso crea una tarea.";
    else if (siguiente) err = errorTarea(valores);
    if (err || !opp) return setError(err);

    actualizar((d) => {
      let r = registrarActividad(d, {
        tipo,
        fecha,
        resumen: resumen.trim(),
        oportunidadId: opp.id,
        empresaId: opp.empresaId,
        contactoId,
      });
      if (siguiente) {
        r = crearTarea(r, {
          titulo: valores.titulo.trim(),
          tipo: valores.tipo,
          vencimiento: valores.vencimiento,
          hora: valores.hora || null,
          prioridad: valores.prioridad,
          oportunidadId: opp.id,
          empresaId: opp.empresaId,
        });
      }
      return r;
    });
    avisar("Actividad registrada");
    onListo();
  }

  return (
    <form onSubmit={enviar} className="space-y-4" noValidate>
      <Campo etiqueta="Oportunidad" htmlFor="act-opp" requerido>
        <select
          id="act-opp"
          className={claseInput}
          value={oportunidadId}
          onChange={(e) => elegirOportunidad(e.target.value)}
        >
          <option value="">Elige una oportunidad</option>
          {abiertas.map((o) => (
            <option key={o.id} value={o.id}>
              {o.nombre}
            </option>
          ))}
        </select>
      </Campo>
      <div className="grid grid-cols-2 gap-3">
        <Campo etiqueta="Tipo" htmlFor="act-tipo">
          <select
            id="act-tipo"
            className={claseInput}
            value={tipo}
            onChange={(e) => setTipo(e.target.value as TipoActividad)}
          >
            {config.tiposActividad.map((t) => (
              <option key={t} value={t}>
                {t.charAt(0).toUpperCase() + t.slice(1)}
              </option>
            ))}
          </select>
        </Campo>
        <Campo etiqueta="Fecha" htmlFor="act-fecha">
          <input
            id="act-fecha"
            type="date"
            max={HOY}
            className={claseInput}
            value={fecha}
            onChange={(e) => setFecha(e.target.value)}
          />
        </Campo>
      </div>
      <Campo etiqueta="Con" htmlFor="act-contacto" requerido>
        <select
          id="act-contacto"
          className={claseInput}
          value={contactoId}
          disabled={!opp}
          onChange={(e) => setContactoId(e.target.value)}
        >
          <option value="">Elige un contacto</option>
          {contactos.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nombre} · {c.puesto}
            </option>
          ))}
        </select>
      </Campo>
      <Campo etiqueta="¿Qué pasó?" htmlFor="act-resumen" requerido>
        <textarea
          id="act-resumen"
          rows={3}
          className={claseInput}
          value={resumen}
          onChange={(e) => setResumen(e.target.value)}
        />
      </Campo>
      <Seccion titulo="Siguiente tarea">
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={siguiente}
            onChange={(e) => setSiguiente(e.target.checked)}
            className="size-4 rounded border-slate-300 accent-indigo-600"
          />
          Crear la siguiente tarea
        </label>
        {opp && !tienePendiente && !siguiente && (
          <p className="text-sm text-amber-700">Esta oportunidad no tiene próximo paso.</p>
        )}
        {siguiente && (
          <CamposTarea
            valores={valores}
            onCambio={setValores}
            empresa={empresa?.nombre ?? ""}
            prefijo="act-sig"
          />
        )}
      </Seccion>
      <ErrorFormulario mensaje={error} />
      <Botones textoEnviar="Registrar actividad" onCancelar={onListo} />
    </form>
  );
}
