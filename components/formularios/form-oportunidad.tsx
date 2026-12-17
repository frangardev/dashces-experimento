"use client";

import { useState } from "react";
import { config } from "@/lib/datos";
import { crearContacto, crearEmpresa, crearOportunidad, crearTarea, nuevoId } from "@/lib/acciones";
import { limpiarSitio } from "@/lib/empresas";
import { normalizar } from "@/lib/formato";
import { actualizar, obtenerDatos, reemplazar, type Datos } from "@/lib/store";
import type { EtapaAbierta, Fuente, Servicio } from "@/lib/tipos";
import { useInterfaz } from "@/components/interfaz";
import { Botones, Campo, ErrorFormulario, Seccion, claseInput } from "./campos";
import { CamposTarea, errorTarea, valoresTareaIniciales } from "./campos-tarea";

const NUEVO = "__nuevo";

type ModoEmpresa = "existente" | "nueva";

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
  const empresaDe = (id: string) => datos.empresas.find((e) => e.id === id);
  const primerContacto = (id: string) => {
    if (!id) return "";
    return datos.contactos.find((c) => c.empresaId === id)?.id ?? NUEVO;
  };

  const [modo, setModo] = useState<ModoEmpresa>("existente");
  const [empresaId, setEmpresaId] = useState(empInicial ?? "");
  const [empNueva, setEmpNueva] = useState({ nombre: "", sitioWeb: "" });
  const [contactoId, setContactoId] = useState(primerContacto(empInicial ?? ""));
  const [conNuevo, setConNuevo] = useState({ nombre: "", puesto: "", correo: "" });
  const [servicio, setServicio] = useState<Servicio>(config.servicios[0]);
  const [valor, setValor] = useState("");
  const [etapa, setEtapa] = useState<EtapaAbierta>("Por contactar");
  const [fuente, setFuente] = useState<Fuente>(empresaDe(empInicial ?? "")?.fuente ?? config.fuentes[0]);
  const [cierre, setCierre] = useState("");
  const [tarea, setTarea] = useState(() =>
    valoresTareaIniciales("seguimiento", empresaDe(empInicial ?? "")?.nombre ?? "", 1),
  );
  const [error, setError] = useState<string | null>(null);

  const contactos = datos.contactos.filter((c) => c.empresaId === empresaId);
  const nombreEmpresa = modo === "nueva" ? empNueva.nombre.trim() : (empresaDe(empresaId)?.nombre ?? "");
  const contactoNuevo = modo === "nueva" || contactoId === NUEVO;
  const duplicada =
    modo === "nueva" && empNueva.nombre.trim()
      ? datos.empresas.find((e) => normalizar(e.nombre) === normalizar(empNueva.nombre))
      : undefined;

  function elegirEmpresa(id: string) {
    setEmpresaId(id);
    setContactoId(primerContacto(id));
    const e = empresaDe(id);
    if (e) setFuente(e.fuente);
    if (tarea.tituloAuto) setTarea(valoresTareaIniciales(tarea.tipo, e?.nombre ?? "", 1));
  }

  function cambiarModo(m: ModoEmpresa) {
    setModo(m);
    setError(null);
    const nombre = m === "nueva" ? empNueva.nombre.trim() : (empresaDe(empresaId)?.nombre ?? "");
    if (tarea.tituloAuto) setTarea(valoresTareaIniciales(tarea.tipo, nombre, 1));
  }

  function cambiarNombreNueva(nombre: string) {
    setEmpNueva({ ...empNueva, nombre });
    if (tarea.tituloAuto) setTarea(valoresTareaIniciales(tarea.tipo, nombre.trim(), 1));
  }

  function validar(monto: number): string | null {
    if (modo === "existente") {
      if (!empresaId) return "Elige la empresa.";
    } else {
      if (!empNueva.nombre.trim()) return "Escribe el nombre de la empresa nueva.";
      if (duplicada) return `Ya existe ${duplicada.nombre}: elígela en «Existente».`;
    }
    if (contactoNuevo) {
      if (!conNuevo.nombre.trim()) return "Escribe el nombre del contacto.";
    } else if (!contactoId) return "Elige el contacto.";
    if (!(monto > 0)) return "Escribe el valor estimado en MXN.";
    return errorTarea(tarea);
  }

  function enviar(e: React.FormEvent) {
    e.preventDefault();
    const monto = Number(valor.replace(/[^\d.]/g, ""));
    const err = validar(monto);
    if (err) return setError(err);

    const antes = obtenerDatos();
    actualizar((d) => {
      let r = d;
      let empId = empresaId;
      if (modo === "nueva") {
        const c = crearEmpresa(r, {
          nombre: empNueva.nombre.trim(),
          sitioWeb: limpiarSitio(empNueva.sitioWeb),
          industria: "",
          tamano: "",
          pais: "MX",
          fuente,
          porQueEncaja: "",
          senalDeCompra: null,
        });
        r = c.datos;
        empId = c.id;
      }
      let conId = contactoId;
      if (contactoNuevo) {
        conId = nuevoId(r.contactos, "con");
        r = crearContacto(r, {
          empresaId: empId,
          nombre: conNuevo.nombre.trim(),
          puesto: conNuevo.puesto.trim(),
          correo: conNuevo.correo.trim(),
          telefono: "",
          linkedin: "",
          notas: "",
        });
      }
      const o = crearOportunidad(r, {
        empresaId: empId,
        contactoId: conId,
        servicio,
        valor: monto,
        etapa,
        fuente,
        fechaCierreEstimada: cierre || null,
      });
      return crearTarea(o.datos, {
        titulo: tarea.titulo.trim(),
        tipo: tarea.tipo,
        vencimiento: tarea.vencimiento,
        hora: tarea.hora || null,
        prioridad: tarea.prioridad,
        oportunidadId: o.id,
        empresaId: empId,
      });
    });
    avisar(`Oportunidad creada: ${servicio} · ${nombreEmpresa}`, antes ? () => reemplazar(antes) : undefined);
    onListo();
  }

  return (
    <form onSubmit={enviar} className="space-y-4" noValidate>
      <Seccion
        titulo="Empresa"
        accion={
          <div role="radiogroup" aria-label="Tipo de empresa" className="inline-flex rounded-md border border-slate-300 p-0.5 text-xs">
            {(["existente", "nueva"] as const).map((m) => (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={modo === m}
                onClick={() => cambiarModo(m)}
                className={`rounded px-2 py-1 font-medium ${modo === m ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-slate-50"}`}
              >
                {m === "existente" ? "Existente" : "Nueva"}
              </button>
            ))}
          </div>
        }
      >
        {modo === "existente" ? (
          <>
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
                disabled={!empresaId}
                onChange={(e) => setContactoId(e.target.value)}
              >
                {!empresaId && <option value="">Elige primero la empresa</option>}
                {contactos.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre} · {c.puesto}
                  </option>
                ))}
                {empresaId && <option value={NUEVO}>+ Nuevo contacto</option>}
              </select>
            </Campo>
          </>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <Campo etiqueta="Nombre" htmlFor="opp-emp-nombre" requerido>
              <input
                id="opp-emp-nombre"
                className={claseInput}
                value={empNueva.nombre}
                onChange={(e) => cambiarNombreNueva(e.target.value)}
                autoFocus
              />
            </Campo>
            <Campo etiqueta="Sitio web" htmlFor="opp-emp-sitio">
              <input
                id="opp-emp-sitio"
                className={claseInput}
                value={empNueva.sitioWeb}
                onChange={(e) => setEmpNueva({ ...empNueva, sitioWeb: e.target.value })}
                placeholder="empresa.mx"
                inputMode="url"
              />
            </Campo>
            {duplicada && (
              <p className="col-span-2 text-xs text-amber-700">
                Ya existe {duplicada.nombre} ({duplicada.estado}).
              </p>
            )}
          </div>
        )}
        {contactoNuevo && (modo === "nueva" || empresaId) && (
          <div className="grid grid-cols-2 gap-3 rounded-md bg-slate-50 p-3">
            <p className="col-span-2 text-xs font-medium text-slate-600">Nuevo contacto</p>
            <Campo etiqueta="Nombre" htmlFor="opp-con-nombre" requerido>
              <input id="opp-con-nombre" className={claseInput} value={conNuevo.nombre} onChange={(e) => setConNuevo({ ...conNuevo, nombre: e.target.value })} />
            </Campo>
            <Campo etiqueta="Puesto" htmlFor="opp-con-puesto">
              <input id="opp-con-puesto" className={claseInput} value={conNuevo.puesto} onChange={(e) => setConNuevo({ ...conNuevo, puesto: e.target.value })} />
            </Campo>
            <div className="col-span-2">
              <Campo etiqueta="Correo" htmlFor="opp-con-correo">
                <input id="opp-con-correo" type="email" className={claseInput} value={conNuevo.correo} onChange={(e) => setConNuevo({ ...conNuevo, correo: e.target.value })} />
              </Campo>
            </div>
          </div>
        )}
      </Seccion>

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
        <Campo etiqueta="Etapa inicial" htmlFor="opp-etapa" ayuda={`Probabilidad: ${config.probabilidadPorEtapa[etapa]}%`}>
          <select id="opp-etapa" className={claseInput} value={etapa} onChange={(e) => setEtapa(e.target.value as EtapaAbierta)}>
            {config.etapas.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </Campo>
        <Campo etiqueta="Fuente" htmlFor="opp-fuente">
          <select id="opp-fuente" className={claseInput} value={fuente} onChange={(e) => setFuente(e.target.value as Fuente)}>
            {config.fuentes.map((f) => (
              <option key={f}>{f}</option>
            ))}
          </select>
        </Campo>
        <Campo etiqueta="Cierre estimado" htmlFor="opp-cierre">
          <input id="opp-cierre" type="date" className={claseInput} value={cierre} onChange={(e) => setCierre(e.target.value)} />
        </Campo>
      </div>
      <Seccion titulo="Primer próximo paso">
        <p className="text-xs text-slate-500">Obligatorio: toda oportunidad abierta necesita una tarea pendiente.</p>
        <CamposTarea valores={tarea} onCambio={setTarea} empresa={nombreEmpresa} prefijo="opp-tarea" />
      </Seccion>
      <ErrorFormulario mensaje={error} />
      <Botones textoEnviar="Crear oportunidad" onCancelar={onListo} />
    </form>
  );
}
