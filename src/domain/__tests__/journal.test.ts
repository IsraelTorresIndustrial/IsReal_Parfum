import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { landscape } from '../landscape';
import { buildFragranceSummaries, isStoreCandidate } from '../search';
import { classifyPerfumeTypes, PERFUME_TYPES } from '../radar';
import { fieldGuide } from '../fieldGuide';
import type { Fragrance } from '../types';

function makeSyntheticFragrance(overrides: Partial<Fragrance> = {}): Fragrance {
  const now = '2026-12-30T12:00:00.000Z';
  return {
    id: 'frag_synth_1',
    externalSource: 'test',
    externalId: 'synth_1',
    marca: 'Casa Ficticia',
    nombre: 'Brisa Botánica de Prueba',
    version: null,
    concentracion: 'EDP',
    procedencia: 'Test',
    aliases: [],
    estadoOrigen: 'poseido',
    estadoOrigenRaw: 'poseido',
    propiedad: 'confirmada',
    afinidadOrigen: 'alta',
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
    camposEditadosManualmente: [],
    ejesSensoriales: {},
    descriptores: [],
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

describe('Escenas editoriales, paisajes y guía de 7 familias', () => {
  it('reconoce la familia floral por descripción y normaliza búsqueda sin tildes', () => {
    const sample = makeSyntheticFragrance({
      experienciaOriginal: 'Jazmín luminoso y pétalos de rosa',
    });
    expect(classifyPerfumeTypes(sample)).toContain('floral');
    const [summary] = buildFragranceSummaries([sample], [], [], []);
    expect(summary?.searchBlob).toContain('jazmin');
  });

  it('invierte el paisaje visual según domine la madera o el agua', () => {
    const sample = makeSyntheticFragrance({
      experienciaOriginal: 'Madera y mar',
      ejesSensoriales: { maderas: 4 },
      maticesMicro: { acuatico: 3.2 },
    });
    const [wood, water] = classifyPerfumeTypes(sample);
    expect(landscape(wood, water).key).toBe('bosque-mar');

    sample.maticesMicro = { acuatico: 4.5 };
    const [first, second] = classifyPerfumeTypes(sample);
    expect(landscape(first, second).key).toBe('mar-bosque');
  });

  it('resuelve las 42 mezclas ordenadas a imágenes WebP locales existentes', () => {
    const keys = new Set<string>();
    for (const a of PERFUME_TYPES) {
      for (const b of PERFUME_TYPES) {
        if (a.id === b.id) continue;
        const result = landscape(a.id, b.id);
        keys.add(result.key);
        expect(existsSync(`public${result.image}`)).toBe(true);
        if (result.overlay) {
          expect(existsSync(`public${result.overlay}`)).toBe(true);
        }
      }
    }
    expect(keys.size).toBe(42);
  });

  it('ofrece una práctica sensorial y fuente HTTPS verificada por cada una de las 7 familias', () => {
    expect(fieldGuide.map((t) => t.id).sort()).toEqual(
      PERFUME_TYPES.map((t) => t.id).sort()
    );
    for (const lesson of fieldGuide) {
      expect(new URL(lesson.url).protocol).toBe('https:');
      expect(lesson.question).toContain('?');
    }
  });

  it('incluye perfumes de investigación en isStoreCandidate aun marcados como sugerencia del asesor', () => {
    const candidate = makeSyntheticFragrance({
      id: 'frag_inv_1',
      propiedad: 'no_poseido',
      estadoOrigen: 'investigacion_chatgpt',
      esSugerenciaAsistente: true,
      investigacion: {
        grupo: 'amaderados_bosque',
        grupoLabel: 'Amaderados, verdes y herbales',
        orden: 1,
        prioridadInvestigacion: 'muy_alta',
        puntajePredictivoIa: 9.2,
        topVisitaPosicion: 1,
        tiendaReferencia: 'Tienda Demo',
        agotadoReferencia: false,
        notaInvestigacion: 'Probar secado en piel',
      },
    });
    const [summary] = buildFragranceSummaries([candidate], [], [], []);
    expect(isStoreCandidate(summary!)).toBe(true);
  });
});
