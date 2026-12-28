'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowsLeftRight,
  CheckCircle,
  Compass,
  Copy,
  DownloadSimple,
  Gift,
  Prohibit,
  Sparkle,
  WarningCircle,
} from '@phosphor-icons/react';
import { useLab } from '../../context/LabContext';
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

export default function ProximosPerfumesPage() {
  const { hydrated, summaries, snapshot } = useLab();
  const [selectedType, setSelectedType] = useState<TipoPerfumeId | 'todos'>(
    'todos'
  );
  const [feedback, setFeedback] = useState<string | null>(null);
  const [promptCopied, setPromptCopied] = useState(false);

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

  const immediateEvaluation = useMemo(
    () => summaries.filter((s) => s.fragrance.compraPorConfirmar),
    [summaries]
  );

  // Candidatos de territorio nuevo (interés por probar + sugerencias con foco amaderado/verde/té)
  const explorationFrontier = useMemo(() => {
    const explicitInterest = summaries.filter(
      (s) => s.fragrance.estadoOrigen === 'interes_probar'
    );
    const greenCandidates = summaries.filter(
      (s) =>
        s.fragrance.esSugerenciaAsistente &&
        s.tipos.includes('amaderado_verde')
    );
    const seen = new Set<string>();
    return [...explicitInterest, ...greenCandidates].filter((s) => {
      if (seen.has(s.fragrance.id)) return false;
      seen.add(s.fragrance.id);
      return true;
    });
  }, [summaries]);

  if (!hydrated) {
    return <p className="ir-meta">Cargando tus próximos perfumes...</p>;
  }

  const prefs = snapshot.meta.preferenciasEstructuradas ?? null;
  const architecture = snapshot.meta.arquitecturaColeccion ?? [];

  const filteredUpcoming = publicProjection.filter((item) => {
    if (selectedType === 'todos') return true;
    const sum = summaryByName.get(item.nombre);
    return sum ? sum.tipos.includes(selectedType) : false;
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
      'Prompt para elegir regalo con IA copiado (solo preferencias generales, tu colección para no duplicar y opciones autorizadas).'
    );
  };

  const anchorForCompare = ownedFragrances[0]?.fragrance.id ?? '';

  return (
    <div className="ir-stack-8">
      {/* Cabecera: Próximos Perfumes (ruta personal + lista segura si alguien quiere regalar) */}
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

        <h1 className="ir-display-xl">Próximos Perfumes</h1>

        <p
          style={{
            color: 'var(--secondary)',
            maxWidth: '68ch',
            fontSize: '16.5px',
          }}
        >
          Tu selección curada de próximas compras y pruebas prioritarias para
          hacer crecer tu colección con intención — y lista segura si alguien
          quiere elegir un regalo sin repetir lo que ya tienes.
        </p>

        {prefs?.presupuesto && (
          <p className="ir-meta" style={{ fontSize: '14px' }}>
            <strong style={{ color: 'var(--ink)' }}>Criterio personal:</strong>{' '}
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

      {/* 0. Arquitectura recomendada de tu colección (6 roles) */}
      {architecture.length > 0 && (
        <section className="ir-card ir-stack-4 ir-animate-in ir-delay-1">
          <div>
            <span className="ir-eyebrow">Estrategia sin duplicados</span>
            <h2 className="ir-display-lg">
              Arquitectura recomendada de tu colección
            </h2>
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
              gap: '14px',
            }}
          >
            {architecture.map((slot) => {
              const linked = slot.fraganciaIdExterno
                ? summaryByExternalId.get(slot.fraganciaIdExterno)
                : undefined;
              const statusMeta =
                slot.estado === 'en_coleccion'
                  ? { label: 'En colección', cls: 'ir-badge-owned', aura: 'ir-aura-fresh' }
                  : slot.estado === 'prioridad_compra'
                    ? { label: 'Prioridad de compra', cls: 'ir-badge-gold', aura: 'ir-aura-amber' }
                    : slot.estado === 'por_decidir'
                      ? { label: 'Pendiente de decidir', cls: 'ir-badge-tested', aura: 'ir-aura-prism' }
                      : { label: 'Postergado', cls: '', aura: 'ir-aura-wood' };

              const inner = (
                <>
                  <div className={`ir-aura-ribbon ${statusMeta.aura}`} />
                  <div className="ir-row-between" style={{ gap: '8px' }}>
                    <span className="ir-eyebrow">{slot.rol}</span>
                    <span className={`ir-badge ${statusMeta.cls}`}>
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

      {/* 1. En evaluación inmediata / Compra anunciada */}
      {immediateEvaluation.length > 0 && (
        <section className="ir-stack-4 ir-animate-in ir-delay-1">
          <div>
            <span className="ir-eyebrow">
              <WarningCircle size={16} weight="duotone" /> Prioridad inmediata ·
              Por confirmar
            </span>
            <h2 className="ir-display-lg">En evaluación directa de compra</h2>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))',
              gap: '20px',
            }}
          >
            {immediateEvaluation.map((item) => (
              <article
                key={item.fragrance.id}
                className="ir-card ir-stack-3"
                style={{ borderColor: 'rgba(232, 155, 40, 0.5)' }}
              >
                <div className="ir-aura-ribbon ir-aura-amber" />
                <div className="ir-row-between">
                  <span className="ir-badge ir-badge-warn">
                    Compra anunciada · consultar antes de regalar
                  </span>
                </div>
                <div>
                  {item.fragrance.marca && (
                    <p className="ir-meta">{item.fragrance.marca}</p>
                  )}
                  <h3 className="ir-display-md">{item.fragrance.nombre}</h3>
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
                          {td.label}
                        </span>
                      );
                    })}
                  </div>
                )}
                {item.fragrance.experienciaOriginal && (
                  <p className="ir-meta">
                    “{item.fragrance.experienciaOriginal}”
                  </p>
                )}
                <div className="ir-row">
                  <Link
                    href={`/ficha/${encodeURIComponent(item.fragrance.id)}`}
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
                      Comparar con mi colección
                    </Link>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* 2. Próximos en la mira (con afinidad demostrada y filtro por tipo) */}
      <section className="ir-stack-4 ir-animate-in ir-delay-1">
        <div className="ir-row-between">
          <div>
            <span className="ir-eyebrow">Afinidad demostrada</span>
            <h2 className="ir-display-lg">
              En la mira ({filteredUpcoming.length})
            </h2>
          </div>

          <div
            className="ir-row"
            style={{ gap: '8px' }}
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
              Todos ({publicProjection.length})
            </button>
            {PERFUME_TYPES.map((t) => {
              const cnt = publicProjection.filter((it) =>
                summaryByName.get(it.nombre)?.tipos.includes(t.id)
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

        {filteredUpcoming.length === 0 ? (
          <div className="ir-card">
            <p className="ir-meta">
              No hay próximos perfumes en este tipo específico; revisa el
              territorio de exploración abajo.
            </p>
          </div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))',
              gap: '20px',
            }}
          >
            {filteredUpcoming.map((item, idx) => {
              const linkedSum = summaryByName.get(item.nombre);
              const primaryType = linkedSum?.tipos[0]
                ? getPerfumeTypeDef(linkedSum.tipos[0])
                : null;

              return (
                <article
                  key={item.idPublico}
                  className="ir-card ir-card-interactive ir-stack-3"
                >
                  <div
                    className={`ir-aura-ribbon ${primaryType?.auraClass ?? 'ir-aura-prism'}`}
                  />
                  <div className="ir-row-between">
                    <span className="ir-meta tabular">
                      {String(idx + 1).padStart(2, '0')}
                      {typeof linkedSum?.fragrance.afinidadEstimada === 'number'
                        ? ` · Afinidad ${formatScore10(linkedSum.fragrance.afinidadEstimada)}`
                        : ''}
                    </span>
                    <span
                      className={`ir-badge ${item.prioridadPublica === 'Alta' ? 'ir-badge-owned' : 'ir-badge-gold'}`}
                    >
                      Prioridad {item.prioridadPublica}
                    </span>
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

                  <p style={{ fontSize: '14px', color: 'var(--ink)' }}>
                    <span className="ir-meta">Formato sugerido: </span>
                    {item.formatoSolicitado ??
                      'Consultar concentración y tamaño exacto'}
                  </p>

                  {typeof linkedSum?.fragrance.perfilReferencia
                    ?.duracionComunitaria === 'number' &&
                    typeof linkedSum?.fragrance.perfilReferencia
                      ?.estelaComunitaria === 'number' && (
                      <p className="ir-meta tabular" style={{ fontSize: '13px' }}>
                        Parfumo: Duración{' '}
                        <strong>
                          {formatScore10(
                            linkedSum.fragrance.perfilReferencia
                              .duracionComunitaria
                          )}
                        </strong>{' '}
                        · Estela{' '}
                        <strong>
                          {formatScore10(
                            linkedSum.fragrance.perfilReferencia.estelaComunitaria
                          )}
                        </strong>
                      </p>
                    )}

                  {item.comentarioParaInvitado && (
                    <p
                      style={{
                        fontSize: '14.5px',
                        color: 'var(--isreal-sage)',
                        paddingTop: '10px',
                        borderTop: '1px solid var(--rule)',
                      }}
                    >
                      {item.comentarioParaInvitado}
                    </p>
                  )}

                  {linkedSum && (
                    <div
                      className="ir-row-between"
                      style={{ marginTop: 'auto', paddingTop: '8px' }}
                    >
                      <Link
                        href={`/ficha/${encodeURIComponent(linkedSum.fragrance.id)}`}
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

      {/* 3. Próxima frontera: Territorio por descubrir en decants */}
      <section className="ir-card ir-stack-4 ir-animate-in ir-delay-2">
        <div className="ir-row-between">
          <div>
            <span className="ir-eyebrow">
              <Compass size={16} weight="duotone" /> Próxima frontera (probar en
              muestras / decants)
            </span>
            <h2 className="ir-display-md">
              Territorio que falta en tu colección
            </h2>
          </div>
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

        {explorationFrontier.length > 0 && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))',
              gap: '14px',
            }}
          >
            {explorationFrontier.map((cand) => (
              <Link
                key={cand.fragrance.id}
                href={`/ficha/${encodeURIComponent(cand.fragrance.id)}`}
                className="ir-card ir-card-interactive ir-stack-2"
                style={{ padding: '16px' }}
              >
                <div className="ir-aura-ribbon ir-aura-wood" />
                <span className="ir-meta" style={{ fontSize: '12px' }}>
                  {cand.fragrance.estadoOrigen === 'interes_probar'
                    ? 'Interés propio por probar'
                    : 'Candidato verde / madera en archivo'}
                </span>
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
                      color: 'var(--danger)',
                      paddingTop: '6px',
                      borderTop: '1px solid var(--rule)',
                    }}
                  >
                    ⚠ {cand.fragrance.advertenciaExploracion}
                  </p>
                )}
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* 4. Referencia rápida para regalar (Evitar + Ya tengo para no duplicar) */}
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
            <Gift size={14} weight="duotone" style={{ verticalAlign: 'middle' }} />{' '}
            Nota para invitados: si tienes duda sobre un frasco completo, un
            decant o set de muestras del territorio de exploración siempre es un
            gran acierto.
          </p>
        </div>
      </section>
    </div>
  );
}
