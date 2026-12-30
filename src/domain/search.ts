import type { Fragrance, Observation, Trial, Wish } from './types';
import {
  classifyPerfumeTypes,
  isHighAffinity,
  type TipoPerfumeId,
} from './radar';

/**
 * Normaliza texto eliminando tildes/diacríticos y pasando a minúsculas
 * para que buscar "te" encuentre "Té del bosque" y "cipres" encuentre "Cyprès".
 */
export function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export type CollectionPropertyFilter =
  | 'mios'
  | 'todos'
  | 'poseidos'
  | 'sin_frasco'
  | 'por_confirmar';

export type CollectionFacet =
  | 'favoritos'
  | 'probados'
  | 'ensayo_abierto'
  | 'por_explorar'
  | 'deseos'
  | 'revision_pendiente'
  | 'incluir_sugerencias';

export type CollectionSort = 'afinidad' | 'reciente' | 'alfabetico';

export interface CollectionFilterState {
  query: string;
  propiedad: CollectionPropertyFilter;
  tipos: TipoPerfumeId[];
  facets: CollectionFacet[];
  sort: CollectionSort;
}

export const DEFAULT_COLLECTION_FILTERS: CollectionFilterState = {
  query: '',
  propiedad: 'todos',
  tipos: [],
  facets: [],
  sort: 'reciente',
};

export interface FragranceDerivedSummary {
  fragrance: Fragrance;
  trials: Trial[];
  observations: Observation[];
  openTrial: Trial | null;
  latestObservation: Observation | null;
  activeWish: Wish | null;
  tipos: TipoPerfumeId[];
  /** Índice normalizado sin tildes precalculado una sola vez para búsquedas instantáneas */
  searchBlob: string;
  isOwnedByMe: boolean;
  isTested: boolean;
  isToExplore: boolean;
  needsReview: boolean;
  lastActivityAt: string;
}

export function buildFragranceSummaries(
  fragrances: Fragrance[],
  trials: Trial[],
  observations: Observation[],
  wishes: Wish[]
): FragranceDerivedSummary[] {
  const trialsByFragrance = new Map<string, Trial[]>();
  for (const t of trials) {
    const arr = trialsByFragrance.get(t.fraganciaId) ?? [];
    arr.push(t);
    trialsByFragrance.set(t.fraganciaId, arr);
  }

  const obsByFragrance = new Map<string, Observation[]>();
  for (const o of observations) {
    const arr = obsByFragrance.get(o.fraganciaId) ?? [];
    arr.push(o);
    obsByFragrance.set(o.fraganciaId, arr);
  }

  const wishByFragrance = new Map<string, Wish>();
  for (const w of wishes) {
    if (w.estado === 'activo') {
      wishByFragrance.set(w.fraganciaId, w);
    }
  }

  return fragrances
    .filter((f) => !f.descartado)
    .map((fragrance) => {
      const fTrials = (trialsByFragrance.get(fragrance.id) ?? []).sort((a, b) =>
        b.fechaInicio.localeCompare(a.fechaInicio)
      );
      const fObs = (obsByFragrance.get(fragrance.id) ?? []).sort((a, b) => {
        const cmp = b.instante.localeCompare(a.instante);
        return cmp !== 0 ? cmp : b.orden - a.orden;
      });
      const openTrial = fTrials.find((t) => t.estado === 'abierto') ?? null;
      const latestObservation = fObs[0] ?? null;
      const activeWish = wishByFragrance.get(fragrance.id) ?? null;

      const isTested =
        fTrials.length > 0 ||
        Boolean(fragrance.experienciaOriginal) ||
        fragrance.estadoOrigen === 'probado_no_compra_confirmada' ||
        fragrance.estadoOrigen === 'probado_baja_afinidad' ||
        fragrance.estadoOrigen === 'probado_nombre_incierto';

      const isToExplore =
        fragrance.estadoOrigen === 'interes_probar' ||
        activeWish?.intencion === 'probar';

      const needsReview =
        fragrance.requiereRevisionNombre ||
        fragrance.requiereRevisionEstado ||
        fragrance.compraPorConfirmar ||
        fragrance.propiedad === 'compra_historica';

      const timestamps = [
        fragrance.updatedAt,
        latestObservation?.instante ?? '',
        latestObservation?.updatedAt ?? '',
        fTrials[0]?.updatedAt ?? '',
        activeWish?.updatedAt ?? '',
      ].filter(Boolean);
      const lastActivityAt =
        timestamps.sort((a, b) => b.localeCompare(a))[0] ?? fragrance.createdAt;

      const ref = fragrance.perfilReferencia;
      const tipos = classifyPerfumeTypes(fragrance);
      const searchBlob = normalizeSearchText(
        [
          fragrance.nombre,
          ref?.familiaOlfativa ?? '',
          ...tipos.map((id) => id.replaceAll('_', ' ')),
          fragrance.experienciaOriginal ?? '',
          latestObservation?.frase ?? '',
          fragrance.marca ?? '',
          fragrance.version ?? '',
          fragrance.concentracion ?? '',
          fragrance.rolColeccion ?? '',
          fragrance.investigacion?.tiendaReferencia ?? '',
          ...fragrance.aliases,
          ...(ref?.acordesPrincipales ?? []),
          ...(ref?.piramide.salida ?? []),
          ...(ref?.piramide.corazon ?? []),
          ...(ref?.piramide.fondo ?? []),
        ].join(' ')
      );

      return {
        fragrance,
        trials: fTrials,
        observations: fObs,
        openTrial,
        latestObservation,
        activeWish,
        tipos,
        searchBlob,
        isOwnedByMe:
          fragrance.propiedad === 'confirmada' ||
          fragrance.propiedad === 'compra_historica',
        isTested,
        isToExplore,
        needsReview,
        lastActivityAt,
      };
    });
}

export function filterAndSortSummaries(
  summaries: FragranceDerivedSummary[],
  filters: CollectionFilterState
): FragranceDerivedSummary[] {
  const normalizedQuery = normalizeSearchText(filters.query);
  const includeSuggestions = filters.facets.includes('incluir_sugerencias');

  const filtered = summaries.filter((item) => {
    const { fragrance } = item;

    // Las sugerencias históricas del asistente se mantienen separadas salvo que el usuario active su faceta o busque directamente
    if (
      fragrance.esSugerenciaAsistente &&
      !includeSuggestions &&
      normalizedQuery.length === 0
    ) {
      return false;
    }

    if (normalizedQuery.length > 0) {
      if (!item.searchBlob.includes(normalizedQuery)) {
        return false;
      }
    }

    if (filters.propiedad === 'mios' && !item.isOwnedByMe) {
      return false;
    }
    if (filters.propiedad === 'poseidos' && fragrance.propiedad !== 'confirmada') {
      return false;
    }
    if (
      filters.propiedad === 'sin_frasco' &&
      item.isOwnedByMe
    ) {
      return false;
    }
    if (
      filters.propiedad === 'por_confirmar' &&
      fragrance.propiedad !== 'compra_historica' &&
      !fragrance.compraPorConfirmar
    ) {
      return false;
    }

    // Filtro por tipos de perfume (si se seleccionan uno o más, coincide con cualquiera seleccionado)
    if (filters.tipos && filters.tipos.length > 0) {
      const matchesType = filters.tipos.some((t) => item.tipos.includes(t));
      if (!matchesType) return false;
    }

    for (const facet of filters.facets) {
      if (facet === 'incluir_sugerencias') continue;
      if (facet === 'favoritos' && !isHighAffinity(fragrance)) return false;
      if (facet === 'probados' && !item.isTested) return false;
      if (facet === 'ensayo_abierto' && !item.openTrial) return false;
      if (facet === 'por_explorar' && !item.isToExplore) return false;
      if (facet === 'deseos' && !item.activeWish) return false;
      if (facet === 'revision_pendiente' && !item.needsReview) return false;
    }

    return true;
  });

  return filtered.sort((a, b) => {
    if (filters.sort === 'alfabetico') {
      return a.fragrance.nombre.localeCompare(b.fragrance.nombre, 'es');
    }
    if (filters.sort === 'afinidad') {
      const numA = a.fragrance.afinidadEstimada ?? -1;
      const numB = b.fragrance.afinidadEstimada ?? -1;
      if (numA !== numB) {
        return numB - numA;
      }
      const weight = (af: string | null) => {
        switch ((af ?? '').toLowerCase()) {
          case 'favorito':
            return 5;
          case 'muy_alta':
            return 4;
          case 'alta':
            return 3;
          case 'media_alta':
            return 2;
          case 'media':
            return 1;
          default:
            return 0;
        }
      };
      const diff =
        weight(b.fragrance.afinidadOrigen) -
        weight(a.fragrance.afinidadOrigen);
      if (diff !== 0) return diff;
    }
    const cmp = b.lastActivityAt.localeCompare(a.lastActivityAt);
    return cmp !== 0
      ? cmp
      : a.fragrance.nombre.localeCompare(b.fragrance.nombre, 'es');
  });
}

/**
 * Encuentra fragancias existentes con nombre parecido para evitar duplicados involuntarios
 * al registrar manualmente (docs/PRODUCTO.md: "Si aparece un nombre parecido, ofrece vincular o crear una versión distinta").
 */
export function findSimilarFragrances(
  inputName: string,
  fragrances: Fragrance[]
): Fragrance[] {
  const norm = normalizeSearchText(inputName);
  if (norm.length < 3) return [];
  const tokens = norm.split(/\s+/).filter((t) => t.length >= 3);

  return fragrances
    .filter((f) => !f.descartado)
    .filter((f) => {
      const target = normalizeSearchText(
        [f.nombre, f.marca ?? '', f.version ?? '', ...f.aliases].join(' ')
      );
      if (target.includes(norm) || norm.includes(normalizeSearchText(f.nombre))) {
        return true;
      }
      if (tokens.length === 0) return false;
      const hits = tokens.filter((tk) => target.includes(tk)).length;
      return hits >= Math.ceil(tokens.length * 0.6);
    })
    .slice(0, 4);
}

export function isStoreCandidate(s: FragranceDerivedSummary) {
  const f = s.fragrance;
  if (s.isOwnedByMe || f.compraPorConfirmar) return false;
  return Boolean(f.investigacion);
}

export function isNextCandidate(s: FragranceDerivedSummary, wishes: Wish[]) {
  const f = s.fragrance;
  if (s.isOwnedByMe || f.compraPorConfirmar) return false;
  if (s.activeWish) return true;
  if (f.esSugerenciaAsistente || wishes.some((w) => w.fraganciaId === f.id && w.estado === 'pausado')) return false;
  const priority = f.prioridadOrigen ?? '';
  if (priority === 'evitar' || priority === 'referencia') return false;
  return ['inmediata', 'alta'].includes(priority) || s.isToExplore;
}
