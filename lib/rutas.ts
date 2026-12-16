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
} as const;
