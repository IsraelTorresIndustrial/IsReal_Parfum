'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowsLeftRight, Compass } from '@phosphor-icons/react';
import { useLab } from '../../context/LabContext';
import { useThemeStudio } from '../../context/ThemeStudioContext';
import { buildComparisonMatrix } from '../../domain/learning';
import {
  computeOptionalAdvisorScore,
  computeProfileSimilarity,
  formatAfinidadLabel,
  formatScore10,
} from '../../domain/radar';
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
  const [evalTargetId, setEvalTargetId] = useState<string>('');
  const [evalInputs, setEvalInputs] = useState<{
    afinidad: string;
    duracion: string;
    proyeccionEstela: string;
    calidadPrecio: string;
    diferenciacion: string;
    versatilidad: string;
  }>({
    afinidad: '',
    duracion: '',
    proyeccionEstela: '',
    calidadPrecio: '',
    diferenciacion: '',
    versatilidad: '',
  });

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

  const similarityPairs: Array<{
    id: string;
    nameA: string;
    nameB: string;
    result: NonNullable<ReturnType<typeof computeProfileSimilarity>>;
  }> = [];
  for (let i = 0; i < selectedForCompare.length; i++) {
    for (let j = i + 1; j < selectedForCompare.length; j++) {
      const a = selectedForCompare[i]!;
      const b = selectedForCompare[j]!;
      const res = computeProfileSimilarity(a.fragrance, b.fragrance);
      if (res) {
        similarityPairs.push({
          id: `${a.fragrance.id}__${b.fragrance.id}`,
          nameA: a.fragrance.nombre,
          nameB: b.fragrance.nombre,
          result: res,
        });
      }
    }
  }

  const activeEvalSummary =
    selectedForCompare.find((s) => s.fragrance.id === evalTargetId) ??
    selectedForCompare[0] ??
    null;

  const parseScoreInput = (raw: string): number | null => {
    const trimmed = raw.trim().replace(',', '.');
    if (!trimmed) return null;
    const n = Number(trimmed);
    if (!Number.isFinite(n) || n < 0 || n > 10) return null;
    return n;
  };

  const advisorScore = computeOptionalAdvisorScore({
    afinidad: parseScoreInput(evalInputs.afinidad),
    duracion: parseScoreInput(evalInputs.duracion),
    proyeccionEstela: parseScoreInput(evalInputs.proyeccionEstela),
    calidadPrecio: parseScoreInput(evalInputs.calidadPrecio),
    diferenciacion: parseScoreInput(evalInputs.diferenciacion),
    versatilidad: parseScoreInput(evalInputs.versatilidad),
  });

  const prefillFromSelected = (target: NonNullable<typeof activeEvalSummary>) => {
    setEvalTargetId(target.fragrance.id);
    setEvalInputs({
      afinidad:
        typeof target.fragrance.afinidadEstimada === 'number'
          ? String(target.fragrance.afinidadEstimada)
          : '',
      duracion:
        typeof target.fragrance.perfilReferencia?.duracionComunitaria ===
        'number'
          ? String(target.fragrance.perfilReferencia.duracionComunitaria)
          : '',
      proyeccionEstela:
        typeof target.fragrance.perfilReferencia?.estelaComunitaria === 'number'
          ? String(target.fragrance.perfilReferencia.estelaComunitaria)
          : '',
      calidadPrecio: '',
      diferenciacion: '',
      versatilidad: '',
    });
  };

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
          <div className="ir-scroll-strip" style={{ gap: '8px' }}>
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

          {/* Detector de similitud y riesgo de redundancia (desde Matriz de 11 acordes) */}
          {similarityPairs.length > 0 && (
            <section className="ir-card ir-stack-4 ir-animate-in">
              <div>
                <span className="ir-eyebrow">
                  Distancia olfativa y redundancia · Matriz 0–5
                </span>
                <h2 className="ir-display-md">
                  ¿Se solapan o se complementan en tu colección?
                </h2>
              </div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                  gap: '16px',
                }}
              >
                {similarityPairs.map((pair) => {
                  const badgeClass =
                    pair.result.porcentaje >= 82
                      ? 'ir-badge-warn'
                      : pair.result.porcentaje >= 66
                        ? 'ir-badge-gold'
                        : 'ir-badge-owned';
                  return (
                    <article
                      key={pair.id}
                      style={{
                        padding: '16px',
                        borderRadius: '14px',
                        background: 'var(--input-bg)',
                        border: '1px solid var(--rule)',
                      }}
                      className="ir-stack-3"
                    >
                      <div className="ir-row-between">
                        <span className={`ir-badge ${badgeClass}`}>
                          {pair.result.nivel}
                        </span>
                        <strong
                          className="ir-display-md tabular"
                          style={{ color: 'var(--ink)' }}
                        >
                          {pair.result.porcentaje}%
                        </strong>
                      </div>
                      <p style={{ fontWeight: 600, fontSize: '14.5px' }}>
                        {pair.nameA} ↔ {pair.nameB}
                      </p>
                      <div
                        style={{
                          height: '7px',
                          borderRadius: '999px',
                          background: 'var(--surface)',
                          overflow: 'hidden',
                        }}
                      >
                        <div
                          style={{
                            width: `${pair.result.porcentaje}%`,
                            height: '100%',
                            borderRadius: '999px',
                            background:
                              pair.result.porcentaje >= 82
                                ? 'var(--electric-3)'
                                : pair.result.porcentaje >= 66
                                  ? 'var(--electric-2)'
                                  : 'var(--electric-1)',
                          }}
                        />
                      </div>
                      {pair.result.compartidos.length > 0 && (
                        <p className="ir-meta" style={{ fontSize: '13px' }}>
                          <strong style={{ color: 'var(--ink)' }}>
                            Comparten:
                          </strong>{' '}
                          {pair.result.compartidos.join(' · ')}
                        </p>
                      )}
                      {pair.result.diferencias.length > 0 && (
                        <p className="ir-meta" style={{ fontSize: '13px' }}>
                          <strong style={{ color: 'var(--ink)' }}>
                            Contraste clave:
                          </strong>{' '}
                          {pair.result.diferencias.join(' · ')}
                        </p>
                      )}
                    </article>
                  );
                })}
              </div>
            </section>
          )}

          {/* Vista escritorio: Tabla dual Cualitativo vs Técnico */}
          <section
            className="ir-card ir-animate-in ir-delay-1 ir-compare-desktop"
            style={{ overflowX: 'auto', padding: 0 }}
          >
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                minWidth: '560px',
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
                      width: '185px',
                      fontSize: '12.5px',
                      color: 'var(--accent)',
                      textTransform: 'uppercase',
                      letterSpacing: '0.08em',
                    }}
                  >
                    Dimensión
                  </th>
                  {matrix.columns.map((col) => (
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
                        <p className="ir-meta">{col.summary.fragrance.marca}</p>
                      )}
                    </th>
                  ))}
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
                        <span className="ir-meta tabular">
                          Afinidad:{' '}
                          {formatAfinidadLabel(
                            c.summary.fragrance.afinidadOrigen
                          )}
                          {typeof c.summary.fragrance.afinidadEstimada ===
                          'number'
                            ? ` · ${formatScore10(c.summary.fragrance.afinidadEstimada)}`
                            : ''}
                        </span>
                        {c.summary.fragrance.rolColeccion && (
                          <span
                            className="ir-meta"
                            style={{ fontSize: '12.5px' }}
                          >
                            {c.summary.fragrance.rolColeccion}
                          </span>
                        )}
                      </div>
                    ),
                  },
                  {
                    label: 'Rendimiento Parfumo (/10)',
                    render: (c: (typeof matrix.columns)[number]) => {
                      const ref = c.summary.fragrance.perfilReferencia;
                      if (
                        typeof ref?.duracionComunitaria !== 'number' &&
                        typeof ref?.estelaComunitaria !== 'number'
                      ) {
                        return (
                          <span className="ir-meta">
                            Sin valoración comunitaria registrada
                          </span>
                        );
                      }
                      return (
                        <div className="ir-stack-2 tabular">
                          <span>
                            Duración:{' '}
                            <strong>
                              {formatScore10(ref?.duracionComunitaria)}
                            </strong>{' '}
                            · Estela:{' '}
                            <strong>
                              {formatScore10(ref?.estelaComunitaria)}
                            </strong>
                          </span>
                          {ref?.valoracionesExternas && (
                            <span
                              className="ir-meta"
                              style={{ fontSize: '12px' }}
                            >
                              {ref.valoracionesExternas}
                            </span>
                          )}
                        </div>
                      );
                    },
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
                    {matrix.columns.map((col) => (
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
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          {/* Vista móvil: Tarjetas comparativas apiladas sin scroll horizontal */}
          <section className="ir-compare-mobile ir-animate-in ir-delay-1">
            {matrix.columns.map((col, idx) => {
              const f = col.summary.fragrance;
              const ref = f.perfilReferencia;
              return (
                <article
                  key={f.id}
                  className="ir-card ir-stack-3"
                  style={{
                    borderTop: `3px solid ${compareColors[idx % compareColors.length]}`,
                  }}
                >
                  <div className="ir-row-between" style={{ gap: '8px' }}>
                    <Link
                      href={`/ficha/${encodeURIComponent(f.id)}`}
                      className="ir-display-md"
                    >
                      {f.nombre}
                    </Link>
                    {typeof f.afinidadEstimada === 'number' && (
                      <span className="ir-badge ir-badge-gold tabular">
                        {formatScore10(f.afinidadEstimada)}
                      </span>
                    )}
                  </div>
                  <p className="ir-meta">
                    {[
                      f.marca,
                      f.propiedad === 'confirmada'
                        ? 'En mi colección'
                        : 'Sin frasco confirmado',
                      ref?.duracionComunitaria !== undefined &&
                      ref?.estelaComunitaria !== undefined &&
                      ref?.duracionComunitaria !== null &&
                      ref?.estelaComunitaria !== null
                        ? `Parfumo ${formatScore10(ref.duracionComunitaria)} / ${formatScore10(ref.estelaComunitaria)}`
                        : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                  <p style={{ fontSize: '14.5px' }}>
                    “
                    {col.summary.latestObservation?.frase ??
                      f.experienciaOriginal ??
                      'Sin reseña registrada todavía.'}
                    ”
                  </p>
                  {ref && (
                    <div
                      className="ir-stack-2"
                      style={{
                        paddingTop: '10px',
                        borderTop: '1px solid var(--rule)',
                        fontSize: '13.5px',
                      }}
                    >
                      <p className="ir-meta">
                        <strong>Salida:</strong>{' '}
                        {ref.piramide.salida.join(' · ') || '—'}
                      </p>
                      <p className="ir-meta">
                        <strong>Corazón:</strong>{' '}
                        {ref.piramide.corazon.join(' · ') || '—'}
                      </p>
                      <p style={{ color: 'var(--isreal-sage)' }}>
                        <strong>Fondo:</strong>{' '}
                        {ref.piramide.fondo.join(' · ') || '—'}
                      </p>
                    </div>
                  )}
                </article>
              );
            })}
          </section>

          {/* Evaluador ponderado v2.2 (30 / 20 / 20 / 15 / 10 / 5) sin inventar puntajes faltantes */}
          <section className="ir-card ir-stack-4 ir-animate-in ir-delay-2">
            <div className="ir-row-between">
              <div>
                <span className="ir-eyebrow">
                  Modelo de decisión v2.2 · 30 / 20 / 20 / 15 / 10 / 5
                </span>
                <h2 className="ir-display-md">
                  Evaluador ponderado de compra (sin inventar datos)
                </h2>
              </div>
              <div className="ir-row" style={{ gap: '8px' }}>
                {selectedForCompare.map((s) => (
                  <button
                    key={s.fragrance.id}
                    type="button"
                    className="ir-chip"
                    style={{ minHeight: '34px', fontSize: '12.5px' }}
                    aria-pressed={activeEvalSummary?.fragrance.id === s.fragrance.id}
                    onClick={() => prefillFromSelected(s)}
                  >
                    Cargar base: {s.fragrance.nombre}
                  </button>
                ))}
              </div>
            </div>

            <p className="ir-meta" style={{ fontSize: '13.5px' }}>
              Evalúa un candidato del 0 al 10. Si falta algún criterio (por
              ejemplo precio-calidad, diferenciación o versatilidad), queda
              pendiente sin calcular un puntaje artificial.
            </p>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(165px, 1fr))',
                gap: '12px',
              }}
            >
              {(
                [
                  ['afinidad', 'Afinidad olfativa (30%)'],
                  ['duracion', 'Duración (20%)'],
                  ['proyeccionEstela', 'Proyección y estela (20%)'],
                  ['calidadPrecio', 'Precio-calidad (15%)'],
                  ['diferenciacion', 'Diferenciación (10%)'],
                  ['versatilidad', 'Versatilidad (5%)'],
                ] as const
              ).map(([key, label]) => (
                <div key={key} className="ir-stack-2">
                  <label
                    htmlFor={`eval-${key}`}
                    className="ir-meta"
                    style={{ fontSize: '12.5px', fontWeight: 600 }}
                  >
                    {label}
                  </label>
                  <input
                    id={`eval-${key}`}
                    type="number"
                    min={0}
                    max={10}
                    step={0.5}
                    placeholder="Pendiente (0–10)"
                    className="ir-input tabular"
                    value={evalInputs[key]}
                    onChange={(e) =>
                      setEvalInputs((prev) => ({
                        ...prev,
                        [key]: e.target.value,
                      }))
                    }
                  />
                </div>
              ))}
            </div>

            <div
              style={{
                padding: '14px 18px',
                borderRadius: '14px',
                background: 'var(--input-bg)',
                border: '1px solid var(--rule)',
              }}
              className="ir-row-between"
            >
              {advisorScore.totalPonderado !== null ? (
                <>
                  <span>
                    Puntaje ponderado orientativo para{' '}
                    <strong>{activeEvalSummary?.fragrance.nombre}</strong>
                  </span>
                  <span
                    className="ir-display-md tabular"
                    style={{ color: 'var(--accent)' }}
                  >
                    {formatScore10(advisorScore.totalPonderado)}
                  </span>
                </>
              ) : (
                <span className="ir-meta" style={{ fontSize: '13.5px' }}>
                  Criterios pendientes antes de cerrar puntaje:{' '}
                  <strong style={{ color: 'var(--ink)' }}>
                    {advisorScore.faltantes.join(' · ')}
                  </strong>
                </span>
              )}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
