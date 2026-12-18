"use client";

// Página Empresas: todas las empresas que podrían necesitar tus servicios, aunque
// todavía no tengas a quién escribirle. Filtros por estado, búsqueda, acciones por
// fila y en lote, y el detalle de cada empresa en un panel lateral.

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState, type ReactNode } from "react";
import {
  ArrowUpRight,
  Ban,
  Building2,
  Handshake,
  Plus,
  SearchX,
  TriangleAlert,
  UserPlus,
  UserSearch,
  X,
} from "lucide-react";
import {
  Avatar,
  Button,
  Card,
  CardFooter,
  Drawer,
  EmptyState,
  FilterTabs,
  IconButton,
  PageHeader,
  RecordTable,
  SearchInput,
  Select,
  SignalBadge,
  StatusLabel,
  useToast,
  type CompanyStatus,
  type RecordTableColumn,
} from "@dashces/ui";
import { config, HOY } from "@/lib/datos";
import { useCRM, type DatosCRM } from "@/lib/estado";
import {
  compararTareas,
  formatoMoneda,
  nombrePais,
  rutaOportunidad,
  TAMANOS,
  tituloConVerbo,
} from "@/lib/consultas";
import { diasEntre, fechaDiaMes, fechaLarga, plural, vencimientoRelativo } from "@/lib/fechas";
import { usePanel } from "@/components/panel-nuevo";
import type { Empresa, EstadoEmpresa, MotivoPerdida, Oportunidad, Tarea } from "@/lib/tipos";

// ─── Estados y filtros ───────────────────────────────────────────────────────

type Pestana = "todas" | "sin-contacto" | "con-contacto" | "en-proceso" | "clientes" | "descartadas";

const PESTANAS: { value: Pestana; label: string; estado?: EstadoEmpresa }[] = [
  { value: "todas", label: "Todas" },
  { value: "sin-contacto", label: "Sin contacto", estado: "Identificada" },
  { value: "con-contacto", label: "Con contacto", estado: "Con contacto" },
  { value: "en-proceso", label: "En proceso", estado: "En proceso" },
  { value: "clientes", label: "Clientes", estado: "Cliente" },
  { value: "descartadas", label: "Descartadas", estado: "Descartada" },
];

const ESTADO_DE_PESTANA = new Map(PESTANAS.map((p) => [p.value, p.estado]));

/** Valores de `?estado=` que llegan desde otras páginas. */
const PESTANA_DE_URL: Record<string, Pestana> = {
  "sin-contacto": "sin-contacto",
  identificada: "sin-contacto",
  "con-contacto": "con-contacto",
  "en-proceso": "en-proceso",
  cliente: "clientes",
  clientes: "clientes",
  descartada: "descartadas",
  descartadas: "descartadas",
};

const STATUS: Record<EstadoEmpresa, CompanyStatus> = {
  Identificada: "no-contact",
  "Con contacto": "contacted",
  "En proceso": "in-progress",
  Cliente: "client",
  Descartada: "discarded",
};

/** Texto visible de cada estado. "Identificada" se muestra como "Sin contacto". */
const ETIQUETA_ESTADO: Record<EstadoEmpresa, string> = {
  Identificada: "Sin contacto",
  "Con contacto": "Con contacto",
  "En proceso": "En proceso",
  Cliente: "Cliente",
  Descartada: "Descartada",
};

type Orden = "alta" | "actividad";

interface Filtros {
  pestana: Pestana;
  texto: string;
  industria: string;
  pais: string;
  tamano: string;
  fuente: string;
  orden: Orden;
  desde: string;
  hasta: string;
}

function filtrosIniciales(params: URLSearchParams): Filtros {
  return {
    pestana: PESTANA_DE_URL[params.get("estado") ?? ""] ?? "todas",
    texto: "",
    industria: "",
    pais: "",
    tamano: "",
    fuente: "",
    orden: "alta",
    desde: params.get("desde") ?? "",
    hasta: params.get("hasta") ?? "",
  };
}

function hayFiltros(f: Filtros): boolean {
  return Boolean(f.pestana !== "todas" || f.texto.trim() || f.industria || f.pais || f.tamano || f.fuente || f.desde || f.hasta);
}

function normalizar(texto: string): string {
  return texto.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

// ─── Fechas relativas ────────────────────────────────────────────────────────

/** "Hoy", "Ayer", "Hace 3 días", "Hace 2 semanas", "Hace 4 meses". */
function hace(iso: string): string {
  const d = diasEntre(iso, HOY);
  if (d < 0) return fechaDiaMes(iso);
  if (d === 0) return "Hoy";
  if (d === 1) return "Ayer";
  if (d < 14) return `Hace ${d} días`;
  if (d < 60) return `Hace ${Math.floor(d / 7)} semanas`;
  if (d < 365) return `Hace ${Math.floor(d / 30)} meses`;
  return "Hace más de un año";
}

/** "Vencido ayer", "Vencido hace 3 días" o el vencimiento relativo ("Hoy", "Mañana", "Lun 18"). */
function vence(t: Tarea): { texto: string; vencido: boolean } {
  const d = diasEntre(t.vencimiento, HOY);
  if (d === 1) return { texto: "Vencido ayer", vencido: true };
  if (d > 1) return { texto: `Vencido hace ${d} días`, vencido: true };
  return { texto: vencimientoRelativo(t.vencimiento, HOY, t.hora), vencido: false };
}

// ─── Datos derivados ─────────────────────────────────────────────────────────

interface Fila extends Empresa {
  contactos: number;
  abiertas: Oportunidad[];
  proximoPaso: Tarea | null;
}

function construirFilas(datos: DatosCRM): Fila[] {
  const contactos = new Map<string, number>();
  for (const c of datos.contactos) contactos.set(c.empresaId, (contactos.get(c.empresaId) ?? 0) + 1);
  const abiertas = new Map<string, Oportunidad[]>();
  for (const o of datos.oportunidades) {
    if (o.estado !== "Abierta") continue;
    abiertas.set(o.empresaId, [...(abiertas.get(o.empresaId) ?? []), o]);
  }
  const pasos = new Map<string, Tarea>();
  for (const t of datos.tareas.filter((x) => x.estado === "Pendiente").sort(compararTareas)) {
    if (!pasos.has(t.empresaId)) pasos.set(t.empresaId, t);
  }
  return datos.empresas.map((e) => ({
    ...e,
    contactos: contactos.get(e.id) ?? 0,
    abiertas: abiertas.get(e.id) ?? [],
    proximoPaso: pasos.get(e.id) ?? null,
  }));
}

/** Por qué una empresa no puede pasar a `estado` con un cambio manual; `null` si sí puede. */
function impedimento(f: Fila, estado: EstadoEmpresa): string | null {
  if (f.estado === estado) return "ya están en ese estado";
  switch (estado) {
    case "Identificada":
      if (f.contactos > 0) return "tienen contactos";
      if (f.abiertas.length) return "tienen una oportunidad abierta";
      return null;
    case "Con contacto":
      if (f.contactos === 0) return "no tienen contactos";
      if (f.abiertas.length) return "tienen una oportunidad abierta";
      return null;
    case "En proceso":
      return f.abiertas.length ? null : "no tienen una oportunidad abierta";
    default:
      return null;
  }
}

const TITULO_BUSCAR = (nombre: string) => `Buscar contacto en ${nombre}`;

function tieneBusquedaPendiente(datos: DatosCRM, empresaId: string): boolean {
  return datos.tareas.some((t) => t.empresaId === empresaId && t.tipo === "buscar contacto" && t.estado === "Pendiente");
}

// ─── Vista ───────────────────────────────────────────────────────────────────

export function VistaEmpresas() {
  const { datos, carga, reintentar, restablecer } = useCRM();
  const { abrir } = usePanel();
  const params = useSearchParams();

  const agregar = (
    <Button icon={Plus} onClick={() => abrir({ tipo: "empresa" })}>
      Agregar empresa
    </Button>
  );

  if (carga === "cargando") {
    return (
      <div role="status" aria-label="Cargando empresas" className="flex flex-col gap-4">
        <PageHeader title="Empresas" description="Cargando…" />
        <Card as="div">
          <div className="flex animate-pulse flex-col gap-3 p-4" aria-hidden>
            <div className="h-control w-1/2 rounded-pill bg-surface-sunken" />
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-control rounded-row bg-surface-sunken" />
            ))}
          </div>
        </Card>
      </div>
    );
  }

  if (carga === "error") {
    return (
      <>
        <PageHeader title="Empresas" />
        <Card>
          <EmptyState
            icon={TriangleAlert}
            title="No se pudieron cargar tus empresas"
            description="Los cambios guardados en este navegador no se pueden leer. Intenta de nuevo o vuelve a los datos de ejemplo (se pierden los cambios)."
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Button onClick={reintentar}>Reintentar</Button>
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

  if (datos.empresas.length === 0) {
    return (
      <>
        <PageHeader title="Empresas" description="0 empresas" />
        <Card>
          <EmptyState
            icon={Building2}
            headingLevel={2}
            title="Aquí guardas a quién podrías venderle"
            description="Agrega cualquier empresa que podría necesitar tus servicios, aunque todavía no tengas a quién escribirle. Con el nombre y el sitio web basta; después le buscas contacto y abres una oportunidad."
            action={
              <Button icon={Plus} onClick={() => abrir({ tipo: "empresa" })}>
                Agregar la primera empresa
              </Button>
            }
          />
        </Card>
      </>
    );
  }

  const clave = ["estado", "desde", "hasta"].map((k) => params.get(k) ?? "").join("|");
  return <Contenido key={clave} datos={datos} agregar={agregar} />;
}

type Accion = { ids: string[]; estado: EstadoEmpresa | "" };

function Contenido({ datos, agregar }: { datos: DatosCRM; agregar: ReactNode }) {
  const { crearTarea, restaurar } = useCRM();
  const { abrir } = usePanel();
  const { toast } = useToast();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const [filtros, setFiltros] = useState<Filtros>(() => filtrosIniciales(params));
  const cambiar = (cambio: Partial<Filtros>) => setFiltros((f) => ({ ...f, ...cambio }));

  // La selección se reinicia al cambiar los filtros: las acciones en lote solo
  // afectan a filas que estás viendo.
  const claveFiltros = JSON.stringify(filtros);
  const [sel, setSel] = useState<{ clave: string; ids: string[] }>({ clave: "", ids: [] });
  const seleccion = sel.clave === claveFiltros ? sel.ids : [];
  const seleccionar = (ids: string[]) => setSel({ clave: claveFiltros, ids });

  const [accion, setAccion] = useState<Accion | null>(null);
  const [accionAbierta, setAccionAbierta] = useState(false);
  const [versionAccion, setVersionAccion] = useState(0);
  const abrirAccion = (a: Accion) => {
    setAccion(a);
    setVersionAccion((v) => v + 1);
    setAccionAbierta(true);
  };

  const filas = useMemo(() => construirFilas(datos), [datos]);
  const porId = useMemo(() => new Map(filas.map((f) => [f.id, f])), [filas]);

  const opciones = useMemo(() => {
    const unicos = (valores: string[]) => [...new Set(valores.filter(Boolean))].sort((a, b) => a.localeCompare(b, "es"));
    return {
      industria: [{ value: "", label: "Todas las industrias" }, ...unicos(filas.map((f) => f.industria)).map((v) => ({ value: v, label: v }))],
      pais: [
        { value: "", label: "Todos los países" },
        ...unicos(filas.map((f) => f.pais)).map((v) => ({ value: v, label: nombrePais(v) })),
      ],
      tamano: [
        { value: "", label: "Todos los tamaños" },
        ...TAMANOS.filter((t) => filas.some((f) => f.tamano === t)).map((t) => ({ value: t, label: `${t} personas` })),
      ],
      fuente: [{ value: "", label: "Todas las fuentes" }, ...config.fuentes.map((v) => ({ value: v, label: v }))],
    };
  }, [filas]);

  // Filtros de la barra (sin la pestaña): de aquí salen los conteos de las pestañas.
  const base = useMemo(() => {
    const q = normalizar(filtros.texto.trim());
    return filas.filter(
      (f) =>
        (!q || normalizar(`${f.nombre} ${f.sitioWeb}`).includes(q)) &&
        (!filtros.industria || f.industria === filtros.industria) &&
        (!filtros.pais || f.pais === filtros.pais) &&
        (!filtros.tamano || f.tamano === filtros.tamano) &&
        (!filtros.fuente || f.fuente === filtros.fuente) &&
        (!filtros.desde || f.fechaAlta >= filtros.desde) &&
        (!filtros.hasta || f.fechaAlta <= filtros.hasta),
    );
  }, [filas, filtros]);

  const conteos = useMemo(() => {
    const c = new Map<Pestana, number>([["todas", base.length]]);
    for (const p of PESTANAS) if (p.estado) c.set(p.value, base.filter((f) => f.estado === p.estado).length);
    return c;
  }, [base]);

  const visibles = useMemo(() => {
    const estado = ESTADO_DE_PESTANA.get(filtros.pestana);
    const campo = filtros.orden === "alta" ? "fechaAlta" : "ultimaActividad";
    return base
      .filter((f) => !estado || f.estado === estado)
      .sort((a, b) => (a[campo] === b[campo] ? a.nombre.localeCompare(b.nombre, "es") : a[campo] < b[campo] ? 1 : -1));
  }, [base, filtros.pestana, filtros.orden]);

  // ── Detalle por URL (?empresa=id), para que el buscador global llegue aquí ──
  const detalleId = params.get("empresa");
  const detalle = detalleId ? porId.get(detalleId) ?? null : null;
  const irA = (empresa: string | null) => {
    const p = new URLSearchParams(params.toString());
    if (empresa) p.set("empresa", empresa);
    else p.delete("empresa");
    const q = p.toString();
    router.replace(q ? `${pathname}?${q}` : pathname, { scroll: false });
  };

  // ── Acciones ──
  const buscarContacto = (ids: string[]) => {
    const antes = datos;
    const candidatas = ids.map((id) => porId.get(id)).filter((f): f is Fila => Boolean(f));
    const descartadas = candidatas.filter((f) => f.estado === "Descartada");
    const yaTenian = candidatas.filter((f) => f.estado !== "Descartada" && tieneBusquedaPendiente(datos, f.id));
    const nuevas = candidatas.filter((f) => f.estado !== "Descartada" && !tieneBusquedaPendiente(datos, f.id));
    for (const f of nuevas) {
      crearTarea({
        titulo: TITULO_BUSCAR(f.nombre),
        tipo: "buscar contacto",
        vencimiento: HOY,
        prioridad: "Media",
        oportunidadId: null,
        empresaId: f.id,
      });
    }
    const omitidas = [
      yaTenian.length ? `${plural(yaTenian.length, "ya tenía una pendiente", "ya tenían una pendiente")}` : "",
      descartadas.length ? `${plural(descartadas.length, "está descartada", "están descartadas")}` : "",
    ].filter(Boolean);
    if (nuevas.length === 0) {
      toast({
        title: "No se creó ninguna tarea",
        description: omitidas.join(" · ") || undefined,
      });
      return;
    }
    toast({
      title:
        nuevas.length === 1
          ? `Tarea creada: ${TITULO_BUSCAR(nuevas[0].nombre)}`
          : `${nuevas.length} tareas "Buscar contacto" creadas`,
      description: ["Vencen hoy; las ves en Hoy.", ...omitidas].join(" · "),
      tone: "success",
      action: { label: "Deshacer", onClick: () => restaurar(antes) },
    });
    seleccionar([]);
  };

  const accionesDeFila = (f: Fila) => (
    <span className="flex items-center gap-1">
      <IconButton
        size="sm"
        variant="ghost"
        icon={UserPlus}
        label={`Agregar contacto a ${f.nombre}`}
        onClick={() => abrir({ tipo: "contacto", empresaId: f.id })}
      />
      <IconButton
        size="sm"
        variant="ghost"
        icon={UserSearch}
        label={`Crear tarea "Buscar contacto" para ${f.nombre}`}
        disabled={f.estado === "Descartada"}
        onClick={() => buscarContacto([f.id])}
      />
      <IconButton
        size="sm"
        variant="ghost"
        icon={Handshake}
        label={
          f.contactos === 0
            ? `Crear oportunidad con ${f.nombre} (primero agrega un contacto)`
            : `Crear oportunidad con ${f.nombre}`
        }
        disabled={f.contactos === 0}
        onClick={() => abrir({ tipo: "oportunidad", empresaId: f.id })}
      />
      <IconButton
        size="sm"
        variant="ghost"
        icon={Ban}
        label={f.estado === "Descartada" ? `${f.nombre} ya está descartada` : `Descartar ${f.nombre}`}
        disabled={f.estado === "Descartada"}
        onClick={() => abrirAccion({ ids: [f.id], estado: "Descartada" })}
      />
    </span>
  );

  const columnas: RecordTableColumn<Fila>[] = [
    {
      id: "empresa",
      header: "Empresa",
      rowHeader: true,
      cell: (f) => (
        <span className="flex items-center gap-3">
          <Avatar name={f.nombre} decorative />
          <span className="flex min-w-0 flex-col">
            <span className="text-body-strong">{f.nombre}</span>
            <span className="text-caption text-text-muted">{f.sitioWeb || "Sin sitio web"}</span>
          </span>
        </span>
      ),
    },
    { id: "industria", header: "Industria", cell: (f) => f.industria || <SinDato /> },
    { id: "tamano", header: "Tamaño", cell: (f) => f.tamano || <SinDato /> },
    { id: "pais", header: "País", cell: (f) => (f.pais ? nombrePais(f.pais) : <SinDato />) },
    { id: "fuente", header: "Fuente", cell: (f) => f.fuente },
    {
      id: "estado",
      header: "Estado",
      cell: (f) => (
        <span className="flex flex-col gap-1">
          <StatusLabel status={STATUS[f.estado]} label={ETIQUETA_ESTADO[f.estado]} />
          {f.estado === "Descartada" && f.motivoDescarte && (
            <span className="text-caption text-text-muted">{f.motivoDescarte}</span>
          )}
        </span>
      ),
    },
    {
      id: "contactos",
      header: "Contactos",
      align: "end",
      cell: (f) => <span className={f.contactos ? "tabular-nums" : "tabular-nums text-text-muted"}>{f.contactos}</span>,
    },
    {
      id: "encaja",
      header: "Por qué encaja",
      cell: (f) =>
        f.porQueEncaja ? (
          <span className="block max-w-column truncate" title={f.porQueEncaja}>
            {f.porQueEncaja}
          </span>
        ) : (
          <SinDato />
        ),
    },
    {
      id: "actividad",
      header: "Última actividad",
      cell: (f) => <span className="text-text-muted">{hace(f.ultimaActividad)}</span>,
    },
    {
      id: "paso",
      header: "Próximo paso",
      cell: (f) => {
        if (!f.proximoPaso) {
          return <span className="text-text-muted">{f.estado === "Descartada" ? "—" : "Sin próximo paso"}</span>;
        }
        const v = vence(f.proximoPaso);
        return (
          <span className="flex flex-col">
            {tituloConVerbo(f.proximoPaso.titulo)}
            <span className={v.vencido ? "text-caption text-danger" : "text-caption text-text-muted"}>{v.texto}</span>
          </span>
        );
      },
    },
    { id: "acciones", header: "Acciones de la fila", hideHeader: true, cell: accionesDeFila },
  ];

  const total = datos.empresas.length;
  const sinContacto = datos.empresas.filter((e) => e.estado === "Identificada").length;
  const filtrado = hayFiltros(filtros);
  const quitarFiltros = () =>
    setFiltros((f) => ({ ...filtrosIniciales(new URLSearchParams()), orden: f.orden }));

  return (
    <>
      <PageHeader
        title="Empresas"
        description={`${plural(total, "empresa", "empresas")} · ${sinContacto} sin contacto`}
        actions={agregar}
      />

      <Card aria-label="Lista de empresas">
        <div className="flex flex-col gap-3 px-card-inset-default pt-4 pb-3">
          <FilterTabs<Pestana>
            aria-label="Filtrar por estado"
            tabs={PESTANAS.map((p) => ({ value: p.value, label: p.label, count: conteos.get(p.value) ?? 0 }))}
            value={filtros.pestana}
            onValueChange={(pestana) => cambiar({ pestana })}
          />
          <div className="flex flex-wrap items-end gap-2">
            <SearchInput
              label="Buscar por nombre"
              placeholder="Buscar por nombre o sitio web"
              value={filtros.texto}
              onValueChange={(texto) => cambiar({ texto })}
              className="w-full md:max-w-column"
            />
            <Select
              label="Industria"
              hideLabel
              options={opciones.industria}
              value={filtros.industria}
              onChange={(e) => cambiar({ industria: e.target.value })}
            />
            <Select
              label="País"
              hideLabel
              options={opciones.pais}
              value={filtros.pais}
              onChange={(e) => cambiar({ pais: e.target.value })}
            />
            <Select
              label="Tamaño"
              hideLabel
              options={opciones.tamano}
              value={filtros.tamano}
              onChange={(e) => cambiar({ tamano: e.target.value })}
            />
            <Select
              label="Fuente"
              hideLabel
              options={opciones.fuente}
              value={filtros.fuente}
              onChange={(e) => cambiar({ fuente: e.target.value })}
            />
            <Select
              label="Ordenar por"
              hideLabel
              options={[
                { value: "alta", label: "Orden: fecha de alta" },
                { value: "actividad", label: "Orden: última actividad" },
              ]}
              value={filtros.orden}
              onChange={(e) => cambiar({ orden: e.target.value as Orden })}
            />
            {filtrado && (
              <Button variant="ghost" size="sm" icon={X} onClick={quitarFiltros}>
                Quitar filtros
              </Button>
            )}
          </div>
          {(filtros.desde || filtros.hasta) && (
            <p className="flex flex-wrap items-center gap-2 text-label text-text-muted">
              Dadas de alta
              {filtros.desde && ` desde el ${fechaDiaMes(filtros.desde)}`}
              {filtros.hasta && ` hasta el ${fechaDiaMes(filtros.hasta)}`}
              <Button variant="ghost" size="sm" icon={X} onClick={() => cambiar({ desde: "", hasta: "" })}>
                Quitar periodo
              </Button>
            </p>
          )}
        </div>

        {seleccion.length > 0 && (
          <div
            role="region"
            aria-label="Acciones en lote"
            className="mx-card-inset-default mb-3 flex flex-wrap items-center gap-2 rounded-panel bg-surface-raised p-2"
          >
            <span className="px-2 text-label-strong" aria-live="polite">
              {plural(seleccion.length, "seleccionada", "seleccionadas")}
            </span>
            <Button variant="secondary" size="sm" onClick={() => abrirAccion({ ids: seleccion, estado: "" })}>
              Cambiar estado
            </Button>
            <Button variant="secondary" size="sm" icon={UserSearch} onClick={() => buscarContacto(seleccion)}>
              Crear tareas &quot;Buscar contacto&quot;
            </Button>
            <Button variant="ghost" size="sm" onClick={() => seleccionar([])}>
              Quitar selección
            </Button>
          </div>
        )}

        <RecordTable
          caption="Empresas"
          columns={columnas}
          rows={visibles}
          getRowId={(f) => f.id}
          getRowLabel={(f) => f.nombre}
          selectable
          selectedIds={seleccion}
          onSelectionChange={seleccionar}
          rowAction={{ icon: ArrowUpRight, label: (f) => `Abrir ${f.nombre}`, onAction: (f) => irA(f.id) }}
          empty={
            <EmptyState
              size="compact"
              icon={SearchX}
              title="Ninguna empresa coincide"
              description="Prueba con otra búsqueda o quita los filtros."
              action={
                <Button variant="ghost" icon={X} onClick={quitarFiltros}>
                  Quitar filtros
                </Button>
              }
            />
          }
        />
        <CardFooter>
          <span>
            Mostrando {visibles.length} de {total}
          </span>
        </CardFooter>
      </Card>

      {detalle && (
        <DetalleEmpresa
          fila={detalle}
          datos={datos}
          onClose={() => irA(null)}
          onAgregarContacto={() => {
            irA(null);
            abrir({ tipo: "contacto", empresaId: detalle.id });
          }}
          onBuscarContacto={() => buscarContacto([detalle.id])}
          onCrearOportunidad={() => {
            irA(null);
            abrir({ tipo: "oportunidad", empresaId: detalle.id });
          }}
          onDescartar={() => {
            irA(null);
            abrirAccion({ ids: [detalle.id], estado: "Descartada" });
          }}
        />
      )}

      {accion && (
        <DrawerEstado
          key={versionAccion}
          abierto={accionAbierta}
          onAbiertoChange={setAccionAbierta}
          accion={accion}
          filas={accion.ids.map((id) => porId.get(id)).filter((f): f is Fila => Boolean(f))}
          alTerminar={() => seleccionar([])}
        />
      )}
    </>
  );
}

function SinDato() {
  return <span className="text-text-muted">—</span>;
}

// ─── Cambiar estado / Descartar ──────────────────────────────────────────────

function DrawerEstado({
  abierto,
  onAbiertoChange,
  accion,
  filas,
  alTerminar,
}: {
  abierto: boolean;
  onAbiertoChange: (abierto: boolean) => void;
  accion: Accion;
  filas: Fila[];
  alTerminar: () => void;
}) {
  const { datos, restaurar, descartarEmpresas, cambiarEstadoEmpresas } = useCRM();
  const { toast } = useToast();
  const [estado, setEstado] = useState<EstadoEmpresa | "">(accion.estado);
  const [motivo, setMotivo] = useState<MotivoPerdida | "">("");
  const [errores, setErrores] = useState<Record<string, string>>({});

  const soloDescartar = accion.estado === "Descartada" && filas.length === 1;
  const titulo = soloDescartar ? `Descartar ${filas[0]?.nombre ?? "empresa"}` : "Cambiar estado";

  const aplicables = estado ? filas.filter((f) => !impedimento(f, estado)) : filas;
  const omitidas = useMemo(() => {
    if (!estado) return [];
    const grupos = new Map<string, string[]>();
    for (const f of filas) {
      const razon = impedimento(f, estado);
      if (razon) grupos.set(razon, [...(grupos.get(razon) ?? []), f.nombre]);
    }
    return [...grupos.entries()];
  }, [filas, estado]);
  const oportunidadesAbiertas = aplicables.flatMap((f) => f.abiertas);

  const guardar = () => {
    const e: Record<string, string> = {};
    if (!estado) e.estado = "Elige el nuevo estado.";
    if (estado === "Descartada" && !motivo) e.motivo = "Elige por qué la descartas.";
    if (estado && aplicables.length === 0) e.estado = "Ninguna de las empresas elegidas puede pasar a este estado.";
    setErrores(e);
    if (Object.keys(e).length || !estado) return;

    const antes = datos;
    const ids = aplicables.map((f) => f.id);
    if (estado === "Descartada") descartarEmpresas(ids, motivo as MotivoPerdida);
    else cambiarEstadoEmpresas(ids, estado);

    const quien = ids.length === 1 ? aplicables[0].nombre : plural(ids.length, "empresa", "empresas");
    const detalle = [
      estado === "Descartada" && oportunidadesAbiertas.length
        ? `${plural(oportunidadesAbiertas.length, "oportunidad pasó", "oportunidades pasaron")} a Perdida`
        : "",
      filas.length > ids.length ? `${filas.length - ids.length} sin cambio` : "",
    ].filter(Boolean);
    toast({
      title: estado === "Descartada" ? `${quien}: descartada${ids.length > 1 ? "s" : ""}` : `${quien} → ${ETIQUETA_ESTADO[estado]}`,
      description: detalle.join(" · ") || undefined,
      tone: "success",
      action: { label: "Deshacer", onClick: () => restaurar(antes) },
    });
    alTerminar();
    onAbiertoChange(false);
  };

  return (
    <Drawer
      open={abierto}
      onOpenChange={onAbiertoChange}
      title={titulo}
      description={soloDescartar ? "Sale de tus listas activas. Podrás reactivarla después cambiando su estado." : `${plural(filas.length, "empresa seleccionada", "empresas seleccionadas")}`}
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={() => onAbiertoChange(false)}>
            Cancelar
          </Button>
          <Button type="submit" form="form-estado-empresas">
            {estado === "Descartada" ? "Descartar" : "Cambiar estado"}
          </Button>
        </div>
      }
    >
      <form
        id="form-estado-empresas"
        noValidate
        className="flex flex-col gap-4"
        onSubmit={(ev) => {
          ev.preventDefault();
          guardar();
        }}
      >
        {!soloDescartar && (
          <Select
            label="Nuevo estado"
            placeholder="Elige un estado"
            options={config.estadosEmpresa.map((s) => ({ value: s, label: ETIQUETA_ESTADO[s] }))}
            value={estado}
            onChange={(ev) => {
              setEstado(ev.target.value as EstadoEmpresa);
              setErrores({});
            }}
            error={errores.estado}
          />
        )}
        {estado === "Descartada" && (
          <Select
            label="Motivo"
            placeholder="Elige un motivo"
            options={config.motivosPerdida.map((m) => ({ value: m, label: m }))}
            value={motivo}
            onChange={(ev) => setMotivo(ev.target.value as MotivoPerdida)}
            error={errores.motivo}
          />
        )}

        {estado === "Descartada" && oportunidadesAbiertas.length > 0 && (
          <div className="flex flex-col gap-1 rounded-panel bg-surface-raised p-4">
            <p className="text-label-strong">
              {plural(oportunidadesAbiertas.length, "oportunidad abierta pasará", "oportunidades abiertas pasarán")} a
              Perdida con el mismo motivo:
            </p>
            <ul className="flex flex-col text-label text-text-muted">
              {oportunidadesAbiertas.map((o) => (
                <li key={o.id}>
                  {o.nombre} · {o.etapa} · {formatoMoneda(o.valor)}
                </li>
              ))}
            </ul>
          </div>
        )}

        {!soloDescartar && estado && (
          <div className="flex flex-col gap-2 text-label">
            <p className="text-text">
              {aplicables.length === filas.length
                ? `Cambiarán ${plural(aplicables.length, "empresa", "empresas")}.`
                : `Cambiarán ${aplicables.length} de ${filas.length}.`}
            </p>
            {omitidas.map(([razon, nombres]) => (
              <p key={razon} className="text-text-muted">
                Se quedan igual {nombres.length} porque {razon}: {nombres.join(", ")}.
              </p>
            ))}
            {(estado === "Con contacto" || estado === "En proceso" || estado === "Identificada") && (
              <p className="text-text-muted">
                El estado también cambia solo: el primer contacto la pasa a Con contacto y la primera oportunidad
                abierta, a En proceso.
              </p>
            )}
          </div>
        )}
      </form>
    </Drawer>
  );
}

// ─── Detalle ─────────────────────────────────────────────────────────────────

function DetalleEmpresa({
  fila,
  datos,
  onClose,
  onAgregarContacto,
  onBuscarContacto,
  onCrearOportunidad,
  onDescartar,
}: {
  fila: Fila;
  datos: DatosCRM;
  onClose: () => void;
  onAgregarContacto: () => void;
  onBuscarContacto: () => void;
  onCrearOportunidad: () => void;
  onDescartar: () => void;
}) {
  const contactos = datos.contactos.filter((c) => c.empresaId === fila.id);
  const oportunidades = datos.oportunidades
    .filter((o) => o.empresaId === fila.id)
    .sort((a, b) => (a.estado === "Abierta" ? -1 : 0) - (b.estado === "Abierta" ? -1 : 0) || (a.fechaCreacion < b.fechaCreacion ? 1 : -1));
  const tareas = datos.tareas.filter((t) => t.empresaId === fila.id && t.estado === "Pendiente").sort(compararTareas);
  const descartada = fila.estado === "Descartada";
  const resumen = [fila.industria, fila.tamano && `${fila.tamano} personas`, fila.pais && nombrePais(fila.pais)]
    .filter(Boolean)
    .join(" · ");

  return (
    <Drawer
      open
      onOpenChange={(o) => !o && onClose()}
      title={fila.nombre}
      description={resumen || undefined}
      footer={
        <div className="flex flex-wrap justify-end gap-2">
          {!descartada && (
            <Button variant="ghost" icon={Ban} onClick={onDescartar}>
              Descartar
            </Button>
          )}
          {!descartada && (
            <Button variant="secondary" icon={UserSearch} onClick={onBuscarContacto}>
              Buscar contacto
            </Button>
          )}
          <Button variant={contactos.length ? "secondary" : "primary"} icon={UserPlus} onClick={onAgregarContacto}>
            Agregar contacto
          </Button>
          {contactos.length > 0 && (
            <Button icon={Handshake} onClick={onCrearOportunidad}>
              Crear oportunidad
            </Button>
          )}
        </div>
      }
    >
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center gap-3">
          <StatusLabel status={STATUS[fila.estado]} label={ETIQUETA_ESTADO[fila.estado]} />
          {descartada && fila.motivoDescarte && (
            <span className="text-label text-text-muted">Motivo: {fila.motivoDescarte}</span>
          )}
          {fila.senalDeCompra && !descartada && <SignalBadge>{fila.senalDeCompra}</SignalBadge>}
        </div>

        <Seccion titulo="Por qué encaja">
          <p className="text-body">{fila.porQueEncaja || <span className="text-text-muted">Sin anotar.</span>}</p>
          {fila.senalDeCompra && descartada && (
            <p className="text-label text-text-muted">Señal de compra: {fila.senalDeCompra}</p>
          )}
        </Seccion>

        <Seccion titulo="Datos">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-label">
            <dt className="text-text-muted">Sitio web</dt>
            <dd className="truncate">
              {fila.sitioWeb ? (
                <a
                  href={`https://${fila.sitioWeb}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-text underline hover:text-text-muted"
                >
                  {fila.sitioWeb}
                </a>
              ) : (
                "—"
              )}
            </dd>
            <dt className="text-text-muted">Fuente</dt>
            <dd>{fila.fuente}</dd>
            <dt className="text-text-muted">Alta</dt>
            <dd>{fechaLarga(fila.fechaAlta)}</dd>
            <dt className="text-text-muted">Última actividad</dt>
            <dd>{hace(fila.ultimaActividad)}</dd>
            <dt className="text-text-muted">Responsable</dt>
            <dd>{fila.responsable}</dd>
          </dl>
        </Seccion>

        <Seccion titulo={`Contactos · ${contactos.length}`}>
          {contactos.length === 0 ? (
            <p className="text-label text-text-muted">
              Todavía no tienes a quién escribirle. Agrega un contacto o crea la tarea &quot;Buscar contacto&quot;.
            </p>
          ) : (
            <ul className="flex flex-col gap-3">
              {contactos.map((c) => (
                <li key={c.id} className="flex items-center gap-3">
                  <Avatar name={c.nombre} decorative />
                  <span className="flex min-w-0 flex-col">
                    <span className="text-body-strong">{c.nombre}</span>
                    <span className="truncate text-caption text-text-muted">
                      {[c.puesto, c.correo, c.telefono].filter(Boolean).join(" · ")}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Seccion>

        <Seccion titulo={`Oportunidades · ${oportunidades.length}`}>
          {oportunidades.length === 0 ? (
            <p className="text-label text-text-muted">
              {contactos.length ? "Sin oportunidades todavía." : "Para crear una oportunidad, primero agrega un contacto."}
            </p>
          ) : (
            <ul className="flex flex-col gap-1">
              {oportunidades.map((o) => (
                <li key={o.id}>
                  <Link
                    href={rutaOportunidad(o.id)}
                    className="flex items-center justify-between gap-3 rounded-row px-2 py-2 hover:bg-surface-hover focus-visible:bg-surface-hover"
                  >
                    <span className="flex min-w-0 flex-col">
                      <span className="truncate text-body-strong">{o.nombre}</span>
                      <span className="text-caption text-text-muted">
                        {o.etapa}
                        {o.motivoPerdida ? ` · ${o.motivoPerdida}` : ""}
                      </span>
                    </span>
                    <span className="shrink-0 text-label tabular-nums">{formatoMoneda(o.valor)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Seccion>

        <Seccion titulo="Próximos pasos">
          {tareas.length === 0 ? (
            <p className="text-label text-text-muted">{descartada ? "—" : "Sin próximo paso."}</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {tareas.map((t) => {
                const v = vence(t);
                return (
                  <li key={t.id} className="flex items-baseline justify-between gap-3 text-label">
                    <span>{tituloConVerbo(t.titulo)}</span>
                    <span className={v.vencido ? "shrink-0 text-danger" : "shrink-0 text-text-muted"}>{v.texto}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </Seccion>
      </div>
    </Drawer>
  );
}

function Seccion({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-label-strong text-text-muted">{titulo}</h3>
      {children}
    </section>
  );
}
