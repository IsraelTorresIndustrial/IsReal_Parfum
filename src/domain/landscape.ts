import type { TipoPerfumeId } from './radar';

// El orden importa. Cada clave describe primero lo que predomina.
export const materials = {
  amaderado_verde: { key: 'bosque', label: 'Madera', color: '#85704b', aroma: 'corteza, hojas y musgo' },
  fresco_acuatico: { key: 'mar', label: 'Acuático', color: '#2c849d', aroma: 'aire salino y espuma' },
  citrico_limpio: { key: 'brisa', label: 'Limpio', color: '#6db5a4', aroma: 'lino fresco y cáscara de limón' },
  dulce_ambar: { key: 'ambar', label: 'Dulce', color: '#c67c32', aroma: 'vainilla y resina tibia' },
  floral: { key: 'flor', label: 'Floral', color: '#be678a', aroma: 'pétalos recién abiertos' },
  frutal: { key: 'fruta', label: 'Frutal', color: '#b35138', aroma: 'pulpa de fruta madura' },
  especiado_nocturno: { key: 'especia', label: 'Especiado', color: '#894932', aroma: 'canela y cardamomo' },
} satisfies Record<TipoPerfumeId, {key:string; label:string; color:string; aroma:string}>;

export const paintings = new Map<string, [string, string]>([
  ['bosque-mar', ['Costa de cedro', 'Un bosque tallado por la marea. El mar aparece en las vetas de la madera.']],
  ['mar-bosque', ['Marea de pinos', 'La ola envuelve el paisaje. Al fondo queda un solo árbol frente al viento.']],
  ['brisa-bosque', ['Deshielo', 'Un golpe de aire helado y hojas verdes. La madera se asoma cuando el hielo se derrite.']],
  ['ambar-especia', ['Caramelo de medianoche', 'El ámbar se pliega como caramelo. Las especias quiebran esa suavidad.']],
  ['flor-ambar', ['Jardín de miel', 'Primero los pétalos. Una gota de miel les da una textura más densa.']],
  ['mar-fruta', ['Isla sumergida', 'Agua fría y un destello de fruta tropical entre las burbujas.']],
  ['brisa-mar', ['Lino al viento', 'La tela recién lavada se infla con el aire de la costa.']],
  ['mar-brisa', ['Sal y limón', 'La espuma levanta una cinta de cáscara cítrica.']],
  ['bosque-brisa', ['El bosque respira', 'Entre las vetas de cedro pasa una corriente de aire limpio.']],
  ['ambar-bosque', ['Savia dorada', 'La resina captura la luz. La corteza le da un fondo seco.']],
  ['bosque-ambar', ['Dunas de ébano', 'Madera oscura hasta el horizonte y un hilo dulce entre las vetas.']],
  ['fruta-mar', ['Laguna de higo', 'Una fruta madura se abre y deja ver una pequeña bahía.']],
  ['ambar-flor', ['Pétalos en ámbar', 'Un remolino de miel guarda pétalos de rosa en su interior.']],
  ['especia-ambar', ['Canela encendida', 'Cortezas de canela, aire cálido y un hilo de miel.']],
  ['ambar-mar', ['Espuma de vainilla', 'Una ola de crema de vainilla se levanta sobre el mar.']],
  ['mar-ambar', ['Ámbar a la deriva', 'El agua disuelve un trozo de ámbar. Apenas queda una hebra dulce.']],
  ['fruta-ambar', ['Durazno de seda', 'Fruta jugosa al centro de una ola de crema.']],
]);

export function landscape(primary?: TipoPerfumeId, secondary?: TipoPerfumeId, linen = false) {
  const main = primary && materials[primary];
  const accent = secondary && primary !== secondary ? materials[secondary] : undefined;
  const key = main && accent ? main.key + '-' + accent.key : '';
  const painting = paintings.get(key);
  const background = primary === 'citrico_limpio' && linen ? 'lino' : primary ?? 'estuche';
  return {
    key: key || background,
    dominant: main?.key,
    hue: main?.color ?? '#85643d',
    light: accent?.color ?? main?.color ?? '#85643d',
    title: painting?.[0] ?? (main && accent ? main.label + ' · ' + accent.label : main?.label),
    detail: painting?.[1] ?? (main && accent ? 'Imagina ' + main.aroma + '. Al fondo aparece otro matiz de ' + accent.aroma + '.' : ''),
    image: '/escenas/' + (painting ? 'mezclas/' + key : background) + '.webp',
    overlay: !painting && main && accent ? '/escenas/' + (secondary === 'citrico_limpio' ? 'lino' : secondary) + '.webp' : null,
  };
}
