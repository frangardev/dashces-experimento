"use client";

import { useState } from "react";
import { config } from "@/lib/datos";
import { crearOportunidad, crearTarea } from "@/lib/acciones";
import { actualizar, type Datos } from "@/lib/store";
import type { EtapaAbierta, Servicio } from "@/lib/tipos";
import { useInterfaz } from "@/components/interfaz";
import { Botones, Campo, ErrorFormulario, Seccion, claseInput } from "./campos";
import { CamposTarea, errorTarea, valoresTareaIniciales } from "./campos-tarea";

export function FormOportunidad({
  datos,
  empresaId: empInicial,
  onListo,
}: {
  datos: Datos;
  empresaId?: string;
  onListo: () => void;
}) {
  const { avisar } = useInterfaz();
  const empresas = datos.empresas
    .filter((e) => e.estado !== "Descartada")
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
  const nombreEmpresa = (id: string) => datos.empresas.find((e) => e.id === id)?.nombre ?? "";
  const primerContacto = (id: string) => datos.contactos.find((c) => c.empresaId === id)?.id ?? "";

  const [empresaId, setEmpresaId] = useState(empInicial ?? "");
  const [contactoId, setContactoId] = useState(primerContacto(empInicial ?? ""));
  const [servicio, setServicio] = useState<Servicio>(config.servicios[0]);
  const [valor, setValor] = useState("");
  const [etapa, setEtapa] = useState<EtapaAbierta>("Por contactar");
  const [cierre, setCierre] = useState("");
  const [tarea, setTarea] = useState(() =>
    valoresTareaIniciales("seguimiento", nombreEmpresa(empInicial ?? ""), 1),
  );
  const [error, setError] = useState<string | null>(null);
  const contactos = datos.contactos.filter((c) => c.empresaId === empresaId);

  function elegirEmpresa(id: string) {
    setEmpresaId(id);
    setContactoId(primerContacto(id));
    setTarea(valoresTareaIniciales("seguimiento", nombreEmpresa(id), 1));
  }

  function enviar(e: React.FormEvent) {
    e.preventDefault();
    const monto = Number(valor.replace(/[^\d.]/g, ""));
    let err: string | null = null;
    if (!empresaId) err = "Elige la empresa.";
    else if (!contactoId) err = "La empresa necesita un contacto antes de abrir una oportunidad.";
    else if (!(monto > 0)) err = "Escribe el valor estimado en MXN.";
    else err = errorTarea(tarea);
    if (err) return setError(err);

    actualizar((d) => {
      const r = crearOportunidad(d, {
        empresaId,
        contactoId,
        servicio,
        valor: monto,
        etapa,
        fechaCierreEstimada: cierre || null,
      });
      return crearTarea(r.datos, {
        titulo: tarea.titulo.trim(),
        tipo: tarea.tipo,
        vencimiento: tarea.vencimiento,
        hora: tarea.hora || null,
        prioridad: tarea.prioridad,
        oportunidadId: r.id,
        empresaId,
      });
    });
    avisar(`Oportunidad creada: ${servicio} · ${nombreEmpresa(empresaId)}`);
    onListo();
  }

  return (
    <form onSubmit={enviar} className="space-y-4" noValidate>
      <Campo etiqueta="Empresa" htmlFor="opp-empresa" requerido>
        <select id="opp-empresa" className={claseInput} value={empresaId} onChange={(e) => elegirEmpresa(e.target.value)} autoFocus>
          <option value="">Elige una empresa</option>
          {empresas.map((e) => (
            <option key={e.id} value={e.id}>
              {e.nombre} · {e.estado}
            </option>
          ))}
        </select>
      </Campo>
      <Campo etiqueta="Contacto" htmlFor="opp-contacto" requerido>
        <select
          id="opp-contacto"
          className={claseInput}
          value={contactoId}
          disabled={!empresaId || contactos.length === 0}
          onChange={(e) => setContactoId(e.target.value)}
        >
          {contactos.length === 0 && <option value="">Sin contactos</option>}
          {contactos.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nombre} · {c.puesto}
            </option>
          ))}
        </select>
      </Campo>
      <div className="grid grid-cols-2 gap-3">
        <Campo etiqueta="Servicio" htmlFor="opp-servicio">
          <select id="opp-servicio" className={claseInput} value={servicio} onChange={(e) => setServicio(e.target.value as Servicio)}>
            {config.servicios.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </Campo>
        <Campo etiqueta="Valor (MXN)" htmlFor="opp-valor" requerido>
          <input id="opp-valor" inputMode="numeric" className={claseInput} value={valor} onChange={(e) => setValor(e.target.value)} placeholder="85000" />
        </Campo>
        <Campo etiqueta="Etapa" htmlFor="opp-etapa" ayuda={`Probabilidad: ${config.probabilidadPorEtapa[etapa]}%`}>
          <select id="opp-etapa" className={claseInput} value={etapa} onChange={(e) => setEtapa(e.target.value as EtapaAbierta)}>
            {config.etapas.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </Campo>
        <Campo etiqueta="Cierre estimado" htmlFor="opp-cierre">
          <input id="opp-cierre" type="date" className={claseInput} value={cierre} onChange={(e) => setCierre(e.target.value)} />
        </Campo>
      </div>
      <Seccion titulo="Primer paso">
        <p className="text-xs text-slate-500">Toda oportunidad abierta necesita una tarea pendiente.</p>
        <CamposTarea valores={tarea} onCambio={setTarea} empresa={nombreEmpresa(empresaId)} prefijo="opp-tarea" />
      </Seccion>
      <ErrorFormulario mensaje={error} />
      <Botones textoEnviar="Crear oportunidad" onCancelar={onListo} />
    </form>
  );
}
