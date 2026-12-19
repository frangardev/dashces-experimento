"use client";

// Agregar empresa: nombre y sitio web obligatorios; lo demás se puede llenar después.
import { useState, type FormEvent } from "react";
import { Button, Drawer, Input, Select, Textarea } from "@dashces/ui";
import { Globe } from "lucide-react";
import { config } from "@/lib/datos";
import type { Empresa, Fuente } from "@/lib/tipos";
import {
  esSitioValido,
  etiquetaTamano,
  limpiarSitio,
  nombrePais,
  PAISES,
  TAMANOS,
} from "@/lib/empresas";
import { opcionesFuente } from "@/components/opciones";

export interface DatosEmpresa {
  nombre: string;
  sitioWeb: string;
  industria: string;
  tamano: string;
  pais: string;
  fuente: Fuente;
  porQueEncaja: string;
  senalDeCompra: string | null;
}

interface Props {
  abierto: boolean;
  empresas: Empresa[];
  industrias: string[];
  alCerrar: () => void;
  alGuardar: (datos: DatosEmpresa) => void;
}

const ID_FORM = "form-agregar-empresa";

export function PanelAgregarEmpresa({ abierto, empresas, industrias, alCerrar, alGuardar }: Props) {
  // Cambia en cada apertura para empezar con el formulario limpio.
  const [version, setVersion] = useState(0);
  const [abiertoAntes, setAbiertoAntes] = useState(abierto);
  if (abierto !== abiertoAntes) {
    setAbiertoAntes(abierto);
    if (abierto) setVersion((v) => v + 1);
  }

  return (
    <Drawer
      open={abierto}
      onOpenChange={(a) => {
        if (!a) alCerrar();
      }}
      title="Agregar empresa"
      description="Solo necesitas el nombre y el sitio web. Lo demás lo puedes completar después."
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={alCerrar}>
            Cancelar
          </Button>
          <Button type="submit" form={ID_FORM}>
            Guardar empresa
          </Button>
        </div>
      }
    >
      <Formulario key={version} empresas={empresas} industrias={industrias} alGuardar={alGuardar} />
    </Drawer>
  );
}

function Formulario({
  empresas,
  industrias,
  alGuardar,
}: Pick<Props, "empresas" | "industrias" | "alGuardar">) {
  const [errores, setErrores] = useState<Record<string, string>>({});

  function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const f = new FormData(evento.currentTarget);
    const leer = (campo: string) => String(f.get(campo) ?? "").trim();
    const nombre = leer("nombre");
    const sitioWeb = limpiarSitio(leer("sitioWeb"));

    const nuevos: Record<string, string> = {};
    if (!nombre) nuevos.nombre = "Escribe el nombre de la empresa";
    if (!sitioWeb) {
      nuevos.sitioWeb = "Escribe el sitio web, como novalogistica.mx";
    } else if (!esSitioValido(sitioWeb)) {
      nuevos.sitioWeb = "Escribe un sitio válido, como novalogistica.mx";
    } else {
      const repetida = empresas.find((e) => limpiarSitio(e.sitioWeb) === sitioWeb);
      if (repetida) nuevos.sitioWeb = `Ya tienes este sitio guardado en ${repetida.nombre}`;
    }
    setErrores(nuevos);
    if (Object.keys(nuevos).length > 0) return;

    alGuardar({
      nombre,
      sitioWeb,
      industria: leer("industria"),
      tamano: leer("tamano"),
      pais: leer("pais"),
      fuente: (leer("fuente") || config.fuentes[0]) as Fuente,
      porQueEncaja: leer("porQueEncaja"),
      senalDeCompra: leer("senalDeCompra") || null,
    });
  }

  return (
    <form id={ID_FORM} onSubmit={guardar} className="flex flex-col gap-4" noValidate>
      <Input label="Nombre" name="nombre" placeholder="Nova Logística" error={errores.nombre} />
      <Input
        label="Sitio web"
        name="sitioWeb"
        type="url"
        icon={Globe}
        placeholder="novalogistica.mx"
        error={errores.sitioWeb}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Industria" name="industria" placeholder="Logística" list="industrias-conocidas" />
        <datalist id="industrias-conocidas">
          {industrias.map((i) => (
            <option key={i} value={i} />
          ))}
        </datalist>
        <Select
          label="Tamaño"
          name="tamano"
          placeholder="Sin definir"
          defaultValue=""
          options={TAMANOS.map((t) => ({ value: t, label: etiquetaTamano(t) }))}
        />
        <Select
          label="País"
          name="pais"
          defaultValue="MX"
          options={PAISES.map((p) => ({ value: p, label: nombrePais(p) }))}
        />
        <Select label="Fuente" name="fuente" options={opcionesFuente} defaultValue={config.fuentes[0]} />
      </div>
      <Textarea
        label="Por qué encaja"
        name="porQueEncaja"
        hint="Qué problema le puedes resolver. Opcional."
      />
      <Input
        label="Señal de compra"
        name="senalDeCompra"
        placeholder="Levantó ronda"
        hint="Un hecho concreto que indique que podría comprar. Opcional."
      />
    </form>
  );
}
