# Avance · IsReal Parfum

## Registro de sesión · 2026-12-27

### Fecha y objetivo
- **2026-12-27**: Diseñar e implementar la primera versión funcional completa de **IsReal Parfum** (*Botanical Noir*) sobre Next.js (App Router) y TypeScript estricto en la raíz del kit (`IsReal-Parfum`), cubriendo el **Hito 1 completo** (Inicio, Colección, Ficha, Laboratorio, Deseos y Guía de regalos sin notas privadas, Datos/Importación/Respaldo) y la base operativa del **Hito 2** (Comparador de 2–3 fragancias, Atlas con glosario/ejercicios, mapa sensorial de dos ejes y pregunta contextual por ficha), validando con datos sintéticos y preparando Git local + CI para futura entrega en GitHub/Vercel.

### Decisiones de producto, diseño y arquitectura
1. **Exploración local de dos composiciones de Inicio y elección de versión única**:
   - Se implementaron y evaluaron en navegador (`1440×900` y `390×844`) con datos ficticios y nombres extensos (*«L'Ombre des Cyprès Nocturnes — Extrait Millésime Réserve»*) dos composiciones bajo identidad *Botanical Noir*:
     - **Composición A (Protagonismo al cuaderno de pruebas)**: escena editorial `7 + 5` columnas con el ensayo abierto en curso, última frase literal en verde botánico suave, acción primaria en oro envejecido con texto obsidiana (**«Añadir secado»**) y *Pliego de laboratorio* lateral (`Salida → Evolución → Secado`), seguida por la secuencia cronológica reciente.
     - **Composición B (Protagonismo a la colección)**: métricas de inventario y grilla de tarjetas arriba, desplazando el ensayo abierto al final (`y = 2409 px` en móvil `390×844`).
   - **Decisión**: se eligió **Composición A** como única versión de producción (eliminando la variante de prototipo) porque permite retomar un ensayo abierto en **un clic y cero scroll** tanto en escritorio como en móvil, mientras Composición B exigía recorrer ~2400 px y competir con seis títulos antes de registrar el secado.
2. **Correcciones tras inspección visual de capturas**:
   - Se eliminó el margen navegador por defecto de `<blockquote>` (`40 px`) y se ajustó el ritmo vertical móvil en `390×844`, logrando que el botón **«Añadir secado»** quede íntegramente visible sobre la barra inferior fija incluso con títulos de tres líneas y franja de Modo Demo activa.
   - Se corrigió el criterio de desempate cronológico (`instante` ascendente + `orden` ascendente) en la tarjeta «Contraste de evolución» de la ficha para que *Salida* preceda siempre a *Secado* cuando ambas observaciones comparten minuto.
   - Se unificaron los avisos de error en `/datos`, `/ficha` y `/laboratorio` para evitar alertas duplicadas con la cabecera global.
3. **Tratamiento fotográfico y tipográfico sin falsos envases**:
   - Se autoalojaron localmente `@fontsource/cormorant-garamond` (500/600) e `@fontsource/inter` (400/500/600) sin llamadas externas en build ni runtime, importando `design/tokens.css` con su ruta relativa intacta a `design/brand/03_Web/palette.css`.
   - Ante ausencia de fotografía autorizada de frasco, se resolvió la columna visual con el *Pliego de laboratorio* tipográfico, sin generar botellas ficticias ni repetir la hoja fuera del monograma `IR`.
4. **Persistencia aislada y privacidad por diseño**:
   - Dos bases IndexedDB separadas (`isreal_parfum_personal_v1` e `isreal_parfum_demo_v1`) impiden mezclar la demo con los frascos del propietario.
   - `private/` permanece fuera del código cliente, TypeScript (`exclude`), ESLint (`ignores`), compilación y Git. La guía de regalos construye una proyección limpia desde cero (`buildPublicGiftProjection`), excluye `compra_intencionada`, escapa HTML y prescinde de scripts.

### Flujos que ya funcionan
- **Inicio (`/`)**: estado limpio con «Registrar prueba», «Importar perfil JSON» y «Explorar demo»; estado activo con ensayo en curso, «Añadir evolución / secado», pliego por etapas y secuencia cronológica con hora y soporte.
- **Datos (`/datos`)**: importación transaccional de `perfil_olfativo.json` con copia previa automática, validación estricta (rechazo de JSON corrupto o IDs repetidos sin escritura parcial), idempotencia en doble importación (`0` altas, `0` duplicados), no resurrección de descartados, resolución de conflictos campo por campo, cambio entre almacén Personal y Demo, exportación/restauración JSON `schemaVersion: 1`, borrado con confirmación y diagnóstico de fallo de almacenamiento.
- **Colección (`/coleccion`)**: búsqueda insensible a tildes y mayúsculas (`te` encuentra `Té del bosque`), filtros combinables en URL (`Lo tengo`, `Sin frasco`, `Compra por confirmar`, `Probados`, `Ensayo abierto`, `Por explorar`, `En deseos`, `Sugerencias históricas` separadas por defecto), orden reciente/alfabético y preservación de consulta + posición al volver con `Atrás`.
- **Ficha (`/ficha/[id]`)**: distinción «Lo tengo» vs «Lo probé» vs «Compra por confirmar», frase propia en primer plano, captura rápida sin salir de la ficha, edición persistente de observaciones e instantes, contraste apertura/secado, gestión de frascos (`null` desconocido ≠ `0 ml` agotado), pregunta contextual de aprendizaje y calificación personal de ejes/descriptores para el Atlas.
- **Laboratorio (`/laboratorio`)**: campo de observación antes de metadatos secundarios, cambio de etapa en un toque, alta manual pidiendo solo nombre + impresión con detección de nombres parecidos (vincular o crear versión distinta), borradores automáticos por fragancia, recuperación de texto ante rechazo de almacenamiento y comparador lateral/móvil de 2–3 fragancias.
- **Atlas (`/atlas`)**: mapa sensorial interactivo de 2 ejes persistidos en URL (`En mapa + Pendientes = Total filtrado`), agrupación accesible de colisiones, tabla equivalente en texto y glosario con distinción materia prima/acorde, ejercicios de contraste y evidencia trazable.
- **Deseos (`/deseos`)**: lista privada independiente, permiso público desactivado por defecto, confirmación de compra separada preguntando si se retira de regalos, vista previa exacta de invitado y descarga de `guia-regalos-isreal-parfum.html` autónoma sin notas privadas.

### Archivos creados y modificados
- Configuración y CI: `package.json`, `package-lock.json`, `tsconfig.json`, `next.config.ts`, `eslint.config.mjs`, `vitest.config.ts`, `.github/workflows/ci.yml`.
- Recursos web públicos: `public/brand/*`, `public/favicon.ico`, `public/apple-touch-icon.png`, `public/icon-192.png`, `public/icon-512.png`.
- Fixtures sintéticas: `fixtures/demo-exploracion.json` (`fixtures/demo.json` conservado intacto).
- Dominio y almacenamiento: `src/domain/types.ts`, `src/domain/search.ts`, `src/domain/importer.ts`, `src/domain/gifts.ts`, `src/domain/learning.ts`, `src/storage/indexeddb.ts`, `src/domain/__tests__/domain.test.ts`.
- Interfaz App Router: `src/app/globals.css`, `src/app/layout.tsx`, `src/context/LabContext.tsx`, `src/components/AppShell.tsx`, `src/components/StatusBadges.tsx`, `src/app/page.tsx`, `src/app/coleccion/page.tsx`, `src/app/ficha/[id]/page.tsx`, `src/app/laboratorio/page.tsx`, `src/app/atlas/page.tsx`, `src/app/deseos/page.tsx`, `src/app/datos/page.tsx`.

### Pruebas ejecutadas y evidencia sintética
- `node scripts/check.mjs` y `node scripts/check.mjs --private`: **OK** (11 skills, exclusiones `/private/` intactas, recursos web verificados).
- `npm run typecheck` (`tsc --noEmit`): **OK** (0 errores).
- `npm run lint` (`eslint src`): **OK** (0 errores, 0 advertencias).
- `npm test` (`vitest run`): **OK** (`8/8` pruebas unitarias y de integración IndexedDB con `fake-indexeddb`: aislamiento Personal/Demo, doble importación idempotente + conflictos + descartados, JSON corrupto/IDs duplicados, búsqueda sin tildes + exclusión de `compra_intencionada`, sesión cruzando medianoche + respaldo/restauración limpia + `null` vs `0 ml`, exportación HTML de regalos sin marcador privado `MARCADOR_PRIVADO_SECRETO_991` ni `<script>`, rechazo simulado de almacenamiento y desempate cronológico + invariantes del Atlas).
- `npm run build` (`next build`): **OK** (8 rutas compiladas sin depender de `private/`).
- Recorrido real en navegador sobre compilación de producción (`http://localhost:3000`) en `320×568`, `390×844`, `768×1024` y `1440×900`: **0 errores de consola**, **0 desbordes horizontales**, todos los casos de `docs/PRUEBAS.md` verificados con datos sintéticos (`MARCADOR_PRIVADO_FICTICIO_QA_77` ausente del DOM de regalos).

### Limitaciones del entorno, pendientes y única siguiente tarea
- **Limitaciones del entorno (no fallos del producto)**:
  1. PowerShell en Windows tiene deshabilitada la ejecución de scripts `.ps1`, por lo que en terminal PowerShell debe invocarse `npm.cmd` (en CMD o Git Bash funciona `npm` normalmente).
  2. Git no está en el `PATH` global del sistema, pero se utilizó el binario local instalado en `C:\Users\Usuario\AppData\Local\GitHubDesktop\app-3.6.4\resources\app\git\cmd\git.exe` para inicializar el repositorio local, verificar `git check-ignore` sobre `private/` y dejar preparada la rama `feat/laboratorio`.
  3. El navegador aislado de pruebas bloquea por política de seguridad guardar archivos `text/html` en disco al disparar descargas; el contenido íntegro del HTML exportado y la ausencia de marcadores privados se verificaron tanto en la suite automatizada (`renderStandaloneGiftGuideHtml`) como sobre el DOM de vista previa en navegador.
- **Pendientes por instrucción expresa**: conectar remoto privado en GitHub y desplegar en Vercel solo cuando el propietario autorice la publicación.
- **Siguiente tarea concreta recomendada**: elegir tu atmósfera cromática y formato favorito entre las 4 opciones activas en el botón **Estudio** de `http://localhost:3000` y pegar aquí en el chat el próximo consolidado de perfumes o notas de tu GPT/bloc para estructurarlo juntos.

---

## Actualización visual y flujo mensual desde chat · 2026-12-27 (Sesión 2)
- **Objetivo**: Responder a la preferencia del propietario por una experiencia más viva, luminosa, con degradados, acentos eléctricos, botones esculpidos con brillo y movimiento fluido, orientada a visitas ocasionales (pocos días al mes) actualizando datos mediante este chat.
- **Cambios implementados**:
  - Motor de temas en vivo (`src/context/ThemeStudioContext.tsx`) con **4 atmósferas**: *Esmeralda Eléctrica* (default oscuro luminoso), *Prisma Nocturno* (violeta/orquídea/turquesa), *Día Luminoso* (modo claro marfil-jade-iris con variantes oficiales de marca en obsidiana) y *Sol de Bergamota* (ámbar-coral-menta).
  - **3 formatos de portada en Inicio** alternables en vivo (`src/app/page.tsx`): *Bento Vitrina* (default para lectura rápida mensual), *Editorial Vivo (7+5)* y *Galería de Auras* con cintas cromáticas según el perfil de cada perfume.
  - Fondo aurora animado (`src/components/AmbientBackdrop.tsx`) con control de movimiento (`Fluido` / `Sutil`, respetando `prefers-reduced-motion`), tarjetas de vidrio translúcido con reflejo superior y botones con destello diagonal en hover (`src/app/globals.css`).
  - Panel flotante **Estudio** (`src/components/VisualStudioDock.tsx`) accesible desde cualquier vista y opción **«Pegar consolidado JSON del chat»** en `/datos` para sincronizar actualizaciones generadas en conversación manteniendo `private/` aislado.
- **Validación**: `check.mjs`, `tsc --noEmit`, `eslint src`, `vitest run` (`8/8`), `next build` y verificación en navegador (`1440×900` y `390×844`) en los 4 temas y 3 formatos con `0` errores de consola y `0` desbordes horizontales.

---

## Radar olfativo Macro → Micro, Día Luminoso por defecto y soporte JSON enriquecido · 2026-12-27 (Sesión 3)
- **Decisión del propietario**: fijar **Día Luminoso** (`lumina-botanica`) y **Bento Vitrina** (`bento`) como experiencia predeterminada, manteniendo el panel **Estudio** opcional en cabecera.
- **Cambios implementados**:
  - **Radar Olfativo interactivo Macro ↔ Micro** (`src/components/OlfactoryRadarChart.tsx`, `src/domain/radar.ts`): permite alternar entre **6 grandes ejes Macro** (*Fresco*, *Dulce*, *Madera*, *Especias*, *Resinas*, *Presencia*) y **12 matices Micro** (*Cítrico*, *Acuático*, *Verde·Té*, *Frutal*, *Floral·Iris*, *Vainilla*, *Ámbar*, *Cedro*, *Bosque*, *Especias*, *Cuero*, *Humo·Inc.*), superponiendo referencia documentada (punteada) frente a percepción personal en piel (sólida) y señalando alertas frente a límites del perfil (`evitar`).
  - Integración del radar en **Inicio (Bento)**, **Ficha** (junto a pirámide `Salida / Corazón / Fondo`, acordes y ajuste personal Macro/Micro) y **Comparador** (superposición de 2–3 fragancias + panel opcional de **ponderación 35/30/20/15** sin totales artificiales).
  - Soporte completo en `src/domain/importer.ts` para `preferencias` estructuradas, `pendientes[]`, `fuentes[]`, `perfil_referencia` y etiquetas humanas de `afinidad`/`prioridad` + filtro de **Favoritos / alta afinidad** en Colección y botón **«Copiar prompt para regalarme (IA)»** en `/deseos`.
  - Se enriqueció `fixtures/demo-exploracion.json` con datos sintéticos y se generó el archivo privado local `private/contexto/perfil_olfativo_enriquecido.json` (estrictamente ignorado por Git y compilación).
- **Validación**: `node scripts/check.mjs`, `tsc --noEmit`, `eslint src`, `vitest run` (`9/9`), `next build`, verificación en navegador (`1440×900` y `390×844`, `0` errores de consola, `0` desbordes) y `git ls-files private` vacío.

---

## Edición Boutique sin CRUD, carga local en tiempo de ejecución y Noche Luminosa · 2026-12-27 (Sesión 4)
- **Decisión del propietario**: consolidar la página como una vitrina limpia de perfumería de autor (sin formularios de ingreso manual, gestionando las actualizaciones mediante IA en el chat), cargar automáticamente el perfil local del propietario, separar explícitamente **Mirada cualitativa** de **Análisis técnico de internet (Radar Macro/Micro + Pirámide)**, y ofrecer **Noche Luminosa** como espejo oscuro coherente de **Día Luminoso**.
- **Cambios implementados**:
  - **Carga local segura en tiempo de ejecución (`src/app/api/local-profile/route.ts`, `force-dynamic`)**: lee `private/contexto/perfil_olfativo_enriquecido.json` solo en el servidor local cuando existe en disco, sin empaquetar jamás `private/` en `.next/` (`PRIVATE_LEAKS_IN_NEXT: 0`) ni rastrearlo en Git (`git ls-files private` vacío). En modo `?modo=demo` o entornos sin carpeta privada opera con datos sintéticos.
  - **Paleta coherente Día Luminoso ⇄ Noche Luminosa (`src/context/ThemeStudioContext.tsx`, `src/app/globals.css`, `src/components/AppShell.tsx`)**: un único botón **Día / Noche** en cabecera alternando entre marfil perlado (`lumina-day`, monograma obsidiana) y obsidiana zafiro profunda (`lumina-night`, monograma dorado) conservando el mismo sistema cromático Jade Eléctrico + Azul Iris + Oro Miel.
  - **Experiencia Boutique sin CRUD**: navegación limpia de 5 destinos (`Inicio`, `Colección`, `Comparador`, `Atlas`, `Guía de Regalos`), eliminación de `VisualStudioDock` y formularios de alta/edición, separación visual Cualitativo vs Técnico en `Ficha` y `Comparador`, auto-posicionamiento del mapa 2D en `Atlas` desde perfiles documentados y `Guía de Regalos` lista para invitados (incluyendo importación de `guia_regalos[]`, descarga HTML y prompt IA).
- **Validación**: `node scripts/check.mjs`, `tsc --noEmit`, `eslint src`, `vitest run` (`9/9`), `next build` (`PRIVATE_LEAKS_IN_NEXT: 0`), recorrido en navegador con `?modo=demo` en Día y Noche (`1440×900` y `390×844`, `0` errores de consola, `0` desbordes).

---

## Foco en «Mis perfumes», filtros por tipo de perfume y «Próximos Perfumes» · 2026-12-27 (Sesión 5)
- **Decisión del propietario**: centrar la vitrina de Inicio y la vista principal de Colección exclusivamente en **«Mis perfumes»** (los frascos propios), incorporar filtros para **separar por tipo de perfume** con conteo en vivo y renombrar **«Guía de Regalos»** a **«Próximos Perfumes»** como hoja de ruta de próximas compras y exploración (manteniendo el bloque compartible para regalar dentro de la misma vista).
- **Cambios implementados**:
  - **Clasificación automática por tipo de perfume (`src/domain/radar.ts`, `src/domain/search.ts`)**: 6 categorías olfativas (*Fresco / Acuático*, *Cítrico / Limpio*, *Frutal*, *Dulce / Ámbar*, *Amaderado / Verde / Té*, *Especiado / Nocturno*) derivadas desde el perfil documentado, familia olfativa y acordes de cada fragancia, con badges clicables en tarjetas y fichas.
  - **Inicio centrado en «Mis perfumes» y balance visual (`src/app/page.tsx`)**: el selector principal y la grilla inicial muestran únicamente frascos propios (`confirmada` y `compra_historica`), sumando la tarjeta interactiva **«Balance de mi colección · Tipos en mis frascos»** que enlaza directamente a `/coleccion` filtrada por ese tipo.
  - **Mi Colección con ámbito «Mis perfumes» por defecto y filtros por tipo (`src/app/coleccion/page.tsx`)**: abre directamente en **Mis perfumes**, permite alternar a *Probados sin frasco* o *Todos*, e incorpora píldoras **Separar por tipo de perfume** con punto de color y conteo vivo sincronizadas en URL (`?prop=mios&tipos=...`).
  - **Renombre y enfoque a «Próximos Perfumes» (`src/components/AppShell.tsx`, `src/components/StatusBadges.tsx`, `src/app/deseos/page.tsx`, `src/app/ficha/[id]/page.tsx`)**: navegación de escritorio y móvil actualizada (*Mi Colección*, *Próximos Perfumes* / *Próximos*), sección **En la mira** filtrable por tipo de perfume, bloque **Próxima frontera** y controles compartibles de regalo (descarga HTML autónoma y prompt para IA) integrados sin notas privadas.
- **Validación**: `node scripts/check.mjs`, `tsc --noEmit`, `eslint src`, `vitest run` (`9/9`, incluyendo pruebas de `classifyPerfumeTypes` y filtro `propiedad: 'mios'` + `tipos`), `next build` (`PRIVATE_LEAKS_IN_NEXT: 0`), recorrido en navegador sobre compilación de producción con `?modo=demo` en `1440×900` y `390×844` (Día y Noche, `0` errores de consola, `0` desbordes) y `git ls-files private` vacío.

---

## Consolidación de Base de Conocimiento v2.0, Matriz de 11 Acordes y Modelo 30/25/20/15/10 · 2026-12-28 (Sesión 6)
- **Objetivo**: Integrar la actualización **v2.0** del contexto privado del propietario (manteniendo estrictamente aislada la carpeta `private/`) y dotar a la aplicación de soporte completo para afinidad numérica editorial (`/10`), valoraciones comunitarias externas (`/10` sin confundir con horas), evidencia real observada en piel, matriz ordinal 0–5 de 11 acordes con cálculo de similitud/redundancia, 3 grandes territorios olfativos, arquitectura de roles de colección, sinergias clave y catálogo de materias primas para el futuro laboratorio.
- **Cambios implementados**:
  - **Esquema y sincronizador inteligente v2.0 (`src/domain/types.ts`, `src/domain/importer.ts`, `src/domain/search.ts`, `src/domain/learning.ts`, `src/domain/gifts.ts`)**: soporte para `afinidadEstimada`, `rolColeccion`, `evidenciaPiel`, `advertenciaExploracion`, `precioReferenciaClp`, `duracionComunitaria`/`estelaComunitaria`, `acordesMatriz` (11 acordes 0–5), `territorios`, `arquitecturaColeccion`, `sinergiasClave`, `materiasLaboratorio` y `reglasAsesor`. El sincronizador actualiza campos no editados en actualizaciones v1→v2, crea/actualiza frascos con volumen cuando está confirmado (`null` si desconocido) y depura deseos auto-sembrados cuando una fragancia pasa a propiedad confirmada.
  - **Motor de similitud/redundancia y Modelo 30/25/20/15/10 (`src/domain/radar.ts`, `src/app/laboratorio/page.tsx`)**: cálculo determinístico de distancia/similitud porcentual entre pares comparados (`acordesMatriz` o `micro`) con acordes compartidos y contrastes clave, tabla ampliada con rendimiento comunitario `/10` y evaluador interactivo 30/25/20/15/10 que nunca inventa puntajes cuando faltan criterios.
  - **Vistas potenciadas (`src/app/page.tsx`, `src/app/coleccion/page.tsx`, `src/app/ficha/[id]/page.tsx`, `src/app/deseos/page.tsx`, `src/app/atlas/page.tsx`)**: 3 grandes territorios en Inicio, afinidad `/10` y puntajes externos en tarjetas/fichas, bloque separado de evidencia real en piel y matriz 0–5 en Ficha, arquitectura de roles y advertencias de decants en Próximos Perfumes, y sinergias + materias primas filtrables por prioridad en Atlas.
  - **Datos privados y fixture demo (`private/contexto/perfil_olfativo_enriquecido.json`, `private/contexto/base_conocimiento_v2_2026-12-28.md`, `fixtures/demo-exploracion.json`)**: actualización privada local v2.0 estrictamente ignorada por Git y `.next/`, con equivalentes sintéticos en `demo-exploracion.json` para QA y demostraciones.
- **Validación**: `node scripts/check.mjs`, `tsc --noEmit`, `eslint src`, `vitest run` (`10/10`, incluyendo actualización v1→v2, similitud en matriz 0–5 y modelo 30/25/20/15/10), `next build` (`CHECKING_NEEDLES: 63`, `PRIVATE_LEAKS_IN_NEXT: 0`), recorrido en navegador con `?modo=demo` (`1440×900` y `390×844`, Día y Noche, `0` errores de consola, `0` desbordes) y `git ls-files private` vacío.

---

## Solo datos reales en interfaz, Evaluación Directa real, responsividad mejorada y fondo de luces vivo · 2026-12-28 (Sesión 7)
- **Decisión del propietario**: retirar de la interfaz visible todos los controles/modos de demostración y pruebas QA para trabajar exclusivamente con el perfil original, poblar «En evaluación directa de compra» con las prioridades inmediatas reales, elevar la responsividad y claridad de la información en móvil/escritorio, y dotar de mayor vida y movimiento a las luces del fondo.
- **Cambios implementados**:
  - **Fondo de luces vivo (`src/components/AmbientBackdrop.tsx`, `src/app/globals.css`)**: 4 orbes aurora de órbita amplia y respiración suave, 2 haces diagonales prismáticos tipo refracción en frasco y 8 destellos bokeh ascendentes GPU-acelerados (`transform`/`opacity`), manteniendo compatibilidad con Día Luminoso, Noche Luminosa y `prefers-reduced-motion`.
  - **Interfaz 100% libre de modos demo/QA (`src/context/LabContext.tsx`, `src/components/AppShell.tsx`, `src/app/page.tsx`, `src/app/datos/page.tsx`)**: eliminación de las importaciones de fixtures de demostración en el cliente, del banner de modo demo y de los botones de datos ficticios/fallo simulado; los fixtures en `fixtures/` permanecen intactos únicamente para `scripts/check.mjs` y las pruebas automatizadas (`vitest`).
  - **Evaluación Directa real y jerarquía en Próximos Perfumes (`src/app/deseos/page.tsx`)**: el bloque «En evaluación directa de compra» ahora destaca las prioridades inmediatas reales (`prioridad === 'inmediata'`) con barras Parfumo `/10`, afinidad editorial `/10`, notas pendientes de validar en piel y comparador en un clic, evitando duplicarlas en «En la mira».
  - **Responsividad integral (`src/app/globals.css`, `src/components/AppShell.tsx`, `src/app/coleccion/page.tsx`, `src/app/laboratorio/page.tsx`, `src/app/atlas/page.tsx`, `src/app/ficha/[id]/page.tsx`)**: navegación inferior móvil de 5 accesos (sumando *Atlas*), tiras horizontales deslizables (`.ir-scroll-strip`) para filtros en móvil, tarjetas apiladas nativas (`.ir-compare-mobile`) en el Comparador para pantallas `<= 720px`, grillas fluidas `minmax(min(100%, ...), 1fr)` sin desbordes y ajuste de márgenes en el mapa 2D del Atlas para evitar solapamientos con etiquetas de ejes.
- **Validación**: `node scripts/check.mjs`, `tsc --noEmit`, `eslint src`, `vitest run` (`10/10`), `next build` (`CHECKING_NEEDLES: 63`, `PRIVATE_LEAKS_IN_NEXT: 0`) y `git ls-files private` vacío.

---

## Modo Perfumería en teléfono y vista Lista compacta · 2026-12-28 (Sesión 8)
- **Decisión del propietario**: diseñar una experiencia móvil pensada para usar con una mano al pasar por una perfumería — ver nombres en lista compacta con filtros instantáneos para preguntar, verificar qué ya posee, recordar descartados y copiar la lista filtrada.
- **Cambios implementados**:
  - **Componente `PerfumeryQuickList` (`src/components/PerfumeryQuickList.tsx`)**: buscador instantáneo sin tildes, 6 filtros de contexto en tienda (*Preguntar hoy*, *Probar en piel*, *Bosque / Muestras*, *Verano / En la mira*, *Ya los tengo*, *Evitar / No*) combinables con los 6 tipos de perfume, filas compactas expandibles en 1 toque (opinión, advertencia de no comprar a ciegas, pirámide y Parfumo) y botón **«Copiar lista»** formateado para WhatsApp o consulta rápida.
  - **Modo automático en móvil (`src/app/deseos/page.tsx`, `src/app/coleccion/page.tsx`)**: mediante `useSyncExternalStore` sobre `matchMedia('(max-width: 768px)')`, en teléfonos **Próximos Perfumes** abre directo en *Lista perfumería* y **Mi Colección** ofrece vista *Lista* por defecto, ambos alternables en 1 toque hacia *Vista completa / Tarjetas* tanto en móvil como en escritorio.
  - **Purgado de registros antiguos y exclusión de solo-referencias (`src/context/LabContext.tsx`, `src/domain/radar.ts`)**: reconstrucción limpia desde el perfil local al sincronizar (evitando restos ficticios en IndexedDB) y clasificación explícita `prioridad: "referencia"` para mantener referencias conceptuales fuera de *Próximos Perfumes*.
- **Validación**: `node scripts/check.mjs`, `tsc --noEmit`, `eslint src`, `vitest run` (`10/10`), `next build` (`PRIVATE_LEAKS_IN_NEXT: 0`, `DEMO_LEAKS_IN_NEXT: 0`) y `git ls-files private` vacío.
- **Autoauditoría visual y responsiva (`390×844` y `1440×900`, Día y Noche)**:
  - Compactación móvil de *Lista perfumería* y *Mi Colección* (pasando de `1` a `4+` filas visibles sin scroll en `390×844`), desvanecido lateral (`mask-image`) en las tiras deslizables de filtros, alineación de una sola línea en la matriz de 11 acordes (`Musgo·Tierra` / `Resinas·Cuero`), alturas uniformes en tarjetas de escritorio y corrección del mapa 2D del Atlas (`Mis perfumes` por defecto, botón `Todos` corregido y clústeres interactivos acotados a `[1, 5]` sin solapamiento de etiquetas). `0` errores de consola y `0` desbordes horizontales.

---

## Nuevo espacio «Investigar» (`/investigar`) · 2026-12-28 (Sesión 9)
- **Decisión del propietario**: crear un espacio independiente para los perfumes por investigar y consultar en perfumería según recomendaciones del asesor, manteniéndolos estrictamente separados de los frascos propios y de los perfumes probados.
- **Cambios implementados**:
  - **Esquema e importador (`src/domain/types.ts`, `src/domain/importer.ts`)**: nuevo estado `investigacion_chatgpt` (aislado como `no_poseido` + `esSugerenciaAsistente`) y bloque estructurado `investigacion` (`grupo`, `orden`, `prioridadInvestigacion`, `puntajePredictivoIa`, `topVisitaPosicion`, `tiendaReferencia`, `agotadoReferencia`, `notaInvestigacion`) preservando la separación entre compatibilidad predictiva IA, valoraciones comunitarias Parfumo `/10` y pruebas reales en piel.
  - **Vista dedicada `/investigar` (`src/app/investigar/page.tsx`)**: tira rápida de *Top 5 próxima visita*, buscador instantáneo, filtros por los 4 grupos (A/B/C/D) y Top 5, orden por recomendación / menor precio CLP / mayor duración Parfumo / A–Z, vista *Lista* con checkboxes táctiles + vista *Tarjetas*, atajos *Solo Top 5 / Todos / Ninguno* y botón **«Copiar»** para consultar en tienda o por WhatsApp.
  - **Integración transversal (`src/components/AppShell.tsx`, `src/components/PerfumeryQuickList.tsx`, `src/app/page.tsx`)**: acceso directo en cabecera de escritorio, en la barra inferior móvil de 5 pestañas (`Inicio`, `Colección`, `Investigar`, `Comparar`, `Próximos`), en las tarjetas de Inicio y como preset *Investigar* dentro de *Lista perfumería*.
- **Validación**: `node scripts/check.mjs`, `tsc --noEmit`, `eslint src`, `vitest run` (`10/10`), `next build` (`PRIVATE_LEAKS_IN_NEXT: 0`, `DEMO_LEAKS_IN_NEXT: 0`) y `git ls-files private` vacío.

---

## Optimización de producción, publicación en GitHub y verificación en clon limpio para Vercel · 2026-12-30 (Sesión 10)
- **Objetivo**: optimizar la carga, seguridad HTTP y rendimiento móvil de la app, consolidar `feat/laboratorio` en `main` tras auditoría integral de privacidad y subir el repositorio autorizado a GitHub (`IsraelTorresIndustrial/IsReal_Parfum`), validando el clon limpio sin `private/` listo para Vercel.
- **Cambios implementados**:
  - **Seguridad y rendimiento (`next.config.ts`, `src/app/globals.css`)**: encabezados HTTP de seguridad (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`), `compress: true`, `contain: strict` y radio de blur optimizado en GPU móvil (`<= 640 px`) para el fondo de luces.
  - **Hidratación instantánea y soporte Vercel (`src/app/api/local-profile/route.ts`, `src/context/LabContext.tsx`)**: respuesta con huella SHA-256 para evitar escrituras redundantes en IndexedDB cuando el perfil no cambia (hidratación inmediata desde caché) y soporte opcional de variable de entorno privada solo de servidor (`ISREAL_PROFILE_JSON_B64` / `ISREAL_PROFILE_JSON`) para cargar el perfil en Vercel sin incluir jamás `private/` en Git.
- **Publicación y verificación en clon limpio**:
  - Auditoría de privacidad sobre historial completo de Git, archivos rastreados y compilación `.next/` (`PRIVATE_LEAKS_IN_NEXT: 0`, `GIT_PRIVATE_TRACKED: 0`).
  - Merge `feat/laboratorio` → `main`, push a `origin` y validación completa (`check.mjs`, `npm ci`, `typecheck`, `lint`, `test`, `build`) en clon limpio sin `private/`.

---

## Actualización estructural v2.2 (huella de preferencias, proyectos de colección, umbrales y conceptos propios) · 2026-12-30 (Sesión 11)
- **Objetivo**: soportar la actualización de perfil olfativo del 30 de diciembre de 2026 manteniendo separación estricta respecto del código público y asegurando compatibilidad total con Vercel y clones limpios sin `private/`.
- **Cambios implementados**:
  - **Dominio e importador (`src/domain/types.ts`, `src/domain/radar.ts`, `src/domain/importer.ts`, `src/domain/__tests__/domain.test.ts`)**: soporte opcional en `ProfileMeta` para huella de preferencias (`0–10`), proyectos de colección por familia, umbrales de rendimiento objetivo y direcciones conceptuales propias; actualización del evaluador ponderado a `30/20/20/15/10/5` (incorporando *Versatilidad* `5%` sin inventar totales cuando faltan criterios).
  - **Interfaz editorial (`src/app/page.tsx`, `src/app/deseos/page.tsx`, `src/app/atlas/page.tsx`, `src/components/PerfumeryQuickList.tsx`)**: barras visuales de huella de preferencias en *Inicio*, tarjetas interactivas de proyectos de colección y tabla de umbrales de rendimiento en *Próximos Perfumes*, bloque de conceptos originales futuros en *Atlas* y deduplicación preventiva en *Lista perfumería*.
- **Validación**: `node scripts/check.mjs`, `tsc --noEmit`, `eslint src`, `vitest run` (`10/10`), `next build`, auditoría de privacidad con `0` fugas en `.next/`, archivos rastreados e historial Git, push a `main` y validación en clon limpio sin `private/`.

---

## Auditoría de rendimiento en vivo (Vercel) y optimización integral GPU/Red/React · 2026-12-30 (Sesión 12)
- **Diagnóstico en producción (`isrealparfum.vercel.app`)**:
  - Contención severa en GPU/compositor causada por 14 capas animadas a 60 FPS con `filter: blur(36–46px)` detrás de decenas de tarjetas con `backdrop-filter: blur(18–22px)` (invalidación continua de desenfoque en cada fotograma).
  - Doble lectura de IndexedDB al montar, descarga completa del JSON en `/api/local-profile` aun cuando la huella no cambió, región serverless remota (`iad1` en vez de `gru1`), tormenta de `20+` prefetches RSC por vista, fuentes con subconjuntos Unicode no usados y PNGs de marca de `255 KB`.
- **Optimizaciones aplicadas**:
  - **Compositor GPU 60/120 FPS (`src/app/globals.css`, `src/components/AmbientBackdrop.tsx`)**: eliminación total de `filter: blur()` en los orbes, haces y motas (reemplazados por gradientes radiales/lineales nativos igual de suaves), eliminación de `backdrop-filter` en tarjetas scrolleables y navegación móvil, reducción de capas activas en móvil (`<= 768 px`), `content-visibility: auto` en grillas y `contain: layout style` en filas de lista.
  - **Red, fuentes e imágenes (`src/app/api/local-profile/route.ts`, `public/brand/*-sm.webp`, `src/components/AppShell.tsx`, vistas)**: región `preferredRegion = ['gru1']` (São Paulo), caché en memoria del servidor, minificación JSON y respuesta rápida `?fp=` / `ETag` (`unchanged: true`, ~70 bytes cuando no hay cambios), monogramas WebP reducidos de `255 KB` a `~21 KB` (-92 %), `@fontsource` acotado a `latin-*.css` y `prefetch={false}` en enlaces masivos `/ficha/[id]` y pie.
  - **React e hidratación (`src/context/LabContext.tsx`, `src/domain/search.ts`, `src/components/OlfactoryRadarChart.tsx`, `/coleccion`, `/investigar`, `PerfumeryQuickList`)**: una sola lectura de IndexedDB al montar, pintado inmediato en memoria antes de persistir en disco en segundo plano, índice `searchBlob` precalculado sin tildes, `useDeferredValue`, búsqueda global debounced con `startTransition`, `useMemo` en filtros y `React.memo` en radar y fondo.
- **Validación**: `check.mjs`, `tsc --noEmit`, `eslint src`, `vitest run` (`10/10`), `next build`, auditoría de `0` fugas privadas, push a `main` y validación completa en clon limpio sin `private/`.

---

## Agilidad extrema: arranque paralelo, cero `backdrop-filter`, `vercel.json` (`gru1`) y caché ligera · 2026-12-30 (Sesión 13)
- **Cambios implementados**:
  - **Región Vercel cercana a Chile (`vercel.json`, `src/app/api/local-profile/route.ts`)**: `regions: ["gru1"]` en `vercel.json` y retiro de `preferredRegion` obsoleto (compilación sin advertencias en Next.js 16).
  - **Arranque paralelo e IndexedDB 5× más liviano (`src/context/LabContext.tsx`)**: lectura de huella y solicitud `/api/local-profile` disparadas en paralelo con IndexedDB desde `t = 0 ms`, sin escribir filas auxiliares no mostradas en interfaz.
  - **Cero `backdrop-filter` y animaciones instantáneas (`src/app/globals.css`, `src/components/AmbientBackdrop.tsx`)**: cabecera y tarjetas sin `backdrop-filter`, solo 2 orbes con `translate3d` puro (sin `scale`/`rotate`/`blur`), `140 ms` en transiciones de ruta (`0 ms` de retardo escalonado), cambio Día ⇄ Noche instantáneo sin desfase de contraste y `@media (hover: hover)` en elevaciones.
- **Validación**: `check.mjs`, `typecheck`, `lint`, `vitest` (`10/10`), `next build`, `0` fugas privadas y push a `main` + clon limpio.





---

## Rediseño UX/UI editorial sin sobrecarga, Comparador inteligente y Atlas en 3 niveles · 2026-12-30 (Sesión 14)
- **Objetivo**: Elevar la comodidad, elegancia y claridad en escritorio y móvil en todas las pantallas principales eliminando paredes de información ("cero bombardeo"), potenciando el Comparador, transformando el Atlas en un recorrido didáctico progresivo por niveles y rediseñando Próximos Perfumes.
- **Cambios implementados**:
  - **Sistema editorial de divulgación progresiva (`src/app/globals.css`)**: nuevos patrones `.ir-tabs`/`.ir-tab`, `.ir-roadmap-row`, `.ir-rank-pill`, `.ir-disclosure` (`<details>`), `.ir-versus-grid` y `.ir-level-pill` (100 % CSS liviano sin `backdrop-filter` ni `filter: blur()`).
  - **Próximos Perfumes (`/deseos`)**: reorganizado en 4 pestañas claras (*Roadmap*, *Familias y Roles*, *Modo Perfumería* —predeterminado en móvil— y *Guía de Regalo*), con podio destacado para prioridades inmediatas #1–#2, cola numerada #3–#10 filtrable por tipo sin duplicaciones, proyectos por familia, arquitectura de roles y acordeones colapsables para muestras y umbrales.
  - **Comparador Olfativo (`/laboratorio`)**: reemplazo del muro de chips por 2–3 ranuras con buscador y grupos por estado, inversión `A ⇄ B`, 4 duelos rápidos dinámicos (sin nombres fijos en código), veredicto inmediato de similitud/redundancia, 3 pestañas (*Cara a cara* con barras comparativas, *Pirámide y notas en común* con resaltado automático de notas compartidas, *Mi experiencia y rol*) y evaluador ponderado `30/20/20/15/10/5` colapsable.
  - **Atlas Olfativo didáctico (`/atlas`, `src/domain/learning.ts`)**: 4 pestañas (*Escuela (3 niveles)*, *Glosario* de 12 entradas filtrable por nivel, *Mapa 2D* con atajos de ejes y tabla colapsable, *Laboratorio propio*), lecciones progresivas conectadas dinámicamente a los perfumes del archivo, reto interactivo de nariz con explicación inmediata y progreso persistido en dispositivo mediante `useSyncExternalStore`.
  - **Depuración en Inicio, Mi Colección y Ficha (`src/app/page.tsx`, `src/app/coleccion/page.tsx`, `src/app/ficha/[id]/page.tsx`)**: menos badges redundantes en portada y tarjetas, ADN olfativo en 3 pestañas serenas (*3 Identidades* / *Huella /10* / *Límites y pendientes*), filtros secundarios colapsables en Colección y análisis técnico de Ficha en 3 pestañas (*Radar* / *Pirámide* / *Matriz y Parfumo*).
- **Validación**: `check.mjs`, `typecheck`, `lint`, `vitest` (`10/10`), `next build`, auditoría profunda de `0` fugas privadas en `.next/` y Git, sincronización en clon limpio y verificación visual en producción (`isrealparfum.vercel.app`) en escritorio y móvil.

---

## Fusión editorial fotográfica + escenas olfativas sobre arquitectura privada v2.2 · 2026-12-30 (Sesión 15)
- **Objetivo**: Integrar lo mejor de la propuesta visual y didáctica externa (dirección artística editorial de casa de perfumería, 29 escenas fotográficas WebP, estantería visual, Guía de 7 Familias y Paisajes Olfativos) conservando íntegra la arquitectura privada `v2.2` (sin formularios CRUD, sin datos privados en código ni Git, manteniendo radares, matriz 0–5, Roadmap `#1–#10` y carga rápida en Vercel `gru1`).
- **Cambios implementados**:
  - **Dirección artística y 29 escenas WebP (`src/app/journal.css`, `public/escenas/*`, `src/domain/landscape.ts`, `src/components/Landscape.tsx`, `src/components/Shelf.tsx`)**: identidad editorial marfil/botánico/oro en Día y azul medianoche/oro en Noche manteniendo brillo ambiental sutil (`0` `backdrop-filter`, `0` `filter: blur()`), soporte para la 7.ª categoría **Floral / Iris** (`src/domain/radar.ts`), 42 combinaciones ordenadas de paisajes olfativos y estantería con botón `+` para enviar hasta 3 perfumes directo al Comparador.
  - **Privacidad blindada y cero CRUD (`src/app/api/local-profile/route.ts`, `src/context/LabContext.tsx`, `src/domain/search.ts`)**: retiro definitivo de archivos con datos codificados en cliente y modales CRUD; restauración íntegra del cargador privado local + secreto de servidor Vercel (`ISREAL_PROFILE_JSON_GZ_B64`) y corrección de `isStoreCandidate` para incluir todos los registros de investigación reales.
  - **Vistas fusionadas (`src/app/page.tsx`, `src/app/coleccion/page.tsx`, `src/app/ficha/[id]/page.tsx`, `src/app/laboratorio/page.tsx`, `src/app/deseos/page.tsx`, `src/app/investigar/page.tsx`, `src/app/atlas/page.tsx`)**: portada fotográfica editorial con pulso real de la colección y estantería top 4; Comparador con cabeceras fotográficas, tabla *De un vistazo* con botón **Solo diferencias**, Radar visible de inmediato y desglose en 3 pestañas; Próximos Perfumes con podio fotográfico `#1–#2`, filas `#3–#10` con miniaturas, Familias/Roles, En tienda y Guía de Regalo completa; Atlas ampliado a 6 pestañas (*Familias*, *Mezclas*, *Escuela 3 niveles*, *Glosario*, *Mapa 2D* y *Laboratorio propio*).
- **Validación**: limpieza de archivos temporales en la carpeta padre, `check.mjs`, `typecheck`, `lint`, `vitest` (`15/15`, incluyendo pruebas de las 42 escenas WebP y 7 fuentes de `fieldGuide`), `next build`, auditoría de `0` fugas privadas contra `105` nombres, push a GitHub (`main` + `feat/laboratorio`), validación en clon limpio sin `private/` y auditoría en vivo en producción.

---

## Sistema visual sensorial híbrido · 30 de diciembre de 2026 · Sesión 16

Base de revisión local `ce47966`. Se conservan las 29 fotografías, la carga automática y la actualización por chat. La propuesta se limita a presentación, cálculo sensorial y pruebas. Sin nuevos recursos fotográficos, cambios de API, formularios ni despliegue.

### Decisiones para la revisión de diseño

- **Ficha y estante.** La ficha anterior empezaba con la impresión personal y una fotografía a la derecha. Ahora la evolución queda bajo el nombre. Las tres etapas se leen en columnas en escritorio y en vertical en móvil. La opinión y la evidencia en piel conservan su propio bloque. La foto mantiene el foco visual con una veladura de tintas y un grabado discreto. La línea del estante mide 5 px.
- **Paleta y textura.** `src/domain/sensoryProfile.ts` toma hasta tres señales positivas de la matriz. Completa huecos con las dimensiones micro y macro, sin sumar por duplicado un mismo eje. El ancho relativo de cada tinta se calcula solo entre las seleccionadas. Cada etapa recibe el color medio de las notas reconocidas y la textura más frecuente. Seis patrones SVG en `OlfactoryTextures.tsx` ocupan menos de 2 KB de código fuente en conjunto. Hay 18 motivos lineales en `Engraving.tsx`.
- **Interpretación.** Las temperaturas, los momentos del día y las asociaciones de `anchors.ts` son orientativos. La evolución sigue la pirámide declarada. Las etapas vacías o sin equivalencia conservan un tratamiento neutro. El sistema no calcula duración, proyección ni proporciones de una fórmula.
- **Primos.** Se usa el porcentaje de `computeProfileSimilarity`. El orden pondera 90 % esa similitud y 10 % la intersección sobre la unión de las notas normalizadas. El contraste muestra la mayor diferencia en cada sentido sobre dimensiones comparables. Sin vector suficiente, se omite la recomendación.
- **Atlas y comparador.** Las familias incluyen referencias cotidianas y ejemplos del archivo. Las mezclas ordenan hasta tres candidatos con intensidad para ambos acordes, ponderan el principal al doble y penalizan el orden invertido. El comparador conserva los radares y contrasta temperatura, textura y evolución tanto en la tabla inicial como en Pirámide.

### Evidencia sintética

| Comprobación | Resultado |
| --- | --- |
| `node scripts/check.mjs` | Correcto en una copia aislada de los insumos del kit con la demo sintética. El script prioriza el perfil local cuando existe. |
| `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` | Sin errores ni advertencias. 25 pruebas aprobadas, 10 nuevas. |
| Chromium 151, versión compilada | 28 combinaciones de siete vistas, dos tamaños (390 × 844 y 1440 × 900) y dos temas. Sin desborde horizontal. Ficha corriente, nombre largo, ficha incompleta, estante, comparador triple, Familias y Mezclas. |
| Anchos adicionales | Sin desborde horizontal a 320 px y en la ventana de 720 × 450. |
| Interacciones | Búsqueda y retorno, apertura con teclado de las anclas, acceso al comparador desde un primo, intercambio, diferencias, tres pestañas, siete familias e inversión de mezcla. |
| Privacidad | Perfil sintético servido en memoria durante las pruebas, capturas de la demo en memoria, sin llamadas a datos reales. Sin cambios en la ruta de perfil, el contexto ni las fotos. |

Se comparó la ficha previa con la nueva, también en escala de grises. Las validaciones de tamaño se hicieron en navegador de escritorio con ventanas emuladas. Falta medir fluidez en un teléfono físico de alta frecuencia. El acceso y la configuración de producción quedan fuera de esta revisión.

**Pulido VIP e integración final (Antigravity)** — Se amplió `anchors.ts` a 85+ notas botánicas/acordes estándar, se restauraron los títulos poéticos de paisaje junto a la textura táctil en `Shelf.tsx`, se activó la veladura de tintas + textura SVG en `Scene` (Comparador, Roadmap e Investigar), se sumó la cinta de evolución al podio `#1–#2` de `/deseos`, se eliminó la tabla duplicada de notas en la pestaña *Pirámide* del Comparador, se añadió el estado de colección en cada tarjeta de *Primos en tu archivo* (`Peers.tsx`) y se refinó la geometría de `.ribbon-track` en `sensory.css`. Validado con `25/25` pruebas, `0` fugas privadas y desplegado en producción.
