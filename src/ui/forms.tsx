import { useState, type ReactNode } from 'react'
import { TrashIcon, PlusIcon, ArrowSquareOutIcon } from '@phosphor-icons/react'
import { add, remove, removeWithUndo, update, useProfile, useTable } from '../lib/db'
import type { Activity, CalEvent, ClassSlot, Goal, Habit, Project, Routine, Saving, Subject, Task, Transaction, TxKind } from '../lib/types'
import { DAYS, DAYS_MIN, daysInMonth, MONTHS, startOfMonth, startOfWeek, today } from '../lib/dates'
import * as L from '../lib/labels'
import { Field, Foot, Grow, LeafForm, Num, Seg, Select, SubjectSelect, useDraft } from './kit'
import { closeLeaf, confirmLeaf, openLeaf } from './sheet'
import { HabitIcon } from './icons'
import { CoverArt } from './covers'
import { downloadIcs } from '../lib/ics'
import { NO_YEAR } from '../lib/special'
import { occurrences } from '../lib/agenda'
import { deleteSubject } from '../lib/media'
import { STUDY } from '../lib/app'

const has = (s?: string | null) => Boolean(s?.trim())
const Title = ({ value, onChange, placeholder }: { value?: string; onChange: (v: string) => void; placeholder: string }) => (
  <input className="input title" data-autofocus maxLength={120} aria-label={placeholder} placeholder={placeholder} value={value ?? ''} onChange={(e) => onChange(e.target.value)} />
)
const Remind = ({ value, onChange }: { value?: number | null; onChange: (v: number | null) => void }) => (
  <Field label="Recordatorio"><Select value={value == null ? '' : (String(value) as '0')} options={L.REMIND} onChange={(v) => onChange(v === '' ? null : Number(v))} /></Field>
)
const DateIn = ({ value, onChange, required, min, label }: { value?: string | null; onChange: (v: string | null) => void; required?: boolean; min?: string; label?: string }) => (
  <input type="date" className="input" aria-label={label} required={required} min={min} value={value ?? ''} onChange={(e) => onChange(e.target.value || null)} />
)
const TimeIn = ({ value, onChange, label }: { value?: string | null; onChange: (v: string | null) => void; label?: string }) => (
  <input type="time" className="input" aria-label={label} value={value ?? ''} onChange={(e) => onChange(e.target.value || null)} />
)

// ───── Tarea ─────
function TaskForm({ row, init }: { row: Task | null; init: Partial<Task> }) {
  const { d, set, ok, isNew, create } = useDraft('tasks', row, { area: 'personal', priority: 'media', kind: 'tarea', ...init }, (x) => has(x.title))
  const projects = useTable('projects').filter((p) => p.subject_id === d.subject_id)
  return <LeafForm onEnter={() => (isNew ? create() : closeLeaf())}>
    <div className="leaf-body">
      <Title value={d.title} onChange={(title) => set({ title })} placeholder="¿Qué hay que hacer?" />
      <Seg full label="Área" value={d.area!} options={L.AREA} onChange={(area) => set(area === 'personal' ? { area, subject_id: null, project_id: null } : { area })} />
      <div className="two">
        <Field label="Fecha de entrega"><DateIn value={d.due_date} onChange={(due_date) => set(due_date ? { due_date } : { due_date, due_time: null, remind_minutes: null })} /></Field>
        <Field label="Hora"><input type="time" className="input" disabled={!d.due_date} value={d.due_time ?? ''} onChange={(e) => set({ due_time: e.target.value || null })} /></Field>
      </div>
      <Field label="Prioridad"><Seg full label="Prioridad" value={d.priority!} options={L.PRIORITY} onChange={(priority) => set({ priority })} /></Field>
      {d.area === 'universidad' && <div className="two">
        <Field label="Materia"><SubjectSelect value={d.subject_id ?? null} onChange={(subject_id) => set({ subject_id, project_id: null })} /></Field>
        <Field label="Tipo"><Select value={d.kind!} options={L.TASK_KIND} onChange={(kind) => set({ kind })} /></Field>
        {projects.length > 0 && <Field label="Proyecto"><Select value={d.project_id ?? ''} options={[['', 'Ninguno'], ...projects.map((p) => [p.id, p.title] as const)]} onChange={(v) => set({ project_id: v || null })} /></Field>}
      </div>}
      {d.due_date && <Remind value={d.remind_minutes} onChange={(remind_minutes) => set({ remind_minutes })} />}
      <Field label="Notas"><Grow className="input" value={d.notes ?? ''} onChange={(e) => set({ notes: e.target.value })} placeholder="Detalles, materiales, enlaces…" /></Field>
    </div>
    <Foot {...{ isNew, ok, create }} label="Crear tarea" onDelete={() => { closeLeaf(); removeWithUndo('tasks', { ...row!, ...d } as Task, 'Tarea eliminada') }} />
  </LeafForm>
}
export const openTask = (row: Task | null, init: Partial<Task> = {}) => openLeaf(row ? 'Tarea' : 'Nueva tarea', <TaskForm row={row} init={init} />)
export const toggleTask = (t: Task, done: boolean) => update('tasks', t.id, { done, done_at: done ? new Date().toISOString() : null })

// ───── Evento ─────
/** Día y mes de un cumpleaños, con el año opcional. */
export function BirthIn({ date, year, onChange }: { date: string; year: number | null; onChange: (date: string, year: number | null) => void }) {
  const [text, setText] = useState(year ? String(year) : '')
  const m = Number(date.slice(5, 7)), d = Number(date.slice(8, 10)), now = Number(today().slice(0, 4))
  const put = (month: number, dd: number, y: number | null) => { const base = y ?? NO_YEAR; onChange(`${base}-${String(month).padStart(2, '0')}-${String(Math.min(dd, daysInMonth(base, month))).padStart(2, '0')}`, y) }
  return <div className="birth">
    <Field label="Día"><Select value={String(d)} options={Array.from({ length: daysInMonth(year ?? NO_YEAR, m) }, (_, i) => [String(i + 1), String(i + 1)] as const)} onChange={(v) => put(m, Number(v), year)} /></Field>
    <Field label="Mes"><Select value={String(m)} options={MONTHS.map((x, i) => [String(i + 1), x] as const)} onChange={(v) => put(Number(v), d, year)} /></Field>
    <Field label="Año (opcional)"><input className="input num" inputMode="numeric" maxLength={4} placeholder="Para la edad" value={text} onChange={(e) => { const t = e.target.value.replace(/\D/g, ''); setText(t); const y = Number(t); if (!t) put(m, d, null); else if (y >= 1900 && y <= now) put(m, d, y) }} /></Field>
  </div>
}
/** Al cambiar de tipo, un cumpleaños se repite cada año y deja de tener hora; lo demás vuelve a una fecha normal. */
const kindPatch = (kind: CalEvent['kind'], d: Partial<CalEvent>): Partial<CalEvent> => {
  if (kind === d.kind) return {}
  if (kind === 'cumple') return { kind, area: 'personal', subject_id: null, repeat: 'anual', repeat_until: null, start_time: null, end_time: null, birth_year: null, date: `${NO_YEAR}-${(d.date || today()).slice(5)}`, remind_minutes: d.remind_minutes ?? 1440 }
  if (d.kind === 'cumple') return { kind, birth_year: null, repeat: kind === 'fecha' ? 'anual' : 'no', date: occurrences(d as CalEvent, today(), `${Number(today().slice(0, 4)) + 1}-12-31`)[0] ?? today() }
  return { kind }
}
function EventForm({ row, init }: { row: CalEvent | null; init: Partial<CalEvent> }) {
  const okTime = (x: Partial<CalEvent>) => !x.end_time || (!!x.start_time && x.end_time > x.start_time)
  const { d, set, ok, isNew, create } = useDraft('events', row, { area: 'personal', kind: 'evento', date: today(), repeat: 'no', ...init }, (x) => has(x.title) && has(x.date) && okTime(x))
  return <LeafForm onEnter={() => (isNew ? create() : closeLeaf())}>
    <div className="leaf-body">
      <Title value={d.title} onChange={(title) => set({ title })} placeholder={d.kind === 'cumple' ? '¿De quién es el cumpleaños?' : '¿Qué vas a agendar?'} />
      {d.kind === 'cumple' ? <>
        <BirthIn key={d.kind} date={d.date!} year={d.birth_year ?? null} onChange={(date, birth_year) => set({ date, birth_year })} />
        <div className="two"><Field label="Tipo"><Select value={d.kind} options={L.EVENT_KIND} onChange={(kind) => set(kindPatch(kind, d))} /></Field><Remind value={d.remind_minutes} onChange={(remind_minutes) => set({ remind_minutes })} /></div>
      </> : <>
      {!STUDY && <Seg full label="Área" value={d.area!} options={L.AREA} onChange={(area) => set(area === 'personal' ? { area, subject_id: null } : { area })} />}
      <div className="two">
        <Field label="Fecha"><DateIn required value={d.date} onChange={(date) => set({ date: date ?? '' })} /></Field>
        <Field label="Tipo"><Select value={d.kind!} options={L.EVENT_KIND} onChange={(kind) => set(kindPatch(kind, d))} /></Field>
        <Field label="Empieza"><TimeIn value={d.start_time} onChange={(start_time) => set(start_time ? { start_time } : { start_time, end_time: null })} /></Field>
        <Field label="Termina"><TimeIn value={d.end_time} onChange={(end_time) => set({ end_time })} /></Field>
      </div>
      {!okTime(d) && <p className="small" style={{ color: 'var(--alert)' }}>La hora de fin debe ser después de la de inicio.</p>}
      <div className="two">
        <Field label="Se repite"><Select value={d.repeat!} options={L.REPEAT} onChange={(repeat) => set(repeat === 'no' ? { repeat, repeat_until: null } : { repeat })} /></Field>
        {d.repeat !== 'no' ? <Field label="Hasta (opcional)"><DateIn min={d.date} value={d.repeat_until} onChange={(repeat_until) => set({ repeat_until })} /></Field> : <Remind value={d.remind_minutes} onChange={(remind_minutes) => set({ remind_minutes })} />}
        {d.repeat !== 'no' && <Remind value={d.remind_minutes} onChange={(remind_minutes) => set({ remind_minutes })} />}
        {d.area === 'universidad' && <Field label="Materia"><SubjectSelect value={d.subject_id ?? null} onChange={(subject_id) => set({ subject_id })} /></Field>}
      </div>
      <Field label="Lugar"><input className="input" value={d.location ?? ''} onChange={(e) => set({ location: e.target.value })} /></Field>
      </>}
      <Field label="Notas"><Grow className="input" value={d.notes ?? ''} onChange={(e) => set({ notes: e.target.value })} placeholder={d.kind === 'cumple' ? 'Ideas de regalo, planes…' : undefined} /></Field>
      {!isNew && ok && <button type="button" className="btn tight" style={{ justifySelf: 'start' }} onClick={() => downloadIcs([{ ...row!, ...d } as CalEvent], [])}><ArrowSquareOutIcon size={17} />Llevar al calendario del celular</button>}
    </div>
    <Foot {...{ isNew, ok, create }} label="Agendar" onDelete={() => { closeLeaf(); removeWithUndo('events', { ...row!, ...d } as CalEvent, row!.repeat === 'no' ? 'Evento eliminado' : 'Evento y repeticiones eliminados') }} />
  </LeafForm>
}
export const openEvent = (row: CalEvent | null, init: Partial<CalEvent> = {}) => openLeaf(row ? eventLeaf(row) : 'Nuevo evento', <EventForm row={row} init={init} />)
const eventLeaf = (e: CalEvent) => (e.kind === 'cumple' ? 'Cumpleaños' : e.kind === 'fecha' ? 'Fecha importante' : 'Evento')
export const openBirthday = () => openLeaf('Cumpleaños o fecha importante', <EventForm row={null} init={{ kind: 'cumple', repeat: 'anual', date: `${NO_YEAR}-${today().slice(5)}`, remind_minutes: 1440 }} />)

// ───── Materia ─────
function SubjectForm({ row, onGone }: { row: Subject | null; onGone?: () => void }) {
  const { d, set, ok, isNew, create } = useDraft('subjects', row, { color: 'vino' }, (x) => has(x.name))
  const slots = useTable('class_slots').filter((s) => s.subject_id === row?.id)
  const [draft, setDraft] = useState<Partial<ClassSlot>[]>([])
  const scale = useProfile()?.grade_scale ?? 10
  const list: Partial<ClassSlot>[] = isNew ? draft : [...slots].sort((a, b) => a.weekday - b.weekday || a.start_time.localeCompare(b.start_time))
  const change = (i: number, p: Partial<ClassSlot>) => {
    const s = { ...list[i], ...p }
    if (isNew) return setDraft(list.map((x, j) => (j === i ? s : x)))
    if (!s.start_time || !s.end_time) return
    // Si el inicio pasa al fin, corre el fin para que el bloque siga siendo válido.
    if (s.end_time <= s.start_time) { const h = Number(s.start_time.slice(0, 2)); if (p.start_time && h < 23) p = { ...p, end_time: `${String(h + 1).padStart(2, '0')}${s.start_time.slice(2)}` }; else return }
    update('class_slots', s.id!, p)
  }
  const addSlot = () => { const s = { weekday: 0, start_time: '08:00', end_time: '10:00', room: '' }; isNew ? setDraft([...draft, s]) : add('class_slots', { ...s, subject_id: row!.id }) }
  const badSlot = isNew && draft.some((s) => !s.start_time || !s.end_time || s.end_time <= s.start_time)
  const save = () => { if (badSlot) return; const s = create(); if (s) draft.forEach((x) => add('class_slots', { ...x, subject_id: s.id })) }
  return <LeafForm onEnter={() => (isNew ? save() : closeLeaf())}>
    <div className="leaf-body">
      <Title value={d.name} onChange={(name) => set({ name })} placeholder="Nombre de la materia" />
      <div className="swatches" role="group" aria-label="Color">{L.COLORS.map(([k, t]) => <button type="button" key={k} data-c={k} aria-pressed={d.color === k} aria-label={t} title={t} onClick={() => set({ color: k })} />)}</div>
      <div className="field"><span>Portada</span><div className="cover-pick" role="group" aria-label="Portada">{L.COVERS.map(([k, t]) => <button type="button" key={k} aria-pressed={(d.cover ?? 'lisa') === k} onClick={() => set({ cover: k })}><span className="mini-book" data-c={d.color}><CoverArt kind={k} /></span>{t}</button>)}</div></div>
      <Field label="Docente"><input className="input" value={d.teacher ?? ''} onChange={(e) => set({ teacher: e.target.value })} /></Field>
      <div className="two">
        <Field label="Créditos"><Num value={d.credits} onChange={(credits) => set({ credits })} /></Field>
        <Field label={`Meta de nota (sobre ${L.dec(scale)})`}><Num value={d.target_grade} onChange={(target_grade) => set({ target_grade })} /></Field>
      </div>
      <div className="stack" style={{ gap: 10 }}>
        <div className="row between"><h3>Horario de clases</h3><button type="button" className="btn tight" onClick={addSlot}><PlusIcon size={16} />Añadir día</button></div>
        {!list.length && <p className="muted small">Añade los días y horas para verlos en tu agenda cada semana.</p>}
        {list.map((s, i) => <div className="slot" key={s.id ?? i}>
          <Select label="Día" value={String(s.weekday)} options={DAYS.map((x, n) => [String(n), x] as const)} onChange={(v) => change(i, { weekday: Number(v) })} />
          <TimeIn label="Desde" value={s.start_time} onChange={(v) => v && change(i, { start_time: v })} />
          <TimeIn label="Hasta" value={s.end_time} onChange={(v) => v && change(i, { end_time: v })} />
          <input className="input" aria-label="Aula" placeholder="Aula" value={s.room ?? ''} onChange={(e) => change(i, { room: e.target.value })} />
          <button type="button" className="icon-btn" aria-label="Quitar horario" onClick={() => (isNew ? setDraft(draft.filter((_, j) => j !== i)) : remove('class_slots', s.id!))}><TrashIcon size={18} /></button>
        </div>)}
        {badSlot && <p className="small" style={{ color: 'var(--alert)' }}>Revisa las horas: el fin debe ser después del inicio.</p>}
      </div>
      <Field label="Descripción o notas"><Grow className="input" value={d.description ?? ''} onChange={(e) => set({ description: e.target.value })} /></Field>
      {!isNew && <label className="row"><input type="checkbox" checked={!!d.archived} onChange={(e) => set({ archived: e.target.checked })} />Archivar (ya terminé esta materia)</label>}
    </div>
    <Foot {...{ isNew, ok: ok && !badSlot, create: save }} label="Crear materia" onDelete={() => confirmLeaf('¿Eliminar esta materia?', `Se borrarán también los proyectos, archivos, horarios y calificaciones de “${row!.name}”. Las tareas y notas se conservan. Esto no se puede deshacer.`, 'Eliminar materia', () => { closeLeaf(); onGone?.(); deleteSubject(row!.id) })} />
  </LeafForm>
}
export const openSubject = (row: Subject | null, onGone?: () => void) => openLeaf(row ? 'Editar materia' : 'Nueva materia', <SubjectForm row={row} onGone={onGone} />)

// ───── Proyecto ─────
function ProjectForm({ row, init }: { row: Project | null; init: Partial<Project> }) {
  const { d, set, ok, isNew, create } = useDraft('projects', row, { mode: 'individual', status: 'idea', progress: 0, ...init }, (x) => has(x.title) && has(x.subject_id))
  const tasks = useTable('tasks').filter((t) => t.project_id === row?.id)
  return <LeafForm onEnter={() => (isNew ? create() : closeLeaf())}>
    <div className="leaf-body">
      <Title value={d.title} onChange={(title) => set({ title })} placeholder="Nombre del proyecto o trabajo" />
      <Seg full label="Modalidad" value={d.mode!} options={[['individual', 'Individual'], ['grupal', 'Grupal']]} onChange={(mode) => set({ mode })} />
      {d.mode === 'grupal' && <Field label="Integrantes"><input className="input" value={d.members ?? ''} onChange={(e) => set({ members: e.target.value })} placeholder="Ana, Sofía, Mateo" /></Field>}
      <div className="two">
        <Field label="Fecha de entrega"><DateIn value={d.due_date} onChange={(due_date) => set({ due_date })} /></Field>
        <Field label="Fecha de exposición"><DateIn value={d.presentation_date} onChange={(presentation_date) => set({ presentation_date })} /></Field>
        <Field label="Estado"><Select value={d.status!} options={L.STATUS} onChange={(status) => set(status === 'entregado' ? { status, progress: 100 } : { status })} /></Field>
        <Field label={`Avance: ${d.progress}%`}><input type="range" min={0} max={100} step={5} value={d.progress} onChange={(e) => set({ progress: Number(e.target.value) })} /></Field>
      </div>
      <Field label="Descripción"><Grow className="input" value={d.description ?? ''} onChange={(e) => set({ description: e.target.value })} /></Field>
      {!isNew && <div className="stack" style={{ gap: 8 }}>
        <div className="row between"><h3>Tareas del proyecto</h3><button type="button" className="btn tight" onClick={() => openTask(null, { area: 'universidad', subject_id: row!.subject_id, project_id: row!.id })}><PlusIcon size={16} />Tarea</button></div>
        {tasks.length ? <ul>{tasks.map((t) => <li key={t.id} className="mini"><button type="button" className="grow clip" onClick={() => openTask(t)}>{t.title}</button><span className="muted small">{t.done ? 'Hecha' : 'Pendiente'}</span></li>)}</ul> : <p className="muted small">Divide el proyecto en pasos pequeños.</p>}
      </div>}
    </div>
    <Foot {...{ isNew, ok, create }} label="Crear proyecto" onDelete={() => confirmLeaf('¿Eliminar este proyecto?', 'Sus tareas y archivos se conservan en la materia. El proyecto no se puede recuperar.', 'Eliminar proyecto', () => { closeLeaf(); remove('projects', row!.id) })} />
  </LeafForm>
}
export const openProject = (row: Project | null, init: Partial<Project> = {}) => openLeaf(row ? 'Proyecto' : 'Nuevo proyecto', <ProjectForm row={row} init={init} />)

// ───── Dinero ─────
function TxForm({ row, init }: { row: Transaction | null; init: Partial<Transaction> }) {
  const savings = useTable('savings')
  const { d, set, ok, isNew, create } = useDraft('transactions', row, { kind: 'gasto', date: today(), category: init.kind === 'ingreso' ? L.INCOMES[0] : L.EXPENSES[0], savings_id: init.kind === 'ahorro' ? savings[0]?.id ?? null : null, ...init },
    (x) => !!x.amount && has(x.date) && has(x.category) && (x.kind !== 'ahorro' || !!x.savings_id))
  const cats = d.kind === 'ingreso' ? L.INCOMES : L.EXPENSES
  const out = d.kind === 'ahorro' && (d.amount ?? 0) < 0
  const cur = useProfile()?.currency ?? '$'
  const kind = (k: TxKind) => set({ kind: k, category: k === 'ingreso' ? L.INCOMES[0] : k === 'gasto' ? L.EXPENSES[0] : 'Ahorro', savings_id: k === 'ahorro' ? savings[0]?.id ?? null : null, amount: d.amount ? Math.abs(d.amount) : d.amount })
  return <LeafForm onEnter={() => (isNew ? create() : closeLeaf())}>
    <div className="leaf-body">
      <Seg full label="Tipo" value={d.kind!} options={[['gasto', 'Gasto'], ['ingreso', 'Ingreso'], ['ahorro', 'Ahorro']]} onChange={kind} />
      <div className="amount"><span>{cur}</span><Num auto label="Monto" placeholder="0,00" className="num" value={d.amount == null ? null : Math.abs(d.amount)} onChange={(n) => set({ amount: n == null ? undefined : out ? -n : n })} /></div>
      {d.kind === 'ahorro' ? (savings.length ? <>
        <Seg full label="Movimiento" value={out ? 'sacar' : 'guardar'} options={[['guardar', 'Guardar'], ['sacar', 'Retirar']]} onChange={(v) => set({ amount: d.amount ? Math.abs(d.amount) * (v === 'sacar' ? -1 : 1) : undefined })} />
        <Field label="Meta de ahorro"><Select value={d.savings_id ?? ''} options={savings.map((s) => [s.id, s.name] as const)} onChange={(savings_id) => set({ savings_id })} /></Field>
      </> : <p className="muted">Primero crea una meta de ahorro en {STUDY ? 'Dinero' : 'My Finances'}.</p>)
        : <Field label="Categoría"><Select value={d.category!} options={[...new Set([...cats, d.category!])].map((c) => [c, c] as const)} onChange={(category) => set({ category })} /></Field>}
      <div className="two">
        <Field label="Fecha"><DateIn required value={d.date} onChange={(date) => set({ date: date ?? '' })} /></Field>
        <Field label="Detalle"><input className="input" value={d.note ?? ''} onChange={(e) => set({ note: e.target.value })} placeholder="Opcional" /></Field>
      </div>
    </div>
    <Foot {...{ isNew, ok, create }} label="Registrar" onDelete={() => { closeLeaf(); removeWithUndo('transactions', { ...row!, ...d } as Transaction, 'Movimiento eliminado') }} />
  </LeafForm>
}
export const openTx = (row: Transaction | null, init: Partial<Transaction> = {}) => openLeaf(row ? 'Movimiento' : 'Nuevo movimiento', <TxForm row={row} init={init} />)

function SavingForm({ row }: { row: Saving | null }) {
  const { d, set, ok, isNew, create } = useDraft('savings', row, {}, (x) => has(x.name) && !!x.target)
  return <LeafForm onEnter={() => (isNew ? create() : closeLeaf())}>
    <div className="leaf-body">
      <Title value={d.name} onChange={(name) => set({ name })} placeholder="¿Para qué ahorras?" />
      <div className="two"><Field label="Cuánto necesitas"><Num value={d.target} onChange={(n) => set({ target: n ?? undefined })} /></Field><Field label="Para cuándo (opcional)"><DateIn value={d.deadline} onChange={(deadline) => set({ deadline })} /></Field></div>
    </div>
    <Foot {...{ isNew, ok, create }} label="Crear meta" onDelete={() => confirmLeaf('¿Eliminar esta meta?', 'Se borrarán sus aportes y ese dinero volverá a contar como disponible. Esto no se puede deshacer.', 'Eliminar meta', () => { closeLeaf(); remove('savings', row!.id) })} />
  </LeafForm>
}
export const openSaving = (row: Saving | null) => openLeaf(row ? 'Meta de ahorro' : 'Nueva meta de ahorro', <SavingForm row={row} />)

// ───── Hábitos ─────
function HabitForm({ row }: { row: Habit | null }) {
  const { d, set, ok, isNew, create } = useDraft('habits', row, { icon: STUDY ? 'ejercicio' : 'flor', days: [0, 1, 2, 3, 4, 5, 6] }, (x) => has(x.name) && !!x.days?.length)
  const days = d.days!
  return <LeafForm onEnter={() => (isNew ? create() : closeLeaf())}>
    <div className="leaf-body">
      <Title value={d.name} onChange={(name) => set({ name })} placeholder={STUDY ? '¿Qué hábito quieres mantener?' : '¿Qué quieres cultivar?'} />
      <div className="field"><span>Ícono</span><div className="icon-pick" role="group" aria-label="Ícono">{L.HABIT_ICONS.map(([k, t]) => <button type="button" key={k} aria-pressed={d.icon === k} aria-label={t} title={t} onClick={() => set({ icon: k })}><HabitIcon name={k} size={22} /></button>)}</div></div>
      <div className="field"><span>Días</span><div className="days" role="group" aria-label="Días">{DAYS_MIN.map((x, i) => <button type="button" key={i} aria-pressed={days.includes(i)} aria-label={DAYS[i]} onClick={() => set({ days: days.includes(i) ? days.filter((n) => n !== i) : [...days, i].sort() })}>{x}</button>)}</div></div>
      {!isNew && <label className="row"><input type="checkbox" checked={!!d.archived} onChange={(e) => set({ archived: e.target.checked })} />Pausar este hábito</label>}
    </div>
    <Foot {...{ isNew, ok, create }} label="Crear hábito" onDelete={() => confirmLeaf('¿Eliminar este hábito?', 'Se borrará todo su historial. Si solo quieres descansar de él, puedes pausarlo.', 'Eliminar hábito', () => { closeLeaf(); remove('habits', row!.id) })} />
  </LeafForm>
}
export const openHabit = (row: Habit | null) => openLeaf(row ? 'Hábito' : 'Nuevo hábito', <HabitForm row={row} />)

function ActivityForm({ row, init }: { row: Activity | null; init: Partial<Activity> }) {
  const { d, set, ok, isNew, create } = useDraft('activities', row, { kind: 'ejercicio', date: today(), ...init }, (x) => has(x.date) && !!x.minutes && x.minutes >= 1 && x.minutes <= 1440)
  return <LeafForm onEnter={() => (isNew ? create() : closeLeaf())}>
    <div className="leaf-body">
      <Seg full label="Tipo" value={d.kind!} options={L.ACTIVITY} onChange={(kind) => set(kind === 'estudio' ? { kind } : { kind, subject_id: null })} />
      <Title value={d.title} onChange={(title) => set({ title })} placeholder={{ ejercicio: STUDY ? 'Pierna, correr, fútbol…' : 'Pilates, caminata, baile…', lectura: '¿Qué estás leyendo?', estudio: '¿Qué estudiaste?' }[d.kind!]} />
      <div className="two">
        <Field label="Minutos"><Num value={d.minutes} onChange={(n) => set({ minutes: n == null ? undefined : Math.round(n) })} /></Field>
        <Field label="Fecha"><DateIn required value={d.date} onChange={(date) => set({ date: date ?? '' })} /></Field>
        {!STUDY && d.kind === 'estudio' && <Field label="Materia"><SubjectSelect value={d.subject_id ?? null} onChange={(subject_id) => set({ subject_id })} /></Field>}
      </div>
    </div>
    <Foot {...{ isNew, ok, create }} label="Registrar" onDelete={() => { closeLeaf(); removeWithUndo('activities', { ...row!, ...d } as Activity, 'Registro eliminado') }} />
  </LeafForm>
}
export const openActivity = (row: Activity | null, init: Partial<Activity> = {}) => openLeaf(row ? 'Registro' : 'Nuevo registro', <ActivityForm row={row} init={init} />)

function RoutineForm({ row }: { row: Routine | null }) {
  const { d, set, ok, isNew, create } = useDraft('routines', row, { moment: 'manana', steps: [] }, (x) => has(x.name))
  const steps = d.steps!
  const [text, setText] = useState('')
  const push = () => { if (!has(text)) return false; set({ steps: [...steps, { id: crypto.randomUUID(), text: text.trim() }] }); setText(''); return true }
  return <LeafForm onEnter={() => { if (!push()) isNew ? create() : closeLeaf() }}>
    <div className="leaf-body">
      <Title value={d.name} onChange={(name) => set({ name })} placeholder="Nombre de la rutina" />
      <Seg full label="Momento" value={d.moment!} options={L.MOMENT} onChange={(moment) => set({ moment })} />
      <div className="field"><span>Pasos</span>
        {steps.map((s, i) => <div className="row" key={s.id}><input className="input" aria-label={`Paso ${i + 1}`} value={s.text} onChange={(e) => set({ steps: steps.map((x) => (x.id === s.id ? { ...x, text: e.target.value } : x)) })} /><button type="button" className="icon-btn" aria-label="Quitar paso" onClick={() => set({ steps: steps.filter((x) => x.id !== s.id) })}><TrashIcon size={18} /></button></div>)}
        <div className="row"><input className="input" placeholder="Añadir un paso y Enter" aria-label="Nuevo paso" value={text} onChange={(e) => setText(e.target.value)} /><button type="button" className="icon-btn" aria-label="Añadir paso" onClick={push}><PlusIcon size={18} /></button></div>
      </div>
    </div>
    <Foot {...{ isNew, ok, create }} label="Crear rutina" onDelete={() => confirmLeaf('¿Eliminar esta rutina?', 'Se borrará junto con su historial.', 'Eliminar rutina', () => { closeLeaf(); remove('routines', row!.id) })} />
  </LeafForm>
}
export const openRoutine = (row: Routine | null) => openLeaf(row ? 'Rutina' : 'Nueva rutina', <RoutineForm row={row} />)

function GoalForm({ row }: { row: Goal | null }) {
  const start = (p: Goal['period']) => (p === 'semanal' ? startOfWeek(today()) : startOfMonth(today()))
  const { d, set, ok, isNew, create } = useDraft('goals', row, { period: 'semanal', period_start: start('semanal'), target: 1 }, (x) => has(x.title) && !!x.target)
  return <LeafForm onEnter={() => (isNew ? create() : closeLeaf())}>
    <div className="leaf-body">
      <Title value={d.title} onChange={(title) => set({ title })} placeholder="¿Qué quieres lograr?" />
      <Seg full label="Periodo" value={d.period!} options={[['semanal', 'Esta semana'], ['mensual', 'Este mes']]} onChange={(period) => set({ period, period_start: start(period) })} />
      <div className="two"><Field label="Cantidad"><Num value={d.target} onChange={(n) => set({ target: n ?? undefined })} /></Field><Field label="Unidad"><input className="input" placeholder="veces, páginas, horas…" value={d.unit ?? ''} onChange={(e) => set({ unit: e.target.value })} /></Field></div>
    </div>
    <Foot {...{ isNew, ok, create }} label="Crear objetivo" onDelete={() => { closeLeaf(); removeWithUndo('goals', { ...row!, ...d } as Goal, 'Objetivo eliminado') }} />
  </LeafForm>
}
export const openGoal = (row: Goal | null) => openLeaf(row ? 'Objetivo' : 'Nuevo objetivo', <GoalForm row={row} />)

export const Card = ({ title, action, children, className = '' }: { title: string; action?: ReactNode; children: ReactNode; className?: string }) => (
  <section className={`panel ${className}`}><header><h2>{title}</h2>{action}</header>{children}</section>
)
