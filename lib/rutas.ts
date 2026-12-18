// Rutas a los registros. El detalle de empresa vive dentro de /empresas.

export function hrefEmpresa(empresaId: string) {
  return `/empresas?empresa=${encodeURIComponent(empresaId)}`;
}

export function hrefOportunidad(oportunidadId: string) {
  return `/oportunidades/${encodeURIComponent(oportunidadId)}`;
}

export const HREF_EMPRESAS_SIN_CONTACTO = "/empresas?estado=sin-contacto";
