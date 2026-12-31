import { useState } from 'react'
import { Link } from 'react-router'
import { PlusIcon, GearSixIcon } from '@phosphor-icons/react'
import { useData, useProfile } from '../lib/db'
import { columns, entriesBetween } from '../lib/agenda'
import { addDays, countdown, DAYS_SHORT, fmtShort, mins, weekday } from '../lib/dates'
import { dec, label, STATUS } from '../lib/labels'
import { subjectGrade } from '../lib/grades'
import { Card, openProject, openSubject } from '../ui/forms'
import { openSettings } from '../ui/settings'
import { Empty, PageHead, Ribbon } from '../ui/kit'
import { useOpenEntry } from '../ui/entries'
import { CoverArt } from '../ui/covers'
import { useToday } from '../lib/today'

export default function University() {
  const data = useData(), profile = useProfile()!, now = useToday(), open = useOpenEntry()
  const [old, setOld] = useState(false)
  const live = data.subjects.filter((s) => !s.archived), gone = data.subjects.filter((s) => s.archived)
  const next = entriesBetween(data, profile, now, addDays(now, 60)).filter((e) => e.area === 'universidad' && !e.done && e.type !== 'clase')
  const projects = data.projects.filter((p) => p.status !== 'entregado' && live.some((s) => s.id === p.subject_id)).sort((a, b) => (a.due_date ?? '9').localeCompare(b.due_date ?? '9'))
  const books = (l: typeof live) => <ul className="books">{l.map((s) => {
    const g = subjectGrade(s, data.grade_items.filter((i) => i.subject_id === s.id), profile.grade_scale, profile.pass_mark), n = next.find((e) => e.subjectId === s.id)
    return <li key={s.id}><Link to={`/universidad/${s.id}`} className="book" data-c={s.color}><CoverArt kind={s.cover} /><span className="book-label"><b>{s.name}</b>{s.teacher && <small>{s.teacher}</small>}</span></Link>
      <p className="small"><span className="muted">{n ? `${n.title}, ${countdown(n.date).toLowerCase()}` : 'Sin entregas próximas'}</span>{g.average != null && <span className="num"> · Promedio {dec(g.average)}</span>}</p></li>
  })}</ul>
  return <div className="page">
    <PageHead title="My University" sub={profile.semester_name || 'Mi vida como estudiante de Arquitectura'}><button className="btn" onClick={openSettings}><GearSixIcon size={18} />Semestre</button><button className="btn main" onClick={() => openSubject(null)}><PlusIcon size={18} />Nueva materia</button></PageHead>
    {live.length ? books(live) : <section className="panel"><Empty title="Empieza por tus materias" action={<button className="btn main" onClick={() => openSubject(null)}>Crear mi primera materia</button>}>Cada materia es un cuaderno: guarda su horario, proyectos, planos, renders, apuntes y calificaciones.</Empty></section>}
    {live.length > 0 && <>
      <Timetable />
      <div className="half">
        <Card title="Entregas y exposiciones">{next.length ? <ul className="next">{next.slice(0, 8).map((e) => <li key={e.key}><button onClick={() => open(e)}><span className="date"><b className="num">{Number(e.date.slice(8))}</b>{fmtShort(e.date).split(' ')[1]}</span><span className="grow"><span className="t">{e.title}</span><span className="muted small">{[countdown(e.date), e.detail].filter(Boolean).join(' · ')}</span></span></button></li>)}</ul> : <Empty title="Sin fechas cercanas">Las entregas de tus tareas y proyectos aparecerán aquí.</Empty>}</Card>
        <Card title="Proyectos en curso">{projects.length ? <ul className="projects">{projects.map((p) => <li key={p.id}><button onClick={() => openProject(p)}><span className="row between"><span className="t">{p.title}</span><span className="tag">{label(STATUS, p.status)}</span></span><span className="muted small">{[live.find((s) => s.id === p.subject_id)?.name, p.mode === 'grupal' ? 'Grupal' : 'Individual', p.due_date && countdown(p.due_date)].filter(Boolean).join(' · ')}</span><Ribbon label={`Avance de ${p.title}`} value={p.progress} /></button></li>)}</ul> : <Empty title="Ningún proyecto abierto">Entra a una materia para crear uno.</Empty>}</Card>
      </div></>}
    {gone.length > 0 && <section><button className="btn quiet" aria-expanded={old} onClick={() => setOld(!old)}>{old ? 'Ocultar' : 'Ver'} materias archivadas ({gone.length})</button>{old && books(gone)}</section>}
  </div>
}

const H = 46
function Timetable() {
  const { class_slots, subjects } = useData(), now = useToday()
  const live = class_slots.filter((c) => subjects.some((s) => s.id === c.subject_id && !s.archived))
  if (!live.length) return null
  const n = Math.max(5, ...live.map((c) => c.weekday + 1)), from = Math.floor(Math.min(...live.map((c) => mins(c.start_time))) / 60), to = Math.ceil(Math.max(...live.map((c) => mins(c.end_time))) / 60)
  return <Card title="Horario de clases"><div className="timetable" style={{ '--n': n } as React.CSSProperties}>
    <span />{DAYS_SHORT.slice(0, n).map((d, i) => <b key={d} data-today={weekday(now) === i || undefined}>{d}</b>)}
    <div className="tg-hours">{Array.from({ length: to - from }, (_, i) => <span key={i} className="num" style={{ height: H }}>{String(from + i).padStart(2, '0')}:00</span>)}</div>
    {Array.from({ length: n }, (_, d) => <div key={d} className="tg-col" style={{ height: (to - from) * H, backgroundSize: `100% ${H}px` }}>
      {columns(live.filter((c) => c.weekday === d).map((c) => ({ c, start: mins(c.start_time), end: mins(c.end_time) }))).map(({ c, start, end, col, cols }) => { const s = subjects.find((x) => x.id === c.subject_id)!; return (
        <Link key={c.id} to={`/universidad/${s.id}`} className="block" data-c={s.color} title={`${s.name}, ${c.start_time}–${c.end_time}`} style={{ top: (start / 60 - from) * H + 1, height: ((end - start) / 60) * H - 3, left: `calc(${(col / cols) * 100}% + 2px)`, width: `calc(${100 / cols}% - 4px)` }}><b>{s.name}</b><span className="num">{c.start_time}–{c.end_time}</span>{c.room && <span>{c.room}</span>}</Link>) })}
    </div>)}
  </div></Card>
}
