# Pruebas de aceptación
Prueba con fixtures sintéticas y datos de borde. En cada ejecución registra navegador, viewport, versión, resultado observado y limitaciones. Guarda capturas solo de la demo.

| Caso | Acción | Resultado |
|---|---|---|
| Inicio limpio | Abrir sin datos ni conexión a un backend | Importar, crear o explorar demo |
| Doble importación | Seleccionar dos veces el mismo archivo | Cero duplicados y cero pérdidas de ediciones |
| Archivo incorrecto | Importar JSON roto o con IDs repetidos | Error comprensible sin escritura parcial |
| Compra anunciada | Importar compra_intencionada | Fuera de inventario confirmado y regalos |
| Búsqueda | Buscar te para Té, abrir y volver | Resultados y posición preservados |
| Captura | Escribir, cancelar y retomar | Borrador asociado a la fragancia correcta |
| Secado | Añadir una segunda observación al día siguiente | Una sesión y dos entradas ordenadas |
| Edición | Corregir una impresión y recargar | Cambio persistente |
| Respaldo | Exportar, restaurar en entorno limpio | Mismos IDs, relaciones y textos |
| Privacidad | Buscar marcador privado ficticio en HTML compartido | Ausente incluso en código fuente |
| Regalos | Desmarcar deseo y exportar de nuevo | Desaparece en la nueva copia |
| Accesibilidad | Teclado, foco, zoom, movimiento reducido | Todos los flujos esenciales utilizables |
| Fallo local | Simular rechazo de almacenamiento | Mensaje accionable y texto recuperable |

Revisar 320, 390, 768 y 1440 px. Revisar texto largo, cero resultados, fallos de red, imagen ausente y sesión reanudada. En CI separar validación de tipos, lint, pruebas unitarias, build y recorrido en navegador. No afirmar que un flujo se probó si solo se leyó el código.
