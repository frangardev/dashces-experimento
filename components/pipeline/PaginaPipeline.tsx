"use client";

import { useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Button,
  Card,
  EmptyState,
  FilterTabs,
  PageHeader,
  SearchInput,
  Select,
  StatCard,
  formatAmount,
  useToast,
} from "@dashces/ui";
import { Building, CloudOff, Columns3, Plus, RotateCcw, SearchX } from "lucide-react";
import { DrawerGanada, DrawerPerdida } from "@/components/pipeline/DrawersCierre";
import { TablaCerradas } from "@/components/pipeline/TablaCerradas";
import { Tablero } from "@/components/pipeline/Tablero";
import { usePanelNuevo } from "@/components/panel/PanelNuevo";
import { config } from "@/lib/datos";
import { diaMes } from "@/lib/fechas";
import { plural } from "@/lib/hoy";
import {
  FILTROS_VACIOS,
  RANGOS_VALOR,
  esEtapaAbierta,
  esMotivoPerdida,
  filtrarTarjetas,
  tarjetasPipeline,
  totales,
  type FiltrosPipeline,
  type TarjetaPipeline,
} from "@/lib/pipeline";
import { hrefOportunidad } from "@/lib/rutas";
import { useCrm } from "@/lib/store";
import type { EtapaAbierta, MotivoPerdida } from "@/lib/tipos";

type Vista = "abiertas" | "Ganada" | "Perdida";

const DESCRIPCION = "Tus oportunidades abiertas por etapa. Arrastra una tarjeta para avanzarla o cerrarla.";

export function PaginaPipeline() {
  const { carga, error, datos, hoy, reintentar, restablecer, moverEtapa, ganarOportunidad, perderOportunidad, restaurarOportunidad } =
    useCrm();
  const { abrir } = usePanelNuevo();
  const { toast } = useToast();
  const router = useRouter();
  const ruta = usePathname();
  const params = useSearchParams();

  // Vista, etapa resaltada y motivo viven en la URL: Métricas enlaza a ellos.
  const paramEtapa = params.get("etapa");
  const vista: Vista = paramEtapa === "Ganada" || paramEtapa === "Perdida" ? paramEtapa : "abiertas";
  const etapaResaltada: EtapaAbierta | null = esEtapaAbierta(paramEtapa) ? paramEtapa : null;
  const paramMotivo = params.get("motivo");
  const motivo: MotivoPerdida | "" = esMotivoPerdida(paramMotivo) ? paramMotivo : "";

  const [filtros, setFiltros] = useState<FiltrosPipeline>(() => {
    const fuente = params.get("fuente");
    return { ...FILTROS_VACIOS, fuente: fuente && (config.fuentes as string[]).includes(fuente) ? fuente : "" };
  });
  const [porGanar, setPorGanar] = useState<TarjetaPipeline | null>(null);
  const [porPerder, setPorPerder] = useState<TarjetaPipeline | null>(null);

  const todas = useMemo(() => tarjetasPipeline(datos, hoy), [datos, hoy]);
  const filtradas = useMemo(() => filtrarTarjetas(todas, filtros), [todas, filtros]);
  const abiertas = filtradas.filter((t) => t.oportunidad.estado === "Abierta");
  const ganadas = filtradas.filter((t) => t.oportunidad.estado === "Ganada");
  const perdidas = filtradas.filter((t) => t.oportunidad.estado === "Perdida");
  const perdidasPorMotivo = motivo ? perdidas.filter((t) => t.oportunidad.motivoPerdida === motivo) : perdidas;
  const totalAbiertas = todas.filter((t) => t.oportunidad.estado === "Abierta").length;
  const suma = totales(abiertas);

  const responsables = useMemo(
    () => [...new Set(datos.oportunidades.map((o) => o.responsable))].sort((a, b) => a.localeCompare(b, "es")),
    [datos.oportunidades],
  );

  const hayFiltros = Object.values(filtros).some(Boolean);

  const fijarParams = (cambios: Record<string, string | null>) => {
    const siguiente = new URLSearchParams(params.toString());
    for (const [clave, valor] of Object.entries(cambios)) {
      if (valor) siguiente.set(clave, valor);
      else siguiente.delete(clave);
    }
    const query = siguiente.toString();
    router.replace(query ? `${ruta}?${query}` : ruta, { scroll: false });
  };

  const quitarFiltros = () => {
    setFiltros(FILTROS_VACIOS);
    fijarParams({ fuente: null, motivo: null });
  };

  const nuevaOportunidad = () => abrir("oportunidad");
  const abrirDetalle = (t: TarjetaPipeline) => router.push(hrefOportunidad(t.oportunidad.id));

  const copia = (t: TarjetaPipeline) => ({ oportunidad: t.oportunidad, empresa: t.empresa });

  const mover = (t: TarjetaPipeline, etapa: EtapaAbierta) => {
    const previo = copia(t);
    moverEtapa(t.oportunidad.id, etapa);
    toast({
      title: `${t.nombreEmpresa} pasó a ${etapa}`,
      description: `Probabilidad: ${config.probabilidadPorEtapa[etapa]}%`,
      action: { label: "Deshacer", onClick: () => restaurarOportunidad(previo) },
    });
  };

  const confirmarGanada = (t: TarjetaPipeline, valor: number, fechaEntrega: string | null) => {
    const previo = copia(t);
    const proyecto = ganarOportunidad(t.oportunidad.id, { valor, proyecto: fechaEntrega ? { fechaEntrega } : null });
    setPorGanar(null);
    toast({
      title: `Ganaste ${t.nombreEmpresa}`,
      description: `${formatAmount(valor)}${proyecto ? ` · Proyecto en Arranque, entrega ${diaMes(proyecto.fechaEntrega)}` : ""}`,
      tone: "success",
      action: { label: "Deshacer", onClick: () => restaurarOportunidad({ ...previo, proyectoId: proyecto?.id }) },
    });
  };

  const confirmarPerdida = (t: TarjetaPipeline, motivoPerdida: MotivoPerdida) => {
    const previo = copia(t);
    perderOportunidad(t.oportunidad.id, motivoPerdida);
    setPorPerder(null);
    toast({
      title: `${t.nombreEmpresa} quedó como Perdida`,
      description: motivoPerdida,
      action: { label: "Deshacer", onClick: () => restaurarOportunidad(previo) },
    });
  };

  const accionNueva = (
    <Button icon={Plus} onClick={nuevaOportunidad} disabled={carga !== "listo"}>
      Nueva oportunidad
    </Button>
  );

  if (carga === "error") {
    return (
      <>
        <PageHeader title="Pipeline" description={DESCRIPCION} />
        <Card>
          <EmptyState
            icon={CloudOff}
            title="No se pudo cargar tu pipeline"
            description={`${error ?? "Ocurrió un error al leer los datos."} Intenta de nuevo; si sigue fallando, restablece los datos de ejemplo (perderás los cambios hechos en este navegador).`}
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Button icon={RotateCcw} onClick={reintentar}>
                  Reintentar
                </Button>
                <Button variant="secondary" onClick={restablecer}>
                  Restablecer datos
                </Button>
              </div>
            }
          />
        </Card>
      </>
    );
  }

  if (carga === "cargando") {
    return (
      <>
        <PageHeader title="Pipeline" description={DESCRIPCION} actions={accionNueva} />
        <Esqueleto />
      </>
    );
  }

  const tabs: { value: Vista; label: string; count: number }[] = [
    { value: "abiertas", label: "Abiertas", count: abiertas.length },
    { value: "Ganada", label: "Ganadas", count: ganadas.length },
    { value: "Perdida", label: "Perdidas", count: perdidas.length },
  ];

  const vacioFiltros = (
    <EmptyState
      size="compact"
      icon={SearchX}
      title="Ninguna oportunidad coincide"
      description="Prueba con otros filtros."
      action={
        <Button variant="secondary" size="sm" onClick={quitarFiltros}>
          Quitar filtros
        </Button>
      }
    />
  );

  return (
    <>
      <PageHeader title="Pipeline" description={DESCRIPCION} actions={accionNueva} />

      <section aria-label="Resumen del pipeline abierto" className="grid gap-3 sm:grid-cols-3">
        <StatCard
          label="Valor abierto"
          value={formatAmount(suma.valor)}
          subtitle={hayFiltros ? "con los filtros aplicados" : "suma de oportunidades abiertas"}
        />
        <StatCard
          label="Valor ponderado"
          value={formatAmount(Math.round(suma.ponderado))}
          subtitle="valor × probabilidad de su etapa"
          highlight
        />
        <StatCard
          label="Oportunidades abiertas"
          value={String(suma.cantidad)}
          subtitle={hayFiltros ? `de ${totalAbiertas} en total` : "en juego ahora"}
        />
      </section>

      <div className="flex flex-col gap-3">
        <div role="search" aria-label="Filtrar oportunidades" className="flex flex-wrap items-end gap-2">
          <SearchInput
            label="Buscar por empresa, contacto u oportunidad"
            placeholder="Buscar empresa, contacto u oportunidad"
            className="min-w-56 flex-1"
            value={filtros.texto}
            onValueChange={(texto) => setFiltros({ ...filtros, texto })}
          />
          <Select
            label="Servicio"
            hideLabel
            placeholder="Todos los servicios"
            options={config.servicios.map((v) => ({ value: v, label: v }))}
            value={filtros.servicio}
            onChange={(e) => setFiltros({ ...filtros, servicio: e.target.value })}
          />
          <Select
            label="Fuente"
            hideLabel
            placeholder="Todas las fuentes"
            options={config.fuentes.map((v) => ({ value: v, label: v }))}
            value={filtros.fuente}
            onChange={(e) => {
              setFiltros({ ...filtros, fuente: e.target.value });
              if (params.get("fuente")) fijarParams({ fuente: null });
            }}
          />
          <Select
            label="Responsable"
            hideLabel
            placeholder="Todos los responsables"
            options={responsables.map((v) => ({ value: v, label: v }))}
            value={filtros.responsable}
            onChange={(e) => setFiltros({ ...filtros, responsable: e.target.value })}
          />
          <Select
            label="Valor"
            hideLabel
            placeholder="Cualquier valor"
            options={RANGOS_VALOR.map((r) => ({ value: r.value, label: r.label }))}
            value={filtros.rango}
            onChange={(e) => setFiltros({ ...filtros, rango: e.target.value })}
          />
          {hayFiltros && (
            <Button variant="ghost" onClick={quitarFiltros}>
              Quitar filtros
            </Button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <FilterTabs<Vista>
            aria-label="Ver oportunidades abiertas o cerradas"
            tabs={tabs}
            value={vista}
            onValueChange={(v) => fijarParams({ etapa: v === "abiertas" ? null : v, motivo: null })}
          />
          {vista === "Perdida" && (
            <Select
              label="Motivo de pérdida"
              hideLabel
              placeholder="Todos los motivos"
              options={config.motivosPerdida.map((m) => ({ value: m, label: m }))}
              value={motivo}
              onChange={(e) => fijarParams({ motivo: e.target.value || null })}
            />
          )}
        </div>

        <p className="sr-only" role="status">
          {vista === "abiertas"
            ? `${plural(abiertas.length, "oportunidad abierta", "oportunidades abiertas")} en el tablero`
            : `${plural(vista === "Ganada" ? ganadas.length : perdidasPorMotivo.length, "oportunidad", "oportunidades")} en la tabla`}
        </p>

        {vista === "abiertas" ? (
          totalAbiertas === 0 ? (
            <Card>
              <EmptyState
                icon={Columns3}
                headingLevel={2}
                title="Tu pipeline está vacío"
                description="Abre una oportunidad cuando una empresa con contacto muestre interés. Si todavía no tienes a quién escribirle, empieza por Empresas."
                action={
                  <div className="flex flex-wrap justify-center gap-2">
                    <Button icon={Plus} onClick={nuevaOportunidad}>
                      Crear la primera oportunidad
                    </Button>
                    <Button variant="secondary" icon={Building} onClick={() => router.push("/empresas")}>
                      Ir a Empresas
                    </Button>
                  </div>
                }
              />
            </Card>
          ) : (
            <>
              {abiertas.length === 0 && <Card inset="compact">{vacioFiltros}</Card>}
              <Tablero
                tarjetas={abiertas}
                hoy={hoy}
                etapaResaltada={etapaResaltada}
                onMover={mover}
                onGanar={setPorGanar}
                onPerder={setPorPerder}
                onAbrir={abrirDetalle}
              />
            </>
          )
        ) : (
          <Card inset="compact">
            <TablaCerradas
              estado={vista}
              filas={vista === "Ganada" ? ganadas : perdidasPorMotivo}
              vacio={
                hayFiltros || motivo ? (
                  vacioFiltros
                ) : (
                  <EmptyState
                    size="compact"
                    icon={Columns3}
                    title={vista === "Ganada" ? "Aún no hay oportunidades ganadas" : "No hay oportunidades perdidas"}
                    description="Cierra oportunidades desde el tablero arrastrándolas a Ganada o Perdida."
                  />
                )
              }
            />
          </Card>
        )}
      </div>

      <DrawerGanada tarjeta={porGanar} hoy={hoy} onCerrar={() => setPorGanar(null)} onConfirmar={confirmarGanada} />
      <DrawerPerdida tarjeta={porPerder} onCerrar={() => setPorPerder(null)} onConfirmar={confirmarPerdida} />
    </>
  );
}

function Esqueleto() {
  return (
    <div aria-busy="true" className="flex flex-col gap-3">
      <p role="status" className="sr-only">
        Cargando tu pipeline…
      </p>
      <div aria-hidden="true" className="flex flex-col gap-3">
        <div className="grid gap-3 sm:grid-cols-3">
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-card bg-surface-sunken" />
          ))}
        </div>
        <div className="h-11 animate-pulse rounded-pill bg-surface-sunken" />
        <div className="flex gap-kanban-board-gap overflow-hidden">
          {config.etapas.map((etapa, i) => (
            <div
              key={etapa}
              className="flex w-kanban-board-column-width shrink-0 flex-col gap-kanban-board-column-gap rounded-(--ds-kanban-board-column-radius) bg-kanban-board-column-background p-kanban-board-column-padding"
            >
              <div className="h-10 animate-pulse rounded-row bg-surface-sunken" />
              {Array.from({ length: 3 - (i % 3) }, (_, j) => (
                <div key={j} className="h-32 animate-pulse rounded-deal-card-radius bg-surface-sunken" />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
