"use client";

import { useState, type ReactNode } from "react";
import { Plus } from "lucide-react";
import { Button, Card, PageHeader, useToast } from "@dashces/ui";
import { usePanelNuevo } from "@/components/nuevo/PanelNuevo";
import {
  HOY,
  completarTarea,
  crearTarea,
  eliminarActividad,
  eliminarTarea,
  empresasPorInvestigar,
  oportunidadesSinProximoPaso,
  posponerTarea,
  reabrirTarea,
  siguientePasoSugerido,
  tituloConVerbo,
  type OportunidadSinPaso,
} from "@/lib/crm";
import { reintentarCarga, restablecerDatos, useCRM, type DatosCRM } from "@/lib/estado";
import { fechaCorta, fechaLarga, plural } from "@/lib/formato";
import type { EtapaAbierta, Empresa, Tarea } from "@/lib/tipos";
import { PanelCompletar, type ResultadoCompletar } from "./PanelCompletar";
import { PanelPosponer } from "./PanelPosponer";
import { TarjetaEmpresas } from "./TarjetaEmpresas";
import { TarjetaOportunidades } from "./TarjetaOportunidades";
import { TarjetaTareas } from "./TarjetaTareas";

const FECHA = fechaLarga(HOY);

export function PaginaHoy() {
  const crm = useCRM();
  const { abrir } = usePanelNuevo();
  const accion = (
    <Button icon={Plus} onClick={() => abrir("tarea")} disabled={crm.estado !== "listo"}>
      Nueva tarea
    </Button>
  );

  if (crm.estado === "cargando") {
    return (
      <>
        <PageHeader title="Hoy" description={FECHA} actions={accion} />
        <Card as="div" aria-busy="true">
          <p role="status" className="px-card-inset-default py-10 text-label text-text-muted">
            Cargando tus tareas y oportunidades…
          </p>
        </Card>
      </>
    );
  }

  if (crm.estado === "error") {
    return (
      <>
        <PageHeader title="Hoy" description={FECHA} actions={accion} />
        <Card as="div" role="alert">
          <div className="flex flex-col items-start gap-4 px-card-inset-default py-10">
            <div className="flex flex-col gap-1">
              <h2 className="text-body-strong text-text">No se pudieron cargar tus datos</h2>
              <p className="text-label text-text-muted">
                {crm.mensaje} Intenta de nuevo o restablece los datos de ejemplo; los cambios guardados en este
                navegador se perderán.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button onClick={reintentarCarga}>Reintentar</Button>
              <Button variant="secondary" onClick={restablecerDatos}>
                Restablecer datos
              </Button>
            </div>
          </div>
        </Card>
      </>
    );
  }

  return <Contenido datos={crm.datos} accion={accion} />;
}

function Contenido({ datos, accion }: { datos: DatosCRM; accion: ReactNode }) {
  const { abrir } = usePanelNuevo();
  const { toast } = useToast();
  const [completando, setCompletando] = useState<Tarea | null>(null);
  const [posponiendo, setPosponiendo] = useState<Tarea | null>(null);

  const sinPaso = oportunidadesSinProximoPaso(datos, HOY);
  const porInvestigar = empresasPorInvestigar(datos);
  const totalSinContacto = datos.empresas.filter((e) => e.estado === "Identificada").length;

  const pendientes = datos.tareas.filter((t) => t.estado === "Pendiente");
  const paraHoy = pendientes.filter((t) => t.vencimiento === HOY).length;
  const vencidas = pendientes.filter((t) => t.vencimiento < HOY).length;
  const resumen = [
    paraHoy ? `${plural(paraHoy, "tarea", "tareas")} para hoy` : "Sin tareas para hoy",
    vencidas ? plural(vencidas, "vencida", "vencidas") : null,
    sinPaso.length ? `${plural(sinPaso.length, "oportunidad", "oportunidades")} sin próximo paso` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  function alCompletar(tarea: Tarea) {
    completarTarea(tarea.id);
    setCompletando(tarea);
  }

  function alCerrarCompletar({ actividadId, tareaId }: ResultadoCompletar) {
    const tarea = completando;
    setCompletando(null);
    if (!tarea) return;
    const extras = [actividadId && "actividad registrada", tareaId && "siguiente tarea creada"].filter(Boolean);
    toast({
      title: "Tarea completada",
      description: [tituloConVerbo(tarea.titulo), ...extras].join(" · "),
      tone: "success",
      action: {
        label: "Deshacer",
        onClick: () => {
          reabrirTarea(tarea.id);
          if (actividadId) eliminarActividad(actividadId);
          if (tareaId) eliminarTarea(tareaId);
        },
      },
    });
  }

  function alReabrir(tarea: Tarea) {
    reabrirTarea(tarea.id);
    toast({ title: "Tarea pendiente de nuevo", description: tituloConVerbo(tarea.titulo) });
  }

  function alPosponer(tarea: Tarea, fecha: string) {
    const anterior = tarea.vencimiento;
    posponerTarea(tarea.id, fecha);
    setPosponiendo(null);
    toast({
      title: "Tarea pospuesta",
      description: `${tituloConVerbo(tarea.titulo)} · ${fechaCorta(fecha)}`,
      tone: "success",
      action: { label: "Deshacer", onClick: () => posponerTarea(tarea.id, anterior) },
    });
  }

  function alAgendar({ oportunidad, empresa }: OportunidadSinPaso) {
    abrir("tarea", {
      empresaId: oportunidad.empresaId,
      oportunidadId: oportunidad.id,
      ...siguientePasoSugerido(oportunidad.etapa as EtapaAbierta, empresa?.nombre ?? oportunidad.nombre),
    });
  }

  function alCrearTareaBuscar(empresa: Empresa) {
    const titulo = `Buscar contacto en ${empresa.nombre}`;
    const id = crearTarea({
      titulo,
      tipo: "buscar contacto",
      vencimiento: HOY,
      hora: null,
      prioridad: "Media",
      empresaId: empresa.id,
      oportunidadId: null,
    });
    toast({
      title: "Tarea creada",
      description: `${titulo} · Hoy`,
      tone: "success",
      action: { label: "Deshacer", onClick: () => eliminarTarea(id) },
    });
  }

  return (
    <>
      <PageHeader title="Hoy" description={`${FECHA} · ${resumen}`} actions={accion} />
      <TarjetaTareas
        datos={datos}
        sinProximoPaso={sinPaso.length}
        onCompletar={alCompletar}
        onReabrir={alReabrir}
        onPosponer={setPosponiendo}
      />
      <TarjetaOportunidades filas={sinPaso} onAgendar={alAgendar} />
      <TarjetaEmpresas
        empresas={porInvestigar}
        totalSinContacto={totalSinContacto}
        tareas={datos.tareas}
        onAgregarContacto={(empresa) => abrir("contacto", { empresaId: empresa.id })}
        onCrearTarea={alCrearTareaBuscar}
      />
      <PanelCompletar tarea={completando} datos={datos} onCerrar={alCerrarCompletar} />
      <PanelPosponer tarea={posponiendo} onCerrar={() => setPosponiendo(null)} onPosponer={alPosponer} />
    </>
  );
}
