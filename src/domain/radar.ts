import type {
  AcordeMatrizKey,
  EjeSensorial,
  Fragrance,
  MatizMicro,
} from './types';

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
    shortLabel: 'Cítrico y limpio',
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
    referencia: 'Solo referencia olfativa',
    evitar: 'Evitar',
  };
  return map[raw.toLowerCase()] ?? raw.replaceAll('_', ' ');
}

export function formatScore10(value: number | null | undefined): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) return '—';
  const str = Number.isInteger(value)
    ? String(value)
    : value.toFixed(1).replace('.', ',');
  return `${str}/10`;
}

export function formatClp(amount: number | null | undefined): string {
  if (typeof amount !== 'number' || !Number.isFinite(amount)) return '';
  return `$${Math.round(amount).toLocaleString('es-CL')} CLP`;
}

export function isHighAffinity(fragrance: Fragrance): boolean {
  if (
    typeof fragrance.afinidadEstimada === 'number' &&
    fragrance.afinidadEstimada >= 8.5
  ) {
    return true;
  }
  const af = (fragrance.afinidadOrigen ?? '').toLowerCase();
  return af === 'favorito' || af === 'muy_alta' || af === 'alta';
}

export interface MatrixAccordDef {
  key: AcordeMatrizKey;
  label: string;
  color: string;
}

export const MATRIX_ACCORDS: MatrixAccordDef[] = [
  { key: 'acuatico', label: 'Acuático', color: '#00B8D9' },
  { key: 'verde', label: 'Verde', color: '#10B981' },
  { key: 'frutal', label: 'Frutal', color: '#F59E0B' },
  { key: 'citrico', label: 'Cítrico', color: '#00C896' },
  { key: 'dulce', label: 'Dulce', color: '#EA580C' },
  { key: 'cremoso', label: 'Cremoso', color: '#D97706' },
  { key: 'madera', label: 'Madera', color: '#0F766E' },
  { key: 'musgo_tierra', label: 'Musgo·Tierra', color: '#15803D' },
  { key: 'especias', label: 'Especias', color: '#4F6DFF' },
  { key: 'floral', label: 'Floral', color: '#6366F1' },
  { key: 'resinas_cuero', label: 'Resinas·Cuero', color: '#9333EA' },
];

export interface ProfileSimilarityResult {
  porcentaje: number;
  nivel:
    | 'Muy similares · riesgo de solapamiento'
    | 'Cercanos · comparar en piel'
    | 'Complementarios'
    | 'Contrastantes';
  compartidos: string[];
  diferencias: string[];
  fuenteBase: 'matriz_11' | 'micro_12';
}

/**
 * Calcula similitud y riesgo de redundancia entre dos fragancias usando su matriz ordinal (0..5)
 * de 11 acordes o, en su defecto, sus 12 matices Micro. Devuelve null si falta vector técnico.
 */
export function computeProfileSimilarity(
  a: Fragrance,
  b: Fragrance
): ProfileSimilarityResult | null {
  const matA = a.perfilReferencia?.acordesMatriz;
  const matB = b.perfilReferencia?.acordesMatriz;

  const useMatrix =
    matA &&
    matB &&
    Object.keys(matA).length >= 6 &&
    Object.keys(matB).length >= 6;

  const entries: Array<{ label: string; va: number; vb: number }> = [];

  if (useMatrix) {
    for (const def of MATRIX_ACCORDS) {
      const va = matA[def.key];
      const vb = matB[def.key];
      if (typeof va === 'number' && typeof vb === 'number') {
        entries.push({ label: def.label, va, vb });
      }
    }
  } else {
    const microA = a.perfilReferencia?.micro ?? a.maticesMicro;
    const microB = b.perfilReferencia?.micro ?? b.maticesMicro;
    if (!microA || !microB) return null;
    for (const def of MICRO_FACETS) {
      const va = microA[def.key];
      const vb = microB[def.key];
      if (typeof va === 'number' && typeof vb === 'number') {
        entries.push({ label: def.shortLabel, va, vb });
      }
    }
  }

  if (entries.length < 4) return null;

  let dot = 0;
  let normA = 0;
  let normB = 0;
  let absDiffSum = 0;

  for (const e of entries) {
    dot += e.va * e.vb;
    normA += e.va * e.va;
    normB += e.vb * e.vb;
    absDiffSum += Math.abs(e.va - e.vb);
  }

  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  const cosine = denom > 0 ? dot / denom : 0;
  const l1Proximity = 1 - absDiffSum / (5 * entries.length);
  const blended = Math.max(0, Math.min(1, cosine * 0.55 + l1Proximity * 0.45));
  const porcentaje = Math.round(blended * 100);

  const compartidos = entries
    .filter((e) => e.va >= 3 && e.vb >= 3 && Math.abs(e.va - e.vb) <= 1.5)
    .sort((x, y) => y.va + y.vb - (x.va + x.vb))
    .slice(0, 3)
    .map((e) => e.label);

  const shortName = (name: string) =>
    name.length > 26 ? `${name.slice(0, 24).trim()}…` : name;

  const diferencias = entries
    .filter((e) => Math.abs(e.va - e.vb) >= 2)
    .sort((x, y) => Math.abs(y.va - y.vb) - Math.abs(x.va - x.vb))
    .slice(0, 3)
    .map((e) =>
      e.va > e.vb
        ? `Más ${e.label.toLowerCase()} en ${shortName(a.nombre)}`
        : `Más ${e.label.toLowerCase()} en ${shortName(b.nombre)}`
    );

  const nivel: ProfileSimilarityResult['nivel'] =
    porcentaje >= 82
      ? 'Muy similares · riesgo de solapamiento'
      : porcentaje >= 66
        ? 'Cercanos · comparar en piel'
        : porcentaje >= 48
          ? 'Complementarios'
          : 'Contrastantes';

  return {
    porcentaje,
    nivel,
    compartidos,
    diferencias,
    fuenteBase: useMatrix ? 'matriz_11' : 'micro_12',
  };
}

export type TipoPerfumeId =
  | 'fresco_acuatico'
  | 'citrico_limpio'
  | 'floral'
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
    id: 'floral',
    label: 'Floral / Iris',
    shortLabel: 'Floral',
    color: '#BB6388',
    auraClass: 'ir-aura-prism',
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
    floral: 0,
    frutal: 0,
    dulce_ambar: 0,
    amaderado_verde: 0,
    especiado_nocturno: 0,
  };

  if ((micro.floral_iris ?? 0) >= 3.2 || (ref?.acordesMatriz?.floral ?? 0) >= 4) scores.floral += 3;
  if (/\b(floral|flores|jazmin|iris|rosa|peonia|azahar)\b/.test(textBlob)) scores.floral += 1.8;
  if ((micro.acuatico ?? 0) >= 3.2) scores.fresco_acuatico += 3;
  if (/(acuatic|marin|oceano|salino|agua)/.test(textBlob)) {
    scores.fresco_acuatico += 2;
  }

  if ((micro.citrico ?? 0) >= 3.5) scores.citrico_limpio += 3;
  if ((macro.frescor ?? 0) >= 4.2 && (micro.citrico ?? 0) >= 2.8) {
    scores.citrico_limpio += 1.5;
  }
  if (/(citric|pomelo|bergamot|limon|limpi[oa]|alpino|jabon|lino fresco|algodon)/.test(textBlob)) {
    scores.citrico_limpio += 1.5;
  }

  if ((micro.frutal ?? 0) >= 3.3) scores.frutal += 3.5;
  if (/(fruta|mango|manzana|pera|melon|ciruela|pina|higo)/.test(textBlob)) {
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
  if (/(bosque|madera|pino|musgo|vetiver|te negro|te verde|cipres|cedro|verde|higuera|sandalo)/.test(textBlob)) {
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

  // Sin vector técnico, una descripción explícita también sirve para explorar.
  const threshold = ref || Object.keys(micro).length || Object.keys(macro).length ? 2.5 : 1.5;
  // La intensidad medida en la escala 0–5 decide el orden de la escena.
  // Evita que el número de palabras en una reseña invierta dos acordes.
  const matrix = ref?.acordesMatriz ?? {};
  const intensity: Record<TipoPerfumeId, number> = {
    fresco_acuatico: matrix.acuatico ?? micro.acuatico ?? 0,
    citrico_limpio: matrix.citrico ?? micro.citrico ?? 0,
    amaderado_verde: Math.max(matrix.madera ?? macro.maderas ?? 0, matrix.verde ?? 0, matrix.musgo_tierra ?? 0,
      micro.madera_fresca ?? 0, micro.bosque_musgo_vetiver ?? 0, micro.aromatico_verde ?? 0),
    dulce_ambar: Math.max(matrix.dulce ?? macro.dulzor ?? 0, micro.vainilla_gourmand ?? 0, micro.ambar_calido ?? 0),
    especiado_nocturno: Math.max(matrix.especias ?? macro.especias ?? 0, micro.especias_frias ?? 0),
    floral: matrix.floral ?? micro.floral_iris ?? 0,
    frutal: matrix.frutal ?? micro.frutal ?? 0,
  };
  for (const id of Object.keys(scores) as TipoPerfumeId[]) {
    if (intensity[id] >= 3) scores[id] = 10 + intensity[id] + scores[id] / 1000;
  }
  const ranked = (Object.entries(scores) as Array<[TipoPerfumeId, number]>)
    .filter(([, sc]) => sc >= threshold)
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
  duracion: number | null;
  proyeccionEstela: number | null;
  calidadPrecio: number | null;
  diferenciacion: number | null;
  versatilidad: number | null;
  totalPonderado: number | null;
  faltantes: string[];
}

/**
 * Modelo de evaluación v2.2 de IsReal Parfum (escala 0..10):
 * 30% Afinidad olfativa · 20% Duración · 20% Proyección y estela ·
 * 15% Precio-calidad · 10% Diferenciación · 5% Versatilidad.
 * Ante cualquier criterio faltante devuelve totalPonderado: null sin inventar precisión artificial.
 */
export function computeOptionalAdvisorScore(input: {
  afinidad: number | null;
  duracion: number | null;
  proyeccionEstela: number | null;
  calidadPrecio: number | null;
  diferenciacion: number | null;
  versatilidad: number | null;
}): AdvisorWeightedScore {
  const faltantes: string[] = [];
  if (input.afinidad === null) faltantes.push('Afinidad olfativa (30%)');
  if (input.duracion === null) faltantes.push('Duración (20%)');
  if (input.proyeccionEstela === null)
    faltantes.push('Proyección y estela (20%)');
  if (input.calidadPrecio === null) faltantes.push('Precio-calidad (15%)');
  if (input.diferenciacion === null) faltantes.push('Diferenciación (10%)');
  if (input.versatilidad === null) faltantes.push('Versatilidad (5%)');

  if (faltantes.length > 0) {
    return { ...input, totalPonderado: null, faltantes };
  }

  const total =
    input.afinidad! * 0.3 +
    input.duracion! * 0.2 +
    input.proyeccionEstela! * 0.2 +
    input.calidadPrecio! * 0.15 +
    input.diferenciacion! * 0.1 +
    input.versatilidad! * 0.05;

  return {
    ...input,
    totalPonderado: Math.round(total * 10) / 10,
    faltantes: [],
  };
}
