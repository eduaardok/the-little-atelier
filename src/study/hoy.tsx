import { useEffect } from 'react'
import { Link } from 'react-router'
import { add, getState, remove, useData, useProfile } from '../lib/db'
import { entriesBetween } from '../lib/agenda'
import { addDays, daysBetween, fmtLong, weekday } from '../lib/dates'
import { ideasFor } from '../lib/ideas'
import { APP } from '../lib/app'
import { specialDates } from '../lib/special'
import { savePrefs, usePrefs } from '../lib/prefs'
import { useToday } from '../lib/today'
import { HabitIcon } from '../ui/icons'
import { Card } from '../ui/forms'
import { Check } from '../ui/kit'

export const inDays = (n: number) => (n === 0 ? 'Hoy' : n === 1 ? 'Mañana' : n < 0 ? `Hace ${-n} ${n === -1 ? 'día' : 'días'}` : `${n} días`)
export default function Hoy() {
  const now = useToday(), data = useData(), profile = useProfile(), prefs = usePrefs(), name = profile?.display_name
  useEffect(() => { document.title = APP.name }, [])
  const special = specialDates(data, prefs.birth, now), ideas = ideasFor(data.details, special.filter((s) => prefs.hers?.includes(s.id)), now)
  const done = prefs.ideas?.date === now ? prefs.ideas.done : []
  const flip = (id: string, on: boolean) => savePrefs({ ideas: { date: now, done: on ? [...done, id] : done.filter((x) => x !== id) } })
  const habits = data.habits.filter((h) => !h.archived && h.days.includes(weekday(now))), log = (id: string) => data.habit_logs.find((l) => l.habit_id === id && l.date === now)
  const toggle = (id: string) => { const l = getState().data.habit_logs.find((x) => x.habit_id === id && x.date === now); if (l) remove('habit_logs', l.id); else add('habit_logs', { habit_id: id, date: now }) }
  const soon = [
    ...data.plans.filter((p) => !p.done && p.date && p.date >= now).map((p) => ({ key: p.id, title: p.title, date: p.date! })),
    ...entriesBetween(data, profile, now, addDays(now, 60)).map((e) => ({ key: e.key, title: e.title, date: e.date })),
  ].sort((a, b) => a.date.localeCompare(b.date)).slice(0, 5)
  return <div className="page">
    <header className="page-head"><div className="grow"><p className="muted">{fmtLong(now)}</p><h1>{name ? `Hola, ${name}` : 'Hola'}</h1></div></header>
    <div className="t-cols"><div className="stack">
      <Card title="Ideas para hoy">{ideas.length ? <ul className="t-list">{ideas.map((i) => { const on = done.includes(i.id); return <li key={i.id}><Check on={on} label={i.text} onChange={(v) => flip(i.id, v)} /><span className="grow"><b data-done={on || undefined}>{i.text}</b><span className="muted small">{i.why}</span></span></li> })}</ul>
        : <p className="muted">Anota en <Link to="/detalles">Detalles</Link> lo que le gusta y los lugares que mencionó. Aquí verás una o dos ideas al día.</p>}</Card>
      <Card title="Hábitos de hoy" action={<Link className="btn tight" to="/habitos">Ver todo</Link>}>{habits.length ? <ul className="t-list">{habits.map((h) => <li key={h.id}><Check on={!!log(h.id)} label={h.name} onChange={() => toggle(h.id)} /><span className="grow"><b data-done={!!log(h.id) || undefined}>{h.name}</b></span><HabitIcon name={h.icon} /></li>)}</ul>
        : <p className="muted">{data.habits.length ? 'Hoy es tu día de descanso.' : 'Crea tu primer hábito y márcalo desde aquí.'}</p>}</Card>
    </div>
    <Card title="Lo que viene" action={<Link className="btn tight" to="/planes">Planes</Link>}>{soon.length ? <ul className="t-list">{soon.map((s) => <li key={s.key}><span className="grow"><b>{s.title}</b><span className="muted small">{fmtLong(s.date)}</span></span><span className="t-num">{inDays(daysBetween(now, s.date))}</span></li>)}</ul>
      : <p className="muted">Nada en los próximos dos meses.</p>}</Card></div>
  </div>
}
