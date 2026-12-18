// Cálculos de la página Pipeline. Funciones puras sobre los datos del CRM.

import { config } from "@/lib/datos";
import { diferenciaDias } from "@/lib/fechas";
import { normalizar } from "@/lib/empresas";
import { tituloTarea } from "@/lib/hoy";
import type { DatosCrm } from "@/lib/store";
import type { Contacto, Empresa, EtapaAbierta, MotivoPerdida, Oportunidad, Tarea } from "@/lib/tipos";

export interface TarjetaPipeline {
  oportunidad: Oportunidad;
  empresa: Empresa | undefined;
  contacto: Contacto | undefined;
  /** Nombre visible de la empresa (o de la oportunidad si la empresa no existe). */
  nombreEmpresa: string;
  diasEnEtapa: number;
  diasSinActividad: number;
  estancada: boolean;
  /** Tarea pendiente más próxima de la oportunidad. */
  proximoPaso: Tarea | undefined;
  proximoPasoTitulo: string;
}

export function esEtapaAbierta(valor: string | null | undefined): valor is EtapaAbierta {
  return !!valor && (config.etapas as string[]).includes(valor);
}

export function esMotivoPerdida(valor: string | null | undefined): valor is MotivoPerdida {
  return !!valor && (config.motivosPerdida as string[]).includes(valor);
}

/** Fecha en que la oportunidad entró a su etapa actual. */
function entradaEtapa(o: Oportunidad): string {
  for (let i = o.historialEtapas.length - 1; i >= 0; i--) {
    if (o.historialEtapas[i].etapa === o.etapa) return o.historialEtapas[i].desde;
  }
  return o.historialEtapas.at(-1)?.desde ?? o.fechaCreacion;
}

export function tarjetasPipeline(datos: DatosCrm, hoy: string): TarjetaPipeline[] {
  const empresas = new Map(datos.empresas.map((e) => [e.id, e]));
  const contactos = new Map(datos.contactos.map((c) => [c.id, c]));

  const pasos = new Map<string, Tarea>();
  for (const t of datos.tareas) {
    if (t.estado !== "Pendiente" || !t.oportunidadId) continue;
    const previo = pasos.get(t.oportunidadId);
    const antes =
      !previo ||
      t.vencimiento < previo.vencimiento ||
      (t.vencimiento === previo.vencimiento && (t.hora ?? "99") < (previo.hora ?? "99"));
    if (antes) pasos.set(t.oportunidadId, t);
  }

  const ultimaActividad = new Map<string, string>();
  for (const a of datos.actividades) {
    const previa = ultimaActividad.get(a.oportunidadId);
    if (!previa || a.fecha > previa) ultimaActividad.set(a.oportunidadId, a.fecha);
  }

  return datos.oportunidades.map((oportunidad) => {
    const empresa = empresas.get(oportunidad.empresaId);
    const deActividades = ultimaActividad.get(oportunidad.id);
    const ultima =
      deActividades && deActividades > oportunidad.ultimaActividad ? deActividades : oportunidad.ultimaActividad;
    const diasSinActividad = Math.max(0, diferenciaDias(ultima, hoy));
    const proximoPaso = pasos.get(oportunidad.id);
    return {
      oportunidad,
      empresa,
      contacto: contactos.get(oportunidad.contactoId),
      nombreEmpresa: empresa?.nombre ?? oportunidad.nombre,
      diasEnEtapa: Math.max(0, diferenciaDias(entradaEtapa(oportunidad), hoy)),
      diasSinActividad,
      estancada: oportunidad.estado === "Abierta" && diasSinActividad > config.diasParaEstancada,
      proximoPaso,
      proximoPasoTitulo: proximoPaso ? tituloTarea(proximoPaso) : "",
    };
  });
}

// ——— Filtros ———

export const RANGOS_VALOR = [
  { value: "menos-30", label: "Menos de $30,000", min: 0, max: 30_000 },
  { value: "30-100", label: "$30,000 a $99,999", min: 30_000, max: 100_000 },
  { value: "100-150", label: "$100,000 a $149,999", min: 100_000, max: 150_000 },
  { value: "150-mas", label: "$150,000 o más", min: 150_000, max: Infinity },
] as const;

export interface FiltrosPipeline {
  texto: string;
  servicio: string;
  fuente: string;
  responsable: string;
  rango: string;
}

export const FILTROS_VACIOS: FiltrosPipeline = { texto: "", servicio: "", fuente: "", responsable: "", rango: "" };

export function filtrarTarjetas(tarjetas: TarjetaPipeline[], f: FiltrosPipeline): TarjetaPipeline[] {
  const texto = normalizar(f.texto.trim());
  const rango = RANGOS_VALOR.find((r) => r.value === f.rango);
  return tarjetas.filter(({ oportunidad: o, empresa, contacto }) => {
    if (f.servicio && o.servicio !== f.servicio) return false;
    if (f.fuente && o.fuente !== f.fuente) return false;
    if (f.responsable && o.responsable !== f.responsable) return false;
    if (rango && !(o.valor >= rango.min && o.valor < rango.max)) return false;
    if (texto) {
      const campos = [o.nombre, empresa?.nombre, empresa?.sitioWeb, contacto?.nombre];
      if (!campos.some((c) => c && normalizar(c).includes(texto))) return false;
    }
    return true;
  });
}

// ——— Totales ———

export interface Totales {
  cantidad: number;
  valor: number;
  ponderado: number;
}

export function totales(tarjetas: TarjetaPipeline[]): Totales {
  return tarjetas.reduce(
    (t, { oportunidad: o }) => ({
      cantidad: t.cantidad + 1,
      valor: t.valor + o.valor,
      ponderado: t.ponderado + (o.valor * o.probabilidad) / 100,
    }),
    { cantidad: 0, valor: 0, ponderado: 0 },
  );
}

/** Orden dentro de una columna: estancadas y sin próximo paso primero, luego por valor. */
export function ordenColumna(a: TarjetaPipeline, b: TarjetaPipeline): number {
  return (
    Number(b.estancada) - Number(a.estancada) ||
    Number(!b.proximoPaso) - Number(!a.proximoPaso) ||
    b.oportunidad.valor - a.oportunidad.valor
  );
}
