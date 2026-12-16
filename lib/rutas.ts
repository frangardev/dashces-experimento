// Rutas compartidas entre páginas, para que los enlaces sean consistentes.

export const rutas = {
  hoy: "/",
  metricas: "/metricas",
  empresas: "/empresas",
  pipeline: "/pipeline",
  proyectos: "/proyectos",
  oportunidad: (id: string) => `/oportunidades/${id}`,
  /** Empresas con una empresa seleccionada (la página Empresas abre su ficha). */
  empresa: (id: string) => `/empresas?empresa=${encodeURIComponent(id)}`,
  /** Empresas filtrada por estado Identificada (sin contacto). */
  empresasSinContacto: "/empresas?filtro=sin-contacto",
  /** Empresas filtrada por estado ("Identificada", "Con contacto", …). */
  empresasPorEstado: (estado: string) => `/empresas?estado=${encodeURIComponent(estado)}`,
  /** Pipeline filtrado por etapa ("Contactado", …, "Ganada", "Perdida"). */
  pipelinePorEtapa: (etapa: string) => `/pipeline?etapa=${encodeURIComponent(etapa)}`,
  /** Pipeline filtrado por fuente. */
  pipelinePorFuente: (fuente: string) => `/pipeline?fuente=${encodeURIComponent(fuente)}`,
  /** Pipeline con las perdidas por un motivo. */
  pipelinePorMotivo: (motivo: string) =>
    `/pipeline?etapa=Perdida&motivo=${encodeURIComponent(motivo)}`,
} as const;
