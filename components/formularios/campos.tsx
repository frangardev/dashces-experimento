// Piezas básicas de formulario.

export const claseInput =
  "w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-xs placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:bg-slate-50 disabled:text-slate-500";

export function Campo({
  etiqueta,
  htmlFor,
  ayuda,
  requerido,
  children,
}: {
  etiqueta: string;
  htmlFor: string;
  ayuda?: string;
  requerido?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1">
      <label htmlFor={htmlFor} className="block text-sm font-medium text-slate-700">
        {etiqueta}
        {requerido && <span className="text-red-600"> *</span>}
      </label>
      {children}
      {ayuda && <p className="text-xs text-slate-500">{ayuda}</p>}
    </div>
  );
}

export function Seccion({
  titulo,
  children,
  accion,
}: {
  titulo: string;
  children: React.ReactNode;
  accion?: React.ReactNode;
}) {
  return (
    <fieldset className="space-y-3 rounded-lg border border-slate-200 p-4">
      <div className="flex items-center justify-between gap-2">
        <legend className="text-sm font-semibold text-slate-900">{titulo}</legend>
        {accion}
      </div>
      {children}
    </fieldset>
  );
}

export function Botones({
  textoEnviar,
  onCancelar,
  deshabilitado,
}: {
  textoEnviar: string;
  onCancelar: () => void;
  deshabilitado?: boolean;
}) {
  return (
    <div className="sticky bottom-0 -mx-6 mt-6 flex justify-end gap-2 border-t border-slate-200 bg-white px-6 py-4">
      <button type="button" onClick={onCancelar} className="boton-secundario">
        Cancelar
      </button>
      <button type="submit" disabled={deshabilitado} className="boton-primario">
        {textoEnviar}
      </button>
    </div>
  );
}

export function ErrorFormulario({ mensaje }: { mensaje: string | null }) {
  if (!mensaje) return null;
  return (
    <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
      {mensaje}
    </p>
  );
}
