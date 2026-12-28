import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import { ArrowLeftIcon, ListChecksIcon, MagnifyingGlassIcon, PlusIcon, PushPinIcon, TrashIcon, XIcon } from '@phosphor-icons/react'
import { add, removeWithUndo, update, useTable } from '../lib/db'
import type { Note, NoteItem, NoteKind } from '../lib/types'
import { at, fmtLong, iso, localDate, nowTime, relative } from '../lib/dates'
import { label, NOTE_KIND } from '../lib/labels'
import { Check, Empty, Field, Grow, PageHead, Seg, Select, SubjectSelect, SubjectTag } from '../ui/kit'

const norm = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
export default function Notes() {
  const notes = useTable('notes'), subjects = useTable('subjects')
  const [q, setQ] = useSearchParams(), [text, setText] = useState(''), [kind, setKind] = useState<'' | NoteKind>(''), [sub, setSub] = useState('')
  const sel = notes.find((n) => n.id === q.get('n'))
  const list = useMemo(() => notes.filter((n) => (!kind || n.kind === kind) && (!sub || (sub === 'personal' ? !n.subject_id : n.subject_id === sub)) && norm([n.title, n.body, ...n.items.map((i) => i.text)].join(' ')).includes(norm(text.trim())))
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updated_at.localeCompare(a.updated_at)), [notes, kind, sub, text])
  const create = () => { const n = add('notes', { kind: kind || 'nota', subject_id: sub && sub !== 'personal' ? sub : null, items: kind === 'lista' ? [{ id: crypto.randomUUID(), text: '', done: false }] : [] }); setText(''); setQ({ n: n.id }) }
  return <div className="page notes" data-open={!!sel || undefined}>
    <PageHead title="My Notes" sub="Apuntes y notas"><button className="btn main" onClick={create}><PlusIcon size={18} />Nueva nota</button></PageHead>
    <div className="notes-grid">
      <section className="note-list">
        <div className="search-in"><MagnifyingGlassIcon size={18} /><input type="search" placeholder="Buscar en mis notas" aria-label="Buscar en mis notas" value={text} onChange={(e) => setText(e.target.value)} /></div>
        <Seg label="Tipo" value={kind} options={[['', 'Todas'], ['nota', 'Notas'], ['lista', 'Listas'], ['idea', 'Ideas'], ['recordatorio', 'Avisos']]} onChange={setKind} />
        <Select label="Materia" value={sub} options={[['', 'Todas las materias y personales'], ['personal', 'Solo personales'], ...subjects.map((s) => [s.id, s.name] as const)]} onChange={setSub} />
        <ul>{list.map((n) => <li key={n.id}><button className="note-item" aria-pressed={n.id === sel?.id} onClick={() => setQ({ n: n.id })}><span className="row"><b className="grow clip">{n.title || 'Sin título'}</b>{n.pinned && <PushPinIcon size={15} weight="fill" />}</span><span className="muted small two-lines">{n.body || n.items.map((i) => i.text).filter(Boolean).join(', ') || 'Vacía'}</span><span className="row meta"><span className="muted small">{relative(localDate(n.updated_at))}</span><SubjectTag id={n.subject_id} /></span></button></li>)}</ul>
        {!list.length && <Empty title={notes.length ? 'Nada coincide' : 'Tu primer apunte'}>{notes.length ? 'Prueba con otra palabra o quita los filtros.' : 'Guarda apuntes de clase, ideas para tus proyectos, listas de materiales.'}</Empty>}
      </section>
      <section className="panel note-paper">{sel ? <Editor key={sel.id} n={sel} back={() => setQ({})} /> : <Empty title="Elige una nota">O crea una nueva. Todo se guarda mientras escribes.</Empty>}</section>
    </div>
  </div>
}
function Editor({ n, back }: { n: Note; back: () => void }) {
  const set = (p: Partial<Note>) => update('notes', n.id, p)
  const items = (f: (l: NoteItem[]) => NoteItem[]) => set({ items: f(n.items) })
  const [focus, setFocus] = useState('')
  const insert = (after?: string) => { const it = { id: crypto.randomUUID(), text: '', done: false }; setFocus(it.id); items((l) => { const i = after ? l.findIndex((x) => x.id === after) + 1 : l.length; return [...l.slice(0, i), it, ...l.slice(i)] }) }
  const remind = n.remind_at ? new Date(n.remind_at) : null, rd = remind ? iso(remind) : '', rt = remind ? `${String(remind.getHours()).padStart(2, '0')}:${String(remind.getMinutes()).padStart(2, '0')}` : ''
  return <article className="editor">
    <div className="row note-tools"><button className="icon-btn only-small" aria-label="Volver a mis notas" onClick={back}><ArrowLeftIcon /></button><Select label="Tipo de nota" value={n.kind} options={NOTE_KIND} onChange={(kind) => set({ kind })} /><SubjectSelect value={n.subject_id} empty="Personal" onChange={(subject_id) => set({ subject_id })} /><span className="grow" />
      <button className="icon-btn" aria-pressed={n.pinned} aria-label={n.pinned ? 'Quitar de fijadas' : 'Fijar arriba'} onClick={() => set({ pinned: !n.pinned })}><PushPinIcon weight={n.pinned ? 'fill' : 'light'} /></button>
      <button className="icon-btn" aria-label="Añadir lista de pendientes" onClick={() => insert()}><ListChecksIcon /></button>
      <button className="icon-btn" aria-label="Eliminar nota" onClick={() => { back(); removeWithUndo('notes', n, 'Nota eliminada') }}><TrashIcon /></button></div>
    <Grow className="note-title" aria-label="Título" placeholder="Título" maxLength={200} value={n.title} onChange={(e) => set({ title: e.target.value.replace(/\n/g, ' ') })} />
    <p className="muted small">{label(NOTE_KIND, n.kind)}, editada {relative(localDate(n.updated_at)).toLowerCase()}</p>
    {n.kind === 'recordatorio' && <div className="two"><Field label="Avisarme el"><input type="date" className="input" value={rd} onChange={(e) => set({ remind_at: e.target.value ? at(e.target.value, rt || '09:00').toISOString() : null })} /></Field><Field label="A las"><input type="time" className="input" disabled={!rd} value={rt} onChange={(e) => e.target.value && set({ remind_at: at(rd, e.target.value).toISOString() })} /></Field>{remind && remind.getTime() < Date.now() && <p className="muted small">Este aviso ya pasó ({fmtLong(rd)}, {rt}). Son las {nowTime()}.</p>}</div>}
    {n.items.length > 0 && <ul className="checklist">{n.items.map((i) => <li key={i.id}><Check on={i.done} label={i.text || 'Elemento'} onChange={(done) => items((l) => l.map((x) => (x.id === i.id ? { ...x, done } : x)))} />
      <input aria-label="Elemento de la lista" autoFocus={focus === i.id} data-done={i.done || undefined} value={i.text} placeholder="Elemento" onChange={(e) => items((l) => l.map((x) => (x.id === i.id ? { ...x, text: e.target.value } : x)))}
        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); insert(i.id) } else if (e.key === 'Backspace' && !i.text) { e.preventDefault(); items((l) => l.filter((x) => x.id !== i.id)) } }} />
      <button className="icon-btn" aria-label="Quitar elemento" onClick={() => items((l) => l.filter((x) => x.id !== i.id))}><XIcon size={16} /></button></li>)}<li><button className="btn quiet tight" onClick={() => insert()}><PlusIcon size={15} />Añadir elemento</button></li></ul>}
    <Grow className="note-body" aria-label="Contenido" placeholder="Escribe aquí…" value={n.body} onChange={(e) => set({ body: e.target.value })} />
  </article>
}
