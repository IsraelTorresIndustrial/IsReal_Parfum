'use client';

import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowsLeftRight, Copy, Faders, X } from '@phosphor-icons/react';
import { useLab } from '../../context/LabContext';
import { useListPosition } from '../../components/useListPosition';
import { Scene } from '../../components/Landscape';
import { formatClp, formatScore10 } from '../../domain/radar';
import { isStoreCandidate, normalizeSearchText } from '../../domain/search';

const groups = {
  amaderados_bosque: 'Bosque y madera', elegantes_versatiles: 'Oficina',
  cuero_dulzor: 'Cuero y dulzor', frescos_acuaticos: 'Frescos y acuáticos',
};

export default function InvestigarPage() {
  const { hydrated, summaries } = useLab();
  const params = useSearchParams();
  const from = '/investigar' + (params.size ? '?' + params.toString() : '');
  const remember = useListPosition(from, hydrated);
  const [options, setOptions] = useState(false);
  const [notice, setNotice] = useState('');
  const [manual, setManual] = useState('');
  const query = params.get('q') ?? '';
  const group = params.get('grupo') ?? '';
  const sort = params.get('orden') ?? '';
  const opened = params.get('ver');
  const marked = params.getAll('elegido');
  const cards = params.has('tarjetas');
  const onlyMarked = params.has('lista');
  const items = summaries.filter(isStoreCandidate);
  const top = items.filter(s => !!s.fragrance.investigacion?.topVisitaPosicion)
    .sort((a,b) => a.fragrance.investigacion!.topVisitaPosicion! - b.fragrance.investigacion!.topVisitaPosicion!).slice(0,5);
  const selected = items.filter(s => marked.includes(s.fragrance.id));
  const anchor = summaries.find(s => s.isOwnedByMe);
  const search = normalizeSearchText(query);
  const filtered = (onlyMarked ? selected : items).filter(s => {
    const inv = s.fragrance.investigacion;
    if (group === 'top' ? !top.includes(s) : group && inv?.grupo !== group) return false;
    return s.searchBlob.includes(search) || normalizeSearchText(inv?.notaInvestigacion ?? '').includes(search);
  }).sort(({fragrance:a}, {fragrance:b}) => {
    if (sort === 'nombre') return a.nombre.localeCompare(b.nombre, 'es');
    if (sort === 'precio') return (a.precioReferenciaClp ?? Infinity) - (b.precioReferenciaClp ?? Infinity);
    if (sort === 'duracion') return (b.perfilReferencia?.duracionComunitaria ?? -1) - (a.perfilReferencia?.duracionComunitaria ?? -1);
    if (group === 'top') return a.investigacion!.topVisitaPosicion! - b.investigacion!.topVisitaPosicion!;
    return (a.investigacion?.orden ?? 999) - (b.investigacion?.orden ?? 999);
  });

  function update(changes: Record<string, string | string[]>) {
    const next = new URLSearchParams(window.location.search);
    for (const [k,v] of Object.entries(changes)) {
      next.delete(k);
      if (Array.isArray(v)) v.forEach(val => next.append(k,val));
      else if (v) next.set(k,v);
    }
    window.history.replaceState(null, '', '/investigar' + (next.size ? '?' + next : ''));
    setNotice('');
    setManual('');
  }
  function mark(ids: string[]) {
    update({ elegido: [...new Set(ids)], lista: onlyMarked && ids.length ? '1' : '' });
  }
  async function copy() {
    const message = ['Hola, ¿tienen estos perfumes para probar?', ...selected.map(({fragrance:f}) =>
      '• ' + [f.marca, f.nombre, f.version, f.concentracion].filter(Boolean).join(' '))].join('\n');
    try { await navigator.clipboard.writeText(message); setNotice('Lista copiada'); }
    catch { setManual(message); setNotice('Selecciona y copia el texto de abajo.'); }
  }
  if (!hydrated) return <p role="status">Abriendo la lista…</p>;
  return <section className="ir-stack-4 in-store">
    <header>
      <span className="imprint">Investigar</span>
      <h1 className="ir-display-lg">Para probar en tienda</h1>
    </header>
    <div className="store-search">
      <input type="search" className="journal-input" value={query} placeholder="Perfume, marca, tienda o nota"
        aria-label="Buscar en la tienda" onChange={e => update({q:e.target.value,ver:''})}/>
      <button className="text-action" aria-expanded={options} onClick={() => setOptions(!options)}><Faders size={19}/> Filtros</button>
    </div>
    <div className="ir-row">
      <button className="ir-chip" aria-pressed={!onlyMarked && !group} onClick={() => update({ lista:'',grupo:'' })}>Todos ({items.length})</button>
      {!!top.length && <button className="ir-chip" aria-pressed={group === 'top'} onClick={() => update({grupo:group === 'top' ? '' : 'top',lista:''})}>Top {top.length}</button>}
      <button className="ir-chip" disabled={!marked.length && !onlyMarked} aria-pressed={onlyMarked}
        onClick={() => update({ lista:onlyMarked ? '' : '1', grupo:'', q:'' })}>Mi lista ({selected.length})</button>
    </div>
    {options && <div className="ir-card ir-stack-3">
      <div className="ir-row">
        <select className="journal-input" aria-label="Grupo" value={group} onChange={e => update({grupo:e.target.value})}>
          <option value="">Todos los grupos</option>
          {!!top.length && <option value="top">Top {top.length}</option>}
          {Object.entries(groups).map(([id, title]) => <option value={id} key={id}>{title}</option>)}
        </select>
        <select className="journal-input" aria-label="Orden" value={sort} onChange={e => update({orden:e.target.value})}>
          <option value="">Prioridad</option><option value="precio">Menor precio</option>
          {items.some(s => s.fragrance.perfilReferencia?.duracionComunitaria != null) && <option value="duracion">Duración comunitaria</option>}<option value="nombre">Nombre</option>
        </select>
        <button className="ir-chip" aria-pressed={cards} onClick={() => update({tarjetas:cards ? '' : '1'})}>Tarjetas</button>
      </div>
      <div className="ir-row">
        <button className="text-action" onClick={() => mark([...marked,...filtered.map(s => s.fragrance.id)])}>Marcar visibles</button>
        {!!top.length && <button className="text-action" onClick={() => mark(top.map(s => s.fragrance.id))}>Solo Top {top.length}</button>}
        <button className="text-action" onClick={() => mark([])}>Vaciar selección</button>
      </div>
    </div>}
    <div className="ir-row-between">
      <span role="status" className="ir-meta">{filtered.length} {filtered.length === 1 ? 'resultado' : 'resultados'} {groups[group as keyof typeof groups]}</span>
      {(query || group || onlyMarked) && <button className="text-action" onClick={() => update({q:'',grupo:'',lista:''})}>Limpiar <X/></button>}
      {!!selected.length && <button className="ir-btn ir-btn-primary" onClick={copy}><Copy size={18}/> Copiar ({selected.length})</button>}
    </div>
    {notice && <p role="status">{notice}</p>}
    {manual && <textarea className="journal-input" aria-label="Mensaje para la tienda" readOnly value={manual} onFocus={e => e.target.select()}/>}
    {!filtered.length && <p>{items.length ? 'Prueba otro nombre o quita los filtros.' : 'Todavía no hay candidatos. En una ficha puedes marcar «Quiero probarlo».'}</p>}
    <div className={cards ? 'ir-grid-cards' : 'store-list'}>
      {filtered.map(item => {
        const f = item.fragrance;
        const inv = f.investigacion;
        const checked = marked.includes(f.id);
        const detail = cards || opened === f.id;
        return <article key={f.id} className={cards ? 'ir-card' : 'visit'}>
          {cards && <div className="file-art"><Scene item={item}/></div>}
          <div className="visit-row">
            <label><input type="checkbox" checked={checked} aria-label={'Marcar ' + f.nombre}
              onChange={() => mark(checked ? marked.filter(id => id !== f.id) : [...marked,f.id])}/></label>
            <button className="visit-open" aria-expanded={detail} disabled={cards} onClick={() => update({ver:detail ? '' : f.id})}>
              <span className="imprint">{[f.marca, f.concentracion, inv?.topVisitaPosicion && 'Top ' + inv.topVisitaPosicion].filter(Boolean).join(' · ')}</span>
              <strong>{f.nombre}</strong>
              <small>{[f.version, inv?.tiendaReferencia, inv?.agotadoReferencia && 'Agotado al consultar', formatClp(f.precioReferenciaClp)].filter(Boolean).join(' · ')}</small>
            </button>
            {!cards && <span aria-hidden="true">{detail ? '−' : '+'}</span>}
          </div>
          {detail && <div className="ir-stack-3 visit-detail">
            <p>{inv?.notaInvestigacion || f.experienciaOriginal || f.rolColeccion || '¿Qué queda al pasar de papel a piel?'}</p>
            <small>{[inv && groups[inv.grupo],inv?.puntajePredictivoIa != null && 'Afinidad estimada por IA ' + formatScore10(inv.puntajePredictivoIa),
              f.perfilReferencia?.duracionComunitaria != null && 'Duración según la comunidad ' + formatScore10(f.perfilReferencia.duracionComunitaria)].filter(Boolean).join(' · ')}</small>
            <div className="ir-row">
              <Link className="text-action" onClick={remember} prefetch={false} href={'/ficha/'+ encodeURIComponent(f.id) + '?from=' + encodeURIComponent(from)}>Ver ficha</Link>
              <Link className="text-action" onClick={remember} prefetch={false} href={'/laboratorio?a='+ encodeURIComponent(f.id) + '&b=' + encodeURIComponent(anchor?.fragrance.id ?? '')}><ArrowsLeftRight/>Comparar</Link>
            </div>
          </div>}
        </article>;
      })}
    </div>
    <p className="ir-meta">Precios y disponibilidad de referencia. Confírmalos en tienda.</p>
  </section>;
}
