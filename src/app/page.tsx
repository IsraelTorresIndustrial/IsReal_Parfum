'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight, CaretDown, CaretUp, Sparkle } from '@phosphor-icons/react';
import { useLab } from '../context/LabContext';
import { formatScore10 } from '../domain/radar';
import { buildPublicGiftProjection } from '../domain/gifts';
import { Shelf } from '../components/Shelf';

type DnaTab = 'identidades' | 'huella' | 'limites';

export default function InicioPage() {
  const { hydrated, summaries, snapshot } = useLab();
  const [dnaTab, setDnaTab] = useState<DnaTab>('identidades');
  const [storyOpen, setStoryOpen] = useState(false);

  const myPerfumes = useMemo(() => {
    const owned = summaries.filter((item) => item.isOwnedByMe);
    return [...owned].sort((a, b) => {
      const numA = a.fragrance.afinidadEstimada ?? -1;
      const numB = b.fragrance.afinidadEstimada ?? -1;
      if (numA !== numB) return numB - numA;
      return b.lastActivityAt.localeCompare(a.lastActivityAt);
    });
  }, [summaries]);

  const publicNextList = useMemo(
    () => buildPublicGiftProjection(snapshot.wishes, snapshot.fragrances),
    [snapshot.wishes, snapshot.fragrances]
  );

  const investigateCount = useMemo(
    () => summaries.filter((s) => Boolean(s.fragrance.investigacion)).length,
    [summaries]
  );

  const testedNoBottleCount = useMemo(
    () =>
      summaries.filter(
        (s) =>
          !s.isOwnedByMe && !s.fragrance.esSugerenciaAsistente && s.isTested
      ).length,
    [summaries]
  );

  const prefs = snapshot.meta.preferenciasEstructuradas ?? null;
  const territories = snapshot.meta.territorios ?? [];
  const footprint = snapshot.meta.huellaPreferencias ?? [];
  const pendientesOrigen = snapshot.meta.pendientesOrigen ?? [];
  const hasDnaSection =
    territories.length > 0 ||
    footprint.length > 0 ||
    Boolean(prefs) ||
    pendientesOrigen.length > 0;

  return (
    <div className="journal">
      {/* ====================================================================
          PORTADA EDITORIAL CON FOTOGRAFÍA Y PULSO REAL DE LA COLECCIÓN
         ==================================================================== */}
      <header className="journal-cover ir-animate-in">
        <div className="journal-intro">
          <span className="imprint">
            Mi diario olfativo · IsReal Parfum
          </span>
          <h1>
            Hola, soy <em>Israel.</em>
          </h1>
          <p>
            No soy perfumista ni experto en fragancias. Soy alguien que disfruta
            descubrir nuevos aromas, entender por qué le gustan y aprender un
            poco más con cada perfume que prueba.
          </p>

          <button
            type="button"
            className="journal-story-toggle"
            aria-expanded={storyOpen}
            aria-controls="historia-isreal"
            onClick={() => setStoryOpen((v) => !v)}
          >
            <span>
              {storyOpen ? 'Ocultar historia' : 'Leer más sobre este diario'}
            </span>
            {storyOpen ? (
              <CaretUp size={15} weight="bold" aria-hidden="true" />
            ) : (
              <CaretDown size={15} weight="bold" aria-hidden="true" />
            )}
          </button>

          <div className="ir-row">
            <Link href="/coleccion" className="ir-btn ir-btn-primary">
              Ver mi colección <ArrowRight size={18} />
            </Link>
            <Link href="/deseos" className="ir-btn ir-btn-secondary">
              <Sparkle size={17} weight="duotone" aria-hidden="true" />
              Próximos perfumes
            </Link>
          </div>

          {hydrated && summaries.length > 0 && (
            <div className="journal-stats tabular" aria-label="Resumen del archivo">
              <Link href="/coleccion?prop=mios">
                <strong>{myPerfumes.length}</strong> en mi estante
              </Link>
              <Link href="/deseos">
                <strong>{publicNextList.length}</strong> en Roadmap
              </Link>
              <Link href="/coleccion?prop=sin_frasco">
                <strong>{testedNoBottleCount}</strong> probados
              </Link>
              <Link href="/investigar">
                <strong>{investigateCount}</strong> para investigar
              </Link>
            </div>
          )}
        </div>

        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          className="cover-photo"
          width="1200"
          height="800"
          fetchPriority="high"
          src="/escenas/diario-1200.webp"
          srcSet="/escenas/diario-660.webp 660w, /escenas/diario-1200.webp 1200w"
          sizes="(max-width: 760px) 100vw, (max-width: 1328px) 49vw, 636px"
          alt="Frasco azul, estuche y tiras de papel junto a un cuaderno abierto frente al mar"
        />
      </header>

      {storyOpen && (
        <section
          id="historia-isreal"
          className="journal-story ir-animate-in"
          aria-label="Historia de IsReal Parfum"
        >
          <div className="journal-story-grid">
            <article className="journal-story-card">
              <span className="imprint">01 · En la piel</span>
              <p>
                Me interesa cómo cambia una fragancia sobre mi piel, cómo se
                comporta durante el día y qué sensaciones me transmite. A veces
                un perfume me encanta desde el primer momento y, después de
                varias horas, cambio completamente de opinión. Otras veces
                redescubro algo que ya tenía en mi colección.
              </p>
            </article>
            <article className="journal-story-card">
              <span className="imprint">02 · Por qué nace</span>
              <p>
                IsReal Parfum nace de esa curiosidad. Es mi espacio personal
                para registrar experiencias, conocer nuevas notas, comparar
                fragancias, encontrar buenas oportunidades y construir una
                colección que realmente me represente.
              </p>
            </article>
            <article className="journal-story-card">
              <span className="imprint">03 · Mi criterio</span>
              <p>
                No busco tener el perfume más caro ni la colección más grande.
                Quiero encontrar aromas que disfrute, entender qué los hace
                especiales y, quizás algún día, crear algo propio.
              </p>
            </article>
          </div>
          <p className="journal-story-signoff">
            Este es mi proceso de descubrimiento, un aroma a la vez.
          </p>
        </section>
      )}

      {/* ====================================================================
          ESTANTERÍA DESTACADA (TOP 4 FAVORITOS PROPIOS CON ESCENAS)
         ==================================================================== */}
      {hydrated && myPerfumes.length > 0 && (
        <section className="ir-stack-4 ir-animate-in">
          <div className="ir-row-between">
            <div>
              <span className="imprint">Estantería actual</span>
              <h2 className="ir-display-lg">En mi estante</h2>
            </div>
            <Link href="/coleccion?prop=mios" className="text-action">
              Ver los {myPerfumes.length} frascos <ArrowRight size={17} />
            </Link>
          </div>
          <Shelf items={myPerfumes.slice(0, 4)} from="/" />
        </section>
      )}

      {/* ====================================================================
          ÍNDICE EDITORIAL DE 3 PORTALES
         ==================================================================== */}
      <section className="journal-index" aria-label="Explorar el diario">
        <Link href="/investigar">
          <span className="imprint">
            En la perfumería · {investigateCount} opciones
          </span>
          Qué quiero probar <ArrowUpRight />
        </Link>
        <Link href="/atlas">
          <span className="imprint">Atlas olfativo · 7 familias y 3 niveles</span>
          Aprender a oler <ArrowUpRight />
        </Link>
        <Link href="/deseos">
          <span className="imprint">Hoja de ruta y guía de regalo</span>
          Próximos perfumes <ArrowUpRight />
        </Link>
      </section>

      {/* ====================================================================
          MI ADN OLFATIVO EN 3 PESTAÑAS SERENAS
         ==================================================================== */}
      {hasDnaSection && (
        <section className="ir-card ir-stack-4 ir-animate-in">
          <div className="ir-row-between">
            <div>
              <span className="imprint">Brújula personal</span>
              <h2 className="ir-display-md">Mi ADN olfativo</h2>
            </div>
            {snapshot.meta.fechaCorteOrigen && (
              <span className="ir-meta tabular" style={{ fontSize: '12.5px' }}>
                Actualizado {snapshot.meta.fechaCorteOrigen}
              </span>
            )}
          </div>

          <div
            className="ir-tabs"
            role="tablist"
            aria-label="Dimensiones de tu ADN olfativo"
          >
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
                      : 'var(--accent)';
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
                      <span
                        className="ir-eyebrow"
                        style={{ fontSize: '11.5px', color: 'var(--danger)' }}
                      >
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
