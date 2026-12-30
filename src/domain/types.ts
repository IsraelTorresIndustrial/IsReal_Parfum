export type StoreMode = 'personal' | 'demo';

export const KNOWN_ESTADOS_ORIGEN = [
  'poseido',
  'compra_reportada',
  'probado_no_compra_confirmada',
  'compra_intencionada',
  'probado_baja_afinidad',
  'interes_probar',
  'probado_nombre_incierto',
  'candidato_historico_asistente',
  'investigacion_chatgpt',
  'otro',
] as const;

export type EstadoOrigen = (typeof KNOWN_ESTADOS_ORIGEN)[number];

export type PropiedadEstado =
  | 'confirmada'
  | 'compra_historica'
  | 'por_confirmar'
  | 'desconocida'
  | 'no_poseido';

/** 6 grandes ejes Macro del Radar y del Atlas */
export type EjeSensorial =
  | 'frescor'
  | 'dulzor'
  | 'maderas'
  | 'especias'
  | 'resinas'
  | 'densidad';

/** 12 matices Micro para análisis fino de cada perfume */
export type MatizMicro =
  | 'citrico'
  | 'acuatico'
  | 'aromatico_verde'
  | 'frutal'
  | 'floral_iris'
  | 'vainilla_gourmand'
  | 'ambar_calido'
  | 'madera_fresca'
  | 'bosque_musgo_vetiver'
  | 'especias_frias'
  | 'cuero_gamuza'
  | 'incienso_humo';

/** 11 acordes cuantitativos de la Matriz Olfativa (escala ordinal 0..5) */
export type AcordeMatrizKey =
  | 'acuatico'
  | 'verde'
  | 'frutal'
  | 'citrico'
  | 'dulce'
  | 'cremoso'
  | 'madera'
  | 'musgo_tierra'
  | 'especias'
  | 'floral'
  | 'resinas_cuero';

export interface OlfactoryPyramid {
  salida: string[];
  corazon: string[];
  fondo: string[];
}

/**
 * Perfil de referencia comercial/catálogo (NUNCA se confunde con percepción personal en piel).
 * Permite superponer en el gráfico de radar la silueta documentada frente a la vivencia real del dueño.
 */
export interface ReferenceOlfactoryProfile {
  fuente: string;
  fechaConsulta: string | null;
  concentracionOficial: string | null;
  familiaOlfativa: string | null;
  inspiracionReferencia?: string | null;
  acordesPrincipales: string[];
  piramide: OlfactoryPyramid;
  macro: Partial<Record<EjeSensorial, number>>;
  micro: Partial<Record<MatizMicro, number>>;
  /** Matriz ordinal 0..5 de 11 acordes para cálculo de similitud/redundancia (estimación editorial, no fórmula química). */
  acordesMatriz?: Partial<Record<AcordeMatrizKey, number>>;
  /** Valoración comunitaria de duración sobre 10 (ej. Parfumo), NO horas. */
  duracionComunitaria?: number | null;
  /** Valoración comunitaria de estela sobre 10 (ej. Parfumo), NO distancia. */
  estelaComunitaria?: number | null;
  /** Nota sobre cantidad o tamaño de muestra de valoraciones externas. */
  valoracionesExternas?: string | null;
}

export interface OlfactoryTerritory {
  id: string;
  nombre: string;
  descripcion: string;
  referencias: string[];
  color?: string;
}

export interface CollectionArchitectureSlot {
  rol: string;
  perfume: string;
  fraganciaIdExterno?: string | null;
  estado: 'en_coleccion' | 'prioridad_compra' | 'por_decidir' | 'postergado';
  nota: string;
}

export interface OlfactorySynergy {
  combinacion: string;
  referencias: string[];
  interpretacion: string;
  tipo: 'afinidad' | 'exploracion' | 'alerta';
}

export interface LabRawMaterial {
  nombre: string;
  prioridad: 'Muy alta' | 'Alta' | 'Media-alta' | 'Experimental';
  objetivo: string;
  nota?: string | null;
}

export interface PreferenceFootprintItem {
  dimension: string;
  puntaje: number;
  tipo: 'afinidad' | 'neutral' | 'evitar';
}

export interface CollectionFamilyProject {
  familia: string;
  descripcion: string;
  estrategia: string;
  fraganciaIdsExternos: string[];
}

export interface PerformanceThreshold {
  variable: string;
  aceptable: string;
  excelente: string;
}

export interface OriginalPerfumeConcept {
  nombre: string;
  territorio: string;
  notas: string[];
  descripcion: string;
}

export interface StructuredPreferences {
  principales: string[];
  exploracion: string[];
  evitar: string[];
  contrasteDulce: string | null;
  presupuesto: string | null;
  regalo: string | null;
}

export type TipoDescriptor =
  | 'materia_prima'
  | 'nota_comercial'
  | 'percepcion_personal';

export interface DescriptorVinculado {
  termino: string;
  tipo: TipoDescriptor;
  fuente: string;
  fechaConsulta?: string | null;
  versionExacta?: string | null;
}

export type InvestigationGroupId =
  | 'amaderados_bosque'
  | 'elegantes_versatiles'
  | 'cuero_dulzor'
  | 'frescos_acuaticos';

export interface FragranceInvestigationMeta {
  grupo: InvestigationGroupId;
  grupoLabel: string;
  orden: number;
  prioridadInvestigacion: 'muy_alta' | 'alta' | 'media' | 'secundaria';
  /** Puntaje predictivo de compatibilidad estimado por IA (0..10), NO valoración comunitaria ni prueba en piel. */
  puntajePredictivoIa?: number | null;
  topVisitaPosicion?: number | null;
  tiendaReferencia?: string | null;
  agotadoReferencia?: boolean;
  notaInvestigacion?: string | null;
}

export interface Fragrance {
  id: string;
  externalSource: string;
  externalId: string | null;
  marca: string | null;
  nombre: string;
  version: string | null;
  concentracion: string | null;
  procedencia: string | null;
  aliases: string[];
  estadoOrigen: EstadoOrigen;
  estadoOrigenRaw: string;
  propiedad: PropiedadEstado;
  afinidadOrigen: string | null;
  /** Estimación editorial numérica sobre 10 basada en comentarios del propietario (null si falta evidencia). */
  afinidadEstimada?: number | null;
  prioridadOrigen: string | null;
  /** Rol o función dentro de la colección (ej. Firma profesional, Diario alternativo, Noche cálida). */
  rolColeccion?: string | null;
  experienciaOriginal: string | null;
  notasOriginales: string | null;
  /** Evidencia real observada en piel o uso cotidiano (separada de reseñas externas). */
  evidenciaPiel?: string[];
  /** Advertencia explícita para candidatos a probar en decant y no comprar a ciegas. */
  advertenciaExploracion?: string | null;
  /** Precio de compra o referencia confirmado en moneda local (null si no consta). */
  precioReferenciaClp?: number | null;
  /** Metadatos de investigación cuando el perfume forma parte del espacio /investigar para consultar en perfumería. */
  investigacion?: FragranceInvestigationMeta | null;
  confianzaOrigen: string | null;
  fechaReferenciaOriginal: string | null;
  requiereRevisionNombre: boolean;
  requiereRevisionEstado: boolean;
  compraPorConfirmar: boolean;
  esSugerenciaAsistente: boolean;
  descartado: boolean;
  camposEditadosManualmente: string[];
  /** Calificaciones personales del dueño (Macro 1..5). Vacío si no ha calificado. */
  ejesSensoriales: Partial<Record<EjeSensorial, number>>;
  /** Calificaciones personales finas del dueño (Micro 1..5). */
  maticesMicro?: Partial<Record<MatizMicro, number>>;
  /** Perfil de referencia documentado de catálogo (separado de la percepción personal). */
  perfilReferencia?: ReferenceOlfactoryProfile | null;
  descriptores: DescriptorVinculado[];
  createdAt: string;
  updatedAt: string;
}

export type EstadoFrasco =
  | 'activo'
  | 'historico_por_confirmar'
  | 'agotado'
  | 'compra_por_confirmar';

export interface Bottle {
  id: string;
  fraganciaId: string;
  formato: string | null;
  /** null = desconocido, 0 = agotado/cero (distintos según docs/DATOS.md) */
  cantidadMl: number | null;
  estado: EstadoFrasco;
  fechaAdquisicionTexto: string | null;
  createdAt: string;
  updatedAt: string;
}

export type SoportePrueba = 'piel' | 'papel' | 'sin_registrar';
export type ClimaPrueba = 'frio' | 'templado' | 'calido';
export type EtapaObservacion = 'salida' | 'evolucion' | 'secado';
export type NivelEstela = 'intima' | 'moderada' | 'amplia';
export type NivelProyeccion = 'corta' | 'media' | 'alta';

export interface Trial {
  id: string;
  fraganciaId: string;
  fechaInicio: string;
  zonaHoraria: string;
  soporte: SoportePrueba;
  clima: ClimaPrueba | null;
  aireAcondicionado: boolean | null;
  ocasion: string | null;
  estado: 'abierto' | 'cerrado';
  createdAt: string;
  updatedAt: string;
}

export interface Observation {
  id: string;
  ensayoId: string;
  fraganciaId: string;
  instante: string;
  orden: number;
  etapa: EtapaObservacion;
  frase: string;
  gusto: number | null;
  estela: NivelEstela | null;
  proyeccion: NivelProyeccion | null;
  ultimaDeteccionHoras: number | null;
  createdAt: string;
  updatedAt: string;
}

export type IntencionDeseo = 'probar' | 'comprar' | 'recibir_regalo';
export type PrioridadDeseo = 'alta' | 'media' | 'exploratoria';
export type EstadoDeseo = 'activo' | 'comprado' | 'pausado';

export interface Wish {
  id: string;
  fraganciaId: string;
  intencion: IntencionDeseo;
  prioridad: PrioridadDeseo;
  varianteSolicitada: string | null;
  estado: EstadoDeseo;
  /** Por defecto falso (docs/DATOS.md e ir-regalos) */
  compartirEnRegalos: boolean;
  confirmadoParaRegalo: boolean;
  /** Comentario público independiente de notas y observaciones privadas */
  comentarioPublicoInvitado: string;
  enlaceHttpsOpcional: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Evidence {
  id: string;
  fraganciaId: string;
  origen: string;
  fecha: string;
  campo: string;
  valor: string;
  esInferencia: boolean;
  confianza: string | null;
  revisada: boolean;
}

export interface TrialDraft {
  key: string; // fraganciaId o '__nueva__'
  fraganciaId: string | null;
  ensayoId: string | null;
  nombreNuevaFragancia: string;
  marcaNuevaFragancia: string;
  versionNuevaFragancia: string;
  soporte: SoportePrueba;
  etapa: EtapaObservacion;
  instante: string;
  frase: string;
  clima: ClimaPrueba | null;
  aireAcondicionado: boolean | null;
  ocasion: string;
  gusto: number | null;
  estela: NivelEstela | null;
  proyeccion: NivelProyeccion | null;
  ultimaDeteccionHoras: string;
  updatedAt: string;
}

export interface ProfileMeta {
  id: 'profile_meta';
  schemaVersion: 1;
  nombrePropietario?: string | null;
  mercado?: string | null;
  moneda?: string | null;
  versionOrigen: string | null;
  fechaCorteOrigen: string | null;
  preferenciasOrigen: unknown | null;
  preferenciasEstructuradas?: StructuredPreferences | null;
  territorios?: OlfactoryTerritory[];
  arquitecturaColeccion?: CollectionArchitectureSlot[];
  sinergiasClave?: OlfactorySynergy[];
  materiasLaboratorio?: LabRawMaterial[];
  huellaPreferencias?: PreferenceFootprintItem[];
  proyectosColeccion?: CollectionFamilyProject[];
  umbralesRendimiento?: PerformanceThreshold[];
  conceptosOriginales?: OriginalPerfumeConcept[];
  reglasAsesor?: string[];
  pendientesOrigen?: string[];
  fuentesOrigen?: string[];
  ultimaImportacionAt: string | null;
  updatedAt: string;
}

export interface LabSnapshot {
  schemaVersion: 1;
  exportedAt: string;
  mode: StoreMode;
  meta: ProfileMeta;
  fragrances: Fragrance[];
  bottles: Bottle[];
  trials: Trial[];
  observations: Observation[];
  wishes: Wish[];
  evidences: Evidence[];
  drafts: TrialDraft[];
}

export interface ImportFieldConflict {
  fraganciaId: string;
  externalId: string;
  nombreActual: string;
  campo: 'nombre' | 'experienciaOriginal' | 'notasOriginales' | 'estadoOrigen';
  valorManualActual: string | null;
  valorArchivoEntrante: string | null;
}

export interface ImportReport {
  added: number;
  matched: number;
  updatedUnedited: number;
  skippedDiscarded: number;
  conflicts: ImportFieldConflict[];
  unknownStates: Array<{ id: string; nombre: string; rawState: string }>;
  reviewRequiredCount: number;
}

export interface PublicGiftProjectionItem {
  idPublico: string;
  nombre: string;
  marca: string | null;
  version: string | null;
  formatoSolicitado: string | null;
  prioridadPublica: 'Alta' | 'Media' | 'Exploratoria';
  comentarioParaInvitado: string;
  enlaceHttps: string | null;
}
