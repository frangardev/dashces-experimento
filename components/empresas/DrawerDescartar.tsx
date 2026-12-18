"use client";

import { useState } from "react";
import { Button, Drawer, Select, Textarea } from "@dashces/ui";
import { MOTIVOS_DESCARTE, type FilaEmpresa } from "@/lib/empresas";
import { plural } from "@/lib/hoy";

const ID_FORM = "form-descartar-empresa";

interface Props {
  /** Empresas a descartar; `null` cierra el panel. */
  filas: FilaEmpresa[] | null;
  onCerrar: () => void;
  onConfirmar: (filas: FilaEmpresa[], motivo: string) => void;
}

export function DrawerDescartar({ filas, onCerrar, onConfirmar }: Props) {
  const abierto = filas !== null && filas.length > 0;
  const titulo =
    filas?.length === 1 ? `Descartar ${filas[0].empresa.nombre}` : `Descartar ${plural(filas?.length ?? 0, "empresa", "empresas")}`;

  return (
    <Drawer
      open={abierto}
      onOpenChange={(o) => !o && onCerrar()}
      title={titulo}
      description="Sale de tu lista de prospección. Puedes cambiar su estado después si vuelve a encajar."
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onCerrar}>
            Cancelar
          </Button>
          <Button type="submit" form={ID_FORM}>
            Descartar
          </Button>
        </div>
      }
    >
      {/* key: el formulario empieza vacío en cada apertura */}
      {abierto && <FormDescartar key={filas.map((f) => f.empresa.id).join()} filas={filas} onConfirmar={onConfirmar} />}
    </Drawer>
  );
}

function FormDescartar({ filas, onConfirmar }: { filas: FilaEmpresa[]; onConfirmar: Props["onConfirmar"] }) {
  const [motivo, setMotivo] = useState("");
  const [nota, setNota] = useState("");
  const [error, setError] = useState<string>();
  const conAbiertas = filas.filter((f) => f.abiertas.length > 0);

  return (
    <form
      id={ID_FORM}
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!motivo) return setError("Elige por qué la descartas");
        const texto = nota.trim() ? `${motivo}: ${nota.trim()}` : motivo;
        onConfirmar(filas, texto);
      }}
    >
      <Select
        label="Motivo"
        placeholder="Elige un motivo"
        options={MOTIVOS_DESCARTE.map((m) => ({ value: m, label: m }))}
        value={motivo}
        error={error}
        onChange={(e) => {
          setMotivo(e.target.value);
          setError(undefined);
        }}
        autoFocus
      />
      <Textarea label="Nota" hint="Opcional" rows={2} value={nota} onChange={(e) => setNota(e.target.value)} />
      {conAbiertas.length > 0 && (
        <p className="rounded-card bg-surface-sunken p-3 text-label text-text-muted">
          {conAbiertas.length === 1 && filas.length === 1
            ? `Tiene ${plural(conAbiertas[0].abiertas.length, "oportunidad abierta", "oportunidades abiertas")}.`
            : `${plural(conAbiertas.length, "empresa tiene", "empresas tienen")} oportunidades abiertas.`}{" "}
          Descartar la empresa no las cierra: márcalas como perdidas desde Pipeline.
        </p>
      )}
      {filas.length > 1 && (
        <ul className="flex flex-col gap-1 text-label text-text-muted">
          {filas.map((f) => (
            <li key={f.empresa.id}>{f.empresa.nombre}</li>
          ))}
        </ul>
      )}
    </form>
  );
}
