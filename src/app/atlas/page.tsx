'use client';

import { BlendStudio } from '../../components/BlendStudio';
import { FieldGuide } from '../../components/FieldGuide';

import React, { useMemo, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowsLeftRight,
  BookOpen,
  CaretDown,
  CheckCircle,
  Compass,
  Flask,
  GraduationCap,
  Lightbulb,
  MagnifyingGlass,
  Sparkle,
  X,
} from '@phosphor-icons/react';
import { useLab } from '../../context/LabContext';
import {
  ATLAS_GLOSSARY,
  findAtlasLinkedFragrances,
  LEARNING_LESSONS,
  LEARNING_LEVEL_META,
  OLFACTORY_QUIZ,
  SENSORY_AXES_LABELS,
  type LearningLevel,
} from '../../domain/learning';
import {
  normalizeSearchText,
  type FragranceDerivedSummary,
} from '../../domain/search';
import type { EjeSensorial } from '../../domain/types';

const VALID_AXES = Object.keys(SENSORY_AXES_LABELS) as EjeSensorial[];
type AtlasScopeFilter = 'todos' | 'poseidos' | 'probados' | 'deseos';
type AtlasTab = 'familias' | 'mezclas' | 'escuela' | 'glosario' | 'mapa' | 'laboratorio';

const ATLAS_PROGRESS_KEY = 'isreal_parfum_atlas_progress_v1';

interface AtlasProgress {
  completedLessons: string[];
  solvedQuiz: string[];
}

const EMPTY_PROGRESS: AtlasProgress = {
  completedLessons: [],
  solvedQuiz: [],
};

let progressListeners: Array<() => void> = [];

function emitProgressChange() {
  for (const cb of progressListeners) cb();
}

function subscribeProgress(cb: () => void) {
  progressListeners.push(cb);
  if (typeof window !== 'undefined') {
    window.addEventListener('storage', cb);
  }
  return () => {
    progressListeners = progressListeners.filter((l) => l !== cb);
    if (typeof window !== 'undefined') {
      window.removeEventListener('storage', cb);
    }
  };
}

function getProgressRaw(): string {
  if (typeof window === 'undefined') return '';
  try {
    return window.localStorage.getItem(ATLAS_PROGRESS_KEY) ?? '';
  } catch {
    return '';
  }
}

function getServerProgressRaw(): string {
  return '';
}

function parseProgress(raw: string): AtlasProgress {
  if (!raw) return EMPTY_PROGRESS;
  try {
    const parsed = JSON.parse(raw) as Partial<AtlasProgress>;
    return {
      completedLessons: Array.isArray(parsed.completedLessons)
        ? parsed.completedLessons.filter((x): x is string => typeof x === 'string')
        : [],
      solvedQuiz: Array.isArray(parsed.solvedQuiz)
        ? parsed.solvedQuiz.filter((x): x is string => typeof x === 'string')
        : [],
    };
  } catch {
    return EMPTY_PROGRESS;
  }
}

function saveProgress(next: AtlasProgress) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ATLAS_PROGRESS_KEY, JSON.stringify(next));
    emitProgressChange();
  } catch {
    // Almacenamiento bloqueado: continúa sin interrumpir
  }
}

function matchLessonExamples(
  terms: string[],
  summaries: FragranceDerivedSummary[]
): FragranceDerivedSummary[] {
  const normTerms = terms.map((t) => normalizeSearchText(t));
  const matched = summaries.filter((s) => {
    if (s.fragrance.esSugerenciaAsistente) return false;
    const pyr = s.fragrance.perfilReferencia?.piramide;
    const blob = normalizeSearchText(
      [
        ...(pyr?.salida ?? []),
        ...(pyr?.corazon ?? []),
        ...(pyr?.fondo ?? []),
        ...(s.fragrance.perfilReferencia?.acordesPrincipales ?? []),
        s.fragrance.experienciaOriginal ?? '',
      ].join(' ')
    );
    return normTerms.some((t) => blob.includes(t));
  });

  return matched
    .sort((a, b) => {
      const ownedDiff = (b.isOwnedByMe ? 1 : 0) - (a.isOwnedByMe ? 1 : 0);
      if (ownedDiff !== 0) return ownedDiff;
      return (
        (b.fragrance.afinidadEstimada ?? -1) -
        (a.fragrance.afinidadEstimada ?? -1)
      );
    })
    .slice(0, 4);
}

const AXIS_PRESETS: Array<{
  label: string;
  x: EjeSensorial;
  y: EjeSensorial;
}> = [
  { label: 'Frescor vs. Dulzor', x: 'frescor', y: 'dulzor' },
  { label: 'Frescor vs. Maderas', x: 'frescor', y: 'maderas' },
  { label: 'Especias vs. Resinas', x: 'especias', y: 'resinas' },
];

export default function AtlasPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { hydrated, summaries, snapshot } = useLab();

  const rawX = searchParams.get('x') as EjeSensorial | null;
  const rawY = searchParams.get('y') as EjeSensorial | null;
  const hasExplicitAxes = Boolean(rawX || rawY);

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

  const hasLabContent =
    (snapshot.meta.conceptosOriginales?.length ?? 0) > 0 ||
    (snapshot.meta.materiasLaboratorio?.length ?? 0) > 0;
  const rawTab = searchParams.get('tab') as AtlasTab | null;
  const activeTab: AtlasTab = rawTab && (rawTab !== 'laboratorio' || hasLabContent) && ['familias','mezclas','escuela','glosario','mapa','laboratorio'].includes(rawTab)
    ? rawTab : hasExplicitAxes ? 'mapa' : 'familias';
  function setManualTab(tab: AtlasTab) {
    const next = new URLSearchParams(window.location.search);
    next.set('tab', tab);
    window.history.replaceState(null,'','/atlas?' + next);
  }
  const [activeLevel, setActiveLevel] = useState<LearningLevel>(1);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [glossaryLevel, setGlossaryLevel] = useState<LearningLevel | 'todos'>(
    'todos'
  );
  const [glossaryQuery, setGlossaryQuery] = useState('');
  const [includeCandidates, setIncludeCandidates] = useState(false);
  const [materialFilter, setMaterialFilter] = useState<string>('Todas');
  const [selectedClusterKey, setSelectedClusterKey] = useState<string | null>(
    null
  );

  const progressRaw = useSyncExternalStore(
    subscribeProgress,
    getProgressRaw,
    getServerProgressRaw
  );
  const progress = useMemo(() => parseProgress(progressRaw), [progressRaw]);

  const toggleLessonDone = (lessonId: string) => {
    const exists = progress.completedLessons.includes(lessonId);
    const nextLessons = exists
      ? progress.completedLessons.filter((id) => id !== lessonId)
      : [...progress.completedLessons, lessonId];
    saveProgress({ ...progress, completedLessons: nextLessons });
  };

  const handleQuizChoice = (
    quizId: string,
    choiceIdx: number,
    correctIdx: number
  ) => {
    setQuizAnswers((prev) => ({ ...prev, [quizId]: choiceIdx }));
    if (choiceIdx === correctIdx && !progress.solvedQuiz.includes(quizId)) {
      saveProgress({
        ...progress,
        solvedQuiz: [...progress.solvedQuiz, quizId],
      });
    }
  };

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
    params.set('tab', 'mapa');
    params.set('x', nextX);
    params.set('y', safeY);
    if (nextScope !== 'poseidos') params.set('filtro', nextScope);
    setSelectedClusterKey(null);
    router.replace(`/atlas?${params.toString()}`, { scroll: false });
  };

  const scopedSummaries = useMemo(() => {
    return summaries
      .filter((s) =>
        includeCandidates ? true : !s.fragrance.esSugerenciaAsistente
      )
      .filter((s) => {
        if (scope === 'poseidos') return s.isOwnedByMe;
        if (scope === 'probados') return s.isTested;
        if (scope === 'deseos') return Boolean(s.activeWish);
        return true;
      });
  }, [summaries, scope, includeCandidates]);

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
    return ATLAS_GLOSSARY.filter((entry) => {
      if (glossaryLevel !== 'todos' && entry.nivel !== glossaryLevel) {
        return false;
      }
      if (!q) return true;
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
  }, [glossaryQuery, glossaryLevel]);

  const levelLessons = useMemo(
    () => LEARNING_LESSONS.filter((l) => l.nivel === activeLevel),
    [activeLevel]
  );

  const levelQuiz = useMemo(
    () => OLFACTORY_QUIZ.filter((q) => q.nivel === activeLevel),
    [activeLevel]
  );

  if (!hydrated) {
    return <p className="ir-meta">Cargando Atlas olfativo...</p>;
  }

  const returnFromParam = encodeURIComponent(
    `/atlas?tab=mapa&x=${axisX}&y=${axisY}${scope !== 'poseidos' ? `&filtro=${scope}` : ''}`
  );

  const xInfo = SENSORY_AXES_LABELS[axisX];
  const yInfo = SENSORY_AXES_LABELS[axisY];

  const totalProgressDone =
    progress.completedLessons.length + progress.solvedQuiz.length;
  const totalProgressGoal = LEARNING_LESSONS.length + OLFACTORY_QUIZ.length;


  return (
    <div className="ir-stack-6">
      {/* Cabecera limpia con progreso */}
      <header className="ir-row-between">
        <div>
          <span className="ir-eyebrow">
            <GraduationCap size={16} weight="duotone" aria-hidden="true" />
            Aprender a oler
          </span>
          <h1 className="ir-display-lg">Atlas olfativo</h1>
        </div>

        <div className="ir-row" style={{ gap: '10px' }}>
          <span
            className="ir-badge ir-badge-owned tabular"
            title="Lecciones dominadas y retos acertados en este dispositivo"
          >
            <CheckCircle size={15} weight="duotone" aria-hidden="true" />
            Progreso {totalProgressDone}/{totalProgressGoal}
          </span>
          <Link
            href="/laboratorio"
            className="ir-btn ir-btn-botanical"
            style={{ minHeight: '38px', padding: '6px 14px', fontSize: '13.5px' }}
          >
            <ArrowsLeftRight size={16} weight="duotone" aria-hidden="true" />
            Comparador
          </Link>
        </div>
      </header>

      {/* Secciones del Atlas */}
      <div className="ir-tabs atlas-tabs" role="tablist" aria-label="Secciones del Atlas">
        <button type="button" role="tab" className="ir-tab" aria-selected={activeTab === 'familias'}
          onClick={() => setManualTab('familias')}>Familias</button>
        <button type="button" role="tab" className="ir-tab" aria-selected={activeTab === 'mezclas'}
          onClick={() => setManualTab('mezclas')}>Mezclas</button>
        <button
          type="button"
          role="tab"
          className="ir-tab"
          aria-selected={activeTab === 'escuela'}
          onClick={() => setManualTab('escuela')}
        >
          <GraduationCap size={16} weight="duotone" aria-hidden="true" />
          Escuela
          <span className="ir-tab-count tabular">
            {progress.completedLessons.length}/{LEARNING_LESSONS.length}
          </span>
        </button>

        <button
          type="button"
          role="tab"
          className="ir-tab"
          aria-selected={activeTab === 'glosario'}
          onClick={() => setManualTab('glosario')}
        >
          <BookOpen size={16} weight="duotone" aria-hidden="true" />
          Glosario
          <span className="ir-tab-count tabular">{ATLAS_GLOSSARY.length}</span>
        </button>

        <button
          type="button"
          role="tab"
          className="ir-tab"
          aria-selected={activeTab === 'mapa'}
          onClick={() => setManualTab('mapa')}
        >
          <Compass size={16} weight="duotone" aria-hidden="true" />
          Mapa 2D
        </button>

        {hasLabContent && (
          <button
            type="button"
            role="tab"
            className="ir-tab"
            aria-selected={activeTab === 'laboratorio'}
            onClick={() => setManualTab('laboratorio')}
          >
            <Flask size={16} weight="duotone" aria-hidden="true" />
            Laboratorio
          </button>
        )}
      </div>

      {activeTab === 'familias' && <FieldGuide/>}
      {activeTab === 'mezclas' && <BlendStudio/>}
      {/* ====================================================================
          PESTAÑA 1 · ESCUELA DE NARIZ (3 NIVELES + LECCIONES + RETO)
         ==================================================================== */}
      {activeTab === 'escuela' && (
        <div className="ir-stack-6 ir-animate-in">
          {/* Selector visual de los 3 niveles */}
          <div className="ir-versus-grid" role="group" aria-label="Elegir nivel de aprendizaje">
            {([1, 2, 3] as const).map((lvl) => {
              const meta = LEARNING_LEVEL_META[lvl];
              const lessonsInLvl = LEARNING_LESSONS.filter(
                (l) => l.nivel === lvl
              );
              const doneInLvl = lessonsInLvl.filter((l) =>
                progress.completedLessons.includes(l.id)
              ).length;
              const isSelected = activeLevel === lvl;

              return (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setActiveLevel(lvl)}
                  aria-pressed={isSelected}
                  className="ir-card ir-card-interactive ir-stack-2"
                  style={{
                    textAlign: 'left',
                    cursor: 'pointer',
                    padding: '18px',
                    borderColor: isSelected
                      ? 'var(--electric-1)'
                      : 'var(--rule)',
                    background: isSelected ? 'var(--plinth-bg)' : 'var(--raised)',
                  }}
                >
                  <div className="ir-row-between" style={{ gap: '8px' }}>
                    <span className={`ir-level-pill ir-level-${lvl}`}>
                      Nivel {lvl} · {meta.duracion}
                    </span>
                    <span className="ir-meta tabular" style={{ fontSize: '12px' }}>
                      {doneInLvl}/{lessonsInLvl.length} dominadas
                    </span>
                  </div>
                  <strong
                    className="font-display"
                    style={{ fontSize: '20px', color: 'var(--ink)' }}
                  >
                    {meta.titulo.replace(`Nivel ${lvl} · `, '')}
                  </strong>
                  <p className="ir-meta" style={{ fontSize: '13px' }}>
                    {meta.subtitulo}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Lecciones del nivel seleccionado */}
          <section className="ir-stack-4" aria-label="Lecciones del nivel">
            {levelLessons.map((lesson) => {
              const isDone = progress.completedLessons.includes(lesson.id);
              const realExamples = matchLessonExamples(
                lesson.filtroTerminos,
                summaries
              );

              return (
                <article key={lesson.id} className="ir-card ir-stack-4">
                  <div className="ir-row-between" style={{ gap: '10px' }}>
                    <div className="ir-stack-2">
                      <span className={`ir-level-pill ir-level-${lesson.nivel}`}>
                        Nivel {lesson.nivel} · {lesson.nivelTitulo}
                      </span>
                      <h2 className="ir-display-md">{lesson.titulo}</h2>
                    </div>

                    <button
                      type="button"
                      className={`ir-chip ${isDone ? 'ir-chip-active' : ''}`}
                      style={{ minHeight: '36px', fontSize: '13px' }}
                      aria-pressed={isDone}
                      onClick={() => toggleLessonDone(lesson.id)}
                    >
                      <CheckCircle
                        size={16}
                        weight={isDone ? 'fill' : 'regular'}
                        aria-hidden="true"
                      />
                      {isDone ? 'Dominada' : 'Marcar como dominada'}
                    </button>
                  </div>

                  <p style={{ fontSize: '15.5px', color: 'var(--ink)' }}>
                    {lesson.resumen}
                  </p>

                  <ul
                    style={{
                      margin: 0,
                      paddingLeft: '20px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '8px',
                      color: 'var(--secondary)',
                      fontSize: '14.5px',
                    }}
                  >
                    {lesson.puntosClave.map((pt, idx) => (
                      <li key={idx}>{pt}</li>
                    ))}
                  </ul>

                  <div
                    style={{
                      padding: '13px 16px',
                      borderRadius: '14px',
                      background: 'var(--quote-bg)',
                      border: '1px solid var(--botanical-border)',
                    }}
                    className="ir-stack-2"
                  >
                    <span className="ir-eyebrow" style={{ fontSize: '11.5px' }}>
                      <Lightbulb size={15} weight="duotone" /> Práctica en casa
                    </span>
                    <p style={{ fontSize: '14px', color: 'var(--ink)' }}>
                      {lesson.practicaEnCasa}
                    </p>
                  </div>

                  {realExamples.length > 0 && (
                    <div className="ir-stack-2">
                      <span className="ir-meta" style={{ fontSize: '12.5px' }}>
                        Aplícalo hoy con perfumes de tu archivo:
                      </span>
                      <div className="ir-row" style={{ gap: '8px' }}>
                        {realExamples.map((ex) => (
                          <Link
                            key={ex.fragrance.id}
                            href={`/ficha/${encodeURIComponent(ex.fragrance.id)}?from=%2Fatlas%3Ftab%3Descuela`}
                            prefetch={false}
                            className="ir-badge ir-badge-tested"
                            style={{ fontSize: '12.5px' }}
                          >
                            {ex.fragrance.nombre}
                            {ex.isOwnedByMe ? ' · tuyo' : ''} →
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </section>

          {/* En Nivel 2: Sinergias clave del ADN personal (encaja perfecto con Contraste y Equilibrio) */}
          {activeLevel === 2 &&
            snapshot.meta.sinergiasClave &&
            snapshot.meta.sinergiasClave.length > 0 && (
              <section className="ir-card ir-stack-4">
                <div>
                  <span className="ir-eyebrow">
                    Aplicado a tu colección · Nivel 2
                  </span>
                  <h2 className="ir-display-md">
                    Combinaciones que aciertan (y alertas que evitar)
                  </h2>
                </div>
                <div className="ir-versus-grid">
                  {snapshot.meta.sinergiasClave.map((syn) => {
                    const badgeMeta =
                      syn.tipo === 'alerta'
                        ? { label: 'Alerta', cls: 'ir-badge-warn' }
                        : syn.tipo === 'exploracion'
                          ? { label: 'Explorar', cls: 'ir-badge-gold' }
                          : { label: 'Acierto', cls: 'ir-badge-owned' };
                    return (
                      <article
                        key={syn.combinacion}
                        style={{
                          padding: '14px 16px',
                          borderRadius: '14px',
                          background: 'var(--input-bg)',
                          border: '1px solid var(--rule)',
                        }}
                        className="ir-stack-2"
                      >
                        <div className="ir-row-between" style={{ gap: '8px' }}>
                          <strong style={{ fontSize: '14.5px', color: 'var(--ink)' }}>
                            {syn.combinacion}
                          </strong>
                          <span
                            className={`ir-badge ${badgeMeta.cls}`}
                            style={{ fontSize: '11.5px', padding: '2px 8px' }}
                          >
                            {badgeMeta.label}
                          </span>
                        </div>
                        <p className="ir-meta" style={{ fontSize: '13.5px' }}>
                          {syn.interpretacion}
                        </p>
                        {syn.referencias.length > 0 && (
                          <p className="ir-meta" style={{ fontSize: '12px' }}>
                            Ref.: {syn.referencias.join(' · ')}
                          </p>
                        )}
                      </article>
                    );
                  })}
                </div>
              </section>
            )}

          {/* Reto interactivo de nariz del nivel activo */}
          <section className="ir-plinth ir-stack-4" aria-label="Reto del nivel">
            <div className="ir-row-between">
              <div>
                <span className="ir-eyebrow">
                  <Sparkle size={15} weight="duotone" /> Entrena tu criterio ·
                  Nivel {activeLevel}
                </span>
                <h2 className="ir-display-md">Reto rápido de comprensión</h2>
              </div>
              <span className="ir-meta tabular" style={{ fontSize: '13px' }}>
                {
                  levelQuiz.filter((q) => progress.solvedQuiz.includes(q.id))
                    .length
                }
                /{levelQuiz.length} acertados
              </span>
            </div>

            <div className="ir-stack-4">
              {levelQuiz.map((q) => {
                const chosen = quizAnswers[q.id];
                const alreadySolved = progress.solvedQuiz.includes(q.id);
                const answered = typeof chosen === 'number';
                const isCorrect = answered && chosen === q.respuestaCorrecta;

                return (
                  <article
                    key={q.id}
                    className="ir-stack-3"
                    style={{
                      padding: '16px',
                      borderRadius: '14px',
                      background: 'var(--raised)',
                      border: '1px solid var(--rule)',
                    }}
                  >
                    <div className="ir-row-between" style={{ gap: '8px' }}>
                      <p style={{ fontWeight: 600, fontSize: '15px' }}>
                        {q.pregunta}
                      </p>
                      {alreadySolved && (
                        <span
                          className="ir-badge ir-badge-owned"
                          style={{ fontSize: '11.5px', padding: '2px 8px' }}
                        >
                          Superado ✓
                        </span>
                      )}
                    </div>

                    <div className="ir-stack-2">
                      {q.opciones.map((opt, idx) => {
                        const isThisChosen = chosen === idx;
                        const highlightRight =
                          answered && idx === q.respuestaCorrecta;
                        const highlightWrong =
                          isThisChosen && idx !== q.respuestaCorrecta;

                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() =>
                              handleQuizChoice(q.id, idx, q.respuestaCorrecta)
                            }
                            style={{
                              textAlign: 'left',
                              padding: '11px 14px',
                              borderRadius: '12px',
                              cursor: 'pointer',
                              fontSize: '14px',
                              color: 'var(--ink)',
                              background: highlightRight
                                ? 'var(--btn-botanical-bg)'
                                : highlightWrong
                                  ? 'var(--danger-bg)'
                                  : 'var(--input-bg)',
                              border: `1px solid ${
                                highlightRight
                                  ? 'var(--electric-1)'
                                  : highlightWrong
                                    ? 'var(--danger)'
                                    : 'var(--rule)'
                              }`,
                            }}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>

                    {answered && (
                      <div
                        className={`ir-alert ${isCorrect ? 'ir-alert-success' : 'ir-alert-warn'}`}
                        style={{ padding: '10px 14px', fontSize: '13.5px' }}
                      >
                        <strong>
                          {isCorrect ? '¡Exacto! ' : 'Buen intento: '}
                        </strong>
                        {q.explicacion}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* ====================================================================
          PESTAÑA 2 · GLOSARIO POR NIVELES (12 INGREDIENTES Y ACORDES)
         ==================================================================== */}
      {activeTab === 'glosario' && (
        <section className="ir-stack-4 ir-animate-in" aria-label="Glosario olfativo">
          <div className="ir-card ir-stack-3" style={{ padding: '16px' }}>
            <div className="ir-row-between" style={{ gap: '10px' }}>
              <div
                className="ir-scroll-strip"
                role="group"
                aria-label="Filtrar glosario por nivel"
                style={{ gap: '6px' }}
              >
                {(
                  [
                    ['todos', `Todos (${ATLAS_GLOSSARY.length})`],
                    [1, 'Nivel 1 · Base'],
                    [2, 'Nivel 2 · Contraste'],
                    [3, 'Nivel 3 · Estructura'],
                  ] as const
                ).map(([lvl, label]) => (
                  <button
                    key={String(lvl)}
                    type="button"
                    className="ir-chip"
                    style={{ minHeight: '36px', fontSize: '13px' }}
                    aria-pressed={glossaryLevel === lvl}
                    onClick={() => setGlossaryLevel(lvl)}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div
                style={{
                  position: 'relative',
                  flex: '1 1 220px',
                  maxWidth: '300px',
                }}
              >
                <span className="ir-search-icon" aria-hidden="true">
                  <MagnifyingGlass size={16} />
                </span>
                <input
                  type="search"
                  className="ir-search-input"
                  style={{ minHeight: '38px', fontSize: '13.5px' }}
                  placeholder="Buscar nota (iris, té, vetiver...)"
                  aria-label="Buscar en glosario olfativo"
                  value={glossaryQuery}
                  onChange={(e) => setGlossaryQuery(e.target.value)}
                />
                {glossaryQuery && (
                  <button
                    type="button"
                    className="ir-search-clear"
                    aria-label="Limpiar búsqueda"
                    onClick={() => setGlossaryQuery('')}
                  >
                    <X size={15} />
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="ir-grid-2">
            {filteredGlossary.map((entry) => {
              const linked = findAtlasLinkedFragrances(
                entry,
                summaries.filter((s) => !s.fragrance.esSugerenciaAsistente)
              ).slice(0, 4);

              return (
                <article key={entry.id} className="ir-card ir-stack-3">
                  <div className="ir-row-between" style={{ gap: '8px' }}>
                    <span className={`ir-level-pill ir-level-${entry.nivel}`}>
                      Nivel {entry.nivel}
                    </span>
                    <span className="ir-meta" style={{ fontSize: '12.5px' }}>
                      {entry.familia}
                    </span>
                  </div>

                  <h2 className="ir-display-md">{entry.nombre}</h2>

                  <p style={{ fontSize: '14.5px', color: 'var(--ink)' }}>
                    {entry.comoReconocerlo}
                  </p>

                  <div
                    className="ir-stack-2"
                    style={{
                      padding: '10px 12px',
                      borderRadius: '12px',
                      background: 'var(--input-bg)',
                      border: '1px solid var(--rule)',
                      fontSize: '13px',
                    }}
                  >
                    <p className="ir-meta">
                      <strong style={{ color: 'var(--ink)' }}>
                        Se confunde con:
                      </strong>{' '}
                      {entry.seConfundeCon}
                    </p>
                    <p className="ir-meta">
                      <strong style={{ color: 'var(--accent)' }}>
                        Ejercicio:
                      </strong>{' '}
                      {entry.ejercicioContraste}
                    </p>
                  </div>

                  {linked.length > 0 && (
                    <div className="ir-row" style={{ gap: '6px' }}>
                      {linked.map((ev) => (
                        <Link
                          key={ev.fragrance.id}
                          href={`/ficha/${encodeURIComponent(ev.fragrance.id)}`}
                          prefetch={false}
                          className="ir-badge ir-badge-tested"
                          style={{ fontSize: '12px', padding: '3px 9px' }}
                        >
                          {ev.fragrance.nombre} →
                        </Link>
                      ))}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* ====================================================================
          PESTAÑA 3 · MAPA SENSORIAL 2D LIMPIO
         ==================================================================== */}
      {activeTab === 'mapa' && (
        <section
          className="ir-card ir-stack-4 ir-animate-in"
          aria-labelledby="mapa-heading"
        >
          <div className="ir-row-between">
            <div>
              <span className="ir-eyebrow">
                <Compass size={16} weight="duotone" /> Mapa de 2 ejes
              </span>
              <h2 id="mapa-heading" className="ir-display-md">
                {xInfo.titulo} frente a {yInfo.titulo}
              </h2>
            </div>

            <div
              className="ir-scroll-strip"
              role="group"
              aria-label="Filtro del mapa"
              style={{ gap: '6px' }}
            >
              {(
                [
                  ['poseidos', 'Mis perfumes'],
                  ['probados', 'Probados'],
                  ['deseos', 'Próximos'],
                  ['todos', 'Todos'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className="ir-chip"
                  style={{ minHeight: '36px', fontSize: '13px' }}
                  aria-pressed={scope === id}
                  onClick={() => updateAtlasUrl(axisX, axisY, id)}
                >
                  {label}
                </button>
              ))}
              <button
                type="button"
                className="ir-chip"
                style={{ minHeight: '36px', fontSize: '13px' }}
                aria-pressed={includeCandidates}
                onClick={() => setIncludeCandidates(!includeCandidates)}
              >
                + Históricos
              </button>
            </div>
          </div>

          {/* Atajos de ejes + selectores */}
          <div className="ir-row-between" style={{ gap: '10px' }}>
            <div className="ir-scroll-strip" style={{ gap: '6px' }}>
              {AXIS_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  className="ir-chip"
                  style={{ minHeight: '34px', fontSize: '12.5px' }}
                  aria-pressed={axisX === preset.x && axisY === preset.y}
                  onClick={() => updateAtlasUrl(preset.x, preset.y, scope)}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div className="ir-row" style={{ gap: '8px' }}>
              <label htmlFor="select-axis-x" className="sr-only">
                Eje horizontal
              </label>
              <select
                id="select-axis-x"
                className="ir-select"
                style={{ width: 'auto', minHeight: '36px', fontSize: '13px' }}
                value={axisX}
                onChange={(e) =>
                  updateAtlasUrl(e.target.value as EjeSensorial, axisY, scope)
                }
              >
                {VALID_AXES.map((ax) => (
                  <option key={ax} value={ax}>
                    X: {SENSORY_AXES_LABELS[ax].titulo}
                  </option>
                ))}
              </select>

              <label htmlFor="select-axis-y" className="sr-only">
                Eje vertical
              </label>
              <select
                id="select-axis-y"
                className="ir-select"
                style={{ width: 'auto', minHeight: '36px', fontSize: '13px' }}
                value={axisY}
                onChange={(e) =>
                  updateAtlasUrl(axisX, e.target.value as EjeSensorial, scope)
                }
              >
                {VALID_AXES.filter((ax) => ax !== axisX).map((ax) => (
                  <option key={ax} value={ax}>
                    Y: {SENSORY_AXES_LABELS[ax].titulo}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {plotted.length > 0 ? (
            <div className="ir-stack-4">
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
                  ↑ {yInfo.titulo}: {yInfo.alto}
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
                  ↓ {yInfo.bajo}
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
                  {xInfo.bajo}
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
                  {xInfo.alto} →
                </span>

                {clusters.map((cluster) => {
                  const pctX =
                    14 + ((Math.max(1, Math.min(5, cluster.x)) - 1) / 4) * 72;
                  const pctY =
                    78 - ((Math.max(1, Math.min(5, cluster.y)) - 1) / 4) * 58;
                  const compactDotMode = clusters.length > 9;
                  const isSelected = selectedClusterKey === cluster.key;
                  const hasOwned = cluster.items.some((it) => it.isOwnedByMe);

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
                          transform: `translate(-50%, -50%) scale(${isSelected ? 1.2 : 1})`,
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
                            : '0 4px 10px rgba(0, 0, 0, 0.16)',
                          fontWeight: 700,
                          fontSize: '11px',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer',
                          zIndex: isSelected ? 10 : 2,
                          transition: 'transform 150ms ease',
                        }}
                        title={cluster.items
                          .map((i) => i.fragrance.nombre)
                          .join(', ')}
                        aria-expanded={isSelected}
                      >
                        {cluster.items.length > 1 ? cluster.items.length : ''}
                      </button>
                    );
                  }

                  const item = cluster.items[0]!;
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
                        background: item.isOwnedByMe
                          ? 'var(--btn-botanical-bg)'
                          : 'var(--raised-strong)',
                        border: `1.5px solid ${item.isOwnedByMe ? 'var(--electric-1)' : 'var(--electric-2)'}`,
                        fontSize: '11px',
                        fontWeight: 600,
                        maxWidth: '132px',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        color: 'var(--ink)',
                      }}
                    >
                      {item.fragrance.nombre}
                    </Link>
                  );
                })}
              </div>

              <div className="ir-row-between ir-meta" style={{ fontSize: '12.5px' }}>
                <span>
                  Verde = En mi colección · Azul = Probado/próximo. Toca un
                  punto para abrir su ficha.
                </span>
                <span className="tabular">
                  En mapa: <strong>{plotted.length}</strong>
                  {pending.length > 0 ? ` · Sin ficha: ${pending.length}` : ''}
                </span>
              </div>

              {selectedClusterKey && (
                <div
                  className="ir-stack-2"
                  style={{
                    padding: '14px',
                    borderRadius: '14px',
                    background: 'var(--input-bg)',
                    border: '1px solid var(--botanical-border)',
                  }}
                >
                  <span className="ir-label">Perfumes en esta zona:</span>
                  <div className="ir-row" style={{ gap: '8px' }}>
                    {clusters
                      .find((c) => c.key === selectedClusterKey)
                      ?.items.map((it) => (
                        <Link
                          key={it.fragrance.id}
                          href={`/ficha/${encodeURIComponent(it.fragrance.id)}?from=${returnFromParam}`}
                          prefetch={false}
                          className="ir-btn ir-btn-secondary"
                          style={{
                            minHeight: '36px',
                            fontSize: '13px',
                            padding: '5px 12px',
                          }}
                        >
                          {it.fragrance.nombre} →
                        </Link>
                      ))}
                  </div>
                </div>
              )}

              <details className="ir-disclosure">
                <summary>
                  <span>Tabla completa de coordenadas ({plotted.length})</span>
                  <CaretDown size={16} weight="bold" />
                </summary>
                <div
                  className="ir-disclosure-body"
                  style={{ padding: 0, maxHeight: '320px', overflowY: 'auto' }}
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
              </details>
            </div>
          ) : (
            <p className="ir-meta">
              No hay fragancias con coordenadas en este filtro.
            </p>
          )}
        </section>
      )}

      {/* ====================================================================
          PESTAÑA 4 · LABORATORIO PROPIO (CONCEPTOS + MATERIAS PRIMAS)
         ==================================================================== */}
      {activeTab === 'laboratorio' && hasLabContent && (
        <div className="ir-stack-6 ir-animate-in">
          {snapshot.meta.conceptosOriginales &&
            snapshot.meta.conceptosOriginales.length > 0 && (
              <section className="ir-card ir-stack-4">
                <div>
                  <span className="ir-eyebrow">
                    Composiciones propias · Nivel 3
                  </span>
                  <h2 className="ir-display-md">
                    Tres direcciones originales de IsReal Parfum
                  </h2>
                </div>
                <div className="ir-versus-grid">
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
                        <span
                          className="ir-eyebrow"
                          style={{ fontSize: '11.5px' }}
                        >
                          {concept.territorio}
                        </span>
                        <h3
                          className="font-display"
                          style={{ fontSize: '23px' }}
                        >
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

          {snapshot.meta.materiasLaboratorio &&
            snapshot.meta.materiasLaboratorio.length > 0 && (() => {
              const filteredMaterials =
                snapshot.meta.materiasLaboratorio.filter(
                  (m) =>
                    materialFilter === 'Todas' || m.prioridad === materialFilter
                );
              return (
                <section className="ir-card ir-stack-4">
                  <div className="ir-row-between">
                    <div>
                      <span className="ir-eyebrow">Paleta de estudio</span>
                      <h2 className="ir-display-md tabular">
                        Materias primas prioritarias ({filteredMaterials.length})
                      </h2>
                    </div>
                    <div
                      className="ir-scroll-strip"
                      style={{ gap: '6px' }}
                      role="group"
                      aria-label="Filtrar materias primas por prioridad"
                    >
                      {(
                        [
                          'Todas',
                          'Muy alta',
                          'Alta',
                          'Media-alta',
                          'Experimental',
                        ] as const
                      ).map((prio) => (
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
                      ))}
                    </div>
                  </div>

                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns:
                        'repeat(auto-fill, minmax(225px, 1fr))',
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
                        <p
                          style={{
                            fontSize: '13.5px',
                            color: 'var(--secondary)',
                          }}
                        >
                          {mat.objetivo}
                        </p>
                      </article>
                    ))}
                  </div>
                </section>
              );
            })()}
        </div>
      )}
    </div>
  );
}
