"use client";

import Link from "next/link";
import { HOY } from "@/lib/datos";
import { enlaceEmpresa, enlaceOportunidad } from "@/lib/consultas";
import { vencimientoRelativo } from "@/lib/formato";
import type { Datos } from "@/lib/store";
import type { Prioridad, Tarea } from "@/lib/tipos";
import { useInterfaz } from "@/components/interfaz";
import { MenuPosponer } from "./menu-posponer";

const ESTILO_PRIORIDAD: Record<Prioridad, string> = {
  Alta: "bg-red-50 text-red-700 ring-red-600/20",
  Media: "bg-amber-50 text-amber-800 ring-amber-600/20",
  Baja: "bg-slate-50 text-slate-600 ring-slate-500/20",
};

export function FilaTarea({ tarea, datos }: { tarea: Tarea; datos: Datos }) {
  const { abrirPanel } = useInterfaz();
  const opp = tarea.oportunidadId
    ? datos.oportunidades.find((o) => o.id === tarea.oportunidadId)
    : undefined;
  const empresa = datos.empresas.find((e) => e.id === tarea.empresaId);
  const vencida = tarea.vencimiento < HOY;
  const relacionado = opp
    ? { href: enlaceOportunidad(opp.id), texto: opp.nombre }
    : empresa
      ? { href: enlaceEmpresa(empresa.id), texto: empresa.nombre }
      : null;

  return (
    <li className="flex items-start gap-3 py-3">
      <input
        type="checkbox"
        checked={false}
        onChange={() => abrirPanel({ tipo: "completar", tareaId: tarea.id })}
        aria-label={`Completar: ${tarea.titulo}`}
        className="mt-0.5 size-5 shrink-0 cursor-pointer rounded border-slate-300 accent-indigo-600"
      />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-slate-900">{tarea.titulo}</p>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
          <span className="capitalize">{tarea.tipo}</span>
          {relacionado && (
            <>
              <span aria-hidden>·</span>
              <Link href={relacionado.href} className="truncate text-indigo-700 hover:underline">
                {relacionado.texto}
              </Link>
            </>
          )}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <span className={`text-right text-xs ${vencida ? "font-semibold text-red-700" : "text-slate-600"}`}>
          {vencimientoRelativo(tarea.vencimiento, HOY)}
          {tarea.hora && ` · ${tarea.hora}`}
        </span>
        <span
          className={`inline-flex w-14 justify-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${ESTILO_PRIORIDAD[tarea.prioridad]}`}
          title={`Prioridad ${tarea.prioridad.toLowerCase()}`}
        >
          {tarea.prioridad}
        </span>
        <MenuPosponer tarea={tarea} />
      </div>
    </li>
  );
}
