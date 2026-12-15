<!-- GENERADO por scripts/generate-ai.mjs. No se edita a mano: cambia tokens, metadata o JSDoc y corre npm run ai:generate. -->

# SignalBadge

**Categoría:** base · **Estado:** beta

Badge en accent que señala una intención de compra: la oportunidad más caliente de una lista.

```tsx
import { SignalBadge } from '@dashces/ui';
```

Señal de compra en `accent` (contorno, punto y texto). Es el único accent de su widget:
úsala para la oportunidad más caliente, no para cada fila.

```tsx
<SignalBadge>Pidió cotización</SignalBadge>
```

## Cuándo usarlo

- Junto a la empresa que pidió cotización o abrió la propuesta varias veces.
- En la DealCard con la señal más fuerte del tablero.

## Cuándo no usarlo

| Situación | Usa en su lugar |
| --- | --- |
| El estado normal de una empresa. | StatusLabel |
| Algo vencido o negativo. | Texto en danger en la fecha o el monto |
| Etiquetas o categorías. | Texto en text-muted |

## Props

### SignalBadgeProps

Además acepta los atributos de `HTMLAttributes<HTMLSpanElement>`.

| Prop | Tipo | Por defecto | Descripción |
| --- | --- | --- | --- |
| `children` | `ReactNode` | **obligatoria** | Texto de la señal, corto y concreto: "Pidió cotización", "Abrió la propuesta 3 veces". |

## Anatomía

| Parte | Qué hace |
| --- | --- |
| Contenedor | Pill de 26 con borde `accent-border` (accent al 40 %). |
| Punto | De 6 en `accent`. |
| Texto | `typography.micro` (12, semibold) en `accent`. |

## Variantes

| Variante | Cómo se ve | Cuándo elegirla |
| --- | --- | --- |
| `única` | Contorno, punto y texto accent. | Siempre. |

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

- Hecho concreto y corto (2 a 4 palabras): "Pidió cotización", "Abrió la propuesta 3 veces", "Volvió a escribir".
- Sin signos de exclamación.

## Accesibilidad

- **Rol:** Texto.
- **Nombre accesible:** El texto visible; el punto es aria-hidden.
- **Teclado:** No aplica.
- **Anuncios:** Se lee como texto.

## Reglas de color

- **accent:** Sí: es su propósito. Máximo un SignalBadge por widget o tabla visible; si hay varias señales, marca solo la más fuerte.
- **danger:** Nunca.

## Composición

- Debajo o al lado del nombre de la empresa en una fila; nunca dentro de un botón.

## Sí y no

| Sí | No |
| --- | --- |
| Un SignalBadge en la empresa que pidió cotización hoy. | Un SignalBadge en cada fila de la tabla. |
| "Pidió cotización". | "¡Oportunidad caliente!". |

## Tokens para temas

| Token | Qué controla |
| --- | --- |
| `signal-badge.height / padding-x / gap / radius / border-width` | Forma. |
| `signal-badge.border / text / dot` | Colores (accent). |
| `signal-badge.typography / dot-size` | Texto y punto. |

## Ejemplos en Storybook

| Story | Qué muestra |
| --- | --- |
| [`base-signalbadge--default`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/base-signalbadge--default) | Señal. |
| [`base-signalbadge--in-row`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/base-signalbadge--in-row) | Junto a una empresa. |

## Relacionados

- [StatusLabel](StatusLabel.md)
- `DealCard`
- [RecordTable](RecordTable.md)
