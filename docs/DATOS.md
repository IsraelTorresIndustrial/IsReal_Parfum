# Datos y privacidad
Modelo inicial de un propietario. IndexedDB local con respaldo JSON versionado. Cada origen y navegador tiene su propio almacenamiento. Una URL de preview y producción no comparten registros. Un equipo compartido puede dar acceso a quien use el mismo perfil del navegador. Ofrece exportar y eliminar datos locales con confirmación.

## Importación
Entrada elegida por el propietario desde private/contexto/perfil_olfativo.json. No leerla en tiempo de compilación. Validar objeto raíz, version, fecha_corte, preferencias y lista fragancias. Cada registro contiene id, nombre, estado, afinidad, prioridad, experiencia, notas, confianza y fecha_referencia. Notas son comentarios libres. No tratarlas como pirámide olfativa. Conservar texto y fecha originales. No convertir rangos en fechas exactas. Campos vacíos se presentan como desconocidos.

| Estado de origen | Propiedad | Acción inicial |
|---|---|---|
| poseido | confirmada | Mostrar en colección |
| compra_reportada | compra histórica | Consultar existencia actual |
| probado_no_compra_confirmada | desconocida | Mostrar en probados |
| compra_intencionada | desconocida | Marcar compra por confirmar |
| probado_baja_afinidad | desconocida | Conservar experiencia |
| interes_probar | desconocida | Mostrar en por explorar |
| probado_nombre_incierto | desconocida | Pedir revisar nombre |
| candidato_historico_asistente | desconocida | Mantener sugerencia separada |
| otro | desconocida | Revisar antes de aplicar |

## Entidades
- Fragancia con ID estable, marca, nombre, versión, concentración y procedencia. Conservar alias. ID externo único por origen.
- Frasco con ID independiente, fragancia, formato, cantidad opcional y estado. Desconocido y cero son distintos.
- Ensayo vinculado a fragancia con fecha, zona horaria, soporte y ambiente. Observación hija con instante, etapa, frase literal y valoraciones opcionales.
- Deseo con intención, prioridad, variante, estado, permiso de compartir por defecto falso y comentario público independiente.
- Evidencia con origen, fecha, campo, valor y confianza. Las inferencias se pueden revisar sin sustituir observaciones.
- Exportación privada con versión de esquema, fecha y datos necesarios para recuperar el estado. Escapar texto importado. Evitar HTML sin sanitizar.

## Salida de regalos
Seleccionar solo deseos publicados y confirmados. Construir un objeto nuevo por elemento con nombre, formato solicitado si consta, prioridad pública y comentario para invitado. Sin copiar el resto del registro. Los vínculos opcionales se limitan a https validados. Ningún dato privado en metadatos, respuestas, eventos analíticos o nombres de archivo. Antes de exportar permitir revisar y retirar cada elemento.
