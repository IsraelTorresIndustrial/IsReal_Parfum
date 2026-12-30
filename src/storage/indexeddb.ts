import type {
  Bottle,
  Evidence,
  Fragrance,
  LabSnapshot,
  Observation,
  ProfileMeta,
  StoreMode,
  Trial,
  TrialDraft,
  Wish,
} from '../domain/types';

const DB_VERSION = 1;

const STORES = [
  'meta',
  'fragrances',
  'bottles',
  'trials',
  'observations',
  'wishes',
  'evidences',
  'drafts',
  'backups',
] as const;

type StoreName = (typeof STORES)[number];

export class LocalStorageRejectedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'LocalStorageRejectedError';
  }
}

let simulatedWriteFailure = false;

export function setSimulatedStorageFailure(enabled: boolean): void {
  simulatedWriteFailure = enabled;
}

export function isSimulatedStorageFailure(): boolean {
  return simulatedWriteFailure;
}

function getDbName(mode: StoreMode): string {
  // Almacenes físicos completamente separados (docs/PRODUCTO.md e ir-arquitectura)
  return mode === 'personal'
    ? 'isreal_parfum_personal_v1'
    : 'isreal_parfum_demo_v1';
}

export function createEmptySnapshot(
  mode: StoreMode,
  nowIso = new Date().toISOString()
): LabSnapshot {
  const meta: ProfileMeta = {
    id: 'profile_meta',
    schemaVersion: 1,
    versionOrigen: null,
    fechaCorteOrigen: null,
    preferenciasOrigen: null,
    ultimaImportacionAt: null,
    updatedAt: nowIso,
  };
  return {
    schemaVersion: 1,
    exportedAt: nowIso,
    mode,
    meta,
    fragrances: [],
    bottles: [],
    trials: [],
    observations: [],
    wishes: [],
    evidences: [],
    drafts: [],
  };
}

function openLabDatabase(mode: StoreMode): Promise<IDBDatabase> {
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(
      new LocalStorageRejectedError(
        'El almacenamiento local (IndexedDB) no está disponible en este navegador o contexto.'
      )
    );
  }

  return new Promise((resolve, reject) => {
    const req = indexedDB.open(getDbName(mode), DB_VERSION);

    req.onupgradeneeded = () => {
      const db = req.result;
      const keyMap: Record<StoreName, string> = {
        meta: 'id',
        fragrances: 'id',
        bottles: 'id',
        trials: 'id',
        observations: 'id',
        wishes: 'id',
        evidences: 'id',
        drafts: 'key',
        backups: 'id',
      };
      for (const store of STORES) {
        if (!db.objectStoreNames.contains(store)) {
          db.createObjectStore(store, { keyPath: keyMap[store] });
        }
      }
    };

    req.onsuccess = () => resolve(req.result);
    req.onerror = () =>
      reject(
        new LocalStorageRejectedError(
          'No se pudo abrir la base de datos local. Revisa si el navegador bloquea el almacenamiento del sitio.'
        )
      );
    req.onblocked = () =>
      reject(
        new LocalStorageRejectedError(
          'La base de datos local está bloqueada por otra pestaña abierta. Ciérrala y vuelve a intentar.'
        )
      );
  });
}

function readAllFromStore<T>(
  tx: IDBTransaction,
  storeName: StoreName
): Promise<T[]> {
  return new Promise((resolve, reject) => {
    const req = tx.objectStore(storeName).getAll();
    req.onsuccess = () => resolve((req.result as T[]) ?? []);
    req.onerror = () => reject(req.error);
  });
}

export async function loadSnapshot(mode: StoreMode): Promise<LabSnapshot> {
  const db = await openLabDatabase(mode);
  try {
    const tx = db.transaction(
      [
        'meta',
        'fragrances',
        'bottles',
        'trials',
        'observations',
        'wishes',
        'evidences',
        'drafts',
      ],
      'readonly'
    );

    const [
      metas,
      fragrances,
      bottles,
      trials,
      observations,
      wishes,
      evidences,
      drafts,
    ] = await Promise.all([
      readAllFromStore<ProfileMeta>(tx, 'meta'),
      readAllFromStore<Fragrance>(tx, 'fragrances'),
      readAllFromStore<Bottle>(tx, 'bottles'),
      readAllFromStore<Trial>(tx, 'trials'),
      readAllFromStore<Observation>(tx, 'observations'),
      readAllFromStore<Wish>(tx, 'wishes'),
      readAllFromStore<Evidence>(tx, 'evidences'),
      readAllFromStore<TrialDraft>(tx, 'drafts'),
    ]);

    const empty = createEmptySnapshot(mode);
    const meta = metas.find((m) => m.id === 'profile_meta') ?? empty.meta;

    return {
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      mode,
      meta,
      fragrances,
      bottles,
      trials,
      observations,
      wishes,
      evidences,
      drafts,
    };
  } finally {
    db.close();
  }
}

/**
 * Escribe un LabSnapshot completo en una sola transacción atómica de IndexedDB.
 * Si falla (o si se simula rechazo de almacenamiento), aborta sin escritura parcial
 * y lanza LocalStorageRejectedError antes de confirmar "Guardado".
 */
export async function saveSnapshotTransactional(
  mode: StoreMode,
  snapshot: LabSnapshot,
  options?: { createPreImportBackup?: boolean }
): Promise<void> {
  if (simulatedWriteFailure) {
    throw new LocalStorageRejectedError(
      'Almacenamiento rechazado: no fue posible confirmar el guardado local. Tu texto sigue en pantalla y puedes copiarlo o descargarlo como respaldo.'
    );
  }

  let currentForBackup: LabSnapshot | null = null;
  if (options?.createPreImportBackup) {
    currentForBackup = await loadSnapshot(mode);
  }

  const db = await openLabDatabase(mode);
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(
        [
          'meta',
          'fragrances',
          'bottles',
          'trials',
          'observations',
          'wishes',
          'evidences',
          'drafts',
          'backups',
        ],
        'readwrite'
      );

      tx.oncomplete = () => resolve();
      tx.onerror = () =>
        reject(
          new LocalStorageRejectedError(
            'El navegador rechazó la escritura local (posible cuota agotada o modo privado restringido). Conserva el texto en pantalla.'
          )
        );
      tx.onabort = () =>
        reject(
          new LocalStorageRejectedError(
            'La operación de guardado se canceló para evitar datos incompletos.'
          )
        );

      if (currentForBackup && currentForBackup.fragrances.length > 0) {
        tx.objectStore('backups').put({
          id: 'pre_import_backup',
          createdAt: new Date().toISOString(),
          snapshot: currentForBackup,
        });
      }

      const replaceStore = <T>(storeName: StoreName, items: T[]) => {
        const store = tx.objectStore(storeName);
        store.clear();
        for (const item of items) {
          store.put(item);
        }
      };

      replaceStore('meta', [snapshot.meta]);
      replaceStore('fragrances', snapshot.fragrances);
      replaceStore('bottles', snapshot.bottles);
      replaceStore('trials', snapshot.trials);
      replaceStore('observations', snapshot.observations);
      replaceStore('wishes', snapshot.wishes);
      replaceStore('evidences', snapshot.evidences);
      replaceStore('drafts', snapshot.drafts);
    });
  } finally {
    db.close();
  }
}

export async function saveDraftEntry(
  mode: StoreMode,
  draft: TrialDraft
): Promise<void> {
  if (simulatedWriteFailure) {
    throw new LocalStorageRejectedError(
      'No se pudo guardar el borrador en IndexedDB.'
    );
  }
  const db = await openLabDatabase(mode);
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(['drafts'], 'readwrite');
      tx.oncomplete = () => resolve();
      tx.onerror = () =>
        reject(
          new LocalStorageRejectedError('No se pudo escribir el borrador local.')
        );
      tx.objectStore('drafts').put(draft);
    });
  } finally {
    db.close();
  }
}

export async function deleteDraftEntry(
  mode: StoreMode,
  key: string
): Promise<void> {
  if (simulatedWriteFailure) return;
  const db = await openLabDatabase(mode);
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(['drafts'], 'readwrite');
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.objectStore('drafts').delete(key);
    });
  } finally {
    db.close();
  }
}

export async function clearStoreData(mode: StoreMode): Promise<LabSnapshot> {
  const empty = createEmptySnapshot(mode);
  await saveSnapshotTransactional(mode, empty);
  return empty;
}

/**
 * Valida y restaura un respaldo completo exportado previamente (docs/PRUEBAS.md:
 * "Exportar, restaurar en entorno limpio | Mismos IDs, relaciones y textos").
 */
export function parseAndValidateBackupJson(
  rawJson: string,
  targetMode: StoreMode
): LabSnapshot {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new Error('El archivo de respaldo no es un JSON válido.');
  }

  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new Error('El respaldo no tiene una estructura de objeto válida.');
  }

  const obj = parsed as Record<string, unknown>;
  if (obj['schemaVersion'] !== 1) {
    throw new Error(
      'Versión de esquema de respaldo no compatible (se esperaba schemaVersion: 1).'
    );
  }

  const requiredArrays = [
    'fragrances',
    'bottles',
    'trials',
    'observations',
    'wishes',
    'evidences',
  ] as const;

  for (const key of requiredArrays) {
    if (!Array.isArray(obj[key])) {
      throw new Error(`Falta la colección "${key}" en el archivo de respaldo.`);
    }
  }

  const empty = createEmptySnapshot(targetMode);
  const rawMeta =
    typeof obj['meta'] === 'object' && obj['meta'] !== null
      ? (obj['meta'] as ProfileMeta)
      : empty.meta;

  return {
    schemaVersion: 1,
    exportedAt:
      typeof obj['exportedAt'] === 'string'
        ? obj['exportedAt']
        : new Date().toISOString(),
    mode: targetMode,
    meta: {
      ...empty.meta,
      ...rawMeta,
      id: 'profile_meta',
      schemaVersion: 1,
    },
    fragrances: obj['fragrances'] as Fragrance[],
    bottles: obj['bottles'] as Bottle[],
    trials: obj['trials'] as Trial[],
    observations: obj['observations'] as Observation[],
    wishes: obj['wishes'] as Wish[],
    evidences: obj['evidences'] as Evidence[],
    drafts: Array.isArray(obj['drafts']) ? (obj['drafts'] as TrialDraft[]) : [],
  };
}
