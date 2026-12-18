// Rutas a los registros. El detalle de empresa vive dentro de /empresas.

export function hrefEmpresa(empresaId: string) {
  return `/empresas?empresa=${encodeURIComponent(empresaId)}`;
}

export function hrefOportunidad(oportunidadId: string) {
  return `/oportunidades/${encodeURIComponent(oportunidadId)}`;
}

export const HREF_EMPRESAS_SIN_CONTACTO = "/empresas?estado=sin-contacto";
export const HREF_EMPRESAS_CON_CONTACTO = "/empresas?estado=con-contacto";

function conFiltros(base: string, filtros: Record<string, string | undefined>): string {
  const params = new URLSearchParams();
  for (const [clave, valor] of Object.entries(filtros)) if (valor) params.set(clave, valor);
  const query = params.toString();
  return query ? `${base}?${query}` : base;
}

/** Pipeline filtrado: `/pipeline?etapa=Diagnóstico`, `/pipeline?fuente=Referido`, `/pipeline?etapa=Perdida&motivo=…`. */
export function hrefPipeline(filtros: { etapa?: string; fuente?: string; motivo?: string }) {
  return conFiltros("/pipeline", filtros);
}
