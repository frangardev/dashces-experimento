"use client";

import { useState } from "react";
import { Button, Select } from "@dashces/ui";
import { Search, X } from "lucide-react";
import { ETIQUETA_ESTADO } from "@/lib/empresas";
import { plural } from "@/lib/hoy";
import type { EstadoEmpresa } from "@/lib/tipos";

const ESTADOS: EstadoEmpresa[] = ["Identificada", "Con contacto", "En proceso", "Cliente", "Descartada"];

interface Props {
  cantidad: number;
  onCambiarEstado: (estado: EstadoEmpresa) => void;
  onBuscarContacto: () => void;
  onLimpiar: () => void;
}

/** Acciones para las empresas seleccionadas en la tabla. */
export function BarraLote({ cantidad, onCambiarEstado, onBuscarContacto, onLimpiar }: Props) {
  const [estado, setEstado] = useState<EstadoEmpresa | "">("");

  return (
    <div
      role="region"
      aria-label="Acciones para las empresas seleccionadas"
      className="flex flex-wrap items-end gap-3 rounded-card bg-surface-raised p-3"
    >
      <p className="self-center text-label-strong text-text" aria-live="polite">
        {plural(cantidad, "empresa seleccionada", "empresas seleccionadas")}
      </p>
      <form
        className="flex items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!estado) return;
          onCambiarEstado(estado);
          setEstado("");
        }}
      >
        <Select
          label="Cambiar estado a"
          hideLabel
          placeholder="Cambiar estado a…"
          options={ESTADOS.map((s) => ({ value: s, label: ETIQUETA_ESTADO[s] }))}
          value={estado}
          onChange={(e) => setEstado(e.target.value as EstadoEmpresa | "")}
        />
        <Button type="submit" variant="secondary" size="sm" disabled={!estado}>
          Aplicar
        </Button>
      </form>
      <Button variant="secondary" size="sm" icon={Search} onClick={onBuscarContacto}>
        Crear tareas “Buscar contacto”
      </Button>
      <Button variant="ghost" size="sm" icon={X} onClick={onLimpiar} className="ml-auto">
        Quitar selección
      </Button>
    </div>
  );
}
