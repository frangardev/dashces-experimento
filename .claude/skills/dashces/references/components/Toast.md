<!-- GENERADO por scripts/generate-ai.mjs. No se edita a mano: cambia tokens, metadata o JSDoc y corre npm run ai:generate. -->

# Toast

**Categoría:** compuesto · **Estado:** beta

Aviso breve y temporal del resultado de una acción ("Tarea completada"), con acción opcional ("Deshacer"). Se muestra con `useToast()` dentro de `ToastProvider`.

```tsx
import { Toast, ToastProvider } from '@dashces/ui';
```

### Toast

Aviso breve del resultado de una acción. Normalmente se muestra con `useToast()` dentro de `ToastProvider`;
el componente suelto sirve para documentación y pruebas.

```tsx
const { toast } = useToast();
toast({ title: 'Tarea completada', description: 'Llamada de diagnóstico', tone: 'success', action: { label: 'Deshacer', onClick: deshacer } });
```

### ToastProvider

Proveedor de avisos: muestra la pila en la esquina inferior derecha y da `useToast()` a sus hijos.
Ponlo una vez, cerca de la raíz de la app.

```tsx
<ToastProvider><App /></ToastProvider>
```

## Cuándo usarlo

- Confirmar una acción que no tiene otro reflejo visible: "Propuesta enviada".
- Ofrecer deshacer: "Tarea completada · Deshacer".
- Informar un error al guardar (`tone="danger"`).

## Cuándo no usarlo

| Situación | Usa en su lugar |
| --- | --- |
| Un error de un campo del formulario. | La prop `error` del campo (Input, Select) |
| Una lista o vista sin datos. | EmptyState |
| Información que la persona necesita para decidir. | Texto en la vista o un Drawer |

## Props

### ToastProps

Además acepta los atributos de `Omit<HTMLAttributes<HTMLDivElement>, 'title'>`.

| Prop | Tipo | Por defecto | Descripción |
| --- | --- | --- | --- |
| `title` | `string` | **obligatoria** | Qué pasó, en pasado y corto: "Tarea completada", "No se pudo guardar". Obligatorio. |
| `description?` | `ReactNode` | — | Detalle opcional: "Enviar propuesta a Nova Logística". |
| `tone?` | `ToastTone` | `'default'` | Tono. `danger` para errores: ícono `danger` y rol `alert` (se anuncia de inmediato). Los demás usan rol `status` dentro de `ToastProvider`. |
| `action?` | `ToastAction` | — | Acción opcional, normalmente "Deshacer". |
| `onDismiss?` | `() => void` | — | Se llama al cerrar con el botón o con Escape. Sin ella no se muestra el botón de cerrar. |
| `closeLabel?` | `string` | `'Cerrar aviso'` | Nombre accesible del botón de cerrar. |
| `ref?` | `Ref<HTMLDivElement>` | — | Referencia al elemento raíz. |

### ToastProviderProps

| Prop | Tipo | Por defecto | Descripción |
| --- | --- | --- | --- |
| `children` | `ReactNode` | **obligatoria** | La aplicación o la vista. |
| `duration?` | `number` | `5000` | Milisegundos que dura un aviso. Se pausa mientras el mouse o el foco están sobre los avisos. |
| `label?` | `string` | `'Notificaciones'` | Nombre de la región de avisos para lectores de pantalla. |
| `max?` | `number` | `3` | Máximo de avisos visibles a la vez; los más antiguos se descartan. |

## Tipos

| Tipo | Valores | Qué es |
| --- | --- | --- |
| `ToastTone` | `'default' \| 'success' \| 'danger'` | Tono del aviso: define el ícono y, en `danger`, que se anuncie como alerta. |

## Anatomía

| Parte | Qué hace |
| --- | --- |
| Ícono | Info (default), check (success) en `text-muted`; alerta en `danger` (danger). |
| Título | 14 semibold en `text`. |
| Descripción | Opcional, caption en `text`. |
| Acción | Opcional, Button ghost sm. |
| Cerrar | IconButton ghost sm "Cerrar aviso". |
| Pila (ToastProvider) | Esquina inferior derecha, separada 24; máximo 3 avisos. |

## Variantes

| Variante | Cómo se ve | Cuándo elegirla |
| --- | --- | --- |
| `default` | Ícono de información. | Avisos neutros: "Recordatorio creado". |
| `success` | Ícono de check, sin verde. | Una acción salió bien. |
| `danger` | Ícono `danger`, rol `alert`, no se cierra solo. | Algo falló. |

## Estados

| Estado | Cómo se ve |
| --- | --- |
| entrando | Aparece desde abajo con opacidad (duración `base`). |
| pausado | Con el mouse o el foco encima, el tiempo se detiene. |
| cerrándose solo | A los 5 s (prop `duration`); los `danger` esperan a que se cierren. |

## Comportamiento

**Mouse**

- La acción ejecuta `onClick` y cierra el aviso.
- El botón de cerrar lo quita.
- Pasar el mouse sobre la pila pausa el cierre automático.

**Teclado**

| Teclas | Acción |
| --- | --- |
| `Tab` | Llega a la acción y al botón de cerrar. |
| `Escape` | Con el foco dentro de un aviso, lo cierra. |

## Contenido

- Título en pasado y corto: "Tarea completada", "No se pudo guardar".
- Descripción con el objeto: "Llamada de diagnóstico · Pago Claro".
- Errores con el siguiente paso: "Revisa tu conexión e inténtalo de nuevo."
- Acción con un verbo: "Deshacer", "Ver tarea".

## Accesibilidad

- **Rol:** `status` (default y success) o `alert` (danger), dentro de una región "Notificaciones" con `aria-live="polite"`.
- **Nombre accesible:** La región se llama "Notificaciones" (prop `label`).
- **Teclado:** Escape cierra el aviso enfocado. No roba el foco al aparecer.
- **Anuncios:** Los avisos normales se anuncian sin interrumpir; los de error, de inmediato.
- El tiempo se pausa con foco o mouse (WCAG 2.2.1). Los errores no se cierran solos.

## Reglas de color

- **accent:** Nunca.
- **danger:** Solo en el ícono de un aviso `danger`.

## Composición

- `ToastProvider` una vez cerca de la raíz; `useToast().toast({...})` en los manejadores.
- Tras completar una TaskRow: "Tarea completada" con "Deshacer".
- Tras guardar en un Drawer: cerrar el Drawer y mostrar el aviso.

## Sí y no

| Sí | No |
| --- | --- |
| Un aviso por acción. | Un aviso por cada fila de una acción en lote: usa uno con el conteo. |
| Dejar abiertos los errores hasta que se cierren. | Errores que desaparecen antes de leerlos. |

## Tokens para temas

| Token | Qué controla |
| --- | --- |
| `toast.background / border / border-width / radius / padding-x / padding-y / gap / shadow / max-width` | La caja: `surface` con borde `border-strong` para verse sobre canvas y sobre tarjetas. |
| `toast.offset / stack-gap` | Posición de la pila. |
| `toast.title.* / description.*` | Tipografía y color. |
| `toast.icon / icon-danger / icon-size / icon-stroke-width` | Ícono. |
| `toast.transition-duration / transition-easing` | Entrada. |

## Ejemplos en Storybook

| Story | Qué muestra |
| --- | --- |
| [`compuestos-toast--success`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/compuestos-toast--success) | Éxito. |
| [`compuestos-toast--info`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/compuestos-toast--info) | Informativo. |
| [`compuestos-toast--danger`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/compuestos-toast--danger) | Error. |
| [`compuestos-toast--with-undo`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/compuestos-toast--with-undo) | Con "Deshacer". |
| [`compuestos-toast--long-text`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/compuestos-toast--long-text) | Textos largos. |
| [`compuestos-toast--with-provider`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/compuestos-toast--with-provider) | Provider: aparecer, deshacer, Escape y cierre automático. |

## Relacionados

- [Drawer](Drawer.md)
- [Button](Button.md)
- [IconButton](IconButton.md)
- [TaskRow](TaskRow.md)
