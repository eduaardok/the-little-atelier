import { useState } from 'react'
import { ArrowSquareOutIcon, MagnifyingGlassIcon, PencilSimpleIcon, PlusIcon, PushPinIcon } from '@phosphor-icons/react'
import { add, removeWithUndo, update, useTable } from '../lib/db'
import type { LinkRow } from '../lib/types'
import { host, webUrl } from '../lib/ideas'
import { Empty, Field, Foot, Grow, LeafForm, PageHead } from '../ui/kit'
import { closeLeaf, openLeaf } from '../ui/sheet'

const norm = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
const topicsOf = (l: LinkRow[]) => [...new Set(l.map((x) => x.topic).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es'))
function LinkForm({ row, topic = '' }: { row: LinkRow | null; topic?: string }) {
  const [d, setD] = useState({ url: row?.url ?? '', title: row?.title ?? '', topic: row?.topic ?? topic, note: row?.note ?? '' }), topics = topicsOf(useTable('links'))
  const url = webUrl(d.url), set = (p: Partial<typeof d>) => setD({ ...d, ...p })
  const save = () => { if (!url) return; const v = { url, title: (d.title.trim() || host(url)).slice(0, 160), topic: d.topic.trim(), note: d.note.trim() }; closeLeaf(); if (row) update('links', row.id, v); else add('links', v) }
  return <LeafForm onEnter={save}><div className="leaf-body">
    <Field label="Dirección"><input className="input" data-autofocus inputMode="url" autoCapitalize="none" maxLength={2000} placeholder="Pega el enlace" value={d.url} onChange={(e) => set({ url: e.target.value })} /></Field>
    {d.url.trim() && !url && <p className="small" style={{ color: 'var(--alert)' }}>Eso no parece una página web. Revisa que esté completa.</p>}
    <Field label="Nombre"><input className="input" maxLength={160} placeholder={url ? host(url) : 'Opcional'} value={d.title} onChange={(e) => set({ title: e.target.value })} /></Field>
    <Field label="Tema"><input className="input" list="temas" maxLength={40} placeholder="Ej. Programación, recetas, regalos" value={d.topic} onChange={(e) => set({ topic: e.target.value })} /></Field><datalist id="temas">{topics.map((t) => <option key={t} value={t} />)}</datalist>
    <Field label="Nota"><Grow className="input" maxLength={500} placeholder="Para qué sirve" value={d.note} onChange={(e) => set({ note: e.target.value })} /></Field>
  </div>{row ? <div className="leaf-foot"><button type="button" className="btn danger" onClick={() => { closeLeaf(); removeWithUndo('links', row, 'Enlace eliminado') }}>Eliminar</button><button className="btn main" disabled={!url}>Guardar</button></div> : <Foot isNew ok={!!url} create={save} label="Guardar enlace" />}</LeafForm>
}
export default function Enlaces() {
  const all = useTable('links'), topics = topicsOf(all), [pick, setPick] = useState(''), [q, setQ] = useState(''), topic = topics.includes(pick) ? pick : ''
  const list = all.filter((l) => (!topic || l.topic === topic) && norm([l.title, l.url, l.topic, l.note].join(' ')).includes(norm(q.trim()))).sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.created_at.localeCompare(a.created_at))
  return <div className="page">
    <PageHead title="Enlaces" sub="Páginas y recursos que quieres volver a encontrar"><button className="btn main" onClick={() => openLeaf('Nuevo enlace', <LinkForm row={null} topic={topic} />)}><PlusIcon size={18} />Nuevo enlace</button></PageHead>
    {all.length > 0 && <div className="search-in"><MagnifyingGlassIcon size={18} /><input type="search" placeholder="Buscar en mis enlaces" aria-label="Buscar en mis enlaces" value={q} onChange={(e) => setQ(e.target.value)} /></div>}
    {topics.length > 0 && <div className="t-chips" role="group" aria-label="Tema">{['', ...topics].map((t) => <button key={t} aria-pressed={topic === t} onClick={() => setPick(t)}>{t || 'Todos'}</button>)}</div>}
    <section className="panel">{list.length ? <ul className="t-list">{list.map((l) => <li key={l.id}><a className="grow" href={webUrl(l.url) ?? undefined} target="_blank" rel="noopener noreferrer"><b>{l.title}<ArrowSquareOutIcon size={15} /></b><span className="muted small clip">{[host(l.url), !topic && l.topic].filter(Boolean).join(' · ')}</span>{l.note && <span className="muted small two-lines">{l.note}</span>}</a>
      <button className="icon-btn" aria-pressed={l.pinned} aria-label={`Fijar ${l.title}`} title="Fijar arriba" onClick={() => update('links', l.id, { pinned: !l.pinned })}><PushPinIcon size={19} weight={l.pinned ? 'fill' : 'regular'} /></button><button className="icon-btn" aria-label={`Editar ${l.title}`} title="Editar" onClick={() => openLeaf('Enlace', <LinkForm row={l} />)}><PencilSimpleIcon size={19} /></button></li>)}</ul>
      : <Empty title={all.length ? 'Nada coincide' : 'Guarda tu primer enlace'}>{all.length ? 'Prueba con otra palabra u otro tema.' : 'Un tutorial, una herramienta, una tienda. Ponles un tema y se agrupan solos.'}</Empty>}</section>
  </div>
}
