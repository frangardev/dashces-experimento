"use client";

import { Select, type SelectOption } from "@dashces/ui";
import { useDatos } from "@/lib/crm";

export function opciones(valores: readonly string[], etiqueta?: (v: string) => string): SelectOption[] {
  return valores.map((v) => ({ value: v, label: etiqueta ? etiqueta(v) : capitalizar(v) }));
}

export function capitalizar(texto: string): string {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

export const PRIORIDADES = ["Alta", "Media", "Baja"] as const;

/** Empresa y, opcionalmente, una de sus oportunidades abiertas. */
export function CamposRelacion({
  empresaId,
  oportunidadId,
  onEmpresa,
  onOportunidad,
  errorEmpresa,
}: {
  empresaId: string;
  oportunidadId: string;
  onEmpresa: (id: string) => void;
  onOportunidad: (id: string) => void;
  errorEmpresa?: string;
}) {
  const datos = useDatos();
  if (!datos) return null;
  const empresas = datos.empresas
    .filter((e) => e.estado !== "Descartada")
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es-MX"));
  const oportunidades = datos.oportunidades.filter((o) => o.empresaId === empresaId && o.estado === "Abierta");

  return (
    <>
      <Select
        label="Empresa"
        placeholder="Elige una empresa"
        options={empresas.map((e) => ({ value: e.id, label: e.nombre }))}
        value={empresaId}
        error={errorEmpresa}
        onChange={(evento) => {
          const id = evento.target.value;
          onEmpresa(id);
          const abiertas = datos.oportunidades.filter((o) => o.empresaId === id && o.estado === "Abierta");
          onOportunidad(abiertas.length === 1 ? abiertas[0].id : "");
        }}
      />
      <Select
        label="Oportunidad"
        hint={empresaId && oportunidades.length === 0 ? "Esta empresa no tiene oportunidades abiertas." : undefined}
        options={[
          { value: "", label: "Sin oportunidad" },
          ...oportunidades.map((o) => ({ value: o.id, label: `${o.nombre} · ${o.etapa}` })),
        ]}
        value={oportunidadId}
        disabled={!empresaId || oportunidades.length === 0}
        onChange={(evento) => onOportunidad(evento.target.value)}
      />
    </>
  );
}
