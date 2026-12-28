import type { EjeSensorial, Fragrance, MatizMicro } from './types';

export interface MacroAxisDef {
  key: EjeSensorial;
  label: string;
  shortLabel: string;
  color: string;
  descripcion: string;
}

export interface MicroFacetDef {
  key: MatizMicro;
  label: string;
  shortLabel: string;
  parentMacro: EjeSensorial;
  color: string;
}

export const MACRO_AXES: MacroAxisDef[] = [
  {
    key: 'frescor',
    label: 'Fresco / Acuático',
    shortLabel: 'Fresco',
    color: '#00C896',
    descripcion: 'Cítricos, brisa marina, limpios y aromáticos verdes',
  },
  {
    key: 'dulzor',
    label: 'Dulce / Ámbar',
    shortLabel: 'Dulce',
    color: '#E89B28',
    descripcion: 'Fruta jugosa, vainilla, praliné, haba tonka y ámbar cálido',
  },
  {
    key: 'maderas',
    label: 'Amaderado / Bosque',
    shortLabel: 'Madera',
    color: '#2A7B6F',
    descripcion: 'Cedro, sándalo, bosque, musgo de roble, té y vetiver',
  },
  {
    key: 'especias',
    label: 'Especiado / Vibrante',
    shortLabel: 'Especias',
    color: '#4F6DFF',
    descripcion: 'Jengibre, cardamomo, pimienta rosa, canela y nuez moscada',
  },
  {
    key: 'resinas',
    label: 'Resinoso / Ahumado',
    shortLabel: 'Resinas',
    color: '#A855F7',
    descripcion: 'Ládano, benjuí, olíbano, tabaco, cuero e incienso',
  },
  {
    key: 'densidad',
    label: 'Densidad / Presencia',
    shortLabel: 'Presencia',
    color: '#FF4D8D',
    descripcion: 'Cuerpo percibido, peso nocturno y proyección estructural',
  },
];

export const MICRO_FACETS: MicroFacetDef[] = [
  {
    key: 'citrico',
    label: 'Cítrico brillante',
    shortLabel: 'Cítrico',
    parentMacro: 'frescor',
    color: '#00C896',
  },
  {
    key: 'acuatico',
    label: 'Acuático / Marino',
    shortLabel: 'Acuático',
    parentMacro: 'frescor',
    color: '#00B8D9',
  },
  {
    key: 'aromatico_verde',
    label: 'Aromático / Té / Verde',
    shortLabel: 'Verde·Té',
    parentMacro: 'frescor',
    color: '#10B981',
  },
  {
    key: 'frutal',
    label: 'Frutal jugoso',
    shortLabel: 'Frutal',
    parentMacro: 'dulzor',
    color: '#F59E0B',
  },
  {
    key: 'floral_iris',
    label: 'Floral / Iris limpio',
    shortLabel: 'Floral·Iris',
    parentMacro: 'frescor',
    color: '#6366F1',
  },
  {
    key: 'vainilla_gourmand',
    label: 'Vainilla / Gourmand',
    shortLabel: 'Vainilla',
    parentMacro: 'dulzor',
    color: '#D97706',
  },
  {
    key: 'ambar_calido',
    label: 'Ámbar / Tonka cálido',
    shortLabel: 'Ámbar',
    parentMacro: 'dulzor',
    color: '#EA580C',
  },
  {
    key: 'madera_fresca',
    label: 'Madera fresca / Cedro',
    shortLabel: 'Cedro',
    parentMacro: 'maderas',
    color: '#0F766E',
  },
  {
    key: 'bosque_musgo_vetiver',
    label: 'Bosque / Musgo / Vetiver',
    shortLabel: 'Bosque',
    parentMacro: 'maderas',
    color: '#15803D',
  },
  {
    key: 'especias_frias',
    label: 'Especias (Jengibre / Cardamomo)',
    shortLabel: 'Especias',
    parentMacro: 'especias',
    color: '#4F6DFF',
  },
  {
    key: 'cuero_gamuza',
    label: 'Cuero / Gamuza',
    shortLabel: 'Cuero',
    parentMacro: 'resinas',
    color: '#7C3AED',
  },
  {
    key: 'incienso_humo',
    label: 'Incienso / Humo / Tabaco',
    shortLabel: 'Humo·Inc.',
    parentMacro: 'resinas',
    color: '#DB2777',
  },
];

export function formatAfinidadLabel(raw: string | null | undefined): string {
  if (!raw) return 'Sin evaluar';
  const map: Record<string, string> = {
    favorito: 'Favorito',
    muy_alta: 'Muy alta',
    alta: 'Alta',
    media_alta: 'Media-alta',
    media: 'Media',
    baja: 'Baja',
    sin_evaluacion_detallada: 'Sin evaluación detallada',
    no_evaluada: 'No evaluada',
  };
  return map[raw.toLowerCase()] ?? raw.replaceAll('_', ' ');
}

export function formatPrioridadLabel(raw: string | null | undefined): string {
  if (!raw) return 'Sin definir';
  const map: Record<string, string> = {
    inmediata: 'Inmediata',
    alta: 'Alta',
    media: 'Media',
    baja: 'Baja',
    explorar: 'Por explorar',
    evitar: 'Evitar',
  };
  return map[raw.toLowerCase()] ?? raw.replaceAll('_', ' ');
}

export function isHighAffinity(fragrance: Fragrance): boolean {
  const af = (fragrance.afinidadOrigen ?? '').toLowerCase();
  return af === 'favorito' || af === 'muy_alta' || af === 'alta';
}

export type TipoPerfumeId =
  | 'fresco_acuatico'
  | 'citrico_limpio'
  | 'frutal'
  | 'dulce_ambar'
  | 'amaderado_verde'
  | 'especiado_nocturno';

export interface TipoPerfumeDef {
  id: TipoPerfumeId;
  label: string;
  shortLabel: string;
  color: string;
  auraClass: string;
}

export const PERFUME_TYPES: TipoPerfumeDef[] = [
  {
    id: 'fresco_acuatico',
    label: 'Fresco / Acuático',
    shortLabel: 'Acuático',
    color: '#00B8D9',
    auraClass: 'ir-aura-fresh',
  },
  {
    id: 'citrico_limpio',
    label: 'Cítrico / Limpio',
    shortLabel: 'Cítrico',
    color: '#00C896',
    auraClass: 'ir-aura-fresh',
  },
  {
    id: 'frutal',
    label: 'Frutal',
    shortLabel: 'Frutal',
    color: '#F59E0B',
    auraClass: 'ir-aura-amber',
  },
  {
    id: 'dulce_ambar',
    label: 'Dulce / Ámbar',
    shortLabel: 'Dulce·Ámbar',
    color: '#EA580C',
    auraClass: 'ir-aura-amber',
  },
  {
    id: 'amaderado_verde',
    label: 'Amaderado / Verde / Té',
    shortLabel: 'Madera·Verde',
    color: '#10B981',
    auraClass: 'ir-aura-wood',
  },
  {
    id: 'especiado_nocturno',
    label: 'Especiado / Nocturno',
    shortLabel: 'Especiado',
    color: '#4F6DFF',
    auraClass: 'ir-aura-prism',
  },
];

/**
 * Clasifica de forma determinística los tipos olfativos de cualquier fragancia
 * usando su perfil técnico documentado (Macro/Micro/Acordes/Familia) y, si no tiene ficha,
 * sus descriptores o experiencia literal. Devuelve entre 1 y 3 tipos representativos.
 */
export function classifyPerfumeTypes(fragrance: Fragrance): TipoPerfumeId[] {
  const ref = fragrance.perfilReferencia;
  const micro = ref?.micro ?? fragrance.maticesMicro ?? {};
  const macro = ref?.macro ?? fragrance.ejesSensoriales ?? {};

  const textBlob = [
    ref?.familiaOlfativa ?? '',
    ...(ref?.acordesPrincipales ?? []),
    ...(ref?.piramide.salida ?? []),
    ...(ref?.piramide.corazon ?? []),
    fragrance.experienciaOriginal ?? '',
  ]
    .join(' ')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

  const scores: Record<TipoPerfumeId, number> = {
    fresco_acuatico: 0,
    citrico_limpio: 0,
    frutal: 0,
    dulce_ambar: 0,
    amaderado_verde: 0,
    especiado_nocturno: 0,
  };

  if ((micro.acuatico ?? 0) >= 3.2) scores.fresco_acuatico += 3;
  if (/(acuatic|marin|oceano|salino|agua)/.test(textBlob)) {
    scores.fresco_acuatico += 2;
  }

  if ((micro.citrico ?? 0) >= 3.5) scores.citrico_limpio += 3;
  if ((macro.frescor ?? 0) >= 4.2 && (micro.citrico ?? 0) >= 2.8) {
    scores.citrico_limpio += 1.5;
  }
  if (/(citric|pomelo|bergamot|limon|limpio|alpino)/.test(textBlob)) {
    scores.citrico_limpio += 1.5;
  }

  if ((micro.frutal ?? 0) >= 3.3) scores.frutal += 3.5;
  if (/(frutal|mango|manzana|pera|melon|ciruela|pina|higo)/.test(textBlob)) {
    scores.frutal += 1.8;
  }

  if (
    (macro.dulzor ?? 0) >= 3.5 ||
    (micro.vainilla_gourmand ?? 0) >= 3.2 ||
    (micro.ambar_calido ?? 0) >= 3.5
  ) {
    scores.dulce_ambar += 3.5;
  }
  if (/(vainilla|praline|caramelo|dulce|gourmand|licor|ambar|tonka)/.test(textBlob)) {
    scores.dulce_ambar += 1.5;
  }

  if (
    (macro.maderas ?? 0) >= 3.6 ||
    (micro.bosque_musgo_vetiver ?? 0) >= 3.2 ||
    (micro.aromatico_verde ?? 0) >= 3.8
  ) {
    scores.amaderado_verde += 3.2;
  }
  if (/(bosque|musgo|vetiver|te negro|te verde|cipres|cedro|verde|higuera|sandalo)/.test(textBlob)) {
    scores.amaderado_verde += 1.8;
  }

  if (
    (macro.especias ?? 0) >= 3.5 ||
    (micro.especias_frias ?? 0) >= 3.6 ||
    (micro.cuero_gamuza ?? 0) >= 2.8 ||
    (micro.incienso_humo ?? 0) >= 3.0 ||
    (macro.densidad ?? 0) >= 4.2
  ) {
    scores.especiado_nocturno += 3;
  }
  if (/(especiad|cardamomo|jengibre|cuero|tabaco|incienso|nocturn|ejecutivo)/.test(textBlob)) {
    scores.especiado_nocturno += 1.5;
  }

  const ranked = (Object.entries(scores) as Array<[TipoPerfumeId, number]>)
    .filter(([, sc]) => sc >= 2.5)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([id]) => id);

  return ranked;
}

export function getPerfumeTypeDef(id: TipoPerfumeId): TipoPerfumeDef {
  return PERFUME_TYPES.find((t) => t.id === id) ?? PERFUME_TYPES[0]!;
}

export interface AdvisorWeightedScore {
  afinidad: number | null;
  complementariedad: number | null;
  rendimiento: number | null;
  valor: number | null;
  totalPonderado: number | null;
  faltantes: string[];
}

/**
 * Ponderación orientativa opcional del Prompt Maestro:
 * 35% Afinidad · 30% Complementariedad · 20% Rendimiento · 15% Valor (0..10).
 * Ante datos faltantes devuelve totalPonderado: null sin inventar precisión artificial.
 */
export function computeOptionalAdvisorScore(input: {
  afinidad: number | null;
  complementariedad: number | null;
  rendimiento: number | null;
  valor: number | null;
}): AdvisorWeightedScore {
  const faltantes: string[] = [];
  if (input.afinidad === null) faltantes.push('Afinidad (35%)');
  if (input.complementariedad === null)
    faltantes.push('Complementariedad (30%)');
  if (input.rendimiento === null) faltantes.push('Rendimiento (20%)');
  if (input.valor === null) faltantes.push('Valor (15%)');

  if (faltantes.length > 0) {
    return { ...input, totalPonderado: null, faltantes };
  }

  const total =
    input.afinidad! * 0.35 +
    input.complementariedad! * 0.3 +
    input.rendimiento! * 0.2 +
    input.valor! * 0.15;

  return {
    ...input,
    totalPonderado: Math.round(total * 10) / 10,
    faltantes: [],
  };
}
