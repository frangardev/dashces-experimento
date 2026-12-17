"use client";

import { useState, type ReactNode } from "react";
import { Plus, TriangleAlert } from "lucide-react";
import { Button, Card, EmptyState, PageHeader, useToast } from "@dashces/ui";
import { HOY } from "@/lib/datos";
import { reintentarCarga, restablecerDatos, useCrm, type DatosCrm } from "@/lib/estado";
import { completarTarea, oportunidadesSinPaso, reabrirTarea, tituloConVerbo } from "@/lib/crm";
import { fechaLarga } from "@/lib/fechas";
import { plural } from "@/lib/formato";
import type { Empresa, Tarea } from "@/lib/tipos";
import { usePanelNuevo } from "@/components/PanelNuevo";
import { BloqueTareas } from "@/components/hoy/BloqueTareas";
import { CompletarTarea } from "@/components/hoy/CompletarTarea";
import { PosponerTarea } from "@/components/hoy/PosponerTarea";
import { OportunidadesSinPaso } from "@/components/hoy/OportunidadesSinPaso";
import { EmpresasPorInvestigar } from "@/components/hoy/EmpresasPorInvestigar";
import { AgregarContacto } from "@/components/hoy/AgregarContacto";

const FECHA = fechaLarga(HOY);

export function PaginaHoy() {
  const { estado } = useCrm();
  const { abrir } = usePanelNuevo();

  const nuevaTarea = (
    <Button icon={Plus} onClick={() => abrir("tarea")} disabled={estado.estado !== "listo"}>
      Nueva tarea
    </Button>
  );

  if (estado.estado === "cargando") {
    return (
      <>
        <PageHeader title="Hoy" description={FECHA} actions={nuevaTarea} />
        <Card as="div" aria-busy="true">
          <p role="status" className="px-5 py-10 text-center text-body text-text-muted">
            Cargando tus tareas…
          </p>
        </Card>
      </>
    );
  }

  if (estado.estado === "error") {
    return (
      <>
        <PageHeader title="Hoy" description={FECHA} />
        <Card as="div">
          <div role="alert">
            <EmptyState
              icon={TriangleAlert}
              title="No se pudieron cargar tus datos"
              description="Los datos guardados en este navegador no se pudieron leer. Vuelve a intentarlo; si sigue fallando, restablece los datos originales (se pierden los cambios que hiciste aquí)."
              action={
                <span className="flex flex-wrap justify-center gap-2">
                  <Button variant="secondary" onClick={restablecerDatos}>
                    Restablecer datos
                  </Button>
                  <Button onClick={reintentarCarga}>Reintentar</Button>
                </span>
              }
            />
          </div>
        </Card>
      </>
    );
  }

  return <ContenidoHoy datos={estado.datos} accion={nuevaTarea} />;
}

function ContenidoHoy({ datos, accion }: { datos: DatosCrm; accion: ReactNode }) {
  const { actualizar, restaurar } = useCrm();
  const { toast } = useToast();
  const [completando, setCompletando] = useState<Tarea | null>(null);
  const [posponiendo, setPosponiendo] = useState<Tarea | null>(null);
  const [contactoPara, setContactoPara] = useState<Empresa | null>(null);

  const pendientes = datos.tareas.filter((t) => t.estado === "Pendiente");
  const paraHoy = pendientes.filter((t) => t.vencimiento === HOY).length;
  const vencidas = pendientes.filter((t) => t.vencimiento < HOY).length;
  const sinPaso = oportunidadesSinPaso(datos);

  const resumen = [
    `${plural(paraHoy, "tarea")} para hoy`,
    vencidas > 0 ? plural(vencidas, "vencida") : null,
    sinPaso.length > 0
      ? `${plural(sinPaso.length, "oportunidad", "oportunidades")} sin próximo paso`
      : null,
  ]
    .filter(Boolean)
    .join(" · ");

  const completar = (t: Tarea) => {
    const previo = datos;
    actualizar((d) => completarTarea(d, t.id));
    toast({
      title: "Tarea completada",
      description: tituloConVerbo(t.titulo),
      tone: "success",
      action: {
        label: "Deshacer",
        onClick: () => {
          setCompletando(null);
          restaurar(previo);
        },
      },
    });
    setCompletando(t);
  };

  const reabrir = (t: Tarea) => {
    const previo = datos;
    actualizar((d) => reabrirTarea(d, t.id));
    toast({
      title: "Tarea reabierta",
      description: tituloConVerbo(t.titulo),
      action: { label: "Deshacer", onClick: () => restaurar(previo) },
    });
  };

  return (
    <>
      <PageHeader title="Hoy" description={`${FECHA} · ${resumen}`} actions={accion} />
      <BloqueTareas
        datos={datos}
        sinPaso={sinPaso.length}
        onCompletar={completar}
        onReabrir={reabrir}
        onPosponer={setPosponiendo}
      />
      <OportunidadesSinPaso datos={datos} oportunidades={sinPaso} />
      <EmpresasPorInvestigar datos={datos} onAgregarContacto={setContactoPara} />

      <CompletarTarea tarea={completando} onCerrar={() => setCompletando(null)} />
      <PosponerTarea tarea={posponiendo} onCerrar={() => setPosponiendo(null)} />
      <AgregarContacto empresa={contactoPara} onCerrar={() => setContactoPara(null)} />
    </>
  );
}
