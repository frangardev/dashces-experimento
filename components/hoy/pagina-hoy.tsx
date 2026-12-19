"use client";

import { useMemo, useRef, useState } from "react";
import { Button, Card, CardHeader, PageHeader, useToast } from "@dashces/ui";
import { LoaderCircle, Plus } from "lucide-react";
import { HOY } from "@/lib/datos";
import { nuevoId, useCrm } from "@/lib/estado";
import {
  agregarContacto,
  completarTarea,
  crearTarea,
  posponerTarea,
  quitarActividad,
  quitarTarea,
  reabrirTarea,
  registrarActividad,
} from "@/lib/acciones";
import {
  agruparTareas,
  empresasPorInvestigar,
  oportunidadesSinProximoPaso,
  tareaPendienteDe,
  tituloTarea,
  type OportunidadSinPaso,
} from "@/lib/consultas";
import { fechaCorta, fechaLarga } from "@/lib/fechas";
import { plural } from "@/lib/formato";
import type { Empresa, Tarea } from "@/lib/tipos";
import { usePanelNuevo } from "@/components/panel-nuevo";
import { BloqueTareas } from "@/components/hoy/bloque-tareas";
import { BloqueOportunidades } from "@/components/hoy/bloque-oportunidades";
import { BloqueEmpresas } from "@/components/hoy/bloque-empresas";
import { PanelCompletar, type ResultadoCompletar } from "@/components/hoy/panel-completar";
import { PanelPosponer } from "@/components/hoy/panel-posponer";
import { PanelContacto, type DatosContacto } from "@/components/hoy/panel-contacto";

export function PaginaHoy() {
  const { estado, datos, actualizar, reintentar, restablecer } = useCrm();
  const { toast } = useToast();
  const { abrir } = usePanelNuevo();

  const [completando, setCompletando] = useState<Tarea | null>(null);
  const completandoRef = useRef<Tarea | null>(null);
  const [posponiendo, setPosponiendo] = useState<Tarea | null>(null);
  const [empresaContacto, setEmpresaContacto] = useState<Empresa | null>(null);

  const grupos = useMemo(() => agruparTareas(datos.tareas, HOY), [datos.tareas]);
  const sinPaso = useMemo(() => oportunidadesSinProximoPaso(datos, HOY), [datos]);
  const porInvestigar = useMemo(() => empresasPorInvestigar(datos), [datos]);
  const totalSinContacto = datos.empresas.filter((e) => e.estado === "Identificada").length;

  const nuevaTarea = (
    <Button icon={Plus} onClick={() => abrir("tarea")}>
      Nueva tarea
    </Button>
  );

  if (estado === "cargando") {
    return (
      <>
        <PageHeader title="Hoy" description={fechaLarga(HOY)} />
        <Card as="div" aria-busy="true">
          <p role="status" className="flex items-center gap-3 px-5 py-10 text-label text-text-muted">
            <LoaderCircle
              aria-hidden
              strokeWidth={1.5}
              className="size-icon animate-spin motion-reduce:animate-none"
            />
            Cargando tus tareas y oportunidades…
          </p>
        </Card>
      </>
    );
  }

  if (estado === "error") {
    return (
      <>
        <PageHeader title="Hoy" description={fechaLarga(HOY)} />
        <Card role="alert">
          <CardHeader variant="title" title="No pudimos cargar tus datos" />
          <div className="flex flex-col gap-4 px-5 pb-5">
            <p className="text-label text-text-muted">
              Los datos guardados en este navegador no se pudieron leer. Vuelve a intentarlo o
              restablece los datos de ejemplo; esto borra los cambios que hayas hecho.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button onClick={reintentar}>Reintentar</Button>
              <Button variant="secondary" onClick={restablecer}>
                Restablecer datos
              </Button>
            </div>
          </div>
        </Card>
      </>
    );
  }

  const resumen = [
    plural(grupos.hoy.length, "tarea para hoy", "tareas para hoy"),
    plural(grupos.vencidas.length, "vencida", "vencidas"),
    plural(sinPaso.length, "oportunidad sin próximo paso", "oportunidades sin próximo paso"),
  ].join(" · ");

  function completar(tarea: Tarea) {
    actualizar((d) => completarTarea(d, tarea.id, HOY));
    completandoRef.current = tarea;
    setCompletando(tarea);
  }

  function terminarCompletar(resultado: ResultadoCompletar) {
    const tarea = completandoRef.current;
    if (!tarea) return;
    completandoRef.current = null;
    setCompletando(null);

    const idActividad = resultado.actividad ? nuevoId("act") : null;
    const idSiguiente = resultado.siguiente ? nuevoId("tar") : null;

    actualizar((d) => {
      let x = d;
      if (resultado.actividad && idActividad) {
        const opp = x.oportunidades.find((o) => o.id === tarea.oportunidadId);
        const contacto = opp?.contactoId ?? x.contactos.find((c) => c.empresaId === tarea.empresaId)?.id ?? "";
        x = registrarActividad(x, {
          id: idActividad,
          tipo: resultado.actividad.tipo,
          fecha: HOY,
          resumen: resultado.actividad.resumen,
          oportunidadId: tarea.oportunidadId ?? "",
          empresaId: tarea.empresaId,
          contactoId: contacto,
        });
      }
      if (resultado.siguiente && idSiguiente) {
        x = crearTarea(x, {
          id: idSiguiente,
          titulo: resultado.siguiente.titulo,
          tipo: resultado.siguiente.tipo,
          vencimiento: resultado.siguiente.vencimiento,
          hora: null,
          prioridad: tarea.prioridad,
          estado: "Pendiente",
          completadaEl: null,
          oportunidadId: tarea.oportunidadId,
          empresaId: tarea.empresaId,
        });
      }
      return x;
    });

    const extras = [
      idActividad ? "Actividad registrada" : null,
      resultado.siguiente
        ? `Siguiente: ${resultado.siguiente.titulo} · ${fechaCorta(resultado.siguiente.vencimiento)}`
        : null,
    ].filter(Boolean);

    toast({
      title: "Tarea completada",
      description: extras.length > 0 ? extras.join(" · ") : tituloTarea(tarea),
      tone: "success",
      action: {
        label: "Deshacer",
        onClick: () =>
          actualizar((d) => {
            let x = reabrirTarea(d, tarea.id);
            if (idActividad) x = quitarActividad(x, idActividad);
            if (idSiguiente) x = quitarTarea(x, idSiguiente);
            return x;
          }),
      },
    });
  }

  function reabrir(tarea: Tarea) {
    actualizar((d) => reabrirTarea(d, tarea.id));
    toast({ title: "Tarea reabierta", description: tituloTarea(tarea) });
  }

  function posponer(tarea: Tarea, fecha: string) {
    const anterior = tarea.vencimiento;
    actualizar((d) => posponerTarea(d, tarea.id, fecha));
    setPosponiendo(null);
    toast({
      title: "Tarea pospuesta",
      description: `${tituloTarea(tarea)} · ${fechaCorta(fecha)}`,
      action: { label: "Deshacer", onClick: () => actualizar((d) => posponerTarea(d, tarea.id, anterior)) },
    });
  }

  function agendar(fila: OportunidadSinPaso) {
    const nombre = fila.empresa?.nombre ?? fila.oportunidad.nombre;
    abrir("tarea", {
      empresaId: fila.oportunidad.empresaId,
      oportunidadId: fila.oportunidad.id,
      titulo: `Dar seguimiento a ${nombre}`,
    });
  }

  function guardarContacto(empresa: Empresa, contacto: DatosContacto) {
    const pendiente = tareaPendienteDe(datos, empresa.id, "buscar contacto");
    const cerroTarea = pendiente !== undefined;
    const idContacto = nuevoId("con");
    actualizar((d) => {
      const x = agregarContacto(d, { id: idContacto, empresaId: empresa.id, ...contacto });
      return pendiente ? completarTarea(x, pendiente.id, HOY) : x;
    });
    setEmpresaContacto(null);
    toast({
      title: "Contacto agregado",
      description: `${contacto.nombre} · ${empresa.nombre} pasó a Con contacto${
        cerroTarea ? " y su tarea Buscar contacto quedó hecha" : ""
      }.`,
      tone: "success",
    });
  }

  function crearTareaBuscar(empresa: Empresa) {
    const id = nuevoId("tar");
    const titulo = `Buscar contacto en ${empresa.nombre}`;
    actualizar((d) =>
      crearTarea(d, {
        id,
        titulo,
        tipo: "buscar contacto",
        vencimiento: HOY,
        hora: null,
        prioridad: "Media",
        estado: "Pendiente",
        completadaEl: null,
        oportunidadId: null,
        empresaId: empresa.id,
      }),
    );
    toast({
      title: "Tarea creada",
      description: `${titulo} · Hoy`,
      tone: "success",
      action: { label: "Deshacer", onClick: () => actualizar((d) => quitarTarea(d, id)) },
    });
  }

  return (
    <>
      <PageHeader title="Hoy" description={`${fechaLarga(HOY)} · ${resumen}`} actions={nuevaTarea} />

      <BloqueTareas
        datos={datos}
        grupos={grupos}
        hoy={HOY}
        alCompletar={completar}
        alReabrir={reabrir}
        alPosponer={setPosponiendo}
      />

      <BloqueOportunidades filas={sinPaso} alAgendar={agendar} />

      <BloqueEmpresas
        datos={datos}
        empresas={porInvestigar}
        totalSinContacto={totalSinContacto}
        hoy={HOY}
        alAgregarContacto={setEmpresaContacto}
        alCrearTareaBuscar={crearTareaBuscar}
      />

      <PanelCompletar tarea={completando} datos={datos} hoy={HOY} alTerminar={terminarCompletar} />
      <PanelPosponer
        tarea={posponiendo}
        hoy={HOY}
        alCerrar={() => setPosponiendo(null)}
        alPosponer={posponer}
      />
      <PanelContacto
        empresa={empresaContacto}
        alCerrar={() => setEmpresaContacto(null)}
        alGuardar={guardarContacto}
      />
    </>
  );
}
