import { config } from "@/lib/datos";
import type { TipoTarea } from "@/lib/tipos";

const fmtMoneda = new Intl.NumberFormat(config.locale, {
  style: "currency",
  currency: config.moneda,
  maximumFractionDigits: 0,
});

export function moneda(valor: number): string {
  return fmtMoneda.format(valor);
}

/** plural(3, "tarea") → "3 tareas"; plural(1, "oportunidad", "oportunidades") → "1 oportunidad" */
export function plural(n: number, singular: string, pluralForma = `${singular}s`): string {
  return `${n} ${n === 1 ? singular : pluralForma}`;
}

export function capitalizar(texto: string): string {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

/** Título sugerido para una tarea nueva, siempre con verbo. */
export function tituloSugerido(tipo: TipoTarea, empresa: string): string {
  switch (tipo) {
    case "enviar propuesta":
      return `Enviar propuesta a ${empresa}`;
    case "seguimiento":
      return `Dar seguimiento a ${empresa}`;
    case "llamada":
      return `Llamar a ${empresa}`;
    case "buscar contacto":
      return `Buscar contacto en ${empresa}`;
    case "preparar diagnóstico":
      return `Preparar diagnóstico de ${empresa}`;
  }
}

/**
 * Algunos títulos de data/ vienen como "Dar seguimiento · Kinetia". Para que se
 * lean como una acción ("Dar seguimiento a Kinetia") se cambia el separador por
 * la preposición que corresponde al verbo.
 */
export function tituloLegible(titulo: string): string {
  const partes = titulo.split(" · ");
  if (partes.length !== 2) return titulo;
  const [accion, empresa] = partes;
  const verbo = accion.split(" ")[0].toLowerCase();
  const preposicion =
    verbo === "preparar"
      ? "de"
      : verbo === "agendar" || verbo === "llamada" || verbo === "reunión"
        ? "con"
        : verbo === "buscar"
          ? "en"
          : "a";
  return `${accion} ${preposicion} ${empresa}`;
}
