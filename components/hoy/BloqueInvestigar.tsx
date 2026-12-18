"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, Card, CardFooter, CardHeader, EmptyState, useToast } from "@dashces/ui";
import { ArrowRight, Building, Search, UserPlus } from "lucide-react";
import { usePanelNuevo } from "@/components/panel/PanelNuevo";
import { diaCorto, diaMes, sumarDias } from "@/lib/fechas";
import { plural } from "@/lib/hoy";
import { HREF_EMPRESAS_SIN_CONTACTO, hrefEmpresa } from "@/lib/rutas";
import { useCrm } from "@/lib/store";
import type { Empresa } from "@/lib/tipos";

const MOSTRAR = 5;

export function BloqueInvestigar({ empresas }: { empresas: Empresa[] }) {
  const { datos, hoy, crearTarea, eliminarTarea } = useCrm();
  const { abrir } = usePanelNuevo();
  const { toast } = useToast();
  const router = useRouter();
  const recientes = empresas.slice(0, MOSTRAR);

  const tareaBusqueda = (empresaId: string) =>
    datos.tareas.find((t) => t.empresaId === empresaId && t.estado === "Pendiente" && t.tipo === "buscar contacto");

  const crearBusqueda = (empresa: Empresa) => {
    const vence = sumarDias(hoy, 1);
    const tarea = crearTarea({
      titulo: `Buscar contacto en ${empresa.nombre}`,
      tipo: "buscar contacto",
      empresaId: empresa.id,
      oportunidadId: null,
      vencimiento: vence,
      hora: null,
      prioridad: "Media",
    });
    toast({
      title: "Tarea creada",
      description: `Buscar contacto en ${empresa.nombre} · ${diaCorto(vence)}`,
      tone: "success",
      action: { label: "Deshacer", onClick: () => eliminarTarea(tarea.id) },
    });
  };

  return (
    <Card inset="compact">
      <CardHeader
        variant="title"
        title="Empresas por investigar"
        meta={empresas.length ? plural(empresas.length, "sin contacto", "sin contacto") : undefined}
      />

      {recientes.length === 0 ? (
        <EmptyState
          size="compact"
          icon={Building}
          title="No hay empresas por investigar"
          description="Todas tus empresas identificadas ya tienen contacto."
          action={
            <Button variant="secondary" size="sm" onClick={() => abrir("empresa")}>
              Nueva empresa
            </Button>
          }
        />
      ) : (
        <ul className="flex flex-col pb-2">
          {recientes.map((empresa) => {
            const tarea = tareaBusqueda(empresa.id);
            return (
              <li
                key={empresa.id}
                className="flex flex-col gap-2 rounded-card px-3.5 py-3 transition-colors hover:bg-surface-hover"
              >
                <div className="min-w-0">
                  <Link
                    href={hrefEmpresa(empresa.id)}
                    className="text-body-strong text-text hover:underline focus-visible:outline-2 focus-visible:outline-focus-ring"
                  >
                    {empresa.nombre}
                  </Link>
                  <p className="truncate text-caption text-text-muted">
                    {[empresa.industria, `Alta ${diaMes(empresa.fechaAlta)}`, empresa.senalDeCompra].filter(Boolean).join(" · ")}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={UserPlus}
                    aria-label={`Agregar contacto a ${empresa.nombre}`}
                    onClick={() => abrir("contacto", { empresaId: empresa.id })}
                  >
                    Agregar contacto
                  </Button>
                  {tarea ? (
                    <span className="text-caption text-text-muted">
                      Buscar contacto: {tarea.vencimiento === hoy ? "hoy" : diaCorto(tarea.vencimiento)}
                    </span>
                  ) : (
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={Search}
                      aria-label={`Crear tarea Buscar contacto en ${empresa.nombre}`}
                      onClick={() => crearBusqueda(empresa)}
                    >
                      Crear tarea “Buscar contacto”
                    </Button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <CardFooter>
        <span>
          {empresas.length > MOSTRAR
            ? `Las ${MOSTRAR} más recientes de ${empresas.length}`
            : "Identificadas, sin contacto"}
        </span>
        <Button
          variant="ghost"
          icon={ArrowRight}
          iconPosition="end"
          onClick={() => router.push(HREF_EMPRESAS_SIN_CONTACTO)}
        >
          Ver en Empresas
        </Button>
      </CardFooter>
    </Card>
  );
}
