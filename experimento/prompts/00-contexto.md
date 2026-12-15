# Contexto del producto

Estás construyendo un CRM con seguimiento de proyectos para empresas de servicios (estudios, agencias, consultoras). El usuario es quien vende en la empresa. Solo frontend: los datos están en archivos JSON en `data/` y los cambios viven en el estado del navegador. Sin backend ni login. Idioma: español de México. Montos en MXN. La fecha de "hoy" está en `data/config.json`.

## Navegación

Menú lateral con seis entradas: Hoy (inicio, ruta `/`), Métricas (`/metricas`), Empresas (`/empresas`), Pipeline (`/pipeline`), Proyectos (`/proyectos`) y Ajustes (no se construye). El detalle de una oportunidad vive en `/oportunidades/[id]` y se abre desde Pipeline, Hoy y Empresas.

En todas las páginas hay un buscador de empresas, contactos y oportunidades, y un botón Nuevo que abre en un panel lateral los formularios Nueva empresa, Nueva oportunidad, Nueva tarea y Registrar actividad.

## Flujo y estados

- **Empresa:** Identificada (sin contacto) → Con contacto → En proceso (tiene una oportunidad abierta) → Cliente. Se puede descartar desde cualquier estado.
- **Oportunidad:** Por contactar → Contactado → Conversación → Diagnóstico → Propuesta enviada → Negociación → Ganada o Perdida. Se puede marcar como Perdida desde cualquier etapa abierta, siempre con motivo.
- **Proyecto:** Arranque → En curso → Revisión → Entregado. Nace al ganar una oportunidad.

| Etapa | Qué significa | Probabilidad por defecto |
| --- | --- | --- |
| Por contactar | Hay contacto, falta el primer mensaje | 5% |
| Contactado | Primer mensaje enviado, sin respuesta | 10% |
| Conversación | Respondió y hay interés | 20% |
| Diagnóstico | Auditoría o llamada de descubrimiento en curso | 40% |
| Propuesta enviada | Cotización entregada | 60% |
| Negociación | Ajustes de alcance, precio o fechas | 80% |

Motivos de pérdida: Sin respuesta, Sin presupuesto, Eligió a otro proveedor, Lo hará internamente, No es el momento, No encaja.
