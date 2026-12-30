'use client';

import React, { useMemo, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import {
  ArrowsLeftRight,
  CaretDown,
  CheckCircle,
  Compass,
  Copy,
  DownloadSimple,
  Gift,
  ListBullets,
  Prohibit,
  Stack,
  Target,
} from '@phosphor-icons/react';
import { useLab } from '../../context/LabContext';
import { Scene } from '../../components/Landscape';
import { Signature } from '../../components/EvolutionRibbon';
import { sensoryProfile, textures } from '../../domain/sensoryProfile';
import { PerfumeryQuickList } from '../../components/PerfumeryQuickList';
import {
  buildPublicGiftProjection,
  renderShareableGiftPrompt,
  renderStandaloneGiftGuideHtml,
} from '../../domain/gifts';
import {
  formatScore10,
  getPerfumeTypeDef,
  PERFUME_TYPES,
  type TipoPerfumeId,
} from '../../domain/radar';

type ProximosTabId = 'roadmap' | 'familias' | 'perfumeria' | 'regalo';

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

export default function ProximosPerfumesPage() {
  const { hydrated, summaries, snapshot } = useLab();
  const isMobile = useSyncExternalStore(
    subscribeMobile,
    getMobileSnapshot,
    getServerMobileSnapshot
  );

  const [manualTab, setManualTab] = useState<ProximosTabId | null>(null);
  const [selectedType, setSelectedType] = useState<TipoPerfumeId | 'todos'>(
    'todos'
  );
  const [feedback, setFeedback] = useState<string | null>(null);
  const [promptCopied, setPromptCopied] = useState(false);

  const activeTab: ProximosTabId =
    manualTab ?? (isMobile ? 'perfumeria' : 'roadmap');

  const publicProjection = useMemo(
    () => buildPublicGiftProjection(snapshot.wishes, snapshot.fragrances),
    [snapshot.wishes, snapshot.fragrances]
  );

  const summaryByName = useMemo(
    () => new Map(summaries.map((s) => [s.fragrance.nombre.trim(), s])),
    [summaries]
  );

  const summaryByExternalId = useMemo(
    () =>
      new Map(
        summaries
          .filter((s) => Boolean(s.fragrance.externalId))
          .map((s) => [s.fragrance.externalId!, s])
      ),
    [summaries]
  );

  const ownedFragrances = useMemo(
    () =>
      summaries
        .filter((s) => s.isOwnedByMe)
        .sort(
          (a, b) =>
            (b.fragrance.afinidadEstimada ?? -1) -
            (a.fragrance.afinidadEstimada ?? -1)
        ),
    [summaries]
  );

  // Roadmap ordenado #1..#N sin duplicados
  const roadmapItems = useMemo(() => {
    const seen = new Set<string>();
    const list: Array<{
      rank: number;
      id: string;
      nombre: string;
      marca: string | null;
      formato: string | null;
      prioridadPublica: 'Alta' | 'Media' | 'Exploratoria';
      comentario: string;
      summary: (typeof summaries)[number] | null;
      esInmediata: boolean;
    }> = [];

    for (const item of publicProjection) {
      const sum = summaryByName.get(item.nombre.trim()) ?? null;
      const key = sum?.fragrance.id ?? item.nombre;
      if (seen.has(key)) continue;
      seen.add(key);
      list.push({
        rank: list.length + 1,
        id: item.idPublico,
        nombre: item.nombre,
        marca: item.marca,
        formato: item.formatoSolicitado,
        prioridadPublica: item.prioridadPublica,
        comentario: item.comentarioParaInvitado,
        summary: sum,
        esInmediata:
          sum?.fragrance.prioridadOrigen === 'inmediata' ||
          Boolean(sum?.fragrance.compraPorConfirmar),
      });
    }

    const extraImmediates = summaries.filter(
      (s) =>
        !s.isOwnedByMe &&
        !seen.has(s.fragrance.id) &&
        (s.fragrance.prioridadOrigen === 'inmediata' ||
          s.fragrance.compraPorConfirmar)
    );
    for (const s of extraImmediates) {
      seen.add(s.fragrance.id);
      list.unshift({
        rank: 0,
        id: s.fragrance.id,
        nombre: s.fragrance.nombre,
        marca: s.fragrance.marca,
        formato: s.fragrance.concentracion,
        prioridadPublica: 'Alta',
        comentario:
          s.fragrance.experienciaOriginal ?? s.fragrance.rolColeccion ?? '',
        summary: s,
        esInmediata: true,
      });
    }

    return list.map((it, idx) => ({ ...it, rank: idx + 1 }));
  }, [publicProjection, summaryByName, summaries]);

  const roadmapIdSet = useMemo(
    () =>
      new Set(
        roadmapItems
          .map((r) => r.summary?.fragrance.id)
          .filter((id): id is string => Boolean(id))
      ),
    [roadmapItems]
  );

  // Muestras secundarias por descubrir (no duplicadas en Roadmap)
  const extraSamples = useMemo(() => {
    const excluded = new Set(['referencia', 'evitar']);
    return summaries
      .filter(
        (s) =>
          !s.isOwnedByMe &&
          !roadmapIdSet.has(s.fragrance.id) &&
          s.fragrance.estadoOrigen === 'interes_probar' &&
          !excluded.has((s.fragrance.prioridadOrigen ?? '').toLowerCase())
      )
      .sort((a, b) => a.fragrance.nombre.localeCompare(b.fragrance.nombre, 'es'));
  }, [summaries, roadmapIdSet]);

  if (!hydrated) {
    return <p className="ir-meta">Cargando tus próximos perfumes...</p>;
  }

  const prefs = snapshot.meta.preferenciasEstructuradas ?? null;
  const architecture = snapshot.meta.arquitecturaColeccion ?? [];
  const familyProjects = snapshot.meta.proyectosColeccion ?? [];
  const thresholds = snapshot.meta.umbralesRendimiento ?? [];
  const anchorForCompare = ownedFragrances[0]?.fragrance.id ?? '';

  const podiumItems = roadmapItems.slice(0, 2);
  const queueItems = roadmapItems.slice(2);
  const filteredQueue = queueItems.filter((item) => {
    if (selectedType === 'todos') return true;
    return item.summary ? item.summary.tipos.includes(selectedType) : false;
  });

  const handleDownloadHtml = () => {
    const html = renderStandaloneGiftGuideHtml(publicProjection, {
      fechaGeneracionLegible:
        snapshot.meta.fechaCorteOrigen ??
        new Date().toLocaleDateString('es-CL'),
    });
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'proximos-perfumes-guia-regalo-isreal.html';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setFeedback(
      `Guía HTML compartible descargada (${publicProjection.length} opciones, cero notas privadas).`
    );
  };

  const handleCopyGiftPrompt = () => {
    const text = renderShareableGiftPrompt(
      publicProjection,
      snapshot.fragrances,
      snapshot.meta
    );
    void navigator.clipboard?.writeText(text);
    setPromptCopied(true);
    setFeedback(
      'Prompt para elegir regalo con IA copiado (solo tus identidades, colección actual para no duplicar y opciones autorizadas).'
    );
  };

  return (
    <div className="ir-stack-6">
      {/* Cabecera editorial */}
      <header className="ir-stack-3 ir-animate-in">
        <div className="ir-row-between" style={{ gap: '10px' }}>
          <div>
            <span className="imprint ir-hide-mobile">
              Hoja de ruta personal
              {snapshot.meta.fechaCorteOrigen
                ? ` · Corte ${snapshot.meta.fechaCorteOrigen}`
                : ''}
            </span>
            <h1 className="ir-display-lg">Próximos perfumes</h1>
          </div>

          <div className="ir-row ir-hide-mobile" style={{ gap: '8px' }}>
            <button
              type="button"
              className="ir-btn ir-btn-secondary"
              style={{ minHeight: '40px', padding: '7px 14px', fontSize: '13.5px' }}
              onClick={handleCopyGiftPrompt}
            >
              <Copy size={16} weight="duotone" aria-hidden="true" />
              {promptCopied ? 'Prompt copiado' : 'Prompt regalo IA'}
            </button>
            <button
              type="button"
              className="ir-btn ir-btn-primary"
              style={{ minHeight: '40px', padding: '7px 16px', fontSize: '13.5px' }}
              onClick={handleDownloadHtml}
            >
              <DownloadSimple size={16} weight="duotone" aria-hidden="true" />
              Guía compartible
            </button>
          </div>
        </div>

        {/* 4 pestañas enfocadas */}
        <div
          className="ir-tabs"
          role="tablist"
          aria-label="Secciones de Próximos Perfumes"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'roadmap'}
            className="ir-tab"
            onClick={() => setManualTab('roadmap')}
          >
            <Target size={16} weight="duotone" aria-hidden="true" />
            Roadmap
            <span className="ir-tab-count tabular">{roadmapItems.length}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'familias'}
            className="ir-tab"
            onClick={() => setManualTab('familias')}
          >
            <Stack size={16} weight="duotone" aria-hidden="true" />
            Familias y Roles
            {familyProjects.length > 0 && (
              <span className="ir-tab-count tabular">
                {familyProjects.length}
              </span>
            )}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'perfumeria'}
            className="ir-tab"
            onClick={() => setManualTab('perfumeria')}
          >
            <ListBullets size={16} weight="bold" aria-hidden="true" />
            En tienda
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'regalo'}
            className="ir-tab"
            onClick={() => setManualTab('regalo')}
          >
            <Gift size={16} weight="duotone" aria-hidden="true" />
            Guía de Regalo
          </button>
        </div>

        {feedback && (
          <div
            className="ir-alert ir-alert-success"
            style={{ padding: '10px 14px', fontSize: '13.5px' }}
            role="status"
          >
            {feedback}
          </div>
        )}
      </header>

      {/* ====================================================================
          PESTAÑA 1 · ROADMAP (#1–#2 PODIO FOTOGRÁFICO + #3–#10 FILAS LIMPIAS)
         ==================================================================== */}
      {activeTab === 'roadmap' && (
        <div className="ir-stack-6 ir-animate-in">
          {podiumItems.length > 0 && (
            <section className="ir-stack-3">
              <div className="ir-row-between">
                <div>
                  <span className="imprint">Siguientes compras directas</span>
                  <h2 className="ir-display-md">Prioridades #1 y #2</h2>
                </div>
                <span className="ir-meta" style={{ fontSize: '13px' }}>
                  Confirmar rendimiento en jornada laboral
                </span>
              </div>

              <div className="ir-grid-2">
                {podiumItems.map((item) => {
                  const sum = item.summary;
                  const ref = sum?.fragrance.perfilReferencia;
                  const portrait = sum ? sensoryProfile(sum.fragrance) : null;
                  const primaryType = sum?.tipos[0]
                    ? getPerfumeTypeDef(sum.tipos[0])
                    : null;

                  return (
                    <article
                      key={item.id}
                      className="ir-plinth ir-stack-4"
                      style={{ borderColor: 'var(--gold-border)' }}
                    >
                      {sum && (
                        <div className="roadmap-podium-art">
                          <Scene item={sum} />
                          {portrait && <Signature portrait={portrait} />}
                        </div>
                      )}

                      <div className="ir-row-between" style={{ gap: '8px' }}>
                        <span className="ir-badge ir-badge-owned tabular">
                          #{item.rank} · Prioridad inmediata
                        </span>
                        {typeof sum?.fragrance.afinidadEstimada === 'number' && (
                          <span
                            className="ir-badge ir-badge-gold tabular"
                            style={{ fontWeight: 700 }}
                          >
                            Afinidad{' '}
                            {formatScore10(sum.fragrance.afinidadEstimada)}
                          </span>
                        )}
                      </div>

                      <div>
                        <p className="ir-meta" style={{ fontSize: '13px' }}>
                          {[
                            item.marca,
                            primaryType?.label,
                            portrait?.primary ? textures[portrait.primary] : null,
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                        <h3 className="ir-display-lg">{item.nombre}</h3>
                      </div>

                      <p style={{ fontSize: '15px', color: 'var(--ink)' }}>
                        {sum?.fragrance.experienciaOriginal ?? item.comentario}
                      </p>

                      {typeof ref?.duracionComunitaria === 'number' &&
                        typeof ref?.estelaComunitaria === 'number' && (
                          <div
                            style={{
                              display: 'grid',
                              gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                              gap: '12px',
                              padding: '10px 14px',
                              borderRadius: '12px',
                              background: 'var(--input-bg)',
                              border: '1px solid var(--rule)',
                            }}
                          >
                            <div>
                              <div
                                className="ir-row-between tabular"
                                style={{ fontSize: '12px', marginBottom: '4px' }}
                              >
                                <span className="ir-meta">Duración Parfumo</span>
                                <strong>
                                  {formatScore10(ref.duracionComunitaria)}
                                </strong>
                              </div>
                              <div
                                style={{
                                  height: '5px',
                                  borderRadius: '999px',
                                  background: 'var(--surface)',
                                  overflow: 'hidden',
                                }}
                              >
                                <div
                                  style={{
                                    width: `${ref.duracionComunitaria * 10}%`,
                                    height: '100%',
                                    background: 'var(--accent)',
                                  }}
                                />
                              </div>
                            </div>
                            <div>
                              <div
                                className="ir-row-between tabular"
                                style={{ fontSize: '12px', marginBottom: '4px' }}
                              >
                                <span className="ir-meta">Estela Parfumo</span>
                                <strong>
                                  {formatScore10(ref.estelaComunitaria)}
                                </strong>
                              </div>
                              <div
                                style={{
                                  height: '5px',
                                  borderRadius: '999px',
                                  background: 'var(--surface)',
                                  overflow: 'hidden',
                                }}
                              >
                                <div
                                  style={{
                                    width: `${ref.estelaComunitaria * 10}%`,
                                    height: '100%',
                                    background: 'var(--gilt)',
                                  }}
                                />
                              </div>
                            </div>
                          </div>
                        )}

                      {sum && (
                        <div
                          className="ir-row"
                          style={{ marginTop: 'auto', gap: '8px' }}
                        >
                          <Link
                            href={`/ficha/${encodeURIComponent(sum.fragrance.id)}?from=%2Fdeseos`}
                            prefetch={false}
                            className="ir-btn ir-btn-primary"
                            style={{
                              minHeight: '40px',
                              padding: '7px 16px',
                              fontSize: '14px',
                            }}
                          >
                            Ver radar y ficha
                          </Link>
                          {anchorForCompare && (
                            <Link
                              href={`/laboratorio?a=${encodeURIComponent(sum.fragrance.id)}&b=${encodeURIComponent(anchorForCompare)}`}
                              prefetch={false}
                              className="ir-btn ir-btn-secondary"
                              style={{
                                minHeight: '40px',
                                padding: '7px 14px',
                                fontSize: '14px',
                              }}
                            >
                              <ArrowsLeftRight size={15} weight="duotone" />
                              Comparar
                            </Link>
                          )}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            </section>
          )}

          {queueItems.length > 0 && (
            <section className="ir-stack-3">
              <div className="ir-row-between" style={{ gap: '10px' }}>
                <div>
                  <span className="imprint">Siguientes pasos ordenados</span>
                  <h2 className="ir-display-md">
                    Hoja de ruta #{queueItems[0]?.rank}–#{roadmapItems.length}
                  </h2>
                </div>

                <div
                  className="scent-rail"
                  role="group"
                  aria-label="Filtrar hoja de ruta por tipo de perfume"
                >
                  <button
                    type="button"
                    className="ir-chip"
                    style={{
                      minHeight: '36px',
                      padding: '4px 12px',
                      fontSize: '12.5px',
                    }}
                    aria-pressed={selectedType === 'todos'}
                    onClick={() => setSelectedType('todos')}
                  >
                    Todos ({queueItems.length})
                  </button>
                  {PERFUME_TYPES.map((t) => {
                    const cnt = queueItems.filter((it) =>
                      it.summary?.tipos.includes(t.id)
                    ).length;
                    if (cnt === 0) return null;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        className="scent-swatch"
                        style={{ minHeight: '36px', fontSize: '12.5px' }}
                        aria-pressed={selectedType === t.id}
                        onClick={() => setSelectedType(t.id)}
                      >
                        <span
                          style={{
                            width: '24px',
                            height: '24px',
                            backgroundImage: `url(/escenas/${t.id}.webp)`,
                          }}
                        />
                        {t.shortLabel} {cnt}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="ir-list-shell">
                {filteredQueue.map((item) => {
                  const sum = item.summary;
                  const primaryType = sum?.tipos[0]
                    ? getPerfumeTypeDef(sum.tipos[0])
                    : null;
                  const needsTest =
                    sum?.fragrance.estadoOrigen === 'interes_probar';

                  return (
                    <div key={item.id} className="ir-roadmap-row">
                      <span
                        className={`ir-rank-pill tabular ${item.rank <= 5 ? 'ir-rank-pill-top' : ''}`}
                      >
                        #{item.rank}
                      </span>

                      {sum && (
                        <div className="roadmap-row-thumb ir-hide-mobile">
                          <Scene item={sum} />
                        </div>
                      )}

                      <div style={{ flex: 1, minWidth: '180px' }}>
                        <div
                          className="ir-row"
                          style={{ gap: '8px', alignItems: 'baseline' }}
                        >
                          {sum ? (
                            <Link
                              href={`/ficha/${encodeURIComponent(sum.fragrance.id)}?from=%2Fdeseos`}
                              prefetch={false}
                              style={{
                                fontSize: '16.5px',
                                fontWeight: 600,
                                color: 'var(--ink)',
                              }}
                            >
                              {item.nombre}
                            </Link>
                          ) : (
                            <strong style={{ fontSize: '16.5px' }}>
                              {item.nombre}
                            </strong>
                          )}
                          {primaryType && (
                            <span
                              style={{
                                fontSize: '12px',
                                fontWeight: 600,
                                color: primaryType.color,
                              }}
                            >
                              · {primaryType.shortLabel}
                            </span>
                          )}
                        </div>
                        <p
                          className="ir-meta"
                          style={{ fontSize: '13.5px', marginTop: '2px' }}
                        >
                          {item.comentario.replace(/^Roadmap #\d+\s*·\s*/i, '')}
                        </p>
                      </div>

                      <div
                        className="ir-row"
                        style={{ gap: '8px', flexShrink: 0 }}
                      >
                        {typeof sum?.fragrance.afinidadEstimada === 'number' ? (
                          <span
                            className="ir-badge ir-badge-gold tabular"
                            style={{
                              fontSize: '12px',
                              padding: '3px 9px',
                              fontWeight: 700,
                            }}
                          >
                            {formatScore10(sum.fragrance.afinidadEstimada)}
                          </span>
                        ) : needsTest ? (
                          <span
                            className="ir-badge ir-badge-warn"
                            style={{ fontSize: '12px', padding: '3px 9px' }}
                          >
                            Probar antes
                          </span>
                        ) : null}

                        {sum && anchorForCompare && (
                          <Link
                            href={`/laboratorio?a=${encodeURIComponent(sum.fragrance.id)}&b=${encodeURIComponent(anchorForCompare)}`}
                            prefetch={false}
                            className="text-action"
                            style={{ fontSize: '13px' }}
                            title={`Comparar ${item.nombre}`}
                          >
                            <ArrowsLeftRight size={15} weight="duotone" />
                            Comparar
                          </Link>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {extraSamples.length > 0 && (
            <details className="ir-disclosure">
              <summary>
                <span className="ir-row" style={{ gap: '8px' }}>
                  <Compass size={18} weight="duotone" color="var(--accent)" />
                  <span>
                    Otras muestras por probar en decant ({extraSamples.length})
                  </span>
                </span>
                <CaretDown size={16} weight="bold" color="var(--secondary)" />
              </summary>
              <div className="ir-disclosure-body ir-stack-3">
                <p className="ir-meta" style={{ fontSize: '13.5px' }}>
                  Candidatos de exploración (no comprar a ciegas). Si prefieres
                  la lista rápida para preguntar en tienda, abre{' '}
                  <Link
                    href="/investigar"
                    style={{ color: 'var(--accent)', fontWeight: 600 }}
                  >
                    Investigar
                  </Link>{' '}
                  o la pestaña <strong>En tienda</strong>.
                </p>
                <div className="ir-grid-cards-sm">
                  {extraSamples.map((cand) => (
                    <Link
                      key={cand.fragrance.id}
                      href={`/ficha/${encodeURIComponent(cand.fragrance.id)}?from=%2Fdeseos`}
                      prefetch={false}
                      className="ir-card ir-card-interactive ir-stack-2"
                      style={{ padding: '14px' }}
                    >
                      <strong style={{ fontSize: '15px', color: 'var(--ink)' }}>
                        {cand.fragrance.nombre}
                      </strong>
                      {cand.fragrance.advertenciaExploracion ? (
                        <p className="ir-meta" style={{ fontSize: '12.5px' }}>
                          ⚠ {cand.fragrance.advertenciaExploracion}
                        </p>
                      ) : (
                        <p className="ir-meta" style={{ fontSize: '12.5px' }}>
                          {cand.fragrance.experienciaOriginal ??
                            'Pendiente de probar en muestra.'}
                        </p>
                      )}
                    </Link>
                  ))}
                </div>
              </div>
            </details>
          )}
        </div>
      )}

      {/* ====================================================================
          PESTAÑA 2 · FAMILIAS EN PROYECTO, ARQUITECTURA Y UMBRALES
         ==================================================================== */}
      {activeTab === 'familias' && (
        <div className="ir-stack-6 ir-animate-in">
          {familyProjects.length > 0 && (
            <section className="ir-stack-3">
              <div>
                <span className="imprint">
                  Líneas en seguimiento · Sin compras redundantes
                </span>
                <h2 className="ir-display-md">
                  Proyectos de colección ({familyProjects.length} familias)
                </h2>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns:
                    'repeat(auto-fit, minmax(min(100%, 300px), 1fr))',
                  gap: '16px',
                }}
              >
                {familyProjects.map((proj) => {
                  const linkedItems = proj.fraganciaIdsExternos
                    .map((extId) => summaryByExternalId.get(extId))
                    .filter((s): s is NonNullable<typeof s> => Boolean(s));
                  const ownedCount = linkedItems.filter(
                    (s) => s.isOwnedByMe
                  ).length;
                  const testedCount = linkedItems.filter(
                    (s) => !s.isOwnedByMe && s.isTested
                  ).length;

                  return (
                    <article
                      key={proj.familia}
                      className="ir-card ir-stack-3"
                      style={{ padding: '20px' }}
                    >
                      <div className="ir-row-between" style={{ gap: '8px' }}>
                        <h3 className="ir-display-md">{proj.familia}</h3>
                        <span
                          className="ir-badge tabular"
                          style={{ fontSize: '12px' }}
                        >
                          {ownedCount > 0 ? `${ownedCount} propio · ` : ''}
                          {testedCount > 0 ? `${testedCount} prob. · ` : ''}
                          {linkedItems.length} total
                        </span>
                      </div>

                      {proj.descripcion && (
                        <p
                          style={{
                            fontSize: '14px',
                            color: 'var(--secondary)',
                          }}
                        >
                          {proj.descripcion}
                        </p>
                      )}

                      {linkedItems.length > 0 && (
                        <div className="ir-row" style={{ gap: '6px' }}>
                          {linkedItems.map((it) => {
                            const cls = it.isOwnedByMe
                              ? 'ir-badge-owned'
                              : it.fragrance.prioridadOrigen === 'inmediata' ||
                                  it.fragrance.prioridadOrigen === 'alta'
                                ? 'ir-badge-gold'
                                : '';
                            return (
                              <Link
                                key={it.fragrance.id}
                                href={`/ficha/${encodeURIComponent(it.fragrance.id)}?from=%2Fdeseos`}
                                prefetch={false}
                                className={`ir-badge ${cls}`}
                                style={{ fontSize: '12px', padding: '3px 9px' }}
                              >
                                {it.fragrance.nombre}
                                {it.isOwnedByMe ? ' ✓' : ''}
                              </Link>
                            );
                          })}
                        </div>
                      )}

                      {proj.estrategia && (
                        <p
                          className="ir-meta"
                          style={{
                            fontSize: '13px',
                            paddingTop: '10px',
                            borderTop: '1px solid var(--rule)',
                            marginTop: 'auto',
                          }}
                        >
                          <strong style={{ color: 'var(--ink)' }}>
                            Estrategia:
                          </strong>{' '}
                          {proj.estrategia}
                        </p>
                      )}
                    </article>
                  );
                })}
              </div>
            </section>
          )}

          {architecture.length > 0 && (
            <section className="ir-card ir-stack-4">
              <div>
                <span className="imprint">Mapa de ocasiones</span>
                <h2 className="ir-display-md">
                  Arquitectura de tu colección ({architecture.length} roles)
                </h2>
              </div>

              <div className="ir-grid-cards-sm">
                {architecture.map((slot) => {
                  const linked = slot.fraganciaIdExterno
                    ? summaryByExternalId.get(slot.fraganciaIdExterno)
                    : undefined;
                  const meta =
                    slot.estado === 'en_coleccion'
                      ? { label: 'Cubierto', cls: 'ir-badge-owned' }
                      : slot.estado === 'prioridad_compra'
                        ? { label: 'Prioridad', cls: 'ir-badge-gold' }
                        : slot.estado === 'por_decidir'
                          ? { label: 'Por decidir', cls: 'ir-badge-tested' }
                          : { label: 'Postergado', cls: '' };

                  const content = (
                    <>
                      <div className="ir-row-between" style={{ gap: '6px' }}>
                        <span
                          className="ir-meta"
                          style={{ fontSize: '12px', fontWeight: 600 }}
                        >
                          {slot.rol}
                        </span>
                        <span
                          className={`ir-badge ${meta.cls}`}
                          style={{ fontSize: '11px', padding: '2px 8px' }}
                        >
                          {meta.label}
                        </span>
                      </div>
                      <strong
                        className="font-display"
                        style={{ fontSize: '20px' }}
                      >
                        {slot.perfume}
                      </strong>
                      {slot.nota && (
                        <p className="ir-meta" style={{ fontSize: '12.5px' }}>
                          {slot.nota}
                        </p>
                      )}
                    </>
                  );

                  return linked ? (
                    <Link
                      key={slot.rol}
                      href={`/ficha/${encodeURIComponent(linked.fragrance.id)}?from=%2Fdeseos`}
                      prefetch={false}
                      className="ir-card ir-card-interactive ir-stack-2"
                      style={{ padding: '14px' }}
                    >
                      {content}
                    </Link>
                  ) : (
                    <article
                      key={slot.rol}
                      className="ir-card ir-stack-2"
                      style={{ padding: '14px' }}
                    >
                      {content}
                    </article>
                  );
                })}
              </div>
            </section>
          )}

          {thresholds.length > 0 && (
            <details className="ir-disclosure">
              <summary>
                <span>
                  Umbrales de rendimiento objetivo · Ponderación 30/20/20/15/10/5
                </span>
                <CaretDown size={16} weight="bold" color="var(--secondary)" />
              </summary>
              <div className="ir-disclosure-body" style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--rule)' }}>
                      <th
                        style={{
                          textAlign: 'left',
                          padding: '8px 10px',
                          fontSize: '12.5px',
                          color: 'var(--secondary)',
                        }}
                      >
                        Variable
                      </th>
                      <th
                        style={{
                          textAlign: 'left',
                          padding: '8px 10px',
                          fontSize: '12.5px',
                          color: 'var(--secondary)',
                        }}
                      >
                        Aceptable
                      </th>
                      <th
                        style={{
                          textAlign: 'left',
                          padding: '8px 10px',
                          fontSize: '12.5px',
                          color: 'var(--accent)',
                        }}
                      >
                        Excelente
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {thresholds.map((t) => (
                      <tr
                        key={t.variable}
                        style={{ borderBottom: '1px solid var(--rule)' }}
                      >
                        <td
                          style={{
                            padding: '9px 10px',
                            fontWeight: 600,
                            fontSize: '13.5px',
                          }}
                        >
                          {t.variable}
                        </td>
                        <td
                          style={{
                            padding: '9px 10px',
                            fontSize: '13.5px',
                            color: 'var(--secondary)',
                          }}
                        >
                          {t.aceptable}
                        </td>
                        <td style={{ padding: '9px 10px', fontSize: '13.5px' }}>
                          {t.excelente}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          )}
        </div>
      )}

      {/* ====================================================================
          PESTAÑA 3 · EN TIENDA (MODO PERFUMERÍA 1 MANO)
         ==================================================================== */}
      {activeTab === 'perfumeria' && (
        <PerfumeryQuickList
          summaries={summaries}
          anchorOwnedId={anchorForCompare}
        />
      )}

      {/* ====================================================================
          PESTAÑA 4 · GUÍA DE REGALO (COMPARTIBLE, SIN NOTAS PRIVADAS)
         ==================================================================== */}
      {activeTab === 'regalo' && (
        <div className="ir-stack-6 ir-animate-in">
          <section className="ir-plinth ir-stack-4">
            <span className="imprint">Para compartir con criterio</span>
            <h2 className="ir-display-md">
              Guía de regalo sin notas privadas
            </h2>
            <p
              style={{
                color: 'var(--secondary)',
                maxWidth: '64ch',
                fontSize: '15px',
              }}
            >
              Comparte una ficha HTML autónoma o un prompt para IA con tus
              opciones priorizadas y la lista de frascos que ya tienes, evitando
              duplicados y acordes que no disfrutas.
            </p>
            <div className="ir-row">
              <button
                type="button"
                className="ir-btn ir-btn-primary"
                onClick={handleDownloadHtml}
              >
                <DownloadSimple size={18} weight="duotone" aria-hidden="true" />
                Descargar guía HTML ({publicProjection.length})
              </button>
              <button
                type="button"
                className="ir-btn ir-btn-botanical"
                onClick={handleCopyGiftPrompt}
              >
                <Copy size={18} weight="duotone" aria-hidden="true" />
                {promptCopied
                  ? 'Prompt copiado'
                  : 'Copiar prompt para regalar (IA)'}
              </button>
            </div>
          </section>

          <section className="ir-grid-12">
            {prefs && prefs.evitar.length > 0 && (
              <div className="col-5 ir-card ir-stack-3">
                <span className="ir-eyebrow" style={{ color: 'var(--danger)' }}>
                  <Prohibit size={16} weight="duotone" /> Acordes a evitar
                </span>
                <h3 className="ir-display-md">Mejor evitar</h3>
                <div className="ir-row" style={{ gap: '8px' }}>
                  {prefs.evitar.map((ev) => (
                    <span
                      key={ev}
                      className="ir-badge"
                      style={{
                        borderColor: 'rgba(210, 48, 68, 0.35)',
                        color: 'var(--danger)',
                        fontSize: '12.5px',
                      }}
                    >
                      {ev}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div
              className={`${prefs && prefs.evitar.length > 0 ? 'col-7' : 'col-12'} ir-card ir-stack-3`}
            >
              <span className="ir-eyebrow">
                <CheckCircle size={16} weight="duotone" /> No duplicar
              </span>
              <h3 className="ir-display-md">
                Ya están en mi colección ({ownedFragrances.length})
              </h3>
              <div className="ir-row" style={{ gap: '8px' }}>
                {ownedFragrances.map((s) => (
                  <span key={s.fragrance.id} className="ir-badge">
                    {s.fragrance.nombre}
                  </span>
                ))}
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
