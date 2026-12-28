'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle,
  Copy,
  DownloadSimple,
  Eye,
  Gift,
  Plus,
  ShieldCheck,
  Trash,
  Warning,
} from '@phosphor-icons/react';
import { useLab } from '../../context/LabContext';
import {
  buildPublicGiftProjection,
  renderShareableGiftPrompt,
  renderStandaloneGiftGuideHtml,
} from '../../domain/gifts';
import type { IntencionDeseo, PrioridadDeseo, Wish } from '../../domain/types';

export default function DeseosPage() {
  const {
    hydrated,
    summaries,
    snapshot,
    upsertWish,
    markWishPurchased,
    removeWish,
  } = useLab();

  const [addPanelOpen, setAddPanelOpen] = useState(false);
  const [selectedFragId, setSelectedFragId] = useState('');
  const [intencion, setIntencion] = useState<IntencionDeseo>('recibir_regalo');
  const [prioridad, setPrioridad] = useState<PrioridadDeseo>('alta');
  const [variante, setVariante] = useState('');
  // Permiso de compartir por defecto FALSO (docs/DATOS.md e ir-regalos)
  const [compartirPublico, setCompartirPublico] = useState(false);
  const [comentarioPublico, setComentarioPublico] = useState('');
  const [enlaceHttps, setEnlaceHttps] = useState('');

  // Confirmación al marcar comprado preguntando si se retira de regalos (docs/PRODUCTO.md)
  const [purchasePromptWishId, setPurchasePromptWishId] = useState<
    string | null
  >(null);
  const [exportFeedback, setExportFeedback] = useState<string | null>(null);
  const [promptCopied, setPromptCopied] = useState(false);

  const eligibleToAdd = useMemo(
    () => summaries.filter((s) => !s.fragrance.descartado),
    [summaries]
  );

  const activeWishes = useMemo(
    () => snapshot.wishes.filter((w) => w.estado === 'activo'),
    [snapshot.wishes]
  );

  const fragById = useMemo(
    () => new Map(snapshot.fragrances.map((f) => [f.id, f])),
    [snapshot.fragrances]
  );

  const publicProjection = useMemo(
    () => buildPublicGiftProjection(snapshot.wishes, snapshot.fragrances),
    [snapshot.wishes, snapshot.fragrances]
  );

  if (!hydrated) {
    return <p className="ir-meta">Cargando deseos y guía de regalos...</p>;
  }

  const openAddForm = () => {
    const firstCandidate =
      eligibleToAdd.find((s) => !s.activeWish)?.fragrance.id ??
      eligibleToAdd[0]?.fragrance.id ??
      '';
    setSelectedFragId(firstCandidate);
    setIntencion('recibir_regalo');
    setPrioridad('alta');
    setVariante('');
    setCompartirPublico(false);
    setComentarioPublico('');
    setEnlaceHttps('');
    setAddPanelOpen(true);
  };

  const handleSaveNewWish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFragId) return;
    const frag = fragById.get(selectedFragId);
    const allowPublic =
      Boolean(frag) &&
      !frag!.compraPorConfirmar &&
      intencion === 'recibir_regalo' &&
      compartirPublico;

    await upsertWish(selectedFragId, {
      intencion,
      prioridad,
      varianteSolicitada: variante.trim() || null,
      compartirEnRegalos: allowPublic,
      confirmadoParaRegalo: allowPublic,
      comentarioPublicoInvitado: comentarioPublico.trim(),
      enlaceHttpsOpcional: enlaceHttps.trim() || null,
    });
    setAddPanelOpen(false);
  };

  const handleTogglePublicShare = async (wish: Wish, nextShared: boolean) => {
    const frag = fragById.get(wish.fraganciaId);
    if (frag?.compraPorConfirmar) return;
    await upsertWish(wish.fraganciaId, {
      intencion: nextShared ? 'recibir_regalo' : wish.intencion,
      prioridad: wish.prioridad,
      varianteSolicitada: wish.varianteSolicitada,
      compartirEnRegalos: nextShared,
      confirmadoParaRegalo: nextShared,
      comentarioPublicoInvitado: wish.comentarioPublicoInvitado,
      enlaceHttpsOpcional: wish.enlaceHttpsOpcional,
    });
  };

  const handleDownloadGiftHtml = () => {
    const html = renderStandaloneGiftGuideHtml(publicProjection, {
      fechaGeneracionLegible: new Date().toLocaleDateString('es-CL', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }),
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
    setExportFeedback(
      `Guía HTML descargada con ${publicProjection.length} ${publicProjection.length === 1 ? 'opción confirmada' : 'opciones confirmadas'} y cero notas privadas.`
    );
  };

  return (
    <div className="ir-stack-8">
      <header className="ir-row-between">
        <div>
          <span className="ir-eyebrow">Lista personal y vista de invitado</span>
          <h1 className="ir-display-lg">Deseos y guía de regalos</h1>
        </div>
        {eligibleToAdd.length > 0 ? (
          <button
            type="button"
            className="ir-btn ir-btn-primary"
            onClick={openAddForm}
          >
            <Plus size={18} weight="bold" aria-hidden="true" />
            Añadir deseo
          </button>
        ) : (
          <Link href="/laboratorio" className="ir-btn ir-btn-primary">
            Registrar fragancia primero
          </Link>
        )}
      </header>

      {exportFeedback && (
        <div className="ir-alert ir-alert-success" role="status">
          {exportFeedback}
        </div>
      )}

      {addPanelOpen && (
        <section className="ir-card ir-stack-4">
          <h2 className="ir-display-md">Nuevo elemento en deseos</h2>
          <form onSubmit={(e) => void handleSaveNewWish(e)} className="ir-stack-4">
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: '16px',
              }}
            >
              <div className="ir-field">
                <label htmlFor="deseo-frag" className="ir-label">
                  Fragancia
                </label>
                <select
                  id="deseo-frag"
                  className="ir-select"
                  value={selectedFragId}
                  onChange={(e) => setSelectedFragId(e.target.value)}
                >
                  {eligibleToAdd.map((s) => (
                    <option key={s.fragrance.id} value={s.fragrance.id}>
                      {s.fragrance.nombre}
                      {s.fragrance.compraPorConfirmar
                        ? ' (compra por confirmar)'
                        : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="ir-field">
                <label htmlFor="deseo-intencion" className="ir-label">
                  Objetivo
                </label>
                <select
                  id="deseo-intencion"
                  className="ir-select"
                  value={intencion}
                  onChange={(e) =>
                    setIntencion(e.target.value as IntencionDeseo)
                  }
                >
                  <option value="recibir_regalo">Recibir como regalo</option>
                  <option value="comprar">Comprar por mi cuenta</option>
                  <option value="probar">Conseguir muestra / probar</option>
                </select>
              </div>

              <div className="ir-field">
                <label htmlFor="deseo-prioridad" className="ir-label">
                  Prioridad
                </label>
                <select
                  id="deseo-prioridad"
                  className="ir-select"
                  value={prioridad}
                  onChange={(e) =>
                    setPrioridad(e.target.value as PrioridadDeseo)
                  }
                >
                  <option value="alta">Alta (acierto seguro)</option>
                  <option value="media">Media</option>
                  <option value="exploratoria">Exploratoria</option>
                </select>
              </div>

              <div className="ir-field">
                <label htmlFor="deseo-variante" className="ir-label">
                  Formato o versión sugerida
                </label>
                <input
                  id="deseo-variante"
                  className="ir-input"
                  placeholder="Ej. Eau de Parfum · 50 ml"
                  value={variante}
                  onChange={(e) => setVariante(e.target.value)}
                />
              </div>
            </div>

            {fragById.get(selectedFragId)?.compraPorConfirmar ? (
              <p className="ir-meta" style={{ color: 'var(--accent)' }}>
                Esta fragancia tiene una compra por confirmar, por lo que no se
                publicará en la guía de regalos para evitar duplicados.
              </p>
            ) : (
              intencion === 'recibir_regalo' && (
                <div className="ir-stack-3">
                  <label className="ir-row" style={{ cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={compartirPublico}
                      onChange={(e) => setCompartirPublico(e.target.checked)}
                    />
                    <span>
                      Publicar y confirmar para mi guía de regalos (desmarcado por
                      defecto)
                    </span>
                  </label>

                  {compartirPublico && (
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns:
                          'repeat(auto-fit, minmax(240px, 1fr))',
                        gap: '16px',
                      }}
                    >
                      <div className="ir-field">
                        <label htmlFor="deseo-nota-pub" className="ir-label">
                          Comentario público para quien regala
                        </label>
                        <input
                          id="deseo-nota-pub"
                          className="ir-input"
                          placeholder="Ej. Ideal en 50 ml; fijarse que diga Eau de Parfum."
                          value={comentarioPublico}
                          onChange={(e) => setComentarioPublico(e.target.value)}
                        />
                      </div>
                      <div className="ir-field">
                        <label htmlFor="deseo-https" className="ir-label">
                          Vínculo HTTPS opcional de referencia
                        </label>
                        <input
                          id="deseo-https"
                          type="url"
                          className="ir-input"
                          placeholder="https://..."
                          value={enlaceHttps}
                          onChange={(e) => setEnlaceHttps(e.target.value)}
                        />
                      </div>
                    </div>
                  )}
                </div>
              )
            )}

            <div className="ir-row">
              <button type="submit" className="ir-btn ir-btn-primary">
                Guardar en deseos
              </button>
              <button
                type="button"
                className="ir-btn ir-btn-secondary"
                onClick={() => setAddPanelOpen(false)}
              >
                Cancelar
              </button>
            </div>
          </form>
        </section>
      )}

      <div className="ir-grid-12">
        {/* Lista privada completa de deseos */}
        <section className="col-7 ir-stack-4" aria-labelledby="private-wishes-heading">
          <div>
            <span className="ir-eyebrow">Gestión privada</span>
            <h2 id="private-wishes-heading" className="ir-display-md">
              Qué quiero probar, comprar o recibir ({activeWishes.length})
            </h2>
          </div>

          {activeWishes.length === 0 ? (
            <div className="ir-card ir-stack-3">
              <p className="ir-meta">
                Tu lista privada de deseos comienza vacía. Marca desde cualquier
                ficha o con el botón «Añadir deseo» qué perfumes te interesa
                probar, adquirir o autorizar como regalo.
              </p>
            </div>
          ) : (
            activeWishes.map((w) => {
              const frag = fragById.get(w.fraganciaId);
              if (!frag) return null;
              const isPublished =
                w.compartirEnRegalos &&
                w.confirmadoParaRegalo &&
                !frag.compraPorConfirmar;

              return (
                <article key={w.id} className="ir-card ir-stack-3">
                  <div className="ir-row-between">
                    <div>
                      {frag.marca && <p className="ir-meta">{frag.marca}</p>}
                      <Link
                        href={`/ficha/${encodeURIComponent(frag.id)}`}
                        className="ir-display-md"
                      >
                        {frag.nombre}
                      </Link>
                    </div>
                    <span
                      className={`ir-badge ${isPublished ? 'ir-badge-owned' : ''}`}
                    >
                      <Gift size={15} weight="duotone" aria-hidden="true" />
                      {isPublished ? 'Publicado en guía' : 'Solo privado'}
                    </span>
                  </div>

                  <p className="ir-meta">
                    Intención:{' '}
                    <strong>
                      {w.intencion === 'recibir_regalo'
                        ? 'Recibir de regalo'
                        : w.intencion === 'comprar'
                          ? 'Comprar yo'
                          : 'Probar muestra'}
                    </strong>{' '}
                    · Prioridad <strong>{w.prioridad}</strong>
                    {w.varianteSolicitada
                      ? ` · Formato: ${w.varianteSolicitada}`
                      : ''}
                  </p>

                  {w.comentarioPublicoInvitado && (
                    <p style={{ fontSize: '14px', color: 'var(--isreal-sage)' }}>
                      Nota para invitado: “{w.comentarioPublicoInvitado}”
                    </p>
                  )}

                  {purchasePromptWishId === w.id ? (
                    <div
                      className="ir-alert ir-stack-3"
                      style={{ borderColor: 'var(--gold-border)' }}
                      role="dialog"
                      aria-label="Confirmar compra"
                    >
                      <p style={{ fontWeight: 600 }}>
                        Confirmarás que ya tienes este frasco. ¿Quieres retirarlo
                        también de la guía pública de regalos?
                      </p>
                      <div className="ir-row">
                        <button
                          type="button"
                          className="ir-btn ir-btn-primary"
                          onClick={() => {
                            void markWishPurchased(w.id, true);
                            setPurchasePromptWishId(null);
                          }}
                        >
                          Confirmar compra y retirar de regalos
                        </button>
                        <button
                          type="button"
                          className="ir-btn ir-btn-secondary"
                          onClick={() => {
                            void markWishPurchased(w.id, false);
                            setPurchasePromptWishId(null);
                          }}
                        >
                          Confirmar compra y mantener en guía
                        </button>
                        <button
                          type="button"
                          className="ir-btn ir-btn-ghost"
                          onClick={() => setPurchasePromptWishId(null)}
                        >
                          Cancelar
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="ir-row">
                      {!frag.compraPorConfirmar && (
                        <label
                          className="ir-chip"
                          style={{ cursor: 'pointer' }}
                        >
                          <input
                            type="checkbox"
                            checked={isPublished}
                            onChange={(e) =>
                              void handleTogglePublicShare(w, e.target.checked)
                            }
                          />
                          Incluir en guía de regalos
                        </label>
                      )}

                      <button
                        type="button"
                        className="ir-btn ir-btn-secondary"
                        style={{ minHeight: '40px', padding: '6px 12px' }}
                        onClick={() => setPurchasePromptWishId(w.id)}
                      >
                        <CheckCircle size={17} weight="duotone" />
                        Marcar comprado
                      </button>

                      <button
                        type="button"
                        className="ir-btn ir-btn-ghost"
                        style={{ minHeight: '40px' }}
                        onClick={() => void removeWish(w.id)}
                        aria-label={`Quitar ${frag.nombre} de deseos`}
                      >
                        <Trash size={17} weight="duotone" />
                        Quitar
                      </button>
                    </div>
                  )}
                </article>
              );
            })
          )}
        </section>

        {/* Vista previa exacta y exportación HTML sin notas privadas */}
        <aside className="col-5 ir-stack-4" aria-labelledby="guest-preview-heading">
          <div className="ir-card ir-stack-4">
            <div className="ir-row-between">
              <div>
                <span className="ir-eyebrow">
                  <Eye size={15} weight="duotone" /> Vista previa exacta de
                  invitado
                </span>
                <h2 id="guest-preview-heading" className="ir-display-md">
                  Guía para regalarme ({publicProjection.length})
                </h2>
              </div>
              <ShieldCheck size={24} weight="duotone" color="var(--isreal-sage)" />
            </div>

            <p className="ir-meta">
              Se construye desde cero únicamente con los campos públicos
              autorizados. Tus impresiones en piel, notas libres, historial y
              compras anunciadas quedan fuera del código fuente.
            </p>

            {publicProjection.length === 0 ? (
              <div
                style={{
                  padding: '16px',
                  borderRadius: '10px',
                  background: 'var(--surface)',
                }}
              >
                <p className="ir-meta">
                  Ningún deseo está marcado todavía para compartir. Activa
                  «Incluir en guía de regalos» en los elementos que quieras
                  autorizar antes de exportar.
                </p>
              </div>
            ) : (
              <ol
                style={{
                  listStyle: 'none',
                  padding: 0,
                  margin: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                }}
              >
                {publicProjection.map((item, idx) => (
                  <li
                    key={item.idPublico}
                    style={{
                      padding: '16px',
                      borderRadius: '10px',
                      background: 'var(--surface)',
                      border: '1px solid var(--rule)',
                    }}
                    className="ir-stack-2"
                  >
                    <div className="ir-row-between">
                      <span className="ir-meta tabular">
                        0{idx + 1} · Prioridad {item.prioridadPublica}
                      </span>
                      <button
                        type="button"
                        className="ir-btn ir-btn-ghost"
                        style={{
                          minHeight: '30px',
                          padding: '2px 8px',
                          fontSize: '12px',
                        }}
                        onClick={() => {
                          const matchWish = activeWishes.find(
                            (w) =>
                              fragById.get(w.fraganciaId)?.nombre.trim() ===
                              item.nombre
                          );
                          if (matchWish) {
                            void handleTogglePublicShare(matchWish, false);
                          }
                        }}
                      >
                        Retirar de guía
                      </button>
                    </div>
                    <p style={{ fontFamily: 'var(--display)', fontSize: '22px' }}>
                      {item.nombre}
                    </p>
                    <p className="ir-meta">
                      Formato: {item.formatoSolicitado ?? 'Libre elección'}
                    </p>
                    {item.comentarioParaInvitado && (
                      <p style={{ fontSize: '14px', color: 'var(--isreal-sage)' }}>
                        “{item.comentarioParaInvitado}”
                      </p>
                    )}
                  </li>
                ))}
              </ol>
            )}

            <div
              className="ir-alert ir-stack-2"
              style={{ background: 'var(--surface)', fontSize: '13px' }}
            >
              <p className="ir-row" style={{ gap: '6px', color: 'var(--accent)' }}>
                <Warning size={16} weight="duotone" />
                <strong>Aviso sobre copias locales:</strong>
              </p>
              <p className="ir-meta">
                El archivo HTML descargado es autónomo y estático: una vez enviado
                por mensajería o correo no se puede revocar a distancia ni
                sincroniza reservas entre invitados.
              </p>
            </div>

            <button
              type="button"
              className="ir-btn ir-btn-primary"
              onClick={handleDownloadGiftHtml}
            >
              <DownloadSimple size={20} weight="duotone" aria-hidden="true" />
              Exportar guía HTML para regalar
            </button>

            <button
              type="button"
              className="ir-btn ir-btn-botanical"
              onClick={() => {
                const promptText = renderShareableGiftPrompt(
                  publicProjection,
                  snapshot.fragrances,
                  snapshot.meta
                );
                void navigator.clipboard?.writeText(promptText);
                setPromptCopied(true);
                setExportFeedback(
                  'Prompt compartible para IA copiado (solo gustos generales, colección confirmada para no duplicar y regalos autorizados; cero notas privadas).'
                );
              }}
            >
              <Copy size={19} weight="duotone" aria-hidden="true" />
              {promptCopied
                ? 'Prompt copiado al portapapeles'
                : 'Copiar prompt para regalarme (IA)'}
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
