import {
  KNOWN_ESTADOS_ORIGEN,
  type AcordeMatrizKey,
  type Bottle,
  type CollectionArchitectureSlot,
  type CollectionFamilyProject,
  type EjeSensorial,
  type EstadoOrigen,
  type Evidence,
  type Fragrance,
  type FragranceInvestigationMeta,
  type ImportFieldConflict,
  type ImportReport,
  type InvestigationGroupId,
  type LabRawMaterial,
  type LabSnapshot,
  type MatizMicro,
  type OlfactorySynergy,
  type OlfactoryTerritory,
  type OriginalPerfumeConcept,
  type PerformanceThreshold,
  type PreferenceFootprintItem,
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
  volumenMl: number | null;
  procedencia: string | null;
  aliases: string[];
  estadoRaw: string;
  estadoNormalizado: EstadoOrigen;
  esEstadoDesconocido: boolean;
  afinidad: string | null;
  afinidadEstimada: number | null;
  prioridad: string | null;
  rolColeccion: string | null;
  experiencia: string | null;
  notas: string | null;
  evidenciaPiel: string[];
  advertenciaExploracion: string | null;
  precioReferenciaClp: number | null;
  investigacion: FragranceInvestigationMeta | null;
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
  territorios: OlfactoryTerritory[];
  arquitecturaColeccion: CollectionArchitectureSlot[];
  sinergiasClave: OlfactorySynergy[];
  materiasLaboratorio: LabRawMaterial[];
  huellaPreferencias: PreferenceFootprintItem[];
  proyectosColeccion: CollectionFamilyProject[];
  umbralesRendimiento: PerformanceThreshold[];
  conceptosOriginales: OriginalPerfumeConcept[];
  reglasAsesor: string[];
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

function toOptionalNumber(
  val: unknown,
  min: number,
  max: number
): number | null {
  if (typeof val !== 'number' || !Number.isFinite(val)) return null;
  if (val < min || val > max) return null;
  return Math.round(val * 10) / 10;
}

const VALID_MATRIX_KEYS: readonly AcordeMatrizKey[] = [
  'acuatico',
  'verde',
  'frutal',
  'citrico',
  'dulce',
  'cremoso',
  'madera',
  'musgo_tierra',
  'especias',
  'floral',
  'resinas_cuero',
];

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
  const acordesMatriz = parseNumericScaleMap(
    raw['acordes_matriz'],
    VALID_MATRIX_KEYS
  );
  const duracionComunitaria = toOptionalNumber(
    raw['duracion_comunitaria'],
    0,
    10
  );
  const estelaComunitaria = toOptionalNumber(raw['estela_comunitaria'], 0, 10);
  const valoracionesExternas = toOptionalText(raw['valoraciones_externas']);

  const hasData =
    acordesPrincipales.length > 0 ||
    piramide.salida.length > 0 ||
    piramide.corazon.length > 0 ||
    piramide.fondo.length > 0 ||
    Object.keys(macro).length > 0 ||
    Object.keys(micro).length > 0 ||
    Object.keys(acordesMatriz).length > 0 ||
    duracionComunitaria !== null ||
    estelaComunitaria !== null;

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
    acordesMatriz:
      Object.keys(acordesMatriz).length > 0 ? acordesMatriz : undefined,
    duracionComunitaria,
    estelaComunitaria,
    valoracionesExternas,
  };
}

function parseTerritorios(raw: unknown): OlfactoryTerritory[] {
  if (!Array.isArray(raw)) return [];
  const out: OlfactoryTerritory[] = [];
  for (const item of raw) {
    if (!isPlainObject(item)) continue;
    const nombre = toOptionalText(item['nombre']);
    if (!nombre) continue;
    out.push({
      id: toOptionalText(item['id']) ?? nombre.toLowerCase().replace(/\s+/g, '_'),
      nombre,
      descripcion: toOptionalText(item['descripcion']) ?? '',
      referencias: toStringArray(item['referencias']),
      color: toOptionalText(item['color']) ?? undefined,
    });
  }
  return out;
}

function parseArquitectura(raw: unknown): CollectionArchitectureSlot[] {
  if (!Array.isArray(raw)) return [];
  const validStates = new Set([
    'en_coleccion',
    'prioridad_compra',
    'por_decidir',
    'postergado',
  ]);
  const out: CollectionArchitectureSlot[] = [];
  for (const item of raw) {
    if (!isPlainObject(item)) continue;
    const rol = toOptionalText(item['rol']);
    const perfume = toOptionalText(item['perfume']);
    if (!rol || !perfume) continue;
    const rawEst = toOptionalText(item['estado']) ?? 'por_decidir';
    const estado = (
      validStates.has(rawEst) ? rawEst : 'por_decidir'
    ) as CollectionArchitectureSlot['estado'];
    out.push({
      rol,
      perfume,
      fraganciaIdExterno: toOptionalText(item['fragancia_id']),
      estado,
      nota: toOptionalText(item['nota']) ?? '',
    });
  }
  return out;
}

function parseSinergias(raw: unknown): OlfactorySynergy[] {
  if (!Array.isArray(raw)) return [];
  const out: OlfactorySynergy[] = [];
  for (const item of raw) {
    if (!isPlainObject(item)) continue;
    const combinacion = toOptionalText(item['combinacion']);
    if (!combinacion) continue;
    const rawTipo = toOptionalText(item['tipo']) ?? 'afinidad';
    const tipo: OlfactorySynergy['tipo'] =
      rawTipo === 'alerta'
        ? 'alerta'
        : rawTipo === 'exploracion'
          ? 'exploracion'
          : 'afinidad';
    out.push({
      combinacion,
      referencias: toStringArray(item['referencias']),
      interpretacion: toOptionalText(item['interpretacion']) ?? '',
      tipo,
    });
  }
  return out;
}

function parseMateriasLaboratorio(raw: unknown): LabRawMaterial[] {
  if (!Array.isArray(raw)) return [];
  const validPrios = new Set(['Muy alta', 'Alta', 'Media-alta', 'Experimental']);
  const out: LabRawMaterial[] = [];
  for (const item of raw) {
    if (!isPlainObject(item)) continue;
    const nombre = toOptionalText(item['nombre']);
    if (!nombre) continue;
    const rawPrio = toOptionalText(item['prioridad']) ?? 'Alta';
    const prioridad = (
      validPrios.has(rawPrio) ? rawPrio : 'Alta'
    ) as LabRawMaterial['prioridad'];
    out.push({
      nombre,
      prioridad,
      objetivo: toOptionalText(item['objetivo']) ?? '',
      nota: toOptionalText(item['nota']),
    });
  }
  return out;
}

function parseHuellaPreferencias(raw: unknown): PreferenceFootprintItem[] {
  if (!Array.isArray(raw)) return [];
  const out: PreferenceFootprintItem[] = [];
  for (const item of raw) {
    if (!isPlainObject(item)) continue;
    const dimension = toOptionalText(item['dimension']);
    const puntaje = toOptionalNumber(item['puntaje'], 0, 10);
    if (!dimension || puntaje === null) continue;
    const rawTipo = toOptionalText(item['tipo']);
    const tipo: PreferenceFootprintItem['tipo'] =
      rawTipo === 'evitar'
        ? 'evitar'
        : rawTipo === 'neutral'
          ? 'neutral'
          : rawTipo === 'afinidad'
            ? 'afinidad'
            : puntaje >= 7.5
              ? 'afinidad'
              : puntaje <= 4.5
                ? 'evitar'
                : 'neutral';
    out.push({ dimension, puntaje, tipo });
  }
  return out;
}

function parseProyectosColeccion(raw: unknown): CollectionFamilyProject[] {
  if (!Array.isArray(raw)) return [];
  const out: CollectionFamilyProject[] = [];
  for (const item of raw) {
    if (!isPlainObject(item)) continue;
    const familia = toOptionalText(item['familia']);
    if (!familia) continue;
    out.push({
      familia,
      descripcion: toOptionalText(item['descripcion']) ?? '',
      estrategia: toOptionalText(item['estrategia']) ?? '',
      fraganciaIdsExternos: toStringArray(item['fragancia_ids']),
    });
  }
  return out;
}

function parseUmbralesRendimiento(raw: unknown): PerformanceThreshold[] {
  if (!Array.isArray(raw)) return [];
  const out: PerformanceThreshold[] = [];
  for (const item of raw) {
    if (!isPlainObject(item)) continue;
    const variable = toOptionalText(item['variable']);
    if (!variable) continue;
    out.push({
      variable,
      aceptable: toOptionalText(item['aceptable']) ?? '',
      excelente: toOptionalText(item['excelente']) ?? '',
    });
  }
  return out;
}

function parseConceptosOriginales(raw: unknown): OriginalPerfumeConcept[] {
  if (!Array.isArray(raw)) return [];
  const out: OriginalPerfumeConcept[] = [];
  for (const item of raw) {
    if (!isPlainObject(item)) continue;
    const nombre = toOptionalText(item['nombre']);
    if (!nombre) continue;
    out.push({
      nombre,
      territorio: toOptionalText(item['territorio']) ?? '',
      notas: toStringArray(item['notas']),
      descripcion: toOptionalText(item['descripcion']) ?? '',
    });
  }
  return out;
}

function parseInvestigationMeta(
  raw: unknown
): FragranceInvestigationMeta | null {
  if (!isPlainObject(raw)) return null;
  const rawGrupo = toOptionalText(raw['grupo']);
  const validGrupos = new Set<InvestigationGroupId>([
    'amaderados_bosque',
    'elegantes_versatiles',
    'cuero_dulzor',
    'frescos_acuaticos',
  ]);
  if (!rawGrupo || !validGrupos.has(rawGrupo as InvestigationGroupId)) {
    return null;
  }
  const rawPrio = (
    toOptionalText(raw['prioridad_investigacion']) ?? 'media'
  ).toLowerCase();
  const prioridadInvestigacion: FragranceInvestigationMeta['prioridadInvestigacion'] =
    rawPrio === 'muy_alta'
      ? 'muy_alta'
      : rawPrio === 'alta'
        ? 'alta'
        : rawPrio === 'secundaria'
          ? 'secundaria'
          : 'media';

  return {
    grupo: rawGrupo as InvestigationGroupId,
    grupoLabel: toOptionalText(raw['grupo_label']) ?? rawGrupo,
    orden: toOptionalNumber(raw['orden'], 1, 999) ?? 99,
    prioridadInvestigacion,
    puntajePredictivoIa: toOptionalNumber(raw['puntaje_predictivo_ia'], 0, 10),
    topVisitaPosicion: toOptionalNumber(raw['top_visita_posicion'], 1, 20),
    tiendaReferencia: toOptionalText(raw['tienda_referencia']),
    agotadoReferencia: Boolean(raw['agotado_referencia']),
    notaInvestigacion: toOptionalText(raw['nota_investigacion']),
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
    case 'investigacion_chatgpt':
      return {
        estadoOrigen,
        esDesconocido: false,
        propiedad: 'no_poseido',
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
      volumenMl: toOptionalNumber(item['volumen_ml'], 1, 2000),
      procedencia: toOptionalText(item['procedencia'] ?? item['fuente']),
      aliases,
      estadoRaw,
      estadoNormalizado: mapped.estadoOrigen,
      esEstadoDesconocido: mapped.esDesconocido,
      afinidad: toOptionalText(item['afinidad']),
      afinidadEstimada: toOptionalNumber(item['afinidad_estimada'], 0, 10),
      prioridad: toOptionalText(item['prioridad']),
      rolColeccion: toOptionalText(item['rol_coleccion']),
      experiencia: toOptionalText(item['experiencia']),
      notas: toOptionalText(item['notas']),
      evidenciaPiel: toStringArray(item['evidencia_piel']),
      advertenciaExploracion: toOptionalText(item['advertencia_exploracion']),
      precioReferenciaClp: toOptionalNumber(
        item['precio_referencia_clp'],
        100,
        10000000
      ),
      investigacion: parseInvestigationMeta(item['investigacion']),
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
    territorios: parseTerritorios(parsed['territorios']),
    arquitecturaColeccion: parseArquitectura(parsed['arquitectura_coleccion']),
    sinergiasClave: parseSinergias(parsed['sinergias_clave']),
    materiasLaboratorio: parseMateriasLaboratorio(
      parsed['materias_laboratorio']
    ),
    huellaPreferencias: parseHuellaPreferencias(parsed['huella_preferencias']),
    proyectosColeccion: parseProyectosColeccion(parsed['proyectos_coleccion']),
    umbralesRendimiento: parseUmbralesRendimiento(
      parsed['umbrales_rendimiento']
    ),
    conceptosOriginales: parseConceptosOriginales(
      parsed['conceptos_originales']
    ),
    reglasAsesor: toStringArray(parsed['reglas_asesor']),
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
        afinidadEstimada: item.afinidadEstimada,
        prioridadOrigen: item.prioridad,
        rolColeccion: item.rolColeccion,
        experienciaOriginal: item.experiencia,
        notasOriginales: item.notas,
        evidenciaPiel: item.evidenciaPiel,
        advertenciaExploracion: item.advertenciaExploracion,
        precioReferenciaClp: item.precioReferenciaClp,
        investigacion: item.investigacion,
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
          formato: item.volumenMl !== null ? `${item.volumenMl} ml` : null,
          cantidadMl: item.volumenMl,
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
      changedUnedited = true;
    }

    if (
      item.concentracion &&
      existing.concentracion !== item.concentracion &&
      !edited.has('concentracion')
    ) {
      updated.concentracion = item.concentracion;
      changedUnedited = true;
    }

    if (item.marca && existing.marca !== item.marca && !edited.has('marca')) {
      updated.marca = item.marca;
      changedUnedited = true;
    }
    if (existing.afinidadOrigen !== item.afinidad) {
      updated.afinidadOrigen = item.afinidad;
      changedUnedited = true;
    }
    if ((existing.afinidadEstimada ?? null) !== item.afinidadEstimada) {
      updated.afinidadEstimada = item.afinidadEstimada;
      changedUnedited = true;
    }
    if (existing.prioridadOrigen !== item.prioridad) {
      updated.prioridadOrigen = item.prioridad;
      changedUnedited = true;
    }
    if ((existing.rolColeccion ?? null) !== item.rolColeccion) {
      updated.rolColeccion = item.rolColeccion;
      changedUnedited = true;
    }
    if (
      JSON.stringify(existing.evidenciaPiel ?? []) !==
      JSON.stringify(item.evidenciaPiel)
    ) {
      updated.evidenciaPiel = item.evidenciaPiel;
      changedUnedited = true;
    }
    if (
      (existing.advertenciaExploracion ?? null) !== item.advertenciaExploracion
    ) {
      updated.advertenciaExploracion = item.advertenciaExploracion;
      changedUnedited = true;
    }
    if ((existing.precioReferenciaClp ?? null) !== item.precioReferenciaClp) {
      updated.precioReferenciaClp = item.precioReferenciaClp;
      changedUnedited = true;
    }
    if (
      JSON.stringify(existing.investigacion ?? null) !==
      JSON.stringify(item.investigacion)
    ) {
      updated.investigacion = item.investigacion;
      changedUnedited = true;
    }
    if (
      item.fechaReferencia &&
      existing.fechaReferenciaOriginal !== item.fechaReferencia
    ) {
      updated.fechaReferenciaOriginal = item.fechaReferencia;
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

        // Si pasó a poseído/compra histórica y no tenía frasco registrado, crear/promover frasco
        if (
          mapped.propiedad === 'confirmada' ||
          mapped.propiedad === 'compra_historica'
        ) {
          const existingBottleIdx = nextBottles.findIndex(
            (b) => b.fraganciaId === existing.id
          );
          if (existingBottleIdx === -1) {
            nextBottles.push({
              id: `frasco_${existing.id}`,
              fraganciaId: existing.id,
              formato:
                item.volumenMl !== null ? `${item.volumenMl} ml` : null,
              cantidadMl: item.volumenMl,
              estado:
                mapped.propiedad === 'confirmada'
                  ? 'activo'
                  : 'historico_por_confirmar',
              fechaAdquisicionTexto: item.fechaReferencia,
              createdAt: nowIso,
              updatedAt: nowIso,
            });
          } else {
            const b = nextBottles[existingBottleIdx]!;
            nextBottles[existingBottleIdx] = {
              ...b,
              estado:
                mapped.propiedad === 'confirmada' &&
                b.estado === 'historico_por_confirmar'
                  ? 'activo'
                  : b.estado,
              cantidadMl:
                b.cantidadMl === null && item.volumenMl !== null
                  ? item.volumenMl
                  : b.cantidadMl,
              formato:
                b.formato === null && item.volumenMl !== null
                  ? `${item.volumenMl} ml`
                  : b.formato,
              updatedAt: nowIso,
            };
          }
        }
      }
    } else if (
      item.volumenMl !== null &&
      (updated.propiedad === 'confirmada' ||
        updated.propiedad === 'compra_historica')
    ) {
      const existingBottleIdx = nextBottles.findIndex(
        (b) => b.fraganciaId === existing.id
      );
      if (existingBottleIdx >= 0) {
        const b = nextBottles[existingBottleIdx]!;
        if (b.cantidadMl === null) {
          nextBottles[existingBottleIdx] = {
            ...b,
            cantidadMl: item.volumenMl,
            formato: b.formato ?? `${item.volumenMl} ml`,
            updatedAt: nowIso,
          };
        }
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

  // Sincronizar deseos públicos autorizados desde guia_regalos (limpiando auto-semillas obsoletas o recién compradas)
  const allowedGiftExternalIds = new Set(
    payload.guiaRegalos.map((g) => g.fraganciaIdExterno)
  );
  const fragByInternalId = new Map(nextFragrances.map((f) => [f.id, f]));

  const prunedWishes = nextWishes.filter((w) => {
    const isAutoSeeded = w.id === `wish_${w.fraganciaId}`;
    if (!isAutoSeeded) return true;
    const frag = fragByInternalId.get(w.fraganciaId);
    if (!frag || frag.descartado || frag.compraPorConfirmar) return false;
    if (frag.propiedad === 'confirmada') return false;
    if (
      payload.guiaRegalos.length > 0 &&
      frag.externalId &&
      !allowedGiftExternalIds.has(frag.externalId)
    ) {
      return false;
    }
    return true;
  });

  for (const g of payload.guiaRegalos) {
    const fIdx = byExternalKey.get(g.fraganciaIdExterno);
    if (fIdx === undefined) continue;
    const frag = nextFragrances[fIdx];
    if (
      !frag ||
      frag.descartado ||
      frag.compraPorConfirmar ||
      frag.propiedad === 'confirmada'
    ) {
      continue;
    }
    const existingWishIdx = prunedWishes.findIndex(
      (w) => w.fraganciaId === frag.id && w.estado === 'activo'
    );
    if (existingWishIdx === -1) {
      prunedWishes.push({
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
    } else if (prunedWishes[existingWishIdx]!.id === `wish_${frag.id}`) {
      const curr = prunedWishes[existingWishIdx]!;
      prunedWishes[existingWishIdx] = {
        ...curr,
        prioridad: g.prioridad,
        varianteSolicitada: g.varianteSolicitada,
        comentarioPublicoInvitado: g.comentarioInvitado,
        enlaceHttpsOpcional: g.enlaceHttps,
        updatedAt: nowIso,
      };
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
      territorios:
        payload.territorios.length > 0
          ? payload.territorios
          : (current.meta.territorios ?? []),
      arquitecturaColeccion:
        payload.arquitecturaColeccion.length > 0
          ? payload.arquitecturaColeccion
          : (current.meta.arquitecturaColeccion ?? []),
      sinergiasClave:
        payload.sinergiasClave.length > 0
          ? payload.sinergiasClave
          : (current.meta.sinergiasClave ?? []),
      materiasLaboratorio:
        payload.materiasLaboratorio.length > 0
          ? payload.materiasLaboratorio
          : (current.meta.materiasLaboratorio ?? []),
      huellaPreferencias:
        payload.huellaPreferencias.length > 0
          ? payload.huellaPreferencias
          : (current.meta.huellaPreferencias ?? []),
      proyectosColeccion:
        payload.proyectosColeccion.length > 0
          ? payload.proyectosColeccion
          : (current.meta.proyectosColeccion ?? []),
      umbralesRendimiento:
        payload.umbralesRendimiento.length > 0
          ? payload.umbralesRendimiento
          : (current.meta.umbralesRendimiento ?? []),
      conceptosOriginales:
        payload.conceptosOriginales.length > 0
          ? payload.conceptosOriginales
          : (current.meta.conceptosOriginales ?? []),
      reglasAsesor:
        payload.reglasAsesor.length > 0
          ? payload.reglasAsesor
          : (current.meta.reglasAsesor ?? []),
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
    wishes: prunedWishes,
    evidences: nextEvidences,
  };

  return { nextSnapshot, report };
}
