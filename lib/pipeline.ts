// Cálculos de la página Pipeline. Funciones puras sobre los datos del CRM.

import type { DatosCrm } from "@/lib/crm";
import { diasEntre } from "@/lib/fechas";
import type { Contacto, Empresa, EtapaAbierta, Oportunidad, Tarea } from "@/lib/tipos";

export type Vista = "abiertas" | "ganadas" | "perdidas";

export const VISTAS: { value: Vista; label: string }[] = [
  { value: "abiertas", label: "Abiertas" },
  { value: "ganadas", label: "Ganadas" },
  { value: "perdidas", label: "Perdidas" },
];

export type RangoValor = "" | "hasta-50" | "50-100" | "100-200" | "mas-200";

export const RANGOS_VALOR: { value: RangoValor; label: string; min: number; max: number }[] = [
  { value: "", label: "Cualquier valor", min: 0, max: Infinity },
  { value: "hasta-50", label: "Menos de $50,000", min: 0, max: 50_000 },
  { value: "50-100", label: "$50,000 a $100,000", min: 50_000, max: 100_000 },
  { value: "100-200", label: "$100,000 a $200,000", min: 100_000, max: 200_000 },
  { value: "mas-200", label: "Más de $200,000", min: 200_000, max: Infinity },
];

export interface Filtros {
  texto: string;
  servicio: string;
  fuente: string;
  responsable: string;
  rango: RangoValor;
}

export const FILTROS_INICIALES: Filtros = { texto: "", servicio: "", fuente: "", responsable: "", rango: "" };

export function hayFiltrosActivos(f: Filtros): boolean {
  return Boolean(f.texto.trim() || f.servicio || f.fuente || f.responsable || f.rango);
}

export interface TarjetaOportunidad {
  oportunidad: Oportunidad;
  empresa: Empresa | undefined;
  contacto: Contacto | undefined;
  /** Tarea pendiente más próxima de la oportunidad. */
  proximoPaso: Tarea | undefined;
  /** Pendientes de la oportunidad (para avisar al cerrarla). */
  pendientes: number;
  diasEnEtapa: number;
  diasSinActividad: number;
  estancada: boolean;
}

function compararPaso(a: Tarea, b: Tarea): number {
  if (a.vencimiento !== b.vencimiento) return a.vencimiento < b.vencimiento ? -1 : 1;
  return (a.hora ?? "99") < (b.hora ?? "99") ? -1 : 1;
}

/** Fecha en que la oportunidad entró a su etapa actual. */
export function entradaAEtapa(o: Oportunidad): string {
  for (let i = o.historialEtapas.length - 1; i >= 0; i--) {
    if (o.historialEtapas[i].etapa === o.etapa) return o.historialEtapas[i].desde;
  }
  return o.historialEtapas.at(-1)?.desde ?? o.fechaCreacion;
}

export function tarjetas(datos: DatosCrm, hoy: string, diasParaEstancada: number): TarjetaOportunidad[] {
  const empresas = new Map(datos.empresas.map((e) => [e.id, e]));
  const contactos = new Map(datos.contactos.map((c) => [c.id, c]));
  const pasos = new Map<string, Tarea>();
  const pendientes = new Map<string, number>();
  for (const t of datos.tareas) {
    if (t.estado !== "Pendiente" || !t.oportunidadId) continue;
    pendientes.set(t.oportunidadId, (pendientes.get(t.oportunidadId) ?? 0) + 1);
    const actual = pasos.get(t.oportunidadId);
    if (!actual || compararPaso(t, actual) < 0) pasos.set(t.oportunidadId, t);
  }
  return datos.oportunidades.map((oportunidad) => {
    const diasSinActividad = Math.max(0, diasEntre(oportunidad.ultimaActividad, hoy));
    return {
      oportunidad,
      empresa: empresas.get(oportunidad.empresaId),
      contacto: contactos.get(oportunidad.contactoId),
      proximoPaso: pasos.get(oportunidad.id),
      pendientes: pendientes.get(oportunidad.id) ?? 0,
      diasEnEtapa: Math.max(0, diasEntre(entradaAEtapa(oportunidad), hoy)),
      diasSinActividad,
      estancada: oportunidad.estado === "Abierta" && diasSinActividad > diasParaEstancada,
    };
  });
}

function normalizar(texto: string): string {
  return texto.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

export function filtrar(lista: TarjetaOportunidad[], f: Filtros): TarjetaOportunidad[] {
  const rango = RANGOS_VALOR.find((r) => r.value === f.rango) ?? RANGOS_VALOR[0];
  const texto = normalizar(f.texto.trim());
  return lista.filter(({ oportunidad: o, empresa, contacto }) => {
    if (f.servicio && o.servicio !== f.servicio) return false;
    if (f.fuente && o.fuente !== f.fuente) return false;
    if (f.responsable && o.responsable !== f.responsable) return false;
    if (o.valor < rango.min || o.valor >= rango.max) return false;
    if (texto) {
      const donde = normalizar([o.nombre, empresa?.nombre, contacto?.nombre].filter(Boolean).join(" "));
      if (!donde.includes(texto)) return false;
    }
    return true;
  });
}

export function porVista(lista: TarjetaOportunidad[], vista: Vista): TarjetaOportunidad[] {
  const estado = vista === "abiertas" ? "Abierta" : vista === "ganadas" ? "Ganada" : "Perdida";
  return lista.filter((t) => t.oportunidad.estado === estado);
}

export interface Totales {
  cantidad: number;
  valor: number;
  ponderado: number;
}

export function totales(lista: TarjetaOportunidad[]): Totales {
  return lista.reduce<Totales>(
    (acc, { oportunidad: o }) => ({
      cantidad: acc.cantidad + 1,
      valor: acc.valor + o.valor,
      ponderado: acc.ponderado + (o.valor * o.probabilidad) / 100,
    }),
    { cantidad: 0, valor: 0, ponderado: 0 },
  );
}

/** Dentro de una columna: estancadas y sin próximo paso arriba, luego por valor. */
export function ordenarColumna(lista: TarjetaOportunidad[]): TarjetaOportunidad[] {
  const peso = (t: TarjetaOportunidad) => (t.proximoPaso ? 0 : 2) + (t.estancada ? 1 : 0);
  return [...lista].sort((a, b) => peso(b) - peso(a) || b.oportunidad.valor - a.oportunidad.valor);
}

export function porEtapa(lista: TarjetaOportunidad[], etapas: EtapaAbierta[]): Map<EtapaAbierta, TarjetaOportunidad[]> {
  const mapa = new Map<EtapaAbierta, TarjetaOportunidad[]>(etapas.map((e) => [e, []]));
  for (const t of lista) mapa.get(t.oportunidad.etapa as EtapaAbierta)?.push(t);
  for (const [etapa, columna] of mapa) mapa.set(etapa, ordenarColumna(columna));
  return mapa;
}

/** Cerradas, de la más reciente a la más antigua. */
export function ordenarCerradas(lista: TarjetaOportunidad[]): TarjetaOportunidad[] {
  return [...lista].sort((a, b) => ((a.oportunidad.fechaCierre ?? "") < (b.oportunidad.fechaCierre ?? "") ? 1 : -1));
}
