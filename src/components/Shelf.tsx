import { useMemo } from 'react';
import { Signature } from './EvolutionRibbon';
import { sensoryProfile, textures } from '../domain/sensoryProfile';
import Link from 'next/link';
import type { CSSProperties } from 'react';
import { Landscape, pictureFor } from './Landscape';
import { Check, Plus } from '@phosphor-icons/react';
import { getPerfumeTypeDef, formatScore10 } from '../domain/radar';
import type { FragranceDerivedSummary as Item } from '../domain/search';

export function Shelf({ items, from, list, selected = [], onToggle, remember }: {
  items: Item[];
  from: string;
  list?: boolean;
  selected?: string[];
  onToggle?: (id: string) => void;
  remember?: () => void;
}) {
  const portraits = useMemo(() => items.map(item => sensoryProfile(item.fragrance)), [items]);
  return (
    <div className={list ? 'catalog-list' : 'shelf'}>
      {items.map((item,i) => {
        const portrait = portraits[i]!;
        const f = item.fragrance;
        const art = pictureFor(item);
        const checked = selected.includes(f.id);
        const label = item.tipos[0] ? getPerfumeTypeDef(item.tipos[0]).shortLabel : null;
        const phrase = item.latestObservation?.frase || f.experienciaOriginal || f.rolColeccion;
        const status = f.propiedad === 'confirmada' ? 'En mi estante'
          : f.propiedad === 'compra_historica' ? 'Compra histórica' : item.needsReview ? 'Por confirmar' : item.isTested ? 'Probado' : 'Por probar';
        return (
          <article key={f.id} className="edition" style={{ '--hue': art.hue } as CSSProperties}>
            <Link className="edition-link" prefetch={false} onClick={remember}
              href={'/ficha/' + encodeURIComponent(f.id) + '?from=' + encodeURIComponent(from)}>
              <div className="edition-art">
                <Landscape art={art} portrait={portrait} />
                <Signature portrait={portrait}/>
                {(art.title || label || portrait.primary) && !list && (
                  <span className="scent-title">
                    {art.detail && art.title ? art.title : portrait.primary ? textures[portrait.primary] : label}
                  </span>
                )}
              </div>
              <div className="edition-copy">
                <span className="imprint">{f.marca || status}</span>
                <h3>{f.nombre}</h3>
                {f.version && <small>{f.version}</small>}
                {phrase && <p>{phrase}</p>}
                <small>
                  {[
                    portrait.primary ? textures[portrait.primary] : list && label ? label : null,
                    onToggle ? status : null,
                    f.afinidadEstimada != null ? formatScore10(f.afinidadEstimada) : null,
                  ].filter(Boolean).join(' · ')}
                </small>
              </div>
            </Link>
            {onToggle && <button className="shelf-pick" type="button" disabled={!checked && selected.length === 3}
              aria-label={'Comparar ' + f.nombre} title="Comparar" aria-pressed={checked} onClick={() => onToggle(f.id)}>
              {checked ? <Check size={18} weight="bold"/> : <Plus size={18}/>}
            </button>}
          </article>
        );
      })}
    </div>
  );
}
