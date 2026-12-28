'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle,
  Copy,
  DownloadSimple,
  Gift,
  Prohibit,
  ShieldCheck,
  Sparkle,
  WarningCircle,
} from '@phosphor-icons/react';
import { useLab } from '../../context/LabContext';
import {
  buildPublicGiftProjection,
  renderShareableGiftPrompt,
  renderStandaloneGiftGuideHtml,
} from '../../domain/gifts';

export default function GuiaRegalosPage() {
  const { hydrated, snapshot } = useLab();
  const [feedback, setFeedback] = useState<string | null>(null);
  const [promptCopied, setPromptCopied] = useState(false);

  const publicProjection = useMemo(
    () => buildPublicGiftProjection(snapshot.wishes, snapshot.fragrances),
    [snapshot.wishes, snapshot.fragrances]
  );

  const ownedFragrances = useMemo(
    () =>
      snapshot.fragrances.filter(
        (f) => !f.descartado && f.propiedad === 'confirmada'
      ),
    [snapshot.fragrances]
  );

  const pendingPurchaseFragrances = useMemo(
    () =>
      snapshot.fragrances.filter(
        (f) => !f.descartado && f.compraPorConfirmar
      ),
    [snapshot.fragrances]
  );

  const fragByName = useMemo(
    () => new Map(snapshot.fragrances.map((f) => [f.nombre.trim(), f])),
    [snapshot.fragrances]
  );

  if (!hydrated) {
    return <p className="ir-meta">Preparando guía de regalos...</p>;
  }

  const prefs = snapshot.meta.preferenciasEstructuradas ?? null;
  const ownerTitle = snapshot.meta.nombrePropietario
    ? `¿Qué perfume regalarle a ${snapshot.meta.nombrePropietario.split(' ')[0]}?`
    : 'Guía rápida para regalarme un perfume';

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
    a.download = 'guia-regalos-isreal-parfum.html';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setFeedback(
      `Guía HTML autónoma descargada (${publicProjection.length} opciones confirmadas, cero notas privadas).`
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
      'Prompt para elegir regalo con IA copiado al portapapeles (sin apuntes privados ni datos de terceros).'
    );
  };

  return (
    <div className="ir-stack-8">
      {/* Cabecera Boutique orientada directamente a quien quiere hacer un regalo */}
      <header className="ir-plinth ir-stack-4 ir-animate-in">
        <div className="ir-row-between">
          <span className="ir-eyebrow">
            <Gift size={16} weight="duotone" aria-hidden="true" />
            IsReal Parfum · Guía curada para invitados
          </span>
          {snapshot.meta.fechaCorteOrigen && (
            <span className="ir-badge tabular">
              Actualizada al {snapshot.meta.fechaCorteOrigen}
            </span>
          )}
        </div>

        <h1 className="ir-display-xl">{ownerTitle}</h1>

        <p
          style={{
            color: 'var(--secondary)',
            maxWidth: '68ch',
            fontSize: '16.5px',
          }}
        >
          Esta selección reúne únicamente opciones con afinidad demostrada para
          elegir con tranquilidad en menos de un minuto, junto con los frascos
          que ya están en colección para evitar duplicados.
        </p>

        <div className="ir-row">
          <button
            type="button"
            className="ir-btn ir-btn-primary"
            onClick={handleDownloadHtml}
          >
            <DownloadSimple size={19} weight="duotone" aria-hidden="true" />
            Descargar guía HTML compartible
          </button>
          <button
            type="button"
            className="ir-btn ir-btn-botanical"
            onClick={handleCopyGiftPrompt}
          >
            <Copy size={19} weight="duotone" aria-hidden="true" />
            {promptCopied
              ? 'Prompt de regalo copiado'
              : 'Copiar prompt para elegir con IA'}
          </button>
        </div>

        {feedback && (
          <div className="ir-alert ir-alert-success" role="status">
            {feedback}
          </div>
        )}
      </header>

      {/* 1. Opciones con afinidad demostrada */}
      <section className="ir-stack-4 ir-animate-in ir-delay-1">
        <div className="ir-row-between">
          <div>
            <span className="ir-eyebrow">Acierto seguro</span>
            <h2 className="ir-display-lg">
              Opciones recomendadas ({publicProjection.length})
            </h2>
          </div>
          <span className="ir-badge ir-badge-owned">
            <ShieldCheck size={16} weight="duotone" /> Sin notas privadas
          </span>
        </div>

        {publicProjection.length === 0 ? (
          <div className="ir-card">
            <p className="ir-meta">
              Aún no hay opciones individuales publicadas; revisa abajo el
              territorio de exploración para regalar un set de muestras o
              decants.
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
            {publicProjection.map((item, idx) => {
              const linkedFrag = fragByName.get(item.nombre);
              const aura =
                item.prioridadPublica === 'Alta'
                  ? 'ir-aura-fresh'
                  : item.prioridadPublica === 'Media'
                    ? 'ir-aura-prism'
                    : 'ir-aura-amber';

              return (
                <article
                  key={item.idPublico}
                  className="ir-card ir-card-interactive ir-stack-3"
                >
                  <div className={`ir-aura-ribbon ${aura}`} />
                  <div className="ir-row-between">
                    <span className="ir-meta tabular">
                      {String(idx + 1).padStart(2, '0')}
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

                  <p style={{ fontSize: '14px', color: 'var(--ink)' }}>
                    <span className="ir-meta">Formato sugerido: </span>
                    {item.formatoSolicitado ??
                      'Consultar concentración y tamaño exacto'}
                  </p>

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

                  {linkedFrag && (
                    <div style={{ marginTop: 'auto', paddingTop: '6px' }}>
                      <Link
                        href={`/ficha/${encodeURIComponent(linkedFrag.id)}`}
                        style={{
                          fontSize: '13.5px',
                          fontWeight: 600,
                          color: 'var(--accent)',
                        }}
                      >
                        Ver perfil olfativo y pirámide →
                      </Link>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* 2. Sorprender con criterio (Decants) + Qué evitar siempre */}
      <section className="ir-grid-12 ir-animate-in ir-delay-2">
        {prefs && prefs.exploracion.length > 0 && (
          <div className="col-6 ir-card ir-stack-4">
            <span className="ir-eyebrow">
              <Sparkle size={16} weight="duotone" /> Si quieres sorprender
            </span>
            <h2 className="ir-display-md">
              Set de muestras o decants en territorio nuevo
            </h2>
            <p className="ir-meta">
              Para perfiles que todavía está descubriendo, un set de decants de
              tiendas confiables es mucho mejor que comprar un frasco grande a
              ciegas:
            </p>
            <div className="ir-row" style={{ gap: '8px' }}>
              {prefs.exploracion.map((ex) => (
                <span key={ex} className="ir-badge ir-badge-gold">
                  {ex}
                </span>
              ))}
            </div>
          </div>
        )}

        {prefs && prefs.evitar.length > 0 && (
          <div className="col-6 ir-card ir-stack-4">
            <span className="ir-eyebrow" style={{ color: 'var(--danger)' }}>
              <Prohibit size={16} weight="duotone" /> Regla de seguridad
            </span>
            <h2 className="ir-display-md">Qué evitar al elegir</h2>
            <p className="ir-meta">
              El dulzor equilibrado sí le gusta; lo que conviene evitar como
              regalo a ciegas son estos acordes dominantes:
            </p>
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
      </section>

      {/* 3. Ya está en colección (No duplicar) + Compras en evaluación */}
      <section className="ir-card ir-stack-4">
        <div className="ir-row-between">
          <div>
            <span className="ir-eyebrow">
              <CheckCircle size={16} weight="duotone" /> Para evitar duplicados
            </span>
            <h2 className="ir-display-md">
              Ya confirmados en mi colección ({ownedFragrances.length})
            </h2>
          </div>
        </div>

        <div className="ir-row" style={{ gap: '8px' }}>
          {ownedFragrances.map((f) => (
            <span key={f.id} className="ir-badge">
              {f.nombre}
            </span>
          ))}
        </div>

        {pendingPurchaseFragrances.length > 0 && (
          <div
            className="ir-alert ir-stack-2"
            style={{
              background: 'var(--input-bg)',
              borderColor: 'rgba(232, 155, 40, 0.45)',
            }}
          >
            <p
              className="ir-row"
              style={{ gap: '8px', fontWeight: 600, color: 'var(--ink)' }}
            >
              <WarningCircle
                size={18}
                weight="duotone"
                color="var(--electric-3)"
              />
              Consultar antes de regalar (compra anunciada sin confirmar):
            </p>
            <div className="ir-row" style={{ gap: '8px' }}>
              {pendingPurchaseFragrances.map((f) => (
                <span key={f.id} className="ir-badge ir-badge-warn">
                  {f.nombre}
                </span>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
