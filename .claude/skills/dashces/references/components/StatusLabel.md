<!-- GENERADO por scripts/generate-ai.mjs. No se edita a mano: cambia tokens, metadata o JSDoc y corre npm run ai:generate. -->

# StatusLabel

**Categoría:** base · **Estado:** beta

Punto + texto para el estado comercial de una empresa: sin contacto, con contacto, en proceso, cliente o descartada.

```tsx
import { StatusLabel } from '@dashces/ui';
```

Punto + texto para el estado de una empresa. Cada estado se distingue por la forma del punto
(contorno, relleno, halo) y por el texto, nunca solo por color.

```tsx
<StatusLabel status="in-progress" />
```

## Cuándo usarlo

- Columna "Estado" de la tabla de empresas.
- Encabezado del detalle de una empresa.

## Cuándo no usarlo

| Situación | Usa en su lugar |
| --- | --- |
| Una señal de compra que merece atención. | SignalBadge |
| La etapa de una oportunidad dentro del embudo. | StageStepper |
| Filtrar por estado. | FilterTabs |

## Props

### StatusLabelProps

Además acepta los atributos de `Omit<HTMLAttributes<HTMLSpanElement>, 'children'>`.

| Prop | Tipo | Por defecto | Descripción |
| --- | --- | --- | --- |
| `status` | `CompanyStatus` | **obligatoria** | Estado: `no-contact`, `contacted`, `in-progress`, `client` o `discarded`. |
| `label?` | `string` | — | Texto alternativo al de por defecto (p. ej. "Clienta" o en plural "Clientes"). |

## Tipos

| Tipo | Valores | Qué es |
| --- | --- | --- |
| `CompanyStatus` | `'no-contact' \| 'contacted' \| 'in-progress' \| 'client' \| 'discarded'` | Estado comercial de una empresa o contacto. |

## Anatomía

| Parte | Qué hace |
| --- | --- |
| Punto | De 8. Su forma cambia por estado. |
| Texto | `typography.label` en `text`. |

## Variantes

| Variante | Cómo se ve | Cuándo elegirla |
| --- | --- | --- |
| `no-contact` | Anillo de 1.5 en `text-muted`, sin relleno. Texto "Sin contacto". | Empresa a la que aún no se contacta. |
| `contacted` | Punto relleno `text-muted`. "Con contacto". | Ya hubo contacto, sin oportunidad abierta. |
| `in-progress` | Punto relleno `text`. "En proceso". | Hay una oportunidad abierta. |
| `client` | Punto `text` con halo de 3 en `color.ring`. "Cliente". | Ya compró. |
| `discarded` | Punto `border-strong`. "Descartada". | No es prospecto. |

## Estados

| Estado | Cómo se ve |
| --- | --- |
| default | No es interactivo. |

## Comportamiento

**Mouse**

- No es interactivo.

**Teclado**

| Teclas | Acción |
| --- | --- |
| `—` | No recibe foco. |

## Contenido

- Usa los textos por defecto para que todo el sistema diga lo mismo.
- `label` permite el plural en encabezados ("Clientes").

## Accesibilidad

- **Rol:** Texto.
- **Nombre accesible:** El texto visible; el punto es aria-hidden.
- **Teclado:** No aplica.
- **Anuncios:** El estado se lee como texto.

## Reglas de color

- **accent:** Nunca.
- **danger:** Nunca. "Descartada" no es negativo urgente: es gris.
- Los estados se distinguen por forma (anillo, relleno, halo) y texto, no por color.

## Composición

- En celdas de tabla, alineado a la izquierda.
- En el encabezado de una empresa, junto al nombre.

## Sí y no

| Sí | No |
| --- | --- |
| <StatusLabel status="client" /> | Un SignalBadge ámbar para decir "Cliente". |
| Grises en todos los estados. | Verde para clientes y rojo para descartadas. |

## Tokens para temas

| Token | Qué controla |
| --- | --- |
| `status-label.dot-size / gap / typography / text` | Forma y texto. |
| `status-label.ring-width / halo-width` | Grosores del anillo y del halo. |
| `status-label.{no-contact,contacted,in-progress,client,discarded}.*` | Colores de cada estado. |

## Ejemplos en Storybook

| Story | Qué muestra |
| --- | --- |
| [`base-statuslabel--all-statuses`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/base-statuslabel--all-statuses) | Los cinco estados. |
| [`base-statuslabel--client`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/base-statuslabel--client) | Cliente. |
| [`base-statuslabel--custom-label`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/base-statuslabel--custom-label) | Texto en plural. |

## Relacionados

- [FilterTabs](FilterTabs.md)
- [RecordTable](RecordTable.md)
- [SignalBadge](SignalBadge.md)
