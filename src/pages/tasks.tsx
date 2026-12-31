import { useState } from 'react'
import { PlusIcon, CaretRightIcon } from '@phosphor-icons/react'
import { useTable } from '../lib/db'
import type { Task } from '../lib/types'
import { addDays } from '../lib/dates'
import { AREA, PRIORITY } from '../lib/labels'
import { Empty, PageHead, Seg, Select } from '../ui/kit'
import { byUrgency, TaskList } from '../ui/entries'
import { QuickTask } from '../ui/quick'
import { openTask } from '../ui/forms'
import { useToday } from '../lib/today'

export default function Tasks() {
  const all = useTable('tasks'), subjects = useTable('subjects'), now = useToday()
  const [area, setArea] = useState<'todo' | Task['area']>('todo'), [prio, setPrio] = useState<'' | Task['priority']>(''), [sub, setSub] = useState(''), [old, setOld] = useState(false)
  const f = all.filter((t) => (area === 'todo' || t.area === area) && (!prio || t.priority === prio) && (!sub || t.subject_id === sub))
  const todo = f.filter((t) => !t.done).sort(byUrgency), done = f.filter((t) => t.done).sort((a, b) => (b.done_at ?? '').localeCompare(a.done_at ?? ''))
  const groups: [string, Task[]][] = [
    ['Vencidas', todo.filter((t) => t.due_date && t.due_date < now)], ['Hoy', todo.filter((t) => t.due_date === now)],
    ['Próximos siete días', todo.filter((t) => t.due_date && t.due_date > now && t.due_date <= addDays(now, 7))],
    ['Más adelante', todo.filter((t) => t.due_date && t.due_date > addDays(now, 7))], ['Sin fecha', todo.filter((t) => !t.due_date)],
  ]
  const base: Partial<Task> = { area: sub ? 'universidad' : area === 'todo' ? 'personal' : area, subject_id: sub || null, ...(prio ? { priority: prio } : {}) }
  return <div className="page narrow">
    <PageHead title="To-Do List" sub={todo.length ? `${todo.length} ${todo.length === 1 ? 'pendiente' : 'pendientes'}, ${done.length} ${done.length === 1 ? 'completada' : 'completadas'}` : 'Tareas y pendientes'}><button className="btn main" onClick={() => openTask(null, base)}><PlusIcon size={18} />Nueva tarea</button></PageHead>
    <div className="filters"><Seg label="Área" value={area} options={[['todo', 'Todas'], ...AREA]} onChange={(a) => { setArea(a); if (a === 'personal') setSub('') }} />
      <Select label="Prioridad" value={prio} options={[['', 'Toda prioridad'], ...PRIORITY]} onChange={setPrio} />
      {area !== 'personal' && subjects.length > 0 && <Select label="Materia" value={sub} options={[['', 'Todas las materias'], ...subjects.filter((s) => !s.archived).map((s) => [s.id, s.name] as const)]} onChange={setSub} />}</div>
    <section className="panel">
      <QuickTask base={base} />
      {groups.filter(([, l]) => l.length).map(([t, l]) => <div className="group" key={t}><h2 data-late={t === 'Vencidas' || undefined}>{t} <span className="count num">{l.length}</span></h2><TaskList tasks={l} /></div>)}
      {!todo.length && <Empty title={all.length ? 'Nada por aquí' : 'Tu lista está en blanco'}>{all.length ? 'No hay pendientes con estos filtros.' : 'Anota lo que tengas en mente. Si le pones fecha, también aparecerá en tu calendario.'}</Empty>}
      {done.length > 0 && <div className="group"><button className="row fold" aria-expanded={old} onClick={() => setOld(!old)}><CaretRightIcon size={16} weight="regular" /><h2>Completadas <span className="count num">{done.length}</span></h2></button>{old && <TaskList tasks={done.slice(0, 80)} />}</div>}
    </section>
  </div>
}
