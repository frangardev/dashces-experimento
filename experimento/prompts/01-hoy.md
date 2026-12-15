# Página: Hoy

Ruta: `/`

Hoy es la página de inicio y responde una pregunta: qué tengo que hacer ahora para mover las ventas.

**Contenido, en este orden:**

1. **Encabezado:** fecha y un resumen de una línea, por ejemplo "5 tareas para hoy · 2 vencidas · 3 oportunidades sin próximo paso".
2. **Tareas**, agrupadas en Vencidas, Hoy y Próximos 7 días. Cada tarea muestra una casilla para completar, título con verbo ("Enviar propuesta a {empresa}"), tipo, registro relacionado como enlace, vencimiento y prioridad.
3. **Oportunidades sin próximo paso:** oportunidades abiertas sin tarea pendiente, con etapa, valor y días sin actividad. Acción: Agendar próximo paso.
4. **Empresas por investigar:** las cinco empresas más recientes en estado Identificada. Acciones: Agregar contacto y Crear tarea "Buscar contacto". Enlace a Empresas filtrada por Sin contacto.

**Acciones:**

- Completar una tarea. Al completarla, se ofrece registrar la actividad y crear la siguiente tarea en el mismo paso.
- Posponer: mañana, la próxima semana o elegir fecha.
- Nueva tarea, desde el encabezado.
- Abrir el registro relacionado.

**Reglas:** toda oportunidad abierta debe tener una tarea pendiente; si no la tiene, aparece en el bloque 3. Las tareas vencidas siempre van primero.

**Estados:** sin tareas para hoy (mensaje y enlace a las oportunidades sin próximo paso), cargando, error al cargar.
