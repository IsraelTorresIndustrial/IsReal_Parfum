import Link from 'next/link';
import { type findOlfactoryPeers, sensoryProfile, textures } from '../domain/sensoryProfile';
import { Signature } from './EvolutionRibbon';

export function Peers({ peers, id }: { peers: ReturnType<typeof findOlfactoryPeers>; id: string }) {
  return <section className="col-12 cousins">
    <span className="imprint">Lectura del perfil · Referencia</span>
    <h2 className="ir-display-lg">Primos en tu archivo</h2>
    <p className="ir-meta">El porcentaje compara acordes o matices. Las notas en común también influyen en el orden.</p>
    <div className="peer-grid">
      {peers.map(({item, badge, percentage, bridge, contrast}) => {
        const peerPortrait = sensoryProfile(item.fragrance);
        const ownStatus = item.isOwnedByMe
          ? 'En mi estante'
          : item.activeWish || item.fragrance.prioridadOrigen === 'inmediata'
            ? 'En Próximos'
            : 'Probado';
        return (
          <article key={item.fragrance.id}>
            <Signature portrait={peerPortrait}/>
            <div className="ir-row-between" style={{ gap: '8px' }}>
              <div className="kindred"><strong>{percentage} %</strong> {badge}</div>
              <span className={`ir-badge ${item.isOwnedByMe ? 'ir-badge-owned' : ''}`} style={{ fontSize: '11.5px', padding: '2px 9px' }}>
                {ownStatus}
              </span>
            </div>
            <div>
              <h3>{item.fragrance.nombre}</h3>
              {peerPortrait.primary && (
                <small className="ir-meta" style={{ fontSize: '12.5px' }}>
                  {[peerPortrait.temperature, textures[peerPortrait.primary]].filter(Boolean).join(' · ')}
                </small>
              )}
            </div>
            <p><b>Puente</b> {bridge}</p>
            <p><b>Qué cambia</b> {contrast}</p>
            <Link prefetch={false} href={'/laboratorio?' + new URLSearchParams({a:id,b:item.fragrance.id})}>
              Comparar cara a cara →
            </Link>
          </article>
        );
      })}
    </div>
  </section>;
}
