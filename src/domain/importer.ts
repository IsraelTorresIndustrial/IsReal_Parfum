import {
  KNOWN_ESTADOS_ORIGEN,
  type Bottle,
  type EjeSensorial,
  type EstadoOrigen,
  type Evidence,
  type Fragrance,
  type ImportFieldConflict,
  type ImportReport,
  type LabSnapshot,
  type MatizMicro,
  type PrioridadDeseo,
  type PropiedadEstado,
  type ReferenceOlfactoryProfile,
  type StructuredPreferences,
  type Wish,
} from './types';

export class ImportValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ImportValidationError';
  }
}

interface ValidatedRawFragrance {
  id: string;
  nombre: string;
  marca: string | null;
  version: string | null;
  concentracion: string | null;
  procedencia: string | null;
  aliases: string[];
  estadoRaw: string;
  estadoNormalizado: EstadoOrigen;
  esEstadoDesconocido: boolean;
  afinidad: string | null;
  prioridad: string | null;
  experiencia: string | null;
  notas: string | null;
  confianza: string | null;
  fechaReferencia: string | null;
  perfilReferencia: ReferenceOlfactoryProfile | null;
}

export interface ValidatedGiftSeed {
  fraganciaIdExterno: string;
  prioridad: PrioridadDeseo;
  varianteSolicitada: string | null;
  comentarioInvitado: string;
  enlaceHttps: string | null;
}

export interface ValidatedImportPayload {
  version: string;
  nombrePropietario: string | null;
  mercado: string | null;
  moneda: string | null;
  fechaCorte: string | null;
  preferencias: unknown | null;
  preferenciasEstructuradas: StructuredPreferences | null;
  guiaRegalos: ValidatedGiftSeed[];
  pendientes: string[];
  fuentes: string[];
  fragancias: ValidatedRawFragrance[];
}

function isPlainObject(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

function toOptionalText(val: unknown): string | null {
  if (val === undefined || val === null) return null;
  if (typeof val === 'string') {
    const trimmed = val.trim();
    return trimmed.length > 0 ? trimmed : null;
  }
  if (typeof val === 'number' || typeof val === 'boolean') {
    return String(val);
  }
  if (Array.isArray(val)) {
    const parts = val
      .map((item) => (typeof item === 'string' ? item.trim() : String(item)))
      .filter((s) => s.length > 0);
    return parts.length > 0 ? parts.join('\n') : null;
  }
  return null;
}

function toStringArray(val: unknown): string[] {
  if (!Array.isArray(val)) return [];
  return val
    .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
    .map((x) => x.trim());
}

function parseStructuredPreferences(raw: unknown): StructuredPreferences | null {
  if (!isPlainObject(raw)) return null;
  const principales = toStringArray(raw['principales'] ?? raw['familias']);
  const exploracion = toStringArray(raw['exploracion']);
  const evitar = toStringArray(raw['evitar']);
  const contrasteDulce = toOptionalText(raw['contraste_dulce']);
  const presupuesto = toOptionalText(raw['presupuesto']);
  const regalo = toOptionalText(raw['regalo']);

  if (
    principales.length === 0 &&
    exploracion.length === 0 &&
    evitar.length === 0 &&
    !contrasteDulce &&
    !presupuesto &&
    !regalo
  ) {
    return null;
  }

  return {
    principales,
    exploracion,
    evitar,
    contrasteDulce,
    presupuesto,
    regalo,
  };
}

const VALID_MACRO_KEYS: readonly EjeSensorial[] = [
  'frescor',
  'dulzor',
  'maderas',
  'especias',
  'resinas',
  'densidad',
];

const VALID_MICRO_KEYS: readonly MatizMicro[] = [
  'citrico',
  'acuatico',
  'aromatico_verde',
  'frutal',
  'floral_iris',
  'vainilla_gourmand',
  'ambar_calido',
  'madera_fresca',
  'bosque_musgo_vetiver',
  'especias_frias',
  'cuero_gamuza',
  'incienso_humo',
];

function parseNumericScaleMap<K extends string>(
  raw: unknown,
  allowedKeys: readonly K[]
): Partial<Record<K, number>> {
  const out: Partial<Record<K, number>> = {};
  if (!isPlainObject(raw)) return out;
  for (const key of allowedKeys) {
    const v = raw[key];
    if (typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 5) {
      out[key] = Math.round(v * 10) / 10;
    }
  }
  return out;
}

function parseReferenceProfile(raw: unknown): ReferenceOlfactoryProfile | null {
  if (!isPlainObject(raw)) return null;
  const rawPyr = isPlainObject(raw['piramide']) ? raw['piramide'] : {};
  const piramide = {
    salida: toStringArray(rawPyr['salida']),
    corazon: toStringArray(rawPyr['corazon']),
    fondo: toStringArray(rawPyr['fondo']),
  };
  const acordesPrincipales = toStringArray(raw['acordes_principales']);
  const macro = parseNumericScaleMap(raw['macro'], VALID_MACRO_KEYS);
  const micro = parseNumericScaleMap(raw['micro'], VALID_MICRO_KEYS);

  const hasData =
    acordesPrincipales.length > 0 ||
    piramide.salida.length > 0 ||
    piramide.corazon.length > 0 ||
    piramide.fondo.length > 0 ||
    Object.keys(macro).length > 0 ||
    Object.keys(micro).length > 0;

  if (!hasData) return null;

  return {
    fuente:
      toOptionalText(raw['fuente']) ?? 'Ficha olfativa de referencia',
    fechaConsulta: toOptionalText(raw['fecha_consulta']),
    concentracionOficial: toOptionalText(raw['concentracion_oficial']),
    familiaOlfativa: toOptionalText(raw['familia_olfativa']),
    inspiracionReferencia: toOptionalText(raw['inspiracion_referencia']),
    acordesPrincipales,
    piramide,
    macro,
    micro,
  };
}

function mapEstadoToDomain(rawState: string): {
  estadoOrigen: EstadoOrigen;
  esDesconocido: boolean;
  propiedad: PropiedadEstado;
  requiereRevisionNombre: boolean;
  requiereRevisionEstado: boolean;
  compraPorConfirmar: boolean;
  esSugerenciaAsistente: boolean;
} {
  const normalized = rawState.trim();
  const isKnown = (KNOWN_ESTADOS_ORIGEN as readonly string[]).includes(normalized);
  const estadoOrigen: EstadoOrigen = isKnown
    ? (normalized as EstadoOrigen)
    : 'otro';
  const esDesconocido = !isKnown || estadoOrigen === 'otro';

  switch (estadoOrigen) {
    case 'poseido':
      return {
        estadoOrigen,
        esDesconocido: false,
        propiedad: 'confirmada',
        requiereRevisionNombre: false,
        requiereRevisionEstado: false,
        compraPorConfirmar: false,
        esSugerenciaAsistente: false,
      };
    case 'compra_reportada':
      return {
        estadoOrigen,
        esDesconocido: false,
        propiedad: 'compra_historica',
        requiereRevisionNombre: false,
        requiereRevisionEstado: false,
        compraPorConfirmar: false,
        esSugerenciaAsistente: false,
      };
    case 'compra_intencionada':
      return {
        estadoOrigen,
        esDesconocido: false,
        propiedad: 'por_confirmar',
        requiereRevisionNombre: false,
        requiereRevisionEstado: false,
        compraPorConfirmar: true,
        esSugerenciaAsistente: false,
      };
    case 'probado_nombre_incierto':
      return {
        estadoOrigen,
        esDesconocido: false,
        propiedad: 'desconocida',
        requiereRevisionNombre: true,
        requiereRevisionEstado: false,
        compraPorConfirmar: false,
        esSugerenciaAsistente: false,
      };
    case 'candidato_historico_asistente':
      return {
        estadoOrigen,
        esDesconocido: false,
        propiedad: 'desconocida',
        requiereRevisionNombre: false,
        requiereRevisionEstado: false,
        compraPorConfirmar: false,
        esSugerenciaAsistente: true,
      };
    case 'probado_no_compra_confirmada':
    case 'probado_baja_afinidad':
    case 'interes_probar':
      return {
        estadoOrigen,
        esDesconocido: false,
        propiedad: 'desconocida',
        requiereRevisionNombre: false,
        requiereRevisionEstado: false,
        compraPorConfirmar: false,
        esSugerenciaAsistente: false,
      };
    case 'otro':
    default:
      return {
        estadoOrigen: 'otro',
        esDesconocido,
        propiedad: 'desconocida',
        requiereRevisionNombre: false,
        requiereRevisionEstado: true,
        compraPorConfirmar: false,
        esSugerenciaAsistente: false,
      };
  }
}

/**
 * Valida íntegramente el JSON de perfil olfativo antes de escribir un solo registro.
 */
export function validateProfileJsonString(rawJson: string): ValidatedImportPayload {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new ImportValidationError(
      'El archivo seleccionado no tiene formato JSON válido. Verifica que no esté truncado ni corrupto.'
    );
  }

  if (!isPlainObject(parsed)) {
    throw new ImportValidationError(
      'La raíz del archivo debe ser un objeto JSON con versión y lista de fragancias.'
    );
  }

  const rawVersion = parsed['version'];
  if (
    (typeof rawVersion !== 'string' || rawVersion.trim().length === 0) &&
    typeof rawVersion !== 'number'
  ) {
    throw new ImportValidationError(
      'El archivo no incluye un campo "version" válido.'
    );
  }

  const rawFechaCorte = parsed['fecha_corte'];
  if (
    rawFechaCorte !== undefined &&
    rawFechaCorte !== null &&
    typeof rawFechaCorte !== 'string'
  ) {
    throw new ImportValidationError(
      'El campo "fecha_corte" debe ser texto cuando está presente.'
    );
  }

  const rawPreferencias = parsed['preferencias'];
  if (
    rawPreferencias !== undefined &&
    rawPreferencias !== null &&
    typeof rawPreferencias !== 'object' &&
    typeof rawPreferencias !== 'string'
  ) {
    throw new ImportValidationError(
      'El campo "preferencias" tiene un formato no reconocido.'
    );
  }

  const rawFragancias = parsed['fragancias'];
  if (!Array.isArray(rawFragancias)) {
    throw new ImportValidationError(
      'El archivo no contiene una lista "fragancias" válida.'
    );
  }
  if (rawFragancias.length === 0) {
    throw new ImportValidationError(
      'La lista "fragancias" está vacía; no hay registros para importar.'
    );
  }

  const seenIds = new Set<string>();
  const fragancias: ValidatedRawFragrance[] = [];

  for (let i = 0; i < rawFragancias.length; i++) {
    const item = rawFragancias[i];
    if (!isPlainObject(item)) {
      throw new ImportValidationError(
        `El registro en la posición ${i + 1} no es un objeto válido.`
      );
    }

    const id = typeof item['id'] === 'string' ? item['id'].trim() : '';
    const nombre = typeof item['nombre'] === 'string' ? item['nombre'].trim() : '';
    const estadoRaw =
      typeof item['estado'] === 'string' ? item['estado'].trim() : '';

    if (!id) {
      throw new ImportValidationError(
        `El registro en la posición ${i + 1} no tiene un "id" válido.`
      );
    }
    if (!nombre) {
      throw new ImportValidationError(
        `El registro "${id}" no tiene un "nombre" válido.`
      );
    }
    if (!estadoRaw) {
      throw new ImportValidationError(
        `El registro "${nombre}" (${id}) no tiene un "estado" definido.`
      );
    }
    if (seenIds.has(id)) {
      throw new ImportValidationError(
        `El archivo contiene un identificador duplicado ("${id}"). Corrige el duplicado antes de importar.`
      );
    }
    seenIds.add(id);

    const mapped = mapEstadoToDomain(estadoRaw);
    const rawAliases = item['aliases'] ?? item['alias'];
    const aliases = Array.isArray(rawAliases)
      ? rawAliases
          .filter((a): a is string => typeof a === 'string' && a.trim().length > 0)
          .map((a) => a.trim())
      : typeof rawAliases === 'string' && rawAliases.trim().length > 0
        ? [rawAliases.trim()]
        : [];

    const perfilReferencia = parseReferenceProfile(item['perfil_referencia']);

    fragancias.push({
      id,
      nombre,
      marca: toOptionalText(item['marca'] ?? item['casa']),
      version: toOptionalText(item['version']),
      concentracion:
        toOptionalText(item['concentracion']) ??
        perfilReferencia?.concentracionOficial ??
        null,
      procedencia: toOptionalText(item['procedencia'] ?? item['fuente']),
      aliases,
      estadoRaw,
      estadoNormalizado: mapped.estadoOrigen,
      esEstadoDesconocido: mapped.esDesconocido,
      afinidad: toOptionalText(item['afinidad']),
      prioridad: toOptionalText(item['prioridad']),
      experiencia: toOptionalText(item['experiencia']),
      notas: toOptionalText(item['notas']),
      confianza: toOptionalText(item['confianza']),
      fechaReferencia: toOptionalText(item['fecha_referencia']),
      perfilReferencia,
    });
  }

  const rawGuia = parsed['guia_regalos'];
  const guiaRegalos: ValidatedGiftSeed[] = [];
  if (Array.isArray(rawGuia)) {
    for (const g of rawGuia) {
      if (!isPlainObject(g)) continue;
      const fid = toOptionalText(g['fragancia_id']);
      if (!fid) continue;
      const rawPrio = (toOptionalText(g['prioridad']) ?? 'media').toLowerCase();
      const prioridad: PrioridadDeseo =
        rawPrio === 'alta'
          ? 'alta'
          : rawPrio === 'exploratoria'
            ? 'exploratoria'
            : 'media';
      guiaRegalos.push({
        fraganciaIdExterno: fid,
        prioridad,
        varianteSolicitada: toOptionalText(g['variante_solicitada']),
        comentarioInvitado: toOptionalText(g['comentario_invitado']) ?? '',
        enlaceHttps: toOptionalText(g['enlace_https']),
      });
    }
  }

  return {
    version: String(rawVersion).trim(),
    nombrePropietario: toOptionalText(parsed['nombre']),
    mercado: toOptionalText(parsed['mercado']),
    moneda: toOptionalText(parsed['moneda']),
    fechaCorte:
      typeof rawFechaCorte === 'string' && rawFechaCorte.trim().length > 0
        ? rawFechaCorte.trim()
        : null,
    preferencias: rawPreferencias ?? null,
    preferenciasEstructuradas: parseStructuredPreferences(rawPreferencias),
    guiaRegalos,
    pendientes: toStringArray(parsed['pendientes']),
    fuentes: toStringArray(parsed['fuentes']),
    fragancias,
  };
}

export function applyValidatedImportToSnapshot(
  current: LabSnapshot,
  payload: ValidatedImportPayload,
  externalSource = 'perfil_olfativo_json',
  nowIso = new Date().toISOString()
): { nextSnapshot: LabSnapshot; report: ImportReport } {
  const nextFragrances = [...current.fragrances];
  const nextBottles = [...current.bottles];
  const nextEvidences = [...current.evidences];
  const nextWishes: Wish[] = [...current.wishes];

  const byExternalKey = new Map<string, number>();
  nextFragrances.forEach((f, idx) => {
    if (f.externalSource === externalSource && f.externalId) {
      byExternalKey.set(f.externalId, idx);
    }
  });

  const report: ImportReport = {
    added: 0,
    matched: 0,
    updatedUnedited: 0,
    skippedDiscarded: 0,
    conflicts: [],
    unknownStates: [],
    reviewRequiredCount: 0,
  };

  for (const item of payload.fragancias) {
    const mapped = mapEstadoToDomain(item.estadoRaw);
    if (mapped.esDesconocido) {
      report.unknownStates.push({
        id: item.id,
        nombre: item.nombre,
        rawState: item.estadoRaw,
      });
    }

    const existingIdx = byExternalKey.get(item.id);

    if (existingIdx === undefined) {
      const internalId = `frag_${externalSource}_${item.id}`;
      const created: Fragrance = {
        id: internalId,
        externalSource,
        externalId: item.id,
        marca: item.marca,
        nombre: item.nombre,
        version: item.version,
        concentracion: item.concentracion,
        procedencia: item.procedencia ?? externalSource,
        aliases: item.aliases,
        estadoOrigen: mapped.estadoOrigen,
        estadoOrigenRaw: item.estadoRaw,
        propiedad: mapped.propiedad,
        afinidadOrigen: item.afinidad,
        prioridadOrigen: item.prioridad,
        experienciaOriginal: item.experiencia,
        notasOriginales: item.notas,
        confianzaOrigen: item.confianza,
        fechaReferenciaOriginal: item.fechaReferencia,
        requiereRevisionNombre: mapped.requiereRevisionNombre,
        requiereRevisionEstado: mapped.requiereRevisionEstado,
        compraPorConfirmar: mapped.compraPorConfirmar,
        esSugerenciaAsistente: mapped.esSugerenciaAsistente,
        descartado: false,
        camposEditadosManualmente: [],
        ejesSensoriales: {},
        maticesMicro: {},
        perfilReferencia: item.perfilReferencia,
        descriptores: [],
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      nextFragrances.push(created);
      byExternalKey.set(item.id, nextFragrances.length - 1);
      report.added += 1;

      if (
        mapped.requiereRevisionNombre ||
        mapped.requiereRevisionEstado ||
        mapped.compraPorConfirmar ||
        mapped.propiedad === 'compra_historica'
      ) {
        report.reviewRequiredCount += 1;
      }

      if (
        mapped.propiedad === 'confirmada' ||
        mapped.propiedad === 'compra_historica'
      ) {
        const bottle: Bottle = {
          id: `frasco_${internalId}`,
          fraganciaId: internalId,
          formato: null,
          cantidadMl: null,
          estado:
            mapped.propiedad === 'confirmada'
              ? 'activo'
              : 'historico_por_confirmar',
          fechaAdquisicionTexto: item.fechaReferencia,
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        nextBottles.push(bottle);
      }

      const evidenceFields: Array<[string, string | null]> = [
        ['estado', item.estadoRaw],
        ['experiencia', item.experiencia],
        ['notas', item.notas],
        ['afinidad', item.afinidad],
        ['fecha_referencia', item.fechaReferencia],
      ];
      for (const [campo, valor] of evidenceFields) {
        if (valor !== null) {
          const ev: Evidence = {
            id: `ev_${internalId}_${campo}`,
            fraganciaId: internalId,
            origen: externalSource,
            fecha: item.fechaReferencia ?? payload.fechaCorte ?? nowIso,
            campo,
            valor,
            esInferencia: item.estadoNormalizado === 'candidato_historico_asistente',
            confianza: item.confianza,
            revisada: false,
          };
          nextEvidences.push(ev);
        }
      }
      continue;
    }

    const existing = nextFragrances[existingIdx];
    if (!existing) continue;

    if (existing.descartado) {
      report.skippedDiscarded += 1;
      continue;
    }

    const edited = new Set(existing.camposEditadosManualmente);
    let changedUnedited = false;
    const updated: Fragrance = { ...existing };

    const checkField = (
      fieldKey: ImportFieldConflict['campo'],
      currentVal: string | null,
      incomingVal: string | null
    ): string | null => {
      if (currentVal === incomingVal) return currentVal;
      if (edited.has(fieldKey)) {
        report.conflicts.push({
          fraganciaId: existing.id,
          externalId: item.id,
          nombreActual: existing.nombre,
          campo: fieldKey,
          valorManualActual: currentVal,
          valorArchivoEntrante: incomingVal,
        });
        return currentVal;
      }
      changedUnedited = true;
      return incomingVal;
    };

    const nextNombre = checkField('nombre', existing.nombre, item.nombre);
    updated.nombre = nextNombre ?? existing.nombre;
    updated.experienciaOriginal = checkField(
      'experienciaOriginal',
      existing.experienciaOriginal,
      item.experiencia
    );
    updated.notasOriginales = checkField(
      'notasOriginales',
      existing.notasOriginales,
      item.notas
    );

    if (
      item.perfilReferencia &&
      JSON.stringify(existing.perfilReferencia ?? null) !==
        JSON.stringify(item.perfilReferencia)
    ) {
      updated.perfilReferencia = item.perfilReferencia;
      if (!existing.concentracion && item.concentracion) {
        updated.concentracion = item.concentracion;
      }
      changedUnedited = true;
    }

    if (!existing.marca && item.marca && !edited.has('marca')) {
      updated.marca = item.marca;
      changedUnedited = true;
    }
    if (!existing.afinidadOrigen && item.afinidad) {
      updated.afinidadOrigen = item.afinidad;
      changedUnedited = true;
    }
    if (!existing.prioridadOrigen && item.prioridad) {
      updated.prioridadOrigen = item.prioridad;
      changedUnedited = true;
    }

    if (existing.estadoOrigenRaw !== item.estadoRaw) {
      if (edited.has('estadoOrigen') || edited.has('propiedad')) {
        report.conflicts.push({
          fraganciaId: existing.id,
          externalId: item.id,
          nombreActual: existing.nombre,
          campo: 'estadoOrigen',
          valorManualActual: existing.estadoOrigenRaw,
          valorArchivoEntrante: item.estadoRaw,
        });
      } else {
        updated.estadoOrigen = mapped.estadoOrigen;
        updated.estadoOrigenRaw = item.estadoRaw;
        updated.propiedad = mapped.propiedad;
        updated.compraPorConfirmar = mapped.compraPorConfirmar;
        updated.requiereRevisionNombre = mapped.requiereRevisionNombre;
        updated.requiereRevisionEstado = mapped.requiereRevisionEstado;
        updated.esSugerenciaAsistente = mapped.esSugerenciaAsistente;
        changedUnedited = true;
      }
    }

    if (changedUnedited) {
      updated.updatedAt = nowIso;
      nextFragrances[existingIdx] = updated;
      report.updatedUnedited += 1;
    } else {
      report.matched += 1;
    }
  }

  // Sincronizar deseos públicos autorizados desde guia_regalos (respetando exclusión de compraPorConfirmar)
  for (const g of payload.guiaRegalos) {
    const fIdx = byExternalKey.get(g.fraganciaIdExterno);
    if (fIdx === undefined) continue;
    const frag = nextFragrances[fIdx];
    if (!frag || frag.descartado || frag.compraPorConfirmar) continue;
    const existingWish = nextWishes.find(
      (w) => w.fraganciaId === frag.id && w.estado === 'activo'
    );
    if (!existingWish) {
      nextWishes.push({
        id: `wish_${frag.id}`,
        fraganciaId: frag.id,
        intencion: 'recibir_regalo',
        prioridad: g.prioridad,
        varianteSolicitada: g.varianteSolicitada,
        estado: 'activo',
        compartirEnRegalos: true,
        confirmadoParaRegalo: true,
        comentarioPublicoInvitado: g.comentarioInvitado,
        enlaceHttpsOpcional: g.enlaceHttps,
        createdAt: nowIso,
        updatedAt: nowIso,
      });
    }
  }

  const nextSnapshot: LabSnapshot = {
    ...current,
    meta: {
      ...current.meta,
      nombrePropietario:
        payload.nombrePropietario ?? current.meta.nombrePropietario ?? null,
      mercado: payload.mercado ?? current.meta.mercado ?? null,
      moneda: payload.moneda ?? current.meta.moneda ?? null,
      versionOrigen: payload.version,
      fechaCorteOrigen: payload.fechaCorte ?? current.meta.fechaCorteOrigen,
      preferenciasOrigen:
        payload.preferencias ?? current.meta.preferenciasOrigen,
      preferenciasEstructuradas:
        payload.preferenciasEstructuradas ??
        current.meta.preferenciasEstructuradas ??
        null,
      pendientesOrigen:
        payload.pendientes.length > 0
          ? payload.pendientes
          : (current.meta.pendientesOrigen ?? []),
      fuentesOrigen:
        payload.fuentes.length > 0
          ? payload.fuentes
          : (current.meta.fuentesOrigen ?? []),
      ultimaImportacionAt: nowIso,
      updatedAt: nowIso,
    },
    fragrances: nextFragrances,
    bottles: nextBottles,
    wishes: nextWishes,
    evidences: nextEvidences,
  };

  return { nextSnapshot, report };
}
