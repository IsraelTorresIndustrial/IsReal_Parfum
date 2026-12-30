import { Fragment } from 'react';
import { textures, type SensoryPortrait } from '../domain/sensoryProfile';
import { Signature } from './EvolutionRibbon';

export function sensoryRows(profiles: SensoryPortrait[], different: boolean, includeStages = false) {
  const rows = [
    {label:'Temperatura', values:profiles.map(p => p.temperature)},
    {label:'Textura', values:profiles.map(p => p.primary ? [textures[p.primary],p.secondary && textures[p.secondary]].filter(Boolean).join(' · ') : null)},
    {label:'Momento orientativo', values:profiles.map(p => p.moment)},
    ...(includeStages ? [0,1,2].map(i => ({
      label:profiles[0]?.stages[i]?.label,
      values:profiles.map(p => p.stages[i]?.notes.slice(0,3).join(' · ') || null),
    })) : []),
  ];
  return rows.filter(r => r.values.some(Boolean) && (!different || new Set(r.values).size > 1));
}

export function SensoryRows({profiles, rows}: {profiles: SensoryPortrait[]; rows: ReturnType<typeof sensoryRows>}) {
  if (!rows.length) return null;
  return <>
    <tr><th className="sensory-caption" colSpan={profiles.length}>Evolución · Perfil de referencia</th></tr>
    <tr className="compare-ink">{profiles.map((p,i) => <td key={i}><Signature portrait={p}/></td>)}</tr>
    {rows.map(r => <Fragment key={r.label}>
      <tr><th colSpan={profiles.length}>{r.label}</th></tr>
      <tr>{r.values.map((v,i) => <td key={i}>{v ?? 'Sin dato'}</td>)}</tr>
    </Fragment>)}
  </>;
}
