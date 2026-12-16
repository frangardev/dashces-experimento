"use client";

// Formularios de la página Empresas que se abren en el panel lateral:
// descartar con motivo y cambiar el estado de varias empresas a la vez.

import { useMemo, useState, type FormEvent } from "react";
import { Select, Textarea, useToast } from "@dashces/ui";
import { useCrm, useDatos, type CambioEstadoEmpresa } from "@/lib/crm";
import { filasEmpresas, motivoNoAplica, type FilaEmpresa } from "@/lib/empresas";
import type { EstadoEmpresa } from "@/lib/tipos";
import type { PropsFormulario } from "./formularios";

function plural(n: number, singular: string, varios: string): string {
  return `${n} ${n === 1 ? singular : varios}`;
}

/** Deshacer: vuelve cada empresa a su estado y motivo anteriores. */
function cambiosPrevios(filas: FilaEmpresa[]): CambioEstadoEmpresa[] {
  return filas.map(({ empresa }) => ({
    empresaId: empresa.id,
    estado: empresa.estado,
    motivoDescarte: empresa.motivoDescarte ?? null,
  }));
}

function useFilas(empresaIds: string[]): FilaEmpresa[] {
  const datos = useDatos();
  return useMemo(() => {
    if (!datos) return [];
    const ids = new Set(empresaIds);
    return filasEmpresas(datos).filter((f) => ids.has(f.empresa.id));
  }, [datos, empresaIds]);
}

// ---------------------------------------------------------------------------
// Descartar

export function CamposDescarte({
  motivo,
  nota,
  onMotivo,
  onNota,
  error,
}: {
  motivo: string;
  nota: string;
  onMotivo: (v: string) => void;
  onNota: (v: string) => void;
  error?: string;
}) {
  const { config } = useCrm();
  return (
    <>
      <Select
        label="Motivo"
        placeholder="Elige un motivo"
        options={config.motivosPerdida.map((m) => ({ value: m, label: m }))}
        value={motivo}
        error={error}
        onChange={(e) => onMotivo(e.target.value)}
      />
      <Textarea
        label="Nota (opcional)"
        hint="Para recordar por qué, si vuelve a aparecer."
        rows={2}
        value={nota}
        onChange={(e) => onNota(e.target.value)}
      />
    </>
  );
}

function textoMotivo(motivo: string, nota: string): string {
  return nota.trim() ? `${motivo}: ${nota.trim()}` : motivo;
}

export function FormDescartar({ idFormulario, onListo, empresaIds }: PropsFormulario & { empresaIds: string[] }) {
  const { cambiarEstadoEmpresas } = useCrm();
  const { toast } = useToast();
  const filas = useFilas(empresaIds);
  const [motivo, setMotivo] = useState("");
  const [nota, setNota] = useState("");
  const [error, setError] = useState<string>();

  const conAbiertas = filas.filter((f) => f.oportunidadesAbiertas > 0);

  function enviar(evento: FormEvent) {
    evento.preventDefault();
    if (!motivo) {
      setError("Elige por qué la descartas.");
      return;
    }
    const previos = cambiosPrevios(filas);
    cambiarEstadoEmpresas(
      filas.map((f) => ({ empresaId: f.empresa.id, estado: "Descartada", motivoDescarte: textoMotivo(motivo, nota) })),
    );
    toast({
      title: filas.length === 1 ? "Empresa descartada" : `${plural(filas.length, "empresa descartada", "empresas descartadas")}`,
      description: filas.length === 1 ? `${filas[0].empresa.nombre} · ${motivo}` : motivo,
      action: { label: "Deshacer", onClick: () => cambiarEstadoEmpresas(previos) },
    });
    onListo();
  }

  if (filas.length === 0) return <p className="text-body text-text-muted">No se encontró la empresa.</p>;

  return (
    <form id={idFormulario} className="flex flex-col gap-4" onSubmit={enviar} noValidate>
      <CamposDescarte motivo={motivo} nota={nota} onMotivo={setMotivo} onNota={setNota} error={error} />
      {conAbiertas.length > 0 && (
        <p className="text-caption text-text-muted">
          {conAbiertas.length === 1 && filas.length === 1
            ? `Tiene ${plural(conAbiertas[0].oportunidadesAbiertas, "oportunidad abierta", "oportunidades abiertas")}. `
            : `${plural(conAbiertas.length, "empresa tiene", "empresas tienen")} oportunidades abiertas. `}
          Siguen abiertas en Pipeline; márcalas como perdidas allí si ya no van.
        </p>
      )}
    </form>
  );
}

// ---------------------------------------------------------------------------
// Cambiar estado en lote

const ETIQUETA_ESTADO: Record<EstadoEmpresa, string> = {
  Identificada: "Sin contacto (identificada)",
  "Con contacto": "Con contacto",
  "En proceso": "En proceso",
  Cliente: "Cliente",
  Descartada: "Descartada",
};

export function FormEstadoLote({ idFormulario, onListo, empresaIds }: PropsFormulario & { empresaIds: string[] }) {
  const { config, cambiarEstadoEmpresas } = useCrm();
  const { toast } = useToast();
  const filas = useFilas(empresaIds);
  const [estado, setEstado] = useState<EstadoEmpresa | "">("");
  const [motivo, setMotivo] = useState("");
  const [nota, setNota] = useState("");
  const [errores, setErrores] = useState<{ estado?: string; motivo?: string }>({});

  const aplican = estado ? filas.filter((f) => !motivoNoAplica(f, estado)) : filas;
  const omitidas = estado
    ? filas.flatMap((f) => {
        const razon = motivoNoAplica(f, estado);
        return razon ? [{ nombre: f.empresa.nombre, razon }] : [];
      })
    : [];

  function enviar(evento: FormEvent) {
    evento.preventDefault();
    const nuevosErrores = {
      estado: !estado
        ? "Elige el estado nuevo."
        : aplican.length === 0
          ? "Ninguna de las empresas elegidas puede pasar a este estado."
          : undefined,
      motivo: estado === "Descartada" && !motivo ? "Elige por qué las descartas." : undefined,
    };
    setErrores(nuevosErrores);
    if (nuevosErrores.estado || nuevosErrores.motivo || !estado) return;
    const previos = cambiosPrevios(aplican);
    cambiarEstadoEmpresas(
      aplican.map((f) => ({
        empresaId: f.empresa.id,
        estado,
        motivoDescarte: estado === "Descartada" ? textoMotivo(motivo, nota) : null,
      })),
    );
    toast({
      title: `${plural(aplican.length, "empresa", "empresas")} en ${ETIQUETA_ESTADO[estado].toLowerCase()}`,
      description: omitidas.length ? `${plural(omitidas.length, "se omitió", "se omitieron")}.` : undefined,
      tone: "success",
      action: { label: "Deshacer", onClick: () => cambiarEstadoEmpresas(previos) },
    });
    onListo();
  }

  return (
    <form id={idFormulario} className="flex flex-col gap-4" onSubmit={enviar} noValidate>
      <Select
        label="Estado nuevo"
        placeholder="Elige un estado"
        options={config.estadosEmpresa.map((e) => ({ value: e, label: ETIQUETA_ESTADO[e] }))}
        value={estado}
        error={errores.estado}
        hint="El estado también cambia solo: con el primer contacto, la primera oportunidad abierta o una ganada."
        onChange={(e) => setEstado(e.target.value as EstadoEmpresa)}
      />
      {estado === "Descartada" && (
        <CamposDescarte motivo={motivo} nota={nota} onMotivo={setMotivo} onNota={setNota} error={errores.motivo} />
      )}
      {estado && (
        <div className="flex flex-col gap-2 border-t border-border pt-4 text-body">
          <p className="text-text">
            {aplican.length
              ? `Cambiará ${plural(aplican.length, "empresa", "empresas")}.`
              : "Ninguna empresa cambiará."}
          </p>
          {omitidas.length > 0 && (
            <>
              <p className="text-text-muted">{plural(omitidas.length, "se omitirá", "se omitirán")}:</p>
              <ul className="flex flex-col gap-1 text-caption text-text-muted">
                {omitidas.map((o) => (
                  <li key={o.nombre}>
                    <span className="text-text">{o.nombre}</span> · {o.razon}
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </form>
  );
}
