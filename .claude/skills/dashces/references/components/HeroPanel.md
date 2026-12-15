<!-- GENERADO por scripts/generate-ai.mjs. No se edita a mano: cambia tokens, metadata o JSDoc y corre npm run ai:generate. -->

# HeroPanel

**Categoría:** compuesto · **Estado:** beta

Bloque destacado `surface-raised` dentro de una tarjeta que resume el estado del widget en una frase grande.

```tsx
import { HeroPanel } from '@dashces/ui';
```

Bloque destacado `surface-raised` dentro de una tarjeta: resume el estado del widget en una frase.

```tsx
<HeroPanel
  label="Próximos pasos · Viernes 15"
  headline="Hoy tienes 4 pendientes."
  secondary="2 ya vencieron."
  action={<IconButton icon={Plus} label="Agregar tarea" variant="primary" size="lg" />}
>
  <ProgressBar label="Tareas de hoy" value={1} max={6} valueText="1 de 6 hechas" />
</HeroPanel>
```

## Cuándo usarlo

- Arriba del widget de próximos pasos: "Hoy tienes 4 pendientes. 2 ya vencieron."
- Resumen de una vista de seguimiento: "Tienes 12 propuestas esperando respuesta."

## Cuándo no usarlo

| Situación | Usa en su lugar |
| --- | --- |
| Mostrar un número con su tendencia. | StatCard |
| Encabezar una tarjeta con un valor grande. | CardHeader con `value` |
| Un aviso temporal tras una acción. | Toast |

## Props

### HeroPanelProps

Además acepta los atributos de `Omit<HTMLAttributes<HTMLDivElement>, 'title'>`.

| Prop | Tipo | Por defecto | Descripción |
| --- | --- | --- | --- |
| `label` | `ReactNode` | **obligatoria** | Etiqueta del bloque ("Próximos pasos · Viernes 15"). Es un encabezado. Obligatoria. |
| `headline` | `ReactNode` | **obligatoria** | Frase principal en tamaño headline ("Hoy tienes 4 pendientes."). Obligatoria. |
| `secondary?` | `ReactNode` | — | Segunda línea de la frase en gris ("2 ya vencieron."). Matiza la primera; no la repite. |
| `action?` | `ReactNode` | — | Acción a la derecha de la etiqueta, normalmente un `IconButton` primary lg ("Agregar tarea"). |
| `children?` | `ReactNode` | — | Contenido bajo la frase, normalmente un `ProgressBar`. |
| `headingLevel?` | `2 \| 3 \| 4` | `2` | Nivel del encabezado de la etiqueta. |
| `ref?` | `Ref<HTMLDivElement>` | — | Referencia al elemento raíz. |

## Anatomía

| Parte | Qué hace |
| --- | --- |
| Etiqueta | Encabezado de 14 en `text-muted`: "Próximos pasos · Viernes 15". |
| Acción | A la derecha de la etiqueta, normalmente IconButton primary lg "Agregar tarea". |
| Frase | Headline (32 bold) en `text`. |
| Segunda línea | Misma tipografía en `text-muted`: matiza la frase. |
| Contenido | Debajo, normalmente un ProgressBar. |

## Variantes

| Variante | Cómo se ve | Cuándo elegirla |
| --- | --- | --- |
| `con progreso` | Frase + barra de progreso. | Cuando hay una meta del día o de la semana. |
| `solo frase` | Sin contenido debajo. | Cuando la frase lo dice todo ("Sin pendientes para hoy."). |

## Estados

| Estado | Cómo se ve |
| --- | --- |
| default | Fondo `surface-raised`, radio de panel (22) y padding de 22. |
| textos largos | La frase se ajusta en varias líneas; la acción se queda arriba a la derecha. |

## Comportamiento

**Mouse**

- El bloque no es interactivo; solo su acción.

**Teclado**

| Teclas | Acción |
| --- | --- |
| `Tab` | Llega a la acción y luego al contenido. |

## Contenido

- La frase habla de tú y en presente: "Hoy tienes 4 pendientes."
- La segunda línea agrega un matiz, no repite: "2 ya vencieron." Concordancia en singular: "1 ya venció."
- La etiqueta dice qué es y cuándo: "Próximos pasos · Viernes 15".

## Accesibilidad

- **Rol:** Sin rol propio; la etiqueta es un encabezado (h2 por defecto).
- **Nombre accesible:** No aplica; la etiqueta funciona como título de la sección.
- **Teclado:** Sin paradas propias.
- **Anuncios:** Ninguno. Si la frase cambia al completar una tarea, el cambio lo comunica el Toast de la acción.

## Reglas de color

- **accent:** Nunca en el bloque. Su ProgressBar usa accent y es el único accent del widget.
- **danger:** Nunca: lo vencido se dice en la segunda línea y se marca en el grupo de tareas.

## Composición

- Primer hijo de `Card inset="compact"` en el widget de próximos pasos, seguido de los TaskGroup.
- Contenido habitual: `ProgressBar` con `valueText` ("1 de 6 hechas").

## Sí y no

| Sí | No |
| --- | --- |
| "Hoy tienes 4 pendientes." + "2 ya vencieron." | Una frase de tres líneas con todos los datos del widget. |
| Un HeroPanel por tarjeta, al inicio. | Apilar varios HeroPanel o usarlo fuera de una tarjeta. |

## Tokens para temas

| Token | Qué controla |
| --- | --- |
| `hero-panel.background / radius / padding` | La caja. |
| `hero-panel.header-gap / content-gap` | Separaciones entre etiqueta, frase y contenido. |
| `hero-panel.label.* / headline.*` | Tipografía y color de etiqueta, frase y segunda línea. |

## Ejemplos en Storybook

| Story | Qué muestra |
| --- | --- |
| [`compuestos-heropanel--with-progress`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/compuestos-heropanel--with-progress) | Frase, acción y progreso. |
| [`compuestos-heropanel--headline-only`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/compuestos-heropanel--headline-only) | Solo frase. |
| [`compuestos-heropanel--all-done`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/compuestos-heropanel--all-done) | Todo hecho. |
| [`compuestos-heropanel--long-headline`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/compuestos-heropanel--long-headline) | Textos largos. |

## Relacionados

- [Card](Card.md)
- [ProgressBar](ProgressBar.md)
- [IconButton](IconButton.md)
- `TaskGroup`
