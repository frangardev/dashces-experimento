"use client";

import { useState } from "react";
import { crearTarea, tituloSugerido } from "@/lib/acciones";
import { actualizar, type Datos } from "@/lib/store";
import type { TipoTarea } from "@/lib/tipos";
import { useInterfaz } from "@/components/interfaz";
import { Botones, Campo, ErrorFormulario, claseInput } from "./campos";
import { CamposTarea, errorTarea, valoresTareaIniciales } from "./campos-tarea";

export function FormTarea({
  datos,
  oportunidadId: oppInicial,
  empresaId: empInicial,
  tipoTarea = "seguimiento",
  onListo,
}: {
  datos: Datos;
  oportunidadId?: string;
  empresaId?: string;
  tipoTarea?: TipoTarea;
  onListo: () => void;
}) {
  const { avisar } = useInterfaz();
  const abiertas = datos.oportunidades.filter((o) => o.estado === "Abierta");
  const empresasActivas = datos.empresas
    .filter((e) => e.estado !== "Descartada")
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));

  const [oportunidadId, setOportunidadId] = useState(oppInicial ?? "");
  const [empresaId, setEmpresaId] = useState(
    empInicial ?? datos.oportunidades.find((o) => o.id === oppInicial)?.empresaId ?? "",
  );
  const nombreEmpresa = (id: string) => datos.empresas.find((e) => e.id === id)?.nombre ?? "";
  const [valores, setValores] = useState(() =>
    valoresTareaIniciales(tipoTarea, nombreEmpresa(empresaId), oppInicial ? 1 : 2),
  );
  const [error, setError] = useState<string | null>(null);

  function elegirOportunidad(id: string) {
    setOportunidadId(id);
    const opp = datos.oportunidades.find((o) => o.id === id);
    if (opp) elegirEmpresa(opp.empresaId);
  }

  function elegirEmpresa(id: string) {
    setEmpresaId(id);
    const nombre = nombreEmpresa(id);
    setValores((v) =>
      v.tituloAuto ? { ...v, titulo: nombre ? tituloSugerido(v.tipo, nombre) : "" } : v,
    );
  }

  function enviar(e: React.FormEvent) {
    e.preventDefault();
    const err = !empresaId ? "Elige la empresa o la oportunidad relacionada." : errorTarea(valores);
    if (err) return setError(err);
    actualizar((d) =>
      crearTarea(d, {
        titulo: valores.titulo.trim(),
        tipo: valores.tipo,
        vencimiento: valores.vencimiento,
        hora: valores.hora || null,
        prioridad: valores.prioridad,
        oportunidadId: oportunidadId || null,
        empresaId,
      }),
    );
    avisar(`Tarea creada: ${valores.titulo.trim()}`);
    onListo();
  }

  return (
    <form onSubmit={enviar} className="space-y-4" noValidate>
      <Campo etiqueta="Oportunidad" htmlFor="tarea-opp">
        <select
          id="tarea-opp"
          className={claseInput}
          value={oportunidadId}
          onChange={(e) => elegirOportunidad(e.target.value)}
        >
          <option value="">Ninguna (solo empresa)</option>
          {abiertas.map((o) => (
            <option key={o.id} value={o.id}>
              {o.nombre} · {o.etapa}
            </option>
          ))}
        </select>
      </Campo>
      <Campo etiqueta="Empresa" htmlFor="tarea-empresa" requerido>
        <select
          id="tarea-empresa"
          className={claseInput}
          value={empresaId}
          disabled={!!oportunidadId}
          onChange={(e) => elegirEmpresa(e.target.value)}
        >
          <option value="">Elige una empresa</option>
          {empresasActivas.map((e) => (
            <option key={e.id} value={e.id}>
              {e.nombre}
            </option>
          ))}
        </select>
      </Campo>
      <CamposTarea
        valores={valores}
        onCambio={setValores}
        empresa={nombreEmpresa(empresaId)}
        prefijo="tarea"
        autoFocus
      />
      <ErrorFormulario mensaje={error} />
      <Botones textoEnviar="Crear tarea" onCancelar={onListo} />
    </form>
  );
}
