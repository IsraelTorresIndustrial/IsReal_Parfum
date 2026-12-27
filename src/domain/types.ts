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
  'otro',
] as const;

export type EstadoOrigen = (typeof KNOWN_ESTADOS_ORIGEN)[number];

export type PropiedadEstado =
  | 'confirmada'
  | 'compra_historica'
  | 'por_confirmar'
  | 'desconocida'
  | 'no_poseido';

export type EjeSensorial =
  | 'frescor'
  | 'dulzor'
  | 'maderas'
  | 'especias'
  | 'resinas'
  | 'densidad';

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
  prioridadOrigen: string | null;
  experienciaOriginal: string | null;
  notasOriginales: string | null;
  confianzaOrigen: string | null;
  fechaReferenciaOriginal: string | null;
  requiereRevisionNombre: boolean;
  requiereRevisionEstado: boolean;
  compraPorConfirmar: boolean;
  esSugerenciaAsistente: boolean;
  descartado: boolean;
  camposEditadosManualmente: string[];
  ejesSensoriales: Partial<Record<EjeSensorial, number>>;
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
  versionOrigen: string | null;
  fechaCorteOrigen: string | null;
  preferenciasOrigen: unknown | null;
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
