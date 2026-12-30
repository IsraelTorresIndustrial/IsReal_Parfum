'use client';

import React, { useState } from 'react';
import { MACRO_AXES, MICRO_FACETS } from '../domain/radar';
import type { EjeSensorial, MatizMicro } from '../domain/types';

export interface RadarSeries {
  id: string;
  label: string;
  color: string;
  fillOpacity?: number;
  dashed?: boolean;
  macro: Partial<Record<EjeSensorial, number>>;
  micro?: Partial<Record<MatizMicro, number>>;
}

interface OlfactoryRadarChartProps {
  series: RadarSeries[];
  defaultLevel?: 'macro' | 'micro';
  compact?: boolean;
  title?: string;
  subtitle?: string;
  avoidTerms?: string[];
}

function polarToCartesian(
  cx: number,
  cy: number,
  radius: number,
  angleRad: number
): { x: number; y: number } {
  return {
    x: cx + radius * Math.cos(angleRad),
    y: cy + radius * Math.sin(angleRad),
  };
}

export const OlfactoryRadarChart = React.memo(function OlfactoryRadarChart({
  series,
  defaultLevel = 'macro',
  compact = false,
  title = 'Radar olfativo',
  subtitle,
  avoidTerms = [],
}: OlfactoryRadarChartProps) {
  const [level, setLevel] = useState<'macro' | 'micro'>(defaultLevel);
  const [selectedAxisIdx, setSelectedAxisIdx] = useState<number | null>(null);

  const hasMicroData = series.some(
    (s) => s.micro && Object.keys(s.micro).length > 0
  );
  const activeLevel = level === 'micro' && hasMicroData ? 'micro' : 'macro';

  const axes =
    activeLevel === 'macro'
      ? MACRO_AXES.map((a) => ({
          key: a.key,
          label: a.label,
          shortLabel: a.shortLabel,
          color: a.color,
        }))
      : MICRO_FACETS.map((m) => ({
          key: m.key,
          label: m.label,
          shortLabel: m.shortLabel,
          color: m.color,
        }));

  const count = axes.length;
  const size = compact ? 270 : 340;
  const cx = size / 2;
  const cy = size / 2;
  const maxR = compact ? 86 : 114;
  const rings = [1, 2, 3, 4, 5];

  const getValue = (s: RadarSeries, key: string): number => {
    if (activeLevel === 'macro') {
      return s.macro[key as EjeSensorial] ?? 0;
    }
    return s.micro?.[key as MatizMicro] ?? 0;
  };

  const hasAnyValues = series.some((s) =>
    axes.some((ax) => getValue(s, ax.key) > 0)
  );

  const avoidNormalized = avoidTerms.join(' ').toLowerCase();
  const isAvoidAlert = (key: string) =>
    key === 'incienso_humo' &&
    (avoidNormalized.includes('humo') ||
      avoidNormalized.includes('incienso') ||
      avoidNormalized.includes('tabaco'));

  const selectedAxis =
    selectedAxisIdx !== null ? axes[selectedAxisIdx] ?? null : null;

  return (
    <div className="ir-stack-4">
      <div className="ir-row-between">
        <div>
          <span className="ir-eyebrow">{title}</span>
          {subtitle && (
            <p className="ir-meta" style={{ fontSize: '13px' }}>
              {subtitle}
            </p>
          )}
        </div>

        {/* Conmutador Macro (6 familias) ↔ Micro (12 matices) */}
        <div
          className="ir-row"
          style={{ gap: '6px' }}
          role="group"
          aria-label="Nivel de detalle del radar"
        >
          <button
            type="button"
            className="ir-chip"
            style={{ minHeight: '34px', padding: '4px 12px', fontSize: '13px' }}
            aria-pressed={activeLevel === 'macro'}
            onClick={() => {
              setLevel('macro');
              setSelectedAxisIdx(null);
            }}
          >
            Macro (6)
          </button>
          <button
            type="button"
            className="ir-chip"
            style={{ minHeight: '34px', padding: '4px 12px', fontSize: '13px' }}
            aria-pressed={activeLevel === 'micro'}
            disabled={!hasMicroData}
            title={
              hasMicroData
                ? 'Explorar 12 matices finos'
                : 'Añade matices o importa ficha enriquecida para activar Micro'
            }
            onClick={() => {
              setLevel('micro');
              setSelectedAxisIdx(null);
            }}
          >
            Micro (12)
          </button>
        </div>
      </div>

      {!hasAnyValues ? (
        <div
          className="ir-alert"
          style={{ background: 'var(--input-bg)', fontSize: '14px' }}
        >
          Aún no hay coordenadas en este nivel. Califica los ejes con tu
          experiencia en piel o importa el perfil enriquecido con referencias
          documentadas.
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: compact
              ? '1fr'
              : 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: '20px',
            alignItems: 'center',
          }}
        >
          {/* Gráfico SVG vectorial de radar */}
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <svg
              viewBox={`0 0 ${size} ${size}`}
              width={size}
              height={size}
              style={{ maxWidth: '100%', height: 'auto', overflow: 'visible' }}
              role="img"
              aria-label={`${title} en vista ${activeLevel}`}
            >
              {/* Anillos concéntricos 1..5 */}
              {rings.map((rVal) => {
                const rad = (rVal / 5) * maxR;
                const pts = axes
                  .map((_, i) => {
                    const ang = (Math.PI * 2 * i) / count - Math.PI / 2;
                    const p = polarToCartesian(cx, cy, rad, ang);
                    return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
                  })
                  .join(' ');
                return (
                  <polygon
                    key={rVal}
                    points={pts}
                    fill={rVal === 5 ? 'var(--input-bg)' : 'none'}
                    fillOpacity={rVal === 5 ? 0.45 : 0}
                    stroke="var(--rule)"
                    strokeWidth={rVal === 5 ? 1.25 : 0.85}
                    strokeDasharray={rVal < 5 ? '3 3' : undefined}
                  />
                );
              })}

              {/* Radios y etiquetas clicables */}
              {axes.map((ax, i) => {
                const ang = (Math.PI * 2 * i) / count - Math.PI / 2;
                const outer = polarToCartesian(cx, cy, maxR, ang);
                const labelPos = polarToCartesian(
                  cx,
                  cy,
                  maxR + (compact ? 24 : 28),
                  ang
                );
                const anchor =
                  Math.abs(Math.cos(ang)) < 0.2
                    ? 'middle'
                    : Math.cos(ang) > 0
                      ? 'start'
                      : 'end';
                const highlighted = selectedAxisIdx === i;
                const alert = isAvoidAlert(ax.key);

                return (
                  <g
                    key={ax.key}
                    style={{ cursor: 'pointer' }}
                    onClick={() =>
                      setSelectedAxisIdx(highlighted ? null : i)
                    }
                  >
                    <line
                      x1={cx}
                      y1={cy}
                      x2={outer.x}
                      y2={outer.y}
                      stroke={highlighted ? ax.color : 'var(--rule)'}
                      strokeWidth={highlighted ? 1.8 : 1}
                    />
                    <text
                      x={labelPos.x}
                      y={labelPos.y + 4}
                      textAnchor={anchor}
                      fill={
                        alert
                          ? 'var(--danger)'
                          : highlighted
                            ? 'var(--ink)'
                            : 'var(--secondary)'
                      }
                      fontSize={activeLevel === 'micro' ? 11.5 : 12.5}
                      fontWeight={highlighted || alert ? 700 : 500}
                    >
                      {ax.shortLabel}
                    </text>
                  </g>
                );
              })}

              {/* Polígonos de cada serie */}
              {series.map((s) => {
                const vals = axes.map((ax) => getValue(s, ax.key));
                if (!vals.some((v) => v > 0)) return null;
                const pts = axes
                  .map((ax, i) => {
                    const v = getValue(s, ax.key);
                    const rad = (Math.max(0, Math.min(5, v)) / 5) * maxR;
                    const ang = (Math.PI * 2 * i) / count - Math.PI / 2;
                    const p = polarToCartesian(cx, cy, rad, ang);
                    return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
                  })
                  .join(' ');

                return (
                  <g key={s.id}>
                    <polygon
                      points={pts}
                      fill={s.color}
                      fillOpacity={s.fillOpacity ?? 0.22}
                      stroke={s.color}
                      strokeWidth={s.dashed ? 2 : 2.5}
                      strokeDasharray={s.dashed ? '6 4' : undefined}
                      strokeLinejoin="round"
                    />
                    {axes.map((ax, i) => {
                      const v = getValue(s, ax.key);
                      if (v <= 0) return null;
                      const rad = (Math.min(5, v) / 5) * maxR;
                      const ang = (Math.PI * 2 * i) / count - Math.PI / 2;
                      const p = polarToCartesian(cx, cy, rad, ang);
                      return (
                        <circle
                          key={`${s.id}-${ax.key}`}
                          cx={p.x}
                          cy={p.y}
                          r={selectedAxisIdx === i ? 5.5 : 3.8}
                          fill={s.color}
                          stroke="var(--surface)"
                          strokeWidth={1.5}
                        >
                          <title>{`${s.label} · ${ax.label}: ${v}/5`}</title>
                        </circle>
                      );
                    })}
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Leyenda y desglose tabular Macro → Micro */}
          {!compact && (
            <div className="ir-stack-3">
              <div className="ir-row" style={{ gap: '10px' }}>
                {series.map((s) => {
                  const active = axes.some((ax) => getValue(s, ax.key) > 0);
                  if (!active) return null;
                  return (
                    <span
                      key={s.id}
                      className="ir-badge"
                      style={{ borderColor: s.color }}
                    >
                      <span
                        aria-hidden="true"
                        style={{
                          width: '10px',
                          height: '10px',
                          borderRadius: '999px',
                          background: s.color,
                          display: 'inline-block',
                        }}
                      />
                      {s.label}
                    </span>
                  );
                })}
              </div>

              {selectedAxis && (
                <div
                  className="ir-alert ir-stack-2"
                  style={{ padding: '12px 14px', fontSize: '13.5px' }}
                >
                  <p style={{ fontWeight: 600 }}>{selectedAxis.label}</p>
                  {series.map((s) => (
                    <p key={s.id} className="ir-meta tabular">
                      {s.label}:{' '}
                      <strong style={{ color: 'var(--ink)' }}>
                        {getValue(s, selectedAxis.key) > 0
                          ? `${getValue(s, selectedAxis.key)} / 5`
                          : 'Sin dato'}
                      </strong>
                    </p>
                  ))}
                </div>
              )}

              {/* Barras ordenadas de mayor intensidad en la serie principal visible */}
              <div className="ir-stack-2">
                {axes
                  .map((ax, idx) => {
                    const primarySeries =
                      series.find((s) => !s.dashed && getValue(s, ax.key) > 0) ??
                      series[0];
                    const val = primarySeries ? getValue(primarySeries, ax.key) : 0;
                    return { ax, idx, val };
                  })
                  .filter((row) => row.val > 0)
                  .sort((a, b) => b.val - a.val)
                  .slice(0, activeLevel === 'macro' ? 6 : 8)
                  .map(({ ax, idx, val }) => (
                    <button
                      key={ax.key}
                      type="button"
                      onClick={() =>
                        setSelectedAxisIdx(selectedAxisIdx === idx ? null : idx)
                      }
                      style={{
                        background: 'transparent',
                        border: 'none',
                        padding: '3px 0',
                        cursor: 'pointer',
                        textAlign: 'left',
                      }}
                    >
                      <div
                        className="ir-row-between"
                        style={{ fontSize: '13px', marginBottom: '3px' }}
                      >
                        <span
                          style={{
                            fontWeight: 500,
                            color: isAvoidAlert(ax.key)
                              ? 'var(--danger)'
                              : 'var(--ink)',
                          }}
                        >
                          {ax.label}
                          {isAvoidAlert(ax.key) ? ' · alerta límite' : ''}
                        </span>
                        <span className="ir-meta tabular">{val}/5</span>
                      </div>
                      <div
                        style={{
                          height: '7px',
                          borderRadius: '999px',
                          background: 'var(--input-bg)',
                          border: '1px solid var(--rule)',
                          overflow: 'hidden',
                        }}
                      >
                        <div
                          style={{
                            width: `${(val / 5) * 100}%`,
                            height: '100%',
                            borderRadius: '999px',
                            background: ax.color,
                          }}
                        />
                      </div>
                    </button>
                  ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
});
