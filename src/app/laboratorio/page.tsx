'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowsLeftRight,
  Compass,
  Copy,
  Flask,
  WarningCircle,
} from '@phosphor-icons/react';
import { getLocalDateTimeValue, useLab } from '../../context/LabContext';
import {
  findSimilarFragrances,
  type FragranceDerivedSummary,
} from '../../domain/search';
import { buildComparisonMatrix } from '../../domain/learning';
import { computeOptionalAdvisorScore } from '../../domain/radar';
import {
  OlfactoryRadarChart,
  type RadarSeries,
} from '../../components/OlfactoryRadarChart';
import {
  formatEtapaLabel,
  formatInstanteLegible,
} from '../../components/StatusBadges';
import type {
  ClimaPrueba,
  EtapaObservacion,
  NivelEstela,
  NivelProyeccion,
  SoportePrueba,
  TrialDraft,
} from '../../domain/types';

interface CaptureEditorProps {
  isNewFragrance: boolean;
  selectedFragId: string;
  selectedSummary: FragranceDerivedSummary | null;
  paramEnsayoId: string;
  paramEtapa: EtapaObservacion | null;
  paramNuevoNombre: string;
  existingDraft: TrialDraft | undefined;
  onSwitchToExistingFragrance: (fragId: string) => void;
  onToggleNewMode: () => void;
}

function CaptureEditorForm({
  isNewFragrance,
  selectedFragId,
  selectedSummary,
  paramEnsayoId,
  paramEtapa,
  paramNuevoNombre,
  existingDraft,
  onSwitchToExistingFragrance,
  onToggleNewMode,
}: CaptureEditorProps) {
  const router = useRouter();
  const {
    summaries,
    snapshot,
    recordTrialObservation,
    saveDraft,
    discardDraft,
    clearError,
  } = useLab();

  const activeDraftKey = isNewFragrance
    ? '__nueva__'
    : selectedFragId || '__nueva__';

  const defaultTrialId = isNewFragrance
    ? ''
    : paramEnsayoId || selectedSummary?.openTrial?.id || '';

  const defaultStage: EtapaObservacion = (() => {
    if (paramEtapa) return paramEtapa;
    if (existingDraft?.frase.trim()) return existingDraft.etapa;
    if (!isNewFragrance && selectedSummary?.openTrial) {
      const hasEvol = selectedSummary.observations.some(
        (o) =>
          o.ensayoId === selectedSummary.openTrial?.id &&
          o.etapa === 'evolucion'
      );
      return hasEvol ? 'secado' : 'evolucion';
    }
    return 'salida';
  })();

  const [selectedTrialId, setSelectedTrialId] = useState(defaultTrialId);
  const [nombreNueva, setNombreNueva] = useState(
    existingDraft?.nombreNuevaFragancia || paramNuevoNombre
  );
  const [marcaNueva, setMarcaNueva] = useState(
    existingDraft?.marcaNuevaFragancia || ''
  );
  const [versionNueva, setVersionNueva] = useState(
    existingDraft?.versionNuevaFragancia || ''
  );
  const [acknowledgedDistinctVersion, setAcknowledgedDistinctVersion] =
    useState(false);

  const [frase, setFrase] = useState(existingDraft?.frase ?? '');
  const [etapa, setEtapa] = useState<EtapaObservacion>(defaultStage);
  const [soporte, setSoporte] = useState<SoportePrueba>(
    existingDraft?.soporte ?? 'piel'
  );
  const [instante, setInstante] = useState(
    () => existingDraft?.instante || getLocalDateTimeValue()
  );
  const [clima, setClima] = useState<ClimaPrueba | ''>(
    existingDraft?.clima ?? ''
  );
  const [aireAcondicionado, setAireAcondicionado] = useState<'' | 'si' | 'no'>(
    existingDraft?.aireAcondicionado === true
      ? 'si'
      : existingDraft?.aireAcondicionado === false
        ? 'no'
        : ''
  );
  const [ocasion, setOcasion] = useState(existingDraft?.ocasion ?? '');
  const [gusto, setGusto] = useState(
    existingDraft?.gusto !== null && existingDraft?.gusto !== undefined
      ? String(existingDraft.gusto)
      : ''
  );
  const [estela, setEstela] = useState<NivelEstela | ''>(
    existingDraft?.estela ?? ''
  );
  const [proyeccion, setProyeccion] = useState<NivelProyeccion | ''>(
    existingDraft?.proyeccion ?? ''
  );
  const [ultimaDeteccionHoras, setUltimaDeteccionHoras] = useState(
    existingDraft?.ultimaDeteccionHoras ?? ''
  );

  const [cancelPromptOpen, setCancelPromptOpen] = useState(false);
  const [restoredDraftBanner, setRestoredDraftBanner] = useState(
    Boolean(existingDraft && existingDraft.frase.trim().length > 0)
  );
  const [saveError, setSaveError] = useState<string | null>(null);
  const [copiedErrorText, setCopiedErrorText] = useState(false);

  const persistCurrentDraft = async (nextPhrase: string) => {
    if (!activeDraftKey) return;
    if (!nextPhrase.trim() && !nombreNueva.trim()) return;
    const draft: TrialDraft = {
      key: activeDraftKey,
      fraganciaId: isNewFragrance ? null : selectedFragId || null,
      ensayoId: selectedTrialId || null,
      nombreNuevaFragancia: isNewFragrance ? nombreNueva : '',
      marcaNuevaFragancia: isNewFragrance ? marcaNueva : '',
      versionNuevaFragancia: isNewFragrance ? versionNueva : '',
      soporte,
      etapa,
      instante,
      frase: nextPhrase,
      clima: clima || null,
      aireAcondicionado:
        aireAcondicionado === '' ? null : aireAcondicionado === 'si',
      ocasion,
      gusto: gusto ? Number(gusto) : null,
      estela: estela || null,
      proyeccion: proyeccion || null,
      ultimaDeteccionHoras,
      updatedAt: new Date().toISOString(),
    };
    try {
      await saveDraft(draft);
    } catch {
      // Si falla almacenamiento del borrador, conservamos el texto en pantalla
    }
  };

  const similarExisting = useMemo(() => {
    if (!isNewFragrance || acknowledgedDistinctVersion) return [];
    return findSimilarFragrances(nombreNueva, snapshot.fragrances);
  }, [
    isNewFragrance,
    acknowledgedDistinctVersion,
    nombreNueva,
    snapshot.fragrances,
  ]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveError(null);
    try {
      const result = await recordTrialObservation({
        fraganciaId: isNewFragrance ? null : selectedFragId,
        nuevaFragancia: isNewFragrance
          ? {
              nombre: nombreNueva,
              marca: marcaNueva,
              version: versionNueva,
            }
          : null,
        ensayoId: isNewFragrance ? null : selectedTrialId || null,
        soporte,
        etapa,
        instante,
        frase,
        clima: clima || null,
        aireAcondicionado:
          aireAcondicionado === '' ? null : aireAcondicionado === 'si',
        ocasion: ocasion.trim() || null,
        gusto: gusto ? Number(gusto) : null,
        estela: estela || null,
        proyeccion: proyeccion || null,
        ultimaDeteccionHoras:
          ultimaDeteccionHoras.trim() !== ''
            ? Number(ultimaDeteccionHoras)
            : null,
      });
      router.push(`/ficha/${encodeURIComponent(result.fraganciaId)}`);
    } catch (err) {
      clearError();
      setSaveError(
        err instanceof Error
          ? err.message
          : 'No fue posible guardar la observación.'
      );
    }
  };

  const handleCancelClick = () => {
    if (frase.trim().length > 0) {
      setCancelPromptOpen(true);
    } else {
      router.back();
    }
  };

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="ir-card ir-stack-6"
      style={{ maxWidth: '820px' }}
    >
      {restoredDraftBanner && (
        <div className="ir-alert ir-alert-success ir-row-between" role="status">
          <span>
            Recuperamos el borrador pendiente asociado a esta fragancia.
          </span>
          <button
            type="button"
            className="ir-btn ir-btn-secondary"
            style={{ minHeight: '34px', padding: '4px 12px' }}
            onClick={() => {
              void discardDraft(activeDraftKey);
              setFrase('');
              setRestoredDraftBanner(false);
            }}
          >
            Descartar borrador
          </button>
        </div>
      )}

      {saveError && (
        <div className="ir-alert ir-alert-error ir-stack-3" role="alert">
          <p>{saveError}</p>
          {frase.trim().length > 0 && (
            <div className="ir-row">
              <button
                type="button"
                className="ir-btn ir-btn-secondary"
                onClick={() => {
                  void navigator.clipboard?.writeText(frase);
                  setCopiedErrorText(true);
                }}
              >
                <Copy size={16} weight="duotone" />
                {copiedErrorText
                  ? 'Observación copiada'
                  : 'Copiar mi texto para no perderlo'}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Selección de fragancia existente o alta manual rápida (solo nombre + impresión) */}
      <div className="ir-stack-3">
        <div className="ir-row-between">
          <span className="ir-label">Fragancia a ensayar</span>
          {summaries.length > 0 && (
            <button
              type="button"
              className="ir-btn ir-btn-ghost"
              style={{ minHeight: '36px', fontSize: '14px' }}
              onClick={onToggleNewMode}
            >
              {isNewFragrance
                ? 'Elegir una de mi colección'
                : '+ Agregar fragancia nueva'}
            </button>
          )}
        </div>

        {!isNewFragrance && summaries.length > 0 ? (
          <div className="ir-stack-3">
            <select
              aria-label="Seleccionar fragancia existente"
              className="ir-select"
              value={selectedFragId}
              onChange={(e) => onSwitchToExistingFragrance(e.target.value)}
            >
              {summaries.map((s) => (
                <option key={s.fragrance.id} value={s.fragrance.id}>
                  {s.fragrance.nombre}
                  {s.fragrance.marca ? ` — ${s.fragrance.marca}` : ''}
                  {s.openTrial ? ' (ensayo abierto)' : ''}
                </option>
              ))}
            </select>

            {selectedSummary?.openTrial && (
              <div className="ir-row">
                <button
                  type="button"
                  className="ir-chip"
                  aria-pressed={
                    selectedTrialId === selectedSummary.openTrial.id
                  }
                  onClick={() =>
                    setSelectedTrialId(selectedSummary.openTrial!.id)
                  }
                >
                  Continuar ensayo abierto (
                  {formatInstanteLegible(selectedSummary.openTrial.fechaInicio)}
                  )
                </button>
                <button
                  type="button"
                  className="ir-chip"
                  aria-pressed={selectedTrialId === ''}
                  onClick={() => {
                    setSelectedTrialId('');
                    setEtapa('salida');
                  }}
                >
                  Iniciar sesión nueva independiente
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="ir-stack-3">
            <div className="ir-field">
              <label htmlFor="lab-new-name" className="ir-label">
                Nombre de la nueva fragancia (solo nombre e impresión bastan)
              </label>
              <input
                id="lab-new-name"
                className="ir-input"
                required
                placeholder="Ej. Té del Bosque Nocturno"
                value={nombreNueva}
                onChange={(e) => {
                  setNombreNueva(e.target.value);
                  setAcknowledgedDistinctVersion(false);
                }}
              />
            </div>

            {similarExisting.length > 0 && (
              <div
                className="ir-alert ir-stack-3"
                style={{ borderColor: 'var(--gold-border)' }}
              >
                <p className="ir-row" style={{ gap: '8px', fontWeight: 600 }}>
                  <WarningCircle
                    size={18}
                    weight="duotone"
                    color="var(--accent)"
                  />
                  Encontramos nombres parecidos en tu archivo:
                </p>
                <div className="ir-row">
                  {similarExisting.map((sim) => (
                    <button
                      key={sim.id}
                      type="button"
                      className="ir-btn ir-btn-botanical"
                      onClick={() => onSwitchToExistingFragrance(sim.id)}
                    >
                      Vincular a “{sim.nombre}”
                    </button>
                  ))}
                  <button
                    type="button"
                    className="ir-btn ir-btn-secondary"
                    onClick={() => setAcknowledgedDistinctVersion(true)}
                  >
                    Crear como versión distinta
                  </button>
                </div>
              </div>
            )}

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                gap: '12px',
              }}
            >
              <input
                aria-label="Casa o marca opcional"
                className="ir-input"
                placeholder="Casa / marca (opcional)"
                value={marcaNueva}
                onChange={(e) => setMarcaNueva(e.target.value)}
              />
              <input
                aria-label="Versión o concentración opcional"
                className="ir-input"
                placeholder="Versión / concentración (opcional)"
                value={versionNueva}
                onChange={(e) => setVersionNueva(e.target.value)}
              />
            </div>
          </div>
        )}
      </div>

      {/* Campo de texto PRIMERO antes de opciones secundarias (docs/DISENO.md) */}
      <div className="ir-field">
        <label htmlFor="lab-frase" className="ir-label">
          Tu observación literal
        </label>
        <textarea
          id="lab-frase"
          className="ir-textarea"
          required
          placeholder="Escribe una frase honesta sobre cómo huele y evoluciona..."
          value={frase}
          onChange={(e) => {
            setFrase(e.target.value);
            void persistCurrentDraft(e.target.value);
          }}
        />
      </div>

      {/* Etapa en un solo toque */}
      <div className="ir-field">
        <span className="ir-label">Etapa del ensayo</span>
        <div className="ir-row" role="group" aria-label="Etapa">
          {(['salida', 'evolucion', 'secado'] as const).map((st) => (
            <button
              key={st}
              type="button"
              className="ir-chip"
              aria-pressed={etapa === st}
              onClick={() => setEtapa(st)}
            >
              {formatEtapaLabel(st)}
            </button>
          ))}
        </div>
      </div>

      <div className="ir-row">
        <button type="submit" className="ir-btn ir-btn-primary">
          Guardar en el cuaderno
        </button>
        <button
          type="button"
          className="ir-btn ir-btn-secondary"
          onClick={handleCancelClick}
        >
          Cancelar
        </button>
      </div>

      {cancelPromptOpen && (
        <div
          className="ir-alert ir-stack-3"
          role="dialog"
          aria-label="Borrador sin publicar"
        >
          <p>
            Tienes texto escrito en este borrador. ¿Deseas conservarlo para
            retomar más tarde en esta misma fragancia o descartarlo?
          </p>
          <div className="ir-row">
            <button
              type="button"
              className="ir-btn ir-btn-botanical"
              onClick={() => {
                void persistCurrentDraft(frase).then(() => router.back());
              }}
            >
              Guardar borrador y salir
            </button>
            <button
              type="button"
              className="ir-btn ir-btn-danger"
              onClick={() => {
                void discardDraft(activeDraftKey).then(() => {
                  setFrase('');
                  router.back();
                });
              }}
            >
              Descartar cambios
            </button>
            <button
              type="button"
              className="ir-btn ir-btn-ghost"
              onClick={() => setCancelPromptOpen(false)}
            >
              Seguir escribiendo
            </button>
          </div>
        </div>
      )}

      <hr className="ir-divider" style={{ marginBlock: '4px' }} />

      <div className="ir-stack-4">
        <span className="ir-eyebrow">
          Contexto y rendimiento (opcionales · vacíos se guardan como
          desconocidos)
        </span>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
            gap: '16px',
          }}
        >
          <div className="ir-field">
            <label htmlFor="lab-soporte" className="ir-label">
              Soporte de prueba
            </label>
            <select
              id="lab-soporte"
              className="ir-select"
              value={soporte}
              onChange={(e) => setSoporte(e.target.value as SoportePrueba)}
            >
              <option value="piel">En piel</option>
              <option value="papel">En papel</option>
              <option value="sin_registrar">Sin registrar</option>
            </select>
          </div>

          <div className="ir-field">
            <label htmlFor="lab-instante" className="ir-label">
              Fecha y hora (editable)
            </label>
            <input
              id="lab-instante"
              type="datetime-local"
              className="ir-input tabular"
              value={instante}
              onChange={(e) => setInstante(e.target.value)}
            />
          </div>

          <div className="ir-field">
            <label htmlFor="lab-clima" className="ir-label">
              Clima / temperatura
            </label>
            <select
              id="lab-clima"
              className="ir-select"
              value={clima}
              onChange={(e) => setClima(e.target.value as ClimaPrueba | '')}
            >
              <option value="">Sin registrar</option>
              <option value="frio">Frío</option>
              <option value="templado">Templado</option>
              <option value="calido">Cálido</option>
            </select>
          </div>

          <div className="ir-field">
            <label htmlFor="lab-ac" className="ir-label">
              Aire acondicionado
            </label>
            <select
              id="lab-ac"
              className="ir-select"
              value={aireAcondicionado}
              onChange={(e) =>
                setAireAcondicionado(e.target.value as '' | 'si' | 'no')
              }
            >
              <option value="">Desconocido</option>
              <option value="no">Sin aire acondicionado</option>
              <option value="si">Con aire acondicionado</option>
            </select>
          </div>

          <div className="ir-field">
            <label htmlFor="lab-ocasion" className="ir-label">
              Ocasión o lugar
            </label>
            <input
              id="lab-ocasion"
              className="ir-input"
              placeholder="Ej. Caminata nocturna, estudio"
              value={ocasion}
              onChange={(e) => setOcasion(e.target.value)}
            />
          </div>

          <div className="ir-field">
            <label htmlFor="lab-gusto" className="ir-label">
              Disfrute personal (1–5)
            </label>
            <select
              id="lab-gusto"
              className="ir-select"
              value={gusto}
              onChange={(e) => setGusto(e.target.value)}
            >
              <option value="">Sin calificar</option>
              <option value="5">5 · Extraordinaria</option>
              <option value="4">4 · Me gusta mucho</option>
              <option value="3">3 · Correcta</option>
              <option value="2">2 · Dudosa</option>
              <option value="1">1 · Desagradable</option>
            </select>
          </div>

          <div className="ir-field">
            <label htmlFor="lab-estela" className="ir-label">
              Estela percibida
            </label>
            <select
              id="lab-estela"
              className="ir-select"
              value={estela}
              onChange={(e) => setEstela(e.target.value as NivelEstela | '')}
            >
              <option value="">Sin registrar</option>
              <option value="intima">Íntima (a ras de piel)</option>
              <option value="moderada">Moderada</option>
              <option value="amplia">Amplia</option>
            </select>
          </div>

          <div className="ir-field">
            <label htmlFor="lab-proyeccion" className="ir-label">
              Proyección
            </label>
            <select
              id="lab-proyeccion"
              className="ir-select"
              value={proyeccion}
              onChange={(e) =>
                setProyeccion(e.target.value as NivelProyeccion | '')
              }
            >
              <option value="">Sin registrar</option>
              <option value="corta">Corta</option>
              <option value="media">Media</option>
              <option value="alta">Alta</option>
            </select>
          </div>

          <div className="ir-field">
            <label htmlFor="lab-horas" className="ir-label">
              Última detección (horas)
            </label>
            <input
              id="lab-horas"
              type="number"
              min="0"
              step="0.5"
              className="ir-input tabular"
              placeholder="Ej. 6.5"
              value={ultimaDeteccionHoras}
              onChange={(e) => setUltimaDeteccionHoras(e.target.value)}
            />
          </div>
        </div>
      </div>
    </form>
  );
}

export default function LaboratorioPage() {
  const searchParams = useSearchParams();
  const { hydrated, summaries, snapshot } = useLab();

  const vista =
    searchParams.get('vista') === 'comparar' ? 'comparar' : 'captura';
  const paramFragId = searchParams.get('fraganciaId') ?? '';
  const paramEnsayoId = searchParams.get('ensayoId') ?? '';
  const paramEtapa = searchParams.get('etapa') as EtapaObservacion | null;
  const paramNuevoNombre = searchParams.get('nuevoNombre') ?? '';
  const paramCompareA = searchParams.get('a') ?? '';

  const [modeChoice, setModeChoice] = useState<'auto' | 'new' | 'existing'>(
    'auto'
  );
  const [manualFragId, setManualFragId] = useState<string | null>(null);
  const [manualCompareIds, setManualCompareIds] = useState<string[] | null>(
    null
  );
  const [mobilePairOffset, setMobilePairOffset] = useState(0);
  const [showWeightedScoring, setShowWeightedScoring] = useState(false);
  const [scoreInputs, setScoreInputs] = useState<
    Record<
      string,
      {
        afinidad: string;
        complementariedad: string;
        rendimiento: string;
        valor: string;
      }
    >
  >({});

  const isNewFragrance =
    summaries.length === 0
      ? true
      : modeChoice === 'new'
        ? true
        : modeChoice === 'existing'
          ? false
          : Boolean(paramNuevoNombre);

  const selectedFragId =
    manualFragId ?? (paramFragId || summaries[0]?.fragrance.id || '');

  const selectedSummary = useMemo(
    () => summaries.find((s) => s.fragrance.id === selectedFragId) ?? null,
    [summaries, selectedFragId]
  );

  const defaultCompareIds = useMemo(() => {
    const defaults: string[] = [];
    if (
      paramCompareA &&
      summaries.some((s) => s.fragrance.id === paramCompareA)
    ) {
      defaults.push(paramCompareA);
    }
    for (const s of summaries) {
      if (defaults.length >= 2) break;
      if (!defaults.includes(s.fragrance.id)) {
        defaults.push(s.fragrance.id);
      }
    }
    return defaults;
  }, [summaries, paramCompareA]);

  const compareIds = manualCompareIds ?? defaultCompareIds;

  if (!hydrated) {
    return <p className="ir-meta">Preparando mesa de laboratorio...</p>;
  }

  const activeDraftKey = isNewFragrance
    ? '__nueva__'
    : selectedFragId || '__nueva__';
  const existingDraft = snapshot.drafts.find((d) => d.key === activeDraftKey);

  const toggleCompareSelection = (id: string) => {
    if (compareIds.includes(id)) {
      setManualCompareIds(compareIds.filter((x) => x !== id));
    } else if (compareIds.length < 3) {
      setManualCompareIds([...compareIds, id]);
    }
  };

  const selectedForCompare = compareIds
    .map((id) => summaries.find((s) => s.fragrance.id === id))
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  const matrix = buildComparisonMatrix(selectedForCompare);

  const compareColors = ['#00C896', '#4F6DFF', '#E89B28'];
  const compareRadarSeries: RadarSeries[] = selectedForCompare.map((s, idx) => {
    const hasPersonalMacro = Object.keys(s.fragrance.ejesSensoriales).length > 0;
    const hasPersonalMicro =
      Object.keys(s.fragrance.maticesMicro ?? {}).length > 0;
    return {
      id: s.fragrance.id,
      label: s.fragrance.nombre,
      color: compareColors[idx % compareColors.length]!,
      fillOpacity: 0.2,
      dashed: !hasPersonalMacro && Boolean(s.fragrance.perfilReferencia),
      macro: hasPersonalMacro
        ? s.fragrance.ejesSensoriales
        : (s.fragrance.perfilReferencia?.macro ?? {}),
      micro: hasPersonalMicro
        ? (s.fragrance.maticesMicro ?? {})
        : (s.fragrance.perfilReferencia?.micro ?? {}),
    };
  });

  const updateScoreInput = (
    fragId: string,
    field: 'afinidad' | 'complementariedad' | 'rendimiento' | 'valor',
    val: string
  ) => {
    setScoreInputs((prev) => ({
      ...prev,
      [fragId]: {
        afinidad: prev[fragId]?.afinidad ?? '',
        complementariedad: prev[fragId]?.complementariedad ?? '',
        rendimiento: prev[fragId]?.rendimiento ?? '',
        valor: prev[fragId]?.valor ?? '',
        [field]: val,
      },
    }));
  };

  return (
    <div className="ir-stack-6">
      <header className="ir-row-between">
        <div>
          <span className="ir-eyebrow">Mesa de trabajo</span>
          <h1 className="ir-display-lg">Laboratorio y aprendizaje</h1>
        </div>

        <div className="ir-row">
          <Link
            href="/laboratorio"
            className="ir-chip"
            aria-pressed={vista === 'captura'}
          >
            <Flask size={18} weight="duotone" aria-hidden="true" />
            Registrar prueba
          </Link>
          <Link
            href="/laboratorio?vista=comparar"
            className="ir-chip"
            aria-pressed={vista === 'comparar'}
          >
            <ArrowsLeftRight size={18} weight="duotone" aria-hidden="true" />
            Comparar (2–3)
          </Link>
          <Link href="/atlas" className="ir-chip">
            <Compass size={18} weight="duotone" aria-hidden="true" />
            Atlas y mapa
          </Link>
        </div>
      </header>

      {vista === 'comparar' ? (
        <section className="ir-stack-6" aria-label="Comparador de fragancias">
          <div className="ir-card ir-stack-3">
            <h2 className="ir-display-md">
              Selecciona dos o tres fragancias para contrastar
            </h2>
            <p className="ir-meta">
              Se conservan tus frases literales y se distingue el disfrute
              personal del rendimiento observado. Cada hallazgo enlaza a su ficha
              original.
            </p>
            {summaries.length < 2 ? (
              <p className="ir-meta">
                Necesitas al menos dos fragancias registradas o importadas para
                usar el comparador.
              </p>
            ) : (
              <div className="ir-row">
                {summaries
                  .filter((s) => !s.fragrance.esSugerenciaAsistente)
                  .slice(0, 18)
                  .map((s) => {
                    const active = compareIds.includes(s.fragrance.id);
                    return (
                      <button
                        key={s.fragrance.id}
                        type="button"
                        className="ir-chip"
                        aria-pressed={active}
                        onClick={() => toggleCompareSelection(s.fragrance.id)}
                      >
                        {s.fragrance.nombre}
                      </button>
                    );
                  })}
              </div>
            )}
          </div>

          {matrix.columns.length >= 2 && (
            <>
              {/* Radar superpuesto de 2 a 3 perfumes (Macro ↔ Micro) */}
              <div className="ir-card">
                <OlfactoryRadarChart
                  series={compareRadarSeries}
                  title="Superposición en radar (Macro ↔ Micro)"
                  subtitle="Compara visualmente el solapamiento entre fragancias: línea sólida = tu percepción en piel; punteada = ficha documentada."
                  avoidTerms={
                    snapshot.meta.preferenciasEstructuradas?.evitar ?? []
                  }
                />
              </div>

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

              <div className="ir-card" style={{ overflowX: 'auto', padding: 0 }}>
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
                        position: 'sticky',
                        top: 0,
                        background: 'var(--raised)',
                        borderBottom: '1px solid var(--rule)',
                      }}
                    >
                      <th
                        style={{
                          textAlign: 'left',
                          padding: '16px',
                          width: '150px',
                          fontSize: '13px',
                          color: 'var(--accent)',
                          textTransform: 'uppercase',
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
                        label: 'Contexto',
                        render: (c: (typeof matrix.columns)[number]) => (
                          <span className="ir-meta">{c.contextLabel}</span>
                        ),
                      },
                      {
                        label: 'Apertura (Salida)',
                        render: (c: (typeof matrix.columns)[number]) =>
                          c.aperturaObs ? (
                            <Link
                              href={`/ficha/${encodeURIComponent(c.summary.fragrance.id)}`}
                            >
                              “{c.aperturaObs.frase}”
                              <span
                                className="ir-meta tabular"
                                style={{ display: 'block', marginTop: '4px' }}
                              >
                                {formatInstanteLegible(c.aperturaObs.instante)}
                              </span>
                            </Link>
                          ) : (
                            <span className="ir-meta">
                              {c.summary.fragrance.experienciaOriginal ??
                                'Sin salida cronometrada'}
                            </span>
                          ),
                      },
                      {
                        label: 'Evolución',
                        render: (c: (typeof matrix.columns)[number]) =>
                          c.evolucionObs ? (
                            <Link
                              href={`/ficha/${encodeURIComponent(c.summary.fragrance.id)}`}
                            >
                              “{c.evolucionObs.frase}”
                            </Link>
                          ) : (
                            <span className="ir-meta">
                              Sin registro intermedio
                            </span>
                          ),
                      },
                      {
                        label: 'Secado',
                        render: (c: (typeof matrix.columns)[number]) =>
                          c.secadoObs ? (
                            <Link
                              href={`/ficha/${encodeURIComponent(c.summary.fragrance.id)}`}
                              style={{ color: 'var(--isreal-sage)' }}
                            >
                              “{c.secadoObs.frase}”
                              <span
                                className="ir-meta tabular"
                                style={{ display: 'block', marginTop: '4px' }}
                              >
                                {formatInstanteLegible(c.secadoObs.instante)}
                              </span>
                            </Link>
                          ) : (
                            <span className="ir-meta">Pendiente de anotar</span>
                          ),
                      },
                      {
                        label: 'Disfrute frente a rendimiento',
                        render: (c: (typeof matrix.columns)[number]) => (
                          <div className="ir-stack-2">
                            <span>{c.disfruteTexto}</span>
                            <span className="ir-meta">{c.rendimientoTexto}</span>
                          </div>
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
                            fontSize: '14px',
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
                            (idx < mobilePairOffset ||
                              idx > mobilePairOffset + 1)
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
              </div>

              <div className="ir-card ir-stack-3">
                <div className="ir-row-between">
                  <span className="ir-eyebrow">Síntesis y próxima prueba</span>
                  <button
                    type="button"
                    className="ir-chip"
                    aria-pressed={showWeightedScoring}
                    onClick={() => setShowWeightedScoring(!showWeightedScoring)}
                  >
                    Ponderación opcional (35/30/20/15)
                  </button>
                </div>
                <p>
                  <strong>Diferencias y validez metodológica:</strong>{' '}
                  {matrix.diferenciasObservadas}
                </p>
                <p style={{ color: 'var(--isreal-sage)' }}>
                  <strong>Próxima prueba sugerida:</strong>{' '}
                  {matrix.proximaPruebaRecomendada}
                </p>

                {showWeightedScoring && (
                  <div
                    className="ir-stack-4"
                    style={{
                      marginTop: '12px',
                      paddingTop: '16px',
                      borderTop: '1px solid var(--rule)',
                    }}
                  >
                    <p className="ir-meta">
                      Ponderación orientativa del asesor: 35 % Afinidad · 30 %
                      Complementariedad · 20 % Rendimiento · 15 % Valor (0–10).
                      Si falta un dato, no se calcula un total artificial.
                    </p>
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns:
                          'repeat(auto-fit, minmax(240px, 1fr))',
                        gap: '16px',
                      }}
                    >
                      {selectedForCompare.map((s) => {
                        const cur = scoreInputs[s.fragrance.id] ?? {
                          afinidad: '',
                          complementariedad: '',
                          rendimiento: '',
                          valor: '',
                        };
                        const parseNum = (v: string) =>
                          v.trim() === '' ? null : Math.max(0, Math.min(10, Number(v)));
                        const scored = computeOptionalAdvisorScore({
                          afinidad: parseNum(cur.afinidad),
                          complementariedad: parseNum(cur.complementariedad),
                          rendimiento: parseNum(cur.rendimiento),
                          valor: parseNum(cur.valor),
                        });

                        return (
                          <div
                            key={s.fragrance.id}
                            style={{
                              padding: '16px',
                              borderRadius: '14px',
                              background: 'var(--input-bg)',
                              border: '1px solid var(--rule)',
                            }}
                            className="ir-stack-3"
                          >
                            <p style={{ fontWeight: 600 }}>
                              {s.fragrance.nombre}
                            </p>
                            {(
                              [
                                ['afinidad', 'Afinidad (35%)'],
                                ['complementariedad', 'Complementariedad (30%)'],
                                ['rendimiento', 'Rendimiento (20%)'],
                                ['valor', 'Valor / precio (15%)'],
                              ] as const
                            ).map(([field, lbl]) => (
                              <div key={field} className="ir-row-between">
                                <label
                                  htmlFor={`sc-${s.fragrance.id}-${field}`}
                                  className="ir-meta"
                                >
                                  {lbl}
                                </label>
                                <input
                                  id={`sc-${s.fragrance.id}-${field}`}
                                  type="number"
                                  min="0"
                                  max="10"
                                  step="0.5"
                                  placeholder="0–10"
                                  className="ir-input tabular"
                                  style={{
                                    width: '84px',
                                    minHeight: '34px',
                                    padding: '4px 8px',
                                  }}
                                  value={cur[field]}
                                  onChange={(e) =>
                                    updateScoreInput(
                                      s.fragrance.id,
                                      field,
                                      e.target.value
                                    )
                                  }
                                />
                              </div>
                            ))}
                            <div
                              style={{
                                paddingTop: '8px',
                                borderTop: '1px solid var(--rule)',
                              }}
                            >
                              {scored.totalPonderado !== null ? (
                                <p className="tabular">
                                  Total ponderado:{' '}
                                  <strong style={{ color: 'var(--accent)' }}>
                                    {scored.totalPonderado} / 10
                                  </strong>
                                </p>
                              ) : (
                                <p className="ir-meta" style={{ fontSize: '12.5px' }}>
                                  Comparación cualitativa (faltan:{' '}
                                  {scored.faltantes.join(', ')})
                                </p>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </section>
      ) : (
        <CaptureEditorForm
          key={`${activeDraftKey}:${paramEnsayoId}:${paramEtapa ?? ''}`}
          isNewFragrance={isNewFragrance}
          selectedFragId={selectedFragId}
          selectedSummary={selectedSummary}
          paramEnsayoId={paramEnsayoId}
          paramEtapa={paramEtapa}
          paramNuevoNombre={paramNuevoNombre}
          existingDraft={existingDraft}
          onSwitchToExistingFragrance={(fragId) => {
            setModeChoice('existing');
            setManualFragId(fragId);
          }}
          onToggleNewMode={() =>
            setModeChoice(isNewFragrance ? 'existing' : 'new')
          }
        />
      )}
    </div>
  );
}
