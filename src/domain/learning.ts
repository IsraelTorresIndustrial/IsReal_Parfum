import { normalizeSearchText, type FragranceDerivedSummary } from './search';
import type { EjeSensorial, Fragrance, Observation, Trial } from './types';

export type LearningLevel = 1 | 2 | 3;

export interface AtlasEntry {
  id: string;
  nombre: string;
  familia: string;
  nivel: LearningLevel;
  naturaleza: 'materia_prima' | 'acorde_comercial' | 'ambos';
  comoReconocerlo: string;
  seConfundeCon: string;
  ejercicioContraste: string;
  terminosClave: string[];
}

export interface LearningLesson {
  id: string;
  nivel: LearningLevel;
  nivelTitulo: string;
  titulo: string;
  resumen: string;
  puntosClave: string[];
  practicaEnCasa: string;
  filtroTerminos: string[];
}

export interface OlfactoryQuizItem {
  id: string;
  nivel: LearningLevel;
  pregunta: string;
  opciones: string[];
  respuestaCorrecta: number;
  explicacion: string;
}

export const LEARNING_LEVEL_META: Record<
  LearningLevel,
  { titulo: string; subtitulo: string; duracion: string }
> = {
  1: {
    titulo: 'Nivel 1 · Fundamentos de la nariz',
    subtitulo:
      'Pirámide real, piel vs. papel y cómo separar aroma, duración y proyección.',
    duracion: '3 min',
  },
  2: {
    titulo: 'Nivel 2 · Contraste, familias y equilibrio',
    subtitulo:
      'Por qué una misma nota te encanta en un perfume y te cansa en otro.',
    duracion: '4 min',
  },
  3: {
    titulo: 'Nivel 3 · Criterio de colección y formulación',
    subtitulo:
      'Evitar redundancias, leer materias estructurales y diseñar composiciones propias.',
    duracion: '5 min',
  },
};

export const LEARNING_LESSONS: LearningLesson[] = [
  {
    id: 'l1-piramide',
    nivel: 1,
    nivelTitulo: 'Fundamentos',
    titulo: 'Cómo leer la pirámide sin engañarte en los primeros 5 minutos',
    resumen:
      'La salida dura 10–25 minutos (moléculas volátiles como cítricos y menta). El perfume con el que realmente convives todo el día nace entre el corazón y el fondo.',
    puntosClave: [
      'Nunca decidas una compra solo por los primeros 2 minutos en secante de papel.',
      'El corazón (30 min – 2 h) define el carácter: té, especias frías, iris o hierbas.',
      'El fondo (2 h en adelante) sostiene la estela: cedro, sándalo, vainilla, musgo y almizcles.',
    ],
    practicaEnCasa:
      'Aplica una sola atomización en antebrazo, anota qué hueles a los 5 min y vuelve a oler a los 40 min y a las 3 h.',
    filtroTerminos: ['bergamota', 'cedro', 'vainilla'],
  },
  {
    id: 'l1-piel-papel',
    nivel: 1,
    nivelTitulo: 'Fundamentos',
    titulo: 'Papel vs. Piel · y Duración vs. Proyección vs. Estela',
    resumen:
      'El papel congela la salida y te deja ver la idea; tu piel aporta calor y pH, acelera la evolución y revela el verdadero rendimiento.',
    puntosClave: [
      'Duración: cuántas horas sigue perceptible en tu piel (aunque sea íntimo).',
      'Proyección: a qué distancia lo detecta otra persona (ej. al conversar o a 1 metro).',
      'Estela: el rastro que dejas en el aire al caminar; un perfume puede durar 8 h con estela discreta.',
    ],
    practicaEnCasa:
      'Antes de descartar o comprar un favorito de tienda, pide probarlo en muñeca y evalúalo durante una tarde normal.',
    filtroTerminos: ['almizcle', 'ambar', 'cedro'],
  },
  {
    id: 'l2-contexto-nota',
    nivel: 2,
    nivelTitulo: 'Contraste y equilibrio',
    titulo: 'El efecto contexto: por qué una misma nota puede enamorarte o cansarte',
    resumen:
      'En perfumería casi nunca te desagrada un ingrediente aislado, sino su proporción y con qué se acompaña.',
    puntosClave: [
      'Un cítrico (pomelo/limón) apoyado por té, menta y cedro suena limpio y sofisticado; aislado y ácido puede recordar a detergente.',
      'La vainilla o el caramelo con cardamomo, maderas secas o fruta verde resultan elegantes; sin contrapunto pueden empalagar.',
      'Lo limpio tiene niveles: jabón simple (aldehído/almizcle plano) frente a limpieza arquitectónica (iris, té, especias frías).',
    ],
    practicaEnCasa:
      'Abre el Comparador y enfrenta un fresco que te encanta contra uno que descartaste: mira qué eje cambia en la matriz 0–5.',
    filtroTerminos: ['te', 'cardamomo', 'iris'],
  },
  {
    id: 'l2-clima-oficina',
    nivel: 2,
    nivelTitulo: 'Contraste y equilibrio',
    titulo: 'Temperatura, aire acondicionado y etiqueta de oficina',
    resumen:
      'El calor amplifica los acordes dulces y resinosos, mientras que el aire acondicionado calma las notas densas y realza las frutales-especiadas.',
    puntosClave: [
      'En calor alto ganan los perfiles aéreos: acuáticos, té, menta, hojas verdes y cedro limpio.',
      'En oficina climatizada brillan los frescos cremosos, iris y frutales elegantes; los dulces intensos funcionan solo con atomización moderada.',
      'En noches frías o citas, vainilla, canela, elemí, cuero suave y maderas oscuras despliegan toda su profundidad.',
    ],
    practicaEnCasa:
      'Prueba uno de tus dulces con 1–2 atomizaciones en hombros bajo clima templado y observa si proyecta sin invadir.',
    filtroTerminos: ['vainilla', 'jengibre', 'menta'],
  },
  {
    id: 'l3-arquitectura',
    nivel: 3,
    nivelTitulo: 'Criterio y formulación',
    titulo: 'Construir una colección sin redundancias (roles vs. volumen)',
    resumen:
      'Una gran colección cubre ocasiones y climas diferenciados en lugar de acumular cinco frascos que hacen lo mismo.',
    puntosClave: [
      'Cuando dos perfumes superan ~80 % de similitud en el Comparador, conviene probarlos uno en cada brazo el mismo día.',
      'Las pirámides comerciales son guías sensoriales, no fórmulas químicas: la calidad de los fijadores (Ambroxan, Iso E, musgos) marca la diferencia.',
      'Antes de reemplazar un perfume aceptable que rinde poco, termínalo mientras pruebas muestras de su futuro sucesor.',
    ],
    practicaEnCasa:
      'Revisa en Próximos Perfumes los huecos reales de tu arquitectura y compara cada candidato contra tu referencia actual de esa ocasión.',
    filtroTerminos: ['musgo', 'vetiver', 'cipres', 'ambroxan'],
  },
  {
    id: 'l3-esqueleto',
    nivel: 3,
    nivelTitulo: 'Criterio y formulación',
    titulo: 'Cómo pensar una fragancia original (acorde corazón + columna de fondo)',
    resumen:
      'Toda composición memorable equilibra tres piezas: chispa de apertura, textura de firma y columna vertebral que fije en piel.',
    puntosClave: [
      'Columna fresca: té + menta/jengibre frío + iris limpio sobre cedro y almizcle transparente.',
      'Columna cálida: cardamomo/canela + vainilla estructurada sobre maderas oscuras y resinas balsámicas.',
      'Columna bosque: enebro y agujas de pino + musgo de roble y vetiver seco con un toque de té para modernizarlo.',
    ],
    practicaEnCasa:
      'Explora abajo las Materias Primas prioritarias y los 3 Conceptos Propios para imaginar cómo contrastarían entre sí.',
    filtroTerminos: ['pino', 'vetiver', 'iris', 'sandalo'],
  },
];

export const OLFACTORY_QUIZ: OlfactoryQuizItem[] = [
  {
    id: 'q1',
    nivel: 1,
    pregunta:
      'Si un perfume te encanta durante los primeros 5 minutos en un papel de tienda, ¿qué es lo más recomendable antes de comprarlo?',
    opciones: [
      'Comprarlo de inmediato porque la salida define todo el perfume.',
      'Probarlo en piel y revisar cómo evoluciona tras 40 min y 3–4 horas.',
      'Guiarte solo por su puntaje de duración en internet.',
    ],
    respuestaCorrecta: 1,
    explicacion:
      'La salida evapora rápido en piel y puede cambiar por completo en el corazón y el secado; además, las puntuaciones comunitarias no siempre coinciden con tu propia piel.',
  },
  {
    id: 'q2',
    nivel: 1,
    pregunta: '¿Qué diferencia a la duración de la proyección?',
    opciones: [
      'Son exactamente lo mismo medido en horas.',
      'La duración mide cuántas horas permanece en piel; la proyección, a qué distancia lo perciben los demás.',
      'La proyección solo aplica en perfumes dulces.',
    ],
    respuestaCorrecta: 1,
    explicacion:
      'Un perfume puede durar 6+ horas a ras de piel y aun así tener proyección discreta si no se expande en el aire.',
  },
  {
    id: 'q3',
    nivel: 2,
    pregunta:
      '¿Qué ingrediente suele aportar textura fría, empolvada y sensación de elegancia profesional sin volver el aroma dulce?',
    opciones: ['Manteca de raíz de iris (Orris)', 'Praliné', 'Dátiles'],
    respuestaCorrecta: 0,
    explicacion:
      'El iris (orris) entrega una sensación táctil de papel fino o gamuza limpia, muy valorada en firmas de oficina sofisticadas.',
  },
  {
    id: 'q4',
    nivel: 2,
    pregunta:
      '¿Cuál combinación ayuda a que una fragancia dulce (vainilla/ámbar) se sienta equilibrada y elegante en vez de empalagosa?',
    opciones: [
      'Añadir más azúcar y caramelo en la salida.',
      'Introducir contrapuntos de especias (cardamomo/jengibre), notas verdes o maderas secas.',
      'Eliminar por completo las notas de fondo.',
    ],
    respuestaCorrecta: 1,
    explicacion:
      'Las especias, las maderas secas y los toques verdes/frutales frescos dan tensión y evitan que el dulzor resulte plano o pesado.',
  },
  {
    id: 'q5',
    nivel: 3,
    pregunta:
      'En el secado de un perfume de bosque (tras 3 horas), ¿cómo distingues el vetiver del pachulí?',
    opciones: [
      'El vetiver es más vertical, seco, terroso-limpio o mineral; el pachulí tiende a ser más redondo, oscuro o acacaotado.',
      'El vetiver huele a caramelo y el pachulí a limón.',
      'No existe diferencia perceptible en el secado.',
    ],
    respuestaCorrecta: 0,
    explicacion:
      'El vetiver proviene de raíces secas y da columna mineral/terrosa limpia; el pachulí (hoja) ofrece calidez húmeda y profundidad más envolvente.',
  },
  {
    id: 'q6',
    nivel: 3,
    pregunta:
      'Si el Comparador indica >82 % de similitud entre un candidato y un frasco que ya tienes, ¿qué conviene hacer?',
    opciones: [
      'Comprarlo igual si está en oferta.',
      'Probar ambos lado a lado (uno en cada brazo) para confirmar si aporta rendimiento, clima o personalidad distinta.',
      'Descartar el perfume que ya tienes sin terminarlo.',
    ],
    respuestaCorrecta: 1,
    explicacion:
      'Un alto porcentaje de similitud alerta riesgo de solapamiento; una prueba mano a mano confirma si realmente mejora o diferencia a tu frasco actual.',
  },
];

export const ATLAS_GLOSSARY: AtlasEntry[] = [
  {
    id: 'bergamota',
    nombre: 'Bergamota',
    familia: 'Cítricos aromáticos',
    nivel: 1,
    naturaleza: 'materia_prima',
    comoReconocerlo:
      'Brillo cítrico amargo, verde y ligeramente floral en los primeros 15 minutos, menos ácido que el limón y más seco que la mandarina.',
    seConfundeCon:
      'Limón verde, petitgrain o neroli luminoso en aperturas frescas.',
    ejercicioContraste:
      'Huele cáscara de limón recién cortada junto a una infusión Earl Grey tibia: la faceta floral-amarga del té corresponde a la bergamota.',
    terminosClave: ['bergamota', 'citrico', 'earl grey'],
  },
  {
    id: 'te-hojas',
    nombre: 'Té (verde y negro) y menta',
    familia: 'Aromáticos botánicos',
    nivel: 1,
    naturaleza: 'ambos',
    comoReconocerlo:
      'Sensación astringente, limpia, aireada o ligeramente tánica que eleva la frescura mucho más allá del efecto jabonoso simple.',
    seConfundeCon:
      'Mate verde, salvia esclarea o acordes acuáticos minerales cuando se mezcla con jengibre.',
    ejercicioContraste:
      'Compara en papel una fragancia con nota de té frente a una cítrica pura a los 30 minutos: el té conserva calma y elegancia cuando el cítrico ya cayó.',
    terminosClave: ['te', 'menta', 'hoja', 'mate', 'herbario', 'infusion'],
  },
  {
    id: 'cedro',
    nombre: 'Cedro seco',
    familia: 'Maderas secas',
    nivel: 1,
    naturaleza: 'materia_prima',
    comoReconocerlo:
      'Viruta de lápiz recién afilado, madera limpia, austera y estructurada que sostiene el secado sin endulzarlo.',
    seConfundeCon:
      'Iso E Super (más etéreo y aterciopelado) o sándalo seco.',
    ejercicioContraste:
      'Fíjate en la ropa o en la piel a las 6 horas: el cedro actúa como columna vertebral limpia y lineal.',
    terminosClave: ['cedro', 'madera', 'viruta'],
  },
  {
    id: 'vainilla-tonka',
    nombre: 'Vainilla Bourbon y haba tonka',
    familia: 'Cálidos gourmand',
    nivel: 1,
    naturaleza: 'ambos',
    comoReconocerlo:
      'La vainilla Bourbon aporta calidez resinosa, oscura y cremosa (menos azucarada que la repostería); la tonka suma matiz de almendra tibia y heno dulce.',
    seConfundeCon:
      'Caramelo o praliné (más golosos) y benjuí (más balsámico).',
    ejercicioContraste:
      'Observa un dulce especiado después de 2 horas: cuando la canela baja, la vainilla estructurada se funde con las maderas sin volverse pegajosa.',
    terminosClave: ['vainilla', 'tonka', 'praline', 'caramelo'],
  },
  {
    id: 'cardamomo',
    nombre: 'Cardamomo y jengibre frío',
    familia: 'Especias frías',
    nivel: 2,
    naturaleza: 'materia_prima',
    comoReconocerlo:
      'Especias luminosas, ligeramente alcanforadas y vibrantes que dan energía a frutas, tés o vainillas sin el picor seco de la pimienta negra.',
    seConfundeCon:
      'Nuez moscada suave, pimienta rosa o ralladura cítrica especiada.',
    ejercicioContraste:
      'Aplasta una vaina de cardamomo verde en cocina y compárala con canela: notarás al instante la diferencia entre especia fría y cálida.',
    terminosClave: ['cardamomo', 'jengibre', 'especia'],
  },
  {
    id: 'iris-orris',
    nombre: 'Iris (Manteca de raíz)',
    familia: 'Florales empolvados / Raíces',
    nivel: 2,
    naturaleza: 'materia_prima',
    comoReconocerlo:
      'Textura aterciopelada, fría, seca como papel fino o gamuza limpia, a veces con matiz de violeta gris.',
    seConfundeCon:
      'Violeta (más dulce y cosmética), almizcle blanco empolvado o heliotropo.',
    ejercicioContraste:
      'Huele de lejos frente a ras de piel: el iris aporta textura táctil y serenidad profesional más que dulzor floral.',
    terminosClave: ['iris', 'lirio', 'orris', 'empolvado', 'gamuza'],
  },
  {
    id: 'cipres-coniferas',
    nombre: 'Pino, enebro y ciprés',
    familia: 'Bosque y coníferas',
    nivel: 2,
    naturaleza: 'materia_prima',
    comoReconocerlo:
      'Verde oscuro, balsámico y vertical, como savia, agujas de abeto y bayas frescas de enebro a la sombra del bosque.',
    seConfundeCon:
      'Eucalipto (más medicinal), salvia aromática o romero.',
    ejercicioContraste:
      'Prueba una salida herbal luminosa frente a una conífera: el pino y el ciprés dejan una huella verde resinosa con cuerpo en vez de evaporarse rápido.',
    terminosClave: ['cipres', 'cypres', 'pino', 'abeto', 'picea', 'bosque', 'enebro'],
  },
  {
    id: 'higo-hoja',
    nombre: 'Higo y hoja de higuera',
    familia: 'Verdes lactónicos',
    nivel: 2,
    naturaleza: 'acorde_comercial',
    comoReconocerlo:
      'Contraste entre savia verde amarga (tallo recién cortado) y pulpa cremosa suave casi lactónica o de agua de coco.',
    seConfundeCon:
      'Gálbano (en su fase verde) o sándalo cremoso (en su secado lácteo).',
    ejercicioContraste:
      'Observa el paso de 10 minutos a 2 horas en piel: la hoja verde punzante cede hacia una calidez lechosa y amaderada.',
    terminosClave: ['higo', 'higuera', 'coco', 'savia', 'fig'],
  },
  {
    id: 'vetiver',
    nombre: 'Vetiver y musgo de roble',
    familia: 'Raíces y tierra húmeda',
    nivel: 3,
    naturaleza: 'materia_prima',
    comoReconocerlo:
      'Raíz seca, tierra limpia tras la lluvia y corteza verde húmeda; según el origen puede ser más cítrico-luminoso (Haití) o terroso-ahumado (Java).',
    seConfundeCon:
      'Pachulí seco, papiro o maderas ahumadas en el secado.',
    ejercicioContraste:
      'Evalúa la muñeca tras 3 horas: el vetiver mantiene verticalidad mineral y seca, mientras el musgo añade profundidad sombría de bosque.',
    terminosClave: ['vetiver', 'musgo', 'raiz', 'tierra', 'lluvia'],
  },
  {
    id: 'ambroxan-maderas',
    nombre: 'Ambroxan, Ambermax y Akigalawood',
    familia: 'Moléculas difusoras modernas',
    nivel: 3,
    naturaleza: 'acorde_comercial',
    comoReconocerlo:
      'Efecto mineral, salino-ambarado o amaderado-especiado ultra limpio que multiplica la estela y fijación de perfumes contemporáneos.',
    seConfundeCon:
      'Ámbar gris natural, cedro blanco o pimienta seca.',
    ejercicioContraste:
      'Cuando un perfume fresco sigue proyectando al mover el brazo tras 2–3 horas, suele haber una base de maderas ambaradas modernas trabajando detrás.',
    terminosClave: ['ambroxan', 'ambermax', 'akigalawood', 'ambrofix', 'cashmeran', 'ambar gris'],
  },
  {
    id: 'incienso-olibano',
    nombre: 'Incienso (Olíbano) y elemí',
    familia: 'Resinas y bálsamos',
    nivel: 3,
    naturaleza: 'materia_prima',
    comoReconocerlo:
      'Resina fría, mineral, alimonada y transparente (muy distinta del humo pesado de una varilla quemada); el elemí suma brillo cítrico-resinoso.',
    seConfundeCon:
      'Mirra (más medicinal), ládano (más cálido) o humo de abedul.',
    ejercicioContraste:
      'Pruébalo en piel fría frente a ambiente cerrado: el olíbano y el elemí revelan una faceta transparente y elegante cuando están dosificados.',
    terminosClave: ['incienso', 'olibano', 'elemi', 'resina', 'humo'],
  },
  {
    id: 'ambar-ladano',
    nombre: 'Ámbar, ládano y cuero suave',
    familia: 'Ámbar resinoso',
    nivel: 3,
    naturaleza: 'ambos',
    comoReconocerlo:
      'Calidez dorada y envolvente (ládano, benjuí y vainilla); el cuero suave aporta sensación de gamuza limpia y carácter nocturno.',
    seConfundeCon:
      'Vainilla gourmand pura (más azucarada) o tabaco seco (más ahumado).',
    ejercicioContraste:
      'Compara en secado nocturno una fragancia ambarada-amaderada frente a una dulce comestible: el ládano deja huella elegante, no de repostería.',
    terminosClave: ['ambar', 'ladano', 'benjui', 'cuero', 'gamuza', 'balsamico'],
  },
];

export const SENSORY_AXES_LABELS: Record<
  EjeSensorial,
  { titulo: string; bajo: string; alto: string }
> = {
  frescor: {
    titulo: 'Frescor',
    bajo: 'Cálido / abrigado',
    alto: 'Luminoso / fresco',
  },
  dulzor: {
    titulo: 'Dulzor',
    bajo: 'Seco / austero',
    alto: 'Dulce / goloso',
  },
  maderas: {
    titulo: 'Presencia amaderada',
    bajo: 'Sutil / ausente',
    alto: 'Estructural / protagonista',
  },
  especias: {
    titulo: 'Tensión especiada',
    bajo: 'Calmo / liso',
    alto: 'Especiado / vibrante',
  },
  resinas: {
    titulo: 'Fondo resinoso',
    bajo: 'Transparente',
    alto: 'Balsámico / denso',
  },
  densidad: {
    titulo: 'Densidad percibida',
    bajo: 'Aéreo / acuarela',
    alto: 'Concentrado / nocturno',
  },
};

export interface LinkedAtlasEvidence {
  fragrance: Fragrance;
  fuente: string;
  tipo: 'descriptor_registrado' | 'mencion_en_observacion' | 'mencion_en_contexto';
  extracto: string;
  fecha: string | null;
  versionExacta: string | null;
}

/**
 * Vincula una entrada del Atlas SOLO con fragancias que tengan evidencia trazable
 * (descriptores explícitos o menciones literales en ensayos/notas con procedencia).
 */
export function findAtlasLinkedFragrances(
  entry: AtlasEntry,
  summaries: FragranceDerivedSummary[]
): LinkedAtlasEvidence[] {
  const results: LinkedAtlasEvidence[] = [];

  for (const s of summaries) {
    const { fragrance, observations } = s;

    const matchingDesc = fragrance.descriptores.find((d) => {
      const termNorm = normalizeSearchText(d.termino);
      return entry.terminosClave.some((k) => termNorm.includes(normalizeSearchText(k)));
    });

    if (matchingDesc) {
      results.push({
        fragrance,
        fuente: matchingDesc.fuente,
        tipo: 'descriptor_registrado',
        extracto: `${matchingDesc.termino} (${matchingDesc.tipo.replace('_', ' ')})`,
        fecha: matchingDesc.fechaConsulta ?? fragrance.updatedAt,
        versionExacta: matchingDesc.versionExacta ?? fragrance.version,
      });
      continue;
    }

    const matchingObs = observations.find((obs) => {
      const norm = normalizeSearchText(obs.frase);
      return entry.terminosClave.some((k) => norm.includes(normalizeSearchText(k)));
    });

    if (matchingObs) {
      results.push({
        fragrance,
        fuente: `Ensayo propio (${matchingObs.etapa})`,
        tipo: 'mencion_en_observacion',
        extracto: matchingObs.frase,
        fecha: matchingObs.instante,
        versionExacta: fragrance.version,
      });
      continue;
    }

    const refPyr = fragrance.perfilReferencia?.piramide;
    const contextText = [
      fragrance.nombre,
      fragrance.experienciaOriginal ?? '',
      fragrance.notasOriginales ?? '',
      ...(refPyr?.salida ?? []),
      ...(refPyr?.corazon ?? []),
      ...(refPyr?.fondo ?? []),
      ...(fragrance.perfilReferencia?.acordesPrincipales ?? []),
    ].join(' ');
    const normContext = normalizeSearchText(contextText);
    if (entry.terminosClave.some((k) => normContext.includes(normalizeSearchText(k)))) {
      results.push({
        fragrance,
        fuente:
          fragrance.perfilReferencia?.fuente ??
          fragrance.procedencia ??
          'Registro importado',
        tipo: 'mencion_en_contexto',
        extracto:
          fragrance.experienciaOriginal ??
          fragrance.notasOriginales ??
          `Referencia en pirámide: ${fragrance.nombre}`,
        fecha:
          fragrance.perfilReferencia?.fechaConsulta ??
          fragrance.fechaReferenciaOriginal,
        versionExacta: fragrance.version,
      });
    }
  }

  return results;
}

/**
 * Genera una pregunta útil de aprendizaje contextual para cada ficha (docs/PRODUCTO.md e ir-recomendaciones).
 */
export function buildContextualLearningQuestion(
  summary: FragranceDerivedSummary
): {
  pregunta: string;
  motivo: string;
  experimentoSugerido: string;
} {
  const { fragrance, trials, observations } = summary;

  if (trials.length === 0) {
    if (fragrance.experienciaOriginal) {
      return {
        pregunta: '¿Se mantiene hoy la impresión que guardaste en tu historial?',
        motivo:
          'Cuentas con un recuerdo previo importado, pero aún sin ensayo cronometrado por etapas.',
        experimentoSugerido:
          'Registra una aplicación en piel limpia anotando la salida y revisa el secado pasadas 4 horas.',
      };
    }
    return {
      pregunta: '¿Qué esperas descubrir en los primeros 15 minutos frente al secado?',
      motivo: 'Aún no hay observaciones registradas para esta fragancia.',
      experimentoSugerido:
        'Comienza con una prueba en papel o muñeca sin mezclar con otros aromas el mismo día.',
    };
  }

  const onlyPaper = trials.every((t) => t.soporte === 'papel');
  if (onlyPaper) {
    return {
      pregunta: '¿Cambió tu impresión al pasar del papel a la piel?',
      motivo:
        'Todas las sesiones registradas hasta ahora fueron sobre secante de papel, donde las notas de salida duran más que en piel.',
      experimentoSugerido:
        'Repite con una sola atomización en antebrazo para evaluar cómo el calor corporal transforma el fondo.',
    };
  }

  const hasDrydown = observations.some((o) => o.etapa === 'secado');
  if (!hasDrydown) {
    return {
      pregunta: '¿Qué queda realmente en tu piel cuando se apaga la salida?',
      motivo:
        'Registraste la apertura o evolución temprana, pero falta documentar el secado final.',
      experimentoSugerido:
        'Añade una observación de secado tras 4 a 6 horas antes de decidir si merece frasco o lista de deseos.',
    };
  }

  const climates = new Set(trials.map((t) => t.clima).filter(Boolean));
  if (climates.size <= 1) {
    return {
      pregunta: '¿Conserva su equilibrio si cambia la temperatura o entras a aire acondicionado?',
      motivo:
        'Las observaciones provienen de un solo contexto térmico; resinas y maderas cambian notablemente con el clima.',
      experimentoSugerido:
        'Haz una segunda prueba cambiando temperatura o ambiente cerrado antes de atribuir su rendimiento.',
    };
  }

  return {
    pregunta: '¿Qué matiz la vuelve única frente al resto de tu colección?',
    motivo:
      'Ya tienes evidencia en piel y secado completo: es buen momento para situarla en el comparador o calificar sus ejes en el Atlas.',
    experimentoSugerido:
      'Compárala mano a mano con una referencia cercana de tu colección para evitar solapamientos.',
  };
}

export interface ComparisonColumn {
  summary: FragranceDerivedSummary;
  latestTrial: Trial | null;
  contextLabel: string;
  aperturaObs: Observation | null;
  evolucionObs: Observation | null;
  secadoObs: Observation | null;
  rendimientoTexto: string;
  disfruteTexto: string;
}

export function buildComparisonMatrix(
  selected: FragranceDerivedSummary[]
): {
  columns: ComparisonColumn[];
  diferenciasObservadas: string;
  proximaPruebaRecomendada: string;
} {
  const columns: ComparisonColumn[] = selected.map((summary) => {
    const latestTrial = summary.trials[0] ?? null;
    const obsForLatest = latestTrial
      ? summary.observations
          .filter((o) => o.ensayoId === latestTrial.id)
          .sort((a, b) => a.instante.localeCompare(b.instante))
      : summary.observations;

    const aperturaObs = obsForLatest.find((o) => o.etapa === 'salida') ?? null;
    const evolucionObs = obsForLatest.find((o) => o.etapa === 'evolucion') ?? null;
    const secadoObs = obsForLatest.find((o) => o.etapa === 'secado') ?? null;

    const ctxParts: string[] = [];
    if (latestTrial) {
      ctxParts.push(
        latestTrial.soporte === 'piel'
          ? 'En piel'
          : latestTrial.soporte === 'papel'
            ? 'En papel'
            : 'Soporte sin registrar'
      );
      if (latestTrial.clima) {
        const climaMap = { frio: 'clima frío', templado: 'clima templado', calido: 'clima cálido' };
        ctxParts.push(climaMap[latestTrial.clima]);
      }
      if (latestTrial.aireAcondicionado !== null) {
        ctxParts.push(latestTrial.aireAcondicionado ? 'con A/C' : 'sin A/C');
      }
      if (latestTrial.ocasion) {
        ctxParts.push(latestTrial.ocasion);
      }
    } else if (summary.fragrance.experienciaOriginal) {
      ctxParts.push('Historial previo sin ensayo cronometrado');
    } else {
      ctxParts.push('Sin sesión registrada');
    }

    const perfObs = [...obsForLatest]
      .reverse()
      .find((o) => o.estela || o.proyeccion || o.ultimaDeteccionHoras !== null);

    const perfParts: string[] = [];
    if (perfObs?.estela) perfParts.push(`Estela ${perfObs.estela}`);
    if (perfObs?.proyeccion) perfParts.push(`proyección ${perfObs.proyeccion}`);
    if (
      perfObs?.ultimaDeteccionHoras !== null &&
      perfObs?.ultimaDeteccionHoras !== undefined
    ) {
      perfParts.push(`última detección a las ${perfObs.ultimaDeteccionHoras} h`);
    }

    const gustoObs = [...obsForLatest].reverse().find((o) => o.gusto !== null);
    const disfruteParts: string[] = [];
    if (gustoObs?.gusto !== null && gustoObs?.gusto !== undefined) {
      disfruteParts.push(`Afinidad en sesión: ${gustoObs.gusto}/5`);
    }
    if (summary.fragrance.afinidadOrigen) {
      disfruteParts.push(`Perfil: ${summary.fragrance.afinidadOrigen}`);
    }

    return {
      summary,
      latestTrial,
      contextLabel: ctxParts.join(' · '),
      aperturaObs,
      evolucionObs,
      secadoObs,
      rendimientoTexto:
        perfParts.length > 0 ? perfParts.join(' · ') : 'Pendiente de medir',
      disfruteTexto:
        disfruteParts.length > 0 ? disfruteParts.join(' · ') : 'Sin calificar',
    };
  });

  const supports = new Set(
    columns.map((c) => c.latestTrial?.soporte ?? 'ninguno')
  );
  const missingDrydown = columns.filter((c) => !c.secadoObs);

  let diferenciasObservadas =
    'Ambas referencias muestran registros comparables; revisa arriba las frases literales de salida frente a secado.';
  let proximaPruebaRecomendada =
    'Prueba mano a mano el mismo día (una en cada antebrazo) y registra el secado a las 4 horas.';

  if (supports.size > 1) {
    diferenciasObservadas =
      'Las sesiones comparadas se realizaron en soportes distintos (piel frente a papel o historial sin soporte), por lo que la evolución no es directamente equivalente.';
    proximaPruebaRecomendada =
      'Repite ambas sobre piel limpia en condiciones térmicas similares antes de concluir cuál rinde o evoluciona mejor.';
  } else if (missingDrydown.length > 0) {
    diferenciasObservadas = `Falta observación de secado en ${missingDrydown.map((m) => m.summary.fragrance.nombre).join(' y ')}.`;
    proximaPruebaRecomendada =
      'Completa el secado pendiente para comparar la huella final y no solo el impacto de los primeros minutos.';
  }

  return {
    columns,
    diferenciasObservadas,
    proximaPruebaRecomendada,
  };
}
