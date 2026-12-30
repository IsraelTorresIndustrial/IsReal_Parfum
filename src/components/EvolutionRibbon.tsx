import type { CSSProperties } from 'react';
import { textures, type SensoryPortrait } from '../domain/sensoryProfile';
import type { Anchor } from '../domain/anchors';
import { OlfactoryTextures } from './OlfactoryTextures';
import { Engraving } from './Engraving';

type Profile = { portrait: SensoryPortrait };
type Tints = Pick<SensoryPortrait, 'palette' | 'primary'>;
function vars(day: string, night: string) {
  return { '--ink-day':day, '--ink-night':night } as CSSProperties;
}

export function inkMix({ palette }: Tints) {
  function gradient(mode: 'day'|'night') {
    let offset = 0;
    const stops = palette.map(c => {
      const start = offset;
      offset += c.weight * 100;
      return c[mode] + ' ' + start.toFixed(2) + '% ' + offset.toFixed(2) + '%';
    });
    return stops.length ? 'linear-gradient(90deg,' + stops.join(',') + ')' : 'transparent';
  }
  return vars(gradient('day'),gradient('night'));
}

export function Signature({ portrait }: Profile) {
  if (!portrait.stages.some(s => s.color)) return null;
  const gradient = (mode: 'day'|'night') => 'linear-gradient(100deg,' +
    portrait.stages.map(s => s.color?.[mode] ?? 'var(--rule)').join(',') + ')';
  return <span aria-hidden="true" className="scent-signature pigment" style={vars(gradient('day'),gradient('night'))}/>;
}

export function EvolutionRibbon({ portrait }: Profile) {
  if (!portrait.hasPyramid) {
    return <p className="empty-portrait">La evolución queda pendiente hasta tener una pirámide documentada.</p>;
  }
  return <section className="evolution" aria-label="Camino de evolución">
    <div className="imprint">Lectura del perfil · Referencia</div>
    <h2>Cómo cambia el aroma</h2>
    <div className="ribbon-track">
      <Signature portrait={portrait}/>
      {portrait.stages.map(stage => <span key={stage.etapa}>
        {stage.texture && <OlfactoryTextures type={stage.texture}/>}
      </span>)}
    </div>
    <ol>
      {portrait.stages.map(({etapa, notes, anchors, label, hint, color},index) =>
        <li key={etapa} className="pigment" style={color ? vars(color.day,color.night) : undefined}>
          <span className="step-index">0{index+1}</span>
          <div>
            <h3>{label}</h3><small>{hint}</small>
            <p>{notes.slice(0,4).join(' · ') || 'Sin notas documentadas'}</p>
            {anchors[0] && <span className="resemblance">{anchors[0].recuerdaA}</span>}
          </div>
        </li>)}
    </ol>
    {portrait.stages.some(s => s.anchors.length > 1) && <details className="all-anchors">
      <summary>¿A qué se parece cada nota?</summary>
      {portrait.stages.map(s => s.anchors.length > 0 && <div key={s.etapa}>
        <h3>{s.label}</h3><AnchorList items={s.anchors} expanded/>
      </div>)}
    </details>}
  </section>;
}

export function AnchorList({items, expanded}: {items: Pick<Anchor,'icono'|'nota'|'recuerdaA'>[]; expanded?: boolean}) {
  return <ul className={'etched-notes' + (expanded ? ' full' : '')}>{items.map((a,i) =>
    <li key={i}><Engraving icon={a.icono}/><span>{a.nota}{expanded && <small>{a.recuerdaA}</small>}</span></li>)}</ul>;
}

export function HerbariumLabel({portrait: p}: Profile) {
  if (!p.primary && !p.keyAnchors.length) return null;
  return <section className="herbarium" aria-label="Herbario olfativo">
    <h2 className="imprint">Perfil de referencia</h2>
    {p.keyAnchors.length > 0 && <AnchorList items={p.keyAnchors}/>}
    {p.primary && <>
      <div className="ink-balance pigment" style={inkMix(p)}/>
      <div className="ink-caption">{p.palette.map(c => <span key={c.key}>
        <i className="pigment" style={vars(c.day,c.night)}/>{c.label} {c.value.toLocaleString('es-CL')}/5
      </span>)}</div>
      <dl>
        <div><dt>Temperatura</dt><dd>{p.temperature}</dd></div>
        <div><dt>Textura</dt><dd>{textures[p.primary]}{p.secondary && ' · ' + textures[p.secondary]}</dd></div>
        <div><dt>Momento</dt><dd>{p.moment}</dd></div>
      </dl>
      <small>Lectura orientativa de los acordes. La franja muestra el peso relativo de los matices destacados.</small>
    </>}
  </section>;
}
