'use client';

import React, { useDeferredValue, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowsLeftRight,
  CaretDown,
  CaretUp,
  Check,
  Copy,
  MagnifyingGlass,
  X,
} from '@phosphor-icons/react';
import {
  formatClp,
  formatScore10,
  getPerfumeTypeDef,
  PERFUME_TYPES,
  type TipoPerfumeId,
} from '../domain/radar';
import {
  normalizeSearchText,
  type FragranceDerivedSummary,
} from '../domain/search';

export type StorePresetId =
  | 'preguntar_hoy'
  | 'probar_en_piel'
  | 'investigar'
  | 'bosque_decants'
  | 'verano_mira'
  | 'ya_tengo'
  | 'evitar';

interface PerfumeryQuickListProps {
  summaries: FragranceDerivedSummary[];
  anchorOwnedId?: string;
}

export function PerfumeryQuickList({
  summaries,
  anchorOwnedId = '',
}: PerfumeryQuickListProps) {
  const [preset, setPreset] = useState<StorePresetId>('preguntar_hoy');
  const [typeFilter, setTypeFilter] = useState<TipoPerfumeId | 'todos'>('todos');
  const [quickQuery, setQuickQuery] = useState('');
  const deferredQuery = useDeferredValue(quickQuery);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [manual, setManual] = useState('');
  const [copiedList, setCopiedList] = useState(false);

  const buckets = useMemo(() => {
    const excluded = new Set(['referencia', 'evitar']);

    const probarEnPiel = summaries
      .filter(
        (s) =>
          !s.isOwnedByMe &&
          (s.fragrance.prioridadOrigen === 'inmediata' ||
            s.fragrance.compraPorConfirmar)
      )
      .sort(
        (a, b) =>
          (b.fragrance.afinidadEstimada ?? 0) -
          (a.fragrance.afinidadEstimada ?? 0)
      );

    const probarIds = new Set(probarEnPiel.map((s) => s.fragrance.id));

    const bosqueDecants = summaries
      .filter(
        (s) =>
          !s.isOwnedByMe &&
          s.fragrance.estadoOrigen === 'interes_probar' &&
          !excluded.has((s.fragrance.prioridadOrigen ?? '').toLowerCase())
      )
      .sort((a, b) => a.fragrance.nombre.localeCompare(b.fragrance.nombre, 'es'));

    const veranoMira = summaries
      .filter(
        (s) =>
          !s.isOwnedByMe &&
          !probarIds.has(s.fragrance.id) &&
          !s.fragrance.esSugerenciaAsistente &&
          !['referencia', 'baja', 'evitar'].includes(
            (s.fragrance.prioridadOrigen ?? '').toLowerCase()
          ) &&
          ((s.fragrance.afinidadEstimada ?? 0) >= 8.5 || Boolean(s.activeWish))
      )
      .sort(
        (a, b) =>
          (b.fragrance.afinidadEstimada ?? 0) -
          (a.fragrance.afinidadEstimada ?? 0)
      );

    const yaTengo = summaries
      .filter((s) => s.isOwnedByMe)
      .sort(
        (a, b) =>
          (b.fragrance.afinidadEstimada ?? -1) -
            (a.fragrance.afinidadEstimada ?? -1) ||
          a.fragrance.nombre.localeCompare(b.fragrance.nombre, 'es')
      );

    const evitar = summaries
      .filter(
        (s) =>
          s.fragrance.estadoOrigen === 'probado_baja_afinidad' ||
          s.fragrance.prioridadOrigen === 'evitar'
      )
      .sort(
        (a, b) =>
          (a.fragrance.afinidadEstimada ?? 10) -
          (b.fragrance.afinidadEstimada ?? 10)
      );

    const investigar = summaries
      .filter((s) => Boolean(s.fragrance.investigacion))
      .sort(
        (a, b) =>
          (a.fragrance.investigacion?.orden ?? 999) -
          (b.fragrance.investigacion?.orden ?? 999)
      );

    // Preguntar hoy = Prioridades en piel primero + Muestras por probar (sin duplicar)
    const preguntarHoy = [
      ...probarEnPiel,
      ...bosqueDecants.filter((s) => !probarIds.has(s.fragrance.id)),
    ];

    return {
      preguntar_hoy: preguntarHoy,
      probar_en_piel: probarEnPiel,
      investigar,
      bosque_decants: bosqueDecants,
      verano_mira: veranoMira,
      ya_tengo: yaTengo,
      evitar,
    };
  }, [summaries]);

  const activeList = buckets[preset];

  const filteredList = useMemo(() => {
    const q = normalizeSearchText(deferredQuery);
    return activeList.filter((item) => {
      if (typeFilter !== 'todos' && !item.tipos.includes(typeFilter)) {
        return false;
      }
      if (!q) return true;
      return item.searchBlob.includes(q);
    });
  }, [activeList, typeFilter, deferredQuery]);

  const presetMeta: Array<{
    id: StorePresetId;
    label: string;
    count: number;
  }> = [
    {
      id: 'preguntar_hoy',
      label: 'Preguntar hoy',
      count: buckets.preguntar_hoy.length,
    },
    {
      id: 'probar_en_piel',
      label: 'En piel',
      count: buckets.probar_en_piel.length,
    },
    {
      id: 'investigar',
      label: 'Investigar',
      count: buckets.investigar.length,
    },
    {
      id: 'bosque_decants',
      label: 'Bosque',
      count: buckets.bosque_decants.length,
    },
    {
      id: 'verano_mira',
      label: 'Verano',
      count: buckets.verano_mira.length,
    },
    {
      id: 'ya_tengo',
      label: 'Ya tengo',
      count: buckets.ya_tengo.length,
    },
    {
      id: 'evitar',
      label: 'Evitar',
      count: buckets.evitar.length,
    },
  ];

  const handleCopyFiltered = async () => {
    const header =
      preset === 'ya_tengo'
        ? 'Perfumes que ya tengo en colección:'
        : preset === 'evitar'
          ? 'Perfumes descartados / evitar:'
          : 'Hola, ¿tienen disponibles para probar o en stock estas fragancias?';
    const lines = filteredList.map((s, idx) => {
      const conc = s.fragrance.concentracion
        ? ` (${s.fragrance.concentracion})`
        : '';
      return `${idx + 1}. ${[s.fragrance.marca, s.fragrance.nombre].filter(Boolean).join(' ')}${conc}`;
    });
    const text = [header, '', ...lines].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setManual('');
      setCopiedList(true);
      window.setTimeout(() => setCopiedList(false), 2400);
    } catch {
      setCopiedList(false);
      setManual(text);
    }
  };

  return (
    <section
      className="ir-stack-3 ir-animate-in"
      aria-label="Lista rápida para perfumería"
    >
      {/* Panel ultra-compacto de una mano (deja 4-5 nombres visibles sin scrollear) */}
      <div className="ir-card ir-stack-2" style={{ padding: '12px 14px' }}>
        {/* Fila 1: Buscador rápido + Botón Copiar en la misma línea */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: 0 }}>
            <span className="ir-search-icon" aria-hidden="true">
              <MagnifyingGlass size={16} weight="duotone" />
            </span>
            <label htmlFor="store-quick-search" className="sr-only">
              Buscar perfume rápido en tienda
            </label>
            <input
              id="store-quick-search"
              type="search"
              className="ir-search-input"
              style={{ minHeight: '38px', fontSize: '14px' }}
              placeholder="Filtrar perfume..."
              value={quickQuery}
              onChange={(e) => setQuickQuery(e.target.value)}
              autoComplete="off"
            />
            {quickQuery.length > 0 && (
              <button
                type="button"
                className="ir-search-clear"
                onClick={() => setQuickQuery('')}
                aria-label="Limpiar búsqueda rápida"
              >
                <X size={14} weight="bold" />
              </button>
            )}
          </div>

          <button
            type="button"
            className="ir-btn ir-btn-botanical"
            style={{
              minHeight: '38px',
              padding: '5px 12px',
              fontSize: '12.5px',
              flexShrink: 0,
            }}
            onClick={handleCopyFiltered}
            disabled={filteredList.length === 0}
            title="Copiar lista visible para enviar por WhatsApp o preguntar en tienda"
          >
            {copiedList ? (
              <>
                <Check size={15} weight="bold" aria-hidden="true" />
                Copiada
              </>
            ) : (
              <>
                <Copy size={15} weight="duotone" aria-hidden="true" />
                Copiar ({filteredList.length})
              </>
            )}
          </button>
        </div>

        {manual && <label>Copia la lista manualmente
          <textarea readOnly className="journal-input" value={manual} onFocus={e => e.target.select()} />
        </label>}
        {/* Fila 2: Contexto en tienda (1 toque, deslizable con fade en móvil) */}
        <div
          className="ir-scroll-strip"
          role="group"
          aria-label="¿Qué necesitas consultar en perfumería?"
        >
          {presetMeta.map((p) => (
            <button
              key={p.id}
              type="button"
              className="ir-chip"
              style={{ minHeight: '34px', fontSize: '12.5px', padding: '4px 11px' }}
              aria-pressed={preset === p.id}
              onClick={() => {
                setPreset(p.id);
                setTypeFilter('todos');
                setExpandedId(null);
              }}
            >
              {p.label}
              <span className="ir-meta tabular" style={{ fontSize: '11.5px' }}>
                ({p.count})
              </span>
            </button>
          ))}
        </div>

        {/* Fila 3: Filtro por tipo olfativo */}
        <div
          className="ir-scroll-strip"
          role="group"
          aria-label="Filtrar lista por tipo de perfume"
        >
          <button
            type="button"
            className="ir-chip"
            style={{ minHeight: '30px', fontSize: '11.5px', padding: '3px 9px' }}
            aria-pressed={typeFilter === 'todos'}
            onClick={() => setTypeFilter('todos')}
          >
            Todos
          </button>
          {PERFUME_TYPES.map((t) => {
            const cnt = activeList.filter((it) => it.tipos.includes(t.id)).length;
            if (cnt === 0) return null;
            return (
              <button
                key={t.id}
                type="button"
                className="ir-chip"
                style={{
                  minHeight: '30px',
                  fontSize: '11.5px',
                  padding: '3px 9px',
                }}
                aria-pressed={typeFilter === t.id}
                onClick={() => setTypeFilter(t.id)}
              >
                <span
                  aria-hidden="true"
                  style={{
                    width: '7px',
                    height: '7px',
                    borderRadius: '999px',
                    background: t.color,
                  }}
                />
                {t.shortLabel} ({cnt})
              </button>
            );
          })}
        </div>
      </div>

      {/* Lista compacta de nombres (alta densidad legible en celular) */}
      {filteredList.length === 0 ? (
        <div className="ir-card ir-stack-2">
          <p className="ir-meta">
            No hay perfumes en esta combinación de filtro y búsqueda.
          </p>
          <div>
            <button
              type="button"
              className="ir-btn ir-btn-secondary"
              style={{ minHeight: '38px', fontSize: '13.5px' }}
              onClick={() => {
                setQuickQuery('');
                setTypeFilter('todos');
              }}
            >
              Limpiar filtros
            </button>
          </div>
        </div>
      ) : (
        <div className="ir-list-shell" role="list">
          {filteredList.map((item) => {
            const f = item.fragrance;
            const ref = f.perfilReferencia;
            const isExpanded = expandedId === f.id;
            const primaryType = item.tipos[0]
              ? getPerfumeTypeDef(item.tipos[0])
              : null;

            const isPriority = f.prioridadOrigen === 'inmediata';
            const isAvoid =
              f.estadoOrigen === 'probado_baja_afinidad' ||
              f.prioridadOrigen === 'evitar';
            const isDecant = f.estadoOrigen === 'interes_probar';

            const accentColor = isAvoid
              ? 'var(--danger)'
              : isPriority
                ? 'var(--electric-3)'
                : primaryType?.color ?? 'var(--electric-1)';

            const shortSub = [
              f.investigacion && typeof f.precioReferenciaClp === 'number'
                ? formatClp(f.precioReferenciaClp)
                : f.marca,
              f.investigacion?.tiendaReferencia ?? f.concentracion,
              isPriority
                ? 'Probar en piel'
                : f.investigacion?.topVisitaPosicion
                  ? `Top #${f.investigacion.topVisitaPosicion} visita`
                  : isDecant
                    ? 'Pedir muestra / decant'
                    : isAvoid
                      ? 'Descartado'
                      : f.rolColeccion,
            ]
              .filter(Boolean)
              .slice(0, 3)
              .join(' · ');

            return (
              <div key={f.id} className="ir-list-item" role="listitem">
                <button
                  type="button"
                  className="ir-list-trigger"
                  aria-expanded={isExpanded}
                  onClick={() => setExpandedId(isExpanded ? null : f.id)}
                >
                  <span
                    className="ir-list-accent"
                    style={{ background: accentColor }}
                    aria-hidden="true"
                  />

                  <span className="ir-list-main">
                    <span className="ir-list-title">{f.nombre}</span>
                    {shortSub && <span className="ir-list-sub">{shortSub}</span>}
                  </span>

                  <span className="ir-list-right">
                    {typeof f.afinidadEstimada === 'number' ? (
                      <span
                        className={`ir-badge tabular ${
                          isAvoid
                            ? ''
                            : isPriority
                              ? 'ir-badge-owned'
                              : 'ir-badge-gold'
                        }`}
                        style={{
                          fontSize: '12px',
                          padding: '3px 9px',
                          fontWeight: 700,
                          ...(isAvoid
                            ? {
                                color: 'var(--danger)',
                                borderColor: 'rgba(210, 48, 68, 0.4)',
                              }
                            : {}),
                        }}
                      >
                        {formatScore10(f.afinidadEstimada)}
                      </span>
                    ) : isDecant ? (
                      <span
                        className="ir-badge ir-badge-warn"
                        style={{ fontSize: '11.5px', padding: '3px 8px' }}
                      >
                        ⚠ Muestra
                      </span>
                    ) : null}

                    {isExpanded ? (
                      <CaretUp size={16} weight="bold" color="var(--secondary)" />
                    ) : (
                      <CaretDown size={16} weight="bold" color="var(--secondary)" />
                    )}
                  </span>
                </button>

                {isExpanded && (
                  <div className="ir-list-detail">
                    {item.tipos.length > 0 && (
                      <div className="ir-row" style={{ gap: '6px' }}>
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
                              {td.label}
                            </span>
                          );
                        })}
                        {typeof ref?.duracionComunitaria === 'number' &&
                          typeof ref?.estelaComunitaria === 'number' && (
                            <span
                              className="ir-badge ir-badge-tested tabular"
                              style={{ fontSize: '11.5px', padding: '2px 8px' }}
                            >
                              Parfumo {formatScore10(ref.duracionComunitaria)} /{' '}
                              {formatScore10(ref.estelaComunitaria)}
                            </span>
                          )}
                      </div>
                    )}

                    {f.experienciaOriginal && (
                      <p style={{ fontSize: '14px', color: 'var(--ink)' }}>
                        “{f.experienciaOriginal}”
                      </p>
                    )}

                    {f.advertenciaExploracion && (
                      <p
                        className="ir-alert ir-alert-warn"
                        style={{ padding: '8px 12px', fontSize: '13px' }}
                      >
                        <strong>⚠ No comprar a ciegas:</strong>{' '}
                        {f.advertenciaExploracion}
                      </p>
                    )}

                    {f.notasOriginales && !f.advertenciaExploracion && (
                      <p className="ir-meta" style={{ fontSize: '13px' }}>
                        {f.notasOriginales}
                      </p>
                    )}

                    {ref &&
                      (ref.piramide.salida.length > 0 ||
                        ref.piramide.corazon.length > 0 ||
                        ref.piramide.fondo.length > 0) && (
                        <div
                          className="ir-stack-2"
                          style={{ fontSize: '12.5px', color: 'var(--secondary)' }}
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

                    <div className="ir-row" style={{ gap: '8px', paddingTop: '4px' }}>
                      <Link
                        href={`/ficha/${encodeURIComponent(f.id)}`}
                        prefetch={false}
                        className="ir-btn ir-btn-primary"
                        style={{
                          minHeight: '38px',
                          padding: '6px 14px',
                          fontSize: '13px',
                        }}
                      >
                        Abrir ficha y radar →
                      </Link>
                      {anchorOwnedId && anchorOwnedId !== f.id && (
                        <Link
                          href={`/laboratorio?a=${encodeURIComponent(f.id)}&b=${encodeURIComponent(anchorOwnedId)}`}
                          prefetch={false}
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
      )}
    </section>
  );
}
