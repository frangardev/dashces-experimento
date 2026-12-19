"use client";

import { useState, type FormEvent } from "react";
import { Button, Drawer, Input, Textarea } from "@dashces/ui";
import { Mail, Phone } from "lucide-react";
import type { Empresa } from "@/lib/tipos";

export interface DatosContacto {
  nombre: string;
  puesto: string;
  correo: string;
  telefono: string;
  linkedin: string;
  notas: string;
}

interface Props {
  empresa: Empresa | null;
  alCerrar: () => void;
  alGuardar: (empresa: Empresa, contacto: DatosContacto) => void;
}

const ID_FORM = "form-agregar-contacto";

export function PanelContacto({ empresa, alCerrar, alGuardar }: Props) {
  return (
    <Drawer
      open={empresa !== null}
      onOpenChange={(abierto) => {
        if (!abierto) alCerrar();
      }}
      title="Agregar contacto"
      description={empresa ? `${empresa.nombre} · ${empresa.industria}` : undefined}
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={alCerrar}>
            Cancelar
          </Button>
          <Button type="submit" form={ID_FORM}>
            Guardar contacto
          </Button>
        </div>
      }
    >
      {empresa && <Formulario key={empresa.id} empresa={empresa} alGuardar={alGuardar} />}
    </Drawer>
  );
}

function Formulario({ empresa, alGuardar }: { empresa: Empresa; alGuardar: Props["alGuardar"] }) {
  const [errores, setErrores] = useState<Record<string, string>>({});

  function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const f = new FormData(evento.currentTarget);
    const leer = (campo: string) => String(f.get(campo) ?? "").trim();
    const contacto: DatosContacto = {
      nombre: leer("nombre"),
      puesto: leer("puesto"),
      correo: leer("correo"),
      telefono: leer("telefono"),
      linkedin: leer("linkedin"),
      notas: leer("notas"),
    };
    const nuevos: Record<string, string> = {};
    if (!contacto.nombre) nuevos.nombre = "Escribe el nombre del contacto";
    if (contacto.correo && !/^\S+@\S+\.\S+$/.test(contacto.correo)) {
      nuevos.correo = "Escribe un correo válido, como ana@empresa.mx";
    }
    setErrores(nuevos);
    if (Object.keys(nuevos).length > 0) return;
    alGuardar(empresa, contacto);
  }

  return (
    <form id={ID_FORM} onSubmit={guardar} className="flex flex-col gap-4" noValidate>
      <Input label="Nombre" name="nombre" placeholder="Ana Torres" error={errores.nombre} />
      <Input label="Puesto" name="puesto" placeholder="Directora de producto" />
      <Input
        label="Correo"
        name="correo"
        type="email"
        icon={Mail}
        placeholder="ana@empresa.mx"
        error={errores.correo}
      />
      <Input label="Teléfono" name="telefono" type="tel" icon={Phone} placeholder="55 1234 5678" />
      <Input label="LinkedIn" name="linkedin" type="url" placeholder="linkedin.com/in/anatorres" />
      <Textarea label="Notas" name="notas" hint="Cómo lo encontraste y por qué es la persona indicada" />
    </form>
  );
}
