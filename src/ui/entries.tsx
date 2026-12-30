import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { AnimatePresence, motion } from 'motion/react'
import { CheckCircleIcon, CircleIcon, CompassToolIcon, ChalkboardTeacherIcon, UsersThreeIcon, CakeIcon } from '@phosphor-icons/react'
import { getState, useTable } from '../lib/db'
import type { Entry } from '../lib/agenda'
import type { Task } from '../lib/types'
import { relative, today } from '../lib/dates'
import { label, TASK_KIND } from '../lib/labels'
import { isOwn } from '../lib/special'
import { openSettings } from './settings'
import { Check, SubjectTag } from './kit'
import { openEvent, openProject, openTask, toggleTask } from './forms'

export function useOpenEntry() {
  const go = useNavigate()
  return (e: Entry) => {
    const d = getState().data
    if (e.type === 'clase') return void go(`/universidad/${e.id}`)
    if (e.type === 'tarea') { const t = d.tasks.find((x) => x.id === e.id); if (t) openTask(t) }
    if (e.type === 'evento') { if (isOwn(e.id)) return openSettings(); const t = d.events.find((x) => x.id === e.id); if (t) openEvent(t) }
    if (e.type === 'proyecto') { const t = d.projects.find((x) => x.id === e.id); if (t) openProject(t) }
  }
}
export function useEntryColor() {
  const s = useTable('subjects')
  return (e: Entry) => s.find((x) => x.id === e.subjectId)?.color ?? (e.area === 'universidad' ? 'vino' : 'rosa')
}
export const EntryMark = ({ e, size = 15 }: { e: Entry; size?: number }) =>
  e.type === 'tarea' ? (e.done ? <CheckCircleIcon size={size} weight="fill" /> : <CircleIcon size={size} weight="regular" />) : e.type === 'clase' ? <ChalkboardTeacherIcon size={size} weight="regular" /> : e.type === 'proyecto' ? (e.key[0] === 'x' ? <UsersThreeIcon size={size} weight="regular" /> : <CompassToolIcon size={size} weight="regular" />) : e.cake ? <CakeIcon size={size} weight="regular" /> : <i className="dot" />

export function EntryLine({ e }: { e: Entry }) {
  const open = useOpenEntry(), color = useEntryColor()
  return <li><button className="entry-line" data-c={color(e)} data-done={e.done || undefined} onClick={() => open(e)}>
    <span className="num when">{e.start ?? (e.type === 'evento' ? 'Todo el día' : 'Sin hora')}</span><EntryMark e={e} /><span className="grow"><span className="t">{e.title}</span>{(e.detail || e.end) && <span className="muted small">{[e.end && `hasta ${e.end}`, e.detail].filter(Boolean).join(' · ')}</span>}</span></button></li>
}

/** Fila de tarea. Al marcarla se ve el visto dibujarse antes de que la fila cambie de grupo. */
function TaskRow({ t, compact }: { t: Task; compact?: boolean }) {
  const [on, setOn] = useState(t.done)
  const wait = useRef<{ id: number; run: () => void } | null>(null)
  useEffect(() => setOn(t.done), [t.done])
  useEffect(() => () => { if (wait.current) { clearTimeout(wait.current.id); wait.current.run() } }, [])
  const flip = (v: boolean) => {
    setOn(v)
    if (wait.current) clearTimeout(wait.current.id)
    const run = () => { wait.current = null; if (v !== t.done) toggleTask(t, v) }
    wait.current = { id: window.setTimeout(run, 380), run }
  }
  const late = !t.done && !!t.due_date && t.due_date < today()
  return <div className="task" data-done={on || undefined}>
    <Check on={on} onChange={flip} label={`Completar: ${t.title}`} />
    <button className="grow task-main" onClick={() => openTask(t)}>
      <span className="t"><span>{t.title}</span></span>
      <span className="row wrap meta">
        {t.due_date && <span className={late ? 'tag late' : 'small muted'}>{late ? 'Venció ' : ''}{late ? relative(t.due_date).toLowerCase() : relative(t.due_date)}{t.due_time ? `, ${t.due_time}` : ''}</span>}
        {t.kind !== 'tarea' && <span className="tag">{label(TASK_KIND, t.kind)}</span>}
        <SubjectTag id={t.subject_id} />
        {!compact && !t.subject_id && <span className="small muted">{t.area === 'personal' ? 'Personal' : 'Universidad'}</span>}
      </span>
    </button>
    {t.priority === 'alta' && !on && <span className="tag alta">Alta</span>}
  </div>
}
export const TaskList = ({ tasks, compact }: { tasks: Task[]; compact?: boolean }) => (
  <ul className="tasks"><AnimatePresence initial={false} mode="popLayout">{tasks.map((t) => (
    <motion.li key={t.id} layout="position" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}><TaskRow t={t} compact={compact} /></motion.li>
  ))}</AnimatePresence></ul>
)
const RANK = { alta: 0, media: 1, baja: 2 }
export const byUrgency = (a: Task, b: Task) => (a.due_date ?? '9999').localeCompare(b.due_date ?? '9999') || (a.due_time ?? '99').localeCompare(b.due_time ?? '99') || RANK[a.priority] - RANK[b.priority] || a.created_at.localeCompare(b.created_at)
