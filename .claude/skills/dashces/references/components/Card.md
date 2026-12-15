<!-- GENERADO por scripts/generate-ai.mjs. No se edita a mano: cambia tokens, metadata o JSDoc y corre npm run ai:generate. -->

# Card

**Categoría:** compuesto · **Estado:** beta

Contenedor de un widget del tablero (`Card`), con encabezado opcional (`CardHeader`: etiqueta o título, valor grande, subtítulo y acciones) y pie (`CardFooter`: nota y enlace).

```tsx
import { Card, CardHeader, CardFooter } from '@dashces/ui';
```

### Card

Contenedor de un widget: fondo `surface`, radio de tarjeta y padding interno de 8.
Si lleva `CardHeader`, su título se vuelve el nombre accesible de la tarjeta.

```tsx
<Card>
  <CardHeader title="Embudo de ventas" value="7.5%" subtitle="de las empresas identificadas terminan en venta" />
  <FunnelChart … />
  <CardFooter>La mayor caída está en Conversación.</CardFooter>
</Card>
```

### CardHeader

Encabezado de `Card`: título (etiqueta o título), valor grande opcional con subtítulo y acciones.

```tsx
<CardHeader title="Leads por fuente" value="28" subtitle="leads nuevos" />
<CardHeader variant="title" title="Empresas" meta="40 empresas" actions={<Button icon={Plus}>Agregar empresa</Button>} />
```

### CardFooter

Pie de `Card`: línea divisoria, nota y acción secundaria. El texto va en `text-muted`;
para resaltar un dato usa `<strong className="text-text">`.

```tsx
<CardFooter><span>6 de 9 esta semana</span><Button variant="ghost" icon={ArrowRight} iconPosition="end">Ver todas</Button></CardFooter>
```

## Cuándo usarlo

- Cada widget de un tablero: embudo de ventas, leads por fuente, próximos pasos, tabla de empresas.
- Agrupar un indicador con su explicación: "7.5% de las empresas identificadas terminan en venta".
- Dar a una tabla o lista un título con su conteo ("Empresas · 40 empresas") y sus acciones ("Agregar empresa").

## Cuándo no usarlo

| Situación | Usa en su lugar |
| --- | --- |
| Un solo indicador con tendencia. | StatCard (ya arma Card + CardHeader + tendencia) |
| Un bloque destacado dentro de otra tarjeta. | HeroPanel |
| Una oportunidad dentro de un tablero por etapas. | DealCard dentro de KanbanBoard |
| Un panel con el detalle de un registro sobre la vista. | Drawer |

## Props

### CardProps

Además acepta los atributos de `HTMLAttributes<HTMLElement>`.

| Prop | Tipo | Por defecto | Descripción |
| --- | --- | --- | --- |
| `as?` | `'section' \| 'article' \| 'div'` | `'section'` | Elemento HTML. `section` para widgets de un tablero, `article` para piezas independientes (la tarjeta de una oportunidad), `div` si solo agrupa visualmente. |
| `inset?` | `CardInset` | `'default'` | Sangría horizontal de `CardHeader` y `CardFooter`. - `default`: 20 en dashces-dark; tarjetas con gráficas o tablas. - `compact`: 14; tarjetas cuyo contenido son filas (TaskRow), para alinear encabezado, filas y pie. |
| `children` | `ReactNode` | **obligatoria** | Contenido: `CardHeader`, el cuerpo (HeroPanel, filas, gráfica, tabla) y `CardFooter`. |
| `ref?` | `Ref<HTMLElement>` | — | Referencia al elemento raíz. |

### CardHeaderProps

Además acepta los atributos de `Omit<HTMLAttributes<HTMLDivElement>, 'title'>`.

| Prop | Tipo | Por defecto | Descripción |
| --- | --- | --- | --- |
| `title` | `ReactNode` | **obligatoria** | Título de la tarjeta ("Embudo de ventas", "Empresas"). Es un encabezado y el nombre accesible de la tarjeta. Obligatorio. |
| `variant?` | `'label' \| 'title'` | `'label'` | Estilo del título. - `label`: etiqueta pequeña en gris sobre un valor grande (KPI, gráficas). - `title`: título de 20 en semibold (tablas, listas). |
| `headingLevel?` | `CardHeadingLevel` | `2` | Nivel del encabezado (`h2`, `h3`, `h4`) según la jerarquía de la página. |
| `meta?` | `ReactNode` | — | Dato junto al título en gris ("40 empresas"). Pensado para `variant="title"`. |
| `value?` | `ReactNode` | — | Valor grande bajo el título ("7.5%", "$1,240,000"). Usa cifras tabulares. |
| `subtitle?` | `ReactNode` | — | Texto junto al valor que lo explica ("de las empresas identificadas terminan en venta · 3 de 40"). |
| `actions?` | `ReactNode` | — | Acciones a la derecha: `IconButton`, `Button`, `SegmentedControl`, `SearchInput`. |
| `ref?` | `Ref<HTMLDivElement>` | — | Referencia al elemento raíz. |

### CardFooterProps

Además acepta los atributos de `HTMLAttributes<HTMLDivElement>`.

| Prop | Tipo | Por defecto | Descripción |
| --- | --- | --- | --- |
| `children` | `ReactNode` | **obligatoria** | Contenido: una nota en gris ("6 de 9 esta semana") y, a la derecha, un `Button` ghost ("Ver todas"). |
| `ref?` | `Ref<HTMLDivElement>` | — | Referencia al elemento raíz. |

## Tipos

| Tipo | Valores | Qué es |
| --- | --- | --- |
| `CardInset` | `'default' \| 'compact'` | Sangría horizontal de encabezado y pie. |
| `CardHeadingLevel` | `2 \| 3 \| 4` | Nivel del encabezado de la tarjeta. |

## Anatomía

| Parte | Qué hace |
| --- | --- |
| Card | Caja `surface` con radio de tarjeta (28) y padding interno de 8. Es `section` por defecto; su título la nombra. |
| CardHeader · título | Encabezado (`h2` por defecto). `label`: 14 en `text-muted`; `title`: 20 semibold en `text`. |
| CardHeader · meta | Dato junto al título en gris: "40 empresas". |
| CardHeader · valor | Número protagonista en `display` (44 bold) con cifras tabulares. |
| CardHeader · subtítulo | Explica el valor, alineado a su línea base: "leads nuevos". |
| CardHeader · acciones | A la derecha: IconButton, Button, SegmentedControl o SearchInput. |
| Cuerpo | Lo que va entre encabezado y pie: HeroPanel, TaskGroup, gráfica, RecordTable. |
| CardFooter | Divisor superior, nota en `text-muted` a la izquierda y acción a la derecha. Se pega al fondo. |

## Variantes

| Variante | Cómo se ve | Cuándo elegirla |
| --- | --- | --- |
| `CardHeader variant="label"` | Etiqueta pequeña en gris sobre un valor grande. | Widgets de indicadores y gráficas. |
| `CardHeader variant="title"` | Título de 20 semibold con meta al lado. | Tablas y listas largas ("Empresas"). |
| `inset="default"` | Sangría de 20 en encabezado y pie. | Tarjetas con gráficas o tablas. |
| `inset="compact"` | Sangría de 14, la misma que el padding de TaskRow. | Tarjetas cuyo contenido son filas, como el widget de próximos pasos. |
| `as` | `section` (por defecto), `article` o `div`. | `div` cuando la tarjeta solo agrupa visualmente y no debe ser una región con nombre. |

## Estados

| Estado | Cómo se ve |
| --- | --- |
| default | Fondo `surface` sobre `canvas`, sin borde ni sombra en dashces-dark. |
| sin encabezado | La tarjeta no tiene nombre accesible; usa `as="div"` o pasa `aria-label`. |
| textos largos | El título y el subtítulo se ajustan en varias líneas; las acciones bajan si no caben. |

## Comportamiento

**Mouse**

- La tarjeta no es interactiva. Sus acciones (IconButton, Button) sí lo son.

**Teclado**

| Teclas | Acción |
| --- | --- |
| `Tab` | Recorre las acciones del encabezado, el contenido y la acción del pie, en ese orden. |

## Contenido

- Título en mayúscula inicial y sin punto: "Embudo de ventas", "Leads por fuente".
- El valor va ya formateado para México: "$1,240,000", "7.5%".
- El subtítulo explica el valor con la base: "de las empresas identificadas terminan en venta · 3 de 40".
- La nota del pie es una conclusión, no una repetición del valor: "La mayor caída está en Conversación".

## Accesibilidad

- **Rol:** `region` (section) o `article`; con `as="div"` no tiene rol.
- **Nombre accesible:** El título de CardHeader (aria-labelledby automático). Sin CardHeader, pasa `aria-label` o usa `as="div"`.
- **Teclado:** No agrega paradas de tabulación propias.
- **Anuncios:** Ninguno.
- Ajusta `headingLevel` para respetar la jerarquía de la página (h2 en un tablero, h3 dentro de un Drawer).

## Reglas de color

- **accent:** Nunca en la tarjeta. Su contenido puede tener un solo accent (barra de progreso, dato clave de una gráfica).
- **danger:** Nunca en la tarjeta; solo en el contenido que marque algo vencido.

## Composición

- Widget de próximos pasos: `Card inset="compact"` > `HeroPanel` + `TaskGroup` + `CardFooter`.
- Tarjeta con gráfica: `CardHeader` (título, valor, subtítulo) + gráfica + `CardFooter` con la conclusión.
- Tabla: `CardHeader variant="title"` con `SearchInput` y `Button`, `FilterTabs`, `RecordTable` y `CardFooter` con "Mostrando 8 de 40".

## Sí y no

| Sí | No |
| --- | --- |
| Un CardHeader por tarjeta, con un título que diga qué muestra. | Poner dos títulos o dejar la tarjeta sin título y sin `aria-label`. |
| Una sola acción primaria por tarjeta. | Llenar el encabezado de botones primarios. |
| Usar `inset="compact"` cuando el contenido son filas de TaskRow. | Desalinear el pie de las filas con la sangría por defecto. |

## Tokens para temas

| Token | Qué controla |
| --- | --- |
| `card.background / radius / inner-padding / shadow` | La caja. |
| `card.inset.default / inset.compact` | Sangría horizontal de encabezado y pie. |
| `card.header.padding-top / padding-bottom / gap / value-gap / subtitle-gap` | Espaciado del encabezado. |
| `card.header.label.* / title.* / meta.* / value.* / subtitle.*` | Tipografía y color de cada texto del encabezado. |
| `card.footer.*` | Padding, divisor (color y grosor), tipografía y color del pie. |

## Ejemplos en Storybook

| Story | Qué muestra |
| --- | --- |
| [`compuestos-card--kpi-header`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/compuestos-card--kpi-header) | Etiqueta, valor grande, subtítulo, acción y pie. |
| [`compuestos-card--title-header`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/compuestos-card--title-header) | Título de tabla con conteo y botón. |
| [`compuestos-card--with-footer-action`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/compuestos-card--with-footer-action) | Sangría compacta y acción en el pie. |
| [`compuestos-card--without-header`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/compuestos-card--without-header) | Tarjeta que solo agrupa. |
| [`compuestos-card--long-texts`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/compuestos-card--long-texts) | Textos largos. |

## Relacionados

- [StatCard](StatCard.md)
- [HeroPanel](HeroPanel.md)
- `TaskGroup`
- [RecordTable](RecordTable.md)
- [Button](Button.md)
- [IconButton](IconButton.md)
