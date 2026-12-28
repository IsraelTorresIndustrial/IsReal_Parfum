'use client';

import React, { useMemo } from 'react';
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

export default function FichaDetailPage() {
  const params = useParams<{ id: string }>();
  const rawId = params?.id ?? '';
  const fraganciaId = decodeURIComponent(rawId);

  const router = useRouter();
  const searchParams = useSearchParams();
  const fromUrl = searchParams.get('from');

  const { hydrated, summaries, snapshot } = useLab();
  const { isDark } = useThemeStudio();

  const summary = useMemo(
    () => summaries.find((s) => s.fragrance.id === fraganciaId) ?? null,
    [summaries, fraganciaId]
  );

  // Sugerencias de pares útiles para comparar con 1 clic
  const comparisonPeers = useMemo(() => {
    if (!summary) return [];
    return summaries
      .filter(
        (s) =>
          s.fragrance.id !== summary.fragrance.id &&
          !s.fragrance.esSugerenciaAsistente &&
          Boolean(s.fragrance.perfilReferencia)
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
    'Aún sin comentario cualitativo registrado.';

  return (
    <div className="ir-stack-8">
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
          BLOQUE 1 · MI MIRADA CUALITATIVA (Opiniones reales y contexto personal)
         ==================================================================== */}
      <header className="ir-grid-12 ir-animate-in">
        <div className="col-8 ir-plinth ir-stack-4">
          <div className="ir-stack-2">
            <span className="ir-eyebrow">
              <Quotes size={16} weight="duotone" aria-hidden="true" />
              Mi mirada cualitativa
              {fragrance.marca ? ` · ${fragrance.marca}` : ''}
              {fragrance.concentracion ? ` · ${fragrance.concentracion}` : ''}
            </span>
            <h1 className="ir-display-xl">{fragrance.nombre}</h1>
          </div>

          <OwnershipAndExperienceBadges summary={summary} />

          {summary.tipos.length > 0 && (
            <div className="ir-row" style={{ gap: '8px' }}>
              {summary.tipos.map((tid) => {
                const td = getPerfumeTypeDef(tid);
                return (
                  <Link
                    key={tid}
                    href={`/coleccion?prop=mios&tipos=${tid}`}
                    className="ir-badge"
                    style={{ borderColor: td.color }}
                  >
                    <span
                      aria-hidden="true"
                      style={{
                        width: '8px',
                        height: '8px',
                        borderRadius: '999px',
                        background: td.color,
                      }}
                    />
                    {td.label}
                  </Link>
                );
              })}
            </div>
          )}

          <blockquote className="ir-observation-quote">
            <p>“{qualitativeHeadline}”</p>
            <footer className="ir-meta" style={{ marginTop: '8px' }}>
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
                Evidencia real observada en piel (prioridad sobre internet)
              </span>
              <ul
                style={{
                  margin: 0,
                  paddingLeft: '18px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px',
                  fontSize: '14.5px',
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
              <strong>Advertencia de exploración (no comprar a ciegas):</strong>{' '}
              {fragrance.advertenciaExploracion}
            </div>
          )}

          {fragrance.notasOriginales && (
            <div
              style={{
                padding: '14px 18px',
                borderRadius: '14px',
                background: 'var(--input-bg)',
                border: '1px solid var(--rule)',
              }}
              className="ir-stack-2"
            >
              <span className="ir-eyebrow">Matices y notas personales</span>
              <p style={{ fontSize: '15px', color: 'var(--ink)' }}>
                {fragrance.notasOriginales}
              </p>
            </div>
          )}

          <div className="ir-row">
            <Link
              href={`/laboratorio?a=${encodeURIComponent(fragrance.id)}`}
              className="ir-btn ir-btn-primary"
            >
              <ArrowsLeftRight size={19} weight="duotone" aria-hidden="true" />
              Comparar en radar
            </Link>
            <Link href="/atlas" className="ir-btn ir-btn-botanical">
              <Compass size={19} weight="duotone" aria-hidden="true" />
              Ubicar en el Atlas
            </Link>
            <Link href="/deseos" className="ir-btn ir-btn-secondary">
              <Gift size={18} weight="duotone" aria-hidden="true" />
              Próximos Perfumes
            </Link>
          </div>
        </div>

        <aside className="col-4 ir-card ir-stack-4">
          <span className="ir-eyebrow">Estado en mi archivo</span>
          <div className="ir-stack-3">
            <p className="ir-meta">
              Inventario:{' '}
              <strong style={{ color: 'var(--ink)' }}>
                {fragrance.propiedad === 'confirmada'
                  ? 'En mi colección'
                  : fragrance.propiedad === 'compra_historica'
                    ? 'Compra histórica (confirmar stock)'
                    : fragrance.compraPorConfirmar
                      ? 'Compra anunciada (por confirmar)'
                      : 'Sin frasco en colección'}
              </strong>
            </p>
            <p className="ir-meta">
              Afinidad cualitativa:{' '}
              <strong style={{ color: 'var(--ink)' }}>
                {formatAfinidadLabel(fragrance.afinidadOrigen)}
                {typeof fragrance.afinidadEstimada === 'number'
                  ? ` · ${formatScore10(fragrance.afinidadEstimada)} (est.)`
                  : ''}
              </strong>
            </p>
            {fragrance.rolColeccion && (
              <p className="ir-meta">
                Rol en colección:{' '}
                <strong style={{ color: 'var(--ink)' }}>
                  {fragrance.rolColeccion}
                </strong>
              </p>
            )}
            {typeof fragrance.precioReferenciaClp === 'number' && (
              <p className="ir-meta tabular">
                Precio de referencia:{' '}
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
            <p className="ir-meta tabular">
              Formato / frasco:{' '}
              <strong style={{ color: 'var(--ink)' }}>
                {primaryBottle
                  ? `${primaryBottle.formato ?? 'Formato por confirmar'}${
                      primaryBottle.cantidadMl !== null
                        ? ` · ${primaryBottle.cantidadMl} ml`
                        : ''
                    }`
                  : 'Por confirmar'}
              </strong>
            </p>
            {fragrance.fechaReferenciaOriginal && (
              <p className="ir-meta tabular">
                Fecha de referencia:{' '}
                <strong style={{ color: 'var(--ink)' }}>
                  {fragrance.fechaReferenciaOriginal}
                </strong>
              </p>
            )}
          </div>

          <hr className="ir-divider" style={{ marginBlock: '4px' }} />

          <div className="ir-stack-2">
            <span className="ir-eyebrow">
              <Lightbulb size={16} weight="duotone" /> Reflexión olfativa
            </span>
            <p style={{ fontSize: '14.5px', fontWeight: 600 }}>
              {learningPrompt.pregunta}
            </p>
            <p className="ir-meta" style={{ fontSize: '13.5px' }}>
              {learningPrompt.experimentoSugerido}
            </p>
          </div>
        </aside>
      </header>

      {/* ====================================================================
          BLOQUE 2 · ANÁLISIS TÉCNICO DE INTERNET (Radar Macro ↔ Micro + Pirámide)
         ==================================================================== */}
      <section
        className="ir-card ir-stack-6 ir-animate-in ir-delay-1"
        aria-label="Análisis técnico de referencia"
      >
        <OlfactoryRadarChart
          series={radarSeries}
          title="Análisis técnico de internet · Macro (6 familias) ↔ Micro (12 matices)"
          subtitle={
            fragrance.perfilReferencia
              ? `Datos documentados de casas y fichas de perfumería (${fragrance.perfilReferencia.fuente}${fragrance.perfilReferencia.fechaConsulta ? ` · ${fragrance.perfilReferencia.fechaConsulta}` : ''}), independientes de tu valoración cualitativa.`
              : 'Esta fragancia aún no cuenta con ficha técnica documentada en internet (puedes pedirme en el chat que investigue su versión exacta).'
          }
          avoidTerms={avoidTerms}
        />

        {fragrance.perfilReferencia && (
          <div
            style={{
              paddingTop: '18px',
              borderTop: '1px solid var(--rule)',
            }}
            className="ir-stack-4"
          >
            <div className="ir-row-between">
              <div>
                <span className="ir-eyebrow">Pirámide olfativa y acordes</span>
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
                    ? ` · Referencia de estilo: ${fragrance.perfilReferencia.inspiracionReferencia}`
                    : ''}
                </p>
              </div>
              <div className="ir-row" style={{ gap: '6px' }}>
                {fragrance.perfilReferencia.acordesPrincipales.map((ac) => (
                  <span key={ac} className="ir-badge ir-badge-tested">
                    {ac}
                  </span>
                ))}
              </div>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: '14px',
              }}
            >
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

            {/* Valoraciones comunitarias Parfumo (/10) y Matriz de 11 acordes (0..5) */}
            {(typeof fragrance.perfilReferencia.duracionComunitaria === 'number' ||
              typeof fragrance.perfilReferencia.estelaComunitaria === 'number' ||
              (fragrance.perfilReferencia.acordesMatriz &&
                Object.keys(fragrance.perfilReferencia.acordesMatriz).length > 0)) && (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                  gap: '16px',
                  paddingTop: '14px',
                  borderTop: '1px solid var(--rule)',
                }}
              >
                {(typeof fragrance.perfilReferencia.duracionComunitaria === 'number' ||
                  typeof fragrance.perfilReferencia.estelaComunitaria === 'number') && (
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
                            <span>Duración comunitaria</span>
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
                            <span>Estela comunitaria</span>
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
                        Matriz olfativa de 11 acordes (escala 0–5)
                      </span>
                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns:
                            'repeat(auto-fill, minmax(150px, 1fr))',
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
                      <p className="ir-meta" style={{ fontSize: '12px' }}>
                        Estimación ordinal (0 = no prominente · 5 = dominante),
                        no porcentaje químico.
                      </p>
                    </div>
                  )}
              </div>
            )}
          </div>
        )}
      </section>

      {/* ====================================================================
          BLOQUE 3 · BITÁCORA CUALITATIVA (si existen sesiones) + COMPARACIONES RÁPIDAS
         ==================================================================== */}
      {(trials.length > 0 || comparisonPeers.length > 0) && (
        <div className="ir-grid-12 ir-animate-in ir-delay-2">
          {trials.length > 0 && (
            <section className="col-7 ir-card ir-stack-4">
              <span className="ir-eyebrow">Bitácora cualitativa</span>
              <h2 className="ir-display-md">Evolución registrada en piel/papel</h2>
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
              <span className="ir-eyebrow">Contrastes recomendados</span>
              <h2 className="ir-display-md">
                Superponer en radar con otros perfumes
              </h2>
              <div className="ir-row">
                {comparisonPeers.map((peer) => (
                  <Link
                    key={peer.fragrance.id}
                    href={`/laboratorio?a=${encodeURIComponent(fragrance.id)}&b=${encodeURIComponent(peer.fragrance.id)}`}
                    className="ir-btn ir-btn-secondary"
                  >
                    <ArrowsLeftRight size={16} weight="duotone" />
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
