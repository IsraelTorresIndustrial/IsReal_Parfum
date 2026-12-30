'use client';

import React from 'react';

export const AmbientBackdrop = React.memo(function AmbientBackdrop() {
  return (
    <div className="ir-ambient-backdrop" aria-hidden="true">
      {/* 2 orbes aurora ligeros (solo translate3d sin scale/rotate/blur: <2% GPU) */}
      <div className="ir-ambient-orb ir-ambient-orb-1" />
      <div className="ir-ambient-orb ir-ambient-orb-2" />

      {/* 2 destellos suaves ascendentes */}
      <div className="ir-ambient-motes">
        <span className="ir-ambient-mote ir-mote-1" />
        <span className="ir-ambient-mote ir-mote-2" />
      </div>
    </div>
  );
});
