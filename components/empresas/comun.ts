import type { CompanyStatus } from "@dashces/ui";
import type { EstadoEmpresa } from "@/lib/tipos";

/** Estado de la empresa → variante de StatusLabel. */
export const STATUS: Record<EstadoEmpresa, CompanyStatus> = {
  Identificada: "no-contact",
  "Con contacto": "contacted",
  "En proceso": "in-progress",
  Cliente: "client",
  Descartada: "discarded",
};

/** Nombre del estado tal como lo muestra StatusLabel. */
export const NOMBRE_ESTADO: Record<EstadoEmpresa, string> = {
  Identificada: "Sin contacto",
  "Con contacto": "Con contacto",
  "En proceso": "En proceso",
  Cliente: "Cliente",
  Descartada: "Descartada",
};

const PAISES: Record<string, string> = {
  MX: "México",
  CO: "Colombia",
  CL: "Chile",
  ES: "España",
  AR: "Argentina",
  PE: "Perú",
  US: "Estados Unidos",
};

export function nombrePais(codigo: string): string {
  return PAISES[codigo.toUpperCase()] ?? codigo;
}
