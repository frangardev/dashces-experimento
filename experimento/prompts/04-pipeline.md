# Página: Pipeline

Ruta: `/pipeline`

Pipeline es un tablero kanban de las oportunidades abiertas, con el valor de cada etapa a la vista.

**Contenido:**

1. **Encabezado:** valor abierto total, valor ponderado, número de oportunidades y botón Nueva oportunidad.
2. **Filtros:** servicio, fuente, responsable, rango de valor y búsqueda.
3. **Columnas:** las seis etapas abiertas, de Por contactar a Negociación. Cada columna muestra su nombre, número de oportunidades y valor total en MXN.
4. **Tarjeta de oportunidad:** empresa, servicio, valor, días en la etapa y próximo paso con fecha, o el aviso "Sin próximo paso". Lleva una marca de estancada si pasa más de 14 días sin actividad.
5. **Cerradas:** Ganadas y Perdidas no son columnas. Se consultan con un filtro aparte.

**Interacciones:**

- Arrastrar una tarjeta a otra etapa cambia su etapa y le asigna la probabilidad por defecto de esa etapa.
- Al arrastrar aparecen dos zonas al pie del tablero, Ganada y Perdida. También se puede cerrar desde el menú de la tarjeta.
- Marcar como Perdida pide el motivo, que es obligatorio.
- Marcar como Ganada pide confirmar el valor final y ofrece crear el proyecto.
- Un clic en la tarjeta abre su detalle.
- Nueva oportunidad, en panel lateral: empresa (existente o nueva), contacto, servicio, valor, etapa inicial, fuente, fecha estimada de cierre y el primer próximo paso, que es obligatorio.

**Estados:** columna vacía, pipeline vacío (ofrece crear la primera oportunidad o ir a Empresas), cargando, error. Los cambios viven solo en el estado del navegador.
