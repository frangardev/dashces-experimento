// Opciones para los Select de los formularios.
import type { SelectOption } from "@dashces/ui";
import { config, oportunidades } from "@/lib/datos";
import type { DatosCrm } from "@/lib/estado";
import { etiquetaTipo } from "@/lib/consultas";

/** Quien vende: el responsable que aparece en los datos. */
export const RESPONSABLE = oportunidades[0]?.responsable ?? "Yo";

export const opcionesTipoTarea: SelectOption[] = config.tiposTarea.map((t) => ({
  value: t,
  label: etiquetaTipo(t),
}));

export const opcionesTipoActividad: SelectOption[] = config.tiposActividad.map((t) => ({
  value: t,
  label: etiquetaTipo(t),
}));

export const opcionesFuente: SelectOption[] = config.fuentes.map((f) => ({ value: f, label: f }));

export const opcionesServicio: SelectOption[] = config.servicios.map((s) => ({ value: s, label: s }));

export const opcionesEtapa: SelectOption[] = config.etapas.map((e) => ({
  value: e,
  label: `${e} · ${config.probabilidadPorEtapa[e]}%`,
}));

export const opcionesPrioridad = [
  { value: "Alta", label: "Alta" },
  { value: "Media", label: "Media" },
  { value: "Baja", label: "Baja" },
] as const;

export function opcionesEmpresa(d: DatosCrm, incluirDescartadas = false): SelectOption[] {
  return d.empresas
    .filter((e) => incluirDescartadas || e.estado !== "Descartada")
    .map((e) => ({ value: e.id, label: e.nombre }))
    .sort((a, b) => a.label.localeCompare(b.label, config.locale));
}

export function opcionesOportunidadAbierta(d: DatosCrm, empresaId: string): SelectOption[] {
  return d.oportunidades
    .filter((o) => o.empresaId === empresaId && o.estado === "Abierta")
    .map((o) => ({ value: o.id, label: `${o.nombre} · ${o.etapa}` }));
}

export function opcionesContacto(d: DatosCrm, empresaId: string): SelectOption[] {
  return d.contactos
    .filter((c) => c.empresaId === empresaId)
    .map((c) => ({ value: c.id, label: c.puesto ? `${c.nombre} · ${c.puesto}` : c.nombre }));
}
