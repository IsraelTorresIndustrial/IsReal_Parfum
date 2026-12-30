import { ScentStudy } from './ScentStudy';
import Image from 'next/image';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { fieldGuide } from '../domain/fieldGuide';

export function FieldGuide() {
  const params = useSearchParams();
  const entry = fieldGuide.find(e => e.id === params.get('familia')) ?? fieldGuide[0]!;
  return <section className="ir-stack-4">
    <nav className="scent-rail" aria-label="Elegir un aroma">
      {fieldGuide.map(e => <button className="scent-swatch" key={e.id} aria-pressed={e.id === entry.id}
        onClick={() => window.history.replaceState(null, '', '/atlas?tab=familias&familia=' + e.id)}>
        <span style={{backgroundImage:'url(/escenas/' + e.id + '.webp)'}}/>{e.title}</button>)}
    </nav>
    <article className="lesson" key={entry.id}>
      <Image loading="lazy" src={'/escenas/' + entry.id + '.webp'} alt="" className="scene" width={506} height={335} unoptimized/>
      <div className="ir-stack-4">
        <span className="imprint">{entry.title} · Cómo reconocerlo</span>
        <h2 className="ir-display-lg">{entry.question}</h2>
        <p>{entry.impression}</p>
        <ScentStudy main={entry.id} from={encodeURIComponent('/atlas?tab=familias&familia='+entry.id)}/>
        <details className="ir-disclosure"><summary>Qué hay detrás del aroma</summary>
          <p>{entry.material}</p>
          <a className="text-action" href={entry.url} rel="noreferrer" target="_blank">{entry.source} ↗</a>
          {entry.id === 'floral' && <a className="text-action" target="_blank" rel="noreferrer" href="https://www.firmenich.com/sites/default/files/uploads/files/ingredients/marketing-sheet/perfumery/HEDIONE_964898.pdf">Firmenich · Hedione® ↗</a>}
          {entry.id === 'amaderado_verde' && <a className="text-action" target="_blank" rel="noreferrer" href="https://perfumesociety.org/fragrance-families/fougere/">The Perfume Society · Fougère ↗</a>}
        </details>
        <details className="ir-disclosure"><summary>Prueba de contraste</summary><p>{entry.exercise}</p></details>
        <Link className="text-action" prefetch={false} href={'/coleccion?prop=todos&tipos=' + entry.id}>Buscar este aroma en el archivo →</Link>
      </div>
    </article>
    <details className="ir-disclosure">
      <summary>Cómo leer estas familias y de dónde vienen</summary>
      <div className="ir-stack-3">
        <p>Agrupé siete perfiles para explorar mi colección. Pueden superponerse. La rueda de Michael Edwards usa otras divisiones y acerca familias que comparten rasgos.</p>
        <p>Una nota es el olor que se quiere evocar. Un acorde combina materiales para producir una impresión conjunta. La materia prima es un ingrediente de la fórmula. “Me recuerda a la costa” es mi percepción, y puede ser distinta de la tuya.</p>
        <p>Prueba con secantes identificados y espera a que pase el primer golpe de alcohol. Anota dos palabras antes de mirar la pirámide. Vuelve más tarde y registra qué cambió. Los ejercicios son propuestas personales.</p>
        <div className="ir-row">
          <a className="text-action" target="_blank" rel="noreferrer" href="https://www.fragrancesoftheworld.com/Docs/Fragrance-Wheels-2024.pdf">Michael Edwards · Rueda 2024 ↗</a>
          <a className="text-action" target="_blank" rel="noreferrer" href="https://perfumesociety.org/discover-perfume/an-introduction/faq/">The Perfume Society · Secantes y piel ↗</a>
          <a className="text-action" target="_blank" rel="noreferrer" href="https://monell.org/what-genetics-can-tell-us-about-comprehending-the-world-through-smell/">Monell · Diferencias de percepción ↗</a>
        </div>
        <small>Fuentes consultadas el 30 de diciembre de 2026.</small>
      </div>
    </details>
  </section>;
}
