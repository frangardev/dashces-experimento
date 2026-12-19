"use client";

import { Button, Card, CardFooter, CardHeader, EmptyState, RecordTable } from "@dashces/ui";
import { Search, UserPlus } from "lucide-react";
import type { DatosCrm } from "@/lib/estado";
import { rutaEmpresa, tareaPendienteDe } from "@/lib/consultas";
import { fechaRelativa } from "@/lib/fechas";
import { plural } from "@/lib/formato";
import type { Empresa } from "@/lib/tipos";
import { EnlaceAccion, EnlaceTexto } from "@/components/enlace";

interface Props {
  datos: DatosCrm;
  empresas: Empresa[];
  totalSinContacto: number;
  hoy: string;
  alAgregarContacto: (empresa: Empresa) => void;
  alCrearTareaBuscar: (empresa: Empresa) => void;
}

export function BloqueEmpresas({
  datos,
  empresas,
  totalSinContacto,
  hoy,
  alAgregarContacto,
  alCrearTareaBuscar,
}: Props) {
  return (
    <Card>
      <CardHeader
        variant="title"
        title="Empresas por investigar"
        meta={empresas.length > 0 ? "Las más recientes sin contacto" : undefined}
      />
      <RecordTable
        caption="Empresas identificadas más recientes, sin contacto"
        rows={empresas}
        getRowId={(e) => e.id}
        getRowLabel={(e) => e.nombre}
        columns={[
          {
            id: "empresa",
            header: "Empresa",
            rowHeader: true,
            cell: (e) => (
              <span className="flex flex-col">
                <EnlaceTexto href={rutaEmpresa(e.id)}>{e.nombre}</EnlaceTexto>
                <span className="text-caption text-text-muted">{e.sitioWeb || "Sin sitio web"}</span>
              </span>
            ),
          },
          {
            id: "industria",
            header: "Industria",
            cell: (e) => e.industria || <span className="text-text-muted">—</span>,
          },
          {
            id: "alta",
            header: "Alta",
            cell: (e) => <span className="text-text-muted">{fechaRelativa(e.fechaAlta, hoy)}</span>,
          },
          {
            id: "acciones",
            header: "Acciones",
            hideHeader: true,
            align: "end",
            cell: (e) => {
              const tarea = tareaPendienteDe(datos, e.id, "buscar contacto");
              return (
                <span className="flex items-center justify-end gap-2">
                  {tarea ? (
                    <span className="px-2 text-caption text-text-muted">
                      Buscar contacto · {fechaRelativa(tarea.vencimiento, hoy)}
                    </span>
                  ) : (
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={Search}
                      onClick={() => alCrearTareaBuscar(e)}
                      aria-label={`Crear tarea Buscar contacto en ${e.nombre}`}
                    >
                      Crear tarea “Buscar contacto”
                    </Button>
                  )}
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={UserPlus}
                    onClick={() => alAgregarContacto(e)}
                    aria-label={`Agregar contacto a ${e.nombre}`}
                  >
                    Agregar contacto
                  </Button>
                </span>
              );
            },
          },
        ]}
        empty={
          <EmptyState
            size="compact"
            title="No hay empresas por investigar"
            description="Todas las empresas identificadas ya tienen contacto."
          />
        }
      />
      <CardFooter>
        <span>{plural(totalSinContacto, "empresa sin contacto", "empresas sin contacto")}</span>
        <EnlaceAccion href="/empresas?estado=sin-contacto">Ver empresas sin contacto</EnlaceAccion>
      </CardFooter>
    </Card>
  );
}
