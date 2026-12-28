'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowLeft,
  ArrowsLeftRight,
  Check,
  Copy,
  Flask,
  Gift,
  Lightbulb,
  PencilSimple,
  Plus,
} from '@phosphor-icons/react';
import { getLocalDateTimeValue, useLab } from '../../../context/LabContext';
import {
  formatEtapaLabel,
  formatInstanteLegible,
  formatSoporteLabel,
  OwnershipAndExperienceBadges,
} from '../../../components/StatusBadges';
import {
  buildContextualLearningQuestion,
  SENSORY_AXES_LABELS,
} from '../../../domain/learning';
import {
  formatAfinidadLabel,
  formatPrioridadLabel,
  MICRO_FACETS,
} from '../../../domain/radar';
import {
  OlfactoryRadarChart,
  type RadarSeries,
} from '../../../components/OlfactoryRadarChart';
import type {
  EjeSensorial,
  EtapaObservacion,
  MatizMicro,
  NivelEstela,
  NivelProyeccion,
  Observation,
  SoportePrueba,
  TipoDescriptor,
} from '../../../domain/types';

export default function FichaDetailPage() {
  const params = useParams<{ id: string }>();
  const rawId = params?.id ?? '';
  const fraganciaId = decodeURIComponent(rawId);

  const router = useRouter();
  const searchParams = useSearchParams();
  const fromUrl = searchParams.get('from');

  const {
    hydrated,
    summaries,
    snapshot,
    recordTrialObservation,
    updateObservation,
    setTrialStatus,
    updateFragranceDetails,
    upsertBottle,
    upsertWish,
    clearError,
  } = useLab();

  const summary = useMemo(
    () => summaries.find((s) => s.fragrance.id === fraganciaId) ?? null,
    [summaries, fraganciaId]
  );

  // Estado de captura rápida sin salir de la ficha (docs/PRODUCTO.md y docs/DISENO.md)
  const [inlineCaptureOpen, setInlineCaptureOpen] = useState(false);
  const [inlineTrialId, setInlineTrialId] = useState<string | null>(null);
  const [inlineEtapa, setInlineEtapa] = useState<EtapaObservacion>('salida');
  const [inlineSoporte, setInlineSoporte] = useState<SoportePrueba>('piel');
  const [inlineInstante, setInlineInstante] = useState(() =>
    getLocalDateTimeValue()
  );
  const [inlineFrase, setInlineFrase] = useState('');
  const [inlineGusto, setInlineGusto] = useState<string>('');
  const [justSavedObsId, setJustSavedObsId] = useState<string | null>(null);
  const [recoveryError, setRecoveryError] = useState<string | null>(null);
  const [copiedRecovery, setCopiedRecovery] = useState(false);

  // Edición de una observación existente
  const [editingObsId, setEditingObsId] = useState<string | null>(null);
  const [editFrase, setEditFrase] = useState('');
  const [editInstante, setEditInstante] = useState('');
  const [editEtapa, setEditEtapa] = useState<EtapaObservacion>('salida');
  const [editGusto, setEditGusto] = useState<string>('');
  const [editEstela, setEditEstela] = useState<NivelEstela | ''>('');
  const [editProyeccion, setEditProyeccion] = useState<NivelProyeccion | ''>(
    ''
  );
  const [editHoras, setEditHoras] = useState<string>('');

  // Edición de metadatos de ficha / frasco / deseo / ejes
  const [metaEditOpen, setMetaEditOpen] = useState(false);
  const [editNombre, setEditNombre] = useState('');
  const [editMarca, setEditMarca] = useState('');
  const [editVersion, setEditVersion] = useState('');
  const [bottleFormato, setBottleFormato] = useState('');
  const [bottleMl, setBottleMl] = useState('');

  const [wishEditorOpen, setWishEditorOpen] = useState(false);
  const [wishIntencion, setWishIntencion] = useState<
    'probar' | 'comprar' | 'recibir_regalo'
  >('recibir_regalo');
  const [wishPrioridad, setWishPrioridad] = useState<
    'alta' | 'media' | 'exploratoria'
  >('media');
  const [wishVariante, setWishVariante] = useState('');
  const [wishCompartir, setWishCompartir] = useState(false);
  const [wishConfirmado, setWishConfirmado] = useState(false);
  const [wishComentarioPublico, setWishComentarioPublico] = useState('');

  // Descriptor nuevo para Atlas
  const [newDescTerm, setNewDescTerm] = useState('');
  const [newDescTipo, setNewDescTipo] =
    useState<TipoDescriptor>('percepcion_personal');
  const [newDescFuente, setNewDescFuente] = useState('Observación propia');

  if (!hydrated) {
    return <p className="ir-meta">Abriendo ficha olfativa...</p>;
  }

  if (!summary) {
    return (
      <section className="ir-card ir-stack-4">
        <h1 className="ir-display-md">Fragancia no encontrada</h1>
        <p className="ir-meta">
          Es posible que pertenezca a otro almacén (Personal frente a Demo) o haya
          sido eliminada.
        </p>
        <div className="ir-row">
          <Link href="/coleccion" className="ir-btn ir-btn-primary">
            Volver a Colección
          </Link>
        </div>
      </section>
    );
  }

  const { fragrance, trials, observations, openTrial, activeWish } = summary;
  const bottles = snapshot.bottles.filter((b) => b.fraganciaId === fragrance.id);
  const primaryBottle = bottles[0] ?? null;
  const learningPrompt = buildContextualLearningQuestion(summary);

  const openInlineCapture = (
    targetTrialId: string | null,
    suggestedStage: EtapaObservacion
  ) => {
    setInlineTrialId(targetTrialId);
    setInlineEtapa(suggestedStage);
    setInlineInstante(getLocalDateTimeValue());
    setInlineFrase('');
    setInlineGusto('');
    setRecoveryError(null);
    setJustSavedObsId(null);
    setInlineCaptureOpen(true);
  };

  const handleSaveInlineObservation = async (e: React.FormEvent) => {
    e.preventDefault();
    setRecoveryError(null);
    try {
      const res = await recordTrialObservation({
        fraganciaId: fragrance.id,
        ensayoId: inlineTrialId,
        soporte: inlineSoporte,
        etapa: inlineEtapa,
        instante: inlineInstante,
        frase: inlineFrase,
        clima: null,
        aireAcondicionado: null,
        ocasion: null,
        gusto: inlineGusto ? Number(inlineGusto) : null,
        estela: null,
        proyeccion: null,
        ultimaDeteccionHoras: null,
      });
      setInlineCaptureOpen(false);
      setJustSavedObsId(res.observacionId);
    } catch (err) {
      clearError();
      setRecoveryError(
        err instanceof Error
          ? err.message
          : 'No se pudo guardar la observación localmente.'
      );
    }
  };

  const startEditingObservation = (obs: Observation) => {
    setEditingObsId(obs.id);
    setEditFrase(obs.frase);
    setEditInstante(obs.instante);
    setEditEtapa(obs.etapa);
    setEditGusto(obs.gusto !== null ? String(obs.gusto) : '');
    setEditEstela(obs.estela ?? '');
    setEditProyeccion(obs.proyeccion ?? '');
    setEditHoras(
      obs.ultimaDeteccionHoras !== null ? String(obs.ultimaDeteccionHoras) : ''
    );
    setRecoveryError(null);
  };

  const handleSaveEditedObservation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingObsId) return;
    setRecoveryError(null);
    try {
      await updateObservation(editingObsId, {
        frase: editFrase,
        instante: editInstante,
        etapa: editEtapa,
        gusto: editGusto ? Number(editGusto) : null,
        estela: editEstela || null,
        proyeccion: editProyeccion || null,
        ultimaDeteccionHoras:
          editHoras.trim() !== '' ? Number(editHoras) : null,
      });
      setJustSavedObsId(editingObsId);
      setEditingObsId(null);
    } catch (err) {
      clearError();
      setRecoveryError(
        err instanceof Error
          ? err.message
          : 'No se pudo guardar el cambio.'
      );
    }
  };

  const openMetadataEditor = () => {
    setEditNombre(fragrance.nombre);
    setEditMarca(fragrance.marca ?? '');
    setEditVersion(fragrance.version ?? '');
    setBottleFormato(primaryBottle?.formato ?? '');
    setBottleMl(
      primaryBottle?.cantidadMl !== null &&
        primaryBottle?.cantidadMl !== undefined
        ? String(primaryBottle.cantidadMl)
        : ''
    );
    setMetaEditOpen(true);
  };

  const handleSaveMetadata = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateFragranceDetails(fragrance.id, {
      nombre: editNombre.trim() || fragrance.nombre,
      marca: editMarca.trim() || null,
      version: editVersion.trim() || null,
      requiereRevisionNombre: false,
      requiereRevisionEstado: false,
    });
    if (
      fragrance.propiedad === 'confirmada' ||
      bottleFormato.trim() !== '' ||
      bottleMl.trim() !== ''
    ) {
      const parsedMl =
        bottleMl.trim() === '' ? null : Math.max(0, Number(bottleMl));
      await upsertBottle(fragrance.id, {
        bottleId: primaryBottle?.id,
        formato: bottleFormato.trim() || null,
        cantidadMl: Number.isNaN(parsedMl) ? null : parsedMl,
        estado: parsedMl === 0 ? 'agotado' : 'activo',
      });
    }
    setMetaEditOpen(false);
  };

  const openWishPanel = () => {
    setWishIntencion(activeWish?.intencion ?? 'recibir_regalo');
    setWishPrioridad(activeWish?.prioridad ?? 'media');
    setWishVariante(activeWish?.varianteSolicitada ?? fragrance.version ?? '');
    // Permiso de compartir por defecto falso (docs/DATOS.md)
    setWishCompartir(activeWish?.compartirEnRegalos ?? false);
    setWishConfirmado(activeWish?.confirmadoParaRegalo ?? false);
    setWishComentarioPublico(activeWish?.comentarioPublicoInvitado ?? '');
    setWishEditorOpen(true);
  };

  const handleSaveWish = async (e: React.FormEvent) => {
    e.preventDefault();
    const canShare =
      !fragrance.compraPorConfirmar &&
      wishIntencion === 'recibir_regalo' &&
      wishCompartir;
    await upsertWish(fragrance.id, {
      intencion: wishIntencion,
      prioridad: wishPrioridad,
      varianteSolicitada: wishVariante.trim() || null,
      compartirEnRegalos: canShare,
      confirmadoParaRegalo: canShare && wishConfirmado,
      comentarioPublicoInvitado: wishComentarioPublico.trim(),
      enlaceHttpsOpcional: activeWish?.enlaceHttpsOpcional ?? null,
    });
    setWishEditorOpen(false);
  };

  const handleAxisChange = async (axis: EjeSensorial, rawValue: string) => {
    const nextAxes = { ...fragrance.ejesSensoriales };
    if (rawValue === '') {
      delete nextAxes[axis];
    } else {
      nextAxes[axis] = Number(rawValue);
    }
    await updateFragranceDetails(fragrance.id, { ejesSensoriales: nextAxes });
  };

  const handleMicroChange = async (facet: MatizMicro, rawValue: string) => {
    const nextMicro = { ...(fragrance.maticesMicro ?? {}) };
    if (rawValue === '') {
      delete nextMicro[facet];
    } else {
      nextMicro[facet] = Number(rawValue);
    }
    await updateFragranceDetails(fragrance.id, { maticesMicro: nextMicro });
  };

  const radarSeries: RadarSeries[] = [];
  if (fragrance.perfilReferencia) {
    radarSeries.push({
      id: 'ref',
      label: 'Referencia documentada',
      color: '#4F6DFF',
      fillOpacity: 0.16,
      dashed: true,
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
      label: 'Tu percepción en piel',
      color: '#00C896',
      fillOpacity: 0.28,
      dashed: false,
      macro: fragrance.ejesSensoriales,
      micro: fragrance.maticesMicro ?? {},
    });
  }
  const avoidTerms = snapshot.meta.preferenciasEstructuradas?.evitar ?? [];

  const handleAddDescriptor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDescTerm.trim()) return;
    const next = [
      ...fragrance.descriptores,
      {
        termino: newDescTerm.trim(),
        tipo: newDescTipo,
        fuente: newDescFuente.trim() || 'Observación propia',
        fechaConsulta: new Date().toISOString().slice(0, 10),
        versionExacta: fragrance.version,
      },
    ];
    await updateFragranceDetails(fragrance.id, { descriptores: next });
    setNewDescTerm('');
  };

  const headlinePhrase =
    summary.latestObservation?.frase ??
    fragrance.experienciaOriginal ??
    'Aún no has escrito una observación propia sobre esta fragancia.';

  const nextStageForOpen: EtapaObservacion = openTrial
    ? !observations.some(
        (o) => o.ensayoId === openTrial.id && o.etapa === 'evolucion'
      )
      ? 'evolucion'
      : 'secado'
    : 'salida';

  return (
    <div className="ir-stack-8">
      {/* Regreso respetando historial y origen (ir-ux-movil) */}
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

      {/* Encabezado de Ficha: marca, nombre largo a dos líneas, versión, Lo tengo vs Lo probé y frase en primer plano */}
      <header className="ir-grid-12">
        <div className="col-8 ir-stack-4">
          <div>
            {(fragrance.marca ||
              fragrance.version ||
              fragrance.concentracion) && (
              <p className="ir-eyebrow" style={{ marginBottom: '6px' }}>
                {[fragrance.marca, fragrance.version, fragrance.concentracion]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            )}
            <h1 className="ir-display-xl">{fragrance.nombre}</h1>
          </div>

          <OwnershipAndExperienceBadges summary={summary} />

          <blockquote className="ir-observation-quote">
            <p>“{headlinePhrase}”</p>
            <footer className="ir-meta" style={{ marginTop: '8px' }}>
              {summary.latestObservation
                ? `Tu última observación (${formatEtapaLabel(summary.latestObservation.etapa)} · ${formatInstanteLegible(summary.latestObservation.instante)})`
                : fragrance.experienciaOriginal
                  ? `Experiencia histórica importada${fragrance.fechaReferenciaOriginal ? ` · Ref. ${fragrance.fechaReferenciaOriginal}` : ''}`
                  : 'Pendiente de estrenar en el cuaderno'}
            </footer>
          </blockquote>

          {/* Acciones principales sin salir de la ficha */}
          <div className="ir-row">
            {openTrial ? (
              <button
                type="button"
                className="ir-btn ir-btn-primary"
                onClick={() =>
                  openInlineCapture(openTrial.id, nextStageForOpen)
                }
              >
                <Flask size={20} weight="duotone" aria-hidden="true" />
                Añadir observación ({formatEtapaLabel(nextStageForOpen)})
              </button>
            ) : (
              <button
                type="button"
                className="ir-btn ir-btn-primary"
                onClick={() => openInlineCapture(null, 'salida')}
              >
                <Flask size={20} weight="duotone" aria-hidden="true" />
                Registrar prueba
              </button>
            )}

            <button
              type="button"
              className="ir-btn ir-btn-secondary"
              onClick={openWishPanel}
            >
              <Gift size={18} weight="duotone" aria-hidden="true" />
              {activeWish ? 'Editar deseo / regalo' : 'Guardar en deseos'}
            </button>

            <button
              type="button"
              className="ir-btn ir-btn-secondary"
              onClick={openMetadataEditor}
            >
              <PencilSimple size={18} weight="duotone" aria-hidden="true" />
              Editar ficha y frasco
            </button>

            <Link
              href={`/laboratorio?vista=comparar&a=${encodeURIComponent(fragrance.id)}`}
              className="ir-btn ir-btn-ghost"
            >
              <ArrowsLeftRight size={18} weight="duotone" aria-hidden="true" />
              Comparar
            </Link>
          </div>

          {/* Estado breve tras guardar con opción de editar (docs/DISENO.md) */}
          {justSavedObsId && !inlineCaptureOpen && !editingObsId && (
            <div
              className="ir-alert ir-alert-success ir-row-between"
              role="status"
            >
              <span className="ir-row" style={{ gap: '8px' }}>
                <Check size={18} weight="bold" aria-hidden="true" />
                Observación guardada en tu cuaderno local.
              </span>
              <button
                type="button"
                className="ir-btn ir-btn-secondary"
                style={{ minHeight: '36px', padding: '4px 12px' }}
                onClick={() => {
                  const found = observations.find(
                    (o) => o.id === justSavedObsId
                  );
                  if (found) startEditingObservation(found);
                }}
              >
                Editar observación
              </button>
            </div>
          )}
        </div>

        {/* Panel lateral de Estado de Propiedad, Frasco y Evidencia Histórica */}
        <aside className="col-4 ir-card ir-stack-4">
          <span className="ir-eyebrow">Propiedad y procedencia</span>
          <div className="ir-stack-2">
            <p className="ir-meta">
              Estado en inventario:{' '}
              <strong style={{ color: 'var(--ink)' }}>
                {fragrance.propiedad === 'confirmada'
                  ? 'En mi colección (confirmado)'
                  : fragrance.propiedad === 'compra_historica'
                    ? 'Compra histórica por verificar'
                    : fragrance.compraPorConfirmar
                      ? 'Compra anunciada (sin confirmar recepción)'
                      : 'Sin frasco registrado'}
              </strong>
            </p>
            <p className="ir-meta tabular">
              Formato / cantidad:{' '}
              <strong style={{ color: 'var(--ink)' }}>
                {primaryBottle
                  ? `${primaryBottle.formato ?? 'Formato desconocido'} · ${
                      primaryBottle.cantidadMl === null
                        ? 'Cantidad desconocida'
                        : primaryBottle.cantidadMl === 0
                          ? '0 ml (agotado)'
                          : `${primaryBottle.cantidadMl} ml`
                    }`
                  : 'Desconocido'}
              </strong>
            </p>
            <p className="ir-meta">
              Fecha referencia original:{' '}
              <strong style={{ color: 'var(--ink)' }}>
                {fragrance.fechaReferenciaOriginal ?? 'Desconocida'}
              </strong>
            </p>
            {fragrance.afinidadOrigen && (
              <p className="ir-meta">
                Afinidad histórica:{' '}
                <strong style={{ color: 'var(--ink)' }}>
                  {formatAfinidadLabel(fragrance.afinidadOrigen)}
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
          </div>

          {/* Confirmación explícita de propiedad separada de pruebas */}
          {fragrance.propiedad !== 'confirmada' ? (
            <button
              type="button"
              className="ir-btn ir-btn-botanical"
              onClick={() =>
                void updateFragranceDetails(fragrance.id, {
                  propiedad: 'confirmada',
                  compraPorConfirmar: false,
                })
              }
            >
              Confirmar que tengo frasco
            </button>
          ) : (
            <button
              type="button"
              className="ir-btn ir-btn-ghost"
              onClick={() =>
                void updateFragranceDetails(fragrance.id, {
                  propiedad: 'no_poseido',
                })
              }
            >
              Marcar que ya no tengo frasco
            </button>
          )}

          {fragrance.notasOriginales && (
            <div
              style={{
                paddingTop: '12px',
                borderTop: '1px solid var(--rule)',
              }}
              className="ir-stack-2"
            >
              <span className="ir-meta">Comentario libre importado:</span>
              <p style={{ fontSize: '14px', color: 'var(--ink)' }}>
                {fragrance.notasOriginales}
              </p>
            </div>
          )}
        </aside>
      </header>

      {/* Captura rápida inline dentro de la misma ficha (campo de texto ANTES de opciones secundarias) */}
      {inlineCaptureOpen && (
        <section
          className="ir-card ir-stack-4"
          aria-labelledby="inline-capture-heading"
          style={{ borderColor: 'var(--gold-border)' }}
        >
          <div className="ir-row-between">
            <h2 id="inline-capture-heading" className="ir-display-md">
              {inlineTrialId
                ? 'Añadir observación al ensayo en curso'
                : 'Registrar nueva prueba'}
            </h2>
            <button
              type="button"
              className="ir-btn ir-btn-ghost"
              onClick={() => setInlineCaptureOpen(false)}
            >
              Cancelar
            </button>
          </div>

          {recoveryError && (
            <div className="ir-alert ir-alert-error ir-stack-3" role="alert">
              <p>{recoveryError}</p>
              {inlineFrase.trim() && (
                <div className="ir-row">
                  <button
                    type="button"
                    className="ir-btn ir-btn-secondary"
                    onClick={() => {
                      void navigator.clipboard?.writeText(inlineFrase);
                      setCopiedRecovery(true);
                    }}
                  >
                    <Copy size={16} weight="duotone" />
                    {copiedRecovery
                      ? 'Texto copiado al portapapeles'
                      : 'Copiar mi texto para recuperarlo'}
                  </button>
                </div>
              )}
            </div>
          )}

          <form onSubmit={(e) => void handleSaveInlineObservation(e)} className="ir-stack-4">
            {/* 1. Campo de texto en primer lugar (docs/DISENO.md) */}
            <div className="ir-field">
              <label htmlFor="inline-frase" className="ir-label">
                ¿Qué percibes ahora mismo?
              </label>
              <textarea
                id="inline-frase"
                className="ir-textarea"
                required
                placeholder="Ej. Salida húmeda de ciprés y cardamomo frío; sin dulzor..."
                value={inlineFrase}
                onChange={(e) => setInlineFrase(e.target.value)}
              />
            </div>

            {/* 2. Cambio de etapa con una sola selección */}
            <div className="ir-row" role="group" aria-label="Etapa de la observación">
              {(['salida', 'evolucion', 'secado'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  className="ir-chip"
                  aria-pressed={inlineEtapa === st}
                  onClick={() => setInlineEtapa(st)}
                >
                  {formatEtapaLabel(st)}
                </button>
              ))}
            </div>

            {/* 3. Opciones secundarias (soporte, hora editable y afinidad opcional) */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
                gap: '16px',
              }}
            >
              {!inlineTrialId && (
                <div className="ir-field">
                  <label htmlFor="inline-soporte" className="ir-label">
                    Soporte
                  </label>
                  <select
                    id="inline-soporte"
                    className="ir-select"
                    value={inlineSoporte}
                    onChange={(e) =>
                      setInlineSoporte(e.target.value as SoportePrueba)
                    }
                  >
                    <option value="piel">En piel</option>
                    <option value="papel">En papel (secante)</option>
                    <option value="sin_registrar">Sin registrar</option>
                  </select>
                </div>
              )}

              <div className="ir-field">
                <label htmlFor="inline-instante" className="ir-label">
                  Fecha y hora
                </label>
                <input
                  id="inline-instante"
                  type="datetime-local"
                  className="ir-input tabular"
                  value={inlineInstante}
                  onChange={(e) => setInlineInstante(e.target.value)}
                />
              </div>

              <div className="ir-field">
                <label htmlFor="inline-gusto" className="ir-label">
                  Gusto personal (opcional)
                </label>
                <select
                  id="inline-gusto"
                  className="ir-select"
                  value={inlineGusto}
                  onChange={(e) => setInlineGusto(e.target.value)}
                >
                  <option value="">Sin calificar</option>
                  <option value="5">5 · Me encanta</option>
                  <option value="4">4 · Muy grata</option>
                  <option value="3">3 · Interesante / neutra</option>
                  <option value="2">2 · Poco afín</option>
                  <option value="1">1 · No es para mí</option>
                </select>
              </div>
            </div>

            <div className="ir-row">
              <button type="submit" className="ir-btn ir-btn-primary">
                Guardar observación
              </button>
              <Link
                href={`/laboratorio?fraganciaId=${encodeURIComponent(fragrance.id)}${inlineTrialId ? `&ensayoId=${encodeURIComponent(inlineTrialId)}` : ''}`}
                className="ir-btn ir-btn-ghost"
              >
                Abrir formulario completo (clima y rendimiento)
              </Link>
            </div>
          </form>
        </section>
      )}

      {/* Panel de edición de Ficha y Frasco */}
      {metaEditOpen && (
        <section className="ir-card ir-stack-4">
          <h2 className="ir-display-md">Editar identificación y frasco</h2>
          <form onSubmit={(e) => void handleSaveMetadata(e)} className="ir-stack-4">
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                gap: '16px',
              }}
            >
              <div className="ir-field">
                <label htmlFor="meta-nombre" className="ir-label">
                  Nombre de la fragancia
                </label>
                <input
                  id="meta-nombre"
                  className="ir-input"
                  required
                  value={editNombre}
                  onChange={(e) => setEditNombre(e.target.value)}
                />
              </div>
              <div className="ir-field">
                <label htmlFor="meta-marca" className="ir-label">
                  Casa o marca (opcional)
                </label>
                <input
                  id="meta-marca"
                  className="ir-input"
                  value={editMarca}
                  onChange={(e) => setEditMarca(e.target.value)}
                />
              </div>
              <div className="ir-field">
                <label htmlFor="meta-version" className="ir-label">
                  Versión / concentración
                </label>
                <input
                  id="meta-version"
                  className="ir-input"
                  placeholder="Ej. Eau de Parfum"
                  value={editVersion}
                  onChange={(e) => setEditVersion(e.target.value)}
                />
              </div>
              <div className="ir-field">
                <label htmlFor="meta-formato" className="ir-label">
                  Formato de frasco / decant
                </label>
                <input
                  id="meta-formato"
                  className="ir-input"
                  placeholder="Ej. Frasco 50 ml"
                  value={bottleFormato}
                  onChange={(e) => setBottleFormato(e.target.value)}
                />
              </div>
              <div className="ir-field">
                <label htmlFor="meta-ml" className="ir-label">
                  Cantidad restante ml (vacío = desconocido, 0 = agotado)
                </label>
                <input
                  id="meta-ml"
                  type="number"
                  min="0"
                  step="0.5"
                  className="ir-input tabular"
                  placeholder="Desconocido"
                  value={bottleMl}
                  onChange={(e) => setBottleMl(e.target.value)}
                />
              </div>
            </div>
            <div className="ir-row">
              <button type="submit" className="ir-btn ir-btn-primary">
                Guardar cambios
              </button>
              <button
                type="button"
                className="ir-btn ir-btn-secondary"
                onClick={() => setMetaEditOpen(false)}
              >
                Cancelar
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Panel de Deseo / Guía de Regalos */}
      {wishEditorOpen && (
        <section className="ir-card ir-stack-4">
          <h2 className="ir-display-md">Guardar en lista de deseos</h2>
          <form onSubmit={(e) => void handleSaveWish(e)} className="ir-stack-4">
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                gap: '16px',
              }}
            >
              <div className="ir-field">
                <label htmlFor="wish-intencion" className="ir-label">
                  Intención
                </label>
                <select
                  id="wish-intencion"
                  className="ir-select"
                  value={wishIntencion}
                  onChange={(e) =>
                    setWishIntencion(
                      e.target.value as 'probar' | 'comprar' | 'recibir_regalo'
                    )
                  }
                >
                  <option value="recibir_regalo">Me gustaría recibirlo de regalo</option>
                  <option value="comprar">Quiero comprarlo yo</option>
                  <option value="probar">Quiero conseguir muestra / probarlo</option>
                </select>
              </div>

              <div className="ir-field">
                <label htmlFor="wish-prioridad" className="ir-label">
                  Prioridad
                </label>
                <select
                  id="wish-prioridad"
                  className="ir-select"
                  value={wishPrioridad}
                  onChange={(e) =>
                    setWishPrioridad(
                      e.target.value as 'alta' | 'media' | 'exploratoria'
                    )
                  }
                >
                  <option value="alta">Alta (acierto seguro)</option>
                  <option value="media">Media</option>
                  <option value="exploratoria">Exploratoria</option>
                </select>
              </div>

              <div className="ir-field">
                <label htmlFor="wish-variante" className="ir-label">
                  Formato o concentración deseada
                </label>
                <input
                  id="wish-variante"
                  className="ir-input"
                  placeholder="Ej. Eau de Parfum · 50 ml"
                  value={wishVariante}
                  onChange={(e) => setWishVariante(e.target.value)}
                />
              </div>
            </div>

            {fragrance.compraPorConfirmar ? (
              <p className="ir-meta" style={{ color: 'var(--accent)' }}>
                Nota: esta fragancia figura con compra por confirmar, por lo que
                permanece fuera de la guía pública de regalos hasta aclarar su
                estado.
              </p>
            ) : (
              wishIntencion === 'recibir_regalo' && (
                <div className="ir-stack-3">
                  <label className="ir-row" style={{ cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={wishCompartir}
                      onChange={(e) => {
                        setWishCompartir(e.target.checked);
                        if (e.target.checked && !wishConfirmado) {
                          setWishConfirmado(true);
                        }
                      }}
                    />
                    <span>
                      Autorizar que aparezca en mi guía pública de regalos
                      (desactivado por defecto)
                    </span>
                  </label>

                  {wishCompartir && (
                    <div className="ir-field">
                      <label htmlFor="wish-public-note" className="ir-label">
                        Comentario exclusivo para invitados (nunca copia tus notas
                        privadas)
                      </label>
                      <input
                        id="wish-public-note"
                        className="ir-input"
                        placeholder="Ej. Versión Eau de Parfum de 50 ml; ideal para clima fresco."
                        value={wishComentarioPublico}
                        onChange={(e) => setWishComentarioPublico(e.target.value)}
                      />
                    </div>
                  )}
                </div>
              )
            )}

            <div className="ir-row">
              <button type="submit" className="ir-btn ir-btn-primary">
                Guardar deseo
              </button>
              <button
                type="button"
                className="ir-btn ir-btn-secondary"
                onClick={() => setWishEditorOpen(false)}
              >
                Cancelar
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Análisis Olfativo Macro → Micro (Radar + Pirámide y Acordes documentados) */}
      <section className="ir-card ir-stack-6 ir-animate-in" aria-label="Análisis olfativo en radar">
        <OlfactoryRadarChart
          series={radarSeries}
          title="Análisis olfativo · De Macro (6 familias) a Micro (12 matices)"
          subtitle={
            fragrance.perfilReferencia
              ? `Referencia (${fragrance.perfilReferencia.fuente}${fragrance.perfilReferencia.fechaConsulta ? ` · ${fragrance.perfilReferencia.fechaConsulta}` : ''}) superpuesta a tu percepción real en piel.`
              : 'Califica tus percepciones abajo para dibujar la silueta olfativa de esta fragancia.'
          }
          avoidTerms={avoidTerms}
        />

        {fragrance.perfilReferencia && (
          <div
            style={{
              paddingTop: '16px',
              borderTop: '1px solid var(--rule)',
            }}
            className="ir-stack-4"
          >
            <div className="ir-row-between">
              <div>
                <span className="ir-eyebrow">Pirámide y acordes de referencia</span>
                {fragrance.perfilReferencia.familiaOlfativa && (
                  <p className="ir-meta">
                    Familia: <strong>{fragrance.perfilReferencia.familiaOlfativa}</strong>
                    {fragrance.perfilReferencia.inspiracionReferencia
                      ? ` · Referencia de estilo: ${fragrance.perfilReferencia.inspiracionReferencia}`
                      : ''}
                  </p>
                )}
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
                gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                gap: '14px',
              }}
            >
              {(
                [
                  ['Salida', fragrance.perfilReferencia.piramide.salida],
                  ['Corazón', fragrance.perfilReferencia.piramide.corazon],
                  ['Fondo', fragrance.perfilReferencia.piramide.fondo],
                ] as const
              ).map(([etiqueta, notas]) => (
                <div
                  key={etiqueta}
                  style={{
                    padding: '14px 16px',
                    borderRadius: '12px',
                    background: 'var(--input-bg)',
                    border: '1px solid var(--rule)',
                  }}
                  className="ir-stack-2"
                >
                  <span className="ir-eyebrow">{etiqueta}</span>
                  <p style={{ fontSize: '14.5px', color: 'var(--ink)' }}>
                    {notas.length > 0 ? notas.join(' · ') : 'No documentado'}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Cuerpo principal: Diario cronológico (7 col) + Comparación lateral / Aprendizaje (5 col en escritorio) */}
      <div className="ir-grid-12">
        <section className="col-7 ir-stack-6" aria-labelledby="cronologia-heading">
          <div className="ir-row-between">
            <div>
              <span className="ir-eyebrow">Diario de sesiones</span>
              <h2 id="cronologia-heading" className="ir-display-lg">
                Cronología en piel y papel
              </h2>
            </div>
            <button
              type="button"
              className="ir-btn ir-btn-secondary"
              onClick={() => openInlineCapture(null, 'salida')}
            >
              <Plus size={16} weight="bold" />
              Nueva sesión
            </button>
          </div>

          {trials.length === 0 ? (
            <div className="ir-card ir-stack-3">
              <p className="ir-meta">
                Todavía no hay ensayos cronometrados para esta fragancia. Inicia
                una prueba para comparar su apertura con el secado horas después.
              </p>
              <div>
                <button
                  type="button"
                  className="ir-btn ir-btn-primary"
                  onClick={() => openInlineCapture(null, 'salida')}
                >
                  Registrar primera impresión
                </button>
              </div>
            </div>
          ) : (
            trials.map((tr) => {
              const trObs = observations
                .filter((o) => o.ensayoId === tr.id)
                .sort((a, b) => {
                  const cmp = a.instante.localeCompare(b.instante);
                  return cmp !== 0 ? cmp : a.orden - b.orden;
                });

              const nextStage: EtapaObservacion = !trObs.some(
                (o) => o.etapa === 'evolucion'
              )
                ? 'evolucion'
                : 'secado';

              return (
                <article key={tr.id} className="ir-card ir-stack-4">
                  <div className="ir-row-between">
                    <div>
                      <span className="ir-eyebrow">
                        {formatSoporteLabel(tr.soporte)} ·{' '}
                        {tr.estado === 'abierto'
                          ? 'Ensayo abierto'
                          : 'Ensayo completado'}
                      </span>
                      <p className="ir-meta tabular">
                        Inicio {formatInstanteLegible(tr.fechaInicio)}
                        {tr.clima ? ` · Clima ${tr.clima}` : ''}
                        {tr.aireAcondicionado !== null
                          ? tr.aireAcondicionado
                            ? ' · Con A/C'
                            : ' · Sin A/C'
                          : ''}
                        {tr.ocasion ? ` · ${tr.ocasion}` : ''}
                      </p>
                    </div>

                    <div className="ir-row">
                      {tr.estado === 'abierto' ? (
                        <>
                          <button
                            type="button"
                            className="ir-btn ir-btn-primary"
                            style={{ minHeight: '38px', padding: '6px 14px' }}
                            onClick={() => openInlineCapture(tr.id, nextStage)}
                          >
                            Añadir observación
                          </button>
                          <button
                            type="button"
                            className="ir-btn ir-btn-ghost"
                            style={{ minHeight: '38px', fontSize: '13px' }}
                            onClick={() => void setTrialStatus(tr.id, 'cerrado')}
                          >
                            Cerrar sesión
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          className="ir-btn ir-btn-ghost"
                          style={{ minHeight: '38px', fontSize: '13px' }}
                          onClick={() => void setTrialStatus(tr.id, 'abierto')}
                        >
                          Reabrir para añadir nota
                        </button>
                      )}
                    </div>
                  </div>

                  <ol className="ir-timeline">
                    {trObs.map((obs) => {
                      const isEditing = editingObsId === obs.id;
                      return (
                        <li key={obs.id} className="ir-timeline-item">
                          <span
                            className={`ir-timeline-dot ${obs.etapa === 'secado' ? 'ir-timeline-dot-sage' : ''}`}
                            aria-hidden="true"
                          />
                          {isEditing ? (
                            <form
                              onSubmit={(e) =>
                                void handleSaveEditedObservation(e)
                              }
                              className="ir-stack-3"
                            >
                              {recoveryError && (
                                <div
                                  className="ir-alert ir-alert-error"
                                  role="alert"
                                >
                                  {recoveryError}
                                </div>
                              )}
                              <div className="ir-field">
                                <label
                                  htmlFor={`edit-frase-${obs.id}`}
                                  className="ir-label"
                                >
                                  Impresión literal
                                </label>
                                <textarea
                                  id={`edit-frase-${obs.id}`}
                                  className="ir-textarea"
                                  required
                                  value={editFrase}
                                  onChange={(e) => setEditFrase(e.target.value)}
                                />
                              </div>
                              <div className="ir-row">
                                <select
                                  aria-label="Etapa"
                                  className="ir-select"
                                  style={{ width: 'auto' }}
                                  value={editEtapa}
                                  onChange={(e) =>
                                    setEditEtapa(
                                      e.target.value as EtapaObservacion
                                    )
                                  }
                                >
                                  <option value="salida">Salida</option>
                                  <option value="evolucion">Evolución</option>
                                  <option value="secado">Secado</option>
                                </select>
                                <input
                                  type="datetime-local"
                                  aria-label="Fecha y hora"
                                  className="ir-input tabular"
                                  style={{ width: 'auto' }}
                                  value={editInstante}
                                  onChange={(e) =>
                                    setEditInstante(e.target.value)
                                  }
                                />
                                <input
                                  type="number"
                                  min="0"
                                  step="0.5"
                                  aria-label="Última detección en horas"
                                  placeholder="Horas detectado"
                                  className="ir-input tabular"
                                  style={{ width: '150px' }}
                                  value={editHoras}
                                  onChange={(e) => setEditHoras(e.target.value)}
                                />
                              </div>
                              <div className="ir-row">
                                <button
                                  type="submit"
                                  className="ir-btn ir-btn-primary"
                                >
                                  Guardar corrección
                                </button>
                                <button
                                  type="button"
                                  className="ir-btn ir-btn-secondary"
                                  onClick={() => setEditingObsId(null)}
                                >
                                  Cancelar
                                </button>
                              </div>
                            </form>
                          ) : (
                            <div className="ir-stack-2">
                              <div className="ir-row-between">
                                <span
                                  style={{
                                    fontWeight: 600,
                                    color:
                                      obs.etapa === 'secado'
                                        ? 'var(--isreal-sage)'
                                        : 'var(--accent)',
                                  }}
                                >
                                  {formatEtapaLabel(obs.etapa)} ·{' '}
                                  <span className="tabular">
                                    {formatInstanteLegible(obs.instante)}
                                  </span>
                                </span>
                                <button
                                  type="button"
                                  className="ir-btn ir-btn-ghost"
                                  style={{
                                    minHeight: '34px',
                                    padding: '2px 10px',
                                    fontSize: '13px',
                                  }}
                                  onClick={() => startEditingObservation(obs)}
                                >
                                  Editar
                                </button>
                              </div>
                              <p style={{ color: 'var(--ink)' }}>{obs.frase}</p>
                              {(obs.gusto !== null ||
                                obs.estela ||
                                obs.proyeccion ||
                                obs.ultimaDeteccionHoras !== null) && (
                                <p className="ir-meta tabular">
                                  {[
                                    obs.gusto !== null
                                      ? `Gusto ${obs.gusto}/5`
                                      : null,
                                    obs.estela ? `Estela ${obs.estela}` : null,
                                    obs.proyeccion
                                      ? `Proyección ${obs.proyeccion}`
                                      : null,
                                    obs.ultimaDeteccionHoras !== null
                                      ? `Detectado hasta ${obs.ultimaDeteccionHoras} h`
                                      : null,
                                  ]
                                    .filter(Boolean)
                                    .join(' · ')}
                                </p>
                              )}
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ol>
                </article>
              );
            })
          )}
        </section>

        {/* Columna lateral en escritorio: Comparación rápida apertura vs secado + Pregunta útil + Coordenadas Atlas */}
        <aside className="col-5 ir-stack-6">
          {/* Comparación directa de evolución dentro de la ficha */}
          {observations.length >= 2 && (
            <section className="ir-card ir-stack-3">
              <span className="ir-eyebrow">Contraste de evolución</span>
              <h3 className="ir-display-md">Primera impresión frente a secado</h3>
              {(() => {
                const ordered = [...observations].sort((a, b) => {
                  const cmp = a.instante.localeCompare(b.instante);
                  return cmp !== 0 ? cmp : a.orden - b.orden;
                });
                const first = ordered[0]!;
                const last = ordered[ordered.length - 1]!;
                return (
                  <div className="ir-stack-3">
                    <div
                      style={{
                        padding: '12px',
                        borderRadius: '10px',
                        background: 'var(--surface)',
                      }}
                    >
                      <p className="ir-meta tabular">
                        {formatEtapaLabel(first.etapa)} ·{' '}
                        {formatInstanteLegible(first.instante)}
                      </p>
                      <p style={{ marginTop: '4px' }}>“{first.frase}”</p>
                    </div>
                    <div
                      style={{
                        padding: '12px',
                        borderRadius: '10px',
                        background: 'var(--quote-bg)',
                        border: '1px solid var(--botanical-border)',
                      }}
                    >
                      <p className="ir-meta tabular">
                        {formatEtapaLabel(last.etapa)} ·{' '}
                        {formatInstanteLegible(last.instante)}
                      </p>
                      <p style={{ marginTop: '4px' }}>“{last.frase}”</p>
                    </div>
                  </div>
                );
              })()}
            </section>
          )}

          {/* Pregunta útil de aprendizaje (docs/PRODUCTO.md Hito 2) */}
          <section className="ir-card ir-stack-3">
            <div className="ir-row" style={{ gap: '8px' }}>
              <Lightbulb size={20} weight="duotone" color="var(--accent)" />
              <span className="ir-eyebrow">Pregunta de aprendizaje</span>
            </div>
            <h3 className="ir-display-md">{learningPrompt.pregunta}</h3>
            <p className="ir-meta">{learningPrompt.motivo}</p>
            <p style={{ fontSize: '14px', color: 'var(--isreal-sage)' }}>
              Próximo experimento: {learningPrompt.experimentoSugerido}
            </p>
          </section>

          {/* Calificación personal de ejes para el Atlas (sin inventar coordenadas) */}
          <section className="ir-card ir-stack-4">
            <div className="ir-row-between">
              <div>
                <span className="ir-eyebrow">Coordenadas personales</span>
                <h3 className="ir-display-md">Ejes y notas para el Atlas</h3>
              </div>
              <Link href="/atlas" className="ir-btn ir-btn-ghost">
                Ver mapa →
              </Link>
            </div>
            <p className="ir-meta">
              Califica solo lo que hayas percibido (1 a 5). Los ejes sin puntuar
              quedan como pendientes, nunca se inventan.
            </p>

            <div className="ir-stack-3">
              {(Object.keys(SENSORY_AXES_LABELS) as EjeSensorial[]).map(
                (axis) => {
                  const info = SENSORY_AXES_LABELS[axis];
                  const val = fragrance.ejesSensoriales[axis];
                  return (
                    <div key={axis} className="ir-row-between">
                      <label htmlFor={`axis-${axis}`} style={{ fontSize: '14px' }}>
                        <strong>{info.titulo}</strong>{' '}
                        <span className="ir-meta">
                          ({info.bajo} → {info.alto})
                        </span>
                      </label>
                      <select
                        id={`axis-${axis}`}
                        className="ir-select tabular"
                        style={{ width: '132px', minHeight: '38px', paddingBlock: '4px' }}
                        value={val !== undefined ? String(val) : ''}
                        onChange={(e) =>
                          void handleAxisChange(axis, e.target.value)
                        }
                      >
                        <option value="">Sin calificar</option>
                        <option value="1">1 · Bajo</option>
                        <option value="2">2</option>
                        <option value="3">3 · Medio</option>
                        <option value="4">4</option>
                        <option value="5">5 · Alto</option>
                      </select>
                    </div>
                  );
                }
              )}
            </div>

            <hr className="ir-divider" style={{ marginBlock: '4px' }} />

            <details>
              <summary
                className="ir-label"
                style={{ cursor: 'pointer', paddingBlock: '4px' }}
              >
                Ajustar matices Micro personales (12 facetas finas)
              </summary>
              <div className="ir-stack-2" style={{ marginTop: '12px' }}>
                {MICRO_FACETS.map((mf) => {
                  const currentVal = fragrance.maticesMicro?.[mf.key];
                  return (
                    <div key={mf.key} className="ir-row-between">
                      <label htmlFor={`micro-${mf.key}`} style={{ fontSize: '13.5px' }}>
                        {mf.label}
                      </label>
                      <select
                        id={`micro-${mf.key}`}
                        className="ir-select tabular"
                        style={{
                          width: '120px',
                          minHeight: '34px',
                          paddingBlock: '2px',
                          fontSize: '13.5px',
                        }}
                        value={currentVal !== undefined ? String(currentVal) : ''}
                        onChange={(e) =>
                          void handleMicroChange(mf.key, e.target.value)
                        }
                      >
                        <option value="">Sin dato</option>
                        <option value="1">1</option>
                        <option value="2">2</option>
                        <option value="3">3</option>
                        <option value="4">4</option>
                        <option value="5">5</option>
                      </select>
                    </div>
                  );
                })}
              </div>
            </details>

            <hr className="ir-divider" style={{ marginBlock: '4px' }} />

            <form
              onSubmit={(e) => void handleAddDescriptor(e)}
              className="ir-stack-3"
            >
              <p className="ir-label">Vincular nota o materia prima con fuente</p>
              <div className="ir-row">
                <input
                  className="ir-input"
                  style={{ flex: 1, minWidth: '140px' }}
                  placeholder="Ej. Vetiver, Té negro..."
                  value={newDescTerm}
                  onChange={(e) => setNewDescTerm(e.target.value)}
                />
                <select
                  aria-label="Naturaleza del descriptor"
                  className="ir-select"
                  style={{ width: 'auto' }}
                  value={newDescTipo}
                  onChange={(e) =>
                    setNewDescTipo(e.target.value as TipoDescriptor)
                  }
                >
                  <option value="percepcion_personal">Percepción personal</option>
                  <option value="materia_prima">Materia prima</option>
                  <option value="nota_comercial">Nota comercial</option>
                </select>
              </div>
              <div className="ir-row">
                <input
                  aria-label="Fuente"
                  className="ir-input"
                  style={{ flex: 1 }}
                  placeholder="Fuente (ej. Muñeca propia, dossier oficial)"
                  value={newDescFuente}
                  onChange={(e) => setNewDescFuente(e.target.value)}
                />
                <button type="submit" className="ir-btn ir-btn-secondary">
                  Vincular
                </button>
              </div>
            </form>

            {fragrance.descriptores.length > 0 && (
              <div className="ir-row" style={{ gap: '8px' }}>
                {fragrance.descriptores.map((d, idx) => (
                  <span key={`${d.termino}-${idx}`} className="ir-badge">
                    {d.termino} · {d.tipo.replace('_', ' ')} ({d.fuente})
                  </span>
                ))}
              </div>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
