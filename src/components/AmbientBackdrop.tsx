'use client';

import React from 'react';

export const AmbientBackdrop = React.memo(function AmbientBackdrop() {
  return (
    <div className="ir-ambient-backdrop" aria-hidden="true">
      {/* 3 orbes aurora con gradientes radiales nativos (sin filter: blur en GPU) */}
      <div className="ir-ambient-orb ir-ambient-orb-1" />
      <div className="ir-ambient-orb ir-ambient-orb-2" />
      <div className="ir-ambient-orb ir-ambient-orb-3" />

      {/* Haz diagonal prismático ligero (solo escritorio) */}
      <div className="ir-ambient-beam ir-ambient-beam-1" />

      {/* 4 destellos bokeh ligeros (gradiente radial puro sin blur ni box-shadow) */}
      <div className="ir-ambient-motes">
        <span className="ir-ambient-mote ir-mote-1" />
        <span className="ir-ambient-mote ir-mote-2" />
        <span className="ir-ambient-mote ir-mote-3" />
        <span className="ir-ambient-mote ir-mote-4" />
      </div>
    </div>
  );
});
