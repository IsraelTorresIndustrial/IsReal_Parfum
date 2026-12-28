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
