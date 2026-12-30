import type { TipoPerfumeId } from './radar';

interface FieldEntry {
  id: TipoPerfumeId;
  title: string;
  question: string;
  impression: string;
  material: string;
  exercise: string;
  source: string;
  url: string;
}

export const fieldGuide: FieldEntry[] = [
  {
    id: 'fresco_acuatico', title: 'Acuático', question: '¿Agua fría o menta?',
    impression: 'Imagina el aire húmedo cuando rompe una ola. Busca una sensación de espacio, casi mineral. La menta también puede sentirse fría, pero suele traer un recuerdo de hoja machacada. Pregúntate si lo que describes es temperatura, olor o ambos.',
    material: 'Calone® es un material sintético con facetas marinas, ozónicas y un matiz floral. Un acorde acuático también puede construirse de otras maneras. Sentir brisa de mar por sí solo no identifica el material.',
    exercise: 'Prueba en dos papeles un perfume que recuerde al mar y otro que te parezca mentolado. Vuelve después de 20 minutos. ¿Cuál conserva esa sensación de agua cuando se va el golpe frío?',
    source: 'Firmenich · Calone®', url: 'https://www.firmenich.com/sites/default/files/uploads/files/ingredients/marketing-sheet/perfumery/CALONE_918970.pdf',
  },
  {
    id: 'citrico_limpio', title: 'Cítrico', question: '¿Cáscara, jugo o jabón?',
    impression: 'Parte por el olor de la piel de un limón al doblarla. Busca ese destello amargo, aceitoso y algo verde. “Limpio” es una impresión mucho más amplia que también puede recordarte al jabón o a la ropa recién lavada.',
    material: 'Los aceites de la parte exterior de la cáscara aportan buena parte del carácter cítrico. La nota de bergamota puede añadir una sensación entre floral y amarga, distinta de la pulpa dulce de una mandarina.',
    exercise: 'Compara la cáscara y la pulpa de una misma fruta. Anota una palabra para cada una y vuelve a la salida del perfume. ¿Reconoces alguna? Si solo te recuerda a jabón, conserva esa palabra.',
    source: 'Fragrances of the World · Familias', url: 'https://ffonline.fragrancesoftheworld.com/family/details/01',
  },
  {
    id: 'amaderado_verde', title: 'Madera y verde', question: '¿Lápiz recién sacado o bosque húmedo?',
    impression: 'Separa la madera seca de la humedad del suelo y de la parte verde de las hojas. Pueden aparecer juntas. Si lo que domina es el recuerdo de una barbería, busca también un contraste de hierbas y dulzor suave.',
    material: 'Un acorde fougère puede combinar lavanda, musgo y cumarina. La imagen de un helecho describe el conjunto. En otra dirección, Iso E Super® ofrece una textura amaderada y ambarada que suele describirse como aterciopelada.',
    exercise: 'Compara virutas de lápiz, una hoja de romero y té negro húmedo por separado. Escoge la referencia más cercana al secado. Si la primera impresión fue “pino”, ¿sigues pensando en agujas verdes o ahora piensas en tabla seca?',
    source: 'IFF · Iso E Super®', url: 'https://www.iff.com/scent/ingredients-compendium/iso-e-super/',
  },
  {
    id: 'floral', title: 'Floral', question: '¿Pétalos frescos o polvo de maquillaje?',
    impression: 'Un floral puede sentirse luminoso y transparente, o suave y empolvado. La segunda impresión puede recordar a violeta, gamuza o cosméticos. Usa esas texturas aunque no identifiques una flor específica.',
    material: 'El orris se obtiene del rizoma madurado del iris. En el otro extremo, Hedione® aporta un efecto de jazmín con frescor cítrico. Puede hacer que una composición se perciba más difusa sin aumentar necesariamente su intensidad.',
    exercise: 'Contrasta un té perfumado con jazmín con un jabón empolvado. En un secante, pregúntate si el floral parece aire que se expande o una capa suave que queda cerca del papel.',
    source: 'The Perfume Society · Orris', url: 'https://perfumesociety.org/ingredients-post/orris-root/',
  },
  {
    id: 'dulce_ambar', title: 'Ámbar y dulce', question: '¿Vainilla de postre o una calidez resinosa?',
    impression: 'Distingue la impresión comestible de caramelo de una calidez más profunda, balsámica. Un perfume puede evocar las dos. Si a la media hora cansa, anota si aumenta el dulzor o si simplemente sigue muy presente.',
    material: 'Un acorde clásico de ámbar combina el lado resinoso del ládano y el benjuí con vainilla. Ámbar gris es otra materia. El color del líquido y la imagen de resina sirven como asociaciones visuales, no como lista de ingredientes.',
    exercise: 'Compara el olor de vainilla de cocina con té negro y luego con una mezcla de té y vainilla. ¿Qué cambió en la sensación de dulzor aun cuando reconoces la misma vainilla?',
    source: 'The Perfume Society · Amber', url: 'https://perfumesociety.org/ingredients-post/amber/',
  },
  {
    id: 'especiado_nocturno', title: 'Especias', question: '¿Picante fresco o calor dulce?',
    impression: 'El jengibre puede recordar a una cáscara recién abierta. La canela puede sugerir calor y repostería. Trata las palabras frío y cálido como asociaciones personales. Una especia no determina la hora de uso.',
    material: 'Una faceta especiada puede atravesar familias muy distintas. En un fougère, por ejemplo, el carácter aromático de la lavanda puede convivir con una sensación dulce y especiada y con un fondo de maderas.',
    exercise: 'Compara un trozo de jengibre fresco y una rama de canela en tazas separadas. Luego huele un perfume especiado. ¿Se parece a una de ellas o lo que predomina es una madera seca?',
    source: 'Fragrances of the World · Familias', url: 'https://ffonline.fragrancesoftheworld.com/family/details/01',
  },
  {
    id: 'frutal', title: 'Frutal', question: '¿Fruta recién cortada o almíbar?',
    impression: 'Piensa en un durazno en tres momentos. La piel recuerda al verde y a la pelusa, la pulpa sugiere jugo y el almíbar deja una sensación espesa. Separar textura y dulzor ayuda a entender por qué una fruta refresca y otra empalaga.',
    material: 'Una nota de fruta puede ser un acorde compuesto para evocar la fruta. Su aparición en una pirámide comercial no prueba que la fórmula incluya un extracto de esa fruta.',
    exercise: 'Compara una manzana verde recién cortada con una cucharada de compota. Prueba después dos fragancias frutales a ciegas. ¿Cuál conserva una arista ácida y cuál se vuelve más dulce?',
    source: 'The Perfume Society · Ingredientes', url: 'https://perfumesociety.org/discover-perfume/an-introduction/ingredients/',
  },
];
