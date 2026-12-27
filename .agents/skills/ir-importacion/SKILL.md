---
name: ir-importacion
description: Valida el contexto privado, importa fragancias y conserva incertidumbre y procedencia.
---

# ir-importacion

1. Ejecuta node scripts/check.mjs --private en local. Lee docs/DATOS.md. Usa el JSON como origen y CSV solo para cotejo.
2. Valida todos los campos antes de escribir. Muestra altas, coincidencias, conflictos y estados desconocidos. Asocia por origen e id, nunca por coincidencia difusa automática.
3. Importa desde el selector de archivo del propietario. Conserva fechas originales como texto si representan rangos. Mantén decisiones manuales y separa datos extraídos de inferencias.
4. Haz copia previa y procesa en transacción. Para registros conflictivos permite decidir campo por campo. Evita que una reimportación resucite un descartado.

## Comprobación de salida

Importa dos veces el mismo archivo. La segunda vez hay cero altas. Un JSON corrupto no cambia el estado y los datos reales no se integran en el build.
