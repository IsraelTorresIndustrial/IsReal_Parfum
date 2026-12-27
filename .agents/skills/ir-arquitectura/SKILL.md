---
name: ir-arquitectura
description: Implementa persistencia local, adaptadores de datos y transición a sincronización segura.
---

# ir-arquitectura

1. Lee docs/DATOS.md. Aísla dominio, repositorio y presentación. Usa TypeScript estricto y esquemas validados. Mantén el acceso a IndexedDB en cliente tras hidratación.
2. Versiona migraciones. Conserva un respaldo exportable y ofrece recuperación ante cuota agotada o base bloqueada. Nunca muestres guardado hasta confirmar la operación.
3. Mantén demo y datos reales en almacenes separados. Prueba cambio de modo sin mezclar registros. Si se elige nube, crea sesión validada y políticas por propietario antes de subir datos.
4. No añadas claves privadas al cliente. Documenta las variables necesarias y el costo de cualquier servicio externo antes de activarlo.

## Comprobación de salida

Prueba lectura, edición, recarga, exportación y restauración sobre un almacén limpio. Verifica igualdad por ID y conserva un ejemplo sintético como fixture.
