'use client';

import { ScentStudy } from './ScentStudy';
import { useSearchParams } from 'next/navigation';
import { ArrowsLeftRight } from '@phosphor-icons/react';
import { materials, landscape } from '../domain/landscape';
import type { TipoPerfumeId as Type } from '../domain/radar';
import { Landscape } from './Landscape';

const choices = Object.keys(materials) as Type[];
function parse(value: string | null, fallback: Type) {
  return choices.find(t => t === value) ?? fallback;
}

export function BlendStudio() {
  const params = useSearchParams();
  const first = parse(params.get('principal'), 'amaderado_verde');
  const second = parse(params.get('matiz'), 'fresco_acuatico');
  const accent = first === second ? choices.find(t => t !== first)! : second;
  const art = landscape(first, accent, true);
  const from = encodeURIComponent('/atlas?' + params);
  function change(principal: Type, matiz: Type) {
    const query = new URLSearchParams({ tab: 'mezclas', principal, matiz });
    window.history.replaceState(null, '', '/atlas?' + query);
  }
  return <section className="blend-studio">
    <div className="blend-window">
      <Landscape art={art}/>
      <div aria-live="polite" aria-atomic="true">
        <span>{materials[first].label} · {materials[accent].label}</span>
        <h2>{art.title}</h2>
      </div>
    </div>
    <div className="blend-controls ir-stack-4">
      <span className="imprint">Paisajes olfativos</span>
      <div className="blend-inputs">
        <label>Predomina
          <select className="journal-input" value={first} onChange={e => {
            const value = parse(e.target.value, first);
            change(value, value === accent ? first : accent);
          }}>
            {choices.map(t => <option key={t} value={t}>{materials[t].label}</option>)}
          </select>
        </label>
        <button className="text-action" title="Invertir aromas" aria-label="Invertir aromas" onClick={() => change(accent, first)}>
          <ArrowsLeftRight size={22}/>
        </button>
        <label>De fondo
          <select className="journal-input" value={accent} onChange={e => change(first, parse(e.target.value, accent))}>
            {choices.filter(t => t !== first).map(t => <option key={t} value={t}>{materials[t].label}</option>)}
          </select>
        </label>
      </div>
      <p>{art.detail}</p>
      <p className="ir-meta">Invierte los dos aromas con las flechas. ¿Qué cambia en tu cabeza al imaginar el mismo par en otro orden?</p>
      <ScentStudy main={first} accent={accent} from={from}/>
      <small>Estas escenas son interpretaciones visuales. Las proporciones y los ingredientes reales pueden variar.</small>
    </div>
  </section>;
}
