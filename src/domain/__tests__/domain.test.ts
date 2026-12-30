import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  applyValidatedImportToSnapshot,
  ImportValidationError,
  validateProfileJsonString,
} from '../importer';
import {
  buildPublicGiftProjection,
  renderShareableGiftPrompt,
  renderStandaloneGiftGuideHtml,
} from '../gifts';
import {
  classifyPerfumeTypes,
  computeOptionalAdvisorScore,
  computeProfileSimilarity,
  formatAfinidadLabel,
} from '../radar';
import {
  buildFragranceSummaries,
  DEFAULT_COLLECTION_FILTERS,
  filterAndSortSummaries,
} from '../search';
import {
  ATLAS_GLOSSARY,
  buildComparisonMatrix,
  buildContextualLearningQuestion,
  findAtlasLinkedFragrances,
} from '../learning';
import {
  clearStoreData,
  createEmptySnapshot,
  loadSnapshot,
  LocalStorageRejectedError,
  parseAndValidateBackupJson,
  saveDraftEntry,
  saveSnapshotTransactional,
  setSimulatedStorageFailure,
} from '../../storage/indexeddb';
import type { Observation, Trial, TrialDraft, Wish } from '../types';

const SAMPLE_IMPORT_JSON = JSON.stringify({
  version: 'test-1',
  fecha_corte: '2026-12',
  preferencias: { familias: ['amaderados', 'botánicos'] },
  fragancias: [
    {
      id: 'f-1',
      nombre: 'Herbario de lluvia',
      estado: 'poseido',
      experiencia: 'MARCADOR_PRIVADO_SECRETO_991 salida húmeda y fresca.',
      notas: 'Nota privada interna MARCADOR_PRIVADO_SECRETO_991',
      fecha_referencia: '2024-2025',
    },
    {
      id: 'f-2',
      nombre: 'Té del bosque',
      estado: 'interes_probar',
      experiencia: 'Hojas secas y ciprés.',
    },
    {
      id: 'f-3',
      nombre: 'Ámbar anunciado',
      estado: 'compra_intencionada',
      experiencia: 'Compra pendiente de confirmar.',
    },
    {
      id: 'f-4',
      nombre: 'Sugerencia histórica',
      estado: 'candidato_historico_asistente',
      experiencia: 'Propuesta antigua.',
    },
    {
      id: 'f-5',
      nombre: 'Muestra con estado experimental',
      estado: 'estado_no_catalogado',
    },
  ],
});

describe('IsReal Parfum · Dominio, Importación, Persistencia y Privacidad', () => {
  beforeEach(async () => {
    setSimulatedStorageFailure(false);
    await clearStoreData('personal');
    await clearStoreData('demo');
  });

  it('mantiene almacenes personal y demo estrictamente separados', async () => {
    const payload = validateProfileJsonString(SAMPLE_IMPORT_JSON);
    const demoEmpty = await loadSnapshot('demo');
    const { nextSnapshot } = applyValidatedImportToSnapshot(
      demoEmpty,
      payload,
      'demo'
    );
    await saveSnapshotTransactional('demo', nextSnapshot);

    const personalLoaded = await loadSnapshot('personal');
    const demoLoaded = await loadSnapshot('demo');

    expect(personalLoaded.fragrances).toHaveLength(0);
    expect(demoLoaded.fragrances).toHaveLength(5);
  });

  it('ejecuta doble importación sin duplicados, respeta ediciones manuales y no resucita descartados', async () => {
    const payload = validateProfileJsonString(SAMPLE_IMPORT_JSON);
    const initial = createEmptySnapshot('personal');

    const first = applyValidatedImportToSnapshot(initial, payload);
    expect(first.report.added).toBe(5);
    expect(first.report.unknownStates).toHaveLength(1);
    expect(first.report.unknownStates[0]?.rawState).toBe('estado_no_catalogado');

    // Segunda importación idéntica: cero altas, cero duplicados
    const second = applyValidatedImportToSnapshot(first.nextSnapshot, payload);
    expect(second.report.added).toBe(0);
    expect(second.report.matched).toBe(5);
    expect(second.nextSnapshot.fragrances).toHaveLength(5);

    // Edición manual de nombre + descarte de un registro
    const modified = structuredClone(second.nextSnapshot);
    const firstFrag = modified.fragrances[0]!;
    firstFrag.nombre = 'Herbario de lluvia (Edición personal)';
    firstFrag.camposEditadosManualmente = ['nombre'];
    modified.fragrances[3]!.descartado = true;

    const third = applyValidatedImportToSnapshot(modified, payload);
    expect(third.report.added).toBe(0);
    expect(third.report.skippedDiscarded).toBe(1);
    expect(third.report.conflicts).toHaveLength(1);
    expect(third.report.conflicts[0]?.campo).toBe('nombre');
    expect(third.nextSnapshot.fragrances[0]?.nombre).toBe(
      'Herbario de lluvia (Edición personal)'
    );
    expect(third.nextSnapshot.fragrances[3]?.descartado).toBe(true);
  });

  it('rechaza JSON roto o con IDs repetidos sin escritura parcial', async () => {
    expect(() => validateProfileJsonString('{ json_roto ')).toThrow(
      ImportValidationError
    );

    const dupJson = JSON.stringify({
      version: '1',
      fragancias: [
        { id: 'dup-1', nombre: 'Uno', estado: 'poseido' },
        { id: 'dup-1', nombre: 'Dos', estado: 'interes_probar' },
      ],
    });
    expect(() => validateProfileJsonString(dupJson)).toThrow(/duplicado/i);

    const loaded = await loadSnapshot('personal');
    expect(loaded.fragrances).toHaveLength(0);
  });

  it('busca ignorando tildes y mayúsculas ("te" encuentra "Té del bosque") y combina filtros', () => {
    const payload = validateProfileJsonString(SAMPLE_IMPORT_JSON);
    const { nextSnapshot } = applyValidatedImportToSnapshot(
      createEmptySnapshot('personal'),
      payload
    );
    const summaries = buildFragranceSummaries(
      nextSnapshot.fragrances,
      [],
      [],
      []
    );

    // Por defecto candidato_historico_asistente queda separado (4 visibles de 5)
    const defaultList = filterAndSortSummaries(
      summaries,
      DEFAULT_COLLECTION_FILTERS
    );
    expect(defaultList).toHaveLength(4);

    // Buscar "te" encuentra "Té del bosque"
    const searchTe = filterAndSortSummaries(summaries, {
      ...DEFAULT_COLLECTION_FILTERS,
      query: 'te',
    });
    expect(searchTe.some((s) => s.fragrance.nombre === 'Té del bosque')).toBe(
      true
    );

    // compra_intencionada NO aparece en poseídos confirmados
    const owned = filterAndSortSummaries(summaries, {
      ...DEFAULT_COLLECTION_FILTERS,
      propiedad: 'poseidos',
    });
    expect(owned).toHaveLength(1);
    expect(owned[0]?.fragrance.nombre).toBe('Herbario de lluvia');
  });

  it('soporta ensayo que atraviesa medianoche, edición, borradores por fragancia y respaldo íntegro', async () => {
    const payload = validateProfileJsonString(SAMPLE_IMPORT_JSON);
    const { nextSnapshot } = applyValidatedImportToSnapshot(
      createEmptySnapshot('personal'),
      payload
    );
    const targetFrag = nextSnapshot.fragrances[1]!; // Té del bosque

    const trial: Trial = {
      id: 'ensayo-medianoche-1',
      fraganciaId: targetFrag.id,
      fechaInicio: '2026-12-26T23:20',
      zonaHoraria: 'America/Santiago',
      soporte: 'piel',
      clima: 'templado',
      aireAcondicionado: false,
      ocasion: 'Lectura nocturna',
      estado: 'abierto',
      createdAt: '2026-12-26T23:20:00.000Z',
      updatedAt: '2026-12-27T08:10:00.000Z',
    };

    const obsSalida: Observation = {
      id: 'obs-1',
      ensayoId: trial.id,
      fraganciaId: targetFrag.id,
      instante: '2026-12-26T23:20',
      orden: 1,
      etapa: 'salida',
      frase: 'Salida de hojas húmedas y humo suave.',
      gusto: 4,
      estela: 'moderada',
      proyeccion: 'media',
      ultimaDeteccionHoras: null,
      createdAt: '2026-12-26T23:20:00.000Z',
      updatedAt: '2026-12-26T23:20:00.000Z',
    };

    const obsSecadoAlDiaSiguiente: Observation = {
      id: 'obs-2',
      ensayoId: trial.id,
      fraganciaId: targetFrag.id,
      instante: '2026-12-27T08:10',
      orden: 2,
      etapa: 'secado',
      frase: 'A la mañana siguiente permanece un cedro limpio a ras de piel.',
      gusto: 5,
      estela: 'intima',
      proyeccion: 'corta',
      ultimaDeteccionHoras: 8.5,
      createdAt: '2026-12-27T08:10:00.000Z',
      updatedAt: '2026-12-27T08:10:00.000Z',
    };

    nextSnapshot.trials.push(trial);
    nextSnapshot.observations.push(obsSalida, obsSecadoAlDiaSiguiente);

    // Distinguir null (desconocido) de 0 (agotado) en frascos
    nextSnapshot.bottles.push({
      id: 'frasco-cero',
      fraganciaId: targetFrag.id,
      formato: 'Decant 5 ml',
      cantidadMl: 0,
      estado: 'agotado',
      fechaAdquisicionTexto: '2026',
      createdAt: '2026-12-26T00:00:00.000Z',
      updatedAt: '2026-12-26T00:00:00.000Z',
    });

    await saveSnapshotTransactional('personal', nextSnapshot);

    const draft: TrialDraft = {
      key: targetFrag.id,
      fraganciaId: targetFrag.id,
      ensayoId: trial.id,
      nombreNuevaFragancia: '',
      marcaNuevaFragancia: '',
      versionNuevaFragancia: '',
      soporte: 'piel',
      etapa: 'evolucion',
      instante: '2026-12-27T01:00',
      frase: 'Borrador pendiente asociado a Té del bosque',
      clima: null,
      aireAcondicionado: null,
      ocasion: '',
      gusto: null,
      estela: null,
      proyeccion: null,
      ultimaDeteccionHoras: '',
      updatedAt: '2026-12-27T01:00:00.000Z',
    };
    await saveDraftEntry('personal', draft);

    const reloaded = await loadSnapshot('personal');
    expect(reloaded.trials).toHaveLength(1);
    expect(reloaded.observations).toHaveLength(2);
    expect(reloaded.drafts.find((d) => d.key === targetFrag.id)?.frase).toContain(
      'Té del bosque'
    );

    // Exportar y restaurar en almacén limpio conservando mismos IDs y distinción null vs 0
    const exportedJson = JSON.stringify(reloaded);
    await clearStoreData('personal');
    expect((await loadSnapshot('personal')).fragrances).toHaveLength(0);

    const parsedBackup = parseAndValidateBackupJson(exportedJson, 'personal');
    await saveSnapshotTransactional('personal', parsedBackup);
    const restored = await loadSnapshot('personal');

    expect(restored.fragrances.map((f) => f.id)).toEqual(
      reloaded.fragrances.map((f) => f.id)
    );
    expect(
      restored.bottles.find((b) => b.id === 'frasco-cero')?.cantidadMl
    ).toBe(0);
    expect(
      restored.bottles.find((b) => b.id !== 'frasco-cero')?.cantidadMl
    ).toBeNull();
  });

  it('exporta guía de regalos sin filtraciones privadas, excluye compra_intencionada y retira desmarcados', () => {
    const payload = validateProfileJsonString(SAMPLE_IMPORT_JSON);
    const { nextSnapshot } = applyValidatedImportToSnapshot(
      createEmptySnapshot('personal'),
      payload
    );

    const fragPoseidaConSecreto = nextSnapshot.fragrances[0]!; // tiene MARCADOR_PRIVADO_SECRETO_991
    const fragDeseada = nextSnapshot.fragrances[1]!; // Té del bosque
    const fragCompraIntencionada = nextSnapshot.fragrances[2]!; // compra_intencionada

    const wishes: Wish[] = [
      {
        id: 'w-1',
        fraganciaId: fragDeseada.id,
        intencion: 'recibir_regalo',
        prioridad: 'alta',
        varianteSolicitada: 'Eau de Toilette · 50 ml',
        estado: 'activo',
        compartirEnRegalos: true,
        confirmadoParaRegalo: true,
        comentarioPublicoInvitado: 'Ideal en formato de 50 ml.',
        enlaceHttpsOpcional: 'https://ejemplo.cl/te-del-bosque',
        createdAt: '2026-12-27T00:00:00.000Z',
        updatedAt: '2026-12-27T00:00:00.000Z',
      },
      {
        id: 'w-2',
        fraganciaId: fragPoseidaConSecreto.id,
        intencion: 'recibir_regalo',
        prioridad: 'media',
        varianteSolicitada: 'Repuesto 100 ml',
        estado: 'activo',
        compartirEnRegalos: true,
        confirmadoParaRegalo: true,
        comentarioPublicoInvitado: 'Comentario público limpio sin notas internas.',
        enlaceHttpsOpcional: 'http://inseguro-no-permitido.cl',
        createdAt: '2026-12-27T00:00:00.000Z',
        updatedAt: '2026-12-27T00:00:00.000Z',
      },
      {
        id: 'w-3',
        fraganciaId: fragCompraIntencionada.id,
        intencion: 'recibir_regalo',
        prioridad: 'alta',
        varianteSolicitada: '100 ml',
        estado: 'activo',
        compartirEnRegalos: true,
        confirmadoParaRegalo: true,
        comentarioPublicoInvitado: 'No debe salir porque es compra_intencionada.',
        enlaceHttpsOpcional: null,
        createdAt: '2026-12-27T00:00:00.000Z',
        updatedAt: '2026-12-27T00:00:00.000Z',
      },
    ];

    const projection = buildPublicGiftProjection(
      wishes,
      nextSnapshot.fragrances
    );
    expect(projection).toHaveLength(2);
    expect(
      projection.some((p) => p.nombre === fragCompraIntencionada.nombre)
    ).toBe(false);
    // El vínculo http:// inseguro es descartado
    expect(
      projection.find((p) => p.nombre === fragPoseidaConSecreto.nombre)
        ?.enlaceHttps
    ).toBeNull();

    const html = renderStandaloneGiftGuideHtml(projection);
    expect(html).not.toContain('MARCADOR_PRIVADO_SECRETO_991');
    expect(html).not.toContain('<script');
    expect(html).toContain('Té del bosque');

    // Al desmarcar deseo y exportar de nuevo, desaparece en la nueva copia
    wishes[0]!.compartirEnRegalos = false;
    const updatedHtml = renderStandaloneGiftGuideHtml(
      buildPublicGiftProjection(wishes, nextSnapshot.fragrances)
    );
    expect(updatedHtml).not.toContain('Té del bosque');
    expect(updatedHtml).not.toContain('MARCADOR_PRIVADO_SECRETO_991');
  });

  it('reporta error accionable ante rechazo simulado de almacenamiento sin escritura falsa', async () => {
    setSimulatedStorageFailure(true);
    const snap = createEmptySnapshot('personal');
    await expect(saveSnapshotTransactional('personal', snap)).rejects.toThrow(
      LocalStorageRejectedError
    );
  });

  it('preserva orden cronológico por sub-orden en el mismo minuto y valida invariantes de aprendizaje/Atlas', () => {
    const payload = validateProfileJsonString(SAMPLE_IMPORT_JSON);
    const { nextSnapshot } = applyValidatedImportToSnapshot(
      createEmptySnapshot('personal'),
      payload
    );
    const f1 = nextSnapshot.fragrances[0]!;
    const f2 = nextSnapshot.fragrances[1]!;
    f2.ejesSensoriales = { frescor: 4, dulzor: 2 };

    const trial: Trial = {
      id: 'tr-same-min',
      fraganciaId: f2.id,
      fechaInicio: '2026-12-27T20:15',
      zonaHoraria: 'America/Santiago',
      soporte: 'papel',
      clima: 'templado',
      aireAcondicionado: null,
      ocasion: null,
      estado: 'cerrado',
      createdAt: '2026-12-27T20:15:00.000Z',
      updatedAt: '2026-12-27T20:15:00.000Z',
    };
    const obs1: Observation = {
      id: 'o-1',
      ensayoId: trial.id,
      fraganciaId: f2.id,
      instante: '2026-12-27T20:15',
      orden: 1,
      etapa: 'salida',
      frase: 'Primera impresión en papel con té negro.',
      gusto: 4,
      estela: null,
      proyeccion: null,
      ultimaDeteccionHoras: null,
      createdAt: '2026-12-27T20:15:00.000Z',
      updatedAt: '2026-12-27T20:15:00.000Z',
    };
    const obs2: Observation = {
      id: 'o-2',
      ensayoId: trial.id,
      fraganciaId: f2.id,
      instante: '2026-12-27T20:15',
      orden: 2,
      etapa: 'secado',
      frase: 'Secado de cedro limpio.',
      gusto: 5,
      estela: null,
      proyeccion: null,
      ultimaDeteccionHoras: 5,
      createdAt: '2026-12-27T20:15:00.000Z',
      updatedAt: '2026-12-27T20:15:00.000Z',
    };

    const summaries = buildFragranceSummaries(
      [f1, f2],
      [trial],
      [obs1, obs2],
      []
    );
    const s2 = summaries.find((s) => s.fragrance.id === f2.id)!;

    // Al ordenar ascendente por instante + orden, Salida siempre precede a Secado
    const asc = [...s2.observations].sort((a, b) => {
      const cmp = a.instante.localeCompare(b.instante);
      return cmp !== 0 ? cmp : a.orden - b.orden;
    });
    expect(asc[0]?.etapa).toBe('salida');
    expect(asc[1]?.etapa).toBe('secado');

    // Pregunta contextual cuando todas las pruebas fueron en papel
    const prompt = buildContextualLearningQuestion(s2);
    expect(prompt.pregunta).toContain('papel a la piel');

    // Comparador detecta soportes distintos sin inventar causalidad
    const cmpMatrix = buildComparisonMatrix(summaries);
    expect(cmpMatrix.columns).toHaveLength(2);
    expect(cmpMatrix.diferenciasObservadas).toContain('soportes distintos');

    // Glosario vincula evidencia de Té
    const teEntry = ATLAS_GLOSSARY.find((g) => g.id === 'te-hojas')!;
    const linked = findAtlasLinkedFragrances(teEntry, summaries);
    expect(linked.some((l) => l.fragrance.id === f2.id)).toBe(true);
  });

  it('importa preferencias estructuradas, pendientes, perfil_referencia Macro/Micro y genera prompt de regalos sin filtraciones', () => {
    const enrichedJson = JSON.stringify({
      version: '1.1.0',
      fecha_corte: '2026-12-27',
      nombre: 'Usuario Sintético',
      mercado: 'Chile',
      moneda: 'CLP',
      preferencias: {
        principales: ['fresco acuático', 'limpio'],
        exploracion: ['bosque', 'té'],
        evitar: ['humo', 'tabaco'],
      },
      pendientes: ['Confirmar frasco pendiente'],
      fragancias: [
        {
          id: 'e-1',
          nombre: 'Herbario Sintético',
          estado: 'poseido',
          afinidad: 'muy_alta',
          experiencia: 'MARCADOR_PRIVADO_PROMPT_88',
          perfil_referencia: {
            fuente: 'Catálogo sintético',
            fecha_consulta: '2026-12-27',
            concentracion_oficial: 'EDP',
            familia_olfativa: 'Verde',
            acordes_principales: ['Verde', 'Cítrico'],
            piramide: {
              salida: ['Bergamota'],
              corazon: ['Té verde'],
              fondo: ['Cedro'],
            },
            macro: { frescor: 4.5, maderas: 3.5 },
            micro: { citrico: 4.2, aromatico_verde: 4.8 },
          },
        },
      ],
    });

    const payload = validateProfileJsonString(enrichedJson);
    const { nextSnapshot } = applyValidatedImportToSnapshot(
      createEmptySnapshot('personal'),
      payload
    );

    expect(nextSnapshot.meta.preferenciasEstructuradas?.principales).toEqual([
      'fresco acuático',
      'limpio',
    ]);
    expect(nextSnapshot.meta.pendientesOrigen).toEqual([
      'Confirmar frasco pendiente',
    ]);
    expect(nextSnapshot.fragrances[0]?.perfilReferencia?.macro.frescor).toBe(
      4.5
    );
    expect(
      nextSnapshot.fragrances[0]?.perfilReferencia?.micro.aromatico_verde
    ).toBe(4.8);
    expect(formatAfinidadLabel('muy_alta')).toBe('Muy alta');

    // Ponderación opcional v2.2 (30/20/20/15/10/5): nunca inventa total si falta un componente
    const incomplete = computeOptionalAdvisorScore({
      afinidad: 9,
      duracion: 8,
      proyeccionEstela: null,
      calidadPrecio: 9,
      diferenciacion: 8,
      versatilidad: 8,
    });
    expect(incomplete.totalPonderado).toBeNull();
    expect(incomplete.faltantes).toContain('Proyección y estela (20%)');

    const complete = computeOptionalAdvisorScore({
      afinidad: 9.5,
      duracion: 8.4,
      proyeccionEstela: 8.1,
      calidadPrecio: 9.5,
      diferenciacion: 9,
      versatilidad: 9,
    });
    expect(complete.totalPonderado).toBe(8.9);

    // Prompt compartible de regalos no filtra notas privadas
    const prompt = renderShareableGiftPrompt(
      [],
      nextSnapshot.fragrances,
      nextSnapshot.meta
    );
    expect(prompt).toContain('Herbario Sintético');
    expect(prompt).toContain('Evitar estrictamente: humo, tabaco');
    expect(prompt).not.toContain('MARCADOR_PRIVADO_PROMPT_88');

    // Clasificación por tipos de perfume y filtro combinado Mis perfumes + tipo
    const types = classifyPerfumeTypes(nextSnapshot.fragrances[0]!);
    expect(types).toContain('amaderado_verde');
    expect(types).toContain('citrico_limpio');

    const sums = buildFragranceSummaries(nextSnapshot.fragrances, [], [], []);
    const filteredMiosVerde = filterAndSortSummaries(sums, {
      ...DEFAULT_COLLECTION_FILTERS,
      propiedad: 'mios',
      tipos: ['amaderado_verde'],
    });
    expect(filteredMiosVerde).toHaveLength(1);
    const filteredMiosDulce = filterAndSortSummaries(sums, {
      ...DEFAULT_COLLECTION_FILTERS,
      propiedad: 'mios',
      tipos: ['dulce_ambar'],
    });
    expect(filteredMiosDulce).toHaveLength(0);
  });

  it('sincroniza actualización v1→v2 (compra confirmada retira deseo previo, calcula similitud en matriz 0–5 y preserva metadatos v2)', () => {
    const v1Json = JSON.stringify({
      version: '1.1.0',
      fecha_corte: '2026-12-27',
      fragancias: [
        {
          id: 'sim-1',
          nombre: 'Brisa Sintética',
          estado: 'probado_no_compra_confirmada',
          afinidad: 'favorito',
        },
        {
          id: 'sim-2',
          nombre: 'Bosque Sintético',
          estado: 'interes_probar',
        },
      ],
      guia_regalos: [
        {
          fragancia_id: 'sim-1',
          prioridad: 'alta',
          comentario_invitado: 'Pendiente de compra en v1.',
        },
        {
          fragancia_id: 'sim-2',
          prioridad: 'media',
          comentario_invitado: 'Explorar bosque.',
        },
      ],
    });

    const v2Json = JSON.stringify({
      version: '2.0.0',
      fecha_corte: '2026-12-28',
      territorios: [
        {
          id: 't1',
          nombre: 'Territorio Fresco',
          descripcion: 'Limpio y equilibrado.',
          referencias: ['Brisa Sintética'],
        },
      ],
      arquitectura_coleccion: [
        {
          rol: 'Diario',
          perfume: 'Brisa Sintética',
          fragancia_id: 'sim-1',
          estado: 'en_coleccion',
          nota: 'Comprado en v2.',
        },
      ],
      sinergias_clave: [
        {
          combinacion: 'Cedro + Bergamota',
          referencias: ['Brisa Sintética'],
          interpretacion: 'Alta afinidad sintética.',
          tipo: 'afinidad',
        },
      ],
      materias_laboratorio: [
        {
          nombre: 'Cedro',
          prioridad: 'Muy alta',
          objetivo: 'Estructura limpia',
        },
      ],
      huella_preferencias: [
        { dimension: 'Frescura limpia', puntaje: 10, tipo: 'afinidad' },
        { dimension: 'Detergente artificial', puntaje: 2, tipo: 'evitar' },
      ],
      proyectos_coleccion: [
        {
          familia: 'Familia Sintética',
          descripcion: 'Línea demostrativa',
          estrategia: 'Probar sin duplicar',
          fragancia_ids: ['sim-1', 'sim-2'],
        },
      ],
      umbrales_rendimiento: [
        {
          variable: 'Duración en piel',
          aceptable: '6 horas',
          excelente: '8 horas o más',
        },
      ],
      conceptos_originales: [
        {
          nombre: 'Concepto Bosque Demo',
          territorio: 'Naturaleza amaderada',
          notas: ['Pino', 'Musgo', 'Vetiver'],
          descripcion: 'Prototipo sintético.',
        },
      ],
      fragancias: [
        {
          id: 'sim-1',
          nombre: 'Brisa Sintética',
          estado: 'poseido',
          volumen_ml: 100,
          afinidad: 'favorito',
          afinidad_estimada: 9.5,
          precio_referencia_clp: 27990,
          evidencia_piel: ['Proyección clara a 1 metro en prueba sintética.'],
          perfil_referencia: {
            fuente: 'Parfumo sintético',
            duracion_comunitaria: 8.4,
            estela_comunitaria: 8.1,
            acordes_matriz: {
              acuatico: 5,
              verde: 3,
              frutal: 4,
              citrico: 3,
              dulce: 2,
              cremoso: 1,
              madera: 2,
              musgo_tierra: 1,
              especias: 2,
              floral: 1,
              resinas_cuero: 0,
            },
            macro: { frescor: 4.5, dulzor: 2.2, maderas: 2.0 },
            micro: { acuatico: 5, frutal: 4, citrico: 3 },
          },
        },
        {
          id: 'sim-2',
          nombre: 'Bosque Sintético',
          estado: 'probado_no_compra_confirmada',
          afinidad: 'muy_alta',
          afinidad_estimada: 9,
          perfil_referencia: {
            fuente: 'Parfumo sintético',
            duracion_comunitaria: 7.5,
            estela_comunitaria: 7.2,
            acordes_matriz: {
              acuatico: 0,
              verde: 5,
              frutal: 0,
              citrico: 2,
              dulce: 0,
              cremoso: 0,
              madera: 5,
              musgo_tierra: 5,
              especias: 4,
              floral: 1,
              resinas_cuero: 3,
            },
            macro: { frescor: 3.0, dulzor: 0.5, maderas: 5.0 },
            micro: { aromatico_verde: 5, madera_fresca: 5, bosque_musgo_vetiver: 5 },
          },
        },
      ],
      guia_regalos: [
        {
          fragancia_id: 'sim-2',
          prioridad: 'alta',
          comentario_invitado: 'Prioridad 1 actualizada.',
        },
      ],
    });

    const s1 = applyValidatedImportToSnapshot(
      createEmptySnapshot('personal'),
      validateProfileJsonString(v1Json)
    ).nextSnapshot;
    expect(s1.wishes).toHaveLength(2);
    expect(s1.bottles).toHaveLength(0);

    const { nextSnapshot: s2 } = applyValidatedImportToSnapshot(
      s1,
      validateProfileJsonString(v2Json)
    );

    const ownedFrag = s2.fragrances.find((f) => f.externalId === 'sim-1')!;
    const forestFrag = s2.fragrances.find((f) => f.externalId === 'sim-2')!;

    // Pasó a poseído con frasco de 100 ml y salió de la lista activa de regalos
    expect(ownedFrag.propiedad).toBe('confirmada');
    expect(ownedFrag.afinidadEstimada).toBe(9.5);
    expect(ownedFrag.precioReferenciaClp).toBe(27990);
    expect(ownedFrag.evidenciaPiel).toHaveLength(1);
    expect(s2.bottles.find((b) => b.fraganciaId === ownedFrag.id)?.cantidadMl).toBe(100);
    expect(s2.wishes).toHaveLength(1);
    expect(s2.wishes[0]?.fraganciaId).toBe(forestFrag.id);
    expect(s2.wishes[0]?.prioridad).toBe('alta');

    // Metadatos v2.0 + v2.2 importados
    expect(s2.meta.territorios).toHaveLength(1);
    expect(s2.meta.arquitecturaColeccion).toHaveLength(1);
    expect(s2.meta.sinergiasClave).toHaveLength(1);
    expect(s2.meta.materiasLaboratorio).toHaveLength(1);
    expect(s2.meta.huellaPreferencias).toHaveLength(2);
    expect(s2.meta.proyectosColeccion).toHaveLength(1);
    expect(s2.meta.umbralesRendimiento).toHaveLength(1);
    expect(s2.meta.conceptosOriginales).toHaveLength(1);

    // Similitud entre fresco acuático y bosque seco debe ser baja (contrastantes/complementarios)
    const sim = computeProfileSimilarity(ownedFrag, forestFrag);
    expect(sim).not.toBeNull();
    expect(sim!.fuenteBase).toBe('matriz_11');
    expect(sim!.porcentaje).toBeLessThan(65);

    // Espacio Investigar: parsea metadatos sin contaminar Mis perfumes
    const invJson = JSON.stringify({
      version: '2.1.0',
      fragancias: [
        {
          id: 'inv-1',
          nombre: 'Muestra Investigar Sintética',
          estado: 'investigacion_chatgpt',
          precio_referencia_clp: 15000,
          investigacion: {
            grupo: 'amaderados_bosque',
            grupo_label: 'Amaderados y bosque',
            orden: 1,
            prioridad_investigacion: 'muy_alta',
            puntaje_predictivo_ia: 9.4,
            top_visita_posicion: 1,
            tienda_referencia: 'Tienda Demo',
            agotado_referencia: false,
            nota_investigacion: 'Nota sintética de prueba.',
          },
        },
      ],
    });
    const invSnap = applyValidatedImportToSnapshot(
      createEmptySnapshot('personal'),
      validateProfileJsonString(invJson)
    ).nextSnapshot;
    const invFrag = invSnap.fragrances[0]!;
    expect(invFrag.propiedad).toBe('no_poseido');
    expect(invFrag.esSugerenciaAsistente).toBe(true);
    expect(invFrag.investigacion?.topVisitaPosicion).toBe(1);
    expect(invFrag.investigacion?.puntajePredictivoIa).toBe(9.4);
  });
});
