'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  ArrowsLeftRight,
  Faders,
  ListBullets,
  Sparkle,
  SquaresFour,
  X,
} from '@phosphor-icons/react';
import { useLab } from '../../context/LabContext';
import { Shelf } from '../../components/Shelf';
import { useListPosition } from '../../components/useListPosition';
import {
  filterAndSortSummaries,
  type CollectionFacet,
  type CollectionFilterState,
  type CollectionPropertyFilter,
  type CollectionSort,
} from '../../domain/search';
import { PERFUME_TYPES, type TipoPerfumeId } from '../../domain/radar';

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
  { id: 'incluir_sugerencias', label: 'Candidatos históricos' },
];

const scopes = [
  ['mios', 'Mi estante'],
  ['sin_frasco', 'Sin frasco'],
  ['todos', 'Todos'],
] as const;

export default function ColeccionPage() {
  const { hydrated, summaries } = useLab();
  const params = useSearchParams();
  const from = '/coleccion' + (params.size ? '?' + params.toString() : '');
  const remember = useListPosition(from, hydrated);
  const [expanded, setExpanded] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);

  const query = params.get('q') ?? '';
  const requested = params.get('prop') as CollectionPropertyFilter;
  const propiedad = VALID_PROPS.includes(requested)
    ? requested
    : query
      ? 'todos'
      : 'mios';
  const list = params.get('vista') === 'lista';
  const raw = params.get('sort');
  const sort: CollectionSort =
    raw === 'alfabetico' || raw === 'reciente' ? raw : 'afinidad';
  const tipos = (params.get('tipos') ?? '')
    .split(',')
    .filter((v): v is TipoPerfumeId => VALID_TYPES.has(v));
  const facets = FACET_OPTIONS.filter((f) =>
    params.get('facets')?.split(',').includes(f.id)
  ).map((f) => f.id);

  const filters: CollectionFilterState = {
    query,
    propiedad,
    sort,
    tipos,
    facets,
  };
  const base = filterAndSortSummaries(summaries, { ...filters, tipos: [] });
  const results = tipos.length
    ? base.filter((item) => tipos.some((type) => item.tipos.includes(type)))
    : base;
  const picked = useMemo(
    () =>
      selected
        .map((id) => summaries.find((s) => s.fragrance.id === id))
        .filter((s): s is NonNullable<typeof s> => Boolean(s)),
    [selected, summaries]
  );

  function update(key: string, value: string) {
    const next = new URLSearchParams(window.location.search);
    if (value) next.set(key, value);
    else next.delete(key);
    window.history.replaceState(
      null,
      '',
      '/coleccion' + (next.size ? '?' + next : '')
    );
  }

  function toggle(key: string, values: string[], value: string) {
    update(
      key,
      (values.includes(value)
        ? values.filter((v) => v !== value)
        : [...values, value]
      ).join(',')
    );
  }

  function reset() {
    window.history.replaceState(
      null,
      '',
      '/coleccion' + (list ? '?vista=lista' : '')
    );
    setExpanded(false);
  }

  const active = tipos.length + facets.length;
  const hasFilters =
    active > 0 || Boolean(query) || propiedad !== 'mios' || sort !== 'afinidad';

  if (!hydrated) return <p role="status">Abriendo el estante…</p>;

  return (
    <section className="ir-stack-4 catalog">
      <header className="ir-row-between">
        <div>
          <span className="imprint ir-hide-mobile">Estantería personal</span>
          <h1 className="ir-display-lg">
            {propiedad === 'mios'
              ? 'Mi colección'
              : propiedad === 'sin_frasco'
                ? 'Probados sin frasco'
                : 'Archivo completo'}
          </h1>
        </div>

        <div className="ir-row ir-hide-mobile" style={{ gap: '8px' }}>
          <Link href="/deseos" className="ir-btn ir-btn-secondary">
            <Sparkle size={17} weight="duotone" aria-hidden="true" />
            Próximos
          </Link>
          <Link href="/laboratorio" className="ir-btn ir-btn-botanical">
            <ArrowsLeftRight size={17} weight="duotone" aria-hidden="true" />
            Comparar
          </Link>
        </div>
      </header>

      <div className="catalog-tools">
        <div className="choices" role="group" aria-label="Qué perfumes ver">
          {scopes.map(([key, title]) => (
            <button
              key={key}
              type="button"
              aria-pressed={propiedad === key}
              onClick={() => update('prop', key)}
            >
              {title}
            </button>
          ))}
        </div>

        <div className="ir-row">
          <button
            type="button"
            className="text-action"
            aria-expanded={expanded}
            aria-controls="filter-options"
            onClick={() => setExpanded(!expanded)}
          >
            <Faders size={18} /> Filtros{active > 0 && ' (' + active + ')'}
          </button>
          <div className="choices" role="group" aria-label="Formato">
            <button
              type="button"
              aria-label="Estante"
              aria-pressed={!list}
              onClick={() => update('vista', '')}
            >
              <SquaresFour size={19} />
            </button>
            <button
              type="button"
              aria-label="Lista"
              aria-pressed={list}
              onClick={() => update('vista', 'lista')}
            >
              <ListBullets size={19} />
            </button>
          </div>
        </div>
      </div>

      <div hidden={!expanded} id="filter-options">
        <div className="ir-stack-3 ir-card">
          <div className="ir-row">
            <label>
              Ordenar{' '}
              <select
                value={sort}
                onChange={(e) => update('sort', e.target.value)}
                className="journal-input"
              >
                <option value="afinidad">Afinidad</option>
                <option value="reciente">Más recientes</option>
                <option value="alfabetico">A a Z</option>
              </select>
            </label>
            {FACET_OPTIONS.map((f) => (
              <button
                type="button"
                className="ir-chip"
                key={f.id}
                aria-pressed={facets.includes(f.id)}
                onClick={() => toggle('facets', facets, f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>
          <p className="ir-meta">
            Elige uno o varios aromas para separar tu estantería. También puedes
            tocar «+» en hasta 3 frascos para llevarlos directo al Comparador.
          </p>
        </div>
      </div>

      {/* Carril fotográfico de las 7 familias olfativas */}
      <div className="scent-rail" role="group" aria-label="Filtrar por aroma">
        {PERFUME_TYPES.map((t) => {
          const count = base.filter((s) => s.tipos.includes(t.id)).length;
          const pressed = tipos.includes(t.id);
          if (!count && !pressed && !expanded) return null;
          return (
            <button
              type="button"
              className="scent-swatch"
              key={t.id}
              disabled={!count && !pressed}
              aria-pressed={pressed}
              onClick={() => toggle('tipos', tipos, t.id)}
            >
              <span
                style={{ backgroundImage: `url(/escenas/${t.id}.webp)` }}
              />
              {t.shortLabel} {count}
              {pressed && <X size={14} />}
            </button>
          );
        })}
      </div>

      <div className="ir-row-between">
        <span role="status" className="ir-meta tabular">
          {results.length} {results.length === 1 ? 'perfume' : 'perfumes'}
          {query && ' para “' + query + '”'}
        </span>
        {hasFilters && (
          <button type="button" className="text-action" onClick={reset}>
            Limpiar filtros <X size={15} />
          </button>
        )}
      </div>

      {/* Bandeja flotante de selección rápida para Comparador */}
      {picked.length > 0 && (
        <div className="compare-tray">
          {picked.map(({ fragrance: f }) => (
            <button
              type="button"
              className="text-action"
              key={f.id}
              aria-label={'Quitar ' + f.nombre}
              onClick={() => setSelected(selected.filter((id) => id !== f.id))}
            >
              {f.nombre} <X size={14} />
            </button>
          ))}
          {picked.length < 2 ? (
            <span className="ir-meta">Elige otro perfume con +</span>
          ) : (
            <Link
              className="ir-btn ir-btn-primary"
              href={
                '/laboratorio?' +
                new URLSearchParams(
                  picked.map(({ fragrance }, i) => ['abc'[i]!, fragrance.id])
                )
              }
            >
              Comparar ({picked.length})
            </Link>
          )}
        </div>
      )}

      {results.length ? (
        <Shelf
          items={results}
          list={list}
          from={from}
          selected={selected}
          remember={remember}
          onToggle={(id) =>
            setSelected((old) =>
              old.includes(id)
                ? old.filter((v) => v !== id)
                : [...old, id].slice(0, 3)
            )
          }
        />
      ) : (
        <div className="ir-card ir-stack-3">
          <h2 className="ir-display-md">
            {hasFilters
              ? 'No encontré coincidencias con estos filtros'
              : 'Tu estante aún está vacío'}
          </h2>
          <div className="ir-row">
            {hasFilters && (
              <button
                type="button"
                onClick={reset}
                className="ir-btn ir-btn-secondary"
              >
                Quitar filtros
              </button>
            )}
            <Link href="/coleccion?prop=todos" className="text-action">
              Ver todo el archivo
            </Link>
            <Link href="/deseos" className="text-action">
              Ver Próximos Perfumes
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}
