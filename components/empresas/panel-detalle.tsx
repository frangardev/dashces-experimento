"use client";

// Detalle de una empresa: datos, contactos, oportunidades, próximo paso y acciones.
import type { ReactNode } from "react";
import { Button, Drawer, StatusLabel } from "@dashces/ui";
import { Ban, BriefcaseBusiness, ListPlus, Undo2, UserPlus } from "lucide-react";
import type { DatosCrm } from "@/lib/estado";
import { rutaOportunidad, tituloTarea } from "@/lib/consultas";
import { ESTADO_ETIQUETA, etiquetaTamano, haceCuanto, nombrePais } from "@/lib/empresas";
import { formatoMonto } from "@/lib/formato";
import type { Empresa, Tarea } from "@/lib/tipos";
import { EnlaceTexto } from "@/components/enlace";
import { FechaPaso } from "@/components/empresas/fecha-paso";

export interface AccionesEmpresa {
  alAgregarContacto: (e: Empresa) => void;
  alCrearTareaBuscar: (e: Empresa) => void;
  alCrearOportunidad: (e: Empresa) => void;
  alDescartar: (e: Empresa) => void;
  alRecuperar: (e: Empresa) => void;
}

interface Props extends AccionesEmpresa {
  empresa: Empresa | null;
  datos: DatosCrm;
  proximoPaso: Tarea | undefined;
  hoy: string;
  alCerrar: () => void;
}

function Seccion({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-label-strong text-text">{titulo}</h3>
      {children}
    </section>
  );
}

function Dato({ nombre, valor }: { nombre: string; valor: string }) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-caption text-text-muted">{nombre}</dt>
      <dd className="text-label text-text">{valor || <span className="text-text-muted">—</span>}</dd>
    </div>
  );
}

export function PanelDetalle({ empresa, datos, proximoPaso, hoy, alCerrar, ...acciones }: Props) {
  return (
    <Drawer
      open={empresa !== null}
      onOpenChange={(a) => {
        if (!a) alCerrar();
      }}
      title={empresa?.nombre ?? "Empresa"}
      description={empresa ? [empresa.sitioWeb, empresa.industria].filter(Boolean).join(" · ") : undefined}
    >
      {empresa && (
        <Contenido empresa={empresa} datos={datos} proximoPaso={proximoPaso} hoy={hoy} {...acciones} />
      )}
    </Drawer>
  );
}

function Contenido({
  empresa: e,
  datos,
  proximoPaso,
  hoy,
  alAgregarContacto,
  alCrearTareaBuscar,
  alCrearOportunidad,
  alDescartar,
  alRecuperar,
}: Omit<Props, "empresa" | "alCerrar"> & { empresa: Empresa }) {
  const contactos = datos.contactos.filter((c) => c.empresaId === e.id);
  const oportunidades = datos.oportunidades.filter((o) => o.empresaId === e.id);
  const descartada = e.estado === "Descartada";

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <StatusLabel status={ESTADO_ETIQUETA[e.estado]} />
        {descartada && e.motivoDescarte && (
          <p className="text-caption text-text-muted">Motivo: {e.motivoDescarte}</p>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="secondary" icon={UserPlus} onClick={() => alAgregarContacto(e)}>
          Agregar contacto
        </Button>
        {!descartada && (
          <>
            <Button size="sm" variant="secondary" icon={ListPlus} onClick={() => alCrearTareaBuscar(e)}>
              Crear tarea “Buscar contacto”
            </Button>
            {contactos.length > 0 && (
              <Button
                size="sm"
                variant="secondary"
                icon={BriefcaseBusiness}
                onClick={() => alCrearOportunidad(e)}
              >
                Crear oportunidad
              </Button>
            )}
            <Button size="sm" variant="ghost" icon={Ban} onClick={() => alDescartar(e)}>
              Descartar
            </Button>
          </>
        )}
        {descartada && (
          <Button size="sm" variant="secondary" icon={Undo2} onClick={() => alRecuperar(e)}>
            Recuperar
          </Button>
        )}
      </div>

      <dl className="grid grid-cols-2 gap-4">
        <Dato nombre="Tamaño" valor={etiquetaTamano(e.tamano)} />
        <Dato nombre="País" valor={nombrePais(e.pais)} />
        <Dato nombre="Fuente" valor={e.fuente} />
        <Dato nombre="Última actividad" valor={haceCuanto(e.ultimaActividad, hoy)} />
      </dl>

      <Seccion titulo="Por qué encaja">
        <p className="text-label text-text-muted">{e.porQueEncaja || "Todavía no lo has anotado."}</p>
      </Seccion>

      {e.senalDeCompra && (
        <Seccion titulo="Señal de compra">
          <p className="text-label text-text">{e.senalDeCompra}</p>
        </Seccion>
      )}

      <Seccion titulo="Próximo paso">
        {proximoPaso ? (
          <p className="flex flex-col gap-1 text-label text-text">
            {tituloTarea(proximoPaso)}
            <FechaPaso tarea={proximoPaso} hoy={hoy} />
          </p>
        ) : (
          <p className="text-label text-text-muted">Sin próximo paso.</p>
        )}
      </Seccion>

      <Seccion titulo={contactos.length > 0 ? `Contactos · ${contactos.length}` : "Contactos"}>
        {contactos.length === 0 ? (
          <p className="text-label text-text-muted">
            Aún no tienes a quién escribirle. Agrega un contacto para poder crear una oportunidad.
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {contactos.map((c) => (
              <li key={c.id} className="flex flex-col">
                <span className="text-label text-text">{c.nombre}</span>
                <span className="text-caption text-text-muted">
                  {[c.puesto, c.correo, c.telefono].filter(Boolean).join(" · ") || "Sin datos de contacto"}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Seccion>

      <Seccion
        titulo={oportunidades.length > 0 ? `Oportunidades · ${oportunidades.length}` : "Oportunidades"}
      >
        {oportunidades.length === 0 ? (
          <p className="text-label text-text-muted">Sin oportunidades.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {oportunidades.map((o) => (
              <li key={o.id} className="flex flex-col">
                <EnlaceTexto href={rutaOportunidad(o.id)} className="text-label">
                  {o.nombre}
                </EnlaceTexto>
                <span className="text-caption text-text-muted">
                  {o.etapa} · {formatoMonto(o.valor)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Seccion>
    </div>
  );
}
