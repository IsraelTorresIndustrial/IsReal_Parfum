import { statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { anchorFor } from '../anchors';
import { applyValidatedImportToSnapshot, validateProfileJsonString } from '../importer';
import { computeProfileSimilarity, PERFUME_TYPES } from '../radar';
import { buildFragranceSummaries } from '../search';
import { familyStudy, findOlfactoryPeers, sensoryProfile, textures } from '../sensoryProfile';
import { createEmptySnapshot } from '../../storage/indexeddb';
import type { ReferenceOlfactoryProfile as Ref } from '../types';

const data = validateProfileJsonString(JSON.stringify({
  version:'prueba', fragancias:[{id:'muestra',nombre:'Muestra sintética',estado:'poseido'}],
}));
const base = applyValidatedImportToSnapshot(createEmptySnapshot('personal'),data).nextSnapshot.fragrances[0]!;
const matrix = {acuatico:5, madera:3, verde:1, dulce:1, citrico:4, especias:0, floral:0};
const profile: Ref = {
  piramide:{salida:['Limón','Menta'],corazon:['Rosa'],fondo:['Cedro','Benjuí']},
  fuente:'Prueba', fechaConsulta:null, concentracionOficial:null, familiaOlfativa:null,
  acordesPrincipales:[], macro:{}, micro:{}, acordesMatriz:matrix,
};
function example(id:string, ref: Partial<Ref> = {}) {
  return buildFragranceSummaries([{ ...base, id, nombre:id, perfilReferencia:{...profile,...ref} }],[],[],[])[0]!;
}

describe('Traducción sensorial de la referencia', () => {
  it('normaliza las tres tintas sin repetir ejes ni cambiar el original', () => {
    const item = example('a');
    const before = structuredClone(item);
    const p = sensoryProfile(item.fragrance);
    expect(p.palette.map(c => c.key)).toEqual(['acuatico','citrico','madera']);
    expect(p.palette.reduce((v,c) => v + c.weight,0)).toBeCloseTo(1);
    expect(p.palette[0]?.weight).toBeCloseTo(5/12);
    expect(p.palette.every(c => c.day !== c.night)).toBe(true);
    expect(p.primary).toBe('agua_mineral');
    expect(p.secondary).toBe('lino_aire');
    expect(item).toEqual(before);
    expect(sensoryProfile(item.fragrance)).toEqual(p);
  });
  it('cae a matices y ejes sin inventar intensidades para la densidad', () => {
    const p = sensoryProfile(example('b',{acordesMatriz:undefined,micro:{floral_iris:5,especias_frias:3},macro:{maderas:4,densidad:5}}).fragrance);
    expect(p.palette.map(c => c.key)).toEqual(['iris','madera','especias']);
    expect(p.primary).toBe('papel_iris');
    expect(p.secondary).toBe('madera_corteza');
  });
  it('mantiene las etapas sin codificar una nota desconocida ni rellenar huecos', () => {
    const p = sensoryProfile(example('c',{piramide:{salida:['Bergamota'],corazon:[],fondo:['Nota sin identificar']}}).fragrance);
    expect(p.salidaColor?.day).toMatch(/^#[0-9a-f]{6}$/);
    expect(p.corazonColor).toBeNull();
    expect(p.fondoColor).toBeNull();
    expect(p.stages[2]?.notes).toEqual(['Nota sin identificar']);
    expect(p.anchors).toHaveLength(1);
    expect(p.stages.map(s=>s.etapa)).toEqual(['salida','corazon','fondo']);
  });
  it('ignora el texto personal y las puntuaciones en piel sin ficha de referencia', () => {
    const p = sensoryProfile({...base, experienciaOriginal:'Vainilla', ejesSensoriales:{dulzor:5}});
    expect(p).toMatchObject({hasTechnicalProfile:false,hasPyramid:false,palette:[],temperature:null,moment:null,anchors:[]});
    expect(p.primary).toBeUndefined();
  });
  it('reconoce compuestos, variantes y tildes sin coincidencias parciales', () => {
    expect(anchorFor('PIMIENTA ROSA','salida')?.ink).toBe('especias');
    expect(anchorFor('Ambar gris','fondo')?.ink).toBe('acuatico');
    expect(anchorFor('Flor de naranjo','corazon')?.ink).toBe('floral');
    expect(anchorFor('cedro seco','fondo')).toMatchObject({etapa:'fondo',icono:'corteza'});
    expect(anchorFor('Caramelo','corazon')?.ink).toBe('dulce');
    expect(anchorFor('esperanza','fondo')).toBeNull();
  });
  it('cubre el vocabulario cotidiano y los seis patrones en menos de dos KB', () => {
    const names = 'bergamota|limón|pomelo|mandarina|menta|té verde|té negro|salvia|lavanda|enebro|pino|abeto|ciprés|musgo de roble|vetiver|cedro|sándalo|guayaco|cashmeran|ambroxan|ambermax|iris|orris|violeta|azahar|jazmín|rosa|jengibre|cardamomo|canela|pimienta negra|pimienta rosa|nuez moscada|vainilla|haba tonka|praliné|caramelo|ciruela|manzana|pera|melón|mango|piña|higo|coco|café|cuero|gamuza|incienso|olíbano|elemí|benjuí|ládano|ámbar gris|almizcle limpio|sal marina|notas acuáticas'.split('|');
    for (const n of names) {
      const count = anchorFor(n,'salida')?.recuerdaA.split(' ').length ?? 0;
      expect(count,n).toBeGreaterThanOrEqual(4);
      expect(count,n).toBeLessThanOrEqual(10);
    }
    expect(Object.keys(textures)).toHaveLength(6);
    expect(statSync('src/components/OlfactoryTextures.tsx').size).toBeLessThan(2000);
  });
});

describe('Cercanía y contrastes', () => {
  it('combina similitud y notas, excluye la propia ficha y distingue las dos direcciones', () => {
    const a = example('a');
    const b = example('b',{acordesMatriz:{...matrix,acuatico:2,dulce:5}});
    const matches = findOlfactoryPeers(a,[a,b,example('c')]);
    expect(matches.map(m=>m.item.fragrance.id)).toEqual(['c','b']);
    expect(matches[1]?.percentage).toBe(computeProfileSimilarity(a.fragrance,b.fragrance)?.porcentaje);
    expect(matches[1]?.shared).toContain('Limón');
    expect(matches[1]).toMatchObject({more:'acuático',less:'dulce'});
    expect(findOlfactoryPeers(a,[b],0)).toEqual([]);
    expect(findOlfactoryPeers(b,[a])[0]).toMatchObject({less:'acuático',more:'dulce'});
  });
  it('usa la intersección de notas para desempatar sin falsear el porcentaje', () => {
    const a = example('a');
    const b = example('b',{piramide:{salida:['Pera'],corazon:[],fondo:[]}});
    const c = example('c',{piramide:{salida:['LIMON'],corazon:[],fondo:[]}});
    const peers = findOlfactoryPeers(a,[b,c]);
    expect(peers[0]?.item.fragrance.id).toBe('c');
    expect(peers[0]?.percentage).toBe(peers[1]?.percentage);
    expect(peers[0]?.shared).toEqual(['Limón']);
  });
  it('omite comparaciones sin evidencia suficiente', () => {
    const a = example('a');
    const b = example('b',{acordesMatriz:{madera:3}});
    expect(findOlfactoryPeers(a,[b])).toEqual([]);
    expect(findOlfactoryPeers(a,buildFragranceSummaries([base],[],[],[]))).toEqual([]);
  });
  it('ordena los ejemplos de mezclas por intensidad y cambia al invertir', () => {
    const items = [example('a'),example('b',{acordesMatriz:{...matrix,madera:5,acuatico:3}})];
    expect(familyStudy('amaderado_verde',items,'fresco_acuatico').matches[0]?.item.fragrance.id).toBe('b');
    expect(familyStudy('fresco_acuatico',items,'amaderado_verde').matches[0]?.item.fragrance.id).toBe('a');
    for (const type of PERFUME_TYPES) {
      const study=familyStudy(type.id,items);
      expect(study.anchors).toHaveLength(3);
      expect(study.matches.every(m=>m.item.tipos.includes(type.id))).toBe(true);
    }
  });
});
