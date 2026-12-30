'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowsLeftRight,
  Compass,
  MagnifyingGlass,
} from '@phosphor-icons/react';
import { useLab } from '../../context/LabContext';
import {
  ATLAS_GLOSSARY,
  findAtlasLinkedFragrances,
  SENSORY_AXES_LABELS,
} from '../../domain/learning';
import {
  normalizeSearchText,
  type FragranceDerivedSummary,
} from '../../domain/search';
import type { EjeSensorial } from '../../domain/types';

const VALID_AXES = Object.keys(SENSORY_AXES_LABELS) as EjeSensorial[];
type AtlasScopeFilter = 'todos' | 'poseidos' | 'probados' | 'deseos';

export default function AtlasPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { hydrated, summaries, snapshot } = useLab();

  const rawX = searchParams.get('x') as EjeSensorial | null;
  const rawY = searchParams.get('y') as EjeSensorial | null;
  const axisX: EjeSensorial =
    rawX && VALID_AXES.includes(rawX) ? rawX : 'frescor';
  const axisY: EjeSensorial =
    rawY && VALID_AXES.includes(rawY) && rawY !== axisX
      ? rawY
      : axisX === 'dulzor'
        ? 'maderas'
        : 'dulzor';

  const rawScope = searchParams.get('filtro') as AtlasScopeFilter | null;
  const scope: AtlasScopeFilter =
    rawScope && ['todos', 'poseidos', 'probados', 'deseos'].includes(rawScope)
      ? rawScope
      : 'poseidos';

  const [includeCandidates, setIncludeCandidates] = useState(true);
  const [glossaryQuery, setGlossaryQuery] = useState('');
  const [materialFilter, setMaterialFilter] = useState<string>('Todas');
  const [selectedClusterKey, setSelectedClusterKey] = useState<string | null>(
    null
  );

  const updateAtlasUrl = (
    nextX: EjeSensorial,
    nextY: EjeSensorial,
    nextScope: AtlasScopeFilter
  ) => {
    const safeY =
      nextX === nextY
        ? nextX === 'dulzor'
          ? 'frescor'
          : 'dulzor'
        : nextY;
    const params = new URLSearchParams();
    params.set('x', nextX);
    params.set('y', safeY);
    if (nextScope !== 'poseidos') params.set('filtro', nextScope);
    router.replace(`/atlas?${params.toString()}`, { scroll: false });
  };

  const scopedSummaries = useMemo(() => {
    return summaries
      .filter((s) =>
        includeCandidates ? true : !s.fragrance.esSugerenciaAsistente
      )
      .filter((s) => {
        if (scope === 'poseidos') return s.fragrance.propiedad === 'confirmada';
        if (scope === 'probados') return s.isTested;
        if (scope === 'deseos') return Boolean(s.activeWish);
        return true;
      });
  }, [summaries, scope, includeCandidates]);

  // Toma coordenadas documentadas de internet (o ajuste personal si existe) para auto-poblar el mapa
  const { plotted, pending, clusters } = useMemo(() => {
    const withCoords: Array<{
      summary: FragranceDerivedSummary;
      x: number;
      y: number;
    }> = [];
    const withoutCoords: FragranceDerivedSummary[] = [];

    for (const s of scopedSummaries) {
      const valX =
        s.fragrance.ejesSensoriales[axisX] ??
        s.fragrance.perfilReferencia?.macro[axisX];
      const valY =
        s.fragrance.ejesSensoriales[axisY] ??
        s.fragrance.perfilReferencia?.macro[axisY];

      if (typeof valX === 'number' && typeof valY === 'number') {
        withCoords.push({ summary: s, x: valX, y: valY });
      } else {
        withoutCoords.push(s);
      }
    }

    const clusterStep = withCoords.length > 14 ? 1 : 0.75;
    const clusterMap = new Map<
      string,
      { key: string; x: number; y: number; items: FragranceDerivedSummary[] }
    >();
    for (const p of withCoords) {
      // Acota primero al rango visual [1, 5] para que puntos extremos se agrupen en el mismo clúster sin solaparse
      const clampedX = Math.max(1, Math.min(5, p.x));
      const clampedY = Math.max(1, Math.min(5, p.y));
      const bx = Math.round(clampedX / clusterStep) * clusterStep;
      const by = Math.round(clampedY / clusterStep) * clusterStep;
      const key = `${bx.toFixed(2)}-${by.toFixed(2)}`;
      const existing = clusterMap.get(key) ?? {
        key,
        x: bx,
        y: by,
        items: [],
      };
      existing.items.push(p.summary);
      clusterMap.set(key, existing);
    }

    return {
      plotted: withCoords,
      pending: withoutCoords,
      clusters: Array.from(clusterMap.values()),
    };
  }, [scopedSummaries, axisX, axisY]);

  const filteredGlossary = useMemo(() => {
    const q = normalizeSearchText(glossaryQuery);
    if (!q) return ATLAS_GLOSSARY;
    return ATLAS_GLOSSARY.filter((entry) => {
      const hay = normalizeSearchText(
        [
          entry.nombre,
          entry.familia,
          entry.comoReconocerlo,
          entry.seConfundeCon,
          ...entry.terminosClave,
        ].join(' ')
      );
      return hay.includes(q);
    });
  }, [glossaryQuery]);

  if (!hydrated) {
    return <p className="ir-meta">Cargando Atlas olfativo...</p>;
  }

  const returnFromParam = encodeURIComponent(
    `/atlas?x=${axisX}&y=${axisY}${scope !== 'todos' ? `&filtro=${scope}` : ''}`
  );

  const xInfo = SENSORY_AXES_LABELS[axisX];
  const yInfo = SENSORY_AXES_LABELS[axisY];

  return (
    <div className="ir-stack-8">
      <header className="ir-row-between">
        <div>
          <span className="ir-eyebrow">Mapa técnico y glosario</span>
          <h1 className="ir-display-lg">Atlas de ingredientes y coordenadas</h1>
        </div>
        <Link href="/laboratorio" className="ir-btn ir-btn-botanical">
          <ArrowsLeftRight size={17} weight="duotone" />
          Ir al Comparador
        </Link>
      </header>

      <section className="ir-card ir-stack-6" aria-labelledby="mapa-heading">
        <div className="ir-row-between">
          <div>
            <span className="ir-eyebrow">
              <Compass size={16} weight="duotone" /> Mapa de dos ejes (perfiles
              documentados)
            </span>
            <h2 id="mapa-heading" className="ir-display-md">
              {xInfo.titulo} frente a {yInfo.titulo}
            </h2>
          </div>

          <div
            className="ir-scroll-strip"
            role="group"
            aria-label="Filtro del mapa"
          >
            {(
              [
                ['todos', 'Todos'],
                ['poseidos', 'Mis perfumes'],
                ['probados', 'Probados'],
                ['deseos', 'Próximos'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                className="ir-chip"
                aria-pressed={scope === id}
                onClick={() => updateAtlasUrl(axisX, axisY, id)}
              >
                {label}
              </button>
            ))}
            <button
              type="button"
              className="ir-chip"
              aria-pressed={includeCandidates}
              onClick={() => setIncludeCandidates(!includeCandidates)}
            >
              Candidatos
            </button>
          </div>
        </div>

        <div className="ir-row">
          <div className="ir-row">
            <label htmlFor="select-axis-x" className="ir-meta">
              Eje horizontal (X):
            </label>
            <select
              id="select-axis-x"
              className="ir-select"
              style={{ width: 'auto', minHeight: '40px' }}
              value={axisX}
              onChange={(e) =>
                updateAtlasUrl(e.target.value as EjeSensorial, axisY, scope)
              }
            >
              {VALID_AXES.map((ax) => (
                <option key={ax} value={ax}>
                  {SENSORY_AXES_LABELS[ax].titulo}
                </option>
              ))}
            </select>
          </div>

          <div className="ir-row">
            <label htmlFor="select-axis-y" className="ir-meta">
              Eje vertical (Y):
            </label>
            <select
              id="select-axis-y"
              className="ir-select"
              style={{ width: 'auto', minHeight: '40px' }}
              value={axisY}
              onChange={(e) =>
                updateAtlasUrl(axisX, e.target.value as EjeSensorial, scope)
              }
            >
              {VALID_AXES.filter((ax) => ax !== axisX).map((ax) => (
                <option key={ax} value={ax}>
                  {SENSORY_AXES_LABELS[ax].titulo}
                </option>
              ))}
            </select>
          </div>

          <span className="ir-meta tabular" style={{ marginLeft: 'auto' }}>
            En mapa: <strong>{plotted.length}</strong> + Sin ficha técnica:{' '}
            <strong>{pending.length}</strong> = Total:{' '}
            <strong>{scopedSummaries.length}</strong>
          </span>
        </div>

        {plotted.length > 0 && (
          <div className="ir-grid-12">
            <div className="col-7">
              <div
                style={{
                  position: 'relative',
                  height: '380px',
                  background: 'var(--input-bg)',
                  border: '1px solid var(--rule)',
                  borderRadius: '14px',
                  padding: '28px',
                }}
                role="region"
                aria-label={`Mapa sensorial: ${xInfo.titulo} frente a ${yInfo.titulo}`}
              >
                <div
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    left: '28px',
                    right: '28px',
                    top: '50%',
                    borderTop: '1px dashed var(--rule)',
                  }}
                />
                <div
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    top: '28px',
                    bottom: '28px',
                    left: '50%',
                    borderLeft: '1px dashed var(--rule)',
                  }}
                />

                <span
                  className="ir-meta"
                  style={{
                    position: 'absolute',
                    top: '8px',
                    left: '50%',
                    transform: 'translateX(-50%)',
                    fontSize: '12px',
                  }}
                >
                  ↑ {yInfo.titulo}: {yInfo.alto} (5)
                </span>
                <span
                  className="ir-meta"
                  style={{
                    position: 'absolute',
                    bottom: '8px',
                    left: '50%',
                    transform: 'translateX(-50%)',
                    fontSize: '12px',
                  }}
                >
                  ↓ {yInfo.bajo} (1)
                </span>
                <span
                  className="ir-meta"
                  style={{
                    position: 'absolute',
                    left: '12px',
                    bottom: '30px',
                    fontSize: '12px',
                  }}
                >
                  {xInfo.bajo} (1)
                </span>
                <span
                  className="ir-meta"
                  style={{
                    position: 'absolute',
                    right: '12px',
                    bottom: '30px',
                    fontSize: '12px',
                  }}
                >
                  {xInfo.alto} (5) →
                </span>

                {clusters.map((cluster) => {
                  const pctX =
                    14 + ((Math.max(1, Math.min(5, cluster.x)) - 1) / 4) * 72;
                  const pctY =
                    78 - ((Math.max(1, Math.min(5, cluster.y)) - 1) / 4) * 58;
                  const compactDotMode = clusters.length > 9;
                  const isSelected = selectedClusterKey === cluster.key;
                  const hasOwned = cluster.items.some(
                    (it) => it.fragrance.propiedad === 'confirmada'
                  );

                  if (compactDotMode || cluster.items.length > 1) {
                    const size =
                      cluster.items.length > 1
                        ? Math.min(34, 24 + cluster.items.length * 2)
                        : 18;
                    return (
                      <button
                        key={cluster.key}
                        type="button"
                        onClick={() =>
                          setSelectedClusterKey(isSelected ? null : cluster.key)
                        }
                        style={{
                          position: 'absolute',
                          left: `${pctX}%`,
                          top: `${pctY}%`,
                          transform: `translate(-50%, -50%) scale(${isSelected ? 1.22 : 1})`,
                          width: `${size}px`,
                          height: `${size}px`,
                          borderRadius: '999px',
                          background: hasOwned
                            ? 'var(--electric-1)'
                            : 'var(--electric-2)',
                          color: '#07101d',
                          border: isSelected
                            ? '2.5px solid var(--ink)'
                            : '2px solid var(--surface)',
                          boxShadow: isSelected
                            ? '0 0 0 4px rgba(0, 200, 150, 0.28)'
                            : '0 4px 12px rgba(0, 0, 0, 0.18)',
                          fontWeight: 700,
                          fontSize: '11px',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer',
                          zIndex: isSelected ? 10 : 2,
                          transition: 'transform 160ms ease',
                        }}
                        title={`${cluster.items.map((i) => i.fragrance.nombre).join(', ')} (${xInfo.titulo}: ${cluster.x}, ${yInfo.titulo}: ${cluster.y})`}
                        aria-label={`${cluster.items.length} ${cluster.items.length === 1 ? 'perfume' : 'perfumes'}: ${cluster.items.map((i) => i.fragrance.nombre).join(', ')}`}
                        aria-expanded={isSelected}
                      >
                        {cluster.items.length > 1 ? cluster.items.length : ''}
                      </button>
                    );
                  }

                  const item = cluster.items[0]!;
                  const isOwned = item.fragrance.propiedad === 'confirmada';
                  return (
                    <Link
                      key={cluster.key}
                      href={`/ficha/${encodeURIComponent(item.fragrance.id)}?from=${returnFromParam}`}
                      prefetch={false}
                      style={{
                        position: 'absolute',
                        left: `${pctX}%`,
                        top: `${pctY}%`,
                        transform: 'translate(-50%, -50%)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        padding: '4px 9px',
                        borderRadius: '999px',
                        background: isOwned
                          ? 'var(--btn-botanical-bg)'
                          : 'var(--raised-strong)',
                        border: `1.5px solid ${isOwned ? 'var(--electric-1)' : 'var(--electric-2)'}`,
                        fontSize: '11px',
                        fontWeight: 600,
                        maxWidth: '132px',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        color: 'var(--ink)',
                      }}
                      title={`${item.fragrance.nombre} (${xInfo.titulo}: ${cluster.x}, ${yInfo.titulo}: ${cluster.y})`}
                    >
                      {item.fragrance.nombre}
                    </Link>
                  );
                })}
              </div>

              <p className="ir-meta" style={{ fontSize: '12px', marginTop: '8px' }}>
                Verde = En mi colección · Azul = Probado/candidato. Toca
                cualquier punto o número para desplegar los perfumes de esa zona.
              </p>

              {selectedClusterKey && (
                <div
                  className="ir-card ir-stack-2"
                  style={{ marginTop: '10px', padding: '14px' }}
                >
                  <p className="ir-label">
                    Perfumes en esta coordenada:
                  </p>
                  <div className="ir-row">
                    {clusters
                      .find((c) => c.key === selectedClusterKey)
                      ?.items.map((it) => (
                        <Link
                          key={it.fragrance.id}
                          href={`/ficha/${encodeURIComponent(it.fragrance.id)}?from=${returnFromParam}`}
                          prefetch={false}
                          className="ir-btn ir-btn-secondary"
                          style={{ minHeight: '36px', fontSize: '13px', padding: '5px 12px' }}
                        >
                          {it.fragrance.nombre} →
                        </Link>
                      ))}
                  </div>
                </div>
              )}
            </div>

            <div className="col-5 ir-stack-3">
              <span className="ir-label">
                Tabla de coordenadas ({plotted.length})
              </span>
              <div
                style={{
                  background: 'var(--input-bg)',
                  border: '1px solid var(--rule)',
                  borderRadius: '14px',
                  maxHeight: '380px',
                  overflowY: 'auto',
                }}
              >
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--rule)' }}>
                      <th
                        style={{
                          textAlign: 'left',
                          padding: '10px 14px',
                          fontSize: '12.5px',
                          color: 'var(--secondary)',
                        }}
                      >
                        Fragancia
                      </th>
                      <th
                        className="tabular"
                        style={{
                          textAlign: 'right',
                          padding: '10px 12px',
                          fontSize: '12.5px',
                          color: 'var(--secondary)',
                        }}
                      >
                        {xInfo.titulo}
                      </th>
                      <th
                        className="tabular"
                        style={{
                          textAlign: 'right',
                          padding: '10px 12px',
                          fontSize: '12.5px',
                          color: 'var(--secondary)',
                        }}
                      >
                        {yInfo.titulo}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {plotted.map((p) => (
                      <tr
                        key={p.summary.fragrance.id}
                        style={{ borderBottom: '1px solid var(--rule)' }}
                      >
                        <td style={{ padding: '10px 14px', fontSize: '13.5px' }}>
                          <Link
                            href={`/ficha/${encodeURIComponent(p.summary.fragrance.id)}?from=${returnFromParam}`}
                            prefetch={false}
                            style={{ color: 'var(--accent)', fontWeight: 600 }}
                          >
                            {p.summary.fragrance.nombre}
                          </Link>
                        </td>
                        <td
                          className="tabular"
                          style={{ textAlign: 'right', padding: '10px 12px' }}
                        >
                          {p.x}/5
                        </td>
                        <td
                          className="tabular"
                          style={{ textAlign: 'right', padding: '10px 12px' }}
                        >
                          {p.y}/5
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Sinergias clave del motor olfativo */}
      {snapshot.meta.sinergiasClave &&
        snapshot.meta.sinergiasClave.length > 0 && (
          <section className="ir-card ir-stack-4">
            <div>
              <span className="ir-eyebrow">Red de combinaciones y patrones</span>
              <h2 className="ir-display-lg">
                Sinergias olfativas que explican tu gusto
              </h2>
            </div>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
                gap: '14px',
              }}
            >
              {snapshot.meta.sinergiasClave.map((syn) => {
                const badgeMeta =
                  syn.tipo === 'alerta'
                    ? { label: 'Riesgo / alerta', cls: 'ir-badge-warn' }
                    : syn.tipo === 'exploracion'
                      ? { label: 'Por explorar', cls: 'ir-badge-gold' }
                      : { label: 'Alta afinidad', cls: 'ir-badge-owned' };
                return (
                  <article
                    key={syn.combinacion}
                    style={{
                      padding: '16px',
                      borderRadius: '14px',
                      background: 'var(--input-bg)',
                      border: '1px solid var(--rule)',
                    }}
                    className="ir-stack-2"
                  >
                    <div className="ir-row-between" style={{ gap: '8px' }}>
                      <strong style={{ fontSize: '15px', color: 'var(--ink)' }}>
                        {syn.combinacion}
                      </strong>
                      <span className={`ir-badge ${badgeMeta.cls}`}>
                        {badgeMeta.label}
                      </span>
                    </div>
                    <p style={{ fontSize: '14px', color: 'var(--secondary)' }}>
                      {syn.interpretacion}
                    </p>
                    {syn.referencias.length > 0 && (
                      <p className="ir-meta" style={{ fontSize: '12.5px' }}>
                        Ref.: {syn.referencias.join(' · ')}
                      </p>
                    )}
                  </article>
                );
              })}
            </div>
          </section>
        )}

      {/* Conceptos futuros de perfumería original (IsReal Parfum Lab) */}
      {snapshot.meta.conceptosOriginales &&
        snapshot.meta.conceptosOriginales.length > 0 && (
          <section className="ir-card ir-stack-4">
            <div>
              <span className="ir-eyebrow">
                Horizonte creativo · Composiciones propias
              </span>
              <h2 className="ir-display-lg">
                Primeras direcciones conceptuales de IsReal Parfum
              </h2>
            </div>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns:
                  'repeat(auto-fit, minmax(min(100%, 260px), 1fr))',
                gap: '14px',
              }}
            >
              {snapshot.meta.conceptosOriginales.map((concept, idx) => {
                const aura =
                  idx === 0
                    ? 'ir-aura-fresh'
                    : idx === 1
                      ? 'ir-aura-amber'
                      : 'ir-aura-wood';
                return (
                  <article
                    key={concept.nombre}
                    className="ir-stack-2"
                    style={{
                      padding: '16px',
                      borderRadius: '14px',
                      background: 'var(--input-bg)',
                      border: '1px solid var(--rule)',
                    }}
                  >
                    <div className={`ir-aura-ribbon ${aura}`} />
                    <span className="ir-eyebrow" style={{ fontSize: '11.5px' }}>
                      {concept.territorio}
                    </span>
                    <h3 className="font-display" style={{ fontSize: '23px' }}>
                      {concept.nombre}
                    </h3>
                    <div className="ir-row" style={{ gap: '6px' }}>
                      {concept.notas.map((n) => (
                        <span
                          key={n}
                          className="ir-badge"
                          style={{ fontSize: '12px', padding: '2px 8px' }}
                        >
                          {n}
                        </span>
                      ))}
                    </div>
                    {concept.descripcion && (
                      <p
                        className="ir-meta"
                        style={{ fontSize: '13px', marginTop: '4px' }}
                      >
                        {concept.descripcion}
                      </p>
                    )}
                  </article>
                );
              })}
            </div>
          </section>
        )}

      {/* Materias primas y acordes prioritarios para el futuro laboratorio */}
      {snapshot.meta.materiasLaboratorio &&
        snapshot.meta.materiasLaboratorio.length > 0 && (() => {
          const filteredMaterials = snapshot.meta.materiasLaboratorio.filter(
            (m) => materialFilter === 'Todas' || m.prioridad === materialFilter
          );
          return (
          <section className="ir-card ir-stack-4">
            <div className="ir-row-between">
              <div>
                <span className="ir-eyebrow">Futuro laboratorio de formulación</span>
                <h2 className="ir-display-lg tabular">
                  Materias primas y acordes prioritarios (
                  {materialFilter === 'Todas'
                    ? filteredMaterials.length
                    : `${filteredMaterials.length} de ${snapshot.meta.materiasLaboratorio.length}`}
                  )
                </h2>
              </div>
              <div
                className="ir-scroll-strip"
                style={{ gap: '6px' }}
                role="group"
                aria-label="Filtrar materias primas por prioridad"
              >
                {(['Todas', 'Muy alta', 'Alta', 'Media-alta', 'Experimental'] as const).map(
                  (prio) => (
                    <button
                      key={prio}
                      type="button"
                      className="ir-chip"
                      style={{ minHeight: '34px', fontSize: '12.5px' }}
                      aria-pressed={materialFilter === prio}
                      onClick={() => setMaterialFilter(prio)}
                    >
                      {prio}
                    </button>
                  )
                )}
              </div>
            </div>

            <p className="ir-meta" style={{ fontSize: '13.5px' }}>
              Orientación conceptual para seleccionar materiales que estudiar en
              el futuro laboratorio; las pirámides comerciales describen notas
              percibidas, no fórmulas reales ni proporciones.
            </p>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))',
                gap: '12px',
              }}
            >
              {filteredMaterials.map((mat) => (
                  <article
                    key={mat.nombre}
                    style={{
                      padding: '14px',
                      borderRadius: '14px',
                      background: 'var(--input-bg)',
                      border: '1px solid var(--rule)',
                    }}
                    className="ir-stack-2"
                  >
                    <div className="ir-row-between" style={{ gap: '8px' }}>
                      <strong style={{ fontSize: '15px', color: 'var(--ink)' }}>
                        {mat.nombre}
                      </strong>
                      <span
                        className={`ir-badge ${
                          mat.prioridad === 'Muy alta'
                            ? 'ir-badge-owned'
                            : mat.prioridad === 'Alta'
                              ? 'ir-badge-gold'
                              : ''
                        }`}
                        style={{ fontSize: '11.5px', padding: '2px 8px' }}
                      >
                        {mat.prioridad}
                      </span>
                    </div>
                    <p style={{ fontSize: '13.5px', color: 'var(--secondary)' }}>
                      {mat.objetivo}
                    </p>
                    {mat.nota && (
                      <p className="ir-meta" style={{ fontSize: '12px' }}>
                        Nota: {mat.nota}
                      </p>
                    )}
                  </article>
                ))}
            </div>
          </section>
          );
        })()}

      <section className="ir-stack-4" aria-labelledby="glosario-heading">
        <div className="ir-row-between">
          <div>
            <span className="ir-eyebrow">Materia prima frente a acorde</span>
            <h2 id="glosario-heading" className="ir-display-lg">
              Glosario de ingredientes y ejercicios de contraste
            </h2>
          </div>

          <div style={{ position: 'relative', minWidth: '250px' }}>
            <span className="ir-search-icon" aria-hidden="true">
              <MagnifyingGlass size={18} weight="duotone" />
            </span>
            <label htmlFor="atlas-search" className="sr-only">
              Buscar ingrediente o familia en el Atlas
            </label>
            <input
              id="atlas-search"
              type="search"
              className="ir-search-input"
              placeholder="Buscar nota..."
              value={glossaryQuery}
              onChange={(e) => setGlossaryQuery(e.target.value)}
            />
          </div>
        </div>

        <div className="ir-grid-cards">
          {filteredGlossary.map((entry) => {
            const linked = findAtlasLinkedFragrances(entry, summaries);
            return (
              <article key={entry.id} className="ir-card ir-stack-3">
                <div className="ir-row-between">
                  <span className="ir-eyebrow">{entry.familia}</span>
                  <span className="ir-badge">
                    {entry.naturaleza === 'materia_prima'
                      ? 'Materia prima natural'
                      : entry.naturaleza === 'acorde_comercial'
                        ? 'Acorde / nota comercial'
                        : 'Materia prima y acorde'}
                  </span>
                </div>

                <h3 className="ir-display-md">{entry.nombre}</h3>

                <div className="ir-stack-2" style={{ fontSize: '14.5px' }}>
                  <p>
                    <strong>Cómo reconocerlo:</strong>{' '}
                    <span style={{ color: 'var(--secondary)' }}>
                      {entry.comoReconocerlo}
                    </span>
                  </p>
                  <p>
                    <strong>Se confunde con:</strong>{' '}
                    <span style={{ color: 'var(--secondary)' }}>
                      {entry.seConfundeCon}
                    </span>
                  </p>
                  <p style={{ color: 'var(--isreal-sage)' }}>
                    <strong>Ejercicio de contraste:</strong>{' '}
                    {entry.ejercicioContraste}
                  </p>
                </div>

                <div
                  style={{
                    paddingTop: '12px',
                    borderTop: '1px solid var(--rule)',
                  }}
                  className="ir-stack-2"
                >
                  <span className="ir-meta">
                    Presente en tu archivo ({linked.length}):
                  </span>
                  {linked.length === 0 ? (
                    <p className="ir-meta">Sin vínculos aún en tu archivo.</p>
                  ) : (
                    <div className="ir-row" style={{ gap: '8px' }}>
                      {linked.slice(0, 4).map((ev) => (
                        <Link
                          key={ev.fragrance.id}
                          href={`/ficha/${encodeURIComponent(ev.fragrance.id)}?from=${returnFromParam}`}
                          prefetch={false}
                          className="ir-badge ir-badge-gold"
                        >
                          {ev.fragrance.nombre}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
