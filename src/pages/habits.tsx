import { useState } from 'react'
import { CaretLeftIcon, CaretRightIcon, MinusIcon, PencilSimpleIcon, PlusIcon } from '@phosphor-icons/react'
import { add, getState, remove, update, useData } from '../lib/db'
import type { ActivityKind, Goal, Habit, Routine } from '../lib/types'
import { addDays, addMonths, DAYS_MIN, endOfMonth, fmtLong, fmtMonth, fmtShort, monthGrid, range, relative, startOfMonth, startOfWeek, weekday } from '../lib/dates'
import { ACTIVITY, dec, duration, label, MOMENT } from '../lib/labels'
import { dayBloom, habitStats } from '../lib/stats'
import { Flower } from '../ui/art'
import { HabitIcon } from '../ui/icons'
import { Card, openActivity, openGoal, openHabit, openRoutine } from '../ui/forms'
import { Check, Empty, PageHead, Ribbon, Seg } from '../ui/kit'
import { useToday } from '../lib/today'
import { STUDY } from '../lib/app'

const toggle = (h: Habit, date: string) => {
  const l = getState().data.habit_logs.find((x) => x.habit_id === h.id && x.date === date)
  if (l) remove('habit_logs', l.id); else add('habit_logs', { habit_id: h.id, date })
}
export default function Habits() {
  const now = useToday(), { habits, habit_logs: logs } = useData()
  const [day, setDay] = useState(now), [month, setMonth] = useState(now)
  const live = habits.filter((h) => !h.archived), paused = habits.filter((h) => h.archived)
  const due = live.filter((h) => h.days.includes(weekday(day)))
  const isDone = (h: Habit, d: string) => logs.some((l) => l.habit_id === h.id && l.date === d)
  const bloom = due.length ? due.filter((h) => isDone(h, day)).length / due.length : null
  return <div className="page">
    <PageHead title={STUDY ? 'Hábitos' : 'My Habits'} sub={STUDY ? 'Entrenamiento, hábitos y rutinas' : 'Hábitos y rutinas'}><button className="btn main" onClick={() => openHabit(null)}><PlusIcon size={18} />Nuevo hábito</button></PageHead>
    {!habits.length ? <section className="panel"><Empty title={STUDY ? 'Tu primer hábito' : 'Planta tu primer hábito'} action={<button className="btn main" onClick={() => openHabit(null)}>Crear un hábito</button>}>{STUDY ? 'Cada día suma barras: mientras más hábitos cumples, más suben.' : 'Cada día es una flor: mientras más hábitos cumples, más pétalos se abren.'}</Empty></section> : <div className="habits-top">
      <Card title={day === now ? 'Hoy' : fmtLong(day)} action={day !== now ? <button className="btn tight" onClick={() => setDay(now)}>Volver a hoy</button> : <Flower bloom={bloom} size={44} />}>
        {due.length ? <ul className="habit-list">{due.map((h) => { const s = habitStats(h, logs, now); return <li key={h.id}><Check on={isDone(h, day)} onChange={() => toggle(h, day)} label={h.name} /><button className="row grow" onClick={() => openHabit(h)}><HabitIcon name={h.icon} /><span className="grow t">{h.name}</span><span className="muted small num">{s.streak > 0 ? `${s.streak} ${s.streak === 1 ? 'día' : 'días'} de racha` : ''}</span></button></li> })}</ul> : <Empty title="Día de descanso">No tienes hábitos programados para este día.</Empty>}
      </Card>
      <Card title={STUDY ? 'Tu mes' : 'Mi jardín'} action={<div className="row" style={{ gap: 0 }}><button className="icon-btn" aria-label="Mes anterior" onClick={() => setMonth(addMonths(month, -1))}><CaretLeftIcon size={18} /></button><span className="small" style={{ minWidth: 116, textAlign: 'center' }}>{fmtMonth(month)}</span><button className="icon-btn" aria-label="Mes siguiente" disabled={month.slice(0, 7) >= now.slice(0, 7)} onClick={() => setMonth(addMonths(month, 1))}><CaretRightIcon size={18} /></button></div>}>
        <div className="garden">{DAYS_MIN.map((d, i) => <span key={i} className="muted small">{d}</span>)}{monthGrid(month).map((d) => { const out = d.slice(0, 7) !== month.slice(0, 7), b = d > now ? null : dayBloom(live, logs, d); return out ? <span key={d} /> : <button key={d} disabled={d > now} aria-pressed={d === day} onClick={() => setDay(d)} aria-label={`${fmtLong(d)}: ${b == null ? 'sin hábitos' : `${Math.round(b * 100)}% cumplido`}`}><Flower bloom={b} faint={d > now} size={34} /><small className="num">{Number(d.slice(8))}</small></button> })}</div>
      </Card>
    </div>}
    {live.length > 0 && <Card title="Constancia"><div className="consistency">
      <div className="muted small head"><span>Hábito</span><span>Últimas dos semanas</span><span>30 días</span><span>Mejor racha</span></div>
      {live.map((h) => { const s = habitStats(h, logs, now); return <div key={h.id}><span className="clip">{h.name}</span><span className="dashes" aria-hidden>{range(addDays(now, -13), 14).map((d) => <i key={d} data-on={s.done.has(d) || undefined} data-off={!h.days.includes(weekday(d)) || undefined} title={fmtShort(d)} />)}</span><b className="num">{s.constancy}%</b><span className="num">{s.best} {s.best === 1 ? 'día' : 'días'}</span></div> })}
    </div></Card>}
    <div className="half"><Goals now={now} /><Routines now={now} /></div>
    <Movement now={now} />
    {paused.length > 0 && <p className="muted small">En pausa: {paused.map((h, i) => <span key={h.id}>{i > 0 && ', '}<button className="link" onClick={() => openHabit(h)}>{h.name}</button></span>)}</p>}
  </div>
}
function Goals({ now }: { now: string }) {
  const goals = useData().goals
  const current = (g: Goal) => g.period_start === (g.period === 'semanal' ? startOfWeek(now) : startOfMonth(now))
  const live = goals.filter(current), past = goals.filter((g) => !current(g)).slice(-4).reverse()
  const step = (g: Goal, n: number) => update('goals', g.id, { progress: Math.max(0, Math.round((g.progress + n) * 100) / 100) })
  return <Card title="Objetivos" action={<button className="btn tight" onClick={() => openGoal(null)}><PlusIcon size={16} />Objetivo</button>}>
    {live.length ? <ul className="goals">{live.map((g) => <li key={g.id}><div className="row"><button className="grow t" onClick={() => openGoal(g)}>{g.title}<span className="muted small">{g.period === 'semanal' ? 'Esta semana' : 'Este mes'}, {dec(g.progress)} de {dec(g.target)} {g.unit}</span></button><button className="icon-btn" aria-label={`Restar uno a ${g.title}`} disabled={!g.progress} onClick={() => step(g, -1)}><MinusIcon size={17} /></button><button className="icon-btn plus1" aria-label={`Sumar uno a ${g.title}`} onClick={() => step(g, 1)}><PlusIcon size={17} /></button></div><Ribbon label={g.title} value={(g.progress / g.target) * 100} /></li>)}</ul>
      : <Empty title="¿Qué quieres lograr?">Define metas para esta semana o este mes: {STUDY ? 'entrenar 4 veces, leer 60 páginas…' : 'leer 60 páginas, ir 3 veces a pilates…'}</Empty>}
    {past.length > 0 && <p className="muted small" style={{ marginTop: 14 }}>Anteriores: {past.map((g) => `${g.title} (${Math.min(100, Math.round((g.progress / g.target) * 100))}%)`).join(', ')}</p>}
  </Card>
}
function Routines({ now }: { now: string }) {
  const { routines, routine_logs } = useData()
  const flip = (r: Routine, step: string) => {
    const l = routine_logs.find((x) => x.routine_id === r.id && x.date === now)
    if (!l) return void add('routine_logs', { routine_id: r.id, date: now, done_steps: [step] })
    update('routine_logs', l.id, { done_steps: l.done_steps.includes(step) ? l.done_steps.filter((s) => s !== step) : [...l.done_steps, step] })
  }
  const order = MOMENT.map(([k]) => k as string)
  return <Card title="Rutinas de hoy" action={<button className="btn tight" onClick={() => openRoutine(null)}><PlusIcon size={16} />Rutina</button>}>
    {routines.length ? <div className="stack" style={{ gap: 20 }}>{[...routines].sort((a, b) => order.indexOf(a.moment) - order.indexOf(b.moment)).map((r) => { const done = routine_logs.find((l) => l.routine_id === r.id && l.date === now)?.done_steps ?? []; return <div key={r.id}>
      <div className="row between"><h3>{r.name} <span className="tag">{label(MOMENT, r.moment)}</span></h3><button className="icon-btn" aria-label={`Editar ${r.name}`} onClick={() => openRoutine(r)}><PencilSimpleIcon size={18} /></button></div>
      {r.steps.length ? <ul className="steps">{r.steps.map((s) => <li key={s.id}><Check on={done.includes(s.id)} label={s.text} onChange={() => flip(r, s.id)} /><span data-done={done.includes(s.id) || undefined}>{s.text}</span></li>)}</ul> : <p className="muted small">Añade los pasos desde el lápiz.</p>}</div> })}</div>
      : <Empty title={STUDY ? 'Tus rutinas' : 'Tus rituales'}>Crea una rutina de mañana o de noche, con sus pasos. Se reinicia cada día.</Empty>}
  </Card>
}
function Movement({ now }: { now: string }) {
  const { activities, subjects } = useData()
  const [kind, setKind] = useState<ActivityKind>('ejercicio')
  const mine = activities.filter((a) => a.kind === kind), monday = startOfWeek(now), days = range(monday, 7)
  const by = days.map((d) => mine.filter((a) => a.date === d).reduce((n, a) => n + a.minutes, 0)), week = by.reduce((a, b) => a + b, 0), top = Math.max(30, ...by)
  const month = mine.filter((a) => a.date >= startOfMonth(now) && a.date <= endOfMonth(now)).reduce((n, a) => n + a.minutes, 0)
  const last = [...mine].sort((a, b) => b.date.localeCompare(a.date) || b.created_at.localeCompare(a.created_at)).slice(0, 6)
  return <Card title={STUDY ? 'Entrenamiento, lectura y estudio' : 'Movimiento, lectura y estudio'} action={<button className="btn tight" onClick={() => openActivity(null, { kind })}><PlusIcon size={16} />Registrar</button>}>
    <Seg label="Tipo" value={kind} options={ACTIVITY} onChange={setKind} />
    <div className="movement"><div><p className="muted small" style={{ margin: '16px 0 4px' }}>Minutos esta semana</p>
      <div className="bars" role="img" aria-label={`${label(ACTIVITY, kind)} esta semana: ${duration(week)}`}>{days.map((d, i) => <div key={d} data-today={d === now || undefined} title={`${fmtLong(d)}: ${duration(by[i])}`}><small className="num">{by[i] || ''}</small><i style={{ height: `${(by[i] / top) * 100}px` }} /><span>{DAYS_MIN[i]}</span></div>)}</div>
      <p className="muted">{duration(week)} esta semana, {duration(month)} este mes</p></div>
      {last.length ? <ul className="plain">{last.map((a) => <li key={a.id}><button className="grow clip t" onClick={() => openActivity(a)}>{a.title || label(ACTIVITY, a.kind)}{a.subject_id && <span className="muted"> · {subjects.find((s) => s.id === a.subject_id)?.name}</span>}</button><span className="num">{duration(a.minutes)}</span><span className="muted small">{relative(a.date)}</span></li>)}</ul> : <Empty title="Sin registros">Anota cuánto tiempo le dedicas y mira tu semana de un vistazo.</Empty>}
    </div>
  </Card>
}
