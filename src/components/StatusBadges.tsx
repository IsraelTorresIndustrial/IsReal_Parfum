'use client';

import React from 'react';
import {
  CheckCircle,
  ClockCountdown,
  Drop,
  Flask,
  Gift,
  Heart,
  Question,
  Sparkle,
  WarningCircle,
} from '@phosphor-icons/react';
import { formatAfinidadLabel } from '../domain/radar';
import type { FragranceDerivedSummary } from '../domain/search';
import type { EtapaObservacion, SoportePrueba } from '../domain/types';

export function OwnershipAndExperienceBadges({
  summary,
}: {
  summary: FragranceDerivedSummary;
}) {
  const { fragrance, openTrial, isTested, activeWish } = summary;

  return (
    <div className="ir-row" style={{ gap: '8px' }}>
      {fragrance.propiedad === 'confirmada' && (
        <span className="ir-badge ir-badge-owned">
          <CheckCircle size={16} weight="duotone" aria-hidden="true" />
          Lo tengo
        </span>
      )}

      {fragrance.propiedad === 'compra_historica' && (
        <span className="ir-badge ir-badge-warn">
          <Question size={16} weight="duotone" aria-hidden="true" />
          Compra histórica · confirmar
        </span>
      )}

      {fragrance.compraPorConfirmar && (
        <span className="ir-badge ir-badge-warn">
          <ClockCountdown size={16} weight="duotone" aria-hidden="true" />
          Compra por confirmar
        </span>
      )}

      {fragrance.propiedad !== 'confirmada' && isTested && (
        <span className="ir-badge ir-badge-tested">
          <Drop size={16} weight="duotone" aria-hidden="true" />
          Lo probé
        </span>
      )}

      {fragrance.afinidadOrigen &&
        ['favorito', 'muy_alta'].includes(
          fragrance.afinidadOrigen.toLowerCase()
        ) && (
          <span className="ir-badge ir-badge-gold">
            <Heart size={15} weight="duotone" aria-hidden="true" />
            {formatAfinidadLabel(fragrance.afinidadOrigen)}
          </span>
        )}

      {openTrial && (
        <span className="ir-badge ir-badge-gold">
          <Flask size={16} weight="duotone" aria-hidden="true" />
          Ensayo abierto
        </span>
      )}

      {fragrance.requiereRevisionNombre && (
        <span className="ir-badge ir-badge-warn">
          <WarningCircle size={16} weight="duotone" aria-hidden="true" />
          Revisar nombre
        </span>
      )}

      {fragrance.requiereRevisionEstado && (
        <span className="ir-badge ir-badge-warn">
          <WarningCircle size={16} weight="duotone" aria-hidden="true" />
          Revisar estado ({fragrance.estadoOrigenRaw})
        </span>
      )}

      {fragrance.esSugerenciaAsistente && (
        <span className="ir-badge">
          <Sparkle size={16} weight="duotone" aria-hidden="true" />
          Sugerencia histórica
        </span>
      )}

      {activeWish && (
        <span className="ir-badge ir-badge-gold">
          <Gift size={16} weight="duotone" aria-hidden="true" />
          {activeWish.intencion === 'recibir_regalo'
            ? activeWish.compartirEnRegalos && activeWish.confirmadoParaRegalo
              ? 'En guía de regalos'
              : 'Deseo privado'
            : activeWish.intencion === 'comprar'
              ? 'Por comprar'
              : 'Por probar'}
        </span>
      )}
    </div>
  );
}

export function formatSoporteLabel(soporte: SoportePrueba): string {
  switch (soporte) {
    case 'piel':
      return 'En piel';
    case 'papel':
      return 'En papel';
    case 'sin_registrar':
      return 'Soporte sin registrar';
  }
}

export function formatEtapaLabel(etapa: EtapaObservacion): string {
  switch (etapa) {
    case 'salida':
      return 'Salida';
    case 'evolucion':
      return 'Evolución';
    case 'secado':
      return 'Secado';
  }
}

export function formatInstanteLegible(instante: string): string {
  if (!instante) return 'Hora sin registrar';
  // Formato YYYY-MM-DDTHH:mm conservando lectura literal sin inventar zonas
  const [datePart, timePart] = instante.split('T');
  if (!datePart) return instante;
  const parts = datePart.split('-');
  if (parts.length === 3) {
    const formattedDate = `${parts[2]}/${parts[1]}/${parts[0]}`;
    return timePart ? `${formattedDate} · ${timePart.slice(0, 5)}` : formattedDate;
  }
  return instante;
}
