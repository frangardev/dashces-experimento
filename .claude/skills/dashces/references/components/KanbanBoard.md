<!-- GENERADO por scripts/generate-ai.mjs. No se edita a mano: cambia tokens, metadata o JSDoc y corre npm run ai:generate. -->

# KanbanBoard

**Categoría:** compuesto · **Estado:** beta

Tablero de oportunidades por etapa (`KanbanBoard`) con tarjetas de oportunidad (`DealCard`) que se mueven arrastrando o con Alt + flechas.

```tsx
import { DealCard, KanbanBoard } from '@dashces/ui';
```

### DealCard

Tarjeta de una oportunidad: nombre, empresa, monto, próximo paso, responsable y señal de compra.
Se usa dentro de `KanbanBoard`, aunque también funciona sola.

```tsx
<DealCard title="Rediseño de sitio web" company="Nova Logística" amount={120000} nextStep="Enviar propuesta" due="Ayer" overdue owner="Ana Torres" />
```

### KanbanBoard

Tablero de oportunidades por etapa. Las tarjetas se mueven arrastrando o con Alt + flechas;
el cambio se anuncia a lectores de pantalla. En pantallas angostas el tablero se desplaza en horizontal.

```tsx
<KanbanBoard label="Oportunidades por etapa" columns={etapas} deals={oportunidades}
  onMoveDeal={(id, etapa) => mover(id, etapa)} onOpenDeal={abrir} />
```

## Cuándo usarlo

- Seguir el pipeline de ventas: cuántas oportunidades y cuánto dinero hay en cada etapa.
- Mover una oportunidad a la siguiente etapa después de una llamada o una propuesta.

## Cuándo no usarlo

| Situación | Usa en su lugar |
| --- | --- |
| Comparar muchas oportunidades por columnas (monto, fecha, responsable). | RecordTable |
| Ver la conversión entre etapas. | FunnelChart (paso 4) |
| Ver la etapa de una sola oportunidad. | StageStepper |

## Props

### DealCardProps

Además acepta los atributos de `Omit<HTMLAttributes<HTMLElement>, 'title'>`.

| Prop | Tipo | Por defecto | Descripción |
| --- | --- | --- | --- |
| `title` | `string` | **obligatoria** | Nombre de la oportunidad ("Rediseño de sitio web"). Obligatorio. |
| `company` | `string` | **obligatoria** | Empresa ("Nova Logística"). Obligatorio. |
| `amount?` | `number` | — | Monto estimado, como número. Se muestra con `formatAmount`. |
| `currency?` | `string` | `'MXN'` | Moneda ISO 4217 del monto. |
| `nextStep?` | `string` | — | Próximo paso, en infinitivo ("Enviar propuesta"). |
| `due?` | `string` | — | Cuándo vence el próximo paso ("Ayer", "Lun 18"). |
| `overdue?` | `boolean` | `false` | El próximo paso venció: la fecha usa `danger`, el único color de la tarjeta además del accent de la señal. |
| `owner?` | `string` | — | Nombre de la persona responsable; se muestra su `Avatar`. |
| `signal?` | `string` | — | Señal de compra ("Levantó ronda"). Usa accent: máximo una por tarjeta. |
| `onOpen?` | `() => void` | — | Al abrir la oportunidad (clic o Enter en el título). Si existe, el título es un botón que cubre la tarjeta. |
| `openDescribedBy?` | `string` | — | Id de un texto que describe el botón del título (por ejemplo, las instrucciones para moverla). |
| `ref?` | `Ref<HTMLElement>` | — | Referencia al `<article>`. |

### KanbanBoardProps

Además acepta los atributos de `Omit<HTMLAttributes<HTMLDivElement>, 'children'>`.

| Prop | Tipo | Por defecto | Descripción |
| --- | --- | --- | --- |
| `label` | `string` | **obligatoria** | Nombre accesible del tablero ("Oportunidades por etapa"). Obligatorio. |
| `columns` | `KanbanColumn[]` | **obligatoria** | Columnas en orden. Obligatorio. |
| `deals` | `KanbanDeal[]` | **obligatoria** | Oportunidades; cada una aparece en la columna de su `stageId`. Obligatorio. |
| `onMoveDeal?` | `(dealId: string, toStageId: string) => void` | — | Se llama al mover una oportunidad a otra etapa (arrastrar y soltar, o Alt + flechas con el teclado). El padre actualiza `deals`. Sin esta prop el tablero es de solo lectura. |
| `onOpenDeal?` | `(dealId: string) => void` | — | Se llama al abrir una oportunidad (clic o Enter en su título). |
| `emptyColumnLabel?` | `string` | `'Sin oportunidades'` | Texto de una columna sin oportunidades. |
| `columnMeta?` | `(column: KanbanColumn, deals: KanbanDeal[]) => ReactNode` | — | Texto bajo el título de cada columna. Por defecto: conteo y suma de montos ("3 · $245,000"). |
| `moveInstructions?` | `string` | `'Alt + flecha izquierda o derecha para cambiar de etapa.'` | Instrucción para mover con el teclado (se anuncia al enfocar una tarjeta). |
| `moveAnnouncement?` | `(deal: KanbanDeal, column: KanbanColumn) => string` | — | Mensaje que se anuncia al mover. Por defecto: "Nova Logística pasó a Propuesta.". |
| `ref?` | `Ref<HTMLDivElement>` | — | Referencia al contenedor con scroll. |

## Anatomía

| Parte | Qué hace |
| --- | --- |
| Región con scroll | Contenedor con nombre; se desplaza en horizontal. |
| Columna | Caja `surface` de 288 de ancho con radio de tarjeta: título de etapa y meta ("3 · $245,000"). |
| DealCard | Fondo `surface-raised`, radio 16: nombre, empresa, señal, próximo paso, monto y responsable. |
| Columna vacía | "Sin oportunidades" en `text-muted`. |
| Avisos | Región `status` oculta que anuncia los movimientos. |

## Variantes

| Variante | Cómo se ve | Cuándo elegirla |
| --- | --- | --- |
| `solo lectura` | Sin `onMoveDeal` ni `onOpenDeal`: tarjetas sin botones. | Reportes. |
| `con apertura` | `onOpenDeal`: el nombre de cada tarjeta es un botón que la cubre. | Abrir el detalle en un Drawer. |
| `movible` | `onMoveDeal`: arrastrar y soltar o Alt + flechas. | Gestión diaria del pipeline. |
| `DealCard suelta` | La tarjeta sin tablero. | Destacar una oportunidad en otra vista. |

## Estados

| Estado | Cómo se ve |
| --- | --- |
| hover / foco | Con `onOpen`, el cursor es de enlace en toda la tarjeta; con teclado aparece el anillo `focus-ring` alrededor de la tarjeta. |
| arrastrando | La tarjeta baja a opacidad 0.4 y la columna de destino toma `surface-hover`. |
| próximo paso vencido | La fecha dice "Vencido: Ayer" en `danger`. |
| columna vacía | Texto "Sin oportunidades". |

## Comportamiento

**Mouse**

- Arrastrar una tarjeta a otra columna llama a `onMoveDeal(id, etapa)`. El padre actualiza `deals`.
- Clic en la tarjeta (en cualquier parte) llama a `onOpenDeal(id)`.

**Teclado**

| Teclas | Acción |
| --- | --- |
| `Tab` | Enfoca la región y luego cada tarjeta. |
| `Enter / Espacio` | Abre la oportunidad. |
| `Alt + →  /  Alt + ←` | Mueve la tarjeta a la etapa siguiente o anterior; el foco la sigue y se anuncia "Pago Claro pasó a Propuesta." |

## Contenido

- Nombre de la oportunidad = qué se vende ("Portal de clientes"); la empresa va abajo.
- Montos sin decimales en pesos: "$120,000". La meta de la columna suma los montos: "3 · $245,000".
- Próximo paso en infinitivo con fecha corta: "Enviar propuesta · Ayer".

## Accesibilidad

- **Rol:** Región con nombre; cada columna es una `region` con encabezado h3; las tarjetas son `article` en una lista.
- **Nombre accesible:** `label` para el tablero; el título de etapa para cada columna; el nombre de la oportunidad para su botón.
- **Teclado:** Mover no depende del mouse: Alt + flechas en el botón de la tarjeta.
- **Anuncios:** Cada movimiento se anuncia en una región `status`. Las instrucciones se leen como descripción del botón.

## Reglas de color

- **accent:** Solo en la señal de compra (SignalBadge) de una tarjeta, máximo una por tarjeta.
- **danger:** Solo en la fecha de un próximo paso vencido.

## Composición

- A pantalla completa en la vista de pipeline, debajo de un PageHeader con SegmentedControl de periodo.
- `onOpenDeal` abre un Drawer con StageStepper y Timeline.
- Avatar del responsable y SignalBadge dentro de la tarjeta.

## Sí y no

| Sí | No |
| --- | --- |
| Actualizar `deals` en `onMoveDeal` para que la tarjeta cambie de columna. | Mover la tarjeta en el DOM a mano. |
| Usar las mismas etapas que el embudo. | Columnas con nombres distintos a los del resto del CRM. |
| Una señal por tarjeta. | Varias SignalBadge o un fondo ámbar en la tarjeta. |

## Tokens para temas

| Token | Qué controla |
| --- | --- |
| `kanban-board.gap / column-width / column-background / column-radius / column-padding / column-gap` | Columnas. |
| `kanban-board.header-* / empty.*` | Encabezado y vacío de columna. |
| `kanban-board.drop-background` | Columna de destino al arrastrar. |
| `deal-card.background / radius / padding / gap` | Caja de la tarjeta. |
| `deal-card.title.* / company.* / amount.* / due.*` | Tipografía y color (incluye `due.overdue-text`). |
| `deal-card.dragging-opacity` | Opacidad mientras se arrastra. |

## Ejemplos en Storybook

| Story | Qué muestra |
| --- | --- |
| [`compuestos-kanbanboard--read-only`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/compuestos-kanbanboard--read-only) | Solo lectura, con columna vacía y vencido. |
| [`compuestos-kanbanboard--keyboard-move`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/compuestos-kanbanboard--keyboard-move) | Mover con Alt + flechas y abrir con Enter. |
| [`compuestos-kanbanboard--open-with-mouse`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/compuestos-kanbanboard--open-with-mouse) | Abrir con clic en la tarjeta. |
| [`compuestos-kanbanboard--many-deals`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/compuestos-kanbanboard--many-deals) | Muchas tarjetas. |
| [`compuestos-kanbanboard--single-deal-card`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/compuestos-kanbanboard--single-deal-card) | DealCard suelta con textos largos. |

## Relacionados

- [StageStepper](StageStepper.md)
- [Avatar](Avatar.md)
- [SignalBadge](SignalBadge.md)
- [Drawer](Drawer.md)
- [RecordTable](RecordTable.md)
