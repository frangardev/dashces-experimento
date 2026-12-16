// Tipos de los archivos de data/. Fechas en formato "AAAA-MM-DD".

export type EtapaAbierta =
  | "Por contactar"
  | "Contactado"
  | "Conversación"
  | "Diagnóstico"
  | "Propuesta enviada"
  | "Negociación";

export type EtapaOportunidad = EtapaAbierta | "Ganada" | "Perdida";

export type EstadoOportunidad = "Abierta" | "Ganada" | "Perdida";

export type EtapaProyecto = "Arranque" | "En curso" | "Revisión" | "Entregado";

export type EstadoEmpresa =
  | "Identificada"
  | "Con contacto"
  | "En proceso"
  | "Cliente"
  | "Descartada";

export type Fuente =
  | "Contacto directo"
  | "Contenido en LinkedIn"
  | "Referido"
  | "Alianza"
  | "Plataforma"
  | "Sitio web";

export type Servicio =
  | "Auditoría"
  | "Design system"
  | "Rediseño de producto"
  | "Mantenimiento";

export type MotivoPerdida =
  | "Sin respuesta"
  | "Sin presupuesto"
  | "Eligió a otro proveedor"
  | "Lo hará internamente"
  | "No es el momento"
  | "No encaja";

export type TipoActividad =
  | "llamada"
  | "correo"
  | "whatsapp"
  | "mensaje de linkedin"
  | "reunión"
  | "nota";

export type TipoTarea =
  | "enviar propuesta"
  | "seguimiento"
  | "llamada"
  | "buscar contacto"
  | "preparar diagnóstico";

export type Prioridad = "Alta" | "Media" | "Baja";

export type EstadoTarea = "Pendiente" | "Hecha";

export interface Config {
  hoy: string;
  moneda: string;
  locale: string;
  metaMensualIngresos: number;
  diasParaEstancada: number;
  etapas: EtapaAbierta[];
  probabilidadPorEtapa: Record<EtapaAbierta, number>;
  etapasProyecto: EtapaProyecto[];
  estadosEmpresa: EstadoEmpresa[];
  fuentes: Fuente[];
  servicios: Servicio[];
  motivosPerdida: MotivoPerdida[];
  tiposActividad: TipoActividad[];
  tiposTarea: TipoTarea[];
}

export interface Empresa {
  id: string;
  nombre: string;
  sitioWeb: string;
  industria: string;
  tamano: string;
  pais: string;
  fuente: Fuente;
  estado: EstadoEmpresa;
  porQueEncaja: string;
  senalDeCompra: string | null;
  fechaAlta: string;
  responsable: string;
  ultimaActividad: string;
  /** Por qué se descartó. Solo en empresas Descartadas creadas o descartadas en el navegador. */
  motivoDescarte?: string | null;
}

export interface Contacto {
  id: string;
  empresaId: string;
  nombre: string;
  puesto: string;
  correo: string;
  telefono: string;
  linkedin: string;
  notas: string;
}

export interface CambioDeEtapa {
  etapa: EtapaAbierta;
  desde: string;
}

export interface Propuesta {
  enlace: string;
  fechaEnvio: string;
  monto: number;
}

export interface Oportunidad {
  id: string;
  empresaId: string;
  contactoId: string;
  nombre: string;
  servicio: Servicio;
  valor: number;
  probabilidad: number;
  etapa: EtapaOportunidad;
  estado: EstadoOportunidad;
  fuente: Fuente;
  historialEtapas: CambioDeEtapa[];
  fechaCreacion: string;
  fechaCierreEstimada: string | null;
  fechaCierre: string | null;
  motivoPerdida: MotivoPerdida | null;
  responsable: string;
  propuesta: Propuesta | null;
  ultimaActividad: string;
  /** Notas libres. Solo en oportunidades editadas en el navegador. */
  notas?: string;
}

export interface Proyecto {
  id: string;
  nombre: string;
  empresaId: string;
  oportunidadId: string | null;
  valor: number;
  etapa: EtapaProyecto;
  fechaInicio: string;
  fechaEntrega: string;
  avance: number;
  responsable: string;
}

export interface Actividad {
  id: string;
  tipo: TipoActividad;
  fecha: string;
  resumen: string;
  oportunidadId: string;
  empresaId: string;
  contactoId: string;
}

export interface Tarea {
  id: string;
  titulo: string;
  tipo: TipoTarea;
  vencimiento: string;
  hora: string | null;
  prioridad: Prioridad;
  estado: EstadoTarea;
  completadaEl: string | null;
  oportunidadId: string | null;
  empresaId: string;
}
