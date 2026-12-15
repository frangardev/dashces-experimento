# Página: Empresas

Ruta: `/empresas`

Empresas guarda cualquier empresa que podría necesitar tus servicios, aunque todavía no tengas a quién escribirle.

**Estados de empresa:** Identificada (sin contacto), Con contacto, En proceso (tiene una oportunidad abierta), Cliente, Descartada.

**Contenido:**

1. **Encabezado:** título, número total de empresas y botón Agregar empresa.
2. **Filtros rápidos por estado**, con su conteo: Todas, Sin contacto, Con contacto, En proceso, Clientes, Descartadas.
3. **Barra de filtros:** búsqueda por nombre, industria, país, tamaño y fuente. Orden por fecha de alta o por última actividad.
4. **Tabla**, una fila por empresa: nombre y sitio web, industria, tamaño, país, fuente, estado, número de contactos, por qué encaja (recortado), última actividad y próximo paso.

**Acciones:**

- Agregar empresa, en panel lateral. Obligatorios: nombre y sitio web. Opcionales: industria, tamaño, país, fuente, por qué encaja y señal de compra. Debe tomar menos de un minuto.
- Por fila: Agregar contacto, Crear tarea "Buscar contacto", Crear oportunidad (solo con al menos un contacto), Descartar con motivo.
- En lote: cambiar estado y crear tareas "Buscar contacto" para varias empresas.

**Reglas de estado:** el primer contacto cambia la empresa a Con contacto; la primera oportunidad abierta, a En proceso; una oportunidad ganada, a Cliente.

**Estados de la página:** vacía (explica para qué sirve y ofrece agregar la primera empresa), sin resultados para los filtros, cargando, error.
