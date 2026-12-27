---
name: ir-qa
description: Ejecuta control de calidad funcional, visual, accesible y de privacidad antes de entregar.
---

# ir-qa

1. Lee docs/PRUEBAS.md y elige flujos afectados. Ejecuta verificación del kit, tipos, lint, pruebas y build con el gestor real.
2. Abre la aplicación compilada en navegador. Captura móvil y escritorio con datos ficticios en los estados normal, vacío y error. Busca recortes, foco perdido, saltos y acciones inertes.
3. Comprueba el contenido publicado y las respuestas de red. Usa marcadores ficticios privados para identificar filtraciones sin registrar datos reales.
4. Reproduce cada fallo, corrige la causa y añade regresión. Repite la prueba original. Registra comandos ejecutados y limitaciones del entorno.

## Comprobación de salida

Entrega una matriz breve con resultado, evidencia y pendiente. Nunca reportes éxito en pruebas que no se ejecutaron.
