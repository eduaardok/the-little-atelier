import { useMemo, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { MagnifyingGlassIcon } from '@phosphor-icons/react'
import { useData, useProfile } from '../lib/db'
import { fmtShort } from '../lib/dates'
import { cash, label, NOTE_KIND, PIN_CATEGORY } from '../lib/labels'
import { eventTitle } from '../lib/special'
import { subjectOf } from '../lib/folders'
import { closeLeaf, openLeaf } from './sheet'
import { openActivity, openEvent, openHabit, openProject, openTask, openTx } from './forms'
import { NAV } from './nav'

const norm = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
interface Hit { key: string; group: string; title: string; detail: ReactNode; run: () => void }

function Search() {
  const [q, setQ] = useState(''), [sel, setSel] = useState(0)
  const data = useData(), cur = useProfile()?.currency
  const go = useNavigate()
  const hits = useMemo(() => {
    const words = norm(q).split(/\s+/).filter(Boolean)
    if (!words.length) return NAV.map((n): Hit => ({ key: n.to, group: 'Ir a', title: n.name, detail: n.sub, run: () => go(n.to) }))
    const m = (...t: (string | null | undefined)[]) => { const x = norm(t.filter(Boolean).join(' ')); return words.every((w) => x.includes(w)) }
    const sub = new Map(data.subjects.map((s) => [s.id, s.name])), of = (id: string | null) => (id ? sub.get(id) : '') ?? ''
    const out: Hit[] = []
    const take = <T,>(group: string, rows: T[], ok: (r: T) => boolean, hit: (r: T) => Omit<Hit, 'group'>) => out.push(...rows.filter(ok).slice(-6).reverse().map((r) => ({ group, ...hit(r) })))
    take('Materias', data.subjects, (s) => m(s.name, s.teacher, s.description), (s) => ({ key: s.id, title: s.name, detail: s.teacher, run: () => go(`/universidad/${s.id}`) }))
    take('Tareas', data.tasks, (t) => m(t.title, t.notes, of(t.subject_id)), (t) => ({ key: t.id, title: t.title, detail: t.done ? 'Hecha' : t.due_date ? fmtShort(t.due_date) : 'Sin fecha', run: () => openTask(t) }))
    take('Eventos', data.events, (t) => m(eventTitle(t), t.notes, t.location, of(t.subject_id)), (t) => ({ key: t.id, title: eventTitle(t), detail: fmtShort(t.date), run: () => openEvent(t) }))
    take('Proyectos', data.projects, (p) => m(p.title, p.description, p.members, of(p.subject_id)), (p) => ({ key: p.id, title: p.title, detail: of(p.subject_id), run: () => openProject(p) }))
    take('Notas', data.notes, (n) => m(n.title, n.body, of(n.subject_id), ...n.items.map((i) => i.text)), (n) => ({ key: n.id, title: n.title || n.body.slice(0, 50) || 'Sin título', detail: of(n.subject_id) || label(NOTE_KIND, n.kind), run: () => go(`/notas?n=${n.id}`) }))
    take('Carpetas', data.note_folders, (f) => m(f.name), (f) => ({ key: f.id, title: f.name, detail: of(subjectOf(data.note_folders, f.id)) || 'My Notes', run: () => go(`/notas?c=f:${f.id}`) }))
    take('Archivos', data.files, (f) => m(f.name, f.kind, of(f.subject_id)), (f) => ({ key: f.id, title: f.name, detail: of(f.subject_id), run: () => go(`/universidad/${f.subject_id}?ver=archivos&f=${f.id}`) }))
    take('Inspiración', data.pins, (p) => m(p.title, p.description, label(PIN_CATEGORY, p.category)), (p) => ({ key: p.id, title: p.title || label(PIN_CATEGORY, p.category), detail: label(PIN_CATEGORY, p.category), run: () => go(`/inspiracion?pin=${p.id}`) }))
    take('Tableros', data.boards, (b) => m(b.name, b.description), (b) => ({ key: b.id, title: b.name, detail: 'Tablero', run: () => go(`/inspiracion?tablero=${b.id}`) }))
    take('Calificaciones', data.grade_items, (g) => m(g.name, of(g.subject_id)), (g) => ({ key: g.id, title: g.name, detail: of(g.subject_id), run: () => go(`/calificaciones?m=${g.subject_id}`) }))
    take('Hábitos', data.habits, (h) => m(h.name), (h) => ({ key: h.id, title: h.name, detail: 'Hábito', run: () => openHabit(h) }))
    take('Movimiento y lectura', data.activities, (a) => !!a.title && m(a.title), (a) => ({ key: a.id, title: a.title, detail: fmtShort(a.date), run: () => openActivity(a) }))
    take('Finanzas', data.transactions, (t) => m(t.note, t.category), (t) => ({ key: t.id, title: t.note || t.category, detail: `${fmtShort(t.date)}, ${cash(t.amount, cur)}`, run: () => openTx(t) }))
    return out
  }, [q, data, cur, go])
  const run = (h?: Hit) => { if (h) { closeLeaf(); h.run() } }
  return <>
    <div className="leaf-body search">
      <div className="search-in"><MagnifyingGlassIcon size={20} /><input data-autofocus autoFocus placeholder="Tareas, notas, materias, archivos…" aria-label="Buscar en todo" value={q}
        onChange={(e) => { setQ(e.target.value); setSel(0) }}
        onKeyDown={(e) => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const n = (sel + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % (hits.length || 1); setSel(n); document.getElementById(`hit-${n}`)?.scrollIntoView({ block: 'nearest' }) } else if (e.key === 'Enter') { e.preventDefault(); run(hits[sel]) } }} /></div>
      <ul>{hits.map((h, i) => <li key={h.key}>
        {h.group !== hits[i - 1]?.group && <p className="muted small group">{h.group}</p>}
        <button id={`hit-${i}`} className="hit" data-sel={i === sel || undefined} onPointerMove={() => setSel(i)} onClick={() => run(h)}><span className="grow clip">{h.title}</span><span className="muted small clip">{h.detail}</span></button>
      </li>)}</ul>
      {!hits.length && <p className="muted" style={{ textAlign: 'center', padding: '24px 0' }}>No encontré nada con “{q}”. Prueba con otra palabra.</p>}
    </div>
  </>
}
export const openSearch = () => openLeaf('Buscar', <Search />)
