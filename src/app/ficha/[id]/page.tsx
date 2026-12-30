'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowLeft,
  ArrowsLeftRight,
  Compass,
  Gift,
  Lightbulb,
  Quotes,
} from '@phosphor-icons/react';
import { Landscape, pictureFor } from '../../../components/Landscape';
import { useLab } from '../../../context/LabContext';
import { useThemeStudio } from '../../../context/ThemeStudioContext';
import {
  formatEtapaLabel,
  formatInstanteLegible,
  formatSoporteLabel,
  OwnershipAndExperienceBadges,
} from '../../../components/StatusBadges';
import { buildContextualLearningQuestion } from '../../../domain/learning';
import {
  formatAfinidadLabel,
  formatClp,
  formatPrioridadLabel,
  formatScore10,
  getPerfumeTypeDef,
  MATRIX_ACCORDS,
} from '../../../domain/radar';
import {
  OlfactoryRadarChart,
  type RadarSeries,
} from '../../../components/OlfactoryRadarChart';

type TechnicalTab = 'radar' | 'piramide' | 'matriz';

export default function FichaDetailPage() {
  const params = useParams<{ id: string }>();
  const rawId = params?.id ?? '';
  const fraganciaId = decodeURIComponent(rawId);

  const router = useRouter();
  const searchParams = useSearchParams();
  const origin = searchParams.get('from') ?? '';
  const fromUrl = /^\/(?:coleccion|atlas|laboratorio|investigar|deseos)?(?:\?|$)/.test(origin) ? origin : '/coleccion';

  const { hydrated, summaries, snapshot } = useLab();
  const { isDark } = useThemeStudio();
  const [techTab, setTechTab] = useState<TechnicalTab>('radar');

  const summary = useMemo(
    () => summaries.find((s) => s.fragrance.id === fraganciaId) ?? null,
    [summaries, fraganciaId]
  );

  const comparisonPeers = useMemo(() => {
    if (!summary) return [];
    return summaries
      .filter(
        (s) =>
          s.fragrance.id !== summary.fragrance.id &&
          !s.fragrance.esSugerenciaAsistente &&
          Boolean(s.fragrance.perfilReferencia || s.tipos.length)
      )
      .slice(0, 3);
  }, [summaries, summary]);

  if (!hydrated) {
    return <p className="ir-meta">Abriendo ficha olfativa...</p>;
  }

  if (!summary) {
    return (
      <section className="ir-card ir-stack-4">
        <h1 className="ir-display-md">Fragancia no encontrada</h1>
        <p className="ir-meta">
          Vuelve a la colección para elegir otro perfume.
        </p>
        <div>
          <Link href="/coleccion" className="ir-btn ir-btn-primary">
            Volver a Colección
          </Link>
        </div>
      </section>
    );
  }

  const { fragrance, trials, observations } = summary;
  const art = pictureFor(summary);
  const artLink = summary.tipos.length > 1
    ? '/atlas?tab=mezclas&principal=' + summary.tipos[0] + '&matiz=' + summary.tipos[1]
    : '/atlas?tab=familias&familia=' + (summary.tipos[0] ?? '');
  const bottles = snapshot.bottles.filter((b) => b.fraganciaId === fragrance.id);
  const primaryBottle = bottles[0] ?? null;
  const learningPrompt = buildContextualLearningQuestion(summary);
  const avoidTerms = snapshot.meta.preferenciasEstructuradas?.evitar ?? [];

  const radarSeries: RadarSeries[] = [];
  if (fragrance.perfilReferencia) {
    radarSeries.push({
      id: 'ref',
      label: 'Referencia de internet',
      color: isDark ? '#708EFF' : '#4F6DFF',
      fillOpacity: 0.2,
      dashed: false,
      macro: fragrance.perfilReferencia.macro,
      micro: fragrance.perfilReferencia.micro,
    });
  }
  if (
    Object.keys(fragrance.ejesSensoriales).length > 0 ||
    Object.keys(fragrance.maticesMicro ?? {}).length > 0
  ) {
    radarSeries.push({
      id: 'personal',
      label: 'Ajuste en tu piel',
      color: isDark ? '#00E0A4' : '#00A87E',
      fillOpacity: 0.24,
      dashed: true,
      macro: fragrance.ejesSensoriales,
      micro: fragrance.maticesMicro ?? {},
    });
  }

  const qualitativeHeadline =
    summary.latestObservation?.frase ??
    fragrance.experienciaOriginal ??
    'Todavía no he anotado mi impresión.';

  const hasMatrixOrParfumo = Boolean(
    typeof fragrance.perfilReferencia?.duracionComunitaria === 'number' ||
      typeof fragrance.perfilReferencia?.estelaComunitaria === 'number' ||
      (fragrance.perfilReferencia?.acordesMatriz &&
        Object.keys(fragrance.perfilReferencia.acordesMatriz).length > 0)
  );

  return (
    <div className="ir-stack-6">
      <div>
        {fromUrl ? (
          <Link href={fromUrl} className="ir-btn ir-btn-ghost">
            <ArrowLeft size={18} weight="bold" aria-hidden="true" />
            Volver al listado anterior
          </Link>
        ) : (
          <button
            type="button"
            className="ir-btn ir-btn-ghost"
            onClick={() => router.back()}
          >
            <ArrowLeft size={18} weight="bold" aria-hidden="true" />
            Volver
          </button>
        )}
      </div>

      {/* ====================================================================
          BLOQUE 1 · MI MIRADA CUALITATIVA (PROTAGONISTA Y LIMPIA)
         ==================================================================== */}
      <header className="ir-grid-12 ir-animate-in">
        <div className="col-8 ir-plinth ir-stack-4">
          <div className="ir-stack-2">
            <span className="ir-eyebrow">
              <Quotes size={16} weight="duotone" aria-hidden="true" />
              Mi impresión
              {fragrance.marca ? ` · ${fragrance.marca}` : ''}
              {fragrance.concentracion ? ` · ${fragrance.concentracion}` : ''}
            </span>
            <h1 className="ir-display-xl">{fragrance.nombre}</h1>
          </div>

          <div className="ir-row" style={{ gap: '8px' }}>
            <OwnershipAndExperienceBadges summary={summary} />
            {summary.tipos.slice(0, 2).map((tid) => {
              const td = getPerfumeTypeDef(tid);
              return (
                <Link
                  key={tid}
                  href={`/coleccion?prop=todos&tipos=${tid}`}
                  className="ir-badge"
                  style={{
                    fontSize: '12.5px',
                    padding: '4px 10px',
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
                </Link>
              );
            })}
          </div>

          <blockquote className="ir-observation-quote">
            <p>“{qualitativeHeadline}”</p>
            <footer className="ir-meta" style={{ marginTop: '8px', fontSize: '13px' }}>
              {summary.latestObservation
                ? `Observación en sesión (${formatEtapaLabel(summary.latestObservation.etapa)} · ${formatInstanteLegible(summary.latestObservation.instante)})`
                : fragrance.fechaReferenciaOriginal
                  ? `Opinión consolidada · Ref. ${fragrance.fechaReferenciaOriginal}`
                  : 'Impresión personal'}
            </footer>
          </blockquote>

          {fragrance.evidenciaPiel && fragrance.evidenciaPiel.length > 0 && (
            <div
              style={{
                padding: '14px 18px',
                borderRadius: '14px',
                background: 'var(--btn-botanical-bg)',
                border: '1px solid var(--electric-1)',
              }}
              className="ir-stack-2"
            >
              <span className="ir-eyebrow">
                Evidencia real observada en piel
              </span>
              <ul
                style={{
                  margin: 0,
                  paddingLeft: '18px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px',
                  fontSize: '14px',
                  color: 'var(--ink)',
                }}
              >
                {fragrance.evidenciaPiel.map((ev, i) => (
                  <li key={i}>{ev}</li>
                ))}
              </ul>
            </div>
          )}

          {fragrance.advertenciaExploracion && (
            <div className="ir-alert ir-alert-warn" role="note">
              <strong>Advertencia de exploración:</strong>{' '}
              {fragrance.advertenciaExploracion}
            </div>
          )}

          {fragrance.notasOriginales && (
            <p className="ir-meta" style={{ fontSize: '14px' }}>
              <strong style={{ color: 'var(--ink)' }}>Matices personales:</strong>{' '}
              {fragrance.notasOriginales}
            </p>
          )}

          <div className="ir-row">
            <Link
              href={`/laboratorio?a=${encodeURIComponent(fragrance.id)}`}
              prefetch={false}
              className="ir-btn ir-btn-primary"
            >
              <ArrowsLeftRight size={19} weight="duotone" aria-hidden="true" />
              Comparar
            </Link>
            <Link href="/atlas" className="ir-btn ir-btn-botanical">
              <Compass size={19} weight="duotone" aria-hidden="true" />
              Atlas
            </Link>
            <Link href="/deseos" className="ir-btn ir-btn-secondary">
              <Gift size={18} weight="duotone" aria-hidden="true" />
              Próximos
            </Link>
          </div>
        </div>

        <aside className="col-4 ir-card ir-stack-4">
          <Link className="fragrance-print" prefetch={false} href={artLink}>
            <Landscape art={art}/>
            <span className="print-info">
              <span><strong>{art.title ?? 'Explorar el Atlas'}</strong>
                <small>{art.detail || 'Descubrir la familia en el Atlas'}</small></span> ↗
            </span>
          </Link>
          <span className="ir-eyebrow">En mi archivo</span>
          <div className="ir-stack-2" style={{ fontSize: '14px' }}>
            <p className="ir-meta">
              Inventario:{' '}
              <strong style={{ color: 'var(--ink)' }}>
                {fragrance.propiedad === 'confirmada'
                  ? 'En mi colección'
                  : fragrance.propiedad === 'compra_historica'
                    ? 'Compra histórica'
                    : fragrance.compraPorConfirmar
                      ? 'Compra por confirmar'
                      : 'Sin frasco'}
              </strong>
            </p>
            <p className="ir-meta">
              Afinidad:{' '}
              <strong style={{ color: 'var(--ink)' }}>
                {formatAfinidadLabel(fragrance.afinidadOrigen)}
                {typeof fragrance.afinidadEstimada === 'number'
                  ? ` · ${formatScore10(fragrance.afinidadEstimada)}`
                  : ''}
              </strong>
            </p>
            {fragrance.rolColeccion && (
              <p className="ir-meta">
                Rol:{' '}
                <strong style={{ color: 'var(--ink)' }}>
                  {fragrance.rolColeccion}
                </strong>
              </p>
            )}
            {typeof fragrance.precioReferenciaClp === 'number' && (
              <p className="ir-meta tabular">
                Referencia:{' '}
                <strong style={{ color: 'var(--ink)' }}>
                  {formatClp(fragrance.precioReferenciaClp)}
                </strong>
              </p>
            )}
            {fragrance.prioridadOrigen && (
              <p className="ir-meta">
                Prioridad:{' '}
                <strong style={{ color: 'var(--ink)' }}>
                  {formatPrioridadLabel(fragrance.prioridadOrigen)}
                </strong>
              </p>
            )}
            {primaryBottle && (
              <p className="ir-meta tabular">
                Frasco:{' '}
                <strong style={{ color: 'var(--ink)' }}>
                  {(() => {
                    const fmt = primaryBottle.formato?.trim() ?? '';
                    const ml =
                      primaryBottle.cantidadMl !== null
                        ? `${primaryBottle.cantidadMl} ml`
                        : '';
                    if (fmt && ml && !fmt.toLowerCase().includes(ml.toLowerCase())) {
                      return `${fmt} · ${ml}`;
                    }
                    return fmt || ml || 'Por confirmar';
                  })()}
                </strong>
              </p>
            )}
          </div>

          <hr className="ir-divider" style={{ marginBlock: '4px' }} />

          <div className="ir-stack-2">
            <span className="ir-eyebrow">
              <Lightbulb size={15} weight="duotone" /> Reflexión olfativa
            </span>
            <p style={{ fontSize: '14px', fontWeight: 600 }}>
              {learningPrompt.pregunta}
            </p>
            <p className="ir-meta" style={{ fontSize: '13px' }}>
              {learningPrompt.experimentoSugerido}
            </p>
          </div>
        </aside>
      </header>

      {/* ====================================================================
          BLOQUE 2 · ANÁLISIS TÉCNICO EN 3 PESTAÑAS LIMPIAS (SIN SCROLL INFINITO)
         ==================================================================== */}
      {radarSeries.length > 0 && <section
        className="ir-card ir-stack-4 ir-animate-in ir-delay-1"
        aria-label="Análisis técnico de referencia"
      >
        <div className="ir-row-between">
          <div>
            <span className="ir-eyebrow">Análisis técnico de internet</span>
            <h2 className="ir-display-md">Radar, pirámide y rendimiento</h2>
          </div>

          {fragrance.perfilReferencia && (
            <div className="ir-tabs" role="tablist" aria-label="Vistas técnicas">
              <button
                type="button"
                role="tab"
                className="ir-tab"
                aria-selected={techTab === 'radar'}
                onClick={() => setTechTab('radar')}
              >
                Radar Macro ↔ Micro
              </button>
              <button
                type="button"
                role="tab"
                className="ir-tab"
                aria-selected={techTab === 'piramide'}
                onClick={() => setTechTab('piramide')}
              >
                Pirámide y acordes
              </button>
              {hasMatrixOrParfumo && (
                <button
                  type="button"
                  role="tab"
                  className="ir-tab"
                  aria-selected={techTab === 'matriz'}
                  onClick={() => setTechTab('matriz')}
                >
                  Matriz y Parfumo
                </button>
              )}
            </div>
          )}
        </div>

        {/* Pestaña 1: Radar */}
        {(techTab === 'radar' || !fragrance.perfilReferencia) && (
          <OlfactoryRadarChart
            series={radarSeries}
            title="Silueta técnica · Macro (6) ↔ Micro (12)"
            subtitle={
              fragrance.perfilReferencia
                ? `Fuente: ${fragrance.perfilReferencia.fuente}${fragrance.perfilReferencia.fechaConsulta ? ` · ${fragrance.perfilReferencia.fechaConsulta}` : ''}. Independiente de tu valoración cualitativa.`
                : 'Aún sin ficha técnica documentada; pídeme en el chat investigar su versión exacta.'
            }
            avoidTerms={avoidTerms}
          />
        )}

        {/* Pestaña 2: Pirámide y Acordes */}
        {techTab === 'piramide' && fragrance.perfilReferencia && (
          <div className="ir-stack-4">
            <div className="ir-row-between">
              <p className="ir-meta">
                {fragrance.perfilReferencia.familiaOlfativa && (
                  <>
                    Familia:{' '}
                    <strong style={{ color: 'var(--ink)' }}>
                      {fragrance.perfilReferencia.familiaOlfativa}
                    </strong>
                  </>
                )}
                {fragrance.perfilReferencia.inspiracionReferencia
                  ? ` · Estilo: ${fragrance.perfilReferencia.inspiracionReferencia}`
                  : ''}
              </p>
              <div className="ir-row" style={{ gap: '6px' }}>
                {fragrance.perfilReferencia.acordesPrincipales.map((ac) => (
                  <span
                    key={ac}
                    className="ir-badge ir-badge-tested"
                    style={{ fontSize: '12.5px', padding: '3px 10px' }}
                  >
                    {ac}
                  </span>
                ))}
              </div>
            </div>

            <div className="ir-versus-grid">
              {(
                [
                  ['Salida (Apertura)', fragrance.perfilReferencia.piramide.salida],
                  ['Corazón (Evolución)', fragrance.perfilReferencia.piramide.corazon],
                  ['Fondo (Secado)', fragrance.perfilReferencia.piramide.fondo],
                ] as const
              ).map(([etiqueta, notas]) => (
                <div
                  key={etiqueta}
                  style={{
                    padding: '16px',
                    borderRadius: '14px',
                    background: 'var(--input-bg)',
                    border: '1px solid var(--rule)',
                  }}
                  className="ir-stack-2"
                >
                  <span className="ir-eyebrow">{etiqueta}</span>
                  <p style={{ fontSize: '15px', color: 'var(--ink)' }}>
                    {notas.length > 0 ? notas.join(' · ') : 'No documentado'}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Pestaña 3: Matriz 0–5 y Parfumo */}
        {techTab === 'matriz' &&
          fragrance.perfilReferencia &&
          hasMatrixOrParfumo && (
            <div className="ir-grid-2">
              {(typeof fragrance.perfilReferencia.duracionComunitaria ===
                'number' ||
                typeof fragrance.perfilReferencia.estelaComunitaria ===
                  'number') && (
                <div
                  style={{
                    padding: '16px',
                    borderRadius: '14px',
                    background: 'var(--input-bg)',
                    border: '1px solid var(--rule)',
                  }}
                  className="ir-stack-3"
                >
                  <span className="ir-eyebrow">
                    Rendimiento comunitario (Parfumo /10)
                  </span>
                  <div className="ir-stack-2">
                    {typeof fragrance.perfilReferencia.duracionComunitaria ===
                      'number' && (
                      <div>
                        <div
                          className="ir-row-between tabular"
                          style={{ fontSize: '13.5px', marginBottom: '4px' }}
                        >
                          <span>Duración</span>
                          <strong>
                            {formatScore10(
                              fragrance.perfilReferencia.duracionComunitaria
                            )}
                          </strong>
                        </div>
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
                              width: `${fragrance.perfilReferencia.duracionComunitaria * 10}%`,
                              height: '100%',
                              background: 'var(--electric-1)',
                              borderRadius: '999px',
                            }}
                          />
                        </div>
                      </div>
                    )}
                    {typeof fragrance.perfilReferencia.estelaComunitaria ===
                      'number' && (
                      <div>
                        <div
                          className="ir-row-between tabular"
                          style={{ fontSize: '13.5px', marginBottom: '4px' }}
                        >
                          <span>Estela</span>
                          <strong>
                            {formatScore10(
                              fragrance.perfilReferencia.estelaComunitaria
                            )}
                          </strong>
                        </div>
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
                              width: `${fragrance.perfilReferencia.estelaComunitaria * 10}%`,
                              height: '100%',
                              background: 'var(--electric-2)',
                              borderRadius: '999px',
                            }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                  <p className="ir-meta" style={{ fontSize: '12px' }}>
                    Puntaje comunitario sobre 10 (no equivale a horas ni
                    metros).
                    {fragrance.perfilReferencia.valoracionesExternas
                      ? ` ${fragrance.perfilReferencia.valoracionesExternas}.`
                      : ''}
                  </p>
                </div>
              )}

              {fragrance.perfilReferencia.acordesMatriz &&
                Object.keys(fragrance.perfilReferencia.acordesMatriz).length >
                  0 && (
                  <div
                    style={{
                      padding: '16px',
                      borderRadius: '14px',
                      background: 'var(--input-bg)',
                      border: '1px solid var(--rule)',
                    }}
                    className="ir-stack-3"
                  >
                    <span className="ir-eyebrow">
                      Matriz olfativa de 11 acordes (0–5)
                    </span>
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns:
                          'repeat(auto-fill, minmax(145px, 1fr))',
                        gap: '8px',
                      }}
                    >
                      {MATRIX_ACCORDS.map((ac) => {
                        const val =
                          fragrance.perfilReferencia?.acordesMatriz?.[ac.key];
                        if (typeof val !== 'number') return null;
                        return (
                          <div
                            key={ac.key}
                            style={{
                              padding: '6px 9px',
                              borderRadius: '10px',
                              background: 'var(--surface)',
                              border: '1px solid var(--rule)',
                              opacity: val === 0 ? 0.52 : 1,
                            }}
                          >
                            <div
                              className="ir-row-between tabular"
                              style={{
                                fontSize: '12px',
                                marginBottom: '4px',
                                flexWrap: 'nowrap',
                                gap: '6px',
                              }}
                            >
                              <span style={{ whiteSpace: 'nowrap' }}>
                                {ac.label}
                              </span>
                              <strong>{val}/5</strong>
                            </div>
                            <div
                              style={{
                                height: '4px',
                                borderRadius: '999px',
                                background: 'var(--input-bg)',
                                overflow: 'hidden',
                              }}
                            >
                              <div
                                style={{
                                  width: `${(val / 5) * 100}%`,
                                  height: '100%',
                                  background: ac.color,
                                }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
            </div>
          )}
      </section>}

      {/* ====================================================================
          BLOQUE 3 · BITÁCORA + CONTRASTES RÁPIDOS
         ==================================================================== */}
      {(trials.length > 0 || comparisonPeers.length > 0) && (
        <div className="ir-grid-12 ir-animate-in ir-delay-2">
          {trials.length > 0 && (
            <section className="col-7 ir-card ir-stack-4">
              <span className="ir-eyebrow">Bitácora cualitativa</span>
              <h2 className="ir-display-md">Evolución en piel y papel</h2>
              {trials.map((tr) => {
                const trObs = observations
                  .filter((o) => o.ensayoId === tr.id)
                  .sort(
                    (a, b) =>
                      a.instante.localeCompare(b.instante) || a.orden - b.orden
                  );
                return (
                  <div key={tr.id} className="ir-stack-3">
                    <p className="ir-meta tabular">
                      {formatSoporteLabel(tr.soporte)} · Inicio{' '}
                      {formatInstanteLegible(tr.fechaInicio)}
                      {tr.clima ? ` · Clima ${tr.clima}` : ''}
                      {tr.ocasion ? ` · ${tr.ocasion}` : ''}
                    </p>
                    <ol className="ir-timeline">
                      {trObs.map((obs) => (
                        <li key={obs.id} className="ir-timeline-item">
                          <span
                            className={`ir-timeline-dot ${obs.etapa === 'secado' ? 'ir-timeline-dot-sage' : ''}`}
                            aria-hidden="true"
                          />
                          <div className="ir-stack-2">
                            <span
                              style={{ fontWeight: 600, fontSize: '14px' }}
                              className="tabular"
                            >
                              {formatEtapaLabel(obs.etapa)} ·{' '}
                              {formatInstanteLegible(obs.instante)}
                            </span>
                            <p>{obs.frase}</p>
                          </div>
                        </li>
                      ))}
                    </ol>
                  </div>
                );
              })}
            </section>
          )}

          {comparisonPeers.length > 0 && (
            <section
              className={`${trials.length > 0 ? 'col-5' : 'col-12'} ir-card ir-stack-4`}
            >
              <span className="ir-eyebrow">Duelo directo</span>
              <h2 className="ir-display-md">Comparar en radar con…</h2>
              <div className="ir-row">
                {comparisonPeers.map((peer) => (
                  <Link
                    key={peer.fragrance.id}
                    href={`/laboratorio?a=${encodeURIComponent(fragrance.id)}&b=${encodeURIComponent(peer.fragrance.id)}`}
                    prefetch={false}
                    className="ir-btn ir-btn-secondary"
                    style={{ minHeight: '38px', padding: '6px 14px', fontSize: '13.5px' }}
                  >
                    <ArrowsLeftRight size={15} weight="duotone" />
                    vs {peer.fragrance.nombre}
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
