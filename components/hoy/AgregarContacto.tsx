"use client";

import { useState, type FormEvent } from "react";
import { Button, Drawer, Input, useToast } from "@dashces/ui";
import { useCrm, useDatosCrm } from "@/lib/estado";
import { agregarContacto } from "@/lib/crm";
import type { Empresa } from "@/lib/tipos";

const ID_FORM = "agregar-contacto";
const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface Props {
  empresa: Empresa | null;
  onCerrar: () => void;
}

export function AgregarContacto({ empresa, onCerrar }: Props) {
  return (
    <Drawer
      open={empresa !== null}
      onOpenChange={(abierto) => !abierto && onCerrar()}
      title="Agregar contacto"
      description={empresa ? `${empresa.nombre} · ${empresa.industria}` : undefined}
      footer={
        <>
          <Button variant="secondary" onClick={onCerrar}>
            Cancelar
          </Button>
          <Button type="submit" form={ID_FORM}>
            Guardar contacto
          </Button>
        </>
      }
    >
      {empresa && <Formulario key={empresa.id} empresa={empresa} onListo={onCerrar} />}
    </Drawer>
  );
}

function Formulario({ empresa, onListo }: { empresa: Empresa; onListo: () => void }) {
  const datos = useDatosCrm();
  const { actualizar, restaurar } = useCrm();
  const { toast } = useToast();
  const [nombre, setNombre] = useState("");
  const [puesto, setPuesto] = useState("");
  const [correo, setCorreo] = useState("");
  const [telefono, setTelefono] = useState("");
  const [linkedin, setLinkedin] = useState("");
  const [enviado, setEnviado] = useState(false);

  const errores = {
    nombre: nombre.trim() ? undefined : "Escribe el nombre del contacto",
    correo: !correo.trim() || CORREO.test(correo.trim()) ? undefined : "Escribe un correo válido, como ana@empresa.mx",
  };

  const guardar = (e: FormEvent) => {
    e.preventDefault();
    setEnviado(true);
    if (errores.nombre || errores.correo) return;
    const previo = datos;
    actualizar((d) =>
      agregarContacto(d, {
        empresaId: empresa.id,
        nombre: nombre.trim(),
        puesto: puesto.trim(),
        correo: correo.trim(),
        telefono: telefono.trim(),
        linkedin: linkedin.trim(),
      }),
    );
    toast({
      title: "Contacto agregado",
      description: `${nombre.trim()} · ${empresa.nombre} pasa a Con contacto`,
      tone: "success",
      action: { label: "Deshacer", onClick: () => restaurar(previo) },
    });
    onListo();
  };

  return (
    <form id={ID_FORM} noValidate onSubmit={guardar} className="flex flex-col gap-4">
      <Input label="Nombre" placeholder="Andrea Ruiz" value={nombre} onChange={(e) => setNombre(e.target.value)} error={enviado ? errores.nombre : undefined} />
      <Input label="Puesto" placeholder="Directora de producto" value={puesto} onChange={(e) => setPuesto(e.target.value)} />
      <Input label="Correo" type="email" placeholder="andrea@empresa.mx" value={correo} onChange={(e) => setCorreo(e.target.value)} error={enviado ? errores.correo : undefined} />
      <Input label="Teléfono" type="tel" placeholder="+52 55 1234 5678" value={telefono} onChange={(e) => setTelefono(e.target.value)} />
      <Input label="LinkedIn" type="url" placeholder="linkedin.com/in/andrearuiz" value={linkedin} onChange={(e) => setLinkedin(e.target.value)} />
    </form>
  );
}
