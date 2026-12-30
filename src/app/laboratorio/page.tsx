'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  ArrowsLeftRight,
  CaretDown,
  Compass,
  MagnifyingGlass,
  Plus,
  Scales,
  Sparkle,
  Trash,
  X,
} from '@phosphor-icons/react';
import { useLab } from '../../context/LabContext';
import { useThemeStudio } from '../../context/ThemeStudioContext';
import { buildComparisonMatrix } from '../../domain/learning';
import {
  computeOptionalAdvisorScore,
  computeProfileSimilarity,
  formatAfinidadLabel,
  formatClp,
  formatScore10,
  MACRO_AXES,
} from '../../domain/radar';
import {
  normalizeSearchText,
  type FragranceDerivedSummary,
} from '../../domain/search';
import {
  OlfactoryRadarChart,
  type RadarSeries,
} from '../../components/OlfactoryRadarChart';

type CompareTab = 'metricas' | 'piramide' | 'experiencia';

interface SmartDuelPreset {
  id: string;
  tag: string;
  a: FragranceDerivedSummary;
  b: FragranceDerivedSummary;
}

function getAllNotes(summary: FragranceDerivedSummary): string[] {
  const pyr = summary.fragrance.perfilReferencia?.piramide;
  if (!pyr) return [];
  return [...pyr.salida, ...pyr.corazon, ...pyr.fondo];
}

export default function ComparadorPage() {
  const searchParams = useSearchParams();
  const { hydrated, summaries, snapshot } = useLab();
  const { isDark } = useThemeStudio();

  const paramA = searchParams.get('a') ?? '';
  const paramB = searchParams.get('b') ?? '';

  const [includeCandidates, setIncludeCandidates] = useState(false);
  const [slotSearch, setSlotSearch] = useState('');
  const [manualCompareIds, setManualCompareIds] = useState<string[] | null>(
    null
  );
  const [activeTab, setActiveTab] = useState<CompareTab>('metricas');
  const [evalTargetId, setEvalTargetId] = useState<string>('');
  const [evalInputs, setEvalInputs] = useState<{
    afinidad: string;
    duracion: string;
    proyeccionEstela: string;
    calidadPrecio: string;
    diferenciacion: string;
    versatilidad: string;
  }>({
    afinidad: '',
    duracion: '',
    proyeccionEstela: '',
    calidadPrecio: '',
    diferenciacion: '',
    versatilidad: '',
  });

  const selectableSummaries = useMemo(() => {
    const base = summaries.filter((s) =>
      includeCandidates ? true : !s.fragrance.esSugerenciaAsistente
    );
    return [...base].sort((a, b) => {
      const ownedDiff = (b.isOwnedByMe ? 1 : 0) - (a.isOwnedByMe ? 1 : 0);
      if (ownedDiff !== 0) return ownedDiff;
      const afDiff =
        (b.fragrance.afinidadEstimada ?? -1) -
        (a.fragrance.afinidadEstimada ?? -1);
      if (afDiff !== 0) return afDiff;
      const refDiff =
        (b.fragrance.perfilReferencia ? 1 : 0) -
        (a.fragrance.perfilReferencia ? 1 : 0);
      if (refDiff !== 0) return refDiff;
      return a.fragrance.nombre.localeCompare(b.fragrance.nombre, 'es');
    });
  }, [summaries, includeCandidates]);

  const filteredOptionGroups = useMemo(() => {
    const q = normalizeSearchText(slotSearch);
    const list = q
      ? selectableSummaries.filter((s) => {
          const hay = normalizeSearchText(
            `${s.fragrance.nombre} ${s.fragrance.marca ?? ''} ${s.fragrance.perfilReferencia?.familiaOlfativa ?? ''}`
          );
          return hay.includes(q);
        })
      : selectableSummaries;

    const owned: FragranceDerivedSummary[] = [];
    const upcomingAndTested: FragranceDerivedSummary[] = [];
    const investigate: FragranceDerivedSummary[] = [];
    const candidates: FragranceDerivedSummary[] = [];

    for (const s of list) {
      if (s.isOwnedByMe) owned.push(s);
      else if (s.fragrance.esSugerenciaAsistente) candidates.push(s);
      else if (s.fragrance.investigacion) investigate.push(s);
      else upcomingAndTested.push(s);
    }

    return {
      total: list.length,
      owned,
      upcomingAndTested,
      investigate,
      candidates,
    };
  }, [selectableSummaries, slotSearch]);

  // Duelos sugeridos 100 % dinámicos (sin nombres fijos en código)
  const smartPresets = useMemo<SmartDuelPreset[]>(() => {
    const withProfile = summaries.filter((s) =>
      Boolean(s.fragrance.perfilReferencia)
    );
    const owned = withProfile
      .filter((s) => s.isOwnedByMe)
      .sort(
        (a, b) =>
          (b.fragrance.afinidadEstimada ?? -1) -
          (a.fragrance.afinidadEstimada ?? -1)
      );
    const nextPriority = withProfile
      .filter(
        (s) =>
          !s.isOwnedByMe &&
          !s.fragrance.esSugerenciaAsistente &&
          (s.fragrance.prioridadOrigen === 'inmediata' ||
            s.fragrance.prioridadOrigen === 'alta')
      )
      .sort(
        (a, b) =>
          (b.fragrance.afinidadEstimada ?? -1) -
          (a.fragrance.afinidadEstimada ?? -1)
      );

    const presets: SmartDuelPreset[] = [];
    const seenPairs = new Set<string>();
    const addPreset = (
      id: string,
      tag: string,
      a?: FragranceDerivedSummary,
      b?: FragranceDerivedSummary
    ) => {
      if (!a || !b || a.fragrance.id === b.fragrance.id) return;
      const key = [a.fragrance.id, b.fragrance.id].sort().join('__');
      if (seenPairs.has(key)) return;
      seenPairs.add(key);
      presets.push({ id, tag, a, b });
    };

    // 1. Mi top actual vs. Prioridad #1
    addPreset('top-vs-next', 'Favorito vs. Prioridad #1', owned[0], nextPriority[0]);

    // 2. Duelo cálido / nocturno (mi dulce top vs. próximo dulce)
    const ownedSweet = owned.find((s) => s.tipos.includes('dulce_ambar'));
    const nextSweet = nextPriority.find(
      (s) =>
        s.tipos.includes('dulce_ambar') &&
        s.fragrance.id !== nextPriority[0]?.fragrance.id
    );
    addPreset('sweet-duel', 'Duelo nocturno', ownedSweet, nextSweet ?? nextPriority[1]);

    // 3. Contraste dentro de mi colección (fresco vs. dulce)
    const ownedFresh = owned.find(
      (s) =>
        s.tipos.includes('fresco_acuatico') ||
        s.tipos.includes('citrico_limpio')
    );
    addPreset('owned-contrast', 'Fresco vs. Cálido (míos)', ownedFresh, ownedSweet);

    // 4. Búsqueda de bosque (mi madera/verde vs. candidato bosque)
    const ownedWood = owned.find(
      (s) =>
        s.tipos.includes('amaderado_verde') &&
        s.fragrance.id !== ownedFresh?.fragrance.id
    );
    const woodCandidate = withProfile
      .filter(
        (s) =>
          !s.isOwnedByMe &&
          s.tipos.includes('amaderado_verde') &&
          (Boolean(s.fragrance.investigacion) ||
            s.fragrance.estadoOrigen === 'interes_probar')
      )
      .sort(
        (a, b) =>
          (b.fragrance.investigacion?.puntajePredictivoIa ??
            b.fragrance.afinidadEstimada ??
            0) -
          (a.fragrance.investigacion?.puntajePredictivoIa ??
            a.fragrance.afinidadEstimada ??
            0)
      )[0];
    addPreset('wood-hunt', 'Territorio bosque', ownedWood ?? owned[2], woodCandidate);

    return presets.slice(0, 4);
  }, [summaries]);

  const defaultCompareIds = useMemo(() => {
    const defaults: string[] = [];
    if (paramA && summaries.some((s) => s.fragrance.id === paramA)) {
      defaults.push(paramA);
    }
    if (
      paramB &&
      paramB !== paramA &&
      summaries.some((s) => s.fragrance.id === paramB)
    ) {
      defaults.push(paramB);
    }
    if (defaults.length === 0 && smartPresets[0]) {
      return [
        smartPresets[0].a.fragrance.id,
        smartPresets[0].b.fragrance.id,
      ];
    }
    for (const s of selectableSummaries) {
      if (defaults.length >= 2) break;
      if (!defaults.includes(s.fragrance.id)) {
        defaults.push(s.fragrance.id);
      }
    }
    return defaults;
  }, [summaries, selectableSummaries, smartPresets, paramA, paramB]);

  const compareIds = manualCompareIds ?? defaultCompareIds;

  const selectedForCompare = useMemo(
    () =>
      compareIds
        .map((id) => summaries.find((s) => s.fragrance.id === id))
        .filter((x): x is FragranceDerivedSummary => Boolean(x)),
    [compareIds, summaries]
  );

  // Notas compartidas exactas (normalizadas) entre los perfumes seleccionados
  const sharedNotesSet = useMemo(() => {
    if (selectedForCompare.length < 2) return new Set<string>();
    const counts = new Map<string, number>();
    for (const s of selectedForCompare) {
      const uniqueInPerfume = new Set(
        getAllNotes(s).map((n) => normalizeSearchText(n))
      );
      for (const norm of uniqueInPerfume) {
        if (!norm) continue;
        counts.set(norm, (counts.get(norm) ?? 0) + 1);
      }
    }
    const shared = new Set<string>();
    for (const [norm, c] of counts.entries()) {
      if (c >= 2) shared.add(norm);
    }
    return shared;
  }, [selectedForCompare]);

  const sharedNotesLabels = useMemo(() => {
    if (sharedNotesSet.size === 0) return [];
    const seen = new Set<string>();
    const labels: string[] = [];
    for (const s of selectedForCompare) {
      for (const raw of getAllNotes(s)) {
        const norm = normalizeSearchText(raw);
        if (sharedNotesSet.has(norm) && !seen.has(norm)) {
          seen.add(norm);
          labels.push(raw);
        }
      }
    }
    return labels;
  }, [selectedForCompare, sharedNotesSet]);

  if (!hydrated) {
    return <p className="ir-meta">Preparando comparador olfativo...</p>;
  }

  const updateSlot = (slotIdx: number, nextId: string) => {
    if (!nextId) return;
    const next = [...compareIds];
    const existingOtherIdx = next.findIndex(
      (id, idx) => id === nextId && idx !== slotIdx
    );
    if (existingOtherIdx !== -1 && next[slotIdx]) {
      next[existingOtherIdx] = next[slotIdx]!;
    }
    next[slotIdx] = nextId;
    setManualCompareIds(next);
  };

  const swapFirstTwo = () => {
    if (compareIds.length < 2) return;
    const next = [...compareIds];
    const tmp = next[0]!;
    next[0] = next[1]!;
    next[1] = tmp;
    setManualCompareIds(next);
  };

  const addThirdSlot = () => {
    if (compareIds.length >= 3) return;
    const candidate = selectableSummaries.find(
      (s) => !compareIds.includes(s.fragrance.id)
    );
    if (!candidate) return;
    setManualCompareIds([...compareIds, candidate.fragrance.id]);
  };

  const removeThirdSlot = () => {
    if (compareIds.length <= 2) return;
    setManualCompareIds(compareIds.slice(0, 2));
  };

  const matrix = buildComparisonMatrix(selectedForCompare);
  const compareColors = isDark
    ? ['#00E0A4', '#708EFF', '#F3C669']
    : ['#00A87E', '#4F6DFF', '#E89B28'];

  const similarityPairs: Array<{
    id: string;
    nameA: string;
    nameB: string;
    result: NonNullable<ReturnType<typeof computeProfileSimilarity>>;
  }> = [];
  for (let i = 0; i < selectedForCompare.length; i++) {
    for (let j = i + 1; j < selectedForCompare.length; j++) {
      const a = selectedForCompare[i]!;
      const b = selectedForCompare[j]!;
      const res = computeProfileSimilarity(a.fragrance, b.fragrance);
      if (res) {
        similarityPairs.push({
          id: `${a.fragrance.id}__${b.fragrance.id}`,
          nameA: a.fragrance.nombre,
          nameB: b.fragrance.nombre,
          result: res,
        });
      }
    }
  }

  const activeEvalSummary =
    selectedForCompare.find((s) => s.fragrance.id === evalTargetId) ??
    selectedForCompare[0] ??
    null;

  const parseScoreInput = (raw: string): number | null => {
    const trimmed = raw.trim().replace(',', '.');
    if (!trimmed) return null;
    const n = Number(trimmed);
    if (!Number.isFinite(n) || n < 0 || n > 10) return null;
    return n;
  };

  const advisorScore = computeOptionalAdvisorScore({
    afinidad: parseScoreInput(evalInputs.afinidad),
    duracion: parseScoreInput(evalInputs.duracion),
    proyeccionEstela: parseScoreInput(evalInputs.proyeccionEstela),
    calidadPrecio: parseScoreInput(evalInputs.calidadPrecio),
    diferenciacion: parseScoreInput(evalInputs.diferenciacion),
    versatilidad: parseScoreInput(evalInputs.versatilidad),
  });

  const prefillFromSelected = (target: FragranceDerivedSummary) => {
    setEvalTargetId(target.fragrance.id);
    setEvalInputs({
      afinidad:
        typeof target.fragrance.afinidadEstimada === 'number'
          ? String(target.fragrance.afinidadEstimada)
          : '',
      duracion:
        typeof target.fragrance.perfilReferencia?.duracionComunitaria ===
        'number'
          ? String(target.fragrance.perfilReferencia.duracionComunitaria)
          : '',
      proyeccionEstela:
        typeof target.fragrance.perfilReferencia?.estelaComunitaria === 'number'
          ? String(target.fragrance.perfilReferencia.estelaComunitaria)
          : '',
      calidadPrecio: '',
      diferenciacion: '',
      versatilidad: '',
    });
  };

  const compareRadarSeries: RadarSeries[] = selectedForCompare.map((s, idx) => ({
    id: s.fragrance.id,
    label: s.fragrance.nombre,
    color: compareColors[idx % compareColors.length]!,
    fillOpacity: 0.2,
    dashed: idx === 1,
    macro:
      s.fragrance.perfilReferencia?.macro ?? s.fragrance.ejesSensoriales ?? {},
    micro:
      s.fragrance.perfilReferencia?.micro ?? s.fragrance.maticesMicro ?? {},
  }));

  const slotLabels = ['Perfume A', 'Perfume B', 'Perfume C'];

  return (
    <div className="ir-stack-6">
      {/* Cabecera serena */}
      <header className="ir-row-between">
        <div>
          <span className="ir-eyebrow">
            <ArrowsLeftRight size={16} weight="duotone" aria-hidden="true" />
            Duelo olfativo
          </span>
          <h1 className="ir-display-lg">Comparador</h1>
        </div>

        <div className="ir-row" style={{ gap: '8px' }}>
          <button
            type="button"
            className="ir-chip"
            style={{ minHeight: '38px', fontSize: '13px' }}
            aria-pressed={includeCandidates}
            onClick={() => setIncludeCandidates(!includeCandidates)}
          >
            {includeCandidates ? 'Con históricos' : '+ Históricos'}
          </button>
          <Link
            href="/atlas"
            className="ir-btn ir-btn-secondary"
            style={{ minHeight: '38px', padding: '6px 14px', fontSize: '13.5px' }}
          >
            <Compass size={17} weight="duotone" aria-hidden="true" />
            Atlas
          </Link>
        </div>
      </header>

      {/* ====================================================================
          SELECTOR LIMPIO: DUELOS SUGERIDOS + RANURAS A / B / (C)
         ==================================================================== */}
      <section className="ir-card ir-stack-4" aria-label="Selección de perfumes">
        {smartPresets.length > 0 && (
          <div className="ir-stack-2">
            <span className="ir-meta" style={{ fontSize: '12.5px' }}>
              <Sparkle
                size={14}
                weight="duotone"
                style={{ verticalAlign: '-2px', marginRight: '5px' }}
              />
              Duelos rápidos:
            </span>
            <div className="ir-scroll-strip" style={{ gap: '8px' }}>
              {smartPresets.map((p) => {
                const isActive =
                  compareIds.length === 2 &&
                  compareIds.includes(p.a.fragrance.id) &&
                  compareIds.includes(p.b.fragrance.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    className="ir-chip"
                    style={{ minHeight: '36px', fontSize: '13px' }}
                    aria-pressed={isActive}
                    onClick={() =>
                      setManualCompareIds([p.a.fragrance.id, p.b.fragrance.id])
                    }
                  >
                    <strong>{p.tag}:</strong> {p.a.fragrance.nombre} vs{' '}
                    {p.b.fragrance.nombre}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Buscador rápido opcional para acotar los selectores */}
        <div className="ir-row-between" style={{ gap: '10px' }}>
          <div
            style={{
              position: 'relative',
              flex: '1 1 240px',
              maxWidth: '380px',
            }}
          >
            <span className="ir-search-icon" aria-hidden="true">
              <MagnifyingGlass size={16} />
            </span>
            <input
              type="search"
              className="ir-search-input"
              style={{ minHeight: '38px', fontSize: '13.5px' }}
              placeholder="Filtrar lista por nombre o marca..."
              aria-label="Filtrar opciones del comparador"
              value={slotSearch}
              onChange={(e) => setSlotSearch(e.target.value)}
            />
            {slotSearch && (
              <button
                type="button"
                className="ir-search-clear"
                aria-label="Limpiar filtro"
                onClick={() => setSlotSearch('')}
              >
                <X size={15} />
              </button>
            )}
          </div>

          <div className="ir-row" style={{ gap: '8px' }}>
            <button
              type="button"
              className="ir-btn ir-btn-secondary"
              style={{ minHeight: '36px', padding: '5px 12px', fontSize: '13px' }}
              onClick={swapFirstTwo}
              disabled={compareIds.length < 2}
            >
              <ArrowsLeftRight size={15} weight="bold" aria-hidden="true" />
              Invertir A ⇄ B
            </button>
            {compareIds.length < 3 ? (
              <button
                type="button"
                className="ir-btn ir-btn-ghost"
                style={{ minHeight: '36px', padding: '5px 12px', fontSize: '13px' }}
                onClick={addThirdSlot}
                disabled={selectableSummaries.length < 3}
              >
                <Plus size={15} weight="bold" aria-hidden="true" />
                Añadir 3.º
              </button>
            ) : (
              <button
                type="button"
                className="ir-btn ir-btn-ghost"
                style={{ minHeight: '36px', padding: '5px 12px', fontSize: '13px' }}
                onClick={removeThirdSlot}
              >
                <Trash size={15} aria-hidden="true" />
                Quitar 3.º
              </button>
            )}
          </div>
        </div>

        {/* Ranuras A, B (y C opcional) */}
        <div className="ir-versus-grid">
          {selectedForCompare.map((selected, idx) => {
            const color = compareColors[idx % compareColors.length]!;
            const f = selected.fragrance;
            // Garantiza que la selección actual siempre esté presente en el <select> aunque el filtro no coincida
            const currentInFiltered =
              filteredOptionGroups.owned.some((x) => x.fragrance.id === f.id) ||
              filteredOptionGroups.upcomingAndTested.some(
                (x) => x.fragrance.id === f.id
              ) ||
              filteredOptionGroups.investigate.some(
                (x) => x.fragrance.id === f.id
              ) ||
              filteredOptionGroups.candidates.some(
                (x) => x.fragrance.id === f.id
              );

            return (
              <div
                key={`slot-${idx}`}
                className="ir-stack-2"
                style={{
                  padding: '14px',
                  borderRadius: '14px',
                  background: 'var(--input-bg)',
                  border: '1px solid var(--rule)',
                  borderTop: `3.5px solid ${color}`,
                }}
              >
                <div className="ir-row-between" style={{ gap: '8px' }}>
                  <label
                    htmlFor={`compare-slot-${idx}`}
                    style={{
                      fontSize: '12px',
                      fontWeight: 700,
                      letterSpacing: '0.07em',
                      textTransform: 'uppercase',
                      color,
                    }}
                  >
                    {slotLabels[idx]}
                  </label>
                  <Link
                    href={`/ficha/${encodeURIComponent(f.id)}`}
                    prefetch={false}
                    style={{
                      fontSize: '12.5px',
                      color: 'var(--accent)',
                      fontWeight: 600,
                    }}
                  >
                    Ver ficha →
                  </Link>
                </div>

                <select
                  id={`compare-slot-${idx}`}
                  className="ir-select"
                  style={{ minHeight: '42px', fontSize: '14.5px', fontWeight: 600 }}
                  value={f.id}
                  onChange={(e) => updateSlot(idx, e.target.value)}
                >
                  {!currentInFiltered && (
                    <option value={f.id}>
                      {f.nombre}
                      {f.marca ? ` · ${f.marca}` : ''}
                    </option>
                  )}
                  {filteredOptionGroups.owned.length > 0 && (
                    <optgroup
                      label={`Mis perfumes (${filteredOptionGroups.owned.length})`}
                    >
                      {filteredOptionGroups.owned.map((opt) => (
                        <option key={opt.fragrance.id} value={opt.fragrance.id}>
                          {opt.fragrance.nombre}
                          {typeof opt.fragrance.afinidadEstimada === 'number'
                            ? ` (${formatScore10(opt.fragrance.afinidadEstimada)})`
                            : ''}
                        </option>
                      ))}
                    </optgroup>
                  )}
                  {filteredOptionGroups.upcomingAndTested.length > 0 && (
                    <optgroup
                      label={`Próximos y probados (${filteredOptionGroups.upcomingAndTested.length})`}
                    >
                      {filteredOptionGroups.upcomingAndTested.map((opt) => (
                        <option key={opt.fragrance.id} value={opt.fragrance.id}>
                          {opt.fragrance.nombre}
                          {typeof opt.fragrance.afinidadEstimada === 'number'
                            ? ` (${formatScore10(opt.fragrance.afinidadEstimada)})`
                            : ''}
                        </option>
                      ))}
                    </optgroup>
                  )}
                  {filteredOptionGroups.investigate.length > 0 && (
                    <optgroup
                      label={`Investigar (${filteredOptionGroups.investigate.length})`}
                    >
                      {filteredOptionGroups.investigate.map((opt) => (
                        <option key={opt.fragrance.id} value={opt.fragrance.id}>
                          {opt.fragrance.nombre}
                        </option>
                      ))}
                    </optgroup>
                  )}
                  {filteredOptionGroups.candidates.length > 0 && (
                    <optgroup
                      label={`Candidatos históricos (${filteredOptionGroups.candidates.length})`}
                    >
                      {filteredOptionGroups.candidates.map((opt) => (
                        <option key={opt.fragrance.id} value={opt.fragrance.id}>
                          {opt.fragrance.nombre}
                        </option>
                      ))}
                    </optgroup>
                  )}
                </select>

                <div
                  className="ir-row-between ir-meta tabular"
                  style={{ fontSize: '12.5px' }}
                >
                  <span>
                    {selected.isOwnedByMe
                      ? 'En mi colección'
                      : f.prioridadOrigen === 'inmediata'
                        ? 'Prioridad inmediata'
                        : f.investigacion
                          ? 'Investigar'
                          : 'Probado / referencia'}
                  </span>
                  {typeof f.afinidadEstimada === 'number' && (
                    <strong style={{ color: 'var(--ink)' }}>
                      Afinidad {formatScore10(f.afinidadEstimada)}
                    </strong>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {selectedForCompare.length >= 2 && (
        <>
          {/* ================================================================
              VEREDICTO DE SIMILITUD + RADAR MACRO ↔ MICRO
             ================================================================ */}
          {similarityPairs.length > 0 && (
            <section
              className="ir-versus-grid ir-animate-in"
              aria-label="Veredicto de similitud"
            >
              {similarityPairs.map((pair) => {
                const badgeClass =
                  pair.result.porcentaje >= 82
                    ? 'ir-badge-warn'
                    : pair.result.porcentaje >= 66
                      ? 'ir-badge-gold'
                      : 'ir-badge-owned';
                const barColor =
                  pair.result.porcentaje >= 82
                    ? 'var(--electric-3)'
                    : pair.result.porcentaje >= 66
                      ? 'var(--electric-2)'
                      : 'var(--electric-1)';
                return (
                  <article
                    key={pair.id}
                    className="ir-card ir-stack-3"
                    style={{ padding: '18px 20px' }}
                  >
                    <div className="ir-row-between" style={{ gap: '8px' }}>
                      <span className={`ir-badge ${badgeClass}`}>
                        {pair.result.nivel}
                      </span>
                      <strong
                        className="ir-display-md tabular"
                        style={{ color: 'var(--ink)' }}
                      >
                        {pair.result.porcentaje}% similitud
                      </strong>
                    </div>

                    <p style={{ fontWeight: 600, fontSize: '15px' }}>
                      {pair.nameA} ↔ {pair.nameB}
                    </p>

                    <div
                      style={{
                        height: '7px',
                        borderRadius: '999px',
                        background: 'var(--input-bg)',
                        overflow: 'hidden',
                      }}
                    >
                      <div
                        style={{
                          width: `${pair.result.porcentaje}%`,
                          height: '100%',
                          borderRadius: '999px',
                          background: barColor,
                        }}
                      />
                    </div>

                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns:
                          'repeat(auto-fit, minmax(210px, 1fr))',
                        gap: '8px 16px',
                        fontSize: '13.5px',
                      }}
                    >
                      {pair.result.compartidos.length > 0 && (
                        <p className="ir-meta">
                          <strong style={{ color: 'var(--ink)' }}>
                            Comparten:
                          </strong>{' '}
                          {pair.result.compartidos.join(' · ')}
                        </p>
                      )}
                      {pair.result.diferencias.length > 0 && (
                        <p className="ir-meta">
                          <strong style={{ color: 'var(--ink)' }}>
                            Contraste clave:
                          </strong>{' '}
                          {pair.result.diferencias.join(' · ')}
                        </p>
                      )}
                    </div>
                  </article>
                );
              })}
            </section>
          )}

          {/* Radar Macro ↔ Micro */}
          <section className="ir-card ir-animate-in">
            <OlfactoryRadarChart
              series={compareRadarSeries}
              title="Radar superpuesto · Macro (6) ↔ Micro (12)"
              subtitle="Contrasta la silueta técnica de cada fragancia sin salir del duelo."
              avoidTerms={snapshot.meta.preferenciasEstructuradas?.evitar ?? []}
            />
          </section>

          {/* ================================================================
              DESGLOSE EN 3 PESTAÑAS LIMPIAS (SIN TABLAS INFINITAS)
             ================================================================ */}
          <section className="ir-card ir-stack-4 ir-animate-in">
            <div
              className="ir-tabs"
              role="tablist"
              aria-label="Vistas del comparador"
            >
              <button
                type="button"
                role="tab"
                className="ir-tab"
                aria-selected={activeTab === 'metricas'}
                onClick={() => setActiveTab('metricas')}
              >
                Cara a cara
              </button>
              <button
                type="button"
                role="tab"
                className="ir-tab"
                aria-selected={activeTab === 'piramide'}
                onClick={() => setActiveTab('piramide')}
              >
                Pirámide y notas en común
                {sharedNotesLabels.length > 0 && (
                  <span className="ir-tab-count tabular">
                    {sharedNotesLabels.length}
                  </span>
                )}
              </button>
              <button
                type="button"
                role="tab"
                className="ir-tab"
                aria-selected={activeTab === 'experiencia'}
                onClick={() => setActiveTab('experiencia')}
              >
                Mi experiencia y rol
              </button>
            </div>

            {/* PESTAÑA 1: BARRAS COMPARATIVAS DE RENDIMIENTO + 6 EJES MACRO */}
            {activeTab === 'metricas' && (
              <div className="ir-stack-6">
                {/* Leyenda compacta de colores */}
                <div className="ir-row" style={{ gap: '14px' }}>
                  {selectedForCompare.map((s, idx) => (
                    <span
                      key={s.fragrance.id}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '7px',
                        fontSize: '13.5px',
                        fontWeight: 600,
                      }}
                    >
                      <span
                        aria-hidden="true"
                        style={{
                          width: '10px',
                          height: '10px',
                          borderRadius: '999px',
                          background:
                            compareColors[idx % compareColors.length],
                        }}
                      />
                      {s.fragrance.nombre}
                    </span>
                  ))}
                </div>

                {/* Bloque A: Afinidad y rendimiento comunitario */}
                <div className="ir-versus-grid">
                  {(
                    [
                      {
                        label: 'Afinidad personal estimada',
                        max: 10,
                        getValue: (s: FragranceDerivedSummary) =>
                          s.fragrance.afinidadEstimada ?? null,
                        format: (v: number) => formatScore10(v),
                      },
                      {
                        label: 'Duración comunitaria (Parfumo)',
                        max: 10,
                        getValue: (s: FragranceDerivedSummary) =>
                          s.fragrance.perfilReferencia?.duracionComunitaria ??
                          null,
                        format: (v: number) => formatScore10(v),
                      },
                      {
                        label: 'Estela comunitaria (Parfumo)',
                        max: 10,
                        getValue: (s: FragranceDerivedSummary) =>
                          s.fragrance.perfilReferencia?.estelaComunitaria ??
                          null,
                        format: (v: number) => formatScore10(v),
                      },
                    ] as const
                  ).map((metric) => (
                    <div
                      key={metric.label}
                      className="ir-stack-3"
                      style={{
                        padding: '14px 16px',
                        borderRadius: '14px',
                        background: 'var(--input-bg)',
                        border: '1px solid var(--rule)',
                      }}
                    >
                      <span className="ir-eyebrow" style={{ fontSize: '11.5px' }}>
                        {metric.label}
                      </span>
                      <div className="ir-stack-2">
                        {selectedForCompare.map((s, idx) => {
                          const val = metric.getValue(s);
                          const color =
                            compareColors[idx % compareColors.length]!;
                          return (
                            <div key={s.fragrance.id}>
                              <div
                                className="ir-row-between tabular"
                                style={{ fontSize: '13px', marginBottom: '3px' }}
                              >
                                <span
                                  style={{
                                    color: 'var(--ink)',
                                    fontWeight: 500,
                                  }}
                                >
                                  {s.fragrance.nombre}
                                </span>
                                <strong style={{ color: val !== null ? color : 'var(--secondary)' }}>
                                  {val !== null ? metric.format(val) : 'Sin dato'}
                                </strong>
                              </div>
                              <div
                                style={{
                                  height: '6px',
                                  borderRadius: '999px',
                                  background: 'var(--surface)',
                                  overflow: 'hidden',
                                }}
                              >
                                <div
                                  style={{
                                    width: `${val !== null ? (val / metric.max) * 100 : 0}%`,
                                    height: '100%',
                                    borderRadius: '999px',
                                    background: color,
                                  }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Bloque B: Contraste por los 6 ejes Macro */}
                <div className="ir-stack-3">
                  <span className="ir-eyebrow">
                    Contraste en los 6 grandes territorios (0–5)
                  </span>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns:
                        'repeat(auto-fit, minmax(min(100%, 240px), 1fr))',
                      gap: '12px',
                    }}
                  >
                    {MACRO_AXES.map((axis) => (
                      <div
                        key={axis.key}
                        className="ir-stack-2"
                        style={{
                          padding: '12px 14px',
                          borderRadius: '14px',
                          background: 'var(--input-bg)',
                          border: '1px solid var(--rule)',
                        }}
                      >
                        <strong style={{ fontSize: '13.5px', color: 'var(--ink)' }}>
                          {axis.label}
                        </strong>
                        {selectedForCompare.map((s, idx) => {
                          const v =
                            s.fragrance.perfilReferencia?.macro[axis.key] ??
                            s.fragrance.ejesSensoriales[axis.key] ??
                            null;
                          const color =
                            compareColors[idx % compareColors.length]!;
                          return (
                            <div key={s.fragrance.id}>
                              <div
                                className="ir-row-between tabular"
                                style={{ fontSize: '12px', marginBottom: '2px' }}
                              >
                                <span className="ir-meta">
                                  {s.fragrance.nombre}
                                </span>
                                <strong>{v !== null ? `${v}/5` : '—'}</strong>
                              </div>
                              <div
                                style={{
                                  height: '5px',
                                  borderRadius: '999px',
                                  background: 'var(--surface)',
                                  overflow: 'hidden',
                                }}
                              >
                                <div
                                  style={{
                                    width: `${v !== null ? (v / 5) * 100 : 0}%`,
                                    height: '100%',
                                    borderRadius: '999px',
                                    background: color,
                                  }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* PESTAÑA 2: PIRÁMIDE Y NOTAS COMPARTIDAS RESALTADAS */}
            {activeTab === 'piramide' && (
              <div className="ir-stack-4">
                <div
                  style={{
                    padding: '14px 16px',
                    borderRadius: '14px',
                    background: 'var(--quote-bg)',
                    border: '1px solid var(--botanical-border)',
                  }}
                  className="ir-stack-2"
                >
                  <span className="ir-eyebrow">
                    Puentes olfativos detectados
                  </span>
                  {sharedNotesLabels.length > 0 ? (
                    <div className="ir-row" style={{ gap: '6px' }}>
                      {sharedNotesLabels.map((note) => (
                        <span
                          key={note}
                          className="ir-badge ir-badge-owned"
                          style={{ fontSize: '12.5px', padding: '3px 10px' }}
                        >
                          {note}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="ir-meta" style={{ fontSize: '13.5px' }}>
                      No comparten notas literales exactas en sus pirámides
                      publicadas: son composiciones claramente diferenciadas.
                    </p>
                  )}
                </div>

                <div className="ir-versus-grid">
                  {selectedForCompare.map((s, idx) => {
                    const f = s.fragrance;
                    const ref = f.perfilReferencia;
                    const color = compareColors[idx % compareColors.length]!;
                    return (
                      <article
                        key={f.id}
                        className="ir-stack-3"
                        style={{
                          padding: '16px',
                          borderRadius: '14px',
                          background: 'var(--input-bg)',
                          border: '1px solid var(--rule)',
                          borderTop: `3.5px solid ${color}`,
                        }}
                      >
                        <div>
                          <Link
                            href={`/ficha/${encodeURIComponent(f.id)}`}
                            prefetch={false}
                            className="font-display"
                            style={{ fontSize: '21px', color: 'var(--ink)' }}
                          >
                            {f.nombre}
                          </Link>
                          <p className="ir-meta" style={{ fontSize: '12.5px' }}>
                            {[
                              ref?.familiaOlfativa,
                              ref?.concentracionOficial ?? f.concentracion,
                            ]
                              .filter(Boolean)
                              .join(' · ') || 'Sin ficha técnica completa'}
                          </p>
                        </div>

                        {ref ? (
                          <div className="ir-stack-3">
                            {(
                              [
                                ['Salida', ref.piramide.salida],
                                ['Corazón', ref.piramide.corazon],
                                ['Fondo', ref.piramide.fondo],
                              ] as const
                            ).map(([stage, notes]) => (
                              <div key={stage} className="ir-stack-2">
                                <span
                                  className="ir-meta"
                                  style={{
                                    fontSize: '11.5px',
                                    textTransform: 'uppercase',
                                    letterSpacing: '0.08em',
                                    fontWeight: 700,
                                  }}
                                >
                                  {stage}
                                </span>
                                {notes.length > 0 ? (
                                  <div className="ir-row" style={{ gap: '6px' }}>
                                    {notes.map((n) => {
                                      const isShared = sharedNotesSet.has(
                                        normalizeSearchText(n)
                                      );
                                      return (
                                        <span
                                          key={`${stage}-${n}`}
                                          className={`ir-badge ${isShared ? 'ir-badge-owned' : ''}`}
                                          style={{
                                            fontSize: '12px',
                                            padding: '2px 9px',
                                          }}
                                          title={
                                            isShared
                                              ? 'Nota compartida en este duelo'
                                              : undefined
                                          }
                                        >
                                          {n}
                                        </span>
                                      );
                                    })}
                                  </div>
                                ) : (
                                  <span className="ir-meta">—</span>
                                )}
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="ir-meta" style={{ fontSize: '13.5px' }}>
                            Sin pirámide oficial cargada todavía.
                          </p>
                        )}
                      </article>
                    );
                  })}
                </div>
              </div>
            )}

            {/* PESTAÑA 3: MI EXPERIENCIA CUALITATIVA, EVIDENCIA EN PIEL Y ROL */}
            {activeTab === 'experiencia' && (
              <div className="ir-stack-4">
                <div className="ir-versus-grid">
                  {matrix.columns.map((col, idx) => {
                    const f = col.summary.fragrance;
                    const color = compareColors[idx % compareColors.length]!;
                    const quote =
                      col.summary.latestObservation?.frase ??
                      f.experienciaOriginal ??
                      'Aún sin comentario cualitativo personal.';
                    return (
                      <article
                        key={f.id}
                        className="ir-stack-3"
                        style={{
                          padding: '16px',
                          borderRadius: '14px',
                          background: 'var(--input-bg)',
                          border: '1px solid var(--rule)',
                          borderTop: `3.5px solid ${color}`,
                        }}
                      >
                        <div className="ir-row-between" style={{ gap: '8px' }}>
                          <Link
                            href={`/ficha/${encodeURIComponent(f.id)}`}
                            prefetch={false}
                            className="font-display"
                            style={{ fontSize: '21px', color: 'var(--ink)' }}
                          >
                            {f.nombre}
                          </Link>
                          {typeof f.afinidadEstimada === 'number' && (
                            <span className="ir-badge ir-badge-gold tabular">
                              {formatScore10(f.afinidadEstimada)}
                            </span>
                          )}
                        </div>

                        <p className="ir-meta" style={{ fontSize: '13px' }}>
                          {[
                            col.summary.isOwnedByMe
                              ? 'En mi colección'
                              : 'Sin frasco confirmado',
                            formatAfinidadLabel(f.afinidadOrigen),
                            f.rolColeccion,
                            typeof f.precioReferenciaClp === 'number'
                              ? formatClp(f.precioReferenciaClp)
                              : null,
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>

                        <blockquote
                          className="ir-observation-quote"
                          style={{
                            padding: '10px 14px',
                            fontSize: '14.5px',
                            lineHeight: 1.5,
                          }}
                        >
                          “{quote}”
                        </blockquote>

                        {f.evidenciaPiel && f.evidenciaPiel.length > 0 && (
                          <ul
                            style={{
                              margin: 0,
                              paddingLeft: '18px',
                              fontSize: '13px',
                              color: 'var(--secondary)',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: '4px',
                            }}
                          >
                            {f.evidenciaPiel.slice(0, 3).map((ev, i) => (
                              <li key={i}>{ev}</li>
                            ))}
                          </ul>
                        )}

                        {f.advertenciaExploracion && (
                          <p
                            className="ir-alert ir-alert-warn"
                            style={{ padding: '8px 12px', fontSize: '12.5px' }}
                          >
                            <strong>⚠ Atención:</strong>{' '}
                            {f.advertenciaExploracion}
                          </p>
                        )}
                      </article>
                    );
                  })}
                </div>

                <p className="ir-meta" style={{ fontSize: '13px' }}>
                  <strong style={{ color: 'var(--ink)' }}>
                    Sugerencia práctica:
                  </strong>{' '}
                  {matrix.proximaPruebaRecomendada}
                </p>
              </div>
            )}
          </section>

          {/* ================================================================
              EVALUADOR PONDERADO v2.2 (COLAPSABLE PARA NO SATURAR LA PANTALLA)
             ================================================================ */}
          <details className="ir-disclosure">
            <summary>
              <span className="ir-row" style={{ gap: '8px' }}>
                <Scales size={19} weight="duotone" color="var(--accent)" />
                <span>Evaluador ponderado de compra (30 / 20 / 20 / 15 / 10 / 5)</span>
              </span>
              <span className="ir-row" style={{ gap: '6px' }}>
                <span className="ir-meta" style={{ fontSize: '12.5px' }}>
                  Desplegar
                </span>
                <CaretDown size={16} weight="bold" />
              </span>
            </summary>

            <div className="ir-disclosure-body ir-stack-4">
              <div className="ir-row-between">
                <p className="ir-meta" style={{ fontSize: '13.5px' }}>
                  Califica del 0 al 10. Si falta algún criterio queda pendiente
                  sin inventar un puntaje artificial.
                </p>
                <div className="ir-row" style={{ gap: '6px' }}>
                  {selectedForCompare.map((s) => (
                    <button
                      key={s.fragrance.id}
                      type="button"
                      className="ir-chip"
                      style={{ minHeight: '32px', fontSize: '12.5px' }}
                      aria-pressed={
                        activeEvalSummary?.fragrance.id === s.fragrance.id
                      }
                      onClick={() => prefillFromSelected(s)}
                    >
                      Cargar: {s.fragrance.nombre}
                    </button>
                  ))}
                </div>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(165px, 1fr))',
                  gap: '12px',
                }}
              >
                {(
                  [
                    ['afinidad', 'Afinidad olfativa (30%)'],
                    ['duracion', 'Duración (20%)'],
                    ['proyeccionEstela', 'Proyección y estela (20%)'],
                    ['calidadPrecio', 'Precio-calidad (15%)'],
                    ['diferenciacion', 'Diferenciación (10%)'],
                    ['versatilidad', 'Versatilidad (5%)'],
                  ] as const
                ).map(([key, label]) => (
                  <div key={key} className="ir-stack-2">
                    <label
                      htmlFor={`eval-${key}`}
                      className="ir-meta"
                      style={{ fontSize: '12.5px', fontWeight: 600 }}
                    >
                      {label}
                    </label>
                    <input
                      id={`eval-${key}`}
                      type="number"
                      min={0}
                      max={10}
                      step={0.5}
                      placeholder="0–10"
                      className="ir-input tabular"
                      value={evalInputs[key]}
                      onChange={(e) =>
                        setEvalInputs((prev) => ({
                          ...prev,
                          [key]: e.target.value,
                        }))
                      }
                    />
                  </div>
                ))}
              </div>

              <div
                style={{
                  padding: '14px 18px',
                  borderRadius: '14px',
                  background: 'var(--input-bg)',
                  border: '1px solid var(--rule)',
                }}
                className="ir-row-between"
              >
                {advisorScore.totalPonderado !== null ? (
                  <>
                    <span>
                      Puntaje ponderado orientativo para{' '}
                      <strong>{activeEvalSummary?.fragrance.nombre}</strong>
                    </span>
                    <span
                      className="ir-display-md tabular"
                      style={{ color: 'var(--accent)' }}
                    >
                      {formatScore10(advisorScore.totalPonderado)}
                    </span>
                  </>
                ) : (
                  <span className="ir-meta" style={{ fontSize: '13.5px' }}>
                    Pendiente:{' '}
                    <strong style={{ color: 'var(--ink)' }}>
                      {advisorScore.faltantes.join(' · ')}
                    </strong>
                  </span>
                )}
              </div>
            </div>
          </details>
        </>
      )}
    </div>
  );
}
