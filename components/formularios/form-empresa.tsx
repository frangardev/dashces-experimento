"use client";

import { useState } from "react";
import { config } from "@/lib/datos";
import { crearEmpresa } from "@/lib/acciones";
import { PAISES, TAMANOS, limpiarSitio } from "@/lib/empresas";
import { normalizar } from "@/lib/formato";
import { actualizar, obtenerDatos, reemplazar, type Datos } from "@/lib/store";
import type { Fuente } from "@/lib/tipos";
import { useInterfaz } from "@/components/interfaz";
import { Botones, Campo, ErrorFormulario, claseInput } from "./campos";

export function FormEmpresa({ datos, onListo }: { datos: Datos; onListo: () => void }) {
  const { avisar, abrirPanel } = useInterfaz();
  const [v, setV] = useState({
    nombre: "",
    sitioWeb: "",
    industria: "",
    tamano: "",
    pais: "MX",
    fuente: config.fuentes[0] as Fuente,
    porQueEncaja: "",
    senalDeCompra: "",
  });
  const [quiereContacto, setQuiereContacto] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set =(k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setV({ ...v, [k]: e.target.value });

  const industrias = [...new Set(datos.empresas.map((e) => e.industria).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b, "es"),
  );
  const sitio = limpiarSitio(v.sitioWeb);
  const duplicada =
    (v.nombre.trim() && datos.empresas.find((e) => normalizar(e.nombre) === normalizar(v.nombre))) ||
    (sitio && datos.empresas.find((e) => limpiarSitio(e.sitioWeb) === sitio)) ||
    undefined;

  function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (!v.nombre.trim()) return setError("Escribe el nombre de la empresa.");
    if (!sitio) return setError("Escribe el sitio web de la empresa.");
    if (!/^[^\s.]+(\.[^\s.]+)+/.test(sitio)) return setError("El sitio web no parece válido. Ej. empresa.mx");
    if (duplicada) return setError(`Ya existe ${duplicada.nombre} (${duplicada.estado}).`);
    const antes = obtenerDatos();
    let nuevoId = "";
    actualizar((d) => {
      const r = crearEmpresa(d, {
        ...v,
        nombre: v.nombre.trim(),
        sitioWeb: sitio,
        industria: v.industria.trim(),
        porQueEncaja: v.porQueEncaja.trim(),
        senalDeCompra: v.senalDeCompra.trim() || null,
      });
      nuevoId = r.id;
      return r.datos;
    });
    avisar(`Empresa creada: ${v.nombre.trim()}`, antes ? () => reemplazar(antes) : undefined);
    if (nuevoId && quiereContacto) abrirPanel({ tipo: "contacto", empresaId: nuevoId });
    else onListo();
  }

  return (
    <form onSubmit={enviar} className="space-y-4" noValidate>
      <div className="grid grid-cols-2 gap-3">
        <Campo etiqueta="Nombre" htmlFor="emp-nombre" requerido>
          <input id="emp-nombre" className={claseInput} value={v.nombre} onChange={set("nombre")} autoFocus />
        </Campo>
        <Campo etiqueta="Sitio web" htmlFor="emp-sitio" requerido>
          <input
            id="emp-sitio"
            className={claseInput}
            value={v.sitioWeb}
            onChange={set("sitioWeb")}
            placeholder="empresa.mx"
            inputMode="url"
          />
        </Campo>
        <Campo etiqueta="Industria" htmlFor="emp-industria">
          <input id="emp-industria" list="emp-industrias" className={claseInput} value={v.industria} onChange={set("industria")} />
          <datalist id="emp-industrias">
            {industrias.map((i) => (
              <option key={i} value={i} />
            ))}
          </datalist>
        </Campo>
        <Campo etiqueta="Tamaño" htmlFor="emp-tamano">
          <select id="emp-tamano" className={claseInput} value={v.tamano} onChange={set("tamano")}>
            <option value="">Sin dato</option>
            {TAMANOS.map((t) => (
              <option key={t} value={t}>
                {t} personas
              </option>
            ))}
          </select>
        </Campo>
        <Campo etiqueta="País" htmlFor="emp-pais">
          <select id="emp-pais" className={claseInput} value={v.pais} onChange={set("pais")}>
            {Object.entries(PAISES).map(([codigo, nombre]) => (
              <option key={codigo} value={codigo}>
                {nombre}
              </option>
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
      <Campo etiqueta="Señal de compra" htmlFor="emp-senal" ayuda="Ej. Están contratando diseñador, levantaron ronda.">
        <input id="emp-senal" className={claseInput} value={v.senalDeCompra} onChange={set("senalDeCompra")} />
      </Campo>
      <label className="flex items-center gap-2 text-sm text-slate-700">
        <input
          type="checkbox"
          checked={quiereContacto}
          onChange={(e) => setQuiereContacto(e.target.checked)}
          className="size-4 rounded border-slate-300 accent-indigo-600"
        />
        Ya tengo un contacto: agregarlo después de crear
      </label>
      <p className="text-xs text-slate-500">Se crea como «Identificada» (sin contacto).</p>
      <ErrorFormulario mensaje={error} />
      <Botones textoEnviar="Crear empresa" onCancelar={onListo} />
    </form>
  );
}
