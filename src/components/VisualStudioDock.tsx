'use client';

import React from 'react';
import {
  Palette,
  Sparkle,
  SquaresFour,
  Waves,
  X,
} from '@phosphor-icons/react';
import {
  INICIO_LAYOUTS,
  useThemeStudio,
  VISUAL_THEMES,
} from '../context/ThemeStudioContext';
import { useLab } from '../context/LabContext';

export function VisualStudioDock() {
  const {
    theme,
    layout,
    motion,
    studioOpen,
    setTheme,
    setLayout,
    setMotion,
    setStudioOpen,
  } = useThemeStudio();
  const { summaries, activateDemoMode } = useLab();

  if (!studioOpen) return null;

  return (
    <aside
      className="ir-studio-panel ir-stack-4"
      role="dialog"
      aria-label="Estudio Visual de IsReal Parfum"
    >
      <div className="ir-row-between">
        <div>
          <span className="ir-eyebrow">
            <Palette size={15} weight="duotone" aria-hidden="true" />
            Estudio visual en vivo
          </span>
          <p className="ir-meta">
            Prueba atmósferas y formatos al instante; luego dime en el chat cuál
            dejamos fija.
          </p>
        </div>
        <button
          type="button"
          className="ir-btn ir-btn-ghost"
          style={{ minHeight: '36px', padding: '6px' }}
          onClick={() => setStudioOpen(false)}
          aria-label="Cerrar estudio visual"
        >
          <X size={18} weight="bold" />
        </button>
      </div>

      {/* Selector de 4 paletas vivas */}
      <div className="ir-stack-2">
        <span className="ir-label">Atmósfera y degradados</span>
        <div className="ir-stack-2">
          {VISUAL_THEMES.map((t) => (
            <button
              key={t.id}
              type="button"
              className="ir-theme-option"
              aria-pressed={theme === t.id}
              onClick={() => setTheme(t.id)}
            >
              <div>
                <p style={{ fontWeight: 600, fontSize: '14.5px' }}>{t.nombre}</p>
                <p className="ir-meta" style={{ fontSize: '12.5px' }}>
                  {t.subtitulo}
                </p>
              </div>
              <span className="ir-swatch-row" aria-hidden="true">
                {t.swatches.map((hex) => (
                  <span
                    key={hex}
                    className="ir-swatch-dot"
                    style={{ background: hex }}
                  />
                ))}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Selector de 3 formatos de Inicio */}
      <div className="ir-stack-2">
        <span className="ir-label ir-row" style={{ gap: '6px' }}>
          <SquaresFour size={16} weight="duotone" color="var(--accent)" />
          Formato de portada (Inicio)
        </span>
        <div className="ir-row" style={{ gap: '8px' }}>
          {INICIO_LAYOUTS.map((l) => (
            <button
              key={l.id}
              type="button"
              className="ir-chip"
              aria-pressed={layout === l.id}
              onClick={() => setLayout(l.id)}
            >
              {l.nombre}
            </button>
          ))}
        </div>
        <p className="ir-meta" style={{ fontSize: '12.5px' }}>
          {INICIO_LAYOUTS.find((l) => l.id === layout)?.descripcion}
        </p>
      </div>

      {/* Nivel de movimiento */}
      <div className="ir-row-between">
        <span className="ir-label ir-row" style={{ gap: '6px' }}>
          <Waves size={16} weight="duotone" color="var(--electric-2)" />
          Movimiento ambiental
        </span>
        <div className="ir-row" style={{ gap: '6px' }}>
          <button
            type="button"
            className="ir-chip"
            style={{ minHeight: '34px', padding: '4px 12px', fontSize: '13px' }}
            aria-pressed={motion === 'fluido'}
            onClick={() => setMotion('fluido')}
          >
            Fluido
          </button>
          <button
            type="button"
            className="ir-chip"
            style={{ minHeight: '34px', padding: '4px 12px', fontSize: '13px' }}
            aria-pressed={motion === 'sutil'}
            onClick={() => setMotion('sutil')}
          >
            Sutil
          </button>
        </div>
      </div>

      {summaries.length === 0 && (
        <div
          style={{
            paddingTop: '10px',
            borderTop: '1px solid var(--rule)',
          }}
        >
          <button
            type="button"
            className="ir-btn ir-btn-primary"
            style={{ width: '100%' }}
            onClick={() => {
              void activateDemoMode('exploracion');
              setStudioOpen(false);
            }}
          >
            <Sparkle size={18} weight="duotone" />
            Ver vitrina llena con perfumes demo
          </button>
        </div>
      )}
    </aside>
  );
}
