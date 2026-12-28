'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ArrowsLeftRight,
  Compass,
  Gift,
  Sparkle,
} from '@phosphor-icons/react';
import { useLab } from '../context/LabContext';
import { useThemeStudio } from '../context/ThemeStudioContext';
import { OwnershipAndExperienceBadges } from '../components/StatusBadges';
import {
  OlfactoryRadarChart,
  type RadarSeries,
} from '../components/OlfactoryRadarChart';
import { formatAfinidadLabel, isHighAffinity } from '../domain/radar';
import { buildPublicGiftProjection } from '../domain/gifts';

function pickAuraClass(seedText: string): string {
  const lower = seedText.toLowerCase();
  if (
    lower.includes('blue') ||
    lower.includes('aqua') ||
    lower.includes('oceano') ||
    lower.includes('ice') ||
    lower.includes('lluvia') ||
    lower.includes('sorrento')
  ) {
    return 'ir-aura-fresh';
  }
  if (
    lower.includes('brun') ||
    lower.includes('teriaq') ||
    lower.includes('elixir') ||
    lower.includes('ambar') ||
    lower.includes('ámbar') ||
    lower.includes('monaco') ||
    lower.includes('peace')
  ) {
    return 'ir-aura-amber';
  }
  if (
    lower.includes('dreamscape') ||
    lower.includes('conquer') ||
    lower.includes('iris') ||
    lower.includes('nocturn') ||
    lower.includes('caprice')
  ) {
    return 'ir-aura-prism';
  }
  return 'ir-aura-wood';
}

export default function InicioPage() {
  const { hydrated, summaries, snapshot, activateDemoMode } = useLab();
  const { isDark } = useThemeStudio();
  const [spotlightIndex, setSpotlightIndex] = useState(0);

  const visibleShelf = useMemo(
    () => summaries.filter((s) => !s.fragrance.esSugerenciaAsistente),
    [summaries]
  );

  // Destacados rotables en el Hero (favoritos y anclas con perfil técnico)
  const heroCandidates = useMemo(() => {
    const favorites = visibleShelf.filter(
      (s) =>
        isHighAffinity(s.fragrance) &&
        (s.fragrance.propiedad === 'confirmada' ||
          s.fragrance.afinidadOrigen?.toLowerCase() === 'favorito')
    );
    const pool = favorites.length > 0 ? favorites : visibleShelf;
    return pool.slice(0, 6);
  }, [visibleShelf]);

  const publicGifts = useMemo(
    () => buildPublicGiftProjection(snapshot.wishes, snapshot.fragrances),
    [snapshot.wishes, snapshot.fragrances]
  );

  if (!hydrated) {
    return (
      <section aria-busy="true" className="ir-stack-4">
        <p className="ir-meta">Abriendo tu vitrina olfativa...</p>
      </section>
    );
  }

  // Fallback limpio solo si corre en despliegue remoto sin archivo privado
  if (summaries.length === 0) {
    const fullLogoSrc = isDark
      ? '/brand/isreal-logo-gold.webp'
      : '/brand/isreal-logo-obsidian.png';

    return (
      <section
        className="ir-grid-12 ir-animate-in"
        style={{ alignItems: 'center' }}
      >
        <div className="col-7 ir-stack-6">
          <span className="ir-eyebrow">
            <span className="ir-live-dot" aria-hidden="true" />
            IsReal Parfum · Casa y archivo olfativo
          </span>
          <h1 className="ir-display-xl">
            Tu archivo personal de perfumería{' '}
            <span className="ir-text-gradient">
              y guía curada para regalar con criterio.
            </span>
          </h1>
          <p
            style={{
              color: 'var(--secondary)',
              maxWidth: '56ch',
              fontSize: '17px',
            }}
          >
            En este entorno no hay un archivo privado local montado. Puedes
            explorar la vitrina de demostración con datos sintéticos o cargar tu
            respaldo desde el pie de página.
          </p>
          <div className="ir-row">
            <button
              type="button"
              className="ir-btn ir-btn-primary"
              onClick={() => void activateDemoMode('exploracion')}
            >
              <Sparkle size={20} weight="duotone" aria-hidden="true" />
              Explorar vitrina de demostración
            </button>
          </div>
        </div>
        <div className="col-5">
          <div
            className="ir-plinth"
            style={{
              alignItems: 'center',
              justifyContent: 'center',
              textAlign: 'center',
              gap: '20px',
              minHeight: '340px',
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={fullLogoSrc}
              alt="IsReal Parfum"
              width={210}
              height={210}
              style={{ objectFit: 'contain', maxWidth: '100%', height: 'auto' }}
            />
            <p className="ir-meta">Archivo curado · Análisis Macro y Micro</p>
          </div>
        </div>
      </section>
    );
  }

  const safeIndex = spotlightIndex % Math.max(1, heroCandidates.length);
  const protagonist = heroCandidates[safeIndex] ?? visibleShelf[0]!;

  const ownedCount = summaries.filter(
    (s) => s.fragrance.propiedad === 'confirmada'
  ).length;
  const testedCount = visibleShelf.filter((s) => s.isTested).length;
  const exploreCount = summaries.filter(
    (s) => s.isToExplore || s.fragrance.esSugerenciaAsistente
  ).length;

  const prefs = snapshot.meta.preferenciasEstructuradas ?? null;
  const pendientesOrigen = snapshot.meta.pendientesOrigen ?? [];

  const qualitativeQuote =
    protagonist.latestObservation?.frase ??
    protagonist.fragrance.experienciaOriginal ??
    'En archivo personal.';

  const protagonistRadarSeries: RadarSeries[] = [];
  if (protagonist.fragrance.perfilReferencia) {
    protagonistRadarSeries.push({
      id: 'hero-ref',
      label: 'Perfil de internet',
      color: isDark ? '#708EFF' : '#4F6DFF',
      fillOpacity: 0.2,
      dashed: false,
      macro: protagonist.fragrance.perfilReferencia.macro,
      micro: protagonist.fragrance.perfilReferencia.micro,
    });
  }

  // Vitrina priorizando favoritos y poseídos con ficha técnica
  const showcaseItems = [...visibleShelf]
    .sort((a, b) => {
      const score = (x: typeof a) =>
        (x.fragrance.afinidadOrigen === 'favorito' ? 4 : 0) +
        (x.fragrance.propiedad === 'confirmada' ? 3 : 0) +
        (x.fragrance.afinidadOrigen === 'muy_alta' ? 2 : 0) +
        (x.fragrance.perfilReferencia ? 1 : 0);
      return score(b) - score(a);
    })
    .slice(0, 6);

  return (
    <div className="ir-stack-6">
      {/* ====================================================================
          FILA 1 · BENTO HERO PROTAGONISTA (8 col) + MÉTRICAS & RADAR (4 col)
         ==================================================================== */}
      <section
        className="ir-grid-12 ir-animate-in"
        aria-labelledby="hero-fragrance-heading"
      >
        <div className="col-8 ir-plinth ir-stack-4">
          <div className="ir-row-between">
            <span className="ir-eyebrow">
              <span className="ir-live-dot" aria-hidden="true" />
              {protagonist.fragrance.propiedad === 'confirmada'
                ? 'Ancla de mi colección'
                : 'Favorito destacado'}
              {protagonist.fragrance.perfilReferencia?.familiaOlfativa
                ? ` · ${protagonist.fragrance.perfilReferencia.familiaOlfativa}`
                : ''}
            </span>
            <OwnershipAndExperienceBadges summary={protagonist} />
          </div>

          <div>
            {(protagonist.fragrance.marca ||
              protagonist.fragrance.concentracion) && (
              <p className="ir-meta">
                {[
                  protagonist.fragrance.marca,
                  protagonist.fragrance.concentracion,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            )}
            <h1 id="hero-fragrance-heading" className="ir-display-xl">
              {protagonist.fragrance.nombre}
            </h1>
          </div>

          <blockquote className="ir-observation-quote">
            <p className="ir-eyebrow" style={{ marginBottom: '6px' }}>
              Mi impresión cualitativa
            </p>
            <p>“{qualitativeQuote}”</p>
            {protagonist.fragrance.notasOriginales && (
              <footer className="ir-meta" style={{ marginTop: '8px' }}>
                {protagonist.fragrance.notasOriginales}
              </footer>
            )}
          </blockquote>

          <div className="ir-row">
            <Link
              href={`/ficha/${encodeURIComponent(protagonist.fragrance.id)}`}
              className="ir-btn ir-btn-primary"
            >
              Ver radar y ficha completa
              <ArrowRight size={18} weight="bold" aria-hidden="true" />
            </Link>
            <Link
              href={`/laboratorio?a=${encodeURIComponent(protagonist.fragrance.id)}`}
              className="ir-btn ir-btn-botanical"
            >
              <ArrowsLeftRight size={18} weight="duotone" aria-hidden="true" />
              Comparar
            </Link>
            <Link href="/deseos" className="ir-btn ir-btn-secondary">
              <Gift size={18} weight="duotone" aria-hidden="true" />
              Guía de Regalos
            </Link>
          </div>

          {/* Selector elegante para recorrer tus perfumes destacados en el Hero */}
          {heroCandidates.length > 1 && (
            <div
              className="ir-row"
              style={{
                gap: '6px',
                paddingTop: '12px',
                borderTop: '1px solid var(--rule)',
              }}
              aria-label="Cambiar perfume destacado"
            >
              {heroCandidates.map((cand, idx) => (
                <button
                  key={cand.fragrance.id}
                  type="button"
                  className="ir-chip"
                  style={{
                    minHeight: '34px',
                    padding: '4px 12px',
                    fontSize: '12.5px',
                  }}
                  aria-pressed={idx === safeIndex}
                  onClick={() => setSpotlightIndex(idx)}
                >
                  {cand.fragrance.nombre}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Columna derecha 4 cols: 4 contadores Bento + Radar Macro/Micro del destacado */}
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
              style={{ padding: '16px 18px' }}
            >
              <div className="ir-aura-ribbon ir-aura-fresh" />
              <span className="ir-meta">En colección</span>
              <span className="ir-display-lg tabular">{ownedCount}</span>
            </Link>
            <Link
              href="/coleccion?facets=probados"
              className="ir-card ir-card-interactive ir-stack-2"
              style={{ padding: '16px 18px' }}
            >
              <div className="ir-aura-ribbon ir-aura-prism" />
              <span className="ir-meta">Probados</span>
              <span className="ir-display-lg tabular">{testedCount}</span>
            </Link>
            <Link
              href="/coleccion?facets=incluir_sugerencias"
              className="ir-card ir-card-interactive ir-stack-2"
              style={{ padding: '16px 18px' }}
            >
              <div className="ir-aura-ribbon ir-aura-wood" />
              <span className="ir-meta">En radar</span>
              <span className="ir-display-lg tabular">{exploreCount}</span>
            </Link>
            <Link
              href="/deseos"
              className="ir-card ir-card-interactive ir-stack-2"
              style={{ padding: '16px 18px' }}
            >
              <div className="ir-aura-ribbon ir-aura-amber" />
              <span className="ir-meta">Para regalar</span>
              <span className="ir-display-lg tabular">
                {publicGifts.length}
              </span>
            </Link>
          </div>

          {protagonistRadarSeries.length > 0 && (
            <div className="ir-card ir-stack-3" style={{ flex: 1 }}>
              <OlfactoryRadarChart
                series={protagonistRadarSeries}
                compact
                title="Silueta técnica (internet)"
                avoidTerms={prefs?.evitar ?? []}
              />
            </div>
          )}
        </div>
      </section>

      {/* ====================================================================
          FILA 2 · TU VITRINA OLFATIVA (8 col) + ATLAS & REGALOS (4 col)
         ==================================================================== */}
      <section className="ir-grid-12 ir-animate-in ir-delay-1">
        <div className="col-8 ir-card ir-stack-4">
          <div className="ir-row-between">
            <div>
              <span className="ir-eyebrow">Selección destacada</span>
              <h2 className="ir-display-md">Tu vitrina olfativa</h2>
            </div>
            <Link href="/coleccion" className="ir-btn ir-btn-ghost">
              Ver toda la colección ({visibleShelf.length}) →
            </Link>
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(225px, 1fr))',
              gap: '14px',
            }}
          >
            {showcaseItems.map((item) => (
              <Link
                key={item.fragrance.id}
                href={`/ficha/${encodeURIComponent(item.fragrance.id)}`}
                className="ir-card ir-card-interactive ir-stack-2"
                style={{ padding: '16px' }}
              >
                <div
                  className={`ir-aura-ribbon ${pickAuraClass(`${item.fragrance.nombre} ${item.fragrance.experienciaOriginal ?? ''}`)}`}
                />
                <div className="ir-row-between" style={{ gap: '6px' }}>
                  <span className="ir-meta" style={{ fontSize: '12px' }}>
                    {item.fragrance.propiedad === 'confirmada'
                      ? 'En colección'
                      : formatAfinidadLabel(item.fragrance.afinidadOrigen)}
                  </span>
                  {item.fragrance.perfilReferencia?.concentracionOficial && (
                    <span className="ir-meta" style={{ fontSize: '11.5px' }}>
                      {item.fragrance.perfilReferencia.concentracionOficial
                        .replace('Eau de Parfum', 'EDP')
                        .replace('Eau de Toilette', 'EDT')
                        .replace('Extrait de Parfum', 'Extrait')}
                    </span>
                  )}
                </div>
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
                    'Ver análisis olfativo.'}
                </p>
              </Link>
            ))}
          </div>
        </div>

        <div className="col-4 ir-stack-4">
          <Link
            href="/deseos"
            className="ir-plinth ir-card-interactive ir-stack-3"
          >
            <div className="ir-row-between">
              <span className="ir-eyebrow">Vista para invitados</span>
              <Gift size={22} weight="duotone" color="var(--electric-3)" />
            </div>
            <h2 className="ir-display-md">¿Qué perfume regalarme?</h2>
            <p className="ir-meta">
              Guía clara con {publicGifts.length} opciones confirmadas, qué ya
              tengo para no duplicar, qué evitar y prompt listo para IA.
            </p>
            <span
              style={{
                fontSize: '14px',
                fontWeight: 600,
                color: 'var(--accent)',
              }}
            >
              Abrir guía de regalos →
            </span>
          </Link>

          <Link
            href="/atlas"
            className="ir-card ir-card-interactive ir-stack-2"
          >
            <div className="ir-row-between">
              <span className="ir-eyebrow">Mapa y glosario</span>
              <Compass size={22} weight="duotone" color="var(--electric-2)" />
            </div>
            <h2 className="ir-display-md">Atlas sensorial de 2 ejes</h2>
            <p className="ir-meta">
              Explora frescor, dulzor, maderas y materias primas vinculadas a
              tus fragancias.
            </p>
          </Link>
        </div>
      </section>

      {/* ====================================================================
          FILA 3 · ADN OLFATIVO + PENDIENTES DEL PERFIL
         ==================================================================== */}
      {(prefs || pendientesOrigen.length > 0) && (
        <section className="ir-grid-12 ir-animate-in ir-delay-2">
          {prefs && (
            <div
              className={`${pendientesOrigen.length > 0 ? 'col-7' : 'col-12'} ir-card ir-stack-4`}
            >
              <div className="ir-row-between">
                <div>
                  <span className="ir-eyebrow">Brújula personal</span>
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

              {prefs.contrasteDulce && (
                <p className="ir-meta" style={{ fontSize: '14px' }}>
                  <strong style={{ color: 'var(--ink)' }}>Matiz clave:</strong>{' '}
                  {prefs.contrasteDulce}
                </p>
              )}
            </div>
          )}

          {pendientesOrigen.length > 0 && (
            <div className={`${prefs ? 'col-5' : 'col-12'} ir-card ir-stack-3`}>
              <span className="ir-eyebrow">Pendientes para el chat</span>
              <h2 className="ir-display-md">Próximos datos por completar</h2>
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
    </div>
  );
}
