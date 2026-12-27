---
name: ir-entrega
description: Prepara GitHub, revisión por rama, previews de Vercel y recuperación de versiones.
---

# ir-entrega

1. Consulta docs/ENTREGA.md. Inspecciona git status, remotos, rama y archivos rastreados. Conserva cambios existentes y excluye private, .env y capturas privadas.
2. Agrupa cambios por tarea. Prepara resumen del PR con evidencia sintética, pruebas y migraciones. Revisa staged y package lock antes de subir.
3. Si tienes autorización para publicar, verifica destino y rama de producción. Prueba preview con datos ficticios. Comprueba que el proyecto no dependa de archivos locales ignorados.
4. Tras aprobar producción registra commit, URL y método de reversión. Si falla, distingue código de migración y protege datos antes de revertir.

## Comprobación de salida

Un clon limpio puede compilar sin la carpeta privada. Quedan documentadas la versión y validación de cada entorno sin revelar secretos.
