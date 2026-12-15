<!-- GENERADO por scripts/generate-ai.mjs. No se edita a mano: cambia tokens, metadata o JSDoc y corre npm run ai:generate. -->

# Drawer

**Categoría:** compuesto · **Estado:** beta

Panel lateral modal para ver o editar un registro sin salir de la vista: detalle de una empresa, formulario de oportunidad.

```tsx
import { Drawer } from '@dashces/ui';
```

Panel lateral modal para ver o editar un registro sin salir de la vista (detalle de una empresa,
formulario de oportunidad). Atrapa el foco, cierra con Escape y devuelve el foco al cerrar.

```tsx
<Drawer open={abierto} onOpenChange={setAbierto} title="Nova Logística" description="Logística · Monterrey"
  footer={<Button onClick={guardar}>Guardar</Button>}>
  …
</Drawer>
```

## Cuándo usarlo

- Abrir el detalle de una empresa desde la tabla o una oportunidad desde el Kanban.
- Un formulario corto (crear oportunidad, registrar llamada) que no merece una página.

## Cuándo no usarlo

| Situación | Usa en su lugar |
| --- | --- |
| Confirmar el resultado de una acción. | Toast |
| Un flujo largo de varios pasos o una vista que se comparte por URL. | Una página propia |
| Mostrar información siempre visible. | Card dentro de la vista |

## Props

### DrawerProps

| Prop | Tipo | Por defecto | Descripción |
| --- | --- | --- | --- |
| `open` | `boolean` | **obligatoria** | Si el panel está abierto. Controlado por el padre. Obligatorio. |
| `onOpenChange` | `(open: boolean) => void` | **obligatoria** | Se llama con `false` al cerrar: botón de cerrar, Escape o clic fuera del panel. Obligatorio. |
| `title` | `string` | **obligatoria** | Título del panel ("Nova Logística", "Nueva oportunidad"). Es su nombre accesible. Obligatorio. |
| `description?` | `ReactNode` | — | Texto bajo el título ("Logística · Monterrey"). Se anuncia como descripción. |
| `children` | `ReactNode` | **obligatoria** | Contenido del panel. Se desplaza si no cabe. |
| `footer?` | `ReactNode` | — | Acciones al pie: `Button` secondary "Cancelar" y primary "Guardar". |
| `closeLabel?` | `string` | `'Cerrar'` | Nombre accesible del botón de cerrar. |
| `closeOnScrimClick?` | `boolean` | `true` | Cerrar al hacer clic en el velo, fuera del panel. |
| `side?` | `'start' \| 'end'` | `'end'` | Borde de la pantalla desde el que sale el panel. - `end`: derecha (en escritura de izquierda a derecha); detalle de un registro, formularios. - `start`: izquierda; navegación en pantallas angostas (AppShell). |
| `className?` | `string` | — | Clases del panel. |

## Anatomía

| Parte | Qué hace |
| --- | --- |
| Velo | `scrim` sobre la vista; clic en él cierra. |
| Panel | `surface`, radio de tarjeta, hasta 480 de ancho, separado 8 de los bordes, sombra `overlay`. |
| Encabezado | Título (h2, 20 semibold), descripción en `text-muted` y botón de cerrar (IconButton ghost sm). |
| Cuerpo | Se desplaza si no cabe. |
| Pie | Opcional, con divisor: "Cancelar" (secondary) y "Guardar" (primary) a la derecha. |

## Variantes

| Variante | Cómo se ve | Cuándo elegirla |
| --- | --- | --- |
| `detalle` | Sin pie. | Consultar un registro. |
| `formulario` | Con pie de acciones. | Crear o editar. |
| `side="start"` | Sale desde la izquierda. | Navegación en pantallas angostas (lo usa AppShell). Para detalle y formularios, el lado por defecto (derecha). |

## Estados

| Estado | Cómo se ve |
| --- | --- |
| cerrado | No se ve ni ocupa espacio. |
| abierto | Entra desde su lado, derecha por defecto (duración `slow`, curva `emphasized`; sin animación con movimiento reducido). |
| contenido largo | Solo el cuerpo se desplaza; encabezado y pie quedan fijos. |

## Comportamiento

**Mouse**

- El botón de cerrar y el clic en el velo llaman a `onOpenChange(false)`.
- Los clics dentro del panel no lo cierran.

**Teclado**

| Teclas | Acción |
| --- | --- |
| `Escape` | Llama a `onOpenChange(false)`. |
| `Tab / Mayús + Tab` | El foco queda dentro del panel. |
| `—` | Al abrir, el foco va al primer elemento enfocable; al cerrar, vuelve al botón que lo abrió. |

## Contenido

- Título = el registro o la acción: "Nova Logística", "Nueva oportunidad".
- Descripción con contexto breve: "Logística · Monterrey".
- Botones del pie con verbo: "Guardar", "Cancelar".

## Accesibilidad

- **Rol:** `dialog` modal (elemento `<dialog>` nativo con `showModal`): el resto de la página queda inerte.
- **Nombre accesible:** El título (aria-labelledby). La descripción se asocia con aria-describedby.
- **Teclado:** Foco atrapado, Escape cierra, el foco vuelve al disparador.
- **Anuncios:** Al abrir, el lector anuncia el diálogo con su título y descripción.

## Reglas de color

- **accent:** Nunca en el panel.
- **danger:** Nunca en el panel; solo en el contenido vencido que muestre.

## Composición

- Detalle de empresa: StatusLabel + StageStepper + TaskGroup + Timeline.
- Formulario: Input, Select, Textarea; Button secondary y primary en el pie.

## Sí y no

| Sí | No |
| --- | --- |
| Un Drawer a la vez. | Abrir un Drawer encima de otro. |
| Guardar y cerrar con un solo botón primary. | Cerrar al guardar sin confirmar con un Toast. |

## Tokens para temas

| Token | Qué controla |
| --- | --- |
| `drawer.width / offset / radius / padding / background / shadow` | El panel. |
| `drawer.scrim` | Velo detrás del panel. |
| `drawer.header-* / body-* / gap` | Espaciado. |
| `drawer.title.* / description.*` | Tipografía y color. |
| `drawer.footer-border / footer-border-width` | Divisor del pie. |
| `drawer.transition-duration / transition-easing` | Entrada. |

## Ejemplos en Storybook

| Story | Qué muestra |
| --- | --- |
| [`compuestos-drawer--default`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/compuestos-drawer--default) | Abrir, Escape y foco de vuelta. |
| [`compuestos-drawer--with-form`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/compuestos-drawer--with-form) | Formulario con pie y foco atrapado. |
| [`compuestos-drawer--close-button`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/compuestos-drawer--close-button) | Cerrar con el botón. |
| [`compuestos-drawer--open-by-default`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/compuestos-drawer--open-by-default) | Abierto, con título largo. |
| [`compuestos-drawer--from-start`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/compuestos-drawer--from-start) | Desde la izquierda. |

## Relacionados

- [Toast](Toast.md)
- [StageStepper](StageStepper.md)
- [Timeline](Timeline.md)
- [Button](Button.md)
- [IconButton](IconButton.md)
- [AppShell](AppShell.md)
