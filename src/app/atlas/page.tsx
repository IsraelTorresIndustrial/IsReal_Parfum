'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowLeft,
  Compass,
  MagnifyingGlass,
  Sparkle,
} from '@phosphor-icons/react';
import { useLab } from '../../context/LabContext';
import {
  ATLAS_GLOSSARY,
  findAtlasLinkedFragrances,
  SENSORY_AXES_LABELS,
} from '../../domain/learning';
import { normalizeSearchText, type FragranceDerivedSummary } from '../../domain/search';
import type { EjeSensorial } from '../../domain/types';

const VALID_AXES = Object.keys(SENSORY_AXES_LABELS) as EjeSensorial[];

type AtlasScopeFilter = 'todos' | 'poseidos' | 'probados' | 'deseos';

export default function AtlasPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { hydrated, summaries } = useLab();

  // Ejes persistidos en URL para abrir una ficha y regresar sin perder ejes (docs/PRODUCTO.md)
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
      : 'todos';

  const [glossaryQuery, setGlossaryQuery] = useState('');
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
    if (nextScope !== 'todos') params.set('filtro', nextScope);
    router.replace(`/atlas?${params.toString()}`, { scroll: false });
  };

  const scopedSummaries = useMemo(() => {
    return summaries
      .filter((s) => !s.fragrance.esSugerenciaAsistente)
      .filter((s) => {
        if (scope === 'poseidos') return s.fragrance.propiedad === 'confirmada';
        if (scope === 'probados') return s.isTested;
        if (scope === 'deseos') return Boolean(s.activeWish);
        return true;
      });
  }, [summaries, scope]);

  const { plotted, pending, clusters } = useMemo(() => {
    const withCoords: Array<{
      summary: FragranceDerivedSummary;
      x: number;
      y: number;
    }> = [];
    const withoutCoords: FragranceDerivedSummary[] = [];

    for (const s of scopedSummaries) {
      const valX = s.fragrance.ejesSensoriales[axisX];
      const valY = s.fragrance.ejesSensoriales[axisY];
      if (typeof valX === 'number' && typeof valY === 'number') {
        withCoords.push({ summary: s, x: valX, y: valY });
      } else {
        withoutCoords.push(s);
      }
    }

    const clusterMap = new Map<
      string,
      { key: string; x: number; y: number; items: FragranceDerivedSummary[] }
    >();
    for (const p of withCoords) {
      const key = `${p.x}-${p.y}`;
      const existing = clusterMap.get(key) ?? {
        key,
        x: p.x,
        y: p.y,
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
          <span className="ir-eyebrow">Aprendizaje sensorial · Hito 2</span>
          <h1 className="ir-display-lg">Atlas de ingredientes y mapa olfativo</h1>
        </div>
        <Link href="/laboratorio" className="ir-btn ir-btn-secondary">
          <ArrowLeft size={16} weight="bold" />
          Mesa de laboratorio
        </Link>
      </header>

      {/* Mapa sensorial 2D + Tabla accesible sincronizada + Pendientes sin coordenadas */}
      <section className="ir-card ir-stack-6" aria-labelledby="mapa-heading">
        <div className="ir-row-between">
          <div>
            <span className="ir-eyebrow">
              <Compass size={16} weight="duotone" /> Mapa personal de dos ejes
            </span>
            <h2 id="mapa-heading" className="ir-display-md">
              {xInfo.titulo} frente a {yInfo.titulo}
            </h2>
          </div>

          <div className="ir-row" role="group" aria-label="Filtro del mapa">
            {(
              [
                ['todos', 'Todos'],
                ['poseidos', 'Lo tengo'],
                ['probados', 'Probados'],
                ['deseos', 'En deseos'],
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

          {/* Verificación explícita ir-atlas: visibles + pendientes === selección filtrada */}
          <span className="ir-meta tabular" style={{ marginLeft: 'auto' }}>
            En mapa: <strong>{plotted.length}</strong> + Pendientes:{' '}
            <strong>{pending.length}</strong> = Total filtrado:{' '}
            <strong>{scopedSummaries.length}</strong>
          </span>
        </div>

        {plotted.length === 0 ? (
          <div
            className="ir-alert ir-stack-2"
            style={{ background: 'var(--surface)' }}
          >
            <p className="ir-row" style={{ gap: '8px', fontWeight: 600 }}>
              <Sparkle size={18} weight="duotone" color="var(--accent)" />
              ¿Cómo empezar a poblar tu mapa sensorial?
            </p>
            <p className="ir-meta">
              No inventamos coordenadas automáticas. Abre cualquiera de tus
              fragancias abajo y califica del 1 al 5 su{' '}
              <strong>{xInfo.titulo.toLowerCase()}</strong> y{' '}
              <strong>{yInfo.titulo.toLowerCase()}</strong> según lo que hayas
              percibido en tu piel.
            </p>
          </div>
        ) : (
          <div className="ir-grid-12">
            {/* Plano cartesiano interactivo 5x5 con agrupación de colisiones por teclado */}
            <div className="col-7">
              <div
                style={{
                  position: 'relative',
                  height: '340px',
                  background: 'var(--surface)',
                  border: '1px solid var(--rule)',
                  borderRadius: '12px',
                  padding: '28px',
                }}
                role="region"
                aria-label={`Mapa sensorial: ${xInfo.titulo} frente a ${yInfo.titulo}`}
              >
                {/* Líneas guía centrales */}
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

                {/* Etiquetas de extremos */}
                <span
                  className="ir-meta"
                  style={{
                    position: 'absolute',
                    top: '6px',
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
                    bottom: '6px',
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
                    left: '10px',
                    bottom: '28px',
                    fontSize: '12px',
                  }}
                >
                  {xInfo.bajo} (1)
                </span>
                <span
                  className="ir-meta"
                  style={{
                    position: 'absolute',
                    right: '10px',
                    bottom: '28px',
                    fontSize: '12px',
                  }}
                >
                  {xInfo.alto} (5) →
                </span>

                {/* Puntos y grupos en colisión */}
                {clusters.map((cluster) => {
                  const pctX = 12 + ((cluster.x - 1) / 4) * 76;
                  const pctY = 86 - ((cluster.y - 1) / 4) * 72;

                  if (cluster.items.length === 1) {
                    const item = cluster.items[0]!;
                    return (
                      <Link
                        key={cluster.key}
                        href={`/ficha/${encodeURIComponent(item.fragrance.id)}?from=${returnFromParam}`}
                        style={{
                          position: 'absolute',
                          left: `${pctX}%`,
                          top: `${pctY}%`,
                          transform: 'translate(-50%, -50%)',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          padding: '6px 10px',
                          borderRadius: '999px',
                          background: 'var(--selected)',
                          border: '1px solid var(--accent)',
                          fontSize: '12px',
                          fontWeight: 600,
                          maxWidth: '170px',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                        title={`${item.fragrance.nombre} (${xInfo.titulo}: ${cluster.x}, ${yInfo.titulo}: ${cluster.y})`}
                      >
                        {item.fragrance.nombre}
                      </Link>
                    );
                  }

                  return (
                    <button
                      key={cluster.key}
                      type="button"
                      onClick={() =>
                        setSelectedClusterKey(
                          selectedClusterKey === cluster.key
                            ? null
                            : cluster.key
                        )
                      }
                      style={{
                        position: 'absolute',
                        left: `${pctX}%`,
                        top: `${pctY}%`,
                        transform: 'translate(-50%, -50%)',
                        padding: '6px 12px',
                        borderRadius: '999px',
                        background: 'var(--accent)',
                        color: 'var(--isreal-obsidian)',
                        border: 'none',
                        fontWeight: 700,
                        fontSize: '12px',
                        cursor: 'pointer',
                      }}
                      aria-expanded={selectedClusterKey === cluster.key}
                    >
                      {cluster.items.length} fragancias ({cluster.x},{cluster.y})
                    </button>
                  );
                })}
              </div>

              {selectedClusterKey && (
                <div
                  className="ir-card ir-stack-2"
                  style={{ marginTop: '12px', padding: '16px' }}
                >
                  <p className="ir-label">
                    Fragancias agrupadas en coordenada ({selectedClusterKey}):
                  </p>
                  <div className="ir-row">
                    {clusters
                      .find((c) => c.key === selectedClusterKey)
                      ?.items.map((it) => (
                        <Link
                          key={it.fragrance.id}
                          href={`/ficha/${encodeURIComponent(it.fragrance.id)}?from=${returnFromParam}`}
                          className="ir-btn ir-btn-secondary"
                        >
                          {it.fragrance.nombre} →
                        </Link>
                      ))}
                  </div>
                </div>
              )}
            </div>

            {/* Lista / tabla accesible equivalente para quien prefiera texto (docs/PRODUCTO.md) */}
            <div className="col-5 ir-stack-3">
              <span className="ir-label">
                Vista en tabla accesible ({plotted.length})
              </span>
              <div
                style={{
                  background: 'var(--surface)',
                  border: '1px solid var(--rule)',
                  borderRadius: '12px',
                  overflow: 'hidden',
                }}
              >
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--rule)' }}>
                      <th
                        style={{
                          textAlign: 'left',
                          padding: '10px 14px',
                          fontSize: '13px',
                          color: 'var(--secondary)',
                        }}
                      >
                        Fragancia
                      </th>
                      <th
                        className="tabular"
                        style={{
                          textAlign: 'right',
                          padding: '10px 14px',
                          fontSize: '13px',
                          color: 'var(--secondary)',
                        }}
                      >
                        {xInfo.titulo}
                      </th>
                      <th
                        className="tabular"
                        style={{
                          textAlign: 'right',
                          padding: '10px 14px',
                          fontSize: '13px',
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
                        <td style={{ padding: '10px 14px', fontSize: '14px' }}>
                          <Link
                            href={`/ficha/${encodeURIComponent(p.summary.fragrance.id)}?from=${returnFromParam}`}
                            style={{ color: 'var(--accent)', fontWeight: 500 }}
                          >
                            {p.summary.fragrance.nombre}
                          </Link>
                        </td>
                        <td
                          className="tabular"
                          style={{ textAlign: 'right', padding: '10px 14px' }}
                        >
                          {p.x}/5
                        </td>
                        <td
                          className="tabular"
                          style={{ textAlign: 'right', padding: '10px 14px' }}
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

        {/* Elementos pendientes de coordenadas */}
        {pending.length > 0 && (
          <div className="ir-stack-2">
            <span className="ir-meta">
              Pendientes de calificar en {xInfo.titulo.toLowerCase()} o{' '}
              {yInfo.titulo.toLowerCase()} ({pending.length}):
            </span>
            <div className="ir-row">
              {pending.slice(0, 14).map((s) => (
                <Link
                  key={s.fragrance.id}
                  href={`/ficha/${encodeURIComponent(s.fragrance.id)}?from=${returnFromParam}`}
                  className="ir-chip"
                >
                  Calificar “{s.fragrance.nombre}”
                </Link>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Glosario y procedencia con pruebas vinculadas */}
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
              placeholder="Buscar nota o materia prima..."
              value={glossaryQuery}
              onChange={(e) => setGlossaryQuery(e.target.value)}
            />
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))',
            gap: '20px',
          }}
        >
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

                <div className="ir-stack-2" style={{ fontSize: '15px' }}>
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
                    Evidencia vinculada en tu archivo ({linked.length}):
                  </span>
                  {linked.length === 0 ? (
                    <p className="ir-meta">
                      Pendiente de respaldo en tus sesiones actuales.
                    </p>
                  ) : (
                    <ul
                      style={{
                        listStyle: 'none',
                        padding: 0,
                        margin: 0,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '8px',
                      }}
                    >
                      {linked.slice(0, 3).map((ev) => (
                        <li
                          key={ev.fragrance.id}
                          style={{ fontSize: '14px' }}
                        >
                          <Link
                            href={`/ficha/${encodeURIComponent(ev.fragrance.id)}?from=${returnFromParam}`}
                            style={{ color: 'var(--accent)', fontWeight: 600 }}
                          >
                            {ev.fragrance.nombre}
                            {ev.versionExacta ? ` (${ev.versionExacta})` : ''}
                          </Link>
                          <span className="ir-meta">
                            {' '}
                            · {ev.fuente}
                            {ev.fecha ? ` · ${ev.fecha}` : ''}
                          </span>
                        </li>
                      ))}
                    </ul>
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
