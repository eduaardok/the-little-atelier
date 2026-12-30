import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useData, useProfile, useTable } from '../lib/db'
import { byDate, entriesBetween } from '../lib/agenda'
import { addDays, countdown, DAYS_SHORT, fmtFull, fmtShort, localDate, range, startOfWeek, today, weekday } from '../lib/dates'
import { quoteFor } from '../lib/quotes'
import { Bow, Flower } from '../ui/art'
import { Card } from '../ui/forms'
import { Empty, Ribbon } from '../ui/kit'
import { byUrgency, EntryMark, TaskList, useEntryColor, useOpenEntry } from '../ui/entries'
import { QuickTask } from '../ui/quick'
import { NAV } from '../ui/nav'
import { MiniTimer } from '../ui/timer'
import { openStyle } from '../ui/style'
import { DatesCard } from '../ui/dates'
import { specialDates } from '../lib/special'
import { usePrefs, type Block } from '../lib/prefs'
import { PaletteIcon } from '@phosphor-icons/react'

/** La fecha de hoy, que cambia sola si la página queda abierta toda la noche. */
export function useToday() {
  const [d, set] = useState(today())
  useEffect(() => { const t = setInterval(() => set(today()), 30_000); return () => clearInterval(t) }, [])
  return d
}
const greet = () => { const h = new Date().getHours(); return h < 5 ? 'Buenas noches' : h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches' }

export default function Home() {
  const now = useToday(), data = useData(), profile = useProfile(), tasks = useTable('tasks')
  const open = useOpenEntry(), color = useEntryColor(), go = useNavigate()
  useEffect(() => { document.title = 'The Little Atelier' }, [])
  const monday = startOfWeek(now), week = byDate(entriesBetween(data, profile, monday, addDays(monday, 6)))
  const pend = tasks.filter((t) => !t.done).sort(byUrgency)
  const prefs = usePrefs(), see = (b: Block) => !prefs.hide?.includes(b), special = specialDates(data, prefs.birth, now), birthday = special.some((s) => s.own && s.days === 0)
  // Lo que ya se ve en la cuenta regresiva no se repite en próximas.
  const shown = new Set(see('fechas') ? special.slice(0, 3).map((s) => s.key) : [])
  const next = entriesBetween(data, profile, now, addDays(now, 45)).filter((e) => !e.done && e.type !== 'clase' && !shown.has(e.key)).slice(0, 6)
  const inWeek = tasks.filter((t) => (t.due_date ? t.due_date >= monday && t.due_date <= addDays(monday, 6) : t.done && t.done_at && localDate(t.done_at) >= monday))
  const doneWeek = inWeek.filter((t) => t.done).length
  const habits = data.habits.filter((h) => !h.archived && h.days.includes(weekday(now)))
  const kept = habits.filter((h) => data.habit_logs.some((l) => l.habit_id === h.id && l.date === now)).length
  const all = inWeek.length + habits.length, pct = all ? Math.round(((doneWeek + kept) / all) * 100) : 0
  const side = see('temporizador') || see('fechas') || see('avance') || see('proximas')
  return <div className="page">
    <header className="hello">
      <div><h1><span className="nowrap">{birthday ? 'Feliz cumpleaños' : greet()}{profile?.display_name && ","}</span>{profile?.display_name && <> <em>{profile.display_name}</em></>}</h1><p className="muted">{fmtFull(now)}</p></div>
      <blockquote><Bow size={34} /><p>{birthday ? 'Hoy florece un año nuevo, y es todo tuyo.' : prefs.quote?.trim() || quoteFor(now)}</p></blockquote>
    </header>

    {see('semana') && <section className="week" aria-label="Tu semana">{range(monday, 7).map((d, i) => {
      const l = week.get(d) ?? []
      return <div key={d} className="week-day" data-today={d === now || undefined} data-past={d < now || undefined}>
        <button className="week-head" onClick={() => go(`/planner?ver=dia&d=${d}`)} aria-label={`Ver ${fmtFull(d)}`}><span>{DAYS_SHORT[i]}</span><b className="num">{Number(d.slice(8))}</b></button>
        <ul>{l.slice(0, 3).map((e) => <li key={e.key}><button data-c={color(e)} data-done={e.done || undefined} onClick={() => open(e)} title={e.title}><EntryMark e={e} size={13} /><span className="clip">{e.title}</span></button></li>)}
          {l.length > 3 && <li className="muted small">y {l.length - 3} más</li>}</ul>
        <span className="week-dots" aria-hidden>{l.slice(0, 4).map((e) => <i key={e.key} className="dot" data-c={color(e)} />)}</span>
      </div>
    })}</section>}

    {(see('pendientes') || side) && <div className="home-grid" data-one={!(see('pendientes') && side) || undefined}>
      {see('pendientes') && <Card title="Pendientes" action={<Link className="btn tight" to="/tareas">Ver todas</Link>}>
        <QuickTask base={{ due_date: now }} placeholder="Añadir una tarea para hoy" />
        {pend.length ? <><TaskList tasks={pend.slice(0, 7)} compact />{pend.length > 7 && <p className="muted small" style={{ paddingTop: 10 }}>Y {pend.length - 7} más en tu lista.</p>}</>
          : <Empty title="Nada pendiente">{tasks.length ? 'Terminaste todo. Disfruta tu tiempo.' : 'Escribe tu primera tarea arriba y presiona Enter.'}</Empty>}
      </Card>}
      {side && <div className="stack" style={{ gap: 20, alignContent: 'start' }}>
        {see('temporizador') && <MiniTimer />}
        {see('fechas') && <DatesCard now={now} />}
        {see('avance') && <Card title="Tu avance">
          <div className="advance"><Flower size={74} bloom={pct / 100} /><p><b>{pct}%</b> <span className="muted">{all ? 'de lo que planeaste, completado' : 'Aún no hay nada planeado esta semana'}</span></p></div>
          <dl className="meters">
            <div><dt>Tareas de esta semana</dt><dd className="num">{doneWeek} de {inWeek.length}</dd><Ribbon label="Tareas de esta semana" value={inWeek.length ? (doneWeek / inWeek.length) * 100 : 0} /></div>
            <div><dt>Hábitos de hoy</dt><dd className="num">{kept} de {habits.length}</dd><Ribbon label="Hábitos de hoy" value={habits.length ? (kept / habits.length) * 100 : 0} /></div>
          </dl>
        </Card>}
        {see('proximas') && <Card title="Próximas entregas y eventos">
          {next.length ? <ul className="next">{next.map((e) => <li key={e.key}><button data-c={color(e)} onClick={() => open(e)}><span className="date"><b className="num">{Number(e.date.slice(8))}</b>{fmtShort(e.date).split(' ')[1]}</span><span className="grow"><span className="t">{e.title}</span><span className="muted small">{[countdown(e.date), e.start, e.detail].filter(Boolean).join(' · ')}</span></span></button></li>)}</ul>
            : <Empty title="Todo despejado">Aquí verás tus próximas entregas, exposiciones y citas.</Empty>}
        </Card>}
      </div>}
    </div>}
    {see('accesos') && <nav className="shortcuts" aria-label="Accesos rápidos">{NAV.slice(1).map((n) => <Link key={n.to} to={n.to} className="btn"><n.icon size={19} />{n.name}</Link>)}</nav>}
    <button className="btn quiet" style={{ justifySelf: 'center' }} onClick={openStyle}><PaletteIcon size={19} />Personalizar</button>
  </div>
}
