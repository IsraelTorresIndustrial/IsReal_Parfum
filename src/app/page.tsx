'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpenText,
  ClockAfternoon,
  Compass,
  Database,
  FileArrowUp,
  Flask,
  Gift,
  Plus,
  Sparkle,
} from '@phosphor-icons/react';
import { useLab } from '../context/LabContext';
import {
  formatEtapaLabel,
  formatInstanteLegible,
  formatSoporteLabel,
  OwnershipAndExperienceBadges,
} from '../components/StatusBadges';
import type { EtapaObservacion, ImportReport } from '../domain/types';

function nextSuggestedStage(
  stagesRecorded: EtapaObservacion[]
): EtapaObservacion {
  if (!stagesRecorded.includes('salida')) return 'salida';
  if (!stagesRecorded.includes('evolucion')) return 'evolucion';
  return 'secado';
}

export default function InicioPage() {
  const {
    hydrated,
    mode,
    summaries,
    activeOpenSummary,
    snapshot,
    importProfileJson,
    activateDemoMode,
    clearError,
  } = useLab();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importFeedback, setImportFeedback] = useState<ImportReport | null>(
    null
  );
  const [importError, setImportError] = useState<string | null>(null);

  if (!hydrated) {
    return (
      <section aria-busy="true" className="ir-stack-4">
        <p className="ir-meta">Cargando cuaderno olfativo local...</p>
      </section>
    );
  }

  const handleQuickFileSelect = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setImportError(null);
    setImportFeedback(null);
    try {
      const text = await file.text();
      const report = await importProfileJson(text);
      setImportFeedback(report);
    } catch (err) {
      clearError();
      setImportError(
        err instanceof Error
          ? err.message
          : 'No se pudo leer el archivo seleccionado.'
      );
    }
  };

  // Estado limpio sin datos (docs/PRODUCTO.md y docs/PRUEBAS.md: "Importar, crear o explorar demo")
  if (summaries.length === 0) {
    return (
      <section className="ir-grid-12" style={{ alignItems: 'center' }}>
        <div className="col-7 ir-stack-6">
          <span className="ir-eyebrow">Laboratorio olfativo personal</span>
          <h1 className="ir-display-xl">
            Un cuaderno para recordar cómo vive cada perfume en tu piel.
          </h1>
          <p style={{ color: 'var(--secondary)', maxWidth: '58ch', fontSize: '17px' }}>
            Registra una primera impresión en papel o muñeca, vuelve horas después
            para anotar el secado, descubre qué falta en tu colección y prepara una
            guía de regalos sin exponer tus notas privadas.
          </p>

          {importError && (
            <div className="ir-alert ir-alert-error" role="alert">
              {importError}
            </div>
          )}

          <div className="ir-row">
            <Link href="/laboratorio" className="ir-btn ir-btn-primary">
              <Flask size={20} weight="duotone" aria-hidden="true" />
              Registrar prueba
            </Link>

            <button
              type="button"
              className="ir-btn ir-btn-secondary"
              onClick={() => fileInputRef.current?.click()}
            >
              <FileArrowUp size={20} weight="duotone" aria-hidden="true" />
              Importar perfil JSON
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              className="sr-only"
              onChange={(e) => void handleQuickFileSelect(e)}
            />

            <button
              type="button"
              className="ir-btn ir-btn-botanical"
              onClick={() => void activateDemoMode('minimal')}
            >
              <Sparkle size={20} weight="duotone" aria-hidden="true" />
              Explorar demo
            </button>
          </div>

          <p className="ir-meta">
            Tus registros se guardan localmente en este navegador (IndexedDB). La
            demo utiliza un almacén separado y jamás se mezcla con tus frascos.
          </p>
        </div>

        <div className="col-5">
          <div
            className="ir-plinth"
            style={{ alignItems: 'center', justifyContent: 'center', textAlign: 'center', gap: '20px' }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/isreal-logo-gold.webp"
              alt="IsReal Parfum"
              width={210}
              height={210}
              style={{ objectFit: 'contain', maxWidth: '100%', height: 'auto' }}
            />
            <p className="ir-meta" style={{ maxWidth: '32ch' }}>
              Cuaderno privado · Sin cuentas externas · Respaldo local versionado
            </p>
          </div>
        </div>
      </section>
    );
  }

  const protagonist =
    activeOpenSummary ??
    summaries.find((s) => s.latestObservation !== null) ??
    summaries[0]!;

  const activeTrial =
    protagonist.openTrial ?? protagonist.trials[0] ?? null;

  const trialObservations = activeTrial
    ? protagonist.observations
        .filter((o) => o.ensayoId === activeTrial.id)
        .sort((a, b) => a.instante.localeCompare(b.instante))
    : protagonist.observations;

  const recordedStages = trialObservations.map((o) => o.etapa);
  const nextStage = nextSuggestedStage(recordedStages);

  const lastPhrase =
    protagonist.latestObservation?.frase ??
    protagonist.fragrance.experienciaOriginal ??
    'Sin observación registrada todavía; inicia una sesión en piel o papel para capturar la apertura.';

  const ownedCount = summaries.filter(
    (s) => s.fragrance.propiedad === 'confirmada'
  ).length;
  const testedCount = summaries.filter((s) => s.isTested).length;
  const exploreCount = summaries.filter(
    (s) => s.isToExplore && !s.fragrance.esSugerenciaAsistente
  ).length;
  const publicGiftCount = snapshot.wishes.filter(
    (w) =>
      w.estado === 'activo' && w.compartirEnRegalos && w.confirmadoParaRegalo
  ).length;

  const recentObservations = [...snapshot.observations]
    .sort((a, b) => b.instante.localeCompare(a.instante))
    .slice(0, 5);

  const fragMap = new Map(summaries.map((s) => [s.fragrance.id, s]));
  const trialMap = new Map(snapshot.trials.map((t) => [t.id, t]));

  // Versión única de producción consolidada: Protagonismo al Cuaderno de Pruebas (7 + 5 columnas)
  return (
    <div className="ir-stack-8">
      {importFeedback && (
        <div className="ir-alert ir-alert-success ir-row-between" role="status">
          <span>
            Perfil importado: <strong>{importFeedback.added}</strong> altas,{' '}
            <strong>{importFeedback.matched}</strong> coincidencias sin cambios
            {importFeedback.reviewRequiredCount > 0
              ? ` y ${importFeedback.reviewRequiredCount} registros por revisar`
              : ''}
            .
          </span>
          <Link href="/datos" className="ir-btn ir-btn-secondary">
            Ver detalle
          </Link>
        </div>
      )}

      {/* Primera escena: 7 columnas para nombre y última impresión, 5 para pliego botánico del ensayo */}
      <section className="ir-grid-12" aria-labelledby="hero-fragrance-heading">
        <div className="col-7 ir-stack-4">
          <div className="ir-stack-2">
            <span className="ir-eyebrow">
              {protagonist.openTrial ? (
                <>
                  <ClockAfternoon size={16} weight="duotone" aria-hidden="true" />
                  Ensayo en curso ·{' '}
                  {formatSoporteLabel(protagonist.openTrial.soporte)}
                </>
              ) : (
                <>Última experiencia consultada</>
              )}
            </span>

            {(protagonist.fragrance.marca || protagonist.fragrance.version) && (
              <p className="ir-meta">
                {[protagonist.fragrance.marca, protagonist.fragrance.version]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            )}

            <h1 id="hero-fragrance-heading" className="ir-display-xl">
              {protagonist.fragrance.nombre}
            </h1>
          </div>

          <OwnershipAndExperienceBadges summary={protagonist} />

          <blockquote className="ir-observation-quote">
            <p>“{lastPhrase}”</p>
            {protagonist.latestObservation && (
              <footer className="ir-meta tabular" style={{ marginTop: '8px' }}>
                {formatEtapaLabel(protagonist.latestObservation.etapa)} ·{' '}
                {formatInstanteLegible(protagonist.latestObservation.instante)}
              </footer>
            )}
          </blockquote>

          <div className="ir-row">
            {protagonist.openTrial ? (
              <Link
                href={`/laboratorio?fraganciaId=${encodeURIComponent(protagonist.fragrance.id)}&ensayoId=${encodeURIComponent(protagonist.openTrial.id)}&etapa=${nextStage}`}
                className="ir-btn ir-btn-primary"
              >
                <Flask size={20} weight="duotone" aria-hidden="true" />
                Añadir {nextStage === 'secado' ? 'secado' : 'evolución'}
              </Link>
            ) : (
              <Link
                href={`/laboratorio?fraganciaId=${encodeURIComponent(protagonist.fragrance.id)}`}
                className="ir-btn ir-btn-primary"
              >
                <Flask size={20} weight="duotone" aria-hidden="true" />
                Registrar prueba
              </Link>
            )}

            <Link
              href={`/ficha/${encodeURIComponent(protagonist.fragrance.id)}`}
              className="ir-btn ir-btn-secondary"
            >
              Abrir ficha
              <ArrowRight size={18} weight="bold" aria-hidden="true" />
            </Link>

            <Link href="/laboratorio" className="ir-btn ir-btn-ghost">
              <Plus size={18} weight="bold" aria-hidden="true" />
              Probar otra fragancia
            </Link>
          </div>
        </div>

        {/* 5 columnas: Pliego tipográfico de ensayo (sin falsos envases ni ornamentos repetidos) */}
        <aside className="col-5">
          <div className="ir-plinth ir-stack-6">
            <div className="ir-row-between">
              <span className="ir-eyebrow">Pliego de laboratorio</span>
              <span className="ir-meta tabular">
                {mode === 'demo' ? 'DEMO' : 'PERSONAL'} ·{' '}
                {trialObservations.length > 0
                  ? `${trialObservations.length} obs.`
                  : 'Base'}
              </span>
            </div>

            <div className="ir-stack-4">
              {(['salida', 'evolucion', 'secado'] as const).map((stage) => {
                const match = trialObservations.find((o) => o.etapa === stage);
                return (
                  <div
                    key={stage}
                    style={{
                      display: 'flex',
                      alignItems: 'baseline',
                      justifyContent: 'space-between',
                      gap: '12px',
                      paddingBottom: '10px',
                      borderBottom: '1px solid var(--rule)',
                    }}
                  >
                    <div>
                      <span
                        style={{
                          fontWeight: 600,
                          color: match ? 'var(--ink)' : 'var(--secondary)',
                        }}
                      >
                        {formatEtapaLabel(stage)}
                      </span>
                      <p className="ir-meta">
                        {match
                          ? match.frase.slice(0, 68) +
                            (match.frase.length > 68 ? '…' : '')
                          : 'Pendiente de anotar'}
                      </p>
                    </div>
                    <span className="ir-meta tabular" style={{ flexShrink: 0 }}>
                      {match
                        ? (match.instante.split('T')[1]?.slice(0, 5) ??
                          match.instante)
                        : '—'}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="ir-row-between ir-meta">
              <span>
                {activeTrial?.clima
                  ? `Clima ${activeTrial.clima}`
                  : 'Contexto libre'}
                {activeTrial?.ocasion ? ` · ${activeTrial.ocasion}` : ''}
              </span>
              {protagonist.fragrance.fechaReferenciaOriginal && (
                <span className="tabular">
                  Ref. {protagonist.fragrance.fechaReferenciaOriginal}
                </span>
              )}
            </div>
          </div>
        </aside>
      </section>

      {/* Secuencia de observaciones con hora y soporte sin abrir otra vista (docs/DISENO.md) */}
      <section className="ir-card ir-stack-4" aria-labelledby="secuencia-heading">
        <div className="ir-row-between">
          <div>
            <span className="ir-eyebrow">Bitácora cronológica</span>
            <h2 id="secuencia-heading" className="ir-display-md">
              Secuencia reciente de observaciones
            </h2>
          </div>
          <Link href="/laboratorio?vista=comparar" className="ir-btn ir-btn-secondary">
            Comparar sesiones
          </Link>
        </div>

        {recentObservations.length === 0 ? (
          <p className="ir-meta">
            Tus fragancias importadas ya están disponibles. Cuando registres tu
            primera sesión cronometrada en piel o papel, verás aquí cada etapa con
            su hora y soporte.
          </p>
        ) : (
          <ol className="ir-timeline">
            {recentObservations.map((obs) => {
              const frag = fragMap.get(obs.fraganciaId)?.fragrance;
              const tr = trialMap.get(obs.ensayoId);
              return (
                <li key={obs.id} className="ir-timeline-item">
                  <span
                    className={`ir-timeline-dot ${obs.etapa === 'secado' ? 'ir-timeline-dot-sage' : ''}`}
                    aria-hidden="true"
                  />
                  <div className="ir-stack-2">
                    <div className="ir-row-between">
                      <Link
                        href={`/ficha/${encodeURIComponent(obs.fraganciaId)}`}
                        style={{ fontWeight: 600, color: 'var(--ink)' }}
                      >
                        {frag?.nombre ?? 'Fragancia'}
                      </Link>
                      <span className="ir-meta tabular">
                        {formatInstanteLegible(obs.instante)} ·{' '}
                        {tr ? formatSoporteLabel(tr.soporte) : 'Sesión'} ·{' '}
                        {formatEtapaLabel(obs.etapa)}
                      </span>
                    </div>
                    <p style={{ color: 'var(--secondary)' }}>{obs.frase}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      {/* Accesos directos a Colección, Aprendizaje, Regalos e Importación */}
      <section
        aria-label="Resumen del laboratorio"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
          gap: '20px',
        }}
      >
        <Link href="/coleccion" className="ir-card ir-card-interactive ir-stack-2">
          <div className="ir-row-between">
            <span className="ir-meta">Colección y probados</span>
            <BookOpenText size={20} weight="duotone" color="var(--accent)" />
          </div>
          <p className="ir-display-lg tabular">
            {ownedCount} frascos · {testedCount} probados
          </p>
          <p className="ir-meta">
            {exploreCount} pendientes por explorar
          </p>
        </Link>

        <Link href="/atlas" className="ir-card ir-card-interactive ir-stack-2">
          <div className="ir-row-between">
            <span className="ir-meta">Atlas y mapa sensorial</span>
            <Compass size={20} weight="duotone" color="var(--accent)" />
          </div>
          <p className="ir-display-md">Ingredientes y ejes</p>
          <p className="ir-meta">
            Contrasta frescor, dulzor, maderas y notas con evidencia.
          </p>
        </Link>

        <Link href="/deseos" className="ir-card ir-card-interactive ir-stack-2">
          <div className="ir-row-between">
            <span className="ir-meta">Deseos y regalos</span>
            <Gift size={20} weight="duotone" color="var(--accent)" />
          </div>
          <p className="ir-display-lg tabular">
            {publicGiftCount} {publicGiftCount === 1 ? 'publicado' : 'publicados'}
          </p>
          <p className="ir-meta">
            Exporta guía HTML limpia sin tus notas privadas.
          </p>
        </Link>

        <Link href="/datos" className="ir-card ir-card-interactive ir-stack-2">
          <div className="ir-row-between">
            <span className="ir-meta">Perfil y respaldo local</span>
            <Database size={20} weight="duotone" color="var(--accent)" />
          </div>
          <p className="ir-display-md">Importar o respaldar</p>
          <p className="ir-meta">
            Carga tu JSON privado o descarga una copia completa.
          </p>
        </Link>
      </section>
    </div>
  );
}
