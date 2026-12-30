import { anchorFor, normalizeNote, type Anchor, type Etapa, type InkKey } from './anchors';
import { computeProfileSimilarity, MATRIX_ACCORDS, MICRO_FACETS, type TipoPerfumeId } from './radar';
import type { FragranceDerivedSummary as Summary } from './search';
import type { Fragrance, MatizMicro, EjeSensorial, ReferenceOlfactoryProfile as Ref } from './types';

export const textures = {
  agua_mineral: 'Brisa mineral', lino_aire: 'Lino limpio', madera_corteza: 'Corteza seca',
  papel_iris: 'Papel fino', especia_mineral: 'Especia seca', resina_seda: 'Seda tibia',
};
export type Texture = keyof typeof textures;
type Swatch = { day: string; night: string };
function ink(label: string, day: string, night: string, texture: Texture, warmth: number) {
  return { label, day, night, texture, warmth };
}
export const inks = {
  acuatico: ink('Agua', '#327488', '#81c7ce', 'agua_mineral', -1),
  fresco: ink('Frescor', '#789a95', '#b6d8d2', 'lino_aire', -.7),
  menta: ink('Menta', '#448574', '#93d6b9', 'agua_mineral', -1),
  verde: ink('Verde', '#476e46', '#a5c699', 'lino_aire', -.48),
  citrico: ink('Cítricos', '#b19a31', '#e0ce78', 'lino_aire', -.68),
  frutal: ink('Fruta', '#bb6555', '#f4a68d', 'resina_seda', .05),
  dulce: ink('Dulzor', '#b36232', '#efaa6c', 'resina_seda', .76),
  cremoso: ink('Crema', '#b48a64', '#e5c49b', 'resina_seda', .48),
  madera: ink('Madera', '#865234', '#cf9972', 'madera_corteza', .12),
  musgo_tierra: ink('Musgo', '#49604b', '#9db29a', 'madera_corteza', -.12),
  especias: ink('Especias', '#9e4438', '#e08968', 'especia_mineral', .42),
  floral: ink('Flores', '#ab6376', '#e6a3ad', 'papel_iris', .02),
  iris: ink('Iris', '#86708d', '#c6adce', 'papel_iris', -.12),
  resinas_cuero: ink('Resinas y cuero', '#754231', '#c58b74', 'resina_seda', .65),
  resina: ink('Resinas', '#8a4f24', '#dda067', 'resina_seda', .9),
  cuero: ink('Cuero', '#67433b', '#c28e84', 'papel_iris', .3),
} satisfies Record<InkKey, ReturnType<typeof ink>>;

const microInk: Record<MatizMicro, InkKey> = {
  acuatico:'acuatico', citrico:'citrico', aromatico_verde:'verde', frutal:'frutal',
  floral_iris:'iris', vainilla_gourmand:'dulce', ambar_calido:'resina', madera_fresca:'madera',
  bosque_musgo_vetiver:'musgo_tierra', especias_frias:'especias', cuero_gamuza:'cuero', incienso_humo:'resina',
};
// Densidad aporta información sobre el cuerpo, pero no identifica un aroma.
const macroInk: Partial<Record<EjeSensorial, InkKey>> = {
  frescor:'fresco', dulzor:'dulce', maderas:'madera', resinas:'resina', especias:'especias',
};

export const steps = [
  ['salida', 'Salida', 'Primeros minutos'],
  ['corazon', 'Corazón', 'Carácter central'],
  ['fondo', 'Secado', 'Huella final'],
] as const;

type WeightedInk = { key: InkKey; value: number };
function palette(values: WeightedInk[]) {
  const strongest = [...values].sort((a,b) => b.value - a.value).slice(0,3);
  const sum = strongest.reduce((s,v) => s + v.value, 0);
  return strongest.map(v => ({ ...v, ...inks[v.key], weight: v.value / sum }));
}
function strengths(ref: Ref) {
  // Completar huecos con el siguiente nivel, sin sumar dos veces el mismo matiz.
  const values = new Map<InkKey,number>();
  function read(source: Partial<Record<string,number>>, keys?: Partial<Record<string,InkKey>>) {
    const level = new Map<InkKey,number>();
    for (const [raw, value] of Object.entries(source)) {
      const key = keys ? keys[raw] : raw as InkKey;
      if (key && Object.hasOwn(inks,key) && typeof value === 'number' && value >= 0 && value <= 5) {
        level.set(key, Math.max(value, level.get(key) ?? 0));
      }
    }
    for (const [key, value] of level) if (!values.has(key)) values.set(key, value);
  }
  read(ref.acordesMatriz ?? {});
  const positives = () => Array.from(values, ([key, value]) => ({key, value})).filter(v => v.value > 0);
  if (positives().length < 3) read(ref.micro, microInk);
  if (positives().length < 3) read(ref.macro, macroInk);
  return positives();
}

function atmosphere(colors: ReturnType<typeof palette>) {
  const [primary, secondary] = Array.from(new Set(colors.map(c => c.texture)));
  const balance = colors.reduce((s,c) => s + c.warmth * c.weight, 0);
  const temperature = !primary ? null : balance <= -.75 ? 'Helado cristalino' :
    balance < -.17 ? 'Fresco aireado' : balance < .3 ? 'Templado equilibrado' : 'Cálido envolvente';
  const moment = !primary ? null : balance < -.17 ? 'Mañana luminosa' : balance < .3 ? 'Tarde tranquila' : 'Noche fresca';
  return { temperature, primary, secondary, moment };
}

function describeStage(etapa: Etapa, ref?: Ref | null) {
  const notes = Array.from(new Set((ref?.piramide[etapa] ?? []).map(n => n.trim()).filter(Boolean)));
  const anchors = notes.map(n => anchorFor(n, etapa)).filter((a): a is Anchor => a !== null);
  // Cada nota reconocida tiene el mismo peso. El orden de una pirámide no da concentraciones.
  const votes = new Map<InkKey, number>();
  for (const a of anchors) votes.set(a.ink, (votes.get(a.ink) ?? 0) + 1);
  const winner = [...votes].sort((a,b) => b[1]-a[1])[0]?.[0];
  function mean(theme: keyof Swatch) {
    const colors = anchors.map(a => inks[a.ink][theme]);
    return '#' + [1,3,5].map(i => Math.round(colors.reduce((s,c) => s + parseInt(c.slice(i,i+2),16),0)
      / colors.length).toString(16).padStart(2,'0')).join('');
  }
  const color = winner ? { day:mean('day'), night:mean('night') } : null;
  return { etapa, notes, anchors, color, texture: winner && inks[winner].texture };
}

export function sensoryProfile(fragrance: Fragrance) {
  const ref = fragrance.perfilReferencia;
  const stages = steps.map(([key, label, hint]) => ({...describeStage(key, ref), label, hint}));
  const anchors = stages.flatMap(s => s.anchors);
  const colors = palette(ref ? strengths(ref) : []);
  const hasPyramid = stages.some(s => s.notes.length);
  const keyAnchors: Anchor[] = [];
  for (const a of [...stages.map(stage => stage.anchors[0]), ...anchors]) {
    if (a && !keyAnchors.some(entry => entry.recuerdaA === a.recuerdaA)) keyAnchors.push(a);
    if (keyAnchors.length === 3) break;
  }
  return {
    hasTechnicalProfile: !!ref, hasPyramid, palette: colors, stages, anchors, keyAnchors,
    salidaColor: stages[0]!.color, corazonColor: stages[1]!.color, fondoColor: stages[2]!.color,
    ...atmosphere(colors),
  };
}
export type SensoryPortrait = ReturnType<typeof sensoryProfile>;

function notesOf(ref: Ref) {
  return new Map(steps.flatMap(([k]) => ref.piramide[k]).map(n => [normalizeNote(n), n.trim()]).filter(
    (pair): pair is [string,string] => !!pair[0]));
}

const character: Record<string,string> = {
  'acuático':'el frescor acuático', verde:'el carácter verde', frutal:'la fruta',
  'cítrico':'el toque cítrico', dulce:'el dulzor', cremoso:'la cremosidad',
  madera:'la madera', 'musgo·tierra':'el fondo terroso', especias:'el acento especiado',
  floral:'el lado floral', 'resinas·cuero':'el acorde de resinas y cuero',
  'cítrico y limpio':'la frescura cítrica', 'verde·té':'el tono herbal',
  'floral·iris':'el matiz floral', vainilla:'la vainilla', 'ámbar':'el ámbar',
  cedro:'la madera fresca', bosque:'la sensación de bosque', cuero:'el cuero',
  'humo·inc.':'el matiz ahumado',
};
const describe = (label: string) => character[label.toLowerCase()] ?? label.toLowerCase();
const list = new Intl.ListFormat('es', {type:'conjunction'});

export function findOlfactoryPeers(target: Summary, summaries: Summary[], limit = 3) {
  const source = target.fragrance;
  const ref = source.perfilReferencia;
  if (!ref) return [];
  const targetNotes = notesOf(ref);
  return summaries.flatMap(item => {
    const candidate = item.fragrance;
    const other = candidate.perfilReferencia;
    if (candidate.id === source.id || candidate.descartado || candidate.esSugerenciaAsistente || !other) return [];
    const similarity = computeProfileSimilarity(source, candidate);
    if (!similarity) return [];
    const peerNotes = notesOf(other);
    const shared = [...targetNotes].filter(([key]) => peerNotes.has(key)).map(([,name]) => name);
    const entries: {label:string; delta:number; a:number; b:number}[] = [];
    function add(label: string, a?: number, b?: number) {
      if (a != null && b != null) entries.push({label:label.toLowerCase(), delta:a-b, a, b});
    }
    if (similarity.fuenteBase === 'matriz_11') {
      for (const {key,label} of MATRIX_ACCORDS) add(label,ref.acordesMatriz?.[key],other.acordesMatriz?.[key]);
    } else {
      for (const {key,shortLabel} of MICRO_FACETS) add(shortLabel,ref.micro[key],other.micro[key]);
    }
    if (!entries.some(e => e.a > 0) || !entries.some(e => e.b > 0)) return [];
    entries.sort((x,y) => y.delta-x.delta);
    const more = entries.find(e => e.delta > 0)?.label;
    const less = entries.slice().reverse().find(e => e.delta < 0)?.label;
    const contrast = more && less
      ? 'Aquí pesa más ' + describe(more) + '. En el otro perfil destaca ' + describe(less)
      : more ? 'Aquí pesa más ' + describe(more) : less ? 'En el otro perfil pesa más ' + describe(less) : '';
    const links = [...new Set([...shared.map(n => n.toLowerCase()), ...similarity.compartidos.map(describe)])].slice(0,3);
    const bridge = links.length ? 'Comparten ' + list.format(links) + '.' : 'Sin notas o acordes dominantes en común.';
    // El porcentaje conserva la misma escala que el comparador. El solapamiento de notas ordena los resultados.
    const overlap = shared.length / Math.max(1, targetNotes.size + peerNotes.size - shared.length);
    return [{item, percentage: similarity.porcentaje, shared, bridge, more, less,
      contrast: contrast ? contrast + '.' : 'Misma intensidad en los ejes comparables.',
      badge: similarity.porcentaje >= 82 ? 'Muy parecido' : similarity.porcentaje >= 66 ? 'Mismo territorio' : 'Primo lejano',
      rank: similarity.porcentaje * .9 + overlap * 10,
    }];
  }).sort((a,b) => b.rank-a.rank || a.item.fragrance.id.localeCompare(b.item.fragrance.id)).slice(0, Math.max(0,limit));
}

const families: Record<TipoPerfumeId, { keys: InkKey[]; samples:string[] }> = {
  amaderado_verde: {keys:['madera','musgo_tierra','verde'],samples:['Cedro','Vetiver','Musgo de roble']},
  citrico_limpio: {keys:['citrico','fresco'],samples:['Bergamota','Limón','Almizcle limpio']},
  fresco_acuatico: {keys:['acuatico'],samples:['Sal marina','Notas acuáticas','Ámbar gris']},
  floral: {keys:['floral','iris'],samples:['Iris','Azahar','Jazmín']},
  dulce_ambar: {keys:['dulce','cremoso','resina'],samples:['Vainilla','Haba tonka','Caramelo']},
  frutal: {keys:['frutal'],samples:['Higo','Piña','Pera']},
  especiado_nocturno: {keys:['especias','resinas_cuero','cuero'],samples:['Cardamomo','Canela','Pimienta negra']},
};

export function familyStudy(first: TipoPerfumeId, summaries: Summary[], second?: TipoPerfumeId) {
  const main = families[first];
  const accent = second && families[second];
  const colors = palette([{key:main.keys[0]!,value:2}, ...(accent ? [{key:accent.keys[0]!,value:1}] : [])]);
  const examples = accent ? [...main.samples.slice(0,2),accent.samples[0]!] : main.samples;
  const anchors = examples.map(n => anchorFor(n,'salida')!).map(({icono,nota,recuerdaA}) => ({icono,nota,recuerdaA}));
  const matches = summaries.flatMap(item => {
    const f = item.fragrance;
    if (!f.perfilReferencia || f.esSugerenciaAsistente || f.descartado) return [];
    const vector = strengths(f.perfilReferencia);
    const best = (list: InkKey[]) => Math.max(0,...vector.filter(v => list.includes(v.key)).map(v => v.value));
    const a = best(main.keys);
    const b = accent ? best(accent.keys) : 0;
    if (accent ? a < 2 || b < 1 : !item.tipos.includes(first)) return [];
    // Afinidad con el cruce 2:1. Se penaliza un fondo más intenso que el protagonista.
    return [{item, score: accent ? (2*a+b)/3 - Math.max(0,b-a)/3 : a}];
  }).sort((a,b) => b.score-a.score || Number(b.item.isOwnedByMe)-Number(a.item.isOwnedByMe));
  return { ...atmosphere(colors), palette:colors, anchors, matches:matches.slice(0,3) };
}
