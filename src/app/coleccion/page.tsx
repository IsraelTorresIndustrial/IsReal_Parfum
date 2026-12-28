'use client';

import React, { useEffect, useMemo } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowsLeftRight,
  FunnelSimple,
  SortAscending,
  Sparkle,
  X,
} from '@phosphor-icons/react';
import { useLab } from '../../context/LabContext';
import {
  filterAndSortSummaries,
  type CollectionFacet,
  type CollectionFilterState,
  type CollectionPropertyFilter,
  type CollectionSort,
} from '../../domain/search';
import {
  formatScore10,
  getPerfumeTypeDef,
  PERFUME_TYPES,
  type TipoPerfumeId,
} from '../../domain/radar';
import { OwnershipAndExperienceBadges } from '../../components/StatusBadges';

const VALID_PROPS: CollectionPropertyFilter[] = [
  'mios',
  'sin_frasco',
  'todos',
  'poseidos',
  'por_confirmar',
];

const VALID_TYPES = new Set<string>(PERFUME_TYPES.map((t) => t.id));

const FACET_OPTIONS: Array<{ id: CollectionFacet; label: string }> = [
  { id: 'favoritos', label: 'Favoritos / alta afinidad' },
  { id: 'probados', label: 'Con experiencia' },
  { id: 'deseos', label: 'En Próximos Perfumes' },
  { id: 'incluir_sugerencias', label: 'Incluir candidatos históricos' },
];

export default function ColeccionPage() {
  const { hydrated, summaries } = useLab();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const query = searchParams.get('q') ?? '';
  const rawProp = searchParams.get('prop') as CollectionPropertyFilter | null;

  // Por defecto muestra SOLO "Mis perfumes" salvo que el usuario busque desde cabecera o cambie pestaña
  const propiedad: CollectionPropertyFilter =
    rawProp && VALID_PROPS.includes(rawProp)
      ? rawProp
      : query.trim().length > 0
        ? 'todos'
        : 'mios';

  const rawTipos = (searchParams.get('tipos') ?? '')
    .split(',')
    .filter((t): t is TipoPerfumeId => VALID_TYPES.has(t));

  const validFacetSet = new Set(FACET_OPTIONS.map((f) => f.id));
  const facets = (searchParams.get('facets') ?? '')
    .split(',')
    .filter((f): f is CollectionFacet =>
      validFacetSet.has(f as CollectionFacet)
    );

  const rawSort = searchParams.get('sort');
  const sort: CollectionSort =
    rawSort === 'alfabetico'
      ? 'alfabetico'
      : rawSort === 'reciente'
        ? 'reciente'
        : 'afinidad';

  const filters: CollectionFilterState = {
    query,
    propiedad,
    tipos: rawTipos,
    facets,
    sort,
  };

  const scrollStorageKey = `ir_scroll_${pathname}?${searchParams.toString()}`;

  useEffect(() => {
    if (!hydrated || typeof window === 'undefined') return;
    const savedScroll = window.sessionStorage.getItem(scrollStorageKey);
    if (savedScroll) {
      const y = Number(savedScroll);
      if (!Number.isNaN(y) && y > 0) {
        window.requestAnimationFrame(() => {
          window.scrollTo({ top: y, behavior: 'auto' });
        });
      }
    }
  }, [hydrated, scrollStorageKey]);

  const saveCurrentScroll = () => {
    if (typeof window !== 'undefined') {
      window.sessionStorage.setItem(scrollStorageKey, String(window.scrollY));
    }
  };

  const updateParams = (next: Partial<CollectionFilterState>) => {
    const merged: CollectionFilterState = { ...filters, ...next };
    const params = new URLSearchParams();
    if (merged.query.trim()) params.set('q', merged.query);
    if (merged.propiedad !== 'mios') params.set('prop', merged.propiedad);
    if (merged.tipos.length > 0) params.set('tipos', merged.tipos.join(','));
    if (merged.facets.length > 0) params.set('facets', merged.facets.join(','));
    if (merged.sort !== 'afinidad') params.set('sort', merged.sort);
    const qs = params.toString();
    router.replace(qs ? `/coleccion?${qs}` : '/coleccion', { scroll: false });
  };

  const toggleTipo = (tipo: TipoPerfumeId) => {
    const exists = rawTipos.includes(tipo);
    const nextTipos = exists
      ? rawTipos.filter((t) => t !== tipo)
      : [...rawTipos, tipo];
    updateParams({ tipos: nextTipos });
  };

  const toggleFacet = (facet: CollectionFacet) => {
    const exists = facets.includes(facet);
    const nextFacets = exists
      ? facets.filter((f) => f !== facet)
      : [...facets, facet];
    updateParams({ facets: nextFacets });
  };

  const clearAllFilters = () => {
    router.replace('/coleccion', { scroll: false });
  };

  // Base actual del ámbito (sin filtrar por tipo) para mostrar conteos reales en cada botón de tipo
  const scopeBase = filterAndSortSummaries(summaries, {
    query,
    propiedad,
    tipos: [],
    facets,
    sort,
  });

  const countsByScope = useMemo(() => {
    const mios = summaries.filter((s) => s.isOwnedByMe).length;
    const probadosSinFrasco = summaries.filter(
      (s) => !s.isOwnedByMe && !s.fragrance.esSugerenciaAsistente
    ).length;
    const todos = summaries.filter(
      (s) => !s.fragrance.esSugerenciaAsistente
    ).length;
    const sugerencias = summaries.filter(
      (s) => s.fragrance.esSugerenciaAsistente
    ).length;
    return { mios, probadosSinFrasco, todos, sugerencias };
  }, [summaries]);

  if (!hydrated) {
    return <p className="ir-meta">Cargando tu colección...</p>;
  }

  if (summaries.length === 0) {
    return (
      <section className="ir-card ir-stack-4">
        <span className="ir-eyebrow">Colección vacía</span>
        <h1 className="ir-display-lg">Aún no hay fragancias cargadas</h1>
        <div>
          <Link href="/" className="ir-btn ir-btn-primary">
            Volver a Inicio
          </Link>
        </div>
      </section>
    );
  }

  const results = filterAndSortSummaries(summaries, filters);
  const hasActiveExtraFilter =
    query.trim().length > 0 ||
    rawTipos.length > 0 ||
    facets.length > 0 ||
    propiedad !== 'mios';

  const returnParam = encodeURIComponent(
    searchParams.toString()
      ? `/coleccion?${searchParams.toString()}`
      : '/coleccion'
  );

  return (
    <div className="ir-stack-6">
      <header className="ir-row-between">
        <div>
          <span className="ir-eyebrow">Estantería personal</span>
          <h1 className="ir-display-lg">
            {propiedad === 'mios'
              ? 'Mis perfumes'
              : propiedad === 'sin_frasco'
                ? 'Probados y evaluados (sin frasco)'
                : 'Archivo olfativo completo'}
          </h1>
        </div>
        <div className="ir-row">
          <Link href="/deseos" className="ir-btn ir-btn-secondary">
            <Sparkle size={18} weight="duotone" aria-hidden="true" />
            Próximos Perfumes
          </Link>
          <Link href="/laboratorio" className="ir-btn ir-btn-botanical">
            <ArrowsLeftRight size={18} weight="duotone" aria-hidden="true" />
            Comparar
          </Link>
        </div>
      </header>

      <section className="ir-card ir-stack-4" aria-label="Filtros de colección">
        {/* Nivel 1: Ámbito (Mis perfumes por defecto) + Orden */}
        <div className="ir-row-between">
          <div className="ir-row" role="group" aria-label="Ámbito de colección">
            <FunnelSimple size={18} weight="duotone" color="var(--accent)" />
            <button
              type="button"
              className="ir-chip"
              aria-pressed={propiedad === 'mios'}
              onClick={() => updateParams({ propiedad: 'mios' })}
            >
              Mis perfumes ({countsByScope.mios})
            </button>
            <button
              type="button"
              className="ir-chip"
              aria-pressed={propiedad === 'sin_frasco'}
              onClick={() => updateParams({ propiedad: 'sin_frasco' })}
            >
              Probados sin frasco ({countsByScope.probadosSinFrasco})
            </button>
            <button
              type="button"
              className="ir-chip"
              aria-pressed={propiedad === 'todos'}
              onClick={() => updateParams({ propiedad: 'todos' })}
            >
              Todos ({countsByScope.todos})
            </button>
          </div>

          <div className="ir-row">
            <SortAscending size={18} weight="duotone" color="var(--secondary)" />
            <label htmlFor="coleccion-sort" className="ir-meta">
              Orden:
            </label>
            <select
              id="coleccion-sort"
              className="ir-select"
              style={{ width: 'auto', minHeight: '40px', paddingBlock: '6px' }}
              value={sort}
              onChange={(e) =>
                updateParams({
                  sort: e.target.value as CollectionSort,
                })
              }
            >
              <option value="afinidad">Favoritos y afinidad</option>
              <option value="alfabetico">Alfabético (A–Z)</option>
              <option value="reciente">Actividad reciente</option>
            </select>
          </div>
        </div>

        {/* Nivel 2: Separar por TIPOS DE PERFUME con conteos en vivo */}
        <div className="ir-stack-2">
          <span className="ir-meta" style={{ fontSize: '13px' }}>
            Separar por tipo de perfume:
          </span>
          <div
            className="ir-row"
            style={{ gap: '8px' }}
            role="group"
            aria-label="Filtrar por tipo de perfume"
          >
            {PERFUME_TYPES.map((t) => {
              const countInScope = scopeBase.filter((s) =>
                s.tipos.includes(t.id)
              ).length;
              const active = rawTipos.includes(t.id);
              return (
                <button
                  key={t.id}
                  type="button"
                  className="ir-chip"
                  style={{
                    minHeight: '38px',
                    fontSize: '13.5px',
                    opacity: countInScope === 0 && !active ? 0.52 : 1,
                  }}
                  aria-pressed={active}
                  onClick={() => toggleTipo(t.id)}
                >
                  <span
                    aria-hidden="true"
                    style={{
                      width: '9px',
                      height: '9px',
                      borderRadius: '999px',
                      background: t.color,
                    }}
                  />
                  {t.label}
                  <span className="ir-meta tabular" style={{ fontSize: '12px' }}>
                    ({countInScope})
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Nivel 3: Facetas secundarias */}
        <div
          className="ir-row"
          style={{ gap: '8px' }}
          role="group"
          aria-label="Filtros adicionales"
        >
          {FACET_OPTIONS.map((opt) => {
            if (
              opt.id === 'incluir_sugerencias' &&
              (countsByScope.sugerencias === 0 || propiedad === 'mios')
            ) {
              return null;
            }
            const label =
              opt.id === 'incluir_sugerencias'
                ? `${opt.label} (${countsByScope.sugerencias})`
                : opt.label;
            return (
              <button
                key={opt.id}
                type="button"
                className="ir-chip"
                style={{ minHeight: '36px', fontSize: '13px' }}
                aria-pressed={facets.includes(opt.id)}
                onClick={() => toggleFacet(opt.id)}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div className="ir-row-between">
          <p className="ir-meta tabular" aria-live="polite">
            Mostrando <strong>{results.length}</strong> de{' '}
            <strong>{scopeBase.length}</strong> fragancias
            {query.trim() ? ` para “${query.trim()}”` : ''}
          </p>

          {hasActiveExtraFilter && (
            <button
              type="button"
              className="ir-btn ir-btn-ghost"
              style={{ minHeight: '36px', fontSize: '14px' }}
              onClick={clearAllFilters}
            >
              <X size={15} weight="bold" aria-hidden="true" />
              Volver a Mis perfumes
            </button>
          )}
        </div>
      </section>

      {results.length === 0 ? (
        <section className="ir-card ir-stack-3" role="status">
          <h2 className="ir-display-md">
            No tienes perfumes en esta combinación de tipo y filtros
          </h2>
          <p className="ir-meta">
            Justamente ahí puede estar una buena oportunidad para tus{' '}
            <Link href="/deseos" style={{ color: 'var(--accent)', fontWeight: 600 }}>
              Próximos Perfumes
            </Link>
            . También puedes ampliar el filtro a «Todos» para ver probados o
            candidatos.
          </p>
          <div className="ir-row">
            <button
              type="button"
              className="ir-btn ir-btn-primary"
              onClick={clearAllFilters}
            >
              Ver todos mis perfumes
            </button>
            <button
              type="button"
              className="ir-btn ir-btn-secondary"
              onClick={() =>
                updateParams({
                  propiedad: 'todos',
                  facets: ['incluir_sugerencias'],
                })
              }
            >
              Buscar este tipo en probados y candidatos
            </button>
          </div>
        </section>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(305px, 1fr))',
            gap: '20px',
          }}
        >
          {results.map((item) => {
            const snippet =
              item.latestObservation?.frase ??
              item.fragrance.experienciaOriginal ??
              item.fragrance.notasOriginales ??
              'Sin reseña cualitativa todavía.';
            const primaryType = item.tipos[0]
              ? getPerfumeTypeDef(item.tipos[0])
              : null;

            return (
              <Link
                key={item.fragrance.id}
                href={`/ficha/${encodeURIComponent(item.fragrance.id)}?from=${returnParam}`}
                onClick={saveCurrentScroll}
                className="ir-card ir-card-interactive ir-stack-3"
                style={{ justifyContent: 'space-between' }}
              >
                <div className="ir-stack-3">
                  <div
                    className={`ir-aura-ribbon ${primaryType?.auraClass ?? 'ir-aura-wood'}`}
                  />
                  <div className="ir-row-between" style={{ gap: '8px' }}>
                    <OwnershipAndExperienceBadges summary={item} />
                    {typeof item.fragrance.afinidadEstimada === 'number' && (
                      <span
                        className="ir-badge ir-badge-gold tabular"
                        title="Estimación editorial basada en tus comentarios"
                        style={{ fontWeight: 700 }}
                      >
                        {formatScore10(item.fragrance.afinidadEstimada)}
                      </span>
                    )}
                  </div>
                  <div>
                    {(item.fragrance.marca ||
                      item.fragrance.perfilReferencia?.familiaOlfativa) && (
                      <p className="ir-meta">
                        {[
                          item.fragrance.marca,
                          item.fragrance.perfilReferencia?.familiaOlfativa,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    )}
                    <h2 className="ir-display-md">{item.fragrance.nombre}</h2>
                    {item.fragrance.rolColeccion && (
                      <p
                        style={{
                          fontSize: '12.5px',
                          color: 'var(--isreal-sage)',
                          marginTop: '3px',
                          fontWeight: 500,
                        }}
                      >
                        {item.fragrance.rolColeccion}
                      </p>
                    )}
                  </div>

                  {item.tipos.length > 0 && (
                    <div className="ir-row" style={{ gap: '6px' }}>
                      {item.tipos.map((tid) => {
                        const td = getPerfumeTypeDef(tid);
                        return (
                          <span
                            key={tid}
                            className="ir-badge"
                            style={{
                              fontSize: '12px',
                              padding: '3px 9px',
                              borderColor: td.color,
                            }}
                          >
                            <span
                              aria-hidden="true"
                              style={{
                                width: '7px',
                                height: '7px',
                                borderRadius: '999px',
                                background: td.color,
                              }}
                            />
                            {td.shortLabel}
                          </span>
                        );
                      })}
                    </div>
                  )}

                  <p
                    style={{
                      color: 'var(--secondary)',
                      fontSize: '14.5px',
                      display: '-webkit-box',
                      WebkitLineClamp: 3,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                    }}
                  >
                    {snippet}
                  </p>
                </div>

                <div
                  className="ir-row-between ir-meta tabular"
                  style={{
                    paddingTop: '12px',
                    borderTop: '1px solid var(--rule)',
                  }}
                >
                  <span>
                    {typeof item.fragrance.perfilReferencia
                      ?.duracionComunitaria === 'number' &&
                    typeof item.fragrance.perfilReferencia?.estelaComunitaria ===
                      'number'
                      ? `Parfumo ${item.fragrance.perfilReferencia.duracionComunitaria
                          .toFixed(1)
                          .replace('.', ',')} / ${item.fragrance.perfilReferencia.estelaComunitaria
                          .toFixed(1)
                          .replace('.', ',')}`
                      : item.fragrance.perfilReferencia
                        ? 'Con radar y pirámide'
                        : item.fragrance.fechaReferenciaOriginal
                          ? `Ref. ${item.fragrance.fechaReferenciaOriginal}`
                          : 'Ficha cualitativa'}
                  </span>
                  <span style={{ color: 'var(--accent)', fontWeight: 600 }}>
                    Ver ficha →
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
