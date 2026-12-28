'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import demoFixture from '../../fixtures/demo.json';
import demoExploracionFixture from '../../fixtures/demo-exploracion.json';
import {
  applyValidatedImportToSnapshot,
  validateProfileJsonString,
} from '../domain/importer';
import {
  buildFragranceSummaries,
  type FragranceDerivedSummary,
} from '../domain/search';
import type {
  Bottle,
  ClimaPrueba,
  DescriptorVinculado,
  EjeSensorial,
  EstadoFrasco,
  EtapaObservacion,
  Fragrance,
  ImportFieldConflict,
  ImportReport,
  IntencionDeseo,
  LabSnapshot,
  MatizMicro,
  NivelEstela,
  NivelProyeccion,
  Observation,
  PrioridadDeseo,
  PropiedadEstado,
  SoportePrueba,
  StoreMode,
  Trial,
  TrialDraft,
  Wish,
} from '../domain/types';
import {
  clearStoreData,
  createEmptySnapshot,
  deleteDraftEntry,
  isSimulatedStorageFailure,
  loadSnapshot,
  parseAndValidateBackupJson,
  saveDraftEntry,
  saveSnapshotTransactional,
  setSimulatedStorageFailure,
} from '../storage/indexeddb';

const MODE_STORAGE_KEY = 'isreal_parfum_active_mode_v1';

export interface SaveTrialInput {
  fraganciaId?: string | null;
  nuevaFragancia?: {
    nombre: string;
    marca?: string;
    version?: string;
  } | null;
  ensayoId?: string | null;
  soporte: SoportePrueba;
  etapa: EtapaObservacion;
  instante: string;
  frase: string;
  clima: ClimaPrueba | null;
  aireAcondicionado: boolean | null;
  ocasion: string | null;
  gusto: number | null;
  estela: NivelEstela | null;
  proyeccion: NivelProyeccion | null;
  ultimaDeteccionHoras: number | null;
  cerrarEnsayo?: boolean;
}

interface LabContextValue {
  hydrated: boolean;
  mode: StoreMode;
  snapshot: LabSnapshot;
  summaries: FragranceDerivedSummary[];
  activeOpenSummary: FragranceDerivedSummary | null;
  lastError: string | null;
  clearError: () => void;
  simulatedFailure: boolean;
  toggleSimulatedFailure: (enabled: boolean) => void;
  switchMode: (nextMode: StoreMode) => Promise<void>;
  activateDemoMode: (variant?: 'minimal' | 'exploracion') => Promise<void>;
  importProfileJson: (rawJson: string) => Promise<ImportReport>;
  resolveImportConflict: (
    conflict: ImportFieldConflict,
    choice: 'keep_manual' | 'accept_incoming'
  ) => Promise<void>;
  recordTrialObservation: (
    input: SaveTrialInput
  ) => Promise<{ fraganciaId: string; ensayoId: string; observacionId: string }>;
  updateObservation: (
    observacionId: string,
    patch: Partial<
      Pick<
        Observation,
        | 'frase'
        | 'instante'
        | 'etapa'
        | 'gusto'
        | 'estela'
        | 'proyeccion'
        | 'ultimaDeteccionHoras'
      >
    >
  ) => Promise<void>;
  setTrialStatus: (ensayoId: string, estado: 'abierto' | 'cerrado') => Promise<void>;
  updateFragranceDetails: (
    fraganciaId: string,
    patch: {
      nombre?: string;
      marca?: string | null;
      version?: string | null;
      concentracion?: string | null;
      propiedad?: PropiedadEstado;
      compraPorConfirmar?: boolean;
      requiereRevisionNombre?: boolean;
      requiereRevisionEstado?: boolean;
      descartado?: boolean;
      ejesSensoriales?: Partial<Record<EjeSensorial, number>>;
      maticesMicro?: Partial<Record<MatizMicro, number>>;
      descriptores?: DescriptorVinculado[];
    }
  ) => Promise<void>;
  upsertBottle: (
    fraganciaId: string,
    input: {
      bottleId?: string;
      formato: string | null;
      cantidadMl: number | null;
      estado: EstadoFrasco;
      fechaAdquisicionTexto?: string | null;
    }
  ) => Promise<void>;
  upsertWish: (
    fraganciaId: string,
    input: {
      intencion: IntencionDeseo;
      prioridad: PrioridadDeseo;
      varianteSolicitada: string | null;
      compartirEnRegalos: boolean;
      confirmadoParaRegalo: boolean;
      comentarioPublicoInvitado: string;
      enlaceHttpsOpcional: string | null;
    }
  ) => Promise<void>;
  markWishPurchased: (
    wishId: string,
    withdrawFromPublicGifts: boolean
  ) => Promise<void>;
  removeWish: (wishId: string) => Promise<void>;
  saveDraft: (draft: TrialDraft) => Promise<void>;
  discardDraft: (key: string) => Promise<void>;
  restoreBackupJson: (rawJson: string) => Promise<void>;
  wipeCurrentStore: () => Promise<void>;
}

const LabContext = createContext<LabContextValue | null>(null);

export function getLocalDateTimeValue(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function LabProvider({ children }: { children: React.ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [mode, setMode] = useState<StoreMode>('personal');
  const [snapshot, setSnapshot] = useState<LabSnapshot>(() =>
    createEmptySnapshot('personal')
  );
  const [lastError, setLastError] = useState<string | null>(null);
  const [simulatedFailure, setSimulatedFailureState] = useState(false);

  const loadAndSyncPersonalStore = useCallback(async (): Promise<{
    snapshot: LabSnapshot;
    syncedFromLocalFile: boolean;
  }> => {
    let loadedPersonal = await loadSnapshot('personal');
    let syncedFromLocalFile = false;
    try {
      const resp = await fetch('/api/local-profile', {
        cache: 'no-store',
      });
      if (resp.ok) {
        const data = (await resp.json()) as {
          available?: boolean;
          rawJson?: string | null;
        };
        if (data.available && data.rawJson) {
          const payload = validateProfileJsonString(data.rawJson);
          const { nextSnapshot } = applyValidatedImportToSnapshot(
            loadedPersonal,
            payload,
            'perfil_olfativo_json'
          );
          await saveSnapshotTransactional('personal', nextSnapshot);
          loadedPersonal = nextSnapshot;
          syncedFromLocalFile = true;
        }
      }
    } catch {
      // Si el endpoint local no está disponible, conservamos lo almacenado en IndexedDB
    }
    return { snapshot: loadedPersonal, syncedFromLocalFile };
  }, []);

  useEffect(() => {
    let active = true;
    const init = async () => {
      try {
        const params =
          typeof window !== 'undefined'
            ? new URLSearchParams(window.location.search)
            : null;
        const forceDemo = params?.get('modo') === 'demo';

        if (params?.get('qa_storage_fail') === '1') {
          setSimulatedStorageFailure(true);
          setSimulatedFailureState(true);
        }

        // Modo demo SOLO si se solicita explícitamente en la URL (?modo=demo)
        if (forceDemo) {
          const payload = validateProfileJsonString(
            JSON.stringify(demoExploracionFixture)
          );
          const empty = createEmptySnapshot('demo');
          const { nextSnapshot } = applyValidatedImportToSnapshot(
            empty,
            payload,
            'demo'
          );
          await saveSnapshotTransactional('demo', nextSnapshot);
          if (!active) return;
          setMode('demo');
          setSnapshot(nextSnapshot);
          return;
        }

        // Siempre priorizar y sincronizar el perfil real local del propietario
        const { snapshot: syncedPersonal, syncedFromLocalFile } =
          await loadAndSyncPersonalStore();
        if (!active) return;

        if (syncedFromLocalFile || syncedPersonal.fragrances.length > 0) {
          if (typeof window !== 'undefined') {
            window.localStorage.setItem(MODE_STORAGE_KEY, 'personal');
          }
          setMode('personal');
          setSnapshot(syncedPersonal);
          return;
        }

        // Si no existe carpeta privada local (ej. despliegue remoto sin private/), respetar modo guardado
        let fallbackMode: StoreMode = 'personal';
        if (typeof window !== 'undefined') {
          const saved = window.localStorage.getItem(MODE_STORAGE_KEY);
          if (saved === 'demo') fallbackMode = 'demo';
        }
        const loaded =
          fallbackMode === 'personal'
            ? syncedPersonal
            : await loadSnapshot('demo');
        if (!active) return;
        setMode(fallbackMode);
        setSnapshot(loaded);
      } catch (err) {
        if (!active) return;
        setLastError(
          err instanceof Error
            ? err.message
            : 'No se pudo inicializar el almacenamiento local.'
        );
      } finally {
        if (active) setHydrated(true);
      }
    };
    void init();
    return () => {
      active = false;
    };
  }, [loadAndSyncPersonalStore]);

  const toggleSimulatedFailure = useCallback((enabled: boolean) => {
    setSimulatedStorageFailure(enabled);
    setSimulatedFailureState(isSimulatedStorageFailure());
  }, []);

  const clearError = useCallback(() => setLastError(null), []);

  const persistSnapshot = useCallback(
    async (
      targetMode: StoreMode,
      next: LabSnapshot,
      options?: { createPreImportBackup?: boolean }
    ) => {
      try {
        await saveSnapshotTransactional(targetMode, next, options);
        setSnapshot(next);
        setLastError(null);
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Error al guardar en el navegador.';
        setLastError(msg);
        throw err;
      }
    },
    []
  );

  const switchMode = useCallback(
    async (nextMode: StoreMode) => {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(MODE_STORAGE_KEY, nextMode);
      }
      if (nextMode === 'personal') {
        const { snapshot: synced } = await loadAndSyncPersonalStore();
        setMode('personal');
        setSnapshot(synced);
        setLastError(null);
        return;
      }
      const loaded = await loadSnapshot(nextMode);
      setMode(nextMode);
      setSnapshot(loaded);
      setLastError(null);
    },
    [loadAndSyncPersonalStore]
  );

  const activateDemoMode = useCallback(
    async (variant: 'minimal' | 'exploracion' = 'minimal') => {
      const targetMode: StoreMode = 'demo';
      const rawJson = JSON.stringify(
        variant === 'exploracion' ? demoExploracionFixture : demoFixture
      );
      const payload = validateProfileJsonString(rawJson);
      const empty = createEmptySnapshot(targetMode);
      const { nextSnapshot } = applyValidatedImportToSnapshot(
        empty,
        payload,
        'demo'
      );

      if (variant === 'exploracion') {
        const longFrag = nextSnapshot.fragrances.find(
          (f) => f.externalId === 'demo-3'
        );
        const herbario = nextSnapshot.fragrances.find(
          (f) => f.externalId === 'demo-1'
        );
        const higuera = nextSnapshot.fragrances.find(
          (f) => f.externalId === 'demo-4'
        );
        const teBosque = nextSnapshot.fragrances.find(
          (f) => f.externalId === 'demo-2'
        );

        if (herbario) {
          herbario.ejesSensoriales = { frescor: 5, dulzor: 1, maderas: 3 };
        }
        if (higuera) {
          higuera.ejesSensoriales = { frescor: 4, dulzor: 2, maderas: 3 };
        }
        if (longFrag) {
          longFrag.ejesSensoriales = {
            frescor: 2,
            dulzor: 1,
            maderas: 5,
            resinas: 4,
          };
          const trialId = 'demo_ensayo_abierto_1';
          nextSnapshot.trials.push({
            id: trialId,
            fraganciaId: longFrag.id,
            fechaInicio: '2026-12-27T15:10',
            zonaHoraria: 'America/Santiago',
            soporte: 'piel',
            clima: 'templado',
            aireAcondicionado: false,
            ocasion: 'Tarde de estudio en escritorio',
            estado: 'abierto',
            createdAt: '2026-12-27T15:10:00.000Z',
            updatedAt: '2026-12-27T16:40:00.000Z',
          });
          nextSnapshot.observations.push(
            {
              id: 'demo_obs_1',
              ensayoId: trialId,
              fraganciaId: longFrag.id,
              instante: '2026-12-27T15:10',
              orden: 1,
              etapa: 'salida',
              frase:
                'Agujas de ciprés húmedo y cardamomo frío, vertical y resinoso desde el primer minuto en muñeca.',
              gusto: 5,
              estela: 'moderada',
              proyeccion: 'media',
              ultimaDeteccionHoras: null,
              createdAt: '2026-12-27T15:10:00.000Z',
              updatedAt: '2026-12-27T15:10:00.000Z',
            },
            {
              id: 'demo_obs_2',
              ensayoId: trialId,
              fraganciaId: longFrag.id,
              instante: '2026-12-27T16:40',
              orden: 2,
              etapa: 'evolucion',
              frase:
                'Baja el filo verde y asoma un incienso mineral limpio sobre madera seca; falta comprobar el secado nocturno.',
              gusto: 5,
              estela: 'moderada',
              proyeccion: 'corta',
              ultimaDeteccionHoras: 1.5,
              createdAt: '2026-12-27T16:40:00.000Z',
              updatedAt: '2026-12-27T16:40:00.000Z',
            }
          );
        }

        if (teBosque) {
          nextSnapshot.wishes.push({
            id: 'demo_wish_1',
            fraganciaId: teBosque.id,
            intencion: 'recibir_regalo',
            prioridad: 'alta',
            varianteSolicitada: 'Eau de Toilette Concentrée · 50 ml',
            estado: 'activo',
            compartirEnRegalos: true,
            confirmadoParaRegalo: true,
            comentarioPublicoInvitado:
              'Perfil botánico de té negro y bosque; formato de 50 ml ideal.',
            enlaceHttpsOpcional: null,
            createdAt: '2026-12-27T12:00:00.000Z',
            updatedAt: '2026-12-27T12:00:00.000Z',
          });
        }
      }

      await saveSnapshotTransactional(targetMode, nextSnapshot);
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(MODE_STORAGE_KEY, targetMode);
      }
      setMode(targetMode);
      setSnapshot(nextSnapshot);
      setLastError(null);
    },
    []
  );

  const importProfileJson = useCallback(
    async (rawJson: string): Promise<ImportReport> => {
      try {
        const payload = validateProfileJsonString(rawJson);
        const current = await loadSnapshot(mode);
        const sourceName =
          mode === 'demo' ? 'demo' : 'perfil_olfativo_json';
        const { nextSnapshot, report } = applyValidatedImportToSnapshot(
          current,
          payload,
          sourceName
        );
        await persistSnapshot(mode, nextSnapshot, {
          createPreImportBackup: true,
        });
        return report;
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : 'No se pudo importar el archivo JSON.';
        setLastError(msg);
        throw err;
      }
    },
    [mode, persistSnapshot]
  );

  const resolveImportConflict = useCallback(
    async (
      conflict: ImportFieldConflict,
      choice: 'keep_manual' | 'accept_incoming'
    ) => {
      if (choice === 'keep_manual') return;
      const nowIso = new Date().toISOString();
      const nextFragrances = snapshot.fragrances.map((f) => {
        if (f.id !== conflict.fraganciaId) return f;
        const nextEdited = f.camposEditadosManualmente.filter(
          (c) => c !== conflict.campo
        );
        const updated: Fragrance = {
          ...f,
          camposEditadosManualmente: nextEdited,
          updatedAt: nowIso,
        };
        if (conflict.campo === 'nombre' && conflict.valorArchivoEntrante) {
          updated.nombre = conflict.valorArchivoEntrante;
        } else if (conflict.campo === 'experienciaOriginal') {
          updated.experienciaOriginal = conflict.valorArchivoEntrante;
        } else if (conflict.campo === 'notasOriginales') {
          updated.notasOriginales = conflict.valorArchivoEntrante;
        }
        return updated;
      });
      await persistSnapshot(mode, { ...snapshot, fragrances: nextFragrances });
    },
    [mode, persistSnapshot, snapshot]
  );

  const recordTrialObservation = useCallback(
    async (input: SaveTrialInput) => {
      const nowIso = new Date().toISOString();
      const trimmedPhrase = input.frase.trim();
      if (!trimmedPhrase) {
        throw new Error('Escribe al menos una frase con tu impresión.');
      }

      const nextFragrances = [...snapshot.fragrances];
      let targetFragranceId = input.fraganciaId ?? null;

      if (!targetFragranceId) {
        const newName = input.nuevaFragancia?.nombre.trim() ?? '';
        if (!newName) {
          throw new Error('Indica el nombre de la fragancia para registrar la prueba.');
        }
        targetFragranceId = `frag_manual_${Date.now()}`;
        const createdFrag: Fragrance = {
          id: targetFragranceId,
          externalSource: 'manual',
          externalId: null,
          marca: input.nuevaFragancia?.marca?.trim() || null,
          nombre: newName,
          version: input.nuevaFragancia?.version?.trim() || null,
          concentracion: null,
          procedencia: 'Registro manual en laboratorio',
          aliases: [],
          estadoOrigen: 'probado_no_compra_confirmada',
          estadoOrigenRaw: 'probado_no_compra_confirmada',
          // Una prueba nunca equivale a una compra (docs/PRODUCTO.md)
          propiedad: 'desconocida',
          afinidadOrigen: null,
          prioridadOrigen: null,
          experienciaOriginal: null,
          notasOriginales: null,
          confianzaOrigen: null,
          fechaReferenciaOriginal: null,
          requiereRevisionNombre: false,
          requiereRevisionEstado: false,
          compraPorConfirmar: false,
          esSugerenciaAsistente: false,
          descartado: false,
          camposEditadosManualmente: ['nombre'],
          ejesSensoriales: {},
          descriptores: [],
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        nextFragrances.push(createdFrag);
      } else {
        const idx = nextFragrances.findIndex((f) => f.id === targetFragranceId);
        if (idx >= 0 && nextFragrances[idx]) {
          nextFragrances[idx] = {
            ...nextFragrances[idx]!,
            updatedAt: nowIso,
          };
        }
      }

      const nextTrials = [...snapshot.trials];
      const nextObservations = [...snapshot.observations];
      let targetTrialId = input.ensayoId ?? null;

      if (targetTrialId) {
        const tIdx = nextTrials.findIndex((t) => t.id === targetTrialId);
        if (tIdx >= 0 && nextTrials[tIdx]) {
          const existingTrial = nextTrials[tIdx]!;
          const autoClose =
            input.cerrarEnsayo ?? input.etapa === 'secado';
          nextTrials[tIdx] = {
            ...existingTrial,
            estado: autoClose ? 'cerrado' : existingTrial.estado,
            updatedAt: nowIso,
          };
        } else {
          targetTrialId = null;
        }
      }

      if (!targetTrialId) {
        targetTrialId = `ensayo_${Date.now()}`;
        const tz =
          typeof Intl !== 'undefined'
            ? Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
            : 'UTC';
        const createdTrial: Trial = {
          id: targetTrialId,
          fraganciaId: targetFragranceId,
          fechaInicio: input.instante,
          zonaHoraria: tz,
          soporte: input.soporte,
          clima: input.clima,
          aireAcondicionado: input.aireAcondicionado,
          ocasion: input.ocasion?.trim() || null,
          estado:
            input.cerrarEnsayo || input.etapa === 'secado'
              ? 'cerrado'
              : 'abierto',
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        nextTrials.push(createdTrial);
      }

      const siblingCount = nextObservations.filter(
        (o) => o.ensayoId === targetTrialId
      ).length;
      const observacionId = `obs_${Date.now()}`;
      const createdObs: Observation = {
        id: observacionId,
        ensayoId: targetTrialId,
        fraganciaId: targetFragranceId,
        instante: input.instante,
        orden: siblingCount + 1,
        etapa: input.etapa,
        frase: trimmedPhrase,
        gusto: input.gusto,
        estela: input.estela,
        proyeccion: input.proyeccion,
        ultimaDeteccionHoras: input.ultimaDeteccionHoras,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      nextObservations.push(createdObs);

      const draftKeyToClear = input.fraganciaId ?? '__nueva__';
      const nextDrafts = snapshot.drafts.filter(
        (d) => d.key !== draftKeyToClear && d.key !== targetFragranceId
      );

      const nextSnap: LabSnapshot = {
        ...snapshot,
        fragrances: nextFragrances,
        trials: nextTrials,
        observations: nextObservations,
        drafts: nextDrafts,
      };

      await persistSnapshot(mode, nextSnap);
      return {
        fraganciaId: targetFragranceId,
        ensayoId: targetTrialId,
        observacionId,
      };
    },
    [mode, persistSnapshot, snapshot]
  );

  const updateObservation = useCallback(
    async (
      observacionId: string,
      patch: Partial<
        Pick<
          Observation,
          | 'frase'
          | 'instante'
          | 'etapa'
          | 'gusto'
          | 'estela'
          | 'proyeccion'
          | 'ultimaDeteccionHoras'
        >
      >
    ) => {
      const nowIso = new Date().toISOString();
      const nextObservations = snapshot.observations.map((o) =>
        o.id === observacionId
          ? {
              ...o,
              ...patch,
              frase: patch.frase !== undefined ? patch.frase.trim() : o.frase,
              updatedAt: nowIso,
            }
          : o
      );
      await persistSnapshot(mode, {
        ...snapshot,
        observations: nextObservations,
      });
    },
    [mode, persistSnapshot, snapshot]
  );

  const setTrialStatus = useCallback(
    async (ensayoId: string, estado: 'abierto' | 'cerrado') => {
      const nowIso = new Date().toISOString();
      const nextTrials = snapshot.trials.map((t) =>
        t.id === ensayoId ? { ...t, estado, updatedAt: nowIso } : t
      );
      await persistSnapshot(mode, { ...snapshot, trials: nextTrials });
    },
    [mode, persistSnapshot, snapshot]
  );

  const updateFragranceDetails = useCallback(
    async (
      fraganciaId: string,
      patch: {
        nombre?: string;
        marca?: string | null;
        version?: string | null;
        concentracion?: string | null;
        propiedad?: PropiedadEstado;
        compraPorConfirmar?: boolean;
        requiereRevisionNombre?: boolean;
        requiereRevisionEstado?: boolean;
        descartado?: boolean;
        ejesSensoriales?: Partial<Record<EjeSensorial, number>>;
        maticesMicro?: Partial<Record<MatizMicro, number>>;
        descriptores?: DescriptorVinculado[];
      }
    ) => {
      const nowIso = new Date().toISOString();
      const nextBottles = [...snapshot.bottles];
      const nextFragrances = snapshot.fragrances.map((f) => {
        if (f.id !== fraganciaId) return f;
        const edited = new Set(f.camposEditadosManualmente);
        if (patch.nombre !== undefined && patch.nombre !== f.nombre) {
          edited.add('nombre');
        }
        if (patch.propiedad !== undefined && patch.propiedad !== f.propiedad) {
          edited.add('propiedad');
        }
        return {
          ...f,
          ...patch,
          camposEditadosManualmente: Array.from(edited),
          updatedAt: nowIso,
        };
      });

      // Si confirma propiedad y aún no existe frasco activo, registrar frasco con formato/cantidad desconocidos (null)
      if (patch.propiedad === 'confirmada') {
        const hasActiveBottle = nextBottles.some(
          (b) => b.fraganciaId === fraganciaId && b.estado === 'activo'
        );
        if (!hasActiveBottle) {
          nextBottles.push({
            id: `frasco_${fraganciaId}_${Date.now()}`,
            fraganciaId,
            formato: null,
            cantidadMl: null,
            estado: 'activo',
            fechaAdquisicionTexto: null,
            createdAt: nowIso,
            updatedAt: nowIso,
          });
        }
      }

      await persistSnapshot(mode, {
        ...snapshot,
        fragrances: nextFragrances,
        bottles: nextBottles,
      });
    },
    [mode, persistSnapshot, snapshot]
  );

  const upsertBottle = useCallback(
    async (
      fraganciaId: string,
      input: {
        bottleId?: string;
        formato: string | null;
        cantidadMl: number | null;
        estado: EstadoFrasco;
        fechaAdquisicionTexto?: string | null;
      }
    ) => {
      const nowIso = new Date().toISOString();
      const nextBottles = [...snapshot.bottles];
      const idx = input.bottleId
        ? nextBottles.findIndex((b) => b.id === input.bottleId)
        : nextBottles.findIndex((b) => b.fraganciaId === fraganciaId);

      if (idx >= 0 && nextBottles[idx]) {
        nextBottles[idx] = {
          ...nextBottles[idx]!,
          formato: input.formato,
          cantidadMl: input.cantidadMl,
          estado: input.estado,
          fechaAdquisicionTexto:
            input.fechaAdquisicionTexto ??
            nextBottles[idx]!.fechaAdquisicionTexto,
          updatedAt: nowIso,
        };
      } else {
        const created: Bottle = {
          id: `frasco_${Date.now()}`,
          fraganciaId,
          formato: input.formato,
          cantidadMl: input.cantidadMl,
          estado: input.estado,
          fechaAdquisicionTexto: input.fechaAdquisicionTexto ?? null,
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        nextBottles.push(created);
      }

      await persistSnapshot(mode, { ...snapshot, bottles: nextBottles });
    },
    [mode, persistSnapshot, snapshot]
  );

  const upsertWish = useCallback(
    async (
      fraganciaId: string,
      input: {
        intencion: IntencionDeseo;
        prioridad: PrioridadDeseo;
        varianteSolicitada: string | null;
        compartirEnRegalos: boolean;
        confirmadoParaRegalo: boolean;
        comentarioPublicoInvitado: string;
        enlaceHttpsOpcional: string | null;
      }
    ) => {
      const nowIso = new Date().toISOString();
      const nextWishes = [...snapshot.wishes];
      const existingIdx = nextWishes.findIndex(
        (w) => w.fraganciaId === fraganciaId && w.estado === 'activo'
      );

      if (existingIdx >= 0 && nextWishes[existingIdx]) {
        nextWishes[existingIdx] = {
          ...nextWishes[existingIdx]!,
          intencion: input.intencion,
          prioridad: input.prioridad,
          varianteSolicitada: input.varianteSolicitada,
          compartirEnRegalos: input.compartirEnRegalos,
          confirmadoParaRegalo: input.confirmadoParaRegalo,
          comentarioPublicoInvitado: input.comentarioPublicoInvitado,
          enlaceHttpsOpcional: input.enlaceHttpsOpcional,
          updatedAt: nowIso,
        };
      } else {
        const created: Wish = {
          id: `wish_${Date.now()}`,
          fraganciaId,
          intencion: input.intencion,
          prioridad: input.prioridad,
          varianteSolicitada: input.varianteSolicitada,
          estado: 'activo',
          compartirEnRegalos: input.compartirEnRegalos,
          confirmadoParaRegalo: input.confirmadoParaRegalo,
          comentarioPublicoInvitado: input.comentarioPublicoInvitado,
          enlaceHttpsOpcional: input.enlaceHttpsOpcional,
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        nextWishes.push(created);
      }

      await persistSnapshot(mode, { ...snapshot, wishes: nextWishes });
    },
    [mode, persistSnapshot, snapshot]
  );

  const markWishPurchased = useCallback(
    async (wishId: string, withdrawFromPublicGifts: boolean) => {
      const nowIso = new Date().toISOString();
      let targetFragranceId: string | null = null;
      const nextWishes = snapshot.wishes.map((w) => {
        if (w.id !== wishId) return w;
        targetFragranceId = w.fraganciaId;
        return {
          ...w,
          estado: withdrawFromPublicGifts
            ? ('comprado' as const)
            : ('activo' as const),
          compartirEnRegalos: withdrawFromPublicGifts
            ? false
            : w.compartirEnRegalos,
          confirmadoParaRegalo: withdrawFromPublicGifts
            ? false
            : w.confirmadoParaRegalo,
          updatedAt: nowIso,
        };
      });

      const nextFragrances = snapshot.fragrances.map((f) =>
        f.id === targetFragranceId
          ? {
              ...f,
              propiedad: 'confirmada' as const,
              compraPorConfirmar: false,
              camposEditadosManualmente: Array.from(
                new Set([...f.camposEditadosManualmente, 'propiedad'])
              ),
              updatedAt: nowIso,
            }
          : f
      );

      const nextBottles = [...snapshot.bottles];
      if (
        targetFragranceId &&
        !nextBottles.some(
          (b) => b.fraganciaId === targetFragranceId && b.estado === 'activo'
        )
      ) {
        nextBottles.push({
          id: `frasco_${targetFragranceId}_${Date.now()}`,
          fraganciaId: targetFragranceId,
          formato: null,
          cantidadMl: null,
          estado: 'activo',
          fechaAdquisicionTexto: nowIso.slice(0, 10),
          createdAt: nowIso,
          updatedAt: nowIso,
        });
      }

      await persistSnapshot(mode, {
        ...snapshot,
        fragrances: nextFragrances,
        bottles: nextBottles,
        wishes: nextWishes,
      });
    },
    [mode, persistSnapshot, snapshot]
  );

  const removeWish = useCallback(
    async (wishId: string) => {
      const nextWishes = snapshot.wishes.filter((w) => w.id !== wishId);
      await persistSnapshot(mode, { ...snapshot, wishes: nextWishes });
    },
    [mode, persistSnapshot, snapshot]
  );

  const saveDraft = useCallback(
    async (draft: TrialDraft) => {
      await saveDraftEntry(mode, draft);
      setSnapshot((prev) => {
        const others = prev.drafts.filter((d) => d.key !== draft.key);
        return { ...prev, drafts: [...others, draft] };
      });
    },
    [mode]
  );

  const discardDraft = useCallback(
    async (key: string) => {
      await deleteDraftEntry(mode, key);
      setSnapshot((prev) => ({
        ...prev,
        drafts: prev.drafts.filter((d) => d.key !== key),
      }));
    },
    [mode]
  );

  const restoreBackupJson = useCallback(
    async (rawJson: string) => {
      try {
        const parsed = parseAndValidateBackupJson(rawJson, mode);
        await persistSnapshot(mode, parsed);
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : 'No se pudo restaurar el respaldo.';
        setLastError(msg);
        throw err;
      }
    },
    [mode, persistSnapshot]
  );

  const wipeCurrentStore = useCallback(async () => {
    const empty = await clearStoreData(mode);
    setSnapshot(empty);
    setLastError(null);
  }, [mode]);

  const summaries = useMemo(
    () =>
      buildFragranceSummaries(
        snapshot.fragrances,
        snapshot.trials,
        snapshot.observations,
        snapshot.wishes
      ),
    [
      snapshot.fragrances,
      snapshot.trials,
      snapshot.observations,
      snapshot.wishes,
    ]
  );

  const activeOpenSummary = useMemo(() => {
    const withOpen = summaries
      .filter((s) => s.openTrial !== null)
      .sort((a, b) => b.lastActivityAt.localeCompare(a.lastActivityAt));
    return withOpen[0] ?? null;
  }, [summaries]);

  const value = useMemo<LabContextValue>(
    () => ({
      hydrated,
      mode,
      snapshot,
      summaries,
      activeOpenSummary,
      lastError,
      clearError,
      simulatedFailure,
      toggleSimulatedFailure,
      switchMode,
      activateDemoMode,
      importProfileJson,
      resolveImportConflict,
      recordTrialObservation,
      updateObservation,
      setTrialStatus,
      updateFragranceDetails,
      upsertBottle,
      upsertWish,
      markWishPurchased,
      removeWish,
      saveDraft,
      discardDraft,
      restoreBackupJson,
      wipeCurrentStore,
    }),
    [
      hydrated,
      mode,
      snapshot,
      summaries,
      activeOpenSummary,
      lastError,
      clearError,
      simulatedFailure,
      toggleSimulatedFailure,
      switchMode,
      activateDemoMode,
      importProfileJson,
      resolveImportConflict,
      recordTrialObservation,
      updateObservation,
      setTrialStatus,
      updateFragranceDetails,
      upsertBottle,
      upsertWish,
      markWishPurchased,
      removeWish,
      saveDraft,
      discardDraft,
      restoreBackupJson,
      wipeCurrentStore,
    ]
  );

  return <LabContext.Provider value={value}>{children}</LabContext.Provider>;
}

export function useLab(): LabContextValue {
  const ctx = useContext(LabContext);
  if (!ctx) {
    throw new Error('useLab debe usarse dentro de LabProvider');
  }
  return ctx;
}
