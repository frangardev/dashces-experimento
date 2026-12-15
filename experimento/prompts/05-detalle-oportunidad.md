# Página: Detalle de oportunidad

Ruta: `/oportunidades/[id]` (por ejemplo `/oportunidades/opp-001`)

El detalle reúne en una pantalla todo lo necesario para decidir el siguiente movimiento de una oportunidad.

**Contenido:**

1. **Encabezado:** nombre, empresa (enlace), valor, probabilidad, fecha estimada de cierre y responsable. Acciones: Marcar como ganada, Marcar como perdida, Editar.
2. **Indicador de etapas:** las seis etapas abiertas, con la actual marcada y los días que la oportunidad pasó en cada una. Un clic en una etapa la cambia.
3. **Próximo paso:** la tarea pendiente más cercana, con Completar y Posponer. Si no hay, un aviso con el botón Agendar próximo paso.
4. **Historial de actividades** (columna principal): de la más reciente a la más antigua, con filtro por tipo y el botón Registrar actividad (tipo, fecha, resumen, contacto).
5. **Columna lateral:** contactos de la empresa (nombre, puesto, canales), datos de la oportunidad (servicio, fuente, fecha de creación, cierre estimado), propuesta (archivo o enlace, fecha de envío, monto) y notas.

**Estados:** sin actividades, oportunidad cerrada (solo lectura, con su resultado y el valor o el motivo), no encontrada, cargando, error.
