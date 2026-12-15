# Página: Métricas

Ruta: `/metricas`

Métricas muestra la salud comercial del periodo y señala la etapa donde más oportunidades se pierden.

**Filtro de periodo:** este mes, últimos 3 meses, este año. Cada indicador se compara con el periodo anterior.

**Contenido, en este orden:**

1. **Indicadores principales**, cada uno con su variación contra el periodo anterior:
    - Empresas identificadas en el periodo.
    - Leads nuevos: oportunidades creadas en el periodo.
    - Tasa de respuesta: oportunidades que pasan de Contactado a Conversación.
    - Tasa de cierre: ganadas entre cerradas (ganadas más perdidas).
    - Ingresos ganados contra la meta mensual.
    - Pipeline abierto: valor total y valor ponderado (valor por probabilidad).
    - Ciclo de venta: días promedio desde que se crea una oportunidad hasta que se gana.
2. **Embudo completo:** cuántas empresas u oportunidades llegaron a cada paso y qué porcentaje pasó al siguiente. Pasos: Empresas identificadas, Con contacto, Contactado, Conversación, Diagnóstico, Propuesta enviada, Ganada. La caída más grande se destaca.
3. **Diagnóstico:** de uno a tres mensajes generados con reglas, no con IA. Formatos: "La mayor caída está entre {etapa} y {etapa siguiente}: pasan {n} de cada 10", "Las oportunidades pasan {n} días en {etapa}, el doble que el promedio", "{fuente} cierra {n} veces más que {otra fuente}".
4. **Por fuente:** leads, tasa de cierre e ingresos de cada fuente, para saber qué canal trae mejores clientes.
5. **Tiempo en cada etapa:** días promedio por etapa, para encontrar cuellos de botella.
6. **Motivos de pérdida:** ranking de motivos con número de oportunidades y valor perdido.
7. **Tendencia:** leads nuevos y oportunidades ganadas por mes, últimos 6 meses.
8. **Disciplina de seguimiento:** tareas vencidas y oportunidades sin próximo paso, con enlace a Hoy.

**Acciones:** cambiar el periodo. Un clic en una etapa del embudo, una fuente o un motivo abre Pipeline o Empresas filtrado por ese valor.

**Estados:** sin datos suficientes en el periodo (explica cuántas oportunidades hacen falta para calcular tasas), cargando, error.
