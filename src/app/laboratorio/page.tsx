'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowsLeftRight, Compass } from '@phosphor-icons/react';
import { useLab } from '../../context/LabContext';
import { useThemeStudio } from '../../context/ThemeStudioContext';
import { buildComparisonMatrix } from '../../domain/learning';
import { formatAfinidadLabel } from '../../domain/radar';
import {
  OlfactoryRadarChart,
  type RadarSeries,
} from '../../components/OlfactoryRadarChart';

export default function ComparadorPage() {
  const searchParams = useSearchParams();
  const { hydrated, summaries, snapshot } = useLab();
  const { isDark } = useThemeStudio();

  const paramA = searchParams.get('a') ?? '';
  const paramB = searchParams.get('b') ?? '';

  const [includeCandidates, setIncludeCandidates] = useState(false);
  const [manualCompareIds, setManualCompareIds] = useState<string[] | null>(
    null
  );
  const [mobilePairOffset, setMobilePairOffset] = useState(0);

  const selectableSummaries = useMemo(() => {
    const base = summaries.filter((s) =>
      includeCandidates ? true : !s.fragrance.esSugerenciaAsistente
    );
    return [...base].sort((a, b) => {
      const score = (x: typeof a) =>
        (x.fragrance.perfilReferencia ? 3 : 0) +
        (x.fragrance.afinidadOrigen === 'favorito' ? 2 : 0) +
        (x.fragrance.propiedad === 'confirmada' ? 1 : 0);
      return score(b) - score(a);
    });
  }, [summaries, includeCandidates]);

  const defaultCompareIds = useMemo(() => {
    const defaults: string[] = [];
    if (paramA && summaries.some((s) => s.fragrance.id === paramA)) {
      defaults.push(paramA);
    }
    if (
      paramB &&
      paramB !== paramA &&
      summaries.some((s) => s.fragrance.id === paramB)
    ) {
      defaults.push(paramB);
    }
    for (const s of selectableSummaries) {
      if (defaults.length >= 2) break;
      if (!defaults.includes(s.fragrance.id)) {
        defaults.push(s.fragrance.id);
      }
    }
    return defaults;
  }, [summaries, selectableSummaries, paramA, paramB]);

  const compareIds = manualCompareIds ?? defaultCompareIds;

  if (!hydrated) {
    return <p className="ir-meta">Preparando comparador olfativo...</p>;
  }

  const toggleCompareSelection = (id: string) => {
    if (compareIds.includes(id)) {
      if (compareIds.length <= 1) return;
      setManualCompareIds(compareIds.filter((x) => x !== id));
    } else if (compareIds.length < 3) {
      setManualCompareIds([...compareIds, id]);
    } else {
      // Reemplaza la tercera selección si ya hay 3
      setManualCompareIds([compareIds[0]!, compareIds[1]!, id]);
    }
  };

  const selectedForCompare = compareIds
    .map((id) => summaries.find((s) => s.fragrance.id === id))
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  const matrix = buildComparisonMatrix(selectedForCompare);
  const compareColors = isDark
    ? ['#00E0A4', '#708EFF', '#F3C669']
    : ['#00A87E', '#4F6DFF', '#E89B28'];

  const compareRadarSeries: RadarSeries[] = selectedForCompare.map((s, idx) => ({
    id: s.fragrance.id,
    label: s.fragrance.nombre,
    color: compareColors[idx % compareColors.length]!,
    fillOpacity: 0.2,
    dashed: idx === 1,
    macro:
      s.fragrance.perfilReferencia?.macro ?? s.fragrance.ejesSensoriales ?? {},
    micro:
      s.fragrance.perfilReferencia?.micro ?? s.fragrance.maticesMicro ?? {},
  }));

  return (
    <div className="ir-stack-6">
      <header className="ir-row-between">
        <div>
          <span className="ir-eyebrow">
            <ArrowsLeftRight size={16} weight="duotone" aria-hidden="true" />
            Análisis cara a cara
          </span>
          <h1 className="ir-display-lg">Comparador olfativo</h1>
        </div>

        <div className="ir-row">
          <button
            type="button"
            className="ir-chip"
            aria-pressed={includeCandidates}
            onClick={() => setIncludeCandidates(!includeCandidates)}
          >
            {includeCandidates
              ? 'Mostrando candidatos históricos'
              : 'Incluir candidatos históricos'}
          </button>
          <Link href="/atlas" className="ir-btn ir-btn-secondary">
            <Compass size={18} weight="duotone" aria-hidden="true" />
            Abrir Atlas
          </Link>
        </div>
      </header>

      {/* Selector táctil de 2 o 3 perfumes */}
      <section className="ir-card ir-stack-3">
        <div className="ir-row-between">
          <h2 className="ir-display-md">
            Elige 2 o 3 perfumes para superponer en radar
          </h2>
          <span className="ir-meta tabular">
            {selectedForCompare.length} / 3 seleccionados
          </span>
        </div>

        {summaries.length < 2 ? (
          <p className="ir-meta">
            Se necesitan al menos dos fragancias cargadas para comparar.
          </p>
        ) : (
          <div className="ir-row" style={{ gap: '8px' }}>
            {selectableSummaries.map((s) => {
              const active = compareIds.includes(s.fragrance.id);
              return (
                <button
                  key={s.fragrance.id}
                  type="button"
                  className="ir-chip"
                  style={{ minHeight: '36px', fontSize: '13.5px' }}
                  aria-pressed={active}
                  onClick={() => toggleCompareSelection(s.fragrance.id)}
                >
                  {s.fragrance.nombre}
                </button>
              );
            })}
          </div>
        )}
      </section>

      {selectedForCompare.length >= 2 && (
        <>
          {/* Radar Macro ↔ Micro superpuesto */}
          <section className="ir-card ir-animate-in">
            <OlfactoryRadarChart
              series={compareRadarSeries}
              title="Superposición en radar · Macro (6) ↔ Micro (12)"
              subtitle="Evalúa solapamientos y contrastes reales entre las fichas documentadas de internet."
              avoidTerms={snapshot.meta.preferenciasEstructuradas?.evitar ?? []}
            />
          </section>

          {matrix.columns.length === 3 && (
            <div className="ir-row-between">
              <span className="ir-meta">
                En pantallas estrechas puedes alternar el par visible:
              </span>
              <div className="ir-row">
                <button
                  type="button"
                  className="ir-chip"
                  aria-pressed={mobilePairOffset === 0}
                  onClick={() => setMobilePairOffset(0)}
                >
                  Par 1 y 2
                </button>
                <button
                  type="button"
                  className="ir-chip"
                  aria-pressed={mobilePairOffset === 1}
                  onClick={() => setMobilePairOffset(1)}
                >
                  Par 2 y 3
                </button>
              </div>
            </div>
          )}

          {/* Tabla dual: Cualitativo (tus opiniones) vs Técnico (internet) */}
          <section
            className="ir-card ir-animate-in ir-delay-1"
            style={{ overflowX: 'auto', padding: 0 }}
          >
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                minWidth: '300px',
              }}
            >
              <thead>
                <tr
                  style={{
                    background: 'var(--raised-strong)',
                    borderBottom: '1px solid var(--rule)',
                  }}
                >
                  <th
                    style={{
                      textAlign: 'left',
                      padding: '16px',
                      width: '170px',
                      fontSize: '12.5px',
                      color: 'var(--accent)',
                      textTransform: 'uppercase',
                      letterSpacing: '0.08em',
                    }}
                  >
                    Dimensión
                  </th>
                  {matrix.columns.map((col, idx) => {
                    if (
                      matrix.columns.length === 3 &&
                      typeof window !== 'undefined' &&
                      window.innerWidth < 680 &&
                      (idx < mobilePairOffset || idx > mobilePairOffset + 1)
                    ) {
                      return null;
                    }
                    return (
                      <th
                        key={col.summary.fragrance.id}
                        style={{
                          textAlign: 'left',
                          padding: '16px',
                          borderLeft: '1px solid var(--rule)',
                        }}
                      >
                        <Link
                          href={`/ficha/${encodeURIComponent(col.summary.fragrance.id)}`}
                          className="ir-display-md"
                          style={{ color: 'var(--ink)' }}
                        >
                          {col.summary.fragrance.nombre}
                        </Link>
                        {col.summary.fragrance.marca && (
                          <p className="ir-meta">
                            {col.summary.fragrance.marca}
                          </p>
                        )}
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {[
                  {
                    label: 'Estado & afinidad (tuyo)',
                    render: (c: (typeof matrix.columns)[number]) => (
                      <div className="ir-stack-2">
                        <strong>
                          {c.summary.fragrance.propiedad === 'confirmada'
                            ? 'En mi colección'
                            : c.summary.fragrance.compraPorConfirmar
                              ? 'Compra por confirmar'
                              : 'Sin frasco confirmado'}
                        </strong>
                        <span className="ir-meta">
                          Afinidad:{' '}
                          {formatAfinidadLabel(
                            c.summary.fragrance.afinidadOrigen
                          )}
                        </span>
                      </div>
                    ),
                  },
                  {
                    label: 'Tu opinión cualitativa',
                    render: (c: (typeof matrix.columns)[number]) => (
                      <div className="ir-stack-2">
                        <p>
                          “
                          {c.summary.latestObservation?.frase ??
                            c.summary.fragrance.experienciaOriginal ??
                            'Sin reseña registrada todavía.'}
                          ”
                        </p>
                        {c.summary.fragrance.notasOriginales && (
                          <span className="ir-meta">
                            {c.summary.fragrance.notasOriginales}
                          </span>
                        )}
                      </div>
                    ),
                  },
                  {
                    label: 'Familia & concentración (internet)',
                    render: (c: (typeof matrix.columns)[number]) => (
                      <div className="ir-stack-2">
                        <span>
                          {c.summary.fragrance.perfilReferencia
                            ?.familiaOlfativa ?? 'Sin ficha técnica'}
                        </span>
                        <span className="ir-meta">
                          {c.summary.fragrance.perfilReferencia
                            ?.concentracionOficial ??
                            c.summary.fragrance.concentracion ??
                            'Concentración no documentada'}
                        </span>
                      </div>
                    ),
                  },
                  {
                    label: 'Pirámide · Salida',
                    render: (c: (typeof matrix.columns)[number]) => (
                      <span className="ir-meta">
                        {c.summary.fragrance.perfilReferencia?.piramide.salida.join(
                          ' · '
                        ) || '—'}
                      </span>
                    ),
                  },
                  {
                    label: 'Pirámide · Corazón',
                    render: (c: (typeof matrix.columns)[number]) => (
                      <span className="ir-meta">
                        {c.summary.fragrance.perfilReferencia?.piramide.corazon.join(
                          ' · '
                        ) || '—'}
                      </span>
                    ),
                  },
                  {
                    label: 'Pirámide · Fondo',
                    render: (c: (typeof matrix.columns)[number]) => (
                      <span style={{ color: 'var(--isreal-sage)' }}>
                        {c.summary.fragrance.perfilReferencia?.piramide.fondo.join(
                          ' · '
                        ) || '—'}
                      </span>
                    ),
                  },
                ].map((row) => (
                  <tr
                    key={row.label}
                    style={{ borderBottom: '1px solid var(--rule)' }}
                  >
                    <th
                      scope="row"
                      style={{
                        textAlign: 'left',
                        padding: '16px',
                        fontSize: '13.5px',
                        color: 'var(--secondary)',
                        verticalAlign: 'top',
                      }}
                    >
                      {row.label}
                    </th>
                    {matrix.columns.map((col, idx) => {
                      if (
                        matrix.columns.length === 3 &&
                        typeof window !== 'undefined' &&
                        window.innerWidth < 680 &&
                        (idx < mobilePairOffset || idx > mobilePairOffset + 1)
                      ) {
                        return null;
                      }
                      return (
                        <td
                          key={col.summary.fragrance.id}
                          style={{
                            padding: '16px',
                            borderLeft: '1px solid var(--rule)',
                            verticalAlign: 'top',
                          }}
                        >
                          {row.render(col)}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </>
      )}
    </div>
  );
}
