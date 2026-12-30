import Link from 'next/link';
import { familyStudy, textures } from '../domain/sensoryProfile';
import type { TipoPerfumeId } from '../domain/radar';
import { useLab } from '../context/LabContext';
import { AnchorList, inkMix } from './EvolutionRibbon';
import { OlfactoryTextures } from './OlfactoryTextures';

export function ScentStudy({ main, accent, from }: {main: TipoPerfumeId; accent?: TipoPerfumeId; from: string}) {
  const {summaries} = useLab();
  const study = familyStudy(main, summaries, accent);
  return <section className="study-block" aria-label="Referencias para reconocer el aroma">
    <div className="study-sample">
      <span className="study-patch pigment" style={inkMix(study)}>
        {study.primary && <OlfactoryTextures type={study.primary}/>}
      </span>
      <div><span className="imprint">Sensación orientativa</span>
        <strong>{study.temperature} · {study.primary && textures[study.primary]}</strong>
      </div>
    </div>
    <p className="ir-meta">Tres referencias para imaginar el aroma</p>
    <AnchorList items={study.anchors} expanded/>
    {study.matches.length > 0 ? <div className="study-examples">
      <span className="imprint">{accent ? 'Acordes cercanos en el archivo' : 'En el archivo'}</span>
      {study.matches.map(({item}) => <Link key={item.fragrance.id} prefetch={false}
        href={'/ficha/' + encodeURIComponent(item.fragrance.id) + '?from=' + from}>{item.fragrance.nombre} ↗</Link>)}
    </div> : <small>No hay ejemplos documentados para esta selección.</small>}
  </section>;
}
