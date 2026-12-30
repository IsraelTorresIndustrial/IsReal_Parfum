import Image from 'next/image';
import type { CSSProperties } from 'react';
import { landscape } from '../domain/landscape';
import type { FragranceDerivedSummary } from '../domain/search';

export function pictureFor(item: FragranceDerivedSummary) {
  const clean = /\b(limpi\w*|jabon\w*|algodon|lino|ropa lavada)\b/.test(item.searchBlob);
  const group = item.fragrance.investigacion?.grupo;
  if (!item.tipos.length && group) {
    const backdrop = { amaderados_bosque: 'amaderado_verde', frescos_acuaticos: 'fresco_acuatico',
      elegantes_versatiles: 'citrico_limpio', cuero_dulzor: 'especiado_nocturno' } as const;
    return { ...landscape(backdrop[group], undefined, true), title: 'Línea de investigación' };
  }
  return landscape(item.tipos[0], item.tipos[1], clean);
}

export function Landscape({ art }: { art: ReturnType<typeof landscape> }) {
  return <span key={art.key} className="scene fragrance-art" data-image={art.key}
    data-dominant={art.dominant} aria-hidden="true"
    style={{ '--glow': art.light } as CSSProperties}>
    <Image loading="lazy" alt="" width={504} height={504} src={art.image} unoptimized/>
    {art.overlay && <Image loading="lazy" alt="" width={506} height={335} className="undertone" src={art.overlay} unoptimized/>}
  </span>;
}

export function Scene({ item }: { item: FragranceDerivedSummary }) {
  return <Landscape art={pictureFor(item)} />;
}
