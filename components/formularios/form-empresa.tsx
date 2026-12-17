"use client";

import { useState } from "react";
import { config } from "@/lib/datos";
import { crearEmpresa } from "@/lib/acciones";
import { normalizar } from "@/lib/formato";
import { actualizar, type Datos } from "@/lib/store";
import type { Fuente } from "@/lib/tipos";
import { useInterfaz } from "@/components/interfaz";
import { Botones, Campo, ErrorFormulario, claseInput } from "./campos";

const TAMANOS = ["1-10", "11-50", "51-200", "201-500", "500+"];

export function FormEmpresa({ datos, onListo }: { datos: Datos; onListo: () => void }) {
  const { avisar, abrirPanel } = useInterfaz();
  const [v, setV] = useState({
    nombre: "",
    sitioWeb: "",
    industria: "",
    tamano: "11-50",
    pais: "MX",
    fuente: config.fuentes[0] as Fuente,
    porQueEncaja: "",
    senalDeCompra: "",
  });
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setV({ ...v, [k]: e.target.value });

  const duplicada = v.nombre.trim()
    ? datos.empresas.find((e) => normalizar(e.nombre) === normalizar(v.nombre))
    : undefined;

  function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (!v.nombre.trim()) return setError("Escribe el nombre de la empresa.");
    if (duplicada) return setError(`Ya existe ${duplicada.nombre} (${duplicada.estado}).`);
    let nuevoId = "";
    actualizar((d) => {
      const r = crearEmpresa(d, {
        ...v,
        nombre: v.nombre.trim(),
        sitioWeb: v.sitioWeb.trim(),
        industria: v.industria.trim(),
        porQueEncaja: v.porQueEncaja.trim(),
        senalDeCompra: v.senalDeCompra.trim() || null,
      });
      nuevoId = r.id;
      return r.datos;
    });
    avisar(`Empresa creada: ${v.nombre.trim()}`, undefined);
    if (nuevoId) abrirPanel({ tipo: "contacto", empresaId: nuevoId });
    else onListo();
  }

  return (
    <form onSubmit={enviar} className="space-y-4" noValidate>
      <Campo etiqueta="Nombre" htmlFor="emp-nombre" requerido>
        <input id="emp-nombre" className={claseInput} value={v.nombre} onChange={set("nombre")} autoFocus />
      </Campo>
      <div className="grid grid-cols-2 gap-3">
        <Campo etiqueta="Sitio web" htmlFor="emp-sitio">
          <input id="emp-sitio" className={claseInput} value={v.sitioWeb} onChange={set("sitioWeb")} placeholder="empresa.mx" />
        </Campo>
        <Campo etiqueta="Industria" htmlFor="emp-industria">
          <input id="emp-industria" className={claseInput} value={v.industria} onChange={set("industria")} />
        </Campo>
        <Campo etiqueta="Tamaño" htmlFor="emp-tamano">
          <select id="emp-tamano" className={claseInput} value={v.tamano} onChange={set("tamano")}>
            {TAMANOS.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </Campo>
        <Campo etiqueta="Fuente" htmlFor="emp-fuente">
          <select id="emp-fuente" className={claseInput} value={v.fuente} onChange={set("fuente")}>
            {config.fuentes.map((f) => (
              <option key={f}>{f}</option>
            ))}
          </select>
        </Campo>
      </div>
      <Campo etiqueta="¿Por qué encaja?" htmlFor="emp-encaja">
        <textarea id="emp-encaja" rows={2} className={claseInput} value={v.porQueEncaja} onChange={set("porQueEncaja")} />
      </Campo>
      <Campo etiqueta="Señal de compra" htmlFor="emp-senal" ayuda="Opcional. Ej. Están contratando diseñador.">
        <input id="emp-senal" className={claseInput} value={v.senalDeCompra} onChange={set("senalDeCompra")} />
      </Campo>
      <p className="text-xs text-slate-500">Se crea como «Identificada». Después podrás agregar un contacto.</p>
      <ErrorFormulario mensaje={error} />
      <Botones textoEnviar="Crear empresa" onCancelar={onListo} />
    </form>
  );
}
