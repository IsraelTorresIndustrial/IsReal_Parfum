---
name: ir-regalos
description: Diseña wishlist y experiencia de invitado para regalos preservando la privacidad.
---

# ir-regalos

1. Empieza con lista privada vacía. El propietario marca explícitamente qué desea recibir, con versión, prioridad y comentario específico para invitados.
2. Construye una proyección desde cero según docs/DATOS.md. Previsualiza exactamente lo compartido. Quita compras pendientes de confirmar y duplicados no solicitados.
3. En modo local exporta una página HTML autónoma con escape de texto, sin scripts ni recursos privados. Advierte que las copias descargadas no se revocan.
4. En fase alojada usa permisos del servidor, enlace revocable, expiración y reservas atómicas con vencimiento. No muestres identidad de quien reserva. Gestiona despublicación al comprar.

## Comprobación de salida

Prueba la página como invitado sin sesión, revisa código fuente y red. Nunca debe incluir notas privadas. Dos reservas simultáneas solo pueden producir una confirmación.
