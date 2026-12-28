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
  Palette,
  Plus,
  Sparkle,
  SquaresFour,
} from '@phosphor-icons/react';
import { useLab } from '../context/LabContext';
import {
  INICIO_LAYOUTS,
  useThemeStudio,
  VISUAL_THEMES,
} from '../context/ThemeStudioContext';
import {
  formatEtapaLabel,
  formatInstanteLegible,
  formatSoporteLabel,
  OwnershipAndExperienceBadges,
} from '../components/StatusBadges';
import {
  OlfactoryRadarChart,
  type RadarSeries,
} from '../components/OlfactoryRadarChart';
import type { EtapaObservacion, ImportReport } from '../domain/types';

function nextSuggestedStage(
  stagesRecorded: EtapaObservacion[]
): EtapaObservacion {
  if (!stagesRecorded.includes('salida')) return 'salida';
  if (!stagesRecorded.includes('evolucion')) return 'evolucion';
  return 'secado';
}

function pickAuraClass(seedText: string): string {
  const lower = seedText.toLowerCase();
  if (
    lower.includes('lluvia') ||
    lower.includes('fresc') ||
    lower.includes('bergamot') ||
    lower.includes('te') ||
    lower.includes('té')
  ) {
    return 'ir-aura-fresh';
  }
  if (
    lower.includes('ambar') ||
    lower.includes('ámbar') ||
    lower.includes('cardamomo') ||
    lower.includes('ladano')
  ) {
    return 'ir-aura-amber';
  }
  if (
    lower.includes('iris') ||
    lower.includes('nocturn') ||
    lower.includes('incienso') ||
    lower.includes('higuera')
  ) {
    return 'ir-aura-prism';
  }
  return 'ir-aura-wood';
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
  const { theme, themeMeta, layout, setTheme, setLayout } = useThemeStudio();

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

  const fullLogoSrc = themeMeta.esClaro
    ? '/brand/isreal-logo-obsidian.png'
    : '/brand/isreal-logo-gold.webp';

  // Barra compacta de exploración en vivo de atmósferas y formatos
  const LiveMoodBar = (
    <div
      className="ir-card ir-row-between ir-animate-in"
      style={{ padding: '12px 18px', borderRadius: '20px' }}
      aria-label="Selector rápido de atmósfera y formato"
    >
      <div className="ir-row" style={{ gap: '8px' }}>
        <span className="ir-eyebrow" style={{ marginRight: '4px' }}>
          <Palette size={15} weight="duotone" aria-hidden="true" />
          Atmósfera
        </span>
        {VISUAL_THEMES.map((t) => (
          <button
            key={t.id}
            type="button"
            className="ir-chip"
            style={{ minHeight: '36px', padding: '4px 12px', fontSize: '13px' }}
            aria-pressed={theme === t.id}
            onClick={() => setTheme(t.id)}
          >
            <span
              className="ir-swatch-dot"
              style={{
                width: '10px',
                height: '10px',
                background: `linear-gradient(135deg, ${t.swatches[0]}, ${t.swatches[1]})`,
              }}
              aria-hidden="true"
            />
            {t.nombre}
          </button>
        ))}
      </div>

      {summaries.length > 0 && (
        <div className="ir-row" style={{ gap: '8px' }}>
          <span className="ir-eyebrow" style={{ marginRight: '4px' }}>
            <SquaresFour size={15} weight="duotone" aria-hidden="true" />
            Formato
          </span>
          {INICIO_LAYOUTS.map((l) => (
            <button
              key={l.id}
              type="button"
              className="ir-chip"
              style={{
                minHeight: '36px',
                padding: '4px 12px',
                fontSize: '13px',
              }}
              aria-pressed={layout === l.id}
              onClick={() => setLayout(l.id)}
            >
              {l.nombre}
            </button>
          ))}
        </div>
      )}
    </div>
  );

  // Estado limpio sin datos — portada viva y luminosa con acceso a vitrina demo completa
  if (summaries.length === 0) {
    return (
      <div className="ir-stack-6">
        {LiveMoodBar}

        <section
          className="ir-grid-12 ir-animate-in ir-delay-1"
          style={{ alignItems: 'center' }}
        >
          <div className="col-7 ir-stack-6">
            <span className="ir-eyebrow">
              <span className="ir-live-dot" aria-hidden="true" />
              Laboratorio olfativo personal · Vitrina viva
            </span>
            <h1 className="ir-display-xl">
              Un cuaderno vivo para recordar{' '}
              <span className="ir-text-gradient">
                cómo respira cada perfume en tu piel.
              </span>
            </h1>
            <p
              style={{
                color: 'var(--secondary)',
                maxWidth: '58ch',
                fontSize: '17px',
              }}
            >
              Explora tu colección con atmósferas luminosas, guarda tus
              impresiones desde el chat o desde aquí, compara evoluciones y
              genera una guía de regalos sin exponer notas privadas.
            </p>

            {importError && (
              <div className="ir-alert ir-alert-error" role="alert">
                {importError}
              </div>
            )}

            <div className="ir-row">
              <button
                type="button"
                className="ir-btn ir-btn-primary"
                onClick={() => void activateDemoMode('exploracion')}
              >
                <Sparkle size={20} weight="duotone" aria-hidden="true" />
                Explorar demo viva (6 perfumes)
              </button>

              <button
                type="button"
                className="ir-btn ir-btn-botanical"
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

              <Link href="/laboratorio" className="ir-btn ir-btn-secondary">
                <Flask size={20} weight="duotone" aria-hidden="true" />
                Registrar prueba
              </Link>
            </div>

            <div className="ir-row">
              <button
                type="button"
                className="ir-btn ir-btn-ghost"
                style={{ fontSize: '13.5px' }}
                onClick={() => void activateDemoMode('minimal')}
              >
                Cargar demo mínima (fixtures/demo.json) →
              </button>
            </div>

            <p className="ir-meta">
              Tus datos viven en IndexedDB dentro de este navegador. La demo
              opera en un almacén separado que nunca se mezcla con tus frascos.
            </p>
          </div>

          <div className="col-5">
            <div
              className="ir-plinth"
              style={{
                alignItems: 'center',
                justifyContent: 'center',
                textAlign: 'center',
                gap: '20px',
                minHeight: '360px',
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={fullLogoSrc}
                alt="IsReal Parfum"
                width={220}
                height={220}
                style={{
                  objectFit: 'contain',
                  maxWidth: '100%',
                  height: 'auto',
                  filter: themeMeta.esClaro
                    ? 'none'
                    : 'drop-shadow(0 12px 32px rgba(243, 203, 122, 0.28))',
                }}
              />
              <div className="ir-stack-2" style={{ alignItems: 'center' }}>
                <span className="ir-badge ir-badge-gold">
                  {themeMeta.nombre}
                </span>
                <p className="ir-meta" style={{ maxWidth: '32ch' }}>
                  {themeMeta.subtitulo}
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>
    );
  }

  const protagonist =
    activeOpenSummary ??
    summaries.find((s) => s.latestObservation !== null) ??
    summaries[0]!;

  const activeTrial = protagonist.openTrial ?? protagonist.trials[0] ?? null;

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
  const visibleShelf = summaries.filter(
    (s) => !s.fragrance.esSugerenciaAsistente
  );
  const prefs = snapshot.meta.preferenciasEstructuradas ?? null;
  const pendientesOrigen = snapshot.meta.pendientesOrigen ?? [];

  const protagonistRadarSeries: RadarSeries[] = [];
  if (protagonist.fragrance.perfilReferencia) {
    protagonistRadarSeries.push({
      id: 'hero-ref',
      label: 'Referencia',
      color: '#4F6DFF',
      fillOpacity: 0.16,
      dashed: true,
      macro: protagonist.fragrance.perfilReferencia.macro,
      micro: protagonist.fragrance.perfilReferencia.micro,
    });
  }
  if (
    Object.keys(protagonist.fragrance.ejesSensoriales).length > 0 ||
    Object.keys(protagonist.fragrance.maticesMicro ?? {}).length > 0
  ) {
    protagonistRadarSeries.push({
      id: 'hero-personal',
      label: 'Tu piel',
      color: '#00C896',
      fillOpacity: 0.28,
      macro: protagonist.fragrance.ejesSensoriales,
      micro: protagonist.fragrance.maticesMicro ?? {},
    });
  }

  return (
    <div className="ir-stack-6">
      {LiveMoodBar}

      {importFeedback && (
        <div className="ir-alert ir-alert-success ir-row-between" role="status">
          <span>
            Perfil importado: <strong>{importFeedback.added}</strong> altas,{' '}
            <strong>{importFeedback.matched}</strong> coincidencias sin cambios.
          </span>
          <Link href="/datos" className="ir-btn ir-btn-secondary">
            Ver detalle
          </Link>
        </div>
      )}

      {/* ====================================================================
          FORMATO 1 · BENTO VITRINA (Recomendado para visitas mensuales)
         ==================================================================== */}
      {layout === 'bento' && (
        <>
          <section
            className="ir-grid-12 ir-animate-in ir-delay-1"
            aria-labelledby="hero-fragrance-heading"
          >
            {/* Tarjeta hero asimétrica de 8 columnas */}
            <div className="col-8 ir-plinth ir-stack-4">
              <div className="ir-row-between">
                <span className="ir-eyebrow">
                  {protagonist.openTrial && (
                    <span className="ir-live-dot" aria-hidden="true" />
                  )}
                  {protagonist.openTrial
                    ? `Ensayo en curso · ${formatSoporteLabel(protagonist.openTrial.soporte)}`
                    : 'Protagonista del laboratorio'}
                </span>
                <OwnershipAndExperienceBadges summary={protagonist} />
              </div>

              <div>
                {(protagonist.fragrance.marca ||
                  protagonist.fragrance.version) && (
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

              <blockquote className="ir-observation-quote">
                <p>“{lastPhrase}”</p>
                {protagonist.latestObservation && (
                  <footer
                    className="ir-meta tabular"
                    style={{ marginTop: '6px' }}
                  >
                    {formatEtapaLabel(protagonist.latestObservation.etapa)} ·{' '}
                    {formatInstanteLegible(
                      protagonist.latestObservation.instante
                    )}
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
                  <ArrowRight size={17} weight="bold" aria-hidden="true" />
                </Link>
                <Link
                  href="/laboratorio?vista=comparar"
                  className="ir-btn ir-btn-botanical"
                >
                  Comparar sesiones
                </Link>
              </div>
            </div>

            {/* Columna derecha 4 cols: Bento de Pulso de Colección y Etapas */}
            <div className="col-4 ir-stack-4">
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                  gap: '14px',
                }}
              >
                <Link
                  href="/coleccion?prop=poseidos"
                  className="ir-card ir-card-interactive ir-stack-2"
                  style={{ padding: '18px' }}
                >
                  <div className="ir-aura-ribbon ir-aura-fresh" />
                  <span className="ir-meta">Frascos</span>
                  <span className="ir-display-lg tabular">{ownedCount}</span>
                </Link>
                <Link
                  href="/coleccion?facets=probados"
                  className="ir-card ir-card-interactive ir-stack-2"
                  style={{ padding: '18px' }}
                >
                  <div className="ir-aura-ribbon ir-aura-prism" />
                  <span className="ir-meta">Probados</span>
                  <span className="ir-display-lg tabular">{testedCount}</span>
                </Link>
                <Link
                  href="/coleccion?facets=por_explorar"
                  className="ir-card ir-card-interactive ir-stack-2"
                  style={{ padding: '18px' }}
                >
                  <div className="ir-aura-ribbon ir-aura-wood" />
                  <span className="ir-meta">Explorar</span>
                  <span className="ir-display-lg tabular">{exploreCount}</span>
                </Link>
                <Link
                  href="/deseos"
                  className="ir-card ir-card-interactive ir-stack-2"
                  style={{ padding: '18px' }}
                >
                  <div className="ir-aura-ribbon ir-aura-amber" />
                  <span className="ir-meta">Regalos</span>
                  <span className="ir-display-lg tabular">
                    {publicGiftCount}
                  </span>
                </Link>
              </div>

              <div className="ir-card ir-stack-3" style={{ flex: 1 }}>
                <span className="ir-eyebrow">Etapas del ensayo activo</span>
                {(['salida', 'evolucion', 'secado'] as const).map((stage) => {
                  const match = trialObservations.find(
                    (o) => o.etapa === stage
                  );
                  return (
                    <div
                      key={stage}
                      className="ir-row-between"
                      style={{
                        paddingBottom: '8px',
                        borderBottom: '1px solid var(--rule)',
                      }}
                    >
                      <span
                        style={{
                          fontWeight: 600,
                          color: match ? 'var(--ink)' : 'var(--secondary)',
                        }}
                      >
                        {formatEtapaLabel(stage)}
                      </span>
                      <span
                        className="ir-badge"
                        style={{ fontSize: '12px', padding: '2px 10px' }}
                      >
                        {match
                          ? (match.instante.split('T')[1]?.slice(0, 5) ??
                            'Anotado')
                          : 'Pendiente'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Fila inferior Bento: Vitrina destacada + Atlas + Regalos */}
          <section className="ir-grid-12 ir-animate-in ir-delay-2">
            <div className="col-8 ir-card ir-stack-4">
              <div className="ir-row-between">
                <div>
                  <span className="ir-eyebrow">Selección reciente</span>
                  <h2 className="ir-display-md">Tu vitrina olfativa</h2>
                </div>
                <Link href="/coleccion" className="ir-btn ir-btn-ghost">
                  Ver colección completa →
                </Link>
              </div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
                  gap: '14px',
                }}
              >
                {visibleShelf.slice(0, 4).map((item) => (
                  <Link
                    key={item.fragrance.id}
                    href={`/ficha/${encodeURIComponent(item.fragrance.id)}`}
                    className="ir-card ir-card-interactive ir-stack-2"
                    style={{ padding: '16px' }}
                  >
                    <div
                      className={`ir-aura-ribbon ${pickAuraClass(`${item.fragrance.nombre} ${item.fragrance.experienciaOriginal ?? ''}`)}`}
                    />
                    <p className="ir-meta" style={{ fontSize: '12.5px' }}>
                      {item.fragrance.marca ?? 'Colección personal'}
                    </p>
                    <h3
                      className="font-display"
                      style={{ fontSize: '21px', lineHeight: 1.2 }}
                    >
                      {item.fragrance.nombre}
                    </h3>
                    <p
                      className="ir-meta"
                      style={{
                        fontSize: '13px',
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                      }}
                    >
                      {item.latestObservation?.frase ??
                        item.fragrance.experienciaOriginal ??
                        'Sin nota registrada'}
                    </p>
                  </Link>
                ))}
              </div>
            </div>

            <div className="col-4 ir-stack-4">
              {protagonistRadarSeries.length > 0 && (
                <div className="ir-card ir-stack-3">
                  <OlfactoryRadarChart
                    series={protagonistRadarSeries}
                    compact
                    title="Silueta del protagonista"
                    avoidTerms={prefs?.evitar ?? []}
                  />
                </div>
              )}

              <Link
                href="/atlas"
                className="ir-card ir-card-interactive ir-stack-2"
              >
                <div className="ir-row-between">
                  <span className="ir-eyebrow">Aprendizaje</span>
                  <Compass size={22} weight="duotone" color="var(--electric-2)" />
                </div>
                <h2 className="ir-display-md">Atlas y mapa de 2 ejes</h2>
                <p className="ir-meta">
                  Explora frescor frente a dulzor, ingredientes y ejercicios de
                  contraste.
                </p>
              </Link>

              <Link
                href="/datos"
                className="ir-card ir-card-interactive ir-stack-2"
              >
                <div className="ir-row-between">
                  <span className="ir-eyebrow">Flujo mensual desde chat</span>
                  <Database size={22} weight="duotone" color="var(--accent)" />
                </div>
                <h2 className="ir-display-md">Importar o pegar JSON</h2>
                <p className="ir-meta">
                  Actualiza tu perfil consolidado y descarga respaldos en un
                  clic.
                </p>
              </Link>
            </div>
          </section>

          {/* Tarjeta dinámica de ADN Olfativo y Pendientes (alimentada al importar JSON) */}
          {(prefs || pendientesOrigen.length > 0) && (
            <section className="ir-grid-12 ir-animate-in ir-delay-3">
              {prefs && (
                <div
                  className={`${pendientesOrigen.length > 0 ? 'col-7' : 'col-12'} ir-card ir-stack-4`}
                >
                  <div className="ir-row-between">
                    <div>
                      <span className="ir-eyebrow">Brújula importada de tu JSON</span>
                      <h2 className="ir-display-md">
                        ADN Olfativo, territorio y límites
                      </h2>
                    </div>
                    {snapshot.meta.fechaCorteOrigen && (
                      <span className="ir-badge tabular">
                        Corte {snapshot.meta.fechaCorteOrigen}
                      </span>
                    )}
                  </div>

                  {prefs.principales.length > 0 && (
                    <div className="ir-stack-2">
                      <span className="ir-meta">Centro de gravedad:</span>
                      <div className="ir-row" style={{ gap: '8px' }}>
                        {prefs.principales.map((p) => (
                          <span key={p} className="ir-badge ir-badge-owned">
                            {p}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {prefs.exploracion.length > 0 && (
                    <div className="ir-stack-2">
                      <span className="ir-meta">Territorio a explorar:</span>
                      <div className="ir-row" style={{ gap: '8px' }}>
                        {prefs.exploracion.map((ex) => (
                          <span key={ex} className="ir-badge ir-badge-gold">
                            {ex}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {prefs.evitar.length > 0 && (
                    <div className="ir-stack-2">
                      <span className="ir-meta">Alertas / evitar:</span>
                      <div className="ir-row" style={{ gap: '8px' }}>
                        {prefs.evitar.map((ev) => (
                          <span
                            key={ev}
                            className="ir-badge"
                            style={{
                              borderColor: 'rgba(220, 60, 82, 0.35)',
                              color: 'var(--danger)',
                            }}
                          >
                            {ev}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {prefs.contrasteDulce && (
                    <p className="ir-meta" style={{ fontSize: '14px' }}>
                      <strong style={{ color: 'var(--ink)' }}>Matiz clave:</strong>{' '}
                      {prefs.contrasteDulce}
                    </p>
                  )}
                </div>
              )}

              {pendientesOrigen.length > 0 && (
                <div
                  className={`${prefs ? 'col-5' : 'col-12'} ir-card ir-stack-3`}
                >
                  <span className="ir-eyebrow">Pendientes de inventario</span>
                  <h2 className="ir-display-md">Por confirmar en futuras sesiones</h2>
                  <ul
                    style={{
                      margin: 0,
                      paddingLeft: '18px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '10px',
                      color: 'var(--secondary)',
                      fontSize: '14px',
                    }}
                  >
                    {pendientesOrigen.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          )}
        </>
      )}

      {/* ====================================================================
          FORMATO 2 · EDITORIAL VIVO (7+5 columnas con pliego y línea de tiempo)
         ==================================================================== */}
      {layout === 'editorial' && (
        <>
          <section
            className="ir-grid-12 ir-animate-in ir-delay-1"
            aria-labelledby="hero-fragrance-heading"
          >
            <div className="col-7 ir-stack-4">
              <div className="ir-stack-2">
                <span className="ir-eyebrow">
                  {protagonist.openTrial ? (
                    <>
                      <span className="ir-live-dot" aria-hidden="true" />
                      <ClockAfternoon
                        size={16}
                        weight="duotone"
                        aria-hidden="true"
                      />
                      Ensayo en curso ·{' '}
                      {formatSoporteLabel(protagonist.openTrial.soporte)}
                    </>
                  ) : (
                    <>Última experiencia consultada</>
                  )}
                </span>

                {(protagonist.fragrance.marca ||
                  protagonist.fragrance.version) && (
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
                  <footer
                    className="ir-meta tabular"
                    style={{ marginTop: '8px' }}
                  >
                    {formatEtapaLabel(protagonist.latestObservation.etapa)} ·{' '}
                    {formatInstanteLegible(
                      protagonist.latestObservation.instante
                    )}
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
                    const match = trialObservations.find(
                      (o) => o.etapa === stage
                    );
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
                        <span
                          className="ir-meta tabular"
                          style={{ flexShrink: 0 }}
                        >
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

          <section
            className="ir-card ir-stack-4 ir-animate-in ir-delay-2"
            aria-labelledby="secuencia-heading"
          >
            <div className="ir-row-between">
              <div>
                <span className="ir-eyebrow">Bitácora cronológica</span>
                <h2 id="secuencia-heading" className="ir-display-md">
                  Secuencia reciente de observaciones
                </h2>
              </div>
              <Link
                href="/laboratorio?vista=comparar"
                className="ir-btn ir-btn-botanical"
              >
                Comparar sesiones
              </Link>
            </div>

            {recentObservations.length === 0 ? (
              <p className="ir-meta">
                Tus fragancias ya están cargadas. Cuando registres una sesión en
                piel o papel, verás aquí cada etapa con su hora y soporte.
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
        </>
      )}

      {/* ====================================================================
          FORMATO 3 · GALERÍA DE AURAS (Tarjetas sensoriales con degradados)
         ==================================================================== */}
      {layout === 'galeria' && (
        <section className="ir-stack-6 ir-animate-in ir-delay-1">
          <div className="ir-plinth ir-row-between" style={{ minHeight: 'auto' }}>
            <div className="ir-stack-2" style={{ maxWidth: '66ch' }}>
              <span className="ir-eyebrow">
                <span className="ir-live-dot" aria-hidden="true" />
                Galería sensorial · Auras cromáticas
              </span>
              <h1 id="hero-fragrance-heading" className="ir-display-lg">
                {protagonist.openTrial
                  ? `Ensayo abierto: ${protagonist.fragrance.nombre}`
                  : 'Colección y ensayos con aura olfativa'}
              </h1>
              <p className="ir-meta">
                Cada tarjeta refleja la temperatura y familia de tus notas
                mediante su franja cromática viva.
              </p>
            </div>
            <div className="ir-row">
              {protagonist.openTrial && (
                <Link
                  href={`/laboratorio?fraganciaId=${encodeURIComponent(protagonist.fragrance.id)}&ensayoId=${encodeURIComponent(protagonist.openTrial.id)}&etapa=${nextStage}`}
                  className="ir-btn ir-btn-primary"
                >
                  <Flask size={18} weight="duotone" />
                  Añadir {nextStage === 'secado' ? 'secado' : 'evolución'}
                </Link>
              )}
              <Link href="/coleccion" className="ir-btn ir-btn-secondary">
                Filtrar todo ({visibleShelf.length})
              </Link>
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))',
              gap: '22px',
            }}
          >
            {visibleShelf.map((item, idx) => (
              <Link
                key={item.fragrance.id}
                href={`/ficha/${encodeURIComponent(item.fragrance.id)}`}
                className={`ir-card ir-card-interactive ir-stack-4 ir-animate-in ${idx % 3 === 1 ? 'ir-delay-1' : idx % 3 === 2 ? 'ir-delay-2' : ''}`}
              >
                <div
                  className={`ir-aura-ribbon ${pickAuraClass(`${item.fragrance.nombre} ${item.fragrance.experienciaOriginal ?? ''}`)}`}
                />
                <OwnershipAndExperienceBadges summary={item} />
                <div>
                  {(item.fragrance.marca || item.fragrance.version) && (
                    <p className="ir-meta">
                      {[item.fragrance.marca, item.fragrance.version]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  )}
                  <h2 className="ir-display-md">{item.fragrance.nombre}</h2>
                </div>
                <p
                  style={{
                    color: 'var(--secondary)',
                    fontSize: '15px',
                    display: '-webkit-box',
                    WebkitLineClamp: 3,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                  }}
                >
                  {item.latestObservation?.frase ??
                    item.fragrance.experienciaOriginal ??
                    'Sin observación registrada todavía.'}
                </p>
                <div
                  className="ir-row-between ir-meta tabular"
                  style={{
                    marginTop: 'auto',
                    paddingTop: '12px',
                    borderTop: '1px solid var(--rule)',
                  }}
                >
                  <span>
                    {item.trials.length > 0
                      ? `${item.trials.length} ensayos`
                      : item.fragrance.fechaReferenciaOriginal
                        ? `Ref. ${item.fragrance.fechaReferenciaOriginal}`
                        : 'En archivo'}
                  </span>
                  <span style={{ color: 'var(--accent)', fontWeight: 600 }}>
                    Ver ficha →
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Accesos rápidos compartidos cuando estamos en Editorial o Galería */}
      {layout !== 'bento' && (
        <section
          aria-label="Resumen del laboratorio"
          className="ir-animate-in ir-delay-3"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
            gap: '20px',
          }}
        >
          <Link
            href="/coleccion"
            className="ir-card ir-card-interactive ir-stack-2"
          >
            <div className="ir-row-between">
              <span className="ir-meta">Colección y probados</span>
              <BookOpenText size={20} weight="duotone" color="var(--accent)" />
            </div>
            <p className="ir-display-lg tabular">
              {ownedCount} frascos · {testedCount} probados
            </p>
            <p className="ir-meta">{exploreCount} pendientes por explorar</p>
          </Link>

          <Link href="/atlas" className="ir-card ir-card-interactive ir-stack-2">
            <div className="ir-row-between">
              <span className="ir-meta">Atlas y mapa sensorial</span>
              <Compass size={20} weight="duotone" color="var(--electric-2)" />
            </div>
            <p className="ir-display-md">Ingredientes y ejes</p>
            <p className="ir-meta">
              Contrasta frescor, dulzor, maderas y notas con evidencia.
            </p>
          </Link>

          <Link
            href="/deseos"
            className="ir-card ir-card-interactive ir-stack-2"
          >
            <div className="ir-row-between">
              <span className="ir-meta">Deseos y regalos</span>
              <Gift size={20} weight="duotone" color="var(--electric-1)" />
            </div>
            <p className="ir-display-lg tabular">
              {publicGiftCount}{' '}
              {publicGiftCount === 1 ? 'publicado' : 'publicados'}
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
              Carga tu JSON privado o pega el consolidado del chat.
            </p>
          </Link>
        </section>
      )}
    </div>
  );
}
