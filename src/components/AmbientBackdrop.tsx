'use client';

import React from 'react';

export function AmbientBackdrop() {
  return (
    <div className="ir-ambient-backdrop" aria-hidden="true">
      <div className="ir-ambient-orb ir-ambient-orb-1" />
      <div className="ir-ambient-orb ir-ambient-orb-2" />
      <div className="ir-ambient-orb ir-ambient-orb-3" />
      <div className="ir-ambient-grid" />
    </div>
  );
}
