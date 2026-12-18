"use client";

import { useState, type FormEvent } from "react";
import { Button, Drawer, Select, type SelectOption } from "@dashces/ui";
import { config } from "@/lib/datos";
import { NOMBRE_ESTADO } from "@/lib/empresas";
import { plural } from "@/lib/formato";
import type { EstadoEmpresa, Empresa, MotivoPerdida, Oportunidad } from "@/lib/tipos";

const ID_FORMULARIO = "formulario-estado-empresa";

const opcionesEstado: SelectOption[] = config.estadosEmpresa.map((e) => ({ value: e, label: NOMBRE_ESTADO[e] }));
const opcionesMotivo: SelectOption[] = config.motivosPerdida.map((m) => ({ value: m, label: m }));

export interface CambioEstado {
  estado: EstadoEmpresa;
  motivo: MotivoPerdida | null;
}

interface Props {
  /** Empresas a cambiar. `null` cierra el panel. */
  empresas: Empresa[] | null;
  /** `descartar`: solo pide el motivo. `cambiar`: deja elegir cualquier estado. */
  modo: "descartar" | "cambiar";
  oportunidades: Oportunidad[];
  onCerrar: () => void;
  onGuardar: (cambio: CambioEstado) => void;
}

/** Panel para descartar una empresa con motivo o cambiar el estado de varias a la vez. */
export function PanelEstado({ empresas, modo, oportunidades, onCerrar, onGuardar }: Props) {
  const abierto = empresas !== null && empresas.length > 0;
  const lista = empresas ?? [];
  const titulo =
    modo === "descartar"
      ? `Descartar ${lista.length === 1 ? lista[0].nombre : plural(lista.length, "empresa", "empresas")}`
      : `Cambiar estado de ${plural(lista.length, "empresa", "empresas")}`;
  const descripcion = lista.length > 1 ? lista.map((e) => e.nombre).join(", ") : lista[0]?.industria || undefined;

  return (
    <Drawer
      open={abierto}
      onOpenChange={(valor) => !valor && onCerrar()}
      title={titulo}
      description={descripcion}
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onCerrar}>
            Cancelar
          </Button>
          <Button type="submit" form={ID_FORMULARIO}>
            {modo === "descartar" ? "Descartar" : "Cambiar estado"}
          </Button>
        </div>
      }
    >
      {abierto && (
        <Formulario
          key={lista.map((e) => e.id).join()}
          empresas={lista}
          modo={modo}
          oportunidades={oportunidades}
          onGuardar={onGuardar}
        />
      )}
    </Drawer>
  );
}

function Formulario({
  empresas,
  modo,
  oportunidades,
  onGuardar,
}: Pick<Props, "modo" | "oportunidades" | "onGuardar"> & { empresas: Empresa[] }) {
  const [estado, setEstado] = useState<EstadoEmpresa>(modo === "descartar" ? "Descartada" : "Con contacto");
  const [motivo, setMotivo] = useState("");
  const [intentado, setIntentado] = useState(false);

  const descartar = estado === "Descartada";
  const ids = new Set(empresas.map((e) => e.id));
  const abiertas = oportunidades.filter((o) => o.estado === "Abierta" && ids.has(o.empresaId)).length;
  const error = descartar && !motivo ? "Elige por qué la descartas" : undefined;

  function guardar(evento: FormEvent) {
    evento.preventDefault();
    setIntentado(true);
    if (error) return;
    onGuardar({ estado, motivo: descartar ? (motivo as MotivoPerdida) : null });
  }

  return (
    <form id={ID_FORMULARIO} noValidate className="flex flex-col gap-4" onSubmit={guardar}>
      {modo === "cambiar" && (
        <Select
          label="Nuevo estado"
          options={opcionesEstado}
          value={estado}
          onChange={(e) => setEstado(e.target.value as EstadoEmpresa)}
          hint="Normalmente el estado cambia solo: al agregar un contacto, abrir una oportunidad o ganarla."
        />
      )}
      {descartar && (
        <>
          <Select
            label="Motivo"
            placeholder="Elige un motivo"
            options={opcionesMotivo}
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
            error={intentado ? error : undefined}
          />
          <p className="text-label text-text-muted">
            {abiertas
              ? `${plural(abiertas, "oportunidad abierta se marcará como perdida", "oportunidades abiertas se marcarán como perdidas")} con este motivo.`
              : "Dejará de aparecer en las listas de empresas por investigar. Puedes recuperarla cambiando su estado."}
          </p>
        </>
      )}
    </form>
  );
}
