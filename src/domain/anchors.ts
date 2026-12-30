import type { AcordeMatrizKey } from './types';

export type Etapa = 'salida' | 'corazon' | 'fondo';
export type Motivo = 'hoja' | 'ola' | 'limon' | 'pino' | 'flor' | 'iris' | 'vaina' | 'especia'
  | 'corteza' | 'resina' | 'cristal' | 'fruta' | 'cuero' | 'humo' | 'grano' | 'rama' | 'taza' | 'gota';
export type InkKey = AcordeMatrizKey | 'resina' | 'cuero' | 'iris' | 'menta' | 'fresco';
export type Anchor = { etapa: Etapa; nota: string; recuerdaA: string; icono: Motivo; ink: InkKey };

// Las comparaciones son ayudas para reconocer un olor. Una nota debe estar
// documentada para aparecer en una ficha. Primero se buscan los nombres compuestos.
type Entry = [alias: string, tinta: InkKey, icono: Motivo, evoca: string];
const glossary: Entry[] = [
  ['pimienta rosa|pink pepper|pimienta rosada','especias','rama','bayas rosadas quebradas entre los dedos'],
  ['pimienta negra|black pepper','especias','especia','pimienta recién molida sobre la mesa'],
  ['ámbar gris|ambergris','acuatico','ola','piedra tibia con sal de mar'],
  ['acorde de nieve|nieve|snow','acuatico','cristal','aire helado de montaña recién respirado'],
  ['notas minerales|mineral','acuatico','cristal','piedra húmeda y aire limpio de altura'],
  ['hoja de higuera|fig leaf','verde','hoja','leche verde de un tallo partido'],
  ['hojas de violeta|violet leaf','verde','hoja','hoja verde fresca con matiz húmedo'],
  ['agujas de abeto|abeto|pícea|pino|pine|fir|spruce|bálsamo de abeto','verde','pino','agujas de pino recién cortadas'],
  ['flor de azahar|azahar|neroli|orange blossom|flor de naranjo','floral','flor','flores blancas de un naranjo en primavera'],
  ['flores blancas|white flowers','floral','flor','ramo luminoso de flores blancas frescas'],
  ['bergamota|bergamot','citrico','limon','cáscara de cítrico sobre té negro'],
  ['ralladura de limón|limón italiano|limón|lemon','citrico','limon','piel de limón recién rallada'],
  ['yuzu','citrico','limon','cítrico aromático entre limón verde y mandarina'],
  ['pomelo|toronja|grapefruit','citrico','limon','parte blanca y amarga del pomelo'],
  ['mandarina|mandarin|tangerine','citrico','limon','manos después de pelar una mandarina'],
  ['naranja|orange','citrico','limon','aceite que salta de la cáscara de naranja'],
  ['lima|lime','citrico','limon','gajo de lima recién exprimido'],
  ['limoncillo|lemongrass|petitgrain','citrico','hoja','tallo cítrico verde recién cortado'],
  ['menta|hierbabuena|mint|peppermint','menta','hoja','hojas de menta machacadas con hielo'],
  ['té verde|green tea','verde','taza','primera infusión de té verde'],
  ['té negro|black tea','madera','taza','té negro reposado y algo seco'],
  ['té blanco|white tea|hoja de té|té|tea','fresco','taza','agua tibia de una infusión suave'],
  ['yerba mate|mate','verde','taza','hoja seca herbal con leve amargor limpio'],
  ['pepino|cucumber','acuatico','gota','rodaja de pepino frío recién cortado'],
  ['ruibarbo|rhubarb','frutal','rama','tallo rojo ácido y jugoso recién partido'],
  ['gálbano|galbanum','verde','hoja','savia verde intensa de tallo recién quebrado'],
  ['salvia|sage','verde','rama','hierba de cocina frotada entre los dedos'],
  ['albahaca|basil|romero|rosemary|tomillo|thyme|laurel','verde','rama','hierbas frescas del huerto entre los dedos'],
  ['lavanda|lavender|lavandín','floral','rama','bolsita de flores secas entre las sábanas'],
  ['geranio|geranium','verde','flor','hoja aromática con matiz rosado fresco'],
  ['enebro|juniper','verde','rama','bayas verdes con un toque de pino'],
  ['ciprés|cypress','madera','pino','ramita de ciprés partida en dos'],
  ['musgo de roble|oakmoss|musgo|moss','musgo_tierra','hoja','tierra húmeda bajo una piedra'],
  ['hojas mojadas|hojas verdes|green leaves|notas verdes|vegetación','verde','hoja','hojas del jardín después de la lluvia'],
  ['vetiver','musgo_tierra','rama','raíces secas con tierra recién removida'],
  ['pachulí|patchouli','musgo_tierra','hoja','tierra oscura húmeda con hoja seca'],
  ['akigalawood','madera','especia','madera moderna limpia con pimienta seca'],
  ['cedro|cedarwood|cedar','madera','corteza','viruta de un lápiz recién afilado'],
  ['sándalo|sandalwood','madera','corteza','caja de madera suave con crema de manos'],
  ['guayaco|guaiac|guaiacwood','madera','corteza','leña oscura que aún guarda humo'],
  ['palo santo','madera','humo','madera aromática tibia con brisa dulce'],
  ['abedul|birch','madera','corteza','corteza seca y limpia de bosque frío'],
  ['oud|madera de agar|agarwood','resinas_cuero','corteza','madera oscura resinosa de presencia profunda'],
  ['cashmeran|cachemira|madera de cachemira','madera','cuero','chal de lana junto a madera tibia'],
  ['ambroxan|ambrox|ambroxide|ambrofix','fresco','cristal','piel tibia con un rastro mineral'],
  ['ambermax','madera','corteza','tablón seco calentado por el sol'],
  ['maderas suaves|maderas oscuras|maderas modernas|maderas|wood','madera','corteza','madera cepillada tibia y estructurada'],
  ['raíz de lirio|iris|orris|lirio','iris','iris','polvo de maquillaje sobre papel fino'],
  ['violeta|violet','iris','flor','caramelo de flores con azúcar impalpable'],
  ['peonía|peony','floral','flor','pétalos frescos rosados recién abiertos'],
  ['jazmín|jasmine|tuberosa|magnolia|loto|mimosa','floral','flor','jazmín al anochecer junto a una ventana'],
  ['rosa búlgara|rosa|rosas|rose','floral','flor','pétalos de rosa aplastados entre las manos'],
  ['heliotropo|heliotrope|almendra|almond','cremoso','grano','almendra dulce con polvo suave y tibio'],
  ['jengibre helado|jengibre|ginger','especias','rama','té frío con jengibre recién rallado'],
  ['anís estrellado|anís|star anise','especias','especia','especia fría y aromática con dulzor limpio'],
  ['cardamomo|cardamom','especias','vaina','vaina verde abierta sobre té caliente'],
  ['canela|cinnamon','especias','especia','rama de canela quebrada sobre leche tibia'],
  ['clavo|clove|cilantro|coriander|davana','especias','especia','especias secas aromáticas recién trituradas'],
  ['azafrán|saffron','especias','cuero','hebras secas cálidas con matiz acuerado'],
  ['pimienta|pepper','especias','especia','granos de pimienta recién partidos'],
  ['nuez moscada|nutmeg','especias','grano','nuez moscada rallada sobre una salsa'],
  ['vainilla bourbon|vainilla|vanilla','dulce','vaina','vaina abierta en leche caliente'],
  ['haba tonka|haba de tonka|tonka','dulce','vaina','almendra tostada con un toque de vainilla'],
  ['praliné|praliné de avellana','dulce','grano','avellanas tostadas cubiertas de azúcar'],
  ['caramelo|caramel','dulce','resina','azúcar dorada al fondo de una olla'],
  ['dátiles|dates','dulce','fruta','fruta seca dulce y melosa de invierno'],
  ['miel|honey','dulce','gota','hilo de miel sobre pan tibio'],
  ['grosella negra|grosella|blackcurrant|cassis','frutal','fruta','frutos oscuros frescos con hoja verde'],
  ['licor de ciruela|ciruela|plum','frutal','fruta','ciruela morada madura con su piel'],
  ['manzana helada|manzana verde|manzana|apple','frutal','fruta','primer mordisco de una manzana verde'],
  ['pera|pear','frutal','fruta','jugo de pera recién cortada'],
  ['melón|melon','frutal','fruta','melón frío cortado en la cocina'],
  ['mango','frutal','fruta','pulpa de mango junto al cuesco'],
  ['piña|pineapple','frutal','fruta','piña fresca con un punto ácido'],
  ['higo|fig','frutal','fruta','interior de un higo recién abierto'],
  ['agua de coco|coco|coconut','cremoso','gota','leche de coco espesa y fresca'],
  ['café|coffee','especias','grano','granos de café recién molidos'],
  ['tabaco|tobacco','resinas_cuero','hoja','hoja seca tibia con dulzor amaderado'],
  ['cuero|leather','cuero','cuero','interior de un bolso de cuero nuevo'],
  ['gamuza|suede','cuero','cuero','guante de gamuza suave y seco'],
  ['incienso|olíbano|frankincense|incense','resina','humo','humo de una varita recién apagada'],
  ['elemí|elemi','resina','resina','resina de árbol con cáscara de limón'],
  ['benjuí|benzoin','resina','resina','vainilla tibia con un fondo balsámico'],
  ['ládano|labdanum','resina','resina','miel oscura sobre cuero calentado al sol'],
  ['ámbar|amber','resina','resina','bálsamo dulce sobre madera tibia'],
  ['almizcle limpio|almizcle|musk','fresco','gota','algodón recién lavado y secado al aire'],
  ['sal marina|sea salt|sal de mar|sal','acuatico','cristal','sal seca sobre la piel después del mar'],
  ['algas|seaweed|pataqueira|notas acuáticas|notas marinas|notas acuosas|acuático|marino|aquatic notes|sea notes|marine','acuatico','ola','brisa fresca junto a la orilla'],
];

export const normalizeNote = (name: string) => name.toLowerCase().normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const dictionary = glossary.map(([names, ink, icono, recuerdaA]) => ({
  names: names.split('|').map(alias => ' ' + normalizeNote(alias) + ' '), ink, icono, recuerdaA,
}));

export function anchorFor(note: string, etapa: Etapa): Anchor | null {
  const nota = note.trim().replace(/\s+/g, ' ');
  const token = ' ' + normalizeNote(nota) + ' ';
  const hit = dictionary.find(row => row.names.some(n => token.includes(n)));
  return hit ? { etapa, nota, ink: hit.ink, icono: hit.icono, recuerdaA: hit.recuerdaA } : null;
}
