'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowsLeftRight,
  FunnelSimple,
  SortAscending,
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
import { OwnershipAndExperienceBadges } from '../../components/StatusBadges';

const VALID_PROPS: CollectionPropertyFilter[] = [
  'todos',
  'poseidos',
  'sin_frasco',
  'por_confirmar',
];

const FACET_OPTIONS: Array<{ id: CollectionFacet; label: string }> = [
  { id: 'favoritos', label: 'Favoritos / alta afinidad' },
  { id: 'probados', label: 'Probados' },
  { id: 'por_explorar', label: 'Por explorar' },
  { id: 'deseos', label: 'En guía de regalos' },
  { id: 'revision_pendiente', label: 'Por confirmar' },
  { id: 'incluir_sugerencias', label: 'Incluir candidatos históricos' },
];

function pickAuraClass(seed: string): string {
  const s = seed.toLowerCase();
  if (s.includes('blue') || s.includes('oceano') || s.includes('ice') || s.includes('lluvia') || s.includes('sorrento')) {
    return 'ir-aura-fresh';
  }
  if (s.includes('brun') || s.includes('teriaq') || s.includes('elixir') || s.includes('monaco') || s.includes('ambar')) {
    return 'ir-aura-amber';
  }
  if (s.includes('dreamscape') || s.includes('conquer') || s.includes('iris') || s.includes('nocturn')) {
    return 'ir-aura-prism';
  }
  return 'ir-aura-wood';
}

export default function ColeccionPage() {
  const { hydrated, summaries } = useLab();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const rawProp = searchParams.get('prop') as CollectionPropertyFilter | null;
  const propiedad: CollectionPropertyFilter =
    rawProp && VALID_PROPS.includes(rawProp) ? rawProp : 'todos';

  const rawFacets = (searchParams.get('facets') ?? '')
    .split(',')
    .filter(Boolean) as CollectionFacet[];
  const validFacetSet = new Set(FACET_OPTIONS.map((f) => f.id));
  const facets = rawFacets.filter((f) => validFacetSet.has(f));

  const sort: CollectionSort =
    searchParams.get('sort') === 'alfabetico' ? 'alfabetico' : 'reciente';
  const query = searchParams.get('q') ?? '';

  const filters: CollectionFilterState = {
    query,
    propiedad,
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
    if (merged.propiedad !== 'todos') params.set('prop', merged.propiedad);
    if (merged.facets.length > 0) params.set('facets', merged.facets.join(','));
    if (merged.sort !== 'reciente') params.set('sort', merged.sort);
    const qs = params.toString();
    router.replace(qs ? `/coleccion?${qs}` : '/coleccion', { scroll: false });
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

  if (!hydrated) {
    return <p className="ir-meta">Cargando colección...</p>;
  }

  if (summaries.length === 0) {
    return (
      <section className="ir-card ir-stack-4">
        <span className="ir-eyebrow">Colección vacía</span>
        <h1 className="ir-display-lg">Aún no hay fragancias cargadas</h1>
        <p className="ir-meta">
          Puedes volver al inicio para ver la vitrina de demostración o revisar
          tu respaldo local.
        </p>
        <div className="ir-row">
          <Link href="/" className="ir-btn ir-btn-primary">
            Ir a Inicio
          </Link>
        </div>
      </section>
    );
  }

  const results = filterAndSortSummaries(summaries, filters);
  const baseTotal =
    facets.includes('incluir_sugerencias') || query.trim()
      ? summaries.length
      : summaries.filter((s) => !s.fragrance.esSugerenciaAsistente).length;
  const suggestionCount = summaries.filter(
    (s) => s.fragrance.esSugerenciaAsistente
  ).length;

  const hasActiveFilter =
    query.trim().length > 0 || propiedad !== 'todos' || facets.length > 0;

  const returnParam = encodeURIComponent(
    searchParams.toString()
      ? `/coleccion?${searchParams.toString()}`
      : '/coleccion'
  );

  return (
    <div className="ir-stack-6">
      <header className="ir-row-between">
        <div>
          <span className="ir-eyebrow">Archivo olfativo</span>
          <h1 className="ir-display-lg">Colección, probados y radar</h1>
        </div>
        <Link href="/laboratorio" className="ir-btn ir-btn-botanical">
          <ArrowsLeftRight size={18} weight="duotone" aria-hidden="true" />
          Comparar perfumes
        </Link>
      </header>

      <section className="ir-card ir-stack-4" aria-label="Filtros de colección">
        <div className="ir-row-between">
          <div className="ir-row" role="group" aria-label="Filtrar por propiedad">
            <FunnelSimple size={18} weight="duotone" color="var(--accent)" />
            {(
              [
                ['todos', 'Todos'],
                ['poseidos', 'Lo tengo'],
                ['sin_frasco', 'Sin frasco'],
                ['por_confirmar', 'Por confirmar'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                className="ir-chip"
                aria-pressed={propiedad === id}
                onClick={() => updateParams({ propiedad: id })}
              >
                {label}
              </button>
            ))}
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
                  sort:
                    e.target.value === 'alfabetico' ? 'alfabetico' : 'reciente',
                })
              }
            >
              <option value="reciente">Actividad reciente</option>
              <option value="alfabetico">Alfabético (A–Z)</option>
            </select>
          </div>
        </div>

        <div className="ir-row" role="group" aria-label="Filtros combinables">
          {FACET_OPTIONS.map((opt) => {
            if (opt.id === 'incluir_sugerencias' && suggestionCount === 0) {
              return null;
            }
            const label =
              opt.id === 'incluir_sugerencias'
                ? `${opt.label} (${suggestionCount})`
                : opt.label;
            return (
              <button
                key={opt.id}
                type="button"
                className="ir-chip"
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
            <strong>{baseTotal}</strong> fragancias
            {query.trim() ? ` para “${query.trim()}”` : ''}
          </p>

          {hasActiveFilter && (
            <button
              type="button"
              className="ir-btn ir-btn-ghost"
              style={{ minHeight: '36px', fontSize: '14px' }}
              onClick={clearAllFilters}
            >
              <X size={15} weight="bold" aria-hidden="true" />
              Limpiar todos los filtros
            </button>
          )}
        </div>
      </section>

      {results.length === 0 ? (
        <section className="ir-card ir-stack-3" role="status">
          <h2 className="ir-display-md">
            Ninguna fragancia coincide con la selección actual
          </h2>
          <p className="ir-meta">
            Prueba quitando un filtro o activando los candidatos históricos.
          </p>
          <div className="ir-row">
            <button
              type="button"
              className="ir-btn ir-btn-primary"
              onClick={clearAllFilters}
            >
              Mostrar toda la colección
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
                    className={`ir-aura-ribbon ${pickAuraClass(item.fragrance.nombre)}`}
                  />
                  <OwnershipAndExperienceBadges summary={item} />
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
                  </div>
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
                    {item.fragrance.perfilReferencia
                      ? 'Con radar y pirámide'
                      : item.fragrance.fechaReferenciaOriginal
                        ? `Ref. ${item.fragrance.fechaReferenciaOriginal}`
                        : 'Ficha cualitativa'}
                  </span>
                  <span style={{ color: 'var(--accent)', fontWeight: 600 }}>
                    Explorar →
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
