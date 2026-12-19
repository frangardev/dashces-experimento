"use client";

// Nueva oportunidad desde Pipeline: empresa existente o nueva, contacto y el primer próximo paso (obligatorio).
import { useState, type FormEvent } from "react";
import { Button, Drawer, Input, SegmentedControl, Select } from "@dashces/ui";
import { config, HOY } from "@/lib/datos";
import type { DatosCrm } from "@/lib/estado";
import { sumarDias } from "@/lib/fechas";
import type { EtapaAbierta, Fuente, Servicio, TipoTarea } from "@/lib/tipos";
import {
  opcionesContacto,
  opcionesEmpresa,
  opcionesEtapa,
  opcionesFuente,
  opcionesServicio,
  opcionesTipoTarea,
} from "@/components/opciones";

export interface DatosNuevaOportunidad {
  empresa: { id: string } | { nombre: string; sitioWeb: string };
  contacto: { id: string } | { nombre: string; puesto: string; correo: string };
  servicio: Servicio;
  valor: number;
  etapa: EtapaAbierta;
  fuente: Fuente;
  fechaCierreEstimada: string | null;
  paso: { titulo: string; tipo: TipoTarea; vencimiento: string };
}

interface Props {
  abierto: boolean;
  datos: DatosCrm;
  alCerrar: () => void;
  alGuardar: (d: DatosNuevaOportunidad) => void;
}

type ModoEmpresa = "existente" | "nueva";

const ID_FORM = "form-pipeline-nueva-oportunidad";
const CONTACTO_NUEVO = "__nuevo";

export function PanelNuevaOportunidad({ abierto, datos, alCerrar, alGuardar }: Props) {
  return (
    <Drawer
      open={abierto}
      onOpenChange={(a) => {
        if (!a) alCerrar();
      }}
      title="Nueva oportunidad"
      description="Toda oportunidad nace con su próximo paso."
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={alCerrar}>
            Cancelar
          </Button>
          <Button type="submit" form={ID_FORM}>
            Crear oportunidad
          </Button>
        </div>
      }
    >
      {/* Se desmonta al cerrar: cada apertura empieza con el formulario limpio. */}
      {abierto && <Formulario datos={datos} alGuardar={alGuardar} />}
    </Drawer>
  );
}

function texto(f: FormData, campo: string): string {
  return String(f.get(campo) ?? "").trim();
}

function Formulario({ datos: d, alGuardar }: Pick<Props, "datos" | "alGuardar">) {
  const [modo, setModo] = useState<ModoEmpresa>("existente");
  const [empresaId, setEmpresaId] = useState("");
  const [contactoId, setContactoId] = useState("");
  const [fuente, setFuente] = useState<string>(config.fuentes[0]);
  const [errores, setErrores] = useState<Record<string, string>>({});

  const contactos = modo === "existente" ? opcionesContacto(d, empresaId) : [];
  const contactoNuevo = modo === "nueva" || contactoId === CONTACTO_NUEVO || (empresaId !== "" && contactos.length === 0);

  function elegirEmpresa(id: string) {
    setEmpresaId(id);
    const empresa = d.empresas.find((e) => e.id === id);
    if (empresa) setFuente(empresa.fuente);
    setContactoId(opcionesContacto(d, id)[0]?.value ?? CONTACTO_NUEVO);
  }

  function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const f = new FormData(evento.currentTarget);
    const nuevos: Record<string, string> = {};

    const nombreEmpresa = texto(f, "empresaNombre");
    if (modo === "existente" && !empresaId) nuevos.empresa = "Elige la empresa";
    if (modo === "nueva" && !nombreEmpresa) nuevos.empresaNombre = "Escribe el nombre de la empresa";
    if (
      modo === "nueva" &&
      nombreEmpresa &&
      d.empresas.some((e) => e.nombre.toLowerCase() === nombreEmpresa.toLowerCase())
    ) {
      nuevos.empresaNombre = "Ya tienes una empresa con ese nombre. Elígela en Existente.";
    }

    const nombreContacto = texto(f, "contactoNombre");
    if (contactoNuevo && !nombreContacto) nuevos.contactoNombre = "Escribe a quién le vas a escribir";

    const valor = Number(texto(f, "valor").replace(/[^\d.]/g, ""));
    if (!valor || valor <= 0) nuevos.valor = "Escribe un valor mayor a $0";

    const cierre = texto(f, "cierre");
    if (cierre && cierre < HOY) nuevos.cierre = "La fecha estimada no puede ser antes de hoy";

    const pasoTitulo = texto(f, "pasoTitulo");
    const pasoFecha = texto(f, "pasoFecha");
    if (!pasoTitulo) nuevos.pasoTitulo = "Escribe el próximo paso, empezando con un verbo";
    if (!pasoFecha) nuevos.pasoFecha = "Elige cuándo lo harás";

    setErrores(nuevos);
    if (Object.keys(nuevos).length > 0) return;

    alGuardar({
      empresa: modo === "existente" ? { id: empresaId } : { nombre: nombreEmpresa, sitioWeb: texto(f, "empresaSitio") },
      contacto: contactoNuevo
        ? { nombre: nombreContacto, puesto: texto(f, "contactoPuesto"), correo: texto(f, "contactoCorreo") }
        : { id: contactoId },
      servicio: texto(f, "servicio") as Servicio,
      valor,
      etapa: texto(f, "etapa") as EtapaAbierta,
      fuente: fuente as Fuente,
      fechaCierreEstimada: cierre || null,
      paso: { titulo: pasoTitulo, tipo: texto(f, "pasoTipo") as TipoTarea, vencimiento: pasoFecha },
    });
  }

  return (
    <form id={ID_FORM} onSubmit={guardar} className="flex flex-col gap-4" noValidate>
      <fieldset className="flex flex-col gap-4">
        <legend className="mb-2 text-label-strong text-text">Empresa</legend>
        <SegmentedControl<ModoEmpresa>
          aria-label="Empresa existente o nueva"
          options={[
            { value: "existente", label: "Existente" },
            { value: "nueva", label: "Nueva" },
          ]}
          value={modo}
          onValueChange={(m) => {
            setModo(m);
            setErrores({});
          }}
        />
        {modo === "existente" ? (
          <Select
            label="Empresa"
            placeholder="Elige una empresa"
            options={opcionesEmpresa(d)}
            value={empresaId}
            onChange={(e) => elegirEmpresa(e.target.value)}
            error={errores.empresa}
          />
        ) : (
          <>
            <Input label="Nombre de la empresa" name="empresaNombre" placeholder="Nova Logística" error={errores.empresaNombre} />
            <Input label="Sitio web" name="empresaSitio" placeholder="novalogistica.mx" hint="Opcional" />
          </>
        )}
      </fieldset>

      <fieldset className="flex flex-col gap-4">
        <legend className="mb-2 text-label-strong text-text">Contacto</legend>
        {modo === "existente" && contactos.length > 0 && (
          <Select
            label="Contacto"
            options={[...contactos, { value: CONTACTO_NUEVO, label: "Agregar un contacto nuevo" }]}
            value={contactoId}
            onChange={(e) => setContactoId(e.target.value)}
          />
        )}
        {modo === "existente" && !empresaId && (
          <p className="text-label text-text-muted">Elige la empresa para ver sus contactos.</p>
        )}
        {contactoNuevo && (
          <>
            <Input
              label="Nombre del contacto"
              name="contactoNombre"
              placeholder="Laura Méndez"
              error={errores.contactoNombre}
              hint={modo === "existente" && contactos.length === 0 ? "Esta empresa aún no tiene contactos" : undefined}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Puesto" name="contactoPuesto" placeholder="Directora de producto" hint="Opcional" />
              <Input label="Correo" name="contactoCorreo" type="email" hint="Opcional" />
            </div>
          </>
        )}
      </fieldset>

      <fieldset className="flex flex-col gap-4">
        <legend className="mb-2 text-label-strong text-text">Oportunidad</legend>
        <Select label="Servicio" name="servicio" options={opcionesServicio} defaultValue={config.servicios[0]} />
        <Input
          label="Valor"
          name="valor"
          inputMode="decimal"
          placeholder="120,000"
          hint="Monto sin IVA, en pesos"
          error={errores.valor}
        />
        <Select
          label="Etapa inicial"
          name="etapa"
          options={opcionesEtapa}
          defaultValue={config.etapas[0]}
          hint="La probabilidad se asigna según la etapa"
        />
        <Select
          label="Fuente"
          options={opcionesFuente}
          value={fuente}
          onChange={(e) => setFuente(e.target.value)}
        />
        <Input
          label="Fecha estimada de cierre"
          name="cierre"
          type="date"
          min={HOY}
          defaultValue={sumarDias(HOY, 45)}
          hint="Opcional"
          error={errores.cierre}
        />
      </fieldset>

      <fieldset className="flex flex-col gap-4">
        <legend className="mb-2 text-label-strong text-text">Primer próximo paso</legend>
        <Input
          label="Próximo paso"
          name="pasoTitulo"
          placeholder="Enviar primer mensaje por LinkedIn"
          hint="Empieza con un verbo"
          error={errores.pasoTitulo}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Select label="Tipo" name="pasoTipo" options={opcionesTipoTarea} defaultValue="seguimiento" />
          <Input
            label="Fecha"
            name="pasoFecha"
            type="date"
            defaultValue={sumarDias(HOY, 1)}
            error={errores.pasoFecha}
          />
        </div>
      </fieldset>
    </form>
  );
}
