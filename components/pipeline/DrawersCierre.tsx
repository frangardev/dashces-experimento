"use client";

import { useState } from "react";
import { Button, Checkbox, Drawer, Input, Select, formatAmount } from "@dashces/ui";
import { config } from "@/lib/datos";
import { sumarDias } from "@/lib/fechas";
import { esMotivoPerdida, type TarjetaPipeline } from "@/lib/pipeline";
import type { MotivoPerdida } from "@/lib/tipos";

const ID_GANADA = "form-cerrar-ganada";
const ID_PERDIDA = "form-cerrar-perdida";

/** Duración sugerida de un proyecto nuevo, en días, según el servicio. */
const DURACION: Record<string, number> = {
  Auditoría: 21,
  "Design system": 60,
  "Rediseño de producto": 75,
  Mantenimiento: 90,
};

// ——— Ganada ———

interface PropsGanada {
  tarjeta: TarjetaPipeline | null;
  hoy: string;
  onCerrar: () => void;
  onConfirmar: (t: TarjetaPipeline, valor: number, fechaEntrega: string | null) => void;
}

export function DrawerGanada({ tarjeta, hoy, onCerrar, onConfirmar }: PropsGanada) {
  return (
    <Drawer
      open={tarjeta !== null}
      onOpenChange={(o) => !o && onCerrar()}
      title={tarjeta ? `Ganar ${tarjeta.nombreEmpresa}` : "Marcar como Ganada"}
      description={tarjeta ? `${tarjeta.oportunidad.servicio} · ${tarjeta.oportunidad.etapa}` : undefined}
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onCerrar}>
            Cancelar
          </Button>
          <Button type="submit" form={ID_GANADA}>
            Marcar como Ganada
          </Button>
        </div>
      }
    >
      {tarjeta && <FormGanada key={tarjeta.oportunidad.id} tarjeta={tarjeta} hoy={hoy} onConfirmar={onConfirmar} />}
    </Drawer>
  );
}

function FormGanada({ tarjeta, hoy, onConfirmar }: { tarjeta: TarjetaPipeline; hoy: string; onConfirmar: PropsGanada["onConfirmar"] }) {
  const o = tarjeta.oportunidad;
  const [valor, setValor] = useState(String(o.valor));
  const [crearProyecto, setCrearProyecto] = useState(true);
  const [entrega, setEntrega] = useState(sumarDias(hoy, DURACION[o.servicio] ?? 45));
  const [errores, setErrores] = useState<{ valor?: string; entrega?: string }>({});

  const numero = Number(valor.replace(/[^\d.]/g, ""));
  const cambio = numero > 0 && numero !== o.valor;

  return (
    <form
      id={ID_GANADA}
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        const err: typeof errores = {};
        if (!numero || numero <= 0) err.valor = "Escribe el monto final acordado, en pesos";
        if (crearProyecto && !entrega) err.entrega = "Elige la fecha de entrega estimada";
        else if (crearProyecto && entrega < hoy) err.entrega = "La entrega no puede ser antes de hoy";
        setErrores(err);
        if (Object.keys(err).length) return;
        onConfirmar(tarjeta, numero, crearProyecto ? entrega : null);
      }}
    >
      <Input
        label="Valor final"
        inputMode="numeric"
        hint={cambio ? `Estimado: ${formatAmount(o.valor)} · Final: ${formatAmount(numero)}` : "En pesos, sin IVA. Confírmalo o ajústalo."}
        value={valor}
        error={errores.valor}
        onChange={(e) => setValor(e.target.value)}
        autoFocus
      />
      <fieldset className="flex flex-col gap-4 border-t border-border pt-4">
        <legend className="pb-2 text-label-strong text-text">Proyecto</legend>
        <Checkbox
          label="Crear el proyecto en Arranque"
          checked={crearProyecto}
          onCheckedChange={setCrearProyecto}
        />
        {crearProyecto && (
          <Input
            label="Entrega estimada"
            type="date"
            min={hoy}
            value={entrega}
            error={errores.entrega}
            hint="Puedes ajustarla después en Proyectos"
            onChange={(e) => setEntrega(e.target.value)}
          />
        )}
      </fieldset>
      <p className="rounded-card bg-surface-sunken p-3 text-label text-text-muted">
        {tarjeta.empresa?.estado === "Cliente"
          ? `${tarjeta.nombreEmpresa} ya es cliente.`
          : `${tarjeta.nombreEmpresa} pasará a Cliente.`}{" "}
        La oportunidad sale del tablero y queda en Ganadas.
      </p>
    </form>
  );
}

// ——— Perdida ———

interface PropsPerdida {
  tarjeta: TarjetaPipeline | null;
  onCerrar: () => void;
  onConfirmar: (t: TarjetaPipeline, motivo: MotivoPerdida) => void;
}

export function DrawerPerdida({ tarjeta, onCerrar, onConfirmar }: PropsPerdida) {
  return (
    <Drawer
      open={tarjeta !== null}
      onOpenChange={(o) => !o && onCerrar()}
      title={tarjeta ? `Perder ${tarjeta.nombreEmpresa}` : "Marcar como Perdida"}
      description={
        tarjeta ? `${tarjeta.oportunidad.servicio} · ${formatAmount(tarjeta.oportunidad.valor)} · ${tarjeta.oportunidad.etapa}` : undefined
      }
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onCerrar}>
            Cancelar
          </Button>
          <Button type="submit" form={ID_PERDIDA}>
            Marcar como Perdida
          </Button>
        </div>
      }
    >
      {tarjeta && <FormPerdida key={tarjeta.oportunidad.id} tarjeta={tarjeta} onConfirmar={onConfirmar} />}
    </Drawer>
  );
}

function FormPerdida({ tarjeta, onConfirmar }: { tarjeta: TarjetaPipeline; onConfirmar: PropsPerdida["onConfirmar"] }) {
  const [motivo, setMotivo] = useState("");
  const [error, setError] = useState<string>();

  return (
    <form
      id={ID_PERDIDA}
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!esMotivoPerdida(motivo)) return setError("Elige el motivo: es obligatorio para cerrar como Perdida");
        onConfirmar(tarjeta, motivo);
      }}
    >
      <Select
        label="Motivo"
        placeholder="Elige un motivo"
        options={config.motivosPerdida.map((m) => ({ value: m, label: m }))}
        value={motivo}
        error={error}
        onChange={(e) => {
          setMotivo(e.target.value);
          setError(undefined);
        }}
        autoFocus
      />
      <p className="rounded-card bg-surface-sunken p-3 text-label text-text-muted">
        La oportunidad sale del tablero y queda en Perdidas. El motivo alimenta Métricas.
      </p>
    </form>
  );
}
