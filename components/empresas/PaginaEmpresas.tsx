"use client";

import { useMemo, useState, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { Ban, BriefcaseBusiness, Building2, ListPlus, Plus, SearchX, TriangleAlert, UserPlus } from "lucide-react";
import {
  Avatar,
  Button,
  Card,
  CardFooter,
  EmptyState,
  FilterTabs,
  IconButton,
  PageHeader,
  RecordTable,
  SearchInput,
  SegmentedControl,
  Select,
  StatusLabel,
  useToast,
  type RecordTableColumn,
} from "@dashces/ui";
import { HOY } from "@/lib/datos";
import { reintentarCarga, restablecerDatos, useCrm, type DatosCrm } from "@/lib/estado";
import { crearTareasBuscarContacto, ordenarTareas, tituloConVerbo } from "@/lib/crm";
import { haceDias, vencimientoRelativo } from "@/lib/fechas";
import { plural } from "@/lib/formato";
import type { Empresa, EstadoEmpresa, Oportunidad, Tarea } from "@/lib/tipos";
import { Enlace } from "@/components/Enlace";
import { usePanelNuevo } from "@/components/PanelNuevo";
import { AgregarContacto } from "@/components/hoy/AgregarContacto";
import { CambiarEstado } from "@/components/empresas/CambiarEstado";
import { DescartarEmpresas } from "@/components/empresas/DescartarEmpresas";
import { STATUS, nombrePais } from "@/components/empresas/comun";

// ---------- filtros ----------

type Pestana = "todas" | "sin-contacto" | "con-contacto" | "en-proceso" | "clientes" | "descartadas";
type Orden = "alta" | "actividad";

const PESTANAS: { value: Pestana; label: string; estado: EstadoEmpresa | null }[] = [
  { value: "todas", label: "Todas", estado: null },
  { value: "sin-contacto", label: "Sin contacto", estado: "Identificada" },
  { value: "con-contacto", label: "Con contacto", estado: "Con contacto" },
  { value: "en-proceso", label: "En proceso", estado: "En proceso" },
  { value: "clientes", label: "Clientes", estado: "Cliente" },
  { value: "descartadas", label: "Descartadas", estado: "Descartada" },
];

const ORDENES: { value: Orden; label: string }[] = [
  { value: "alta", label: "Fecha de alta" },
  { value: "actividad", label: "Última actividad" },
];

interface Filtros {
  texto: string;
  industria: string;
  pais: string;
  tamano: string;
  fuente: string;
}

const SIN_FILTROS: Filtros = { texto: "", industria: "", pais: "", tamano: "", fuente: "" };
const ORDEN_TAMANO = ["1-10", "11-50", "51-200", "201-500", "Más de 500"];

function sinAcentos(texto: string): string {
  return texto.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

function pasaFiltros(e: Empresa, f: Filtros): boolean {
  return (
    (!f.texto.trim() || sinAcentos(e.nombre).includes(sinAcentos(f.texto.trim()))) &&
    (!f.industria || e.industria === f.industria) &&
    (!f.pais || e.pais === f.pais) &&
    (!f.tamano || e.tamano === f.tamano) &&
    (!f.fuente || e.fuente === f.fuente)
  );
}

function valoresUnicos(empresas: Empresa[], campo: "industria" | "pais" | "tamano" | "fuente"): string[] {
  const valores = [...new Set(empresas.map((e) => e[campo]).filter(Boolean))];
  if (campo === "tamano") return valores.sort((a, b) => ORDEN_TAMANO.indexOf(a) - ORDEN_TAMANO.indexOf(b));
  if (campo === "pais") return valores.sort((a, b) => nombrePais(a).localeCompare(nombrePais(b), "es"));
  return valores.sort((a, b) => a.localeCompare(b, "es"));
}

function recortar(texto: string, max = 48): string {
  return texto.length > max ? `${texto.slice(0, max).trimEnd()}…` : texto;
}

// ---------- página ----------

export function PaginaEmpresas() {
  const { estado } = useCrm();
  const { abrir } = usePanelNuevo();

  const agregar = (
    <Button icon={Plus} onClick={() => abrir("empresa")} disabled={estado.estado !== "listo"}>
      Agregar empresa
    </Button>
  );

  if (estado.estado === "cargando") {
    return (
      <>
        <PageHeader title="Empresas" description="Cargando…" actions={agregar} />
        <Card as="div" aria-busy="true">
          <p role="status" className="px-5 py-10 text-center text-body text-text-muted">
            Cargando empresas…
          </p>
        </Card>
      </>
    );
  }

  if (estado.estado === "error") {
    return (
      <>
        <PageHeader title="Empresas" />
        <Card as="div">
          <div role="alert">
            <EmptyState
              icon={TriangleAlert}
              title="No se pudieron cargar tus empresas"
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

  const total = estado.datos.empresas.length;

  if (total === 0) {
    return (
      <>
        <PageHeader title="Empresas" description="0 empresas" />
        <Card as="div">
          <EmptyState
            icon={Building2}
            title="Todavía no tienes empresas"
            description="Aquí guardas cualquier empresa que podría necesitar tus servicios, aunque todavía no sepas a quién escribirle. Anota por qué encaja y después busca el contacto."
            action={
              <Button icon={Plus} onClick={() => abrir("empresa")}>
                Agregar la primera empresa
              </Button>
            }
          />
        </Card>
      </>
    );
  }

  return <ContenidoEmpresas datos={estado.datos} accion={agregar} />;
}

function pestanaInicial(valor: string | null): Pestana {
  return PESTANAS.some((p) => p.value === valor) ? (valor as Pestana) : "todas";
}

function ContenidoEmpresas({ datos, accion }: { datos: DatosCrm; accion: ReactNode }) {
  const params = useSearchParams();
  const { actualizar, restaurar } = useCrm();
  const { toast } = useToast();
  const { abrir } = usePanelNuevo();

  const [pestana, setPestana] = useState<Pestana>(() => pestanaInicial(params.get("estado")));
  const [filtros, setFiltros] = useState<Filtros>(SIN_FILTROS);
  const [orden, setOrden] = useState<Orden>("alta");
  const [seleccion, setSeleccion] = useState<string[]>([]);
  const [contactoPara, setContactoPara] = useState<Empresa | null>(null);
  const [descartando, setDescartando] = useState<Empresa[] | null>(null);
  const [cambiandoEstado, setCambiandoEstado] = useState<Empresa[] | null>(null);

  const filtrar = (campo: keyof Filtros) => (valor: string) => setFiltros((f) => ({ ...f, [campo]: valor }));
  const hayFiltros = Object.values(filtros).some((v) => v.trim()) || pestana !== "todas";

  // Índices por empresa para que cada fila no recorra todo.
  const indices = useMemo(() => {
    const contactos = new Map<string, number>();
    for (const c of datos.contactos) contactos.set(c.empresaId, (contactos.get(c.empresaId) ?? 0) + 1);
    const proximo = new Map<string, Tarea>();
    for (const t of datos.tareas.filter((x) => x.estado === "Pendiente").sort(ordenarTareas)) {
      if (!proximo.has(t.empresaId)) proximo.set(t.empresaId, t);
    }
    const abiertas = new Map<string, Oportunidad[]>();
    for (const o of datos.oportunidades) {
      if (o.estado === "Abierta") abiertas.set(o.empresaId, [...(abiertas.get(o.empresaId) ?? []), o]);
    }
    const buscando = new Set(
      datos.tareas.filter((t) => t.tipo === "buscar contacto" && t.estado === "Pendiente").map((t) => t.empresaId),
    );
    return { contactos, proximo, abiertas, buscando };
  }, [datos]);

  const opciones = useMemo(
    () => ({
      industria: valoresUnicos(datos.empresas, "industria").map((v) => ({ value: v, label: v })),
      pais: valoresUnicos(datos.empresas, "pais").map((v) => ({ value: v, label: nombrePais(v) })),
      tamano: valoresUnicos(datos.empresas, "tamano").map((v) => ({ value: v, label: `${v} personas` })),
      fuente: valoresUnicos(datos.empresas, "fuente").map((v) => ({ value: v, label: v })),
    }),
    [datos.empresas],
  );

  const porBarra = datos.empresas.filter((e) => pasaFiltros(e, filtros));
  const estadoPestana = PESTANAS.find((p) => p.value === pestana)?.estado ?? null;
  const filas = porBarra
    .filter((e) => !estadoPestana || e.estado === estadoPestana)
    .sort((a, b) =>
      orden === "alta"
        ? b.fechaAlta.localeCompare(a.fechaAlta) || a.nombre.localeCompare(b.nombre, "es")
        : b.ultimaActividad.localeCompare(a.ultimaActividad) || a.nombre.localeCompare(b.nombre, "es"),
    );

  const pestanas = PESTANAS.map((p) => ({
    value: p.value,
    label: p.label,
    count: p.estado ? porBarra.filter((e) => e.estado === p.estado).length : porBarra.length,
  }));

  const seleccionadas = datos.empresas.filter((e) => seleccion.includes(e.id));

  const quitarFiltros = () => {
    setFiltros(SIN_FILTROS);
    setPestana("todas");
  };

  const tareasBuscar = (empresas: Empresa[]) => {
    const previo = datos;
    const ids = empresas.map((e) => e.id);
    const { creadas } = crearTareasBuscarContacto(datos, ids, HOY);
    if (creadas === 0) {
      toast({ title: "No se creó ninguna tarea", description: "Ya tienen una tarea “Buscar contacto” pendiente o están descartadas." });
      return;
    }
    actualizar((d) => crearTareasBuscarContacto(d, ids, HOY).datos);
    const omitidas = empresas.length - creadas;
    toast({
      title: creadas === 1 && empresas.length === 1 ? "Tarea creada" : `${plural(creadas, "tarea")} creadas`,
      description:
        empresas.length === 1
          ? `Buscar contacto en ${empresas[0].nombre} · Hoy`
          : `Buscar contacto · Hoy${omitidas > 0 ? ` · ${omitidas} ya tenían una o están descartadas` : ""}`,
      tone: "success",
      action: { label: "Deshacer", onClick: () => restaurar(previo) },
    });
    if (empresas.length > 1) setSeleccion([]);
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
    { id: "industria", header: "Industria", cell: (e) => e.industria || <span className="text-text-muted">—</span> },
    { id: "tamano", header: "Tamaño", cell: (e) => e.tamano || <span className="text-text-muted">—</span> },
    { id: "pais", header: "País", cell: (e) => (e.pais ? nombrePais(e.pais) : <span className="text-text-muted">—</span>) },
    { id: "fuente", header: "Fuente", cell: (e) => e.fuente },
    {
      id: "estado",
      header: "Estado",
      cell: (e) => {
        const abiertas = indices.abiertas.get(e.id) ?? [];
        return (
          <span className="flex flex-col gap-1">
            <StatusLabel status={STATUS[e.estado]} />
            {abiertas.length > 0 && (
              <Enlace href={`/oportunidades/${abiertas[0].id}`} className="text-caption">
                {abiertas[0].servicio} · {abiertas[0].etapa}
                {abiertas.length > 1 ? ` · +${abiertas.length - 1}` : ""}
              </Enlace>
            )}
          </span>
        );
      },
    },
    {
      id: "contactos",
      header: "Contactos",
      align: "end",
      cell: (e) => {
        const n = indices.contactos.get(e.id) ?? 0;
        return <span className={n === 0 ? "tabular-nums text-text-muted" : "tabular-nums"}>{n}</span>;
      },
    },
    {
      id: "encaja",
      header: "Por qué encaja",
      cell: (e) =>
        e.porQueEncaja || e.senalDeCompra ? (
          <span className="flex flex-col" title={e.porQueEncaja || undefined}>
            {e.porQueEncaja ? recortar(e.porQueEncaja) : <span className="text-text-muted">—</span>}
            {e.senalDeCompra && <span className="text-caption text-text-muted">Señal: {e.senalDeCompra}</span>}
          </span>
        ) : (
          <span className="text-text-muted">—</span>
        ),
    },
    {
      id: "actividad",
      header: "Última actividad",
      cell: (e) => <span className="text-text-muted">{haceDias(e.ultimaActividad, HOY)}</span>,
    },
    {
      id: "paso",
      header: "Próximo paso",
      cell: (e) => {
        const t = indices.proximo.get(e.id);
        if (!t) {
          return <span className="text-text-muted">{e.estado === "Descartada" ? "—" : "Sin próximo paso"}</span>;
        }
        const vencida = t.vencimiento < HOY;
        const titulo = tituloConVerbo(t.titulo);
        return (
          <span className="flex flex-col">
            {t.oportunidadId ? <Enlace href={`/oportunidades/${t.oportunidadId}`}>{titulo}</Enlace> : titulo}
            <span className={vencida ? "text-caption text-danger" : "text-caption text-text-muted"}>
              {vencida ? `Vencida · ${vencimientoRelativo(t.vencimiento, HOY)}` : vencimientoRelativo(t.vencimiento, HOY)}
            </span>
          </span>
        );
      },
    },
    {
      id: "acciones",
      header: "Acciones",
      hideHeader: true,
      align: "end",
      cell: (e) => {
        const contactos = indices.contactos.get(e.id) ?? 0;
        const descartada = e.estado === "Descartada";
        const buscando = indices.buscando.has(e.id);
        return (
          <span className="flex items-center justify-end gap-2">
            <IconButton size="sm" icon={UserPlus} label={`Agregar contacto a ${e.nombre}`} onClick={() => setContactoPara(e)} />
            <IconButton
              size="sm"
              icon={ListPlus}
              label={
                descartada
                  ? `${e.nombre} está descartada`
                  : buscando
                    ? `${e.nombre} ya tiene una tarea “Buscar contacto”`
                    : `Crear tarea “Buscar contacto” en ${e.nombre}`
              }
              disabled={descartada || buscando}
              onClick={() => tareasBuscar([e])}
            />
            <IconButton
              size="sm"
              icon={BriefcaseBusiness}
              label={
                contactos === 0
                  ? `Para crear una oportunidad, primero agrega un contacto a ${e.nombre}`
                  : `Crear oportunidad para ${e.nombre}`
              }
              disabled={contactos === 0}
              onClick={() => abrir("oportunidad", { empresaId: e.id })}
            />
            <IconButton
              size="sm"
              icon={Ban}
              label={descartada ? `${e.nombre} ya está descartada` : `Descartar ${e.nombre}`}
              disabled={descartada}
              onClick={() => setDescartando([e])}
            />
          </span>
        );
      },
    },
  ];

  const enProceso = datos.empresas.filter((e) => e.estado === "En proceso").length;
  const clientes = datos.empresas.filter((e) => e.estado === "Cliente").length;

  return (
    <>
      <PageHeader
        title="Empresas"
        description={`${plural(datos.empresas.length, "empresa")} · ${enProceso} en proceso · ${plural(clientes, "cliente")}`}
        actions={accion}
      />

      <Card as="div">
        <div className="flex flex-col gap-4 px-card-inset-default pt-5 pb-4">
          <FilterTabs aria-label="Filtrar por estado" tabs={pestanas} value={pestana} onValueChange={setPestana} />
          <div className="flex flex-wrap items-end gap-3">
            <SearchInput
              label="Buscar empresa por nombre"
              placeholder="Buscar por nombre"
              value={filtros.texto}
              onValueChange={filtrar("texto")}
              className="min-w-0 flex-1"
            />
            <Select label="Industria" hideLabel options={[{ value: "", label: "Todas las industrias" }, ...opciones.industria]} value={filtros.industria} onChange={(ev) => filtrar("industria")(ev.target.value)} />
            <Select label="País" hideLabel options={[{ value: "", label: "Todos los países" }, ...opciones.pais]} value={filtros.pais} onChange={(ev) => filtrar("pais")(ev.target.value)} />
            <Select label="Tamaño" hideLabel options={[{ value: "", label: "Todos los tamaños" }, ...opciones.tamano]} value={filtros.tamano} onChange={(ev) => filtrar("tamano")(ev.target.value)} />
            <Select label="Fuente" hideLabel options={[{ value: "", label: "Todas las fuentes" }, ...opciones.fuente]} value={filtros.fuente} onChange={(ev) => filtrar("fuente")(ev.target.value)} />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="flex items-center gap-3">
              <span className="text-label text-text-muted">Ordenar por</span>
              <SegmentedControl<Orden> aria-label="Ordenar por" options={ORDENES} value={orden} onValueChange={setOrden} />
            </span>
            {seleccion.length > 0 && (
              <span className="flex flex-wrap items-center gap-2" role="group" aria-label="Acciones para las empresas seleccionadas">
                <span className="px-2 text-label-strong">{plural(seleccion.length, "seleccionada")}</span>
                <Button variant="secondary" size="sm" onClick={() => setCambiandoEstado(seleccionadas)}>
                  Cambiar estado
                </Button>
                <Button variant="secondary" size="sm" icon={ListPlus} onClick={() => tareasBuscar(seleccionadas)}>
                  Crear tareas “Buscar contacto”
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setSeleccion([])}>
                  Quitar selección
                </Button>
              </span>
            )}
          </div>
        </div>

        <RecordTable
          caption="Empresas"
          columns={columnas}
          rows={filas}
          getRowId={(e) => e.id}
          getRowLabel={(e) => e.nombre}
          selectable
          selectedIds={seleccion}
          onSelectionChange={setSeleccion}
          empty={
            <EmptyState
              size="compact"
              icon={SearchX}
              title="Ninguna empresa coincide"
              description="Prueba con otro filtro o quítalos para ver todas tus empresas."
              action={
                <Button variant="ghost" onClick={quitarFiltros}>
                  Quitar filtros
                </Button>
              }
            />
          }
        />

        <CardFooter>
          <span role="status">
            Mostrando {filas.length} de {datos.empresas.length}
          </span>
          {hayFiltros && filas.length > 0 && (
            <Button variant="ghost" size="sm" onClick={quitarFiltros}>
              Quitar filtros
            </Button>
          )}
        </CardFooter>
      </Card>

      <AgregarContacto empresa={contactoPara} onCerrar={() => setContactoPara(null)} />
      <DescartarEmpresas
        empresas={descartando}
        onCerrar={() => setDescartando(null)}
        onListo={() => setSeleccion((s) => s.filter((id) => !descartando?.some((e) => e.id === id)))}
      />
      <CambiarEstado empresas={cambiandoEstado} onCerrar={() => setCambiandoEstado(null)} onListo={() => setSeleccion([])} />
    </>
  );
}
