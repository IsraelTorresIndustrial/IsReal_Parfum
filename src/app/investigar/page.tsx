'use client';

import React, { useMemo, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import {
  ArrowsLeftRight,
  Binoculars,
  CaretDown,
  CaretUp,
  Check,
  CheckSquare,
  Copy,
  ListBullets,
  MagnifyingGlass,
  SortAscending,
  Square,
  SquaresFour,
  Star,
  X,
} from '@phosphor-icons/react';
import { useLab } from '../../context/LabContext';
import {
  formatClp,
  formatScore10,
  getPerfumeTypeDef,
} from '../../domain/radar';
import { normalizeSearchText } from '../../domain/search';
import type { InvestigationGroupId } from '../../domain/types';

type GroupFilterId = 'todos' | 'top5' | InvestigationGroupId;
type InvestigateSort = 'orden' | 'precio_asc' | 'parfumo_desc' | 'alfabetico';

const GROUP_META: Record<
  InvestigationGroupId,
  { short: string; full: string; color: string; aura: string }
> = {
  amaderados_bosque: {
    short: 'A · Bosque / madera',
    full: 'A · Amaderados, verdes y herbales (evolución de Sherif)',
    color: '#10B981',
    aura: 'ir-aura-wood',
  },
  elegantes_versatiles: {
    short: 'B · Elegantes / oficina',
    full: 'B · Elegantes y versátiles (competidores de Conquer)',
    color: '#4F6DFF',
    aura: 'ir-aura-prism',
  },
  cuero_dulzor: {
    short: 'C · Cuero y dulzor',
    full: 'C · Cuero, madera y dulzor sofisticado',
    color: '#EA580C',
    aura: 'ir-aura-amber',
  },
  frescos_acuaticos: {
    short: 'D · Frescos / acuáticos',
    full: 'D · Frescos y acuáticos con personalidad',
    color: '#00B8D9',
    aura: 'ir-aura-fresh',
  },
};

const subscribeMobile = (cb: () => void) => {
  if (typeof window === 'undefined') return () => {};
  const mq = window.matchMedia('(max-width: 768px)');
  mq.addEventListener('change', cb);
  return () => mq.removeEventListener('change', cb);
};
const getMobileSnapshot = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(max-width: 768px)').matches;
const getServerMobileSnapshot = () => false;

function formatPrioridadInv(
  p: 'muy_alta' | 'alta' | 'media' | 'secundaria'
): { label: string; cls: string } {
  switch (p) {
    case 'muy_alta':
      return { label: 'Prioridad muy alta', cls: 'ir-badge-owned' };
    case 'alta':
      return { label: 'Prioridad alta', cls: 'ir-badge-gold' };
    case 'secundaria':
      return { label: 'Secundaria', cls: '' };
    default:
      return { label: 'Por probar', cls: 'ir-badge-tested' };
  }
}

export default function InvestigarPage() {
  const { hydrated, summaries } = useLab();
  const isMobile = useSyncExternalStore(
    subscribeMobile,
    getMobileSnapshot,
    getServerMobileSnapshot
  );

  const [manualView, setManualView] = useState<'lista' | 'tarjetas' | null>(
    null
  );
  const [groupFilter, setGroupFilter] = useState<GroupFilterId>('todos');
  const [sortBy, setSortBy] = useState<InvestigateSort>('orden');
  const [query, setQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [deselectedIds, setDeselectedIds] = useState<Set<string>>(new Set());
  const [copiedNotice, setCopiedNotice] = useState<string | null>(null);

  const viewMode: 'lista' | 'tarjetas' =
    manualView ?? (isMobile ? 'lista' : 'lista');

  const investigationItems = useMemo(() => {
    return summaries
      .filter((s) => Boolean(s.fragrance.investigacion))
      .sort(
        (a, b) =>
          (a.fragrance.investigacion?.orden ?? 999) -
          (b.fragrance.investigacion?.orden ?? 999)
      );
  }, [summaries]);

  const top5Items = useMemo(() => {
    return investigationItems
      .filter((s) => typeof s.fragrance.investigacion?.topVisitaPosicion === 'number')
      .sort(
        (a, b) =>
          (a.fragrance.investigacion?.topVisitaPosicion ?? 99) -
          (b.fragrance.investigacion?.topVisitaPosicion ?? 99)
      );
  }, [investigationItems]);

  const anchorOwnedId = useMemo(
    () => summaries.find((s) => s.isOwnedByMe)?.fragrance.id ?? '',
    [summaries]
  );

  const filteredItems = useMemo(() => {
    const q = normalizeSearchText(query);
    const list = investigationItems.filter((item) => {
      const inv = item.fragrance.investigacion!;
      if (groupFilter === 'top5' && typeof inv.topVisitaPosicion !== 'number') {
        return false;
      }
      if (
        groupFilter !== 'todos' &&
        groupFilter !== 'top5' &&
        inv.grupo !== groupFilter
      ) {
        return false;
      }
      if (!q) return true;
      const ref = item.fragrance.perfilReferencia;
      const hay = normalizeSearchText(
        [
          item.fragrance.nombre,
          item.fragrance.marca ?? '',
          inv.tiendaReferencia ?? '',
          inv.notaInvestigacion ?? '',
          ...(ref?.acordesPrincipales ?? []),
          ...(ref?.piramide.salida ?? []),
          ...(ref?.piramide.corazon ?? []),
          ...(ref?.piramide.fondo ?? []),
        ].join(' ')
      );
      return hay.includes(q);
    });

    return [...list].sort((a, b) => {
      const invA = a.fragrance.investigacion!;
      const invB = b.fragrance.investigacion!;
      if (sortBy === 'precio_asc') {
        const pa = a.fragrance.precioReferenciaClp ?? 9999999;
        const pb = b.fragrance.precioReferenciaClp ?? 9999999;
        return pa - pb || invA.orden - invB.orden;
      }
      if (sortBy === 'parfumo_desc') {
        const da = a.fragrance.perfilReferencia?.duracionComunitaria ?? -1;
        const db = b.fragrance.perfilReferencia?.duracionComunitaria ?? -1;
        if (db !== da) return db - da;
        const ea = a.fragrance.perfilReferencia?.estelaComunitaria ?? -1;
        const eb = b.fragrance.perfilReferencia?.estelaComunitaria ?? -1;
        return eb - ea || invA.orden - invB.orden;
      }
      if (sortBy === 'alfabetico') {
        return a.fragrance.nombre.localeCompare(b.fragrance.nombre, 'es');
      }
      if (groupFilter === 'top5') {
        return (
          (invA.topVisitaPosicion ?? 99) - (invB.topVisitaPosicion ?? 99)
        );
      }
      return invA.orden - invB.orden;
    });
  }, [investigationItems, groupFilter, query, sortBy]);

  const selectedItems = useMemo(
    () =>
      investigationItems.filter((s) => !deselectedIds.has(s.fragrance.id)),
    [investigationItems, deselectedIds]
  );

  if (!hydrated) {
    return <p className="ir-meta">Cargando perfumes por investigar...</p>;
  }

  const toggleSelect = (id: string) => {
    setDeselectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectAll = () => setDeselectedIds(new Set());
  const selectNone = () =>
    setDeselectedIds(new Set(investigationItems.map((s) => s.fragrance.id)));
  const selectOnlyTop5 = () => {
    const topIds = new Set(top5Items.map((s) => s.fragrance.id));
    setDeselectedIds(
      new Set(
        investigationItems
          .filter((s) => !topIds.has(s.fragrance.id))
          .map((s) => s.fragrance.id)
      )
    );
  };

  const handleCopySelected = () => {
    const toCopy = selectedItems;
    if (toCopy.length === 0) return;
    const lines = [
      'Hola, ¿tienen disponibles para probar o en stock estos perfumes?',
      '',
      ...toCopy.map((s, idx) => {
        const conc = s.fragrance.concentracion
          ? ` (${s.fragrance.concentracion})`
          : '';
        return `${idx + 1}. ${s.fragrance.nombre}${conc}`;
      }),
    ];
    void navigator.clipboard?.writeText(lines.join('\n'));
    setCopiedNotice(
      `Lista copiada (${toCopy.length} ${toCopy.length === 1 ? 'perfume' : 'perfumes'} seleccionados).`
    );
    window.setTimeout(() => setCopiedNotice(null), 2600);
  };

  const groupCounts: Record<InvestigationGroupId, number> = {
    amaderados_bosque: investigationItems.filter(
      (s) => s.fragrance.investigacion?.grupo === 'amaderados_bosque'
    ).length,
    elegantes_versatiles: investigationItems.filter(
      (s) => s.fragrance.investigacion?.grupo === 'elegantes_versatiles'
    ).length,
    cuero_dulzor: investigationItems.filter(
      (s) => s.fragrance.investigacion?.grupo === 'cuero_dulzor'
    ).length,
    frescos_acuaticos: investigationItems.filter(
      (s) => s.fragrance.investigacion?.grupo === 'frescos_acuaticos'
    ).length,
  };

  return (
    <div className="ir-stack-4">
      {/* Cabecera limpia y directa (optimizada para teléfono en tienda) */}
      <header className="ir-row-between ir-animate-in" style={{ gap: '10px' }}>
        <div>
          <span className="ir-eyebrow ir-hide-mobile">
            <Binoculars size={15} weight="duotone" aria-hidden="true" />
            Radar de exploración · Preguntar en perfumería
          </span>
          <h1 className="ir-display-lg">
            Investigar ({investigationItems.length})
          </h1>
        </div>

        <div
          className="ir-segmented"
          role="group"
          aria-label="Formato de vista en Investigar"
          style={{ width: 'auto' }}
        >
          <button
            type="button"
            className="ir-segmented-btn"
            style={{ minHeight: '34px', padding: '4px 12px', fontSize: '12.5px' }}
            aria-pressed={viewMode === 'lista'}
            onClick={() => setManualView('lista')}
          >
            <ListBullets size={15} weight="bold" aria-hidden="true" />
            Lista
          </button>
          <button
            type="button"
            className="ir-segmented-btn"
            style={{ minHeight: '34px', padding: '4px 12px', fontSize: '12.5px' }}
            aria-pressed={viewMode === 'tarjetas'}
            onClick={() => setManualView('tarjetas')}
          >
            <SquaresFour size={15} weight="duotone" aria-hidden="true" />
            Tarjetas
          </button>
        </div>
      </header>

      {/* Tira rápida del Top 5 para próxima visita */}
      {top5Items.length > 0 && (
        <section
          className="ir-stack-2 ir-animate-in"
          aria-label="Top 5 recomendado para próxima visita a perfumería"
        >
          <div className="ir-row-between" style={{ gap: '8px' }}>
            <span className="ir-eyebrow" style={{ fontSize: '11.5px' }}>
              <Star size={14} weight="duotone" aria-hidden="true" />
              Top 5 próxima visita · Compatibilidad predictiva IA (sin probar)
            </span>
          </div>
          <div className="ir-scroll-strip" style={{ gap: '10px' }}>
            {top5Items.map((item) => {
              const inv = item.fragrance.investigacion!;
              return (
                <button
                  key={item.fragrance.id}
                  type="button"
                  onClick={() => {
                    setGroupFilter('top5');
                    setExpandedId(item.fragrance.id);
                  }}
                  className="ir-card ir-card-interactive"
                  style={{
                    padding: '10px 13px',
                    minWidth: '185px',
                    maxWidth: '215px',
                    textAlign: 'left',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '4px',
                  }}
                >
                  <div className="ir-row-between" style={{ gap: '6px' }}>
                    <span
                      className="ir-badge ir-badge-owned tabular"
                      style={{ fontSize: '11px', padding: '2px 7px' }}
                    >
                      #{inv.topVisitaPosicion} ·{' '}
                      {formatScore10(inv.puntajePredictivoIa)}
                    </span>
                    {typeof item.fragrance.precioReferenciaClp === 'number' && (
                      <span
                        className="ir-meta tabular"
                        style={{ fontSize: '11.5px', fontWeight: 600 }}
                      >
                        ${item.fragrance.precioReferenciaClp.toLocaleString('es-CL')}
                      </span>
                    )}
                  </div>
                  <strong
                    style={{
                      fontSize: '13.5px',
                      lineHeight: 1.25,
                      color: 'var(--ink)',
                    }}
                  >
                    {item.fragrance.nombre}
                  </strong>
                  <span className="ir-meta" style={{ fontSize: '11.5px' }}>
                    {inv.tiendaReferencia ?? 'Referencia Chile'}
                    {typeof item.fragrance.perfilReferencia
                      ?.duracionComunitaria === 'number'
                      ? ` · Parfumo ${formatScore10(item.fragrance.perfilReferencia.duracionComunitaria)}`
                      : ''}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Barra compacta de búsqueda, grupos, orden y lista copiable */}
      <section
        className="ir-card ir-stack-2"
        style={{ padding: '12px 14px' }}
        aria-label="Filtros y lista copiable de investigación"
      >
        {/* Fila 1: Buscador + Copiar seleccionados */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: 0 }}>
            <span className="ir-search-icon" aria-hidden="true">
              <MagnifyingGlass size={16} weight="duotone" />
            </span>
            <label htmlFor="inv-search" className="sr-only">
              Buscar perfume, nota o tienda
            </label>
            <input
              id="inv-search"
              type="search"
              className="ir-search-input"
              style={{ minHeight: '38px', fontSize: '14px' }}
              placeholder="Filtrar nombre, nota o tienda..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              autoComplete="off"
            />
            {query.length > 0 && (
              <button
                type="button"
                className="ir-search-clear"
                onClick={() => setQuery('')}
                aria-label="Limpiar búsqueda"
              >
                <X size={14} weight="bold" />
              </button>
            )}
          </div>

          <button
            type="button"
            className="ir-btn ir-btn-primary"
            style={{
              minHeight: '38px',
              padding: '5px 13px',
              fontSize: '12.5px',
              flexShrink: 0,
            }}
            onClick={handleCopySelected}
            disabled={selectedItems.length === 0}
          >
            {copiedNotice ? (
              <>
                <Check size={15} weight="bold" aria-hidden="true" />
                Copiada
              </>
            ) : (
              <>
                <Copy size={15} weight="duotone" aria-hidden="true" />
                Copiar ({selectedItems.length})
              </>
            )}
          </button>
        </div>

        {/* Fila 2: Grupos A / B / C / D + Top 5 */}
        <div
          className="ir-scroll-strip"
          role="group"
          aria-label="Filtrar por categoría de investigación"
        >
          <button
            type="button"
            className="ir-chip"
            style={{ minHeight: '34px', fontSize: '12.5px', padding: '4px 11px' }}
            aria-pressed={groupFilter === 'todos'}
            onClick={() => setGroupFilter('todos')}
          >
            Todos ({investigationItems.length})
          </button>
          <button
            type="button"
            className="ir-chip"
            style={{ minHeight: '34px', fontSize: '12.5px', padding: '4px 11px' }}
            aria-pressed={groupFilter === 'top5'}
            onClick={() => setGroupFilter('top5')}
          >
            <Star size={13} weight="duotone" aria-hidden="true" />
            Top 5 visita ({top5Items.length})
          </button>
          {(Object.keys(GROUP_META) as InvestigationGroupId[]).map((gid) => (
            <button
              key={gid}
              type="button"
              className="ir-chip"
              style={{
                minHeight: '34px',
                fontSize: '12.5px',
                padding: '4px 11px',
              }}
              aria-pressed={groupFilter === gid}
              onClick={() => setGroupFilter(gid)}
            >
              <span
                aria-hidden="true"
                style={{
                  width: '7px',
                  height: '7px',
                  borderRadius: '999px',
                  background: GROUP_META[gid].color,
                }}
              />
              {GROUP_META[gid].short} ({groupCounts[gid]})
            </button>
          ))}
        </div>

        {/* Fila 3: Controles rápidos de selección + Orden */}
        <div className="ir-row-between" style={{ gap: '8px', paddingTop: '2px' }}>
          <div className="ir-row" style={{ gap: '6px' }}>
            <span className="ir-meta tabular" style={{ fontSize: '12px' }}>
              <strong>{selectedItems.length}</strong>/{investigationItems.length}{' '}
              marcados:
            </span>
            <button
              type="button"
              className="ir-chip"
              style={{ minHeight: '28px', fontSize: '11.5px', padding: '2px 8px' }}
              onClick={selectOnlyTop5}
            >
              Solo Top 5
            </button>
            <button
              type="button"
              className="ir-chip"
              style={{ minHeight: '28px', fontSize: '11.5px', padding: '2px 8px' }}
              onClick={selectAll}
            >
              Todos
            </button>
            <button
              type="button"
              className="ir-chip"
              style={{ minHeight: '28px', fontSize: '11.5px', padding: '2px 8px' }}
              onClick={selectNone}
            >
              Ninguno
            </button>
          </div>

          <div className="ir-row" style={{ gap: '6px' }}>
            <SortAscending
              size={15}
              weight="duotone"
              color="var(--secondary)"
              aria-hidden="true"
            />
            <label htmlFor="inv-sort" className="sr-only">
              Ordenar lista de investigación
            </label>
            <select
              id="inv-sort"
              className="ir-select"
              style={{
                width: 'auto',
                minHeight: '32px',
                padding: '3px 10px',
                fontSize: '12.5px',
              }}
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as InvestigateSort)}
            >
              <option value="orden">Orden recomendado</option>
              <option value="precio_asc">Menor precio CLP</option>
              <option value="parfumo_desc">Mayor duración Parfumo</option>
              <option value="alfabetico">A–Z</option>
            </select>
          </div>
        </div>

        {copiedNotice && (
          <div
            className="ir-alert ir-alert-success"
            style={{ padding: '8px 12px', fontSize: '13px' }}
            role="status"
          >
            {copiedNotice}
          </div>
        )}
      </section>

      {/* Listado principal (Lista compacta con checkboxes o Tarjetas) */}
      {filteredItems.length === 0 ? (
        <div className="ir-card ir-stack-2">
          <p className="ir-meta">
            No hay perfumes en esta búsqueda dentro de Investigar.
          </p>
          <div>
            <button
              type="button"
              className="ir-btn ir-btn-secondary"
              style={{ minHeight: '36px', fontSize: '13px' }}
              onClick={() => {
                setQuery('');
                setGroupFilter('todos');
              }}
            >
              Ver los {investigationItems.length} perfumes
            </button>
          </div>
        </div>
      ) : viewMode === 'lista' ? (
        <div className="ir-list-shell" role="list">
          {filteredItems.map((item) => {
            const f = item.fragrance;
            const inv = f.investigacion!;
            const ref = f.perfilReferencia;
            const gMeta = GROUP_META[inv.grupo];
            const prio = formatPrioridadInv(inv.prioridadInvestigacion);
            const isChecked = !deselectedIds.has(f.id);
            const isExpanded = expandedId === f.id;

            return (
              <div key={f.id} className="ir-list-item" role="listitem">
                <div style={{ display: 'flex', alignItems: 'stretch' }}>
                  {/* Checkbox táctil independiente */}
                  <button
                    type="button"
                    onClick={() => toggleSelect(f.id)}
                    aria-label={
                      isChecked
                        ? `Quitar ${f.nombre} de la lista copiable`
                        : `Incluir ${f.nombre} en la lista copiable`
                    }
                    aria-pressed={isChecked}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: '42px',
                      flexShrink: 0,
                      background: 'transparent',
                      border: 'none',
                      cursor: 'pointer',
                      color: isChecked ? 'var(--accent)' : 'var(--secondary)',
                    }}
                  >
                    {isChecked ? (
                      <CheckSquare size={20} weight="fill" aria-hidden="true" />
                    ) : (
                      <Square size={20} weight="regular" aria-hidden="true" />
                    )}
                  </button>

                  {/* Fila expandible */}
                  <button
                    type="button"
                    className="ir-list-trigger"
                    style={{ paddingLeft: '2px' }}
                    aria-expanded={isExpanded}
                    onClick={() => setExpandedId(isExpanded ? null : f.id)}
                  >
                    <span
                      className="ir-list-accent"
                      style={{ background: gMeta.color }}
                      aria-hidden="true"
                    />
                    <span className="ir-list-main">
                      <span className="ir-list-title">{f.nombre}</span>
                      <span className="ir-list-sub tabular">
                        {typeof f.precioReferenciaClp === 'number' && (
                          <strong style={{ color: 'var(--ink)' }}>
                            {formatClp(f.precioReferenciaClp)}
                          </strong>
                        )}
                        {inv.tiendaReferencia && (
                          <span>
                            · {inv.tiendaReferencia}
                            {inv.agotadoReferencia ? ' (agotado ref.)' : ''}
                          </span>
                        )}
                        {typeof ref?.duracionComunitaria === 'number' &&
                          typeof ref?.estelaComunitaria === 'number' && (
                            <span>
                              · Parfumo{' '}
                              {ref.duracionComunitaria
                                .toFixed(1)
                                .replace('.', ',')}{' '}
                              /{' '}
                              {ref.estelaComunitaria
                                .toFixed(1)
                                .replace('.', ',')}
                            </span>
                          )}
                      </span>
                    </span>

                    <span className="ir-list-right">
                      {typeof inv.topVisitaPosicion === 'number' ? (
                        <span
                          className="ir-badge ir-badge-owned tabular"
                          style={{
                            fontSize: '11.5px',
                            padding: '3px 8px',
                            fontWeight: 700,
                          }}
                          title="Compatibilidad predictiva IA (no es valoración comunitaria ni prueba en piel)"
                        >
                          Top #{inv.topVisitaPosicion} ·{' '}
                          {formatScore10(inv.puntajePredictivoIa)}
                        </span>
                      ) : (
                        <span
                          className={`ir-badge ${prio.cls}`}
                          style={{ fontSize: '11px', padding: '2px 8px' }}
                        >
                          {inv.prioridadInvestigacion === 'muy_alta'
                            ? 'Muy alta'
                            : inv.prioridadInvestigacion === 'alta'
                              ? 'Alta'
                              : inv.prioridadInvestigacion === 'secundaria'
                                ? 'Secundaria'
                                : 'Probar'}
                        </span>
                      )}

                      {isExpanded ? (
                        <CaretUp size={16} weight="bold" color="var(--secondary)" />
                      ) : (
                        <CaretDown
                          size={16}
                          weight="bold"
                          color="var(--secondary)"
                        />
                      )}
                    </span>
                  </button>
                </div>

                {isExpanded && (
                  <div className="ir-list-detail">
                    <div className="ir-row" style={{ gap: '6px' }}>
                      <span
                        className="ir-badge"
                        style={{
                          fontSize: '11.5px',
                          padding: '2px 8px',
                          borderColor: gMeta.color,
                        }}
                      >
                        {gMeta.short}
                      </span>
                      {item.tipos.map((tid) => {
                        const td = getPerfumeTypeDef(tid);
                        return (
                          <span
                            key={tid}
                            className="ir-badge"
                            style={{
                              fontSize: '11.5px',
                              padding: '2px 8px',
                              borderColor: td.color,
                            }}
                          >
                            {td.shortLabel}
                          </span>
                        );
                      })}
                      {inv.agotadoReferencia && (
                        <span
                          className="ir-badge ir-badge-warn"
                          style={{ fontSize: '11.5px', padding: '2px 8px' }}
                        >
                          Agotado en ref.
                        </span>
                      )}
                    </div>

                    {inv.notaInvestigacion && (
                      <p style={{ fontSize: '14px', color: 'var(--ink)' }}>
                        {inv.notaInvestigacion}
                      </p>
                    )}

                    {f.advertenciaExploracion && (
                      <p
                        className="ir-alert ir-alert-warn"
                        style={{ padding: '8px 12px', fontSize: '13px' }}
                      >
                        <strong>⚠ Al probar en tienda:</strong>{' '}
                        {f.advertenciaExploracion}
                      </p>
                    )}

                    {ref &&
                      (ref.piramide.salida.length > 0 ||
                        ref.piramide.corazon.length > 0 ||
                        ref.piramide.fondo.length > 0) && (
                        <div
                          className="ir-stack-2"
                          style={{
                            fontSize: '12.5px',
                            color: 'var(--secondary)',
                          }}
                        >
                          {ref.piramide.salida.length > 0 && (
                            <span>
                              <strong style={{ color: 'var(--ink)' }}>
                                Salida:
                              </strong>{' '}
                              {ref.piramide.salida.join(' · ')}
                            </span>
                          )}
                          {ref.piramide.corazon.length > 0 && (
                            <span>
                              <strong style={{ color: 'var(--ink)' }}>
                                Corazón:
                              </strong>{' '}
                              {ref.piramide.corazon.join(' · ')}
                            </span>
                          )}
                          {ref.piramide.fondo.length > 0 && (
                            <span style={{ color: 'var(--isreal-sage)' }}>
                              <strong>Fondo:</strong>{' '}
                              {ref.piramide.fondo.join(' · ')}
                            </span>
                          )}
                        </div>
                      )}

                    <div
                      className="ir-row"
                      style={{ gap: '8px', paddingTop: '4px' }}
                    >
                      <Link
                        href={`/ficha/${encodeURIComponent(f.id)}?from=%2Finvestigar`}
                        className="ir-btn ir-btn-primary"
                        style={{
                          minHeight: '38px',
                          padding: '6px 14px',
                          fontSize: '13px',
                        }}
                      >
                        Ver ficha y radar →
                      </Link>
                      {anchorOwnedId && (
                        <Link
                          href={`/laboratorio?a=${encodeURIComponent(f.id)}&b=${encodeURIComponent(anchorOwnedId)}`}
                          className="ir-btn ir-btn-secondary"
                          style={{
                            minHeight: '38px',
                            padding: '6px 14px',
                            fontSize: '13px',
                          }}
                        >
                          <ArrowsLeftRight size={15} weight="duotone" />
                          Comparar
                        </Link>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="ir-grid-cards">
          {filteredItems.map((item) => {
            const f = item.fragrance;
            const inv = f.investigacion!;
            const ref = f.perfilReferencia;
            const gMeta = GROUP_META[inv.grupo];
            const prio = formatPrioridadInv(inv.prioridadInvestigacion);
            const isChecked = !deselectedIds.has(f.id);

            return (
              <article
                key={f.id}
                className="ir-card ir-card-interactive ir-stack-3"
                style={{ justifyContent: 'space-between' }}
              >
                <div className="ir-stack-3">
                  <div className={`ir-aura-ribbon ${gMeta.aura}`} />
                  <div className="ir-row-between" style={{ gap: '8px' }}>
                    <button
                      type="button"
                      className="ir-chip"
                      style={{
                        minHeight: '30px',
                        padding: '3px 9px',
                        fontSize: '12px',
                      }}
                      aria-pressed={isChecked}
                      onClick={() => toggleSelect(f.id)}
                    >
                      {isChecked ? (
                        <CheckSquare size={14} weight="fill" />
                      ) : (
                        <Square size={14} weight="regular" />
                      )}
                      #{inv.orden}
                    </button>
                    {typeof inv.topVisitaPosicion === 'number' ? (
                      <span className="ir-badge ir-badge-owned tabular">
                        Top #{inv.topVisitaPosicion} ·{' '}
                        {formatScore10(inv.puntajePredictivoIa)} IA
                      </span>
                    ) : (
                      <span className={`ir-badge ${prio.cls}`}>
                        {prio.label}
                      </span>
                    )}
                  </div>

                  <div>
                    <p className="ir-meta">{gMeta.short}</p>
                    <h2 className="ir-display-md">{f.nombre}</h2>
                    <p
                      className="ir-meta tabular"
                      style={{ marginTop: '4px', fontWeight: 600 }}
                    >
                      {typeof f.precioReferenciaClp === 'number'
                        ? formatClp(f.precioReferenciaClp)
                        : 'Precio por consultar'}
                      {inv.tiendaReferencia ? ` · ${inv.tiendaReferencia}` : ''}
                      {inv.agotadoReferencia ? ' · Agotado ref.' : ''}
                    </p>
                  </div>

                  {inv.notaInvestigacion && (
                    <p style={{ fontSize: '14px', color: 'var(--secondary)' }}>
                      {inv.notaInvestigacion}
                    </p>
                  )}

                  {f.advertenciaExploracion && (
                    <p
                      style={{
                        fontSize: '12.5px',
                        color: 'var(--warn-ink)',
                        background: 'var(--warn-bg)',
                        border: '1px solid var(--warn-border)',
                        borderRadius: '10px',
                        padding: '7px 10px',
                      }}
                    >
                      ⚠ {f.advertenciaExploracion}
                    </p>
                  )}
                </div>

                <div
                  className="ir-row-between ir-meta tabular"
                  style={{
                    paddingTop: '12px',
                    borderTop: '1px solid var(--rule)',
                  }}
                >
                  <span>
                    {typeof ref?.duracionComunitaria === 'number' &&
                    typeof ref?.estelaComunitaria === 'number'
                      ? `Parfumo ${ref.duracionComunitaria.toFixed(1).replace('.', ',')} / ${ref.estelaComunitaria.toFixed(1).replace('.', ',')}`
                      : 'Sin puntaje Parfumo'}
                  </span>
                  <Link
                    href={`/ficha/${encodeURIComponent(f.id)}?from=%2Finvestigar`}
                    style={{ color: 'var(--accent)', fontWeight: 600 }}
                  >
                    Ver ficha →
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Nota metodológica honesta */}
      <p className="ir-meta" style={{ fontSize: '12.5px', paddingInline: '4px' }}>
        Precios de referencia en tiendas chilenas sujetos a stock y variación.
        Las cifras de Parfumo son valoraciones comunitarias sobre 10 (no horas
        ni pruebas en tu piel), y los puntajes del Top 5 son compatibilidad
        predictiva IA. No comprar ninguno sin probar antes.
      </p>
    </div>
  );
}
