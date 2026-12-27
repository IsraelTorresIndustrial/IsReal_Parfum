# IsReal Parfum · Botanical Noir
Kit de arranque para una aplicación nueva. Incluye decisiones de diseño, procedimientos y recursos. Antigravity construirá la aplicación durante la primera sesión.

1. Descomprime el ZIP íntegro. Abre IsReal-Parfum como raíz del espacio de trabajo, incluyendo .agents, AGENTS.md y design. Si partes de un proyecto existente, combina carpetas revisando diferencias y conserva tus reglas de Git.
2. Pega PROMPT_IsReal_Antigravity.md en el chat de Antigravity con modo de edición local. El agente comprueba Node, el kit y las dependencias. Si falta Node, instala una versión LTS compatible antes de generar el proyecto.
3. Comprueba las skills en Customizations. Puedes ejecutar /ir-qa o /ir-direccion-visual. Si no aparecen, revisa que abriste la carpeta correcta y que se extrajeron los archivos ocultos.
4. Cuando la app local esté lista, usa Importar en tu navegador y selecciona private/contexto/perfil_olfativo.json. Conserva una copia del ZIP fuera del repositorio. Los cambios locales de un navegador no pasan a otro equipo o URL.
5. Para nuevas sesiones usa docs/CONTINUAR.md. Antes de conectar GitHub o Vercel revisa docs/ENTREGA.md.

## Archivos
- design/brand conserva el kit completo. design/tokens.css aporta los estilos base.
- private/contexto conserva el paquete olfativo íntegro y contiene datos de terceros. No compartas este ZIP completo con invitados.
- fixtures/demo.json contiene dos perfumes ficticios. scripts/check.mjs se ejecuta con Node sin paquetes externos.
- docs organiza producto, diseño, datos, validación y entrega. Las 11 skills locales son instrucciones especializadas, sin plugins obligatorios.

Documentación oficial consultada
- https://antigravity.google/docs/skills/
- https://antigravity.google/docs/customization-discovery/
- https://vercel.com/docs/git/vercel-for-github
- https://vercel.com/docs/deployments
