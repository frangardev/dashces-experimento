"use client";

import { useState } from "react";
import { completarTarea, crearContacto } from "@/lib/acciones";
import { actualizar, type Datos } from "@/lib/store";
import { useInterfaz } from "@/components/interfaz";
import { Botones, Campo, ErrorFormulario, claseInput } from "./campos";

export function FormContacto({
  datos,
  empresaId,
  onListo,
}: {
  datos: Datos;
  empresaId: string;
  onListo: () => void;
}) {
  const { avisar } = useInterfaz();
  const empresa = datos.empresas.find((e) => e.id === empresaId);
  const tareasBuscar = datos.tareas.filter(
    (t) => t.estado === "Pendiente" && t.empresaId === empresaId && t.tipo === "buscar contacto",
  );
  const [v, setV] = useState({
    nombre: "",
    puesto: "",
    correo: "",
    telefono: "",
    linkedin: "",
  });
  const [cerrarTareas, setCerrarTareas] = useState(true);
  const [error, setError] = useState<string | null>(null);

  if (!empresa) return <p className="text-sm text-slate-600">No se encontró la empresa.</p>;

  const campo = (k: keyof typeof v) => ({
    id: `contacto-${k}`,
    className: claseInput,
    value: v[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setV({ ...v, [k]: e.target.value }),
  });

  function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (!v.nombre.trim()) return setError("Escribe el nombre del contacto.");
    if (!v.correo.trim() && !v.telefono.trim() && !v.linkedin.trim()) {
      return setError("Agrega al menos un medio para contactarle: correo, teléfono o LinkedIn.");
    }
    actualizar((d) => {
      let r = crearContacto(d, {
        empresaId,
        nombre: v.nombre.trim(),
        puesto: v.puesto.trim(),
        correo: v.correo.trim(),
        telefono: v.telefono.trim(),
        linkedin: v.linkedin.trim(),
        notas: "",
      });
      if (cerrarTareas) for (const t of tareasBuscar) r = completarTarea(r, t.id);
      return r;
    });
    avisar(`Contacto agregado en ${empresa?.nombre}`);
    onListo();
  }

  return (
    <form onSubmit={enviar} className="space-y-4" noValidate>
      <p className="text-sm text-slate-600">
        {empresa.nombre}
        {empresa.estado === "Identificada" && " pasará a «Con contacto»."}
      </p>
      <Campo etiqueta="Nombre" htmlFor="contacto-nombre" requerido>
        <input {...campo("nombre")} autoFocus />
      </Campo>
      <Campo etiqueta="Puesto" htmlFor="contacto-puesto">
        <input {...campo("puesto")} placeholder="Ej. Head of Product" />
      </Campo>
      <Campo etiqueta="Correo" htmlFor="contacto-correo">
        <input {...campo("correo")} type="email" />
      </Campo>
      <div className="grid grid-cols-2 gap-3">
        <Campo etiqueta="Teléfono" htmlFor="contacto-telefono">
          <input {...campo("telefono")} type="tel" placeholder="+52 …" />
        </Campo>
        <Campo etiqueta="LinkedIn" htmlFor="contacto-linkedin">
          <input {...campo("linkedin")} placeholder="linkedin.com/in/…" />
        </Campo>
      </div>
      {tareasBuscar.length > 0 && (
        <label className="flex items-start gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={cerrarTareas}
            onChange={(e) => setCerrarTareas(e.target.checked)}
            className="mt-0.5 size-4 rounded border-slate-300 accent-indigo-600"
          />
          Marcar como hecha «{tareasBuscar[0].titulo}»
          {tareasBuscar.length > 1 && ` y ${tareasBuscar.length - 1} más`}
        </label>
      )}
      <ErrorFormulario mensaje={error} />
      <Botones textoEnviar="Agregar contacto" onCancelar={onListo} />
    </form>
  );
}
