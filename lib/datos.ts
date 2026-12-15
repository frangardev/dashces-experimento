import configJson from "@/data/config.json";
import empresasJson from "@/data/empresas.json";
import contactosJson from "@/data/contactos.json";
import oportunidadesJson from "@/data/oportunidades.json";
import proyectosJson from "@/data/proyectos.json";
import actividadesJson from "@/data/actividades.json";
import tareasJson from "@/data/tareas.json";
import type {
  Actividad,
  Config,
  Contacto,
  Empresa,
  Oportunidad,
  Proyecto,
  Tarea,
} from "@/lib/tipos";

export const config = configJson as Config;
export const empresas = empresasJson as Empresa[];
export const contactos = contactosJson as Contacto[];
export const oportunidades = oportunidadesJson as Oportunidad[];
export const proyectos = proyectosJson as Proyecto[];
export const actividades = actividadesJson as Actividad[];
export const tareas = tareasJson as Tarea[];

/** Fecha de "hoy" del CRM (config.json), en formato "AAAA-MM-DD". */
export const HOY = config.hoy;
