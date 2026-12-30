import { useId } from 'react';
import type { Texture } from '../domain/sensoryProfile';

const engraving: Record<Texture, string> = {
  agua_mineral:'M0 6Q6 1 12 6T24 6M0 9Q6 4 12 9T24 9M0 18Q6 23 12 18T24 18',
  lino_aire:'M0 0L24 24M-4 0L20 24M20 0L44 24M-12 0L12 24M12 0L36 24M0 8H9M14 20H23',
  madera_corteza:'M4 0C12 10 -4 14 4 24M9 0C16 9 2 15 9 24M18 0C11 8 25 16 18 24M13 7Q7 16 13 20Q18 12 13 7Z',
  papel_iris:'M1 5l5 -2m5 6l2 -5m6 2l3 3M6 13l-2 3m4 4l5 -2m4 -4l4 1m-4 5l2 2',
  especia_mineral:'M4 4l3 4 -3 3 -2 -4ZM15 1l1 4m4 5l1 2M11 14l4 5 -4 3 -2 -4ZM2 19h1',
  resina_seda:'M0 4C9 4 7 20 16 20Q21 20 24 14M0 8C8 8 7 23 16 23Q21 23 24 18M0 14Q3 8 8 8C17 8 15 4 24 4',
};

export function OlfactoryTextures({ type }: { type: Texture }) {
  const id = useId();
  return <svg className="grain" width="100%" height="100%" aria-hidden="true">
    <defs><pattern id={id} width="24" height="24" patternUnits="userSpaceOnUse">
      <path fill="none" stroke="currentColor" strokeWidth=".8" d={engraving[type]}/>
    </pattern></defs>
    <rect width="100%" height="100%" fill={'url(#'+id+')'}/>
  </svg>;
}
