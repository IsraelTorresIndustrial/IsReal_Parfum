'use client';

import React from 'react';

export function AmbientBackdrop() {
  return (
    <div className="ir-ambient-backdrop" aria-hidden="true">
      {/* Orbes aurora principales con deriva orgánica y respiración suave */}
      <div className="ir-ambient-orb ir-ambient-orb-1" />
      <div className="ir-ambient-orb ir-ambient-orb-2" />
      <div className="ir-ambient-orb ir-ambient-orb-3" />
      <div className="ir-ambient-orb ir-ambient-orb-4" />

      {/* Haces diagonales de luz refractada (efecto vidrio de perfumería) */}
      <div className="ir-ambient-beam ir-ambient-beam-1" />
      <div className="ir-ambient-beam ir-ambient-beam-2" />

      {/* Partículas bokeh luminosas en deriva ascendente */}
      <div className="ir-ambient-motes">
        <span className="ir-ambient-mote ir-mote-1" />
        <span className="ir-ambient-mote ir-mote-2" />
        <span className="ir-ambient-mote ir-mote-3" />
        <span className="ir-ambient-mote ir-mote-4" />
        <span className="ir-ambient-mote ir-mote-5" />
        <span className="ir-ambient-mote ir-mote-6" />
        <span className="ir-ambient-mote ir-mote-7" />
        <span className="ir-ambient-mote ir-mote-8" />
      </div>

      {/* Trama arquitectónica sutil con velo de luz */}
      <div className="ir-ambient-grid" />
    </div>
  );
}
