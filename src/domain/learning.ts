import { normalizeSearchText, type FragranceDerivedSummary } from './search';
import type { EjeSensorial, Fragrance, Observation, Trial } from './types';

export interface AtlasEntry {
  id: string;
  nombre: string;
  familia: string;
  naturaleza: 'materia_prima' | 'acorde_comercial' | 'ambos';
  comoReconocerlo: string;
  seConfundeCon: string;
  ejercicioContraste: string;
  terminosClave: string[];
}

export const ATLAS_GLOSSARY: AtlasEntry[] = [
  {
    id: 'bergamota',
    nombre: 'Bergamota',
    familia: 'Cítricos aromáticos',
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
    nombre: 'Té negro y hojas húmedas',
    familia: 'Aromáticos botánicos',
    naturaleza: 'ambos',
    comoReconocerlo:
      'Sensación astringente, seca o ligeramente ahumada que recuerda hojas infusionadas, vapor vegetal y taninos suaves.',
    seConfundeCon:
      'Mate verde, heno seco o salvia esclarea cuando se combina con maderas.',
    ejercicioContraste:
      'Compara en papel una fragancia con nota de té frente a una herbal fresca a los 30 minutos: el té conserva textura tánica y calmada cuando el cítrico ya cayó.',
    terminosClave: ['te', 'hoja', 'mate', 'herbario', 'infusion'],
  },
  {
    id: 'vetiver',
    nombre: 'Vetiver',
    familia: 'Raíces y maderas terrosas',
    naturaleza: 'materia_prima',
    comoReconocerlo:
      'Raíz seca, tierra limpia tras la lluvia, matiz de pomelo amargo o humo frío según su origen (Haití más luminoso, Java más ahumado).',
    seConfundeCon:
      'Pachulí seco, musgo de roble o papiro en el secado.',
    ejercicioContraste:
      'Evalúa la muñeca tras 3 horas: el vetiver mantiene verticalidad mineral y seca, mientras el pachulí tiende a redondearse hacia cacao o tierra oscura.',
    terminosClave: ['vetiver', 'raiz', 'tierra', 'lluvia'],
  },
  {
    id: 'cipres-coniferas',
    nombre: 'Ciprés y agujas resinosas',
    familia: 'Maderas aromáticas',
    naturaleza: 'materia_prima',
    comoReconocerlo:
      'Verde oscuro, balsámico y vertical, como savia y ramas quebradas a la sombra, sin el frescor mentolado extremo del eucalipto.',
    seConfundeCon:
      'Pino silvestre, enebro (bayas de ginebra) o abeto balsámico.',
    ejercicioContraste:
      'Prueba simultáneamente en secante una salida herbal luminosa frente a una conífera: el ciprés deja una resina amaderada tibia en vez de evaporarse rápido.',
    terminosClave: ['cipres', 'cypres', 'pino', 'bosque', 'aguja', 'enebro'],
  },
  {
    id: 'higo-hoja',
    nombre: 'Higo y hoja de higuera',
    familia: 'Verdes lactónicos',
    naturaleza: 'acorde_comercial',
    comoReconocerlo:
      'Contraste entre savia verde amarga (tallo recién cortado) y pulpa cremosa suave casi lactónica o de coco ligero.',
    seConfundeCon:
      'Gálbano (en su fase verde) o sándalo cremoso (en su secado lácteo).',
    ejercicioContraste:
      'Observa el paso de 10 minutos a 2 horas en piel: la hoja verde punzante cede hacia una calidez lechosa y amaderada.',
    terminosClave: ['higo', 'higuera', 'savia', 'fig'],
  },
  {
    id: 'incienso-olibano',
    nombre: 'Incienso (Olíbano)',
    familia: 'Resinas y bálsamos',
    naturaleza: 'materia_prima',
    comoReconocerlo:
      'Resina fría, mineral, alimonada y transparente al inicio, distinta del humo pesado de una varilla quemada.',
    seConfundeCon:
      'mirra (más medicinal y anisada), elemí (más alimonado) o humo de abedul.',
    ejercicioContraste:
      'Pruébalo en piel fría frente a piel abrigada: el olíbano revela su faceta cítrica-mineral al aire libre.',
    terminosClave: ['incienso', 'olibano', 'resina', 'humo'],
  },
  {
    id: 'iris-orris',
    nombre: 'Iris (Manteca de raíz)',
    familia: 'Florales empolvados / Raíces',
    naturaleza: 'materia_prima',
    comoReconocerlo:
      'Textura aterciopelada, fría, seca como papel fino o gamuza limpia, a veces con matiz de zanahoria cruda o violeta gris.',
    seConfundeCon:
      'Violeta (más dulce y cosmética), almizcle blanco empolvado o heliotropo.',
    ejercicioContraste:
      'Huele de lejos frente a ras de piel: el iris aporta textura táctil y serenidad más que dulzor floral.',
    terminosClave: ['iris', 'orris', 'empolvado', 'gamuza'],
  },
  {
    id: 'ambar-ladano',
    nombre: 'Ámbar y ládano',
    familia: 'Ámbar resinoso',
    naturaleza: 'ambos',
    comoReconocerlo:
      'Calidez dorada, balsámica y envolvente (acorde de ládano, benjuí y vainilla); el ládano aporta piel tibia, resina oscura y cuero suave.',
    seConfundeCon:
      'Vainilla gourmand pura (más azucarada) o haba tonka (más almendrada).',
    ejercicioContraste:
      'Compara en secado nocturno una fragancia ambarada seca frente a una dulce comestible: el ládano deja huella resinosa, no de repostería.',
    terminosClave: ['ambar', 'ladano', 'benjui', 'balsamico'],
  },
  {
    id: 'cedro',
    nombre: 'Cedro seco',
    familia: 'Maderas secas',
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
    id: 'cardamomo',
    nombre: 'Cardamomo',
    familia: 'Especias frías',
    naturaleza: 'materia_prima',
    comoReconocerlo:
      'Especia aromática, fresca, alcanforada y ligeramente dulce-resinosa que ilumina maderas y tés sin picar como la pimienta negra.',
    seConfundeCon:
      'Jengibre fresco, nuez moscada suave o pimienta rosa.',
    ejercicioContraste:
      'Aplasta una vaina de cardamomo verde en cocina y compárala con canela: notarás por qué se clasifica como especia fría.',
    terminosClave: ['cardamomo', 'especia'],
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
