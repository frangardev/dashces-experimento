"use client";

// Descartar una o varias empresas, siempre con motivo.
import { useState, type FormEvent } from "react";
import { Button, Drawer, Select, Textarea } from "@dashces/ui";
import { MOTIVOS_DESCARTE } from "@/lib/empresas";
import { plural } from "@/lib/formato";
import type { Empresa } from "@/lib/tipos";

interface Props {
  /** Empresas a descartar. Vacío = panel cerrado. */
  empresas: Empresa[];
  /** Oportunidades abiertas entre esas empresas; siguen en Pipeline. */
  oportunidadesAbiertas: number;
  alCerrar: () => void;
  alDescartar: (empresas: Empresa[], motivo: string, nota: string) => void;
}

const ID_FORM = "form-descartar-empresa";

function descripcion(empresas: Empresa[]): string {
  if (empresas.length === 1) return empresas[0].nombre;
  const nombres = empresas.slice(0, 3).map((e) => e.nombre).join(", ");
  return empresas.length > 3 ? `${nombres} y ${empresas.length - 3} más` : nombres;
}

export function PanelDescartar({ empresas, oportunidadesAbiertas, alCerrar, alDescartar }: Props) {
  const abierto = empresas.length > 0;
  const titulo =
    empresas.length > 1 ? `Descartar ${plural(empresas.length, "empresa", "empresas")}` : "Descartar empresa";

  return (
    <Drawer
      open={abierto}
      onOpenChange={(a) => {
        if (!a) alCerrar();
      }}
      title={titulo}
      description={abierto ? descripcion(empresas) : undefined}
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={alCerrar}>
            Cancelar
          </Button>
          <Button type="submit" form={ID_FORM}>
            Descartar
          </Button>
        </div>
      }
    >
      {abierto && (
        <Formulario
          key={empresas.map((e) => e.id).join()}
          empresas={empresas}
          oportunidadesAbiertas={oportunidadesAbiertas}
          alDescartar={alDescartar}
        />
      )}
    </Drawer>
  );
}

function Formulario({
  empresas,
  oportunidadesAbiertas,
  alDescartar,
}: Pick<Props, "empresas" | "oportunidadesAbiertas" | "alDescartar">) {
  const [error, setError] = useState<string>();

  function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const f = new FormData(evento.currentTarget);
    const motivo = String(f.get("motivo") ?? "").trim();
    if (!motivo) {
      setError("Elige por qué la descartas");
      return;
    }
    alDescartar(empresas, motivo, String(f.get("nota") ?? "").trim());
  }

  return (
    <form id={ID_FORM} onSubmit={guardar} className="flex flex-col gap-4" noValidate>
      <p className="text-label text-text-muted">
        Una empresa descartada sale de tu prospección, pero no se borra. Puedes recuperarla después
        desde el filtro Descartadas.
      </p>
      <Select
        label="Motivo"
        name="motivo"
        placeholder="Elige un motivo"
        defaultValue=""
        options={MOTIVOS_DESCARTE.map((m) => ({ value: m, label: m }))}
        error={error}
      />
      <Textarea label="Nota" name="nota" hint="Opcional. Queda en el historial de la empresa." />
      {oportunidadesAbiertas > 0 && (
        <p className="text-label text-text-muted">
          {oportunidadesAbiertas === 1
            ? "Hay 1 oportunidad abierta que sigue en Pipeline. Márcala como perdida allá si ya no va."
            : `Hay ${oportunidadesAbiertas} oportunidades abiertas que siguen en Pipeline. Márcalas como perdidas allá si ya no van.`}
        </p>
      )}
    </form>
  );
}
