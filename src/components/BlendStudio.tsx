'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowsLeftRight } from '@phosphor-icons/react';
import { useLab } from '../context/LabContext';
import { materials, landscape } from '../domain/landscape';
import type { TipoPerfumeId as Type } from '../domain/radar';
import { Landscape } from './Landscape';

const choices = Object.keys(materials) as Type[];
function parse(value: string | null, fallback: Type) {
  return choices.find(t => t === value) ?? fallback;
}

export function BlendStudio() {
  const { summaries } = useLab();
  const params = useSearchParams();
  const first = parse(params.get('principal'), 'amaderado_verde');
  const second = parse(params.get('matiz'), 'fresco_acuatico');
  const accent = first === second ? choices.find(t => t !== first)! : second;
  const art = landscape(first, accent, true);
  const from = encodeURIComponent('/atlas?' + params);
  const exactMatches = summaries.filter(s => s.tipos[0] === first && s.tipos[1] === accent);
  const matches = exactMatches.length
    ? exactMatches
    : summaries.filter(s => s.tipos.includes(first) && s.tipos.includes(accent));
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
      {!!matches.length && <div>
        <span className="imprint">Con esta combinación</span>
        {matches.slice(0, 4).map(({ fragrance: f }) => <Link key={f.id} className="text-action"
          prefetch={false} href={'/ficha/' + encodeURIComponent(f.id) + '?from=' + from}>{f.nombre} ↗</Link>)}
      </div>}
      <small>Estas escenas son interpretaciones visuales. Las proporciones y los ingredientes reales pueden variar.</small>
    </div>
  </section>;
}
