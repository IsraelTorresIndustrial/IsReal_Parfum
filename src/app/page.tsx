'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ArrowsLeftRight,
  Binoculars,
  Compass,
  Sparkle,
} from '@phosphor-icons/react';
import { useLab } from '../context/LabContext';
import { useThemeStudio } from '../context/ThemeStudioContext';
import {
  OlfactoryRadarChart,
  type RadarSeries,
} from '../components/OlfactoryRadarChart';
import {
  formatAfinidadLabel,
  formatScore10,
  getPerfumeTypeDef,
  PERFUME_TYPES,
} from '../domain/radar';
import { buildPublicGiftProjection } from '../domain/gifts';

type DnaTab = 'identidades' | 'huella' | 'limites';

export default function InicioPage() {
  const { hydrated, summaries, snapshot } = useLab();
  const { isDark } = useThemeStudio();
  const [spotlightIndex, setSpotlightIndex] = useState(0);
  const [dnaTab, setDnaTab] = useState<DnaTab>('identidades');

  // Solo los perfumes propios del dueño para protagonizar Inicio y la Vitrina
  const myPerfumes = useMemo(() => {
    const owned = summaries.filter((s) => s.isOwnedByMe);
    return [...owned].sort((a, b) => {
      const numA = a.fragrance.afinidadEstimada ?? -1;
      const numB = b.fragrance.afinidadEstimada ?? -1;
      if (numA !== numB) return numB - numA;
      const score = (x: typeof a) =>
        (x.fragrance.afinidadOrigen === 'favorito' ? 5 : 0) +
        (x.fragrance.afinidadOrigen === 'muy_alta' ? 4 : 0) +
        (x.fragrance.afinidadOrigen === 'alta' ? 3 : 0) +
        (x.fragrance.perfilReferencia ? 1 : 0);
      return score(b) - score(a);
    });
  }, [summaries]);

  const heroCandidates = useMemo(() => {
    const pool = myPerfumes.length > 0 ? myPerfumes : summaries;
    return pool.slice(0, 6);
  }, [myPerfumes, summaries]);

  const publicNextList = useMemo(
    () => buildPublicGiftProjection(snapshot.wishes, snapshot.fragrances),
    [snapshot.wishes, snapshot.fragrances]
  );

  // Distribución real de MIS perfumes por tipo olfativo
  const myCollectionTypeBalance = useMemo(() => {
    const total = Math.max(1, myPerfumes.length);
    return PERFUME_TYPES.map((typeDef) => {
      const count = myPerfumes.filter((p) => p.tipos.includes(typeDef.id)).length;
      return {
        ...typeDef,
        count,
        pct: Math.round((count / total) * 100),
      };
    }).sort((a, b) => b.count - a.count);
  }, [myPerfumes]);

  if (!hydrated) {
    return (
      <section aria-busy="true" className="ir-stack-4">
        <p className="ir-meta">Abriendo tu vitrina olfativa...</p>
      </section>
    );
  }

  if (summaries.length === 0) {
    const fullLogoSrc = isDark
      ? '/brand/isreal-logo-gold.webp'
      : '/brand/isreal-logo-obsidian-sm.webp';

    return (
      <section
        className="ir-grid-12 ir-animate-in"
        style={{ alignItems: 'center' }}
      >
        <div className="col-7 ir-stack-6">
          <span className="ir-eyebrow">
            <span className="ir-live-dot" aria-hidden="true" />
            IsReal Parfum · Mi colección y próximos perfumes
          </span>
          <h1 className="ir-display-xl">
            Tu vitrina personal de perfumería{' '}
            <span className="ir-text-gradient">
              y tu mapa de próximos perfumes.
            </span>
          </h1>
          <p
            style={{
              color: 'var(--secondary)',
              maxWidth: '56ch',
              fontSize: '17px',
            }}
          >
            Aún no hay registros cargados en este navegador. Sincroniza tu
            archivo local o restaura tu respaldo desde la sección de datos.
          </p>
          <div className="ir-row">
            <Link href="/datos" className="ir-btn ir-btn-primary">
              <Sparkle size={20} weight="duotone" aria-hidden="true" />
              Ir a respaldo e importación
            </Link>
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
  const protagonist = heroCandidates[safeIndex] ?? summaries[0]!;

  const testedNoBottleCount = summaries.filter(
    (s) => !s.isOwnedByMe && !s.fragrance.esSugerenciaAsistente && s.isTested
  ).length;
  const pendingBuyCount = summaries.filter(
    (s) => s.fragrance.compraPorConfirmar
  ).length;
  const upcomingTotal = publicNextList.length + pendingBuyCount;
  const investigateCount = summaries.filter((s) =>
    Boolean(s.fragrance.investigacion)
  ).length;

  const prefs = snapshot.meta.preferenciasEstructuradas ?? null;
  const territories = snapshot.meta.territorios ?? [];
  const footprint = snapshot.meta.huellaPreferencias ?? [];
  const pendientesOrigen = snapshot.meta.pendientesOrigen ?? [];

  const qualitativeQuote =
    protagonist.latestObservation?.frase ??
    protagonist.fragrance.experienciaOriginal ??
    'En mi colección personal.';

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

  const hasDnaSection =
    territories.length > 0 ||
    footprint.length > 0 ||
    Boolean(prefs) ||
    pendientesOrigen.length > 0;

  return (
    <div className="ir-stack-6">
      {/* ====================================================================
          FILA 1 · VITRINA PROTAGONISTA (LIMPIA Y SERENA) + 4 KPIs & RADAR
         ==================================================================== */}
      <section
        className="ir-grid-12 ir-animate-in"
        aria-labelledby="hero-fragrance-heading"
      >
        <div className="col-8 ir-plinth ir-stack-4">
          <div className="ir-row-between" style={{ gap: '8px' }}>
            <span className="ir-eyebrow">
              <span className="ir-live-dot" aria-hidden="true" />
              En mi colección
              {protagonist.fragrance.marca
                ? ` · ${protagonist.fragrance.marca}`
                : ''}
            </span>
            {typeof protagonist.fragrance.afinidadEstimada === 'number' && (
              <span className="ir-badge ir-badge-gold tabular">
                Afinidad {formatScore10(protagonist.fragrance.afinidadEstimada)}
              </span>
            )}
          </div>

          <div className="ir-stack-2">
            <h1 id="hero-fragrance-heading" className="ir-display-xl">
              {protagonist.fragrance.nombre}
            </h1>

            <div className="ir-row" style={{ gap: '8px' }}>
              {protagonist.fragrance.rolColeccion && (
                <span
                  className="ir-badge ir-badge-owned"
                  style={{ fontSize: '12.5px', padding: '3px 10px' }}
                >
                  {protagonist.fragrance.rolColeccion}
                </span>
              )}
              {protagonist.tipos.slice(0, 2).map((tid) => {
                const td = getPerfumeTypeDef(tid);
                return (
                  <Link
                    key={tid}
                    href={`/coleccion?prop=mios&tipos=${tid}`}
                    className="ir-badge"
                    style={{
                      fontSize: '12.5px',
                      padding: '3px 10px',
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
                  </Link>
                );
              })}
              {typeof protagonist.fragrance.perfilReferencia
                ?.duracionComunitaria === 'number' &&
                typeof protagonist.fragrance.perfilReferencia
                  ?.estelaComunitaria === 'number' && (
                  <span
                    className="ir-meta tabular"
                    style={{ fontSize: '12.5px', marginLeft: '2px' }}
                  >
                    Parfumo{' '}
                    {protagonist.fragrance.perfilReferencia.duracionComunitaria
                      .toFixed(1)
                      .replace('.', ',')}{' '}
                    /{' '}
                    {protagonist.fragrance.perfilReferencia.estelaComunitaria
                      .toFixed(1)
                      .replace('.', ',')}
                  </span>
                )}
            </div>
          </div>

          <blockquote className="ir-observation-quote">
            <p>“{qualitativeQuote}”</p>
            {protagonist.fragrance.notasOriginales && (
              <footer className="ir-meta" style={{ marginTop: '8px', fontSize: '13.5px' }}>
                {protagonist.fragrance.notasOriginales}
              </footer>
            )}
          </blockquote>

          <div className="ir-row">
            <Link
              href={`/ficha/${encodeURIComponent(protagonist.fragrance.id)}`}
              prefetch={false}
              className="ir-btn ir-btn-primary"
            >
              Ver ficha y radar
              <ArrowRight size={18} weight="bold" aria-hidden="true" />
            </Link>
            <Link
              href={`/laboratorio?a=${encodeURIComponent(protagonist.fragrance.id)}`}
              prefetch={false}
              className="ir-btn ir-btn-botanical"
            >
              <ArrowsLeftRight size={18} weight="duotone" aria-hidden="true" />
              Comparar
            </Link>
            <Link href="/deseos" className="ir-btn ir-btn-secondary">
              <Sparkle size={18} weight="duotone" aria-hidden="true" />
              Próximos
            </Link>
          </div>

          {heroCandidates.length > 1 && (
            <div
              className="ir-scroll-strip"
              style={{
                gap: '6px',
                paddingTop: '12px',
                borderTop: '1px solid var(--rule)',
              }}
              aria-label="Cambiar perfume propio destacado"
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

        <div className="col-4 ir-stack-4">
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
              gap: '14px',
            }}
          >
            <Link
              href="/coleccion?prop=mios"
              className="ir-card ir-card-interactive ir-stack-2"
              style={{ padding: '16px 18px' }}
            >
              <div className="ir-aura-ribbon ir-aura-fresh" />
              <span className="ir-meta">Mis perfumes</span>
              <span className="ir-display-lg tabular">{myPerfumes.length}</span>
            </Link>
            <Link
              href="/deseos"
              className="ir-card ir-card-interactive ir-stack-2"
              style={{ padding: '16px 18px' }}
            >
              <div className="ir-aura-ribbon ir-aura-amber" />
              <span className="ir-meta">Próximos</span>
              <span className="ir-display-lg tabular">{upcomingTotal}</span>
            </Link>
            <Link
              href="/coleccion?prop=sin_frasco"
              className="ir-card ir-card-interactive ir-stack-2"
              style={{ padding: '16px 18px' }}
            >
              <div className="ir-aura-ribbon ir-aura-prism" />
              <span className="ir-meta">Probados</span>
              <span className="ir-display-lg tabular">
                {testedNoBottleCount}
              </span>
            </Link>
            <Link
              href="/investigar"
              className="ir-card ir-card-interactive ir-stack-2"
              style={{ padding: '16px 18px' }}
            >
              <div className="ir-aura-ribbon ir-aura-wood" />
              <span className="ir-meta">Investigar</span>
              <span className="ir-display-lg tabular">{investigateCount}</span>
            </Link>
          </div>

          {protagonistRadarSeries.length > 0 && (
            <div className="ir-card ir-stack-3" style={{ flex: 1 }}>
              <OlfactoryRadarChart
                series={protagonistRadarSeries}
                compact
                title="Silueta técnica"
                avoidTerms={prefs?.evitar ?? []}
              />
            </div>
          )}
        </div>
      </section>

      {/* ====================================================================
          FILA 2 · MIS PERFUMES (8 col) + BALANCE Y ATAJOS LIMPIOS (4 col)
         ==================================================================== */}
      <section className="ir-grid-12 ir-animate-in ir-delay-1">
        <div className="col-8 ir-card ir-stack-4">
          <div className="ir-row-between">
            <div>
              <span className="ir-eyebrow">Estantería actual</span>
              <h2 className="ir-display-md">
                Mis perfumes ({myPerfumes.length})
              </h2>
            </div>
            <Link href="/coleccion?prop=mios" className="ir-btn ir-btn-ghost">
              Ver los {myPerfumes.length} frascos →
            </Link>
          </div>
          <div className="ir-grid-cards-sm">
            {myPerfumes.slice(0, 6).map((item) => {
              const primaryType = item.tipos[0]
                ? getPerfumeTypeDef(item.tipos[0])
                : null;
              return (
                <Link
                  key={item.fragrance.id}
                  href={`/ficha/${encodeURIComponent(item.fragrance.id)}`}
                  prefetch={false}
                  className="ir-card ir-card-interactive ir-stack-2"
                  style={{ padding: '16px' }}
                >
                  <div
                    className={`ir-aura-ribbon ${primaryType?.auraClass ?? 'ir-aura-wood'}`}
                  />
                  <div className="ir-row-between" style={{ gap: '6px' }}>
                    <span className="ir-meta tabular" style={{ fontSize: '12px' }}>
                      {typeof item.fragrance.afinidadEstimada === 'number'
                        ? formatScore10(item.fragrance.afinidadEstimada)
                        : formatAfinidadLabel(item.fragrance.afinidadOrigen)}
                    </span>
                    {primaryType && (
                      <span
                        style={{
                          fontSize: '11.5px',
                          fontWeight: 600,
                          color: primaryType.color,
                        }}
                      >
                        {primaryType.shortLabel}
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
              );
            })}
          </div>
        </div>

        <div className="col-4 ir-stack-4">
          <div className="ir-card ir-stack-3">
            <span className="ir-eyebrow">Balance de mi colección</span>
            <h2 className="ir-display-md">Tipos en mis frascos</h2>
            <div className="ir-stack-2">
              {myCollectionTypeBalance.map((row) => (
                <Link
                  key={row.id}
                  href={`/coleccion?prop=mios&tipos=${row.id}`}
                  style={{ display: 'block', paddingBlock: '2px' }}
                >
                  <div
                    className="ir-row-between"
                    style={{ fontSize: '13px', marginBottom: '4px' }}
                  >
                    <span style={{ fontWeight: 500 }}>{row.label}</span>
                    <span className="ir-meta tabular">
                      {row.count} {row.count === 1 ? 'frasco' : 'frascos'}
                    </span>
                  </div>
                  <div
                    style={{
                      height: '6px',
                      borderRadius: '999px',
                      background: 'var(--input-bg)',
                      border: '1px solid var(--rule)',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        width: `${Math.max(row.count > 0 ? 10 : 0, row.pct)}%`,
                        height: '100%',
                        borderRadius: '999px',
                        background: row.color,
                      }}
                    />
                  </div>
                </Link>
              ))}
            </div>
          </div>

          <Link
            href="/deseos"
            className="ir-plinth ir-card-interactive ir-stack-2"
            style={{ padding: '18px' }}
          >
            <div className="ir-row-between">
              <span className="ir-eyebrow">Roadmap y regalo</span>
              <Sparkle size={19} weight="duotone" color="var(--electric-3)" />
            </div>
            <h2 className="ir-display-md">Próximos Perfumes</h2>
            <p className="ir-meta" style={{ fontSize: '13.5px' }}>
              Top 10 ordenado, proyectos por familia y lista lista para tienda.
            </p>
          </Link>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
              gap: '12px',
            }}
          >
            <Link
              href="/investigar"
              className="ir-card ir-card-interactive ir-stack-2"
              style={{ padding: '14px 16px' }}
            >
              <Binoculars size={19} weight="duotone" color="var(--electric-1)" />
              <strong style={{ fontSize: '15px' }}>Investigar</strong>
              <span className="ir-meta" style={{ fontSize: '12px' }}>
                {investigateCount} para tienda
              </span>
            </Link>

            <Link
              href="/atlas"
              className="ir-card ir-card-interactive ir-stack-2"
              style={{ padding: '14px 16px' }}
            >
              <Compass size={19} weight="duotone" color="var(--electric-2)" />
              <strong style={{ fontSize: '15px' }}>Atlas</strong>
              <span className="ir-meta" style={{ fontSize: '12px' }}>
                3 niveles + mapa
              </span>
            </Link>
          </div>
        </div>
      </section>

      {/* ====================================================================
          FILA 3 · MI ADN OLFATIVO EN 3 PESTAÑAS SERENAS (CERO BOMBARDEO)
         ==================================================================== */}
      {hasDnaSection && (
        <section className="ir-card ir-stack-4 ir-animate-in ir-delay-2">
          <div className="ir-row-between">
            <div>
              <span className="ir-eyebrow">Brújula personal</span>
              <h2 className="ir-display-md">Mi ADN olfativo</h2>
            </div>
            {snapshot.meta.fechaCorteOrigen && (
              <span className="ir-meta tabular" style={{ fontSize: '12.5px' }}>
                Actualizado {snapshot.meta.fechaCorteOrigen}
              </span>
            )}
          </div>

          <div className="ir-tabs" role="tablist" aria-label="Dimensiones de tu ADN olfativo">
            <button
              type="button"
              role="tab"
              className="ir-tab"
              aria-selected={dnaTab === 'identidades'}
              onClick={() => setDnaTab('identidades')}
            >
              3 Identidades
            </button>
            {footprint.length > 0 && (
              <button
                type="button"
                role="tab"
                className="ir-tab"
                aria-selected={dnaTab === 'huella'}
                onClick={() => setDnaTab('huella')}
              >
                Huella /10
                <span className="ir-tab-count tabular">{footprint.length}</span>
              </button>
            )}
            <button
              type="button"
              role="tab"
              className="ir-tab"
              aria-selected={dnaTab === 'limites'}
              onClick={() => setDnaTab('limites')}
            >
              Límites y pendientes
              {pendientesOrigen.length > 0 && (
                <span className="ir-tab-count tabular">
                  {pendientesOrigen.length}
                </span>
              )}
            </button>
          </div>

          {dnaTab === 'identidades' && (
            <div className="ir-stack-4">
              {territories.length > 0 && (
                <div className="ir-versus-grid">
                  {territories.map((t) => (
                    <div
                      key={t.id}
                      style={{
                        padding: '16px',
                        borderRadius: '14px',
                        background: 'var(--input-bg)',
                        border: '1px solid var(--rule)',
                        borderTop: `3.5px solid ${t.color ?? 'var(--electric-1)'}`,
                      }}
                      className="ir-stack-2"
                    >
                      <strong style={{ fontSize: '16px', color: 'var(--ink)' }}>
                        {t.nombre}
                      </strong>
                      <p className="ir-meta" style={{ fontSize: '13.5px' }}>
                        {t.descripcion}
                      </p>
                      {t.referencias.length > 0 && (
                        <p
                          style={{
                            fontSize: '12.5px',
                            color: 'var(--accent)',
                            fontWeight: 600,
                          }}
                        >
                          Ref.: {t.referencias.join(' · ')}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {prefs?.contrasteDulce && (
                <p className="ir-meta" style={{ fontSize: '14px' }}>
                  <strong style={{ color: 'var(--ink)' }}>Matiz clave:</strong>{' '}
                  {prefs.contrasteDulce}
                </p>
              )}
            </div>
          )}

          {dnaTab === 'huella' && footprint.length > 0 && (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns:
                  'repeat(auto-fit, minmax(min(100%, 240px), 1fr))',
                gap: '10px 20px',
              }}
            >
              {footprint.map((fp) => {
                const barColor =
                  fp.tipo === 'evitar'
                    ? 'var(--danger)'
                    : fp.tipo === 'neutral'
                      ? 'var(--electric-2)'
                      : 'var(--electric-1)';
                return (
                  <div key={fp.dimension}>
                    <div
                      className="ir-row-between tabular"
                      style={{ fontSize: '13px', marginBottom: '4px' }}
                    >
                      <span style={{ color: 'var(--ink)', fontWeight: 500 }}>
                        {fp.dimension}
                      </span>
                      <strong style={{ color: barColor }}>
                        {formatScore10(fp.puntaje)}
                      </strong>
                    </div>
                    <div
                      style={{
                        height: '6px',
                        borderRadius: '999px',
                        background: 'var(--input-bg)',
                        overflow: 'hidden',
                      }}
                    >
                      <div
                        style={{
                          width: `${Math.min(100, Math.max(4, fp.puntaje * 10))}%`,
                          height: '100%',
                          borderRadius: '999px',
                          background: barColor,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {dnaTab === 'limites' && (
            <div className="ir-versus-grid">
              {prefs && (
                <div
                  className="ir-stack-3"
                  style={{
                    padding: '16px',
                    borderRadius: '14px',
                    background: 'var(--input-bg)',
                    border: '1px solid var(--rule)',
                  }}
                >
                  {prefs.evitar.length > 0 && (
                    <div className="ir-stack-2">
                      <span className="ir-eyebrow" style={{ fontSize: '11.5px', color: 'var(--danger)' }}>
                        Evitar / penalizar
                      </span>
                      <div className="ir-row" style={{ gap: '6px' }}>
                        {prefs.evitar.map((ev) => (
                          <span
                            key={ev}
                            className="ir-badge"
                            style={{
                              fontSize: '12.5px',
                              padding: '3px 10px',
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

                  {prefs.exploracion.length > 0 && (
                    <div className="ir-stack-2">
                      <span className="ir-eyebrow" style={{ fontSize: '11.5px' }}>
                        Territorio por explorar
                      </span>
                      <div className="ir-row" style={{ gap: '6px' }}>
                        {prefs.exploracion.map((ex) => (
                          <span
                            key={ex}
                            className="ir-badge ir-badge-gold"
                            style={{ fontSize: '12.5px', padding: '3px 10px' }}
                          >
                            {ex}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {pendientesOrigen.length > 0 && (
                <div
                  className="ir-stack-2"
                  style={{
                    padding: '16px',
                    borderRadius: '14px',
                    background: 'var(--input-bg)',
                    border: '1px solid var(--rule)',
                  }}
                >
                  <span className="ir-eyebrow" style={{ fontSize: '11.5px' }}>
                    Próximos datos por completar en chat
                  </span>
                  <ul
                    style={{
                      margin: 0,
                      paddingLeft: '18px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '7px',
                      color: 'var(--secondary)',
                      fontSize: '13.5px',
                    }}
                  >
                    {pendientesOrigen.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
