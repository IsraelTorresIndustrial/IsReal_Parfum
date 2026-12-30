'use client';

import React, { useMemo, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import {
  ArrowsLeftRight,
  CheckCircle,
  Compass,
  Copy,
  DownloadSimple,
  Gift,
  ListBullets,
  Prohibit,
  Sparkle,
  SquaresFour,
  Target,
} from '@phosphor-icons/react';
import { useLab } from '../../context/LabContext';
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
  const [manualView, setManualView] = useState<'lista' | 'completa' | null>(
    null
  );
  const [selectedType, setSelectedType] = useState<TipoPerfumeId | 'todos'>(
    'todos'
  );
  const [feedback, setFeedback] = useState<string | null>(null);
  const [promptCopied, setPromptCopied] = useState(false);

  const activeView: 'lista' | 'completa' =
    manualView ?? (isMobile ? 'lista' : 'completa');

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
    () => summaries.filter((s) => s.isOwnedByMe),
    [summaries]
  );

  // Prioridades inmediatas reales en evaluación directa (ej. prioridad === 'inmediata' o compraPorConfirmar)
  const immediateEvaluation = useMemo(() => {
    return summaries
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
  }, [summaries]);

  const immediateIds = useMemo(
    () => new Set(immediateEvaluation.map((s) => s.fragrance.id)),
    [immediateEvaluation]
  );

  // Resto de próximos en la mira (sin duplicar los ya mostrados arriba en Evaluación Directa)
  const secondaryWishlist = useMemo(() => {
    return publicProjection.filter((item) => {
      const sum = summaryByName.get(item.nombre);
      return !sum || !immediateIds.has(sum.fragrance.id);
    });
  }, [publicProjection, summaryByName, immediateIds]);

  // Otros probados con afinidad muy alta (8,5+/10) que son candidatos reales (excluyendo solo-referencias, prioridad baja y evitar)
  const otherTopTested = useMemo(() => {
    const listedNames = new Set([
      ...immediateEvaluation.map((s) => s.fragrance.nombre.trim()),
      ...secondaryWishlist.map((w) => w.nombre.trim()),
    ]);
    const excludedPriorities = new Set(['referencia', 'baja', 'evitar']);
    return summaries
      .filter(
        (s) =>
          !s.isOwnedByMe &&
          !s.fragrance.esSugerenciaAsistente &&
          !listedNames.has(s.fragrance.nombre.trim()) &&
          !excludedPriorities.has(
            (s.fragrance.prioridadOrigen ?? '').toLowerCase()
          ) &&
          (s.fragrance.afinidadEstimada ?? 0) >= 8.5
      )
      .sort(
        (a, b) =>
          (b.fragrance.afinidadEstimada ?? 0) -
          (a.fragrance.afinidadEstimada ?? 0)
      );
  }, [summaries, immediateEvaluation, secondaryWishlist]);

  // Próxima frontera: candidatos amaderados/bosque para probar en decant (excluyendo solo-referencias)
  const explorationFrontier = useMemo(() => {
    const excludedPriorities = new Set(['referencia', 'evitar']);
    return summaries.filter(
      (s) =>
        !s.isOwnedByMe &&
        s.fragrance.estadoOrigen === 'interes_probar' &&
        !excludedPriorities.has(
          (s.fragrance.prioridadOrigen ?? '').toLowerCase()
        )
    );
  }, [summaries]);

  if (!hydrated) {
    return <p className="ir-meta">Cargando tus próximos perfumes...</p>;
  }

  const prefs = snapshot.meta.preferenciasEstructuradas ?? null;
  const architecture = snapshot.meta.arquitecturaColeccion ?? [];
  const familyProjects = snapshot.meta.proyectosColeccion ?? [];
  const thresholds = snapshot.meta.umbralesRendimiento ?? [];

  const combinedInSight = [
    ...secondaryWishlist.map((w) => ({
      id: w.idPublico,
      summary: summaryByName.get(w.nombre) ?? null,
      nombre: w.nombre,
      marca: w.marca,
      prioridadLabel: `Wishlist · ${w.prioridadPublica}`,
      formato: w.formatoSolicitado,
      comentario: w.comentarioParaInvitado,
    })),
    ...otherTopTested.map((s) => ({
      id: s.fragrance.id,
      summary: s,
      nombre: s.fragrance.nombre,
      marca: s.fragrance.marca,
      prioridadLabel: 'Probado · Alta afinidad',
      formato: s.fragrance.concentracion,
      comentario:
        s.fragrance.experienciaOriginal ?? s.fragrance.notasOriginales ?? '',
    })),
  ];

  const filteredInSight = combinedInSight.filter((item) => {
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
      `Guía HTML compartible descargada (${publicProjection.length} opciones confirmadas, cero notas privadas).`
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
      'Prompt para elegir regalo con IA copiado (solo tus 3 territorios, colección actual para no duplicar y opciones autorizadas).'
    );
  };

  const anchorForCompare = ownedFragrances[0]?.fragrance.id ?? '';

  return (
    <div className={activeView === 'lista' ? 'ir-stack-4' : 'ir-stack-8'}>
      {/* Cabecera: ultra-compacta en Lista perfumería para mostrar 4–5 perfumes al tiro en celular */}
      {activeView === 'lista' ? (
        <header className="ir-row-between ir-animate-in" style={{ gap: '10px' }}>
          <h1 className="ir-display-lg">Próximos Perfumes</h1>
          <div
            className="ir-segmented"
            role="group"
            aria-label="Modo de visualización"
          >
            <button
              type="button"
              className="ir-segmented-btn"
              aria-pressed={true}
              onClick={() => setManualView('lista')}
            >
              <ListBullets size={16} weight="bold" aria-hidden="true" />
              Lista perfumería
            </button>
            <button
              type="button"
              className="ir-segmented-btn"
              aria-pressed={false}
              onClick={() => setManualView('completa')}
            >
              <SquaresFour size={16} weight="duotone" aria-hidden="true" />
              Vista completa
            </button>
          </div>
        </header>
      ) : (
        <header className="ir-plinth ir-stack-4 ir-animate-in">
          <div className="ir-row-between">
            <span className="ir-eyebrow">
              <Sparkle size={16} weight="duotone" aria-hidden="true" />
              IsReal Parfum · Hoja de ruta olfativa
            </span>
            {snapshot.meta.fechaCorteOrigen && (
              <span className="ir-badge tabular">
                Actualizado al {snapshot.meta.fechaCorteOrigen}
              </span>
            )}
          </div>

          <div className="ir-row-between" style={{ gap: '12px' }}>
            <h1 className="ir-display-xl">Próximos Perfumes</h1>
            <div
              className="ir-segmented"
              role="group"
              aria-label="Modo de visualización"
            >
              <button
                type="button"
                className="ir-segmented-btn"
                aria-pressed={false}
                onClick={() => setManualView('lista')}
              >
                <ListBullets size={17} weight="bold" aria-hidden="true" />
                Lista perfumería
              </button>
              <button
                type="button"
                className="ir-segmented-btn"
                aria-pressed={true}
                onClick={() => setManualView('completa')}
              >
                <SquaresFour size={17} weight="duotone" aria-hidden="true" />
                Vista completa
              </button>
            </div>
          </div>

          <p
            style={{
              color: 'var(--secondary)',
              maxWidth: '68ch',
              fontSize: '16px',
            }}
          >
            Tus prioridades reales de compra, los roles que faltan por completar
            en tu colección y las muestras pendientes para explorar con criterio
            — con acceso rápido para compartir si alguien quiere regalarte sin
            duplicar.
          </p>

          {prefs?.presupuesto && (
            <p className="ir-meta" style={{ fontSize: '13.5px' }}>
              <strong style={{ color: 'var(--ink)' }}>
                Criterio personal:
              </strong>{' '}
              {prefs.presupuesto}
            </p>
          )}

          <div className="ir-row">
            <button
              type="button"
              className="ir-btn ir-btn-primary"
              onClick={handleDownloadHtml}
            >
              <DownloadSimple size={19} weight="duotone" aria-hidden="true" />
              Compartir como guía de regalo (HTML)
            </button>
            <button
              type="button"
              className="ir-btn ir-btn-botanical"
              onClick={handleCopyGiftPrompt}
            >
              <Copy size={19} weight="duotone" aria-hidden="true" />
              {promptCopied
                ? 'Prompt de regalo copiado'
                : 'Copiar prompt para regalar (IA)'}
            </button>
          </div>

          {feedback && (
            <div className="ir-alert ir-alert-success" role="status">
              {feedback}
            </div>
          )}
        </header>
      )}

      {activeView === 'lista' ? (
        <PerfumeryQuickList
          summaries={summaries}
          anchorOwnedId={anchorForCompare}
        />
      ) : (
        <>

      {/* 1. En evaluación directa de compra (TUS prioridades reales inmediatas) */}
      {immediateEvaluation.length > 0 && (
        <section className="ir-stack-4 ir-animate-in ir-delay-1">
          <div className="ir-row-between">
            <div>
              <span className="ir-eyebrow">
                <Target size={16} weight="duotone" /> Prioridades inmediatas ·
                Confirmar en piel
              </span>
              <h2 className="ir-display-lg">En evaluación directa de compra</h2>
            </div>
            <span className="ir-badge ir-badge-gold tabular">
              {immediateEvaluation.length}{' '}
              {immediateEvaluation.length === 1
                ? 'prioridad directa'
                : 'prioridades directas'}
            </span>
          </div>

          <div className="ir-grid-2">
            {immediateEvaluation.map((item, idx) => {
              const ref = item.fragrance.perfilReferencia;
              return (
                <article
                  key={item.fragrance.id}
                  className="ir-plinth ir-stack-4"
                  style={{ borderColor: 'var(--gold-border)' }}
                >
                  <div className="ir-row-between" style={{ gap: '8px' }}>
                    <span className="ir-badge ir-badge-owned tabular">
                      Prioridad #{idx + 1}
                      {typeof item.fragrance.afinidadEstimada === 'number'
                        ? ` · Afinidad ${formatScore10(item.fragrance.afinidadEstimada)}`
                        : ''}
                    </span>
                    {item.fragrance.concentracion && (
                      <span className="ir-meta" style={{ fontSize: '12.5px' }}>
                        {item.fragrance.concentracion}
                      </span>
                    )}
                  </div>

                  <div>
                    {item.fragrance.marca && (
                      <p className="ir-meta">{item.fragrance.marca}</p>
                    )}
                    <h3 className="ir-display-lg">{item.fragrance.nombre}</h3>
                    {item.fragrance.rolColeccion && (
                      <p
                        style={{
                          fontSize: '13.5px',
                          color: 'var(--isreal-sage)',
                          fontWeight: 600,
                          marginTop: '4px',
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

                  {item.fragrance.experienciaOriginal && (
                    <blockquote
                      className="ir-observation-quote"
                      style={{ fontSize: '15px', padding: '12px 16px' }}
                    >
                      “{item.fragrance.experienciaOriginal}”
                    </blockquote>
                  )}

                  {/* Barras compactas de rendimiento Parfumo */}
                  {typeof ref?.duracionComunitaria === 'number' &&
                    typeof ref?.estelaComunitaria === 'number' && (
                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                          gap: '12px',
                          padding: '12px 14px',
                          borderRadius: '12px',
                          background: 'var(--input-bg)',
                          border: '1px solid var(--rule)',
                        }}
                      >
                        <div>
                          <div
                            className="ir-row-between tabular"
                            style={{ fontSize: '12.5px', marginBottom: '4px' }}
                          >
                            <span className="ir-meta">Duración Parfumo</span>
                            <strong>{formatScore10(ref.duracionComunitaria)}</strong>
                          </div>
                          <div
                            style={{
                              height: '6px',
                              borderRadius: '999px',
                              background: 'var(--surface)',
                              overflow: 'hidden',
                            }}
                          >
                            <div
                              style={{
                                width: `${ref.duracionComunitaria * 10}%`,
                                height: '100%',
                                background: 'var(--electric-1)',
                              }}
                            />
                          </div>
                        </div>
                        <div>
                          <div
                            className="ir-row-between tabular"
                            style={{ fontSize: '12.5px', marginBottom: '4px' }}
                          >
                            <span className="ir-meta">Estela Parfumo</span>
                            <strong>{formatScore10(ref.estelaComunitaria)}</strong>
                          </div>
                          <div
                            style={{
                              height: '6px',
                              borderRadius: '999px',
                              background: 'var(--surface)',
                              overflow: 'hidden',
                            }}
                          >
                            <div
                              style={{
                                width: `${ref.estelaComunitaria * 10}%`,
                                height: '100%',
                                background: 'var(--electric-2)',
                              }}
                            />
                          </div>
                        </div>
                      </div>
                    )}

                  {item.fragrance.notasOriginales && (
                    <p className="ir-meta" style={{ fontSize: '13px' }}>
                      <strong style={{ color: 'var(--ink)' }}>Pendiente:</strong>{' '}
                      {item.fragrance.notasOriginales}
                    </p>
                  )}

                  <div className="ir-row" style={{ marginTop: 'auto' }}>
                    <Link
                      href={`/ficha/${encodeURIComponent(item.fragrance.id)}`}
                      prefetch={false}
                      className="ir-btn ir-btn-primary"
                    >
                      Ver radar y ficha
                    </Link>
                    {anchorForCompare && (
                      <Link
                        href={`/laboratorio?a=${encodeURIComponent(item.fragrance.id)}&b=${encodeURIComponent(anchorForCompare)}`}
                        className="ir-btn ir-btn-secondary"
                      >
                        <ArrowsLeftRight size={16} weight="duotone" />
                        Comparar
                      </Link>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* 2. Arquitectura recomendada de tu colección (6 roles) */}
      {architecture.length > 0 && (
        <section className="ir-card ir-stack-4 ir-animate-in ir-delay-1">
          <div>
            <span className="ir-eyebrow">Estrategia sin duplicados</span>
            <h2 className="ir-display-lg">
              Arquitectura recomendada de tu colección
            </h2>
          </div>
          <div className="ir-grid-cards-sm">
            {architecture.map((slot) => {
              const linked = slot.fraganciaIdExterno
                ? summaryByExternalId.get(slot.fraganciaIdExterno)
                : undefined;
              const statusMeta =
                slot.estado === 'en_coleccion'
                  ? { label: 'En colección', cls: 'ir-badge-owned', aura: 'ir-aura-fresh' }
                  : slot.estado === 'prioridad_compra'
                    ? { label: 'Prioridad', cls: 'ir-badge-gold', aura: 'ir-aura-amber' }
                    : slot.estado === 'por_decidir'
                      ? { label: 'Por decidir', cls: 'ir-badge-tested', aura: 'ir-aura-prism' }
                      : { label: 'Postergado', cls: '', aura: 'ir-aura-wood' };

              const inner = (
                <>
                  <div className={`ir-aura-ribbon ${statusMeta.aura}`} />
                  <div className="ir-row-between" style={{ gap: '6px' }}>
                    <span className="ir-eyebrow" style={{ fontSize: '11.5px' }}>
                      {slot.rol}
                    </span>
                    <span
                      className={`ir-badge ${statusMeta.cls}`}
                      style={{ fontSize: '11.5px', padding: '3px 8px' }}
                    >
                      {statusMeta.label}
                    </span>
                  </div>
                  <h3 className="font-display" style={{ fontSize: '21px' }}>
                    {slot.perfume}
                  </h3>
                  {slot.nota && (
                    <p className="ir-meta" style={{ fontSize: '13px' }}>
                      {slot.nota}
                    </p>
                  )}
                </>
              );

              return linked ? (
                <Link
                  key={slot.rol}
                  href={`/ficha/${encodeURIComponent(linked.fragrance.id)}`}
                  prefetch={false}
                  className="ir-card ir-card-interactive ir-stack-2"
                  style={{ padding: '16px' }}
                >
                  {inner}
                </Link>
              ) : (
                <article
                  key={slot.rol}
                  className="ir-card ir-stack-2"
                  style={{ padding: '16px' }}
                >
                  {inner}
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* 3. En la mira: Verano, expansión y probados de altísima afinidad */}
      <section className="ir-stack-4 ir-animate-in ir-delay-2">
        <div className="ir-row-between">
          <div>
            <span className="ir-eyebrow">
              Verano y favoritos probados (8,5+/10)
            </span>
            <h2 className="ir-display-lg">
              En la mira ({filteredInSight.length})
            </h2>
          </div>

          <div
            className="ir-scroll-strip"
            role="group"
            aria-label="Filtrar próximos por tipo de perfume"
          >
            <button
              type="button"
              className="ir-chip"
              style={{ minHeight: '36px', fontSize: '13px' }}
              aria-pressed={selectedType === 'todos'}
              onClick={() => setSelectedType('todos')}
            >
              Todos ({combinedInSight.length})
            </button>
            {PERFUME_TYPES.map((t) => {
              const cnt = combinedInSight.filter((it) =>
                it.summary?.tipos.includes(t.id)
              ).length;
              if (cnt === 0) return null;
              return (
                <button
                  key={t.id}
                  type="button"
                  className="ir-chip"
                  style={{ minHeight: '36px', fontSize: '13px' }}
                  aria-pressed={selectedType === t.id}
                  onClick={() => setSelectedType(t.id)}
                >
                  <span
                    aria-hidden="true"
                    style={{
                      width: '8px',
                      height: '8px',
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

        {filteredInSight.length === 0 ? (
          <div className="ir-card">
            <p className="ir-meta">
              No hay candidatos en este tipo específico; revisa los amaderados
              por explorar en decants abajo.
            </p>
          </div>
        ) : (
          <div className="ir-grid-cards">
            {filteredInSight.map((item) => {
              const linkedSum = item.summary;
              const primaryType = linkedSum?.tipos[0]
                ? getPerfumeTypeDef(linkedSum.tipos[0])
                : null;
              const ref = linkedSum?.fragrance.perfilReferencia;

              return (
                <article
                  key={item.id}
                  className="ir-card ir-card-interactive ir-stack-3"
                >
                  <div
                    className={`ir-aura-ribbon ${primaryType?.auraClass ?? 'ir-aura-prism'}`}
                  />
                  <div className="ir-row-between" style={{ gap: '8px' }}>
                    <span className="ir-badge ir-badge-gold">
                      {item.prioridadLabel}
                    </span>
                    {typeof linkedSum?.fragrance.afinidadEstimada === 'number' && (
                      <span
                        className="ir-badge ir-badge-owned tabular"
                        style={{ fontWeight: 700 }}
                      >
                        {formatScore10(linkedSum.fragrance.afinidadEstimada)}
                      </span>
                    )}
                  </div>

                  <div>
                    {item.marca && <p className="ir-meta">{item.marca}</p>}
                    <h3 className="ir-display-md">{item.nombre}</h3>
                  </div>

                  {linkedSum && linkedSum.tipos.length > 0 && (
                    <div className="ir-row" style={{ gap: '6px' }}>
                      {linkedSum.tipos.map((tid) => {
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
                            {td.shortLabel}
                          </span>
                        );
                      })}
                    </div>
                  )}

                  {typeof ref?.duracionComunitaria === 'number' &&
                    typeof ref?.estelaComunitaria === 'number' && (
                      <p className="ir-meta tabular" style={{ fontSize: '13px' }}>
                        Parfumo: Duración{' '}
                        <strong>{formatScore10(ref.duracionComunitaria)}</strong>{' '}
                        · Estela{' '}
                        <strong>{formatScore10(ref.estelaComunitaria)}</strong>
                      </p>
                    )}

                  {item.comentario && (
                    <p
                      style={{
                        fontSize: '14px',
                        color: 'var(--secondary)',
                        paddingTop: '10px',
                        borderTop: '1px solid var(--rule)',
                      }}
                    >
                      {item.comentario}
                    </p>
                  )}

                  {linkedSum && (
                    <div
                      className="ir-row-between"
                      style={{ marginTop: 'auto', paddingTop: '8px' }}
                    >
                      <Link
                        href={`/ficha/${encodeURIComponent(linkedSum.fragrance.id)}`}
                        prefetch={false}
                        style={{
                          fontSize: '13.5px',
                          fontWeight: 600,
                          color: 'var(--accent)',
                        }}
                      >
                        Ver radar y pirámide →
                      </Link>
                      {anchorForCompare && (
                        <Link
                          href={`/laboratorio?a=${encodeURIComponent(linkedSum.fragrance.id)}&b=${encodeURIComponent(anchorForCompare)}`}
                          className="ir-meta"
                          style={{ fontSize: '13px' }}
                        >
                          Comparar
                        </Link>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* 4. Próxima frontera: Amaderados y bosque para probar en decant (NO comprar a ciegas) */}
      {explorationFrontier.length > 0 && (
        <section className="ir-card ir-stack-4 ir-animate-in ir-delay-2">
          <div>
            <span className="ir-eyebrow">
              <Compass size={16} weight="duotone" /> Próxima frontera · Probar
              en muestra / decant (no comprar a ciegas)
            </span>
            <h2 className="ir-display-md">
              Candidatos amaderados y bosque por explorar (
              {explorationFrontier.length})
            </h2>
          </div>

          {prefs && prefs.exploracion.length > 0 && (
            <div className="ir-row" style={{ gap: '8px' }}>
              {prefs.exploracion.map((ex) => (
                <span key={ex} className="ir-badge ir-badge-gold">
                  {ex}
                </span>
              ))}
            </div>
          )}

          <div className="ir-grid-cards-sm">
            {explorationFrontier.map((cand) => (
              <Link
                key={cand.fragrance.id}
                href={`/ficha/${encodeURIComponent(cand.fragrance.id)}`}
                prefetch={false}
                className="ir-card ir-card-interactive ir-stack-2"
                style={{ padding: '16px' }}
              >
                <div className="ir-aura-ribbon ir-aura-wood" />
                {cand.fragrance.marca && (
                  <span className="ir-meta" style={{ fontSize: '12px' }}>
                    {cand.fragrance.marca}
                  </span>
                )}
                <h3 className="font-display" style={{ fontSize: '20px' }}>
                  {cand.fragrance.nombre}
                </h3>
                {cand.fragrance.perfilReferencia?.acordesPrincipales && (
                  <p className="ir-meta" style={{ fontSize: '12.5px' }}>
                    {cand.fragrance.perfilReferencia.acordesPrincipales
                      .slice(0, 4)
                      .join(' · ')}
                  </p>
                )}
                {cand.fragrance.advertenciaExploracion && (
                  <p
                    style={{
                      fontSize: '12.5px',
                      color: 'var(--warn-ink)',
                      background: 'var(--warn-bg)',
                      border: '1px solid var(--warn-border)',
                      borderRadius: '10px',
                      padding: '8px 10px',
                      marginTop: 'auto',
                    }}
                  >
                    ⚠ {cand.fragrance.advertenciaExploracion}
                  </p>
                )}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* 4b. Proyectos de colección por familia */}
      {familyProjects.length > 0 && (
        <section className="ir-card ir-stack-4 ir-animate-in ir-delay-2">
          <div>
            <span className="ir-eyebrow">
              Familias en seguimiento · Sin compras redundantes
            </span>
            <h2 className="ir-display-md">
              Proyectos de colección ({familyProjects.length} líneas)
            </h2>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 290px), 1fr))',
              gap: '14px',
            }}
          >
            {familyProjects.map((proj) => {
              const linkedItems = proj.fraganciaIdsExternos
                .map((extId) => summaryByExternalId.get(extId))
                .filter((s): s is NonNullable<typeof s> => Boolean(s));
              const ownedCount = linkedItems.filter((s) => s.isOwnedByMe).length;

              return (
                <article
                  key={proj.familia}
                  className="ir-stack-3"
                  style={{
                    padding: '16px',
                    borderRadius: '14px',
                    background: 'var(--input-bg)',
                    border: '1px solid var(--rule)',
                  }}
                >
                  <div className="ir-row-between" style={{ gap: '8px' }}>
                    <h3 className="font-display" style={{ fontSize: '21px' }}>
                      {proj.familia}
                    </h3>
                    <span className="ir-badge tabular" style={{ fontSize: '11.5px' }}>
                      {ownedCount > 0 ? `${ownedCount} propio · ` : ''}
                      {linkedItems.length} ref.
                    </span>
                  </div>
                  {proj.descripcion && (
                    <p style={{ fontSize: '13.5px', color: 'var(--secondary)' }}>
                      {proj.descripcion}
                    </p>
                  )}
                  {linkedItems.length > 0 && (
                    <div className="ir-row" style={{ gap: '6px' }}>
                      {linkedItems.map((it) => {
                        const badgeCls = it.isOwnedByMe
                          ? 'ir-badge-owned'
                          : it.fragrance.prioridadOrigen === 'inmediata' ||
                              it.fragrance.prioridadOrigen === 'alta'
                            ? 'ir-badge-gold'
                            : it.fragrance.prioridadOrigen === 'evitar'
                              ? ''
                              : 'ir-badge-tested';
                        return (
                          <Link
                            key={it.fragrance.id}
                            href={`/ficha/${encodeURIComponent(it.fragrance.id)}`}
                            prefetch={false}
                            className={`ir-badge ${badgeCls}`}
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
                        fontSize: '12.5px',
                        paddingTop: '8px',
                        borderTop: '1px solid var(--rule)',
                        marginTop: 'auto',
                      }}
                    >
                      <strong style={{ color: 'var(--ink)' }}>Estrategia:</strong>{' '}
                      {proj.estrategia}
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* 4c. Umbrales de rendimiento objetivo para evaluar futuras compras */}
      {thresholds.length > 0 && (
        <section className="ir-card ir-stack-3">
          <div>
            <span className="ir-eyebrow">
              Criterio objetivo de evaluación · 30/20/20/15/10/5
            </span>
            <h2 className="ir-display-md">Umbrales de rendimiento deseados</h2>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--rule)' }}>
                  <th
                    style={{
                      textAlign: 'left',
                      padding: '8px 12px',
                      fontSize: '12.5px',
                      color: 'var(--secondary)',
                    }}
                  >
                    Variable
                  </th>
                  <th
                    style={{
                      textAlign: 'left',
                      padding: '8px 12px',
                      fontSize: '12.5px',
                      color: 'var(--secondary)',
                    }}
                  >
                    Aceptable
                  </th>
                  <th
                    style={{
                      textAlign: 'left',
                      padding: '8px 12px',
                      fontSize: '12.5px',
                      color: 'var(--electric-1)',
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
                        padding: '9px 12px',
                        fontSize: '13.5px',
                        fontWeight: 600,
                      }}
                    >
                      {t.variable}
                    </td>
                    <td
                      style={{
                        padding: '9px 12px',
                        fontSize: '13.5px',
                        color: 'var(--secondary)',
                      }}
                    >
                      {t.aceptable}
                    </td>
                    <td
                      style={{
                        padding: '9px 12px',
                        fontSize: '13.5px',
                        color: 'var(--ink)',
                        fontWeight: 500,
                      }}
                    >
                      {t.excelente}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* 5. Referencia rápida si alguien quiere regalarte */}
      <section className="ir-grid-12">
        {prefs && prefs.evitar.length > 0 && (
          <div className="col-5 ir-card ir-stack-3">
            <span className="ir-eyebrow" style={{ color: 'var(--danger)' }}>
              <Prohibit size={16} weight="duotone" /> Acordes a evitar
            </span>
            <h2 className="ir-display-md">Qué evitar al elegir o regalar</h2>
            <div className="ir-row" style={{ gap: '8px' }}>
              {prefs.evitar.map((ev) => (
                <span
                  key={ev}
                  className="ir-badge"
                  style={{
                    borderColor: 'rgba(210, 48, 68, 0.35)',
                    color: 'var(--danger)',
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
            <CheckCircle size={16} weight="duotone" /> Para no duplicar si es
            regalo
          </span>
          <h2 className="ir-display-md">
            Ya están en mi colección ({ownedFragrances.length})
          </h2>
          <div className="ir-row" style={{ gap: '8px' }}>
            {ownedFragrances.map((s) => (
              <span key={s.fragrance.id} className="ir-badge">
                {s.fragrance.nombre}
              </span>
            ))}
          </div>
          <p className="ir-meta" style={{ fontSize: '13px' }}>
            <Gift
              size={14}
              weight="duotone"
              style={{ verticalAlign: 'middle' }}
            />{' '}
            Si tienes duda sobre concentración o stock, una muestra o decant de
            las prioridades o del territorio de bosque siempre es un gran
            acierto.
          </p>
        </div>
      </section>
        </>
      )}
    </div>
  );
}
