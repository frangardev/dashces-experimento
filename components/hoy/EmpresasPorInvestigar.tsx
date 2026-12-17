"use client";

import { Building2, ListPlus, UserPlus } from "lucide-react";
import {
  Avatar,
  Button,
  Card,
  CardFooter,
  CardHeader,
  EmptyState,
  RecordTable,
  useToast,
  type RecordTableColumn,
} from "@dashces/ui";
import { HOY } from "@/lib/datos";
import { useCrm, type DatosCrm } from "@/lib/estado";
import { crearTarea, empresasSinContacto } from "@/lib/crm";
import { haceDias, vencimientoRelativo } from "@/lib/fechas";
import type { Empresa } from "@/lib/tipos";
import { EnlaceAccion } from "@/components/Enlace";
import { usePanelNuevo } from "@/components/PanelNuevo";

const CUANTAS = 5;

interface Props {
  datos: DatosCrm;
  onAgregarContacto: (empresa: Empresa) => void;
}

export function EmpresasPorInvestigar({ datos, onAgregarContacto }: Props) {
  const { actualizar, restaurar } = useCrm();
  const { toast } = useToast();
  const { abrir } = usePanelNuevo();
  const todas = empresasSinContacto(datos);
  const empresas = todas.slice(0, CUANTAS);

  const tareaBuscar = (empresaId: string) =>
    datos.tareas.find((t) => t.empresaId === empresaId && t.tipo === "buscar contacto" && t.estado === "Pendiente");

  const crearTareaBuscar = (e: Empresa) => {
    const previo = datos;
    const titulo = `Buscar contacto en ${e.nombre}`;
    actualizar((d) =>
      crearTarea(d, {
        titulo,
        tipo: "buscar contacto",
        vencimiento: HOY,
        hora: null,
        prioridad: "Media",
        empresaId: e.id,
        oportunidadId: null,
      }),
    );
    toast({
      title: "Tarea creada",
      description: `${titulo} · Hoy`,
      tone: "success",
      action: { label: "Deshacer", onClick: () => restaurar(previo) },
    });
  };

  const columnas: RecordTableColumn<Empresa>[] = [
    {
      id: "empresa",
      header: "Empresa",
      rowHeader: true,
      cell: (e) => (
        <span className="flex items-center gap-3">
          <Avatar name={e.nombre} decorative />
          <span className="flex min-w-0 flex-col">
            <span className="text-body-strong">{e.nombre}</span>
            <span className="text-caption text-text-muted">{e.sitioWeb || "Sin sitio web"}</span>
          </span>
        </span>
      ),
    },
    {
      id: "industria",
      header: "Industria",
      cell: (e) => (
        <span className="flex flex-col">
          {e.industria || "—"}
          <span className="text-caption text-text-muted">{e.pais}</span>
        </span>
      ),
    },
    {
      id: "senal",
      header: "Señal de compra",
      cell: (e) => <span className={e.senalDeCompra ? undefined : "text-text-muted"}>{e.senalDeCompra ?? "—"}</span>,
    },
    { id: "alta", header: "Alta", cell: (e) => <span className="text-text-muted">{haceDias(e.fechaAlta, HOY)}</span> },
    {
      id: "acciones",
      header: "Acciones",
      hideHeader: true,
      align: "end",
      cell: (e) => {
        const pendiente = tareaBuscar(e.id);
        return (
          <span className="flex items-center justify-end gap-2">
            <Button
              variant="secondary"
              size="sm"
              icon={UserPlus}
              onClick={() => onAgregarContacto(e)}
              aria-label={`Agregar contacto a ${e.nombre}`}
            >
              Agregar contacto
            </Button>
            {pendiente ? (
              <span className="px-3 text-caption text-text-muted">
                Buscar contacto · {vencimientoRelativo(pendiente.vencimiento, HOY)}
              </span>
            ) : (
              <Button
                variant="ghost"
                size="sm"
                icon={ListPlus}
                onClick={() => crearTareaBuscar(e)}
                aria-label={`Crear tarea: Buscar contacto en ${e.nombre}`}
              >
                Crear tarea “Buscar contacto”
              </Button>
            )}
          </span>
        );
      },
    },
  ];

  return (
    <Card>
      <CardHeader
        variant="title"
        title="Empresas por investigar"
        meta={todas.length > 0 ? `${todas.length} sin contacto` : undefined}
      />
      <RecordTable
        caption="Empresas identificadas más recientes, sin contacto"
        columns={columnas}
        rows={empresas}
        getRowId={(e) => e.id}
        getRowLabel={(e) => e.nombre}
        empty={
          <EmptyState
            size="compact"
            icon={Building2}
            title="No hay empresas por investigar"
            description="Todas las empresas identificadas ya tienen contacto."
            action={
              <Button variant="secondary" onClick={() => abrir("empresa")}>
                Agregar empresa
              </Button>
            }
          />
        }
      />
      <CardFooter>
        <span>
          {todas.length > 0 ? `Mostrando ${empresas.length} de ${todas.length}, de la más reciente a la más antigua` : "Sin empresas pendientes"}
        </span>
        <EnlaceAccion href="/empresas?estado=sin-contacto">Ver empresas sin contacto</EnlaceAccion>
      </CardFooter>
    </Card>
  );
}
