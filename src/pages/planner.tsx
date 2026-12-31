import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { CaretLeftIcon, CaretRightIcon, PlusIcon } from '@phosphor-icons/react'
import { getState, update, useData, useProfile } from '../lib/db'
import type { Area } from '../lib/types'
import { byDate, columns, entriesBetween, type Entry } from '../lib/agenda'
import { addDays, addMonths, DAYS_SHORT, fmtFull, fmtLong, fmtMonth, fmtShort, mins, monthGrid, nowTime, range, startOfWeek } from '../lib/dates'
import { Empty, PageHead, Seg } from '../ui/kit'
import { EntryLine, EntryMark, useEntryColor, useOpenEntry } from '../ui/entries'
import { openEvent } from '../ui/forms'
import { useToday } from '../lib/today'

type View = 'mes' | 'semana' | 'dia'
const canMove = (e: Entry) => e.type === 'tarea' || (e.type === 'evento' && getState().data.events.find((x) => x.id === e.id)?.repeat === 'no')
const move = (key: string, date: string) => { const [k, id] = key.split(':'); if (k === 't') update('tasks', id, { due_date: date }); else update('events', id, { date }) }

export default function Planner() {
  const now = useToday(), data = useData(), profile = useProfile()
  const [q, setQ] = useSearchParams()
  const view = (['mes', 'semana', 'dia'].includes(q.get('ver') ?? '') ? q.get('ver') : 'mes') as View
  const day = /^\d{4}-\d\d-\d\d$/.test(q.get('d') ?? '') ? q.get('d')! : now
  const [area, setArea] = useState<'todo' | Area>('todo')
  const go = (p: { ver?: View; d?: string }) => setQ({ ver: view, d: day, ...p }, { replace: true })
  const days = view === 'mes' ? monthGrid(day) : view === 'semana' ? range(startOfWeek(day), 7) : [day]
  const map = useMemo(() => byDate(entriesBetween(data, profile, days[0], days.at(-1)!).filter((e) => area === 'todo' || e.area === area)), [data, profile, days[0], days.length, area])
  const step = (n: number) => go({ d: view === 'mes' ? addMonths(day, n) : addDays(day, n * (view === 'semana' ? 7 : 1)) })
  const title = view === 'mes' ? fmtMonth(day) : view === 'semana' ? `${fmtShort(days[0])} al ${fmtShort(days[6])}` : fmtLong(day)
  const create = (d: string, start?: string) => openEvent(null, { date: d, ...(start ? { start_time: start } : {}), ...(area !== 'todo' ? { area } : {}) })
  return <div className="page">
    <PageHead title="My Planner" sub="Agenda y calendario"><button className="btn main" onClick={() => create(day)}><PlusIcon size={18} />Nuevo evento</button></PageHead>
    <div className="cal-bar">
      <div className="row"><button className="icon-btn" aria-label="Anterior" onClick={() => step(-1)}><CaretLeftIcon /></button><h2 aria-live="polite">{title}</h2><button className="icon-btn" aria-label="Siguiente" onClick={() => step(1)}><CaretRightIcon /></button>{!days.includes(now) || (view === 'mes' && day !== now) ? <button className="btn tight" onClick={() => go({ d: now })}>Hoy</button> : null}</div>
      <div className="row wrap"><Seg label="Mostrar" value={area} options={[['todo', 'Todo'], ['universidad', 'Universidad'], ['personal', 'Personal']]} onChange={setArea} /><Seg label="Vista" value={view} options={[['mes', 'Mes'], ['semana', 'Semana'], ['dia', 'Día']]} onChange={(ver) => go({ ver })} /></div>
    </div>
    {view === 'mes' ? <Month {...{ days, map, day, now, onDay: (d: string) => go({ d }), create }} /> : <TimeGrid {...{ days, map, now, day, create, onDay: (d: string) => go(view === 'semana' ? { d } : {}) }} />}
  </div>
}

function Month({ days, map, day, now, onDay, create }: { days: string[]; map: Map<string, Entry[]>; day: string; now: string; onDay: (d: string) => void; create: (d: string) => void }) {
  const open = useOpenEntry(), color = useEntryColor()
  const [over, setOver] = useState('')
  const sel = map.get(day) ?? []
  return <div className="month-wrap">
    <div className="panel month">
      {DAYS_SHORT.map((d) => <span key={d} className="month-name">{d}</span>)}
      {days.map((d) => { const l = map.get(d) ?? []; return (
        <div key={d} className="cell" data-out={d.slice(0, 7) !== day.slice(0, 7) || undefined} data-today={d === now || undefined} data-sel={d === day || undefined} data-over={over === d || undefined}
          onClick={() => onDay(d)} onDoubleClick={() => create(d)}
          onDragOver={(e) => { e.preventDefault(); setOver(d) }} onDragLeave={() => setOver('')} onDrop={(e) => { e.preventDefault(); setOver(''); const k = e.dataTransfer.getData('text/atelier'); if (k) move(k, d) }}>
          <button className="cell-n num" aria-label={`${fmtFull(d)}, ${l.length} ${l.length === 1 ? 'actividad' : 'actividades'}`} aria-pressed={d === day}>{Number(d.slice(8))}</button>
          <ul>{l.slice(0, l.length > 3 ? 2 : 3).map((e) => <li key={e.key}><button className="chip" tabIndex={-1} data-c={color(e)} data-done={e.done || undefined} draggable={canMove(e)} title={e.title}
            onDragStart={(ev) => ev.dataTransfer.setData('text/atelier', e.key)} onClick={(ev) => { ev.stopPropagation(); onDay(d); open(e) }} onDoubleClick={(ev) => ev.stopPropagation()}><EntryMark e={e} size={12} /><span className="clip">{e.title}</span></button></li>)}
            {l.length > 3 && <li className="muted small">y {l.length - 2} más</li>}</ul>
          <span className="week-dots" aria-hidden>{l.slice(0, 4).map((e) => <i key={e.key} className="dot" data-c={color(e)} />)}</span>
        </div>) })}
    </div>
    <section className="panel day-panel"><header><h2>{fmtLong(day)}</h2><button className="icon-btn" aria-label="Agendar este día" onClick={() => create(day)}><PlusIcon /></button></header>
      {sel.length ? <ul>{sel.map((e) => <EntryLine key={e.key} e={e} />)}</ul> : <Empty title="Día libre">No hay nada agendado. Puedes dejarlo así o añadir algo bonito.</Empty>}</section>
  </div>
}

const H = 54
function TimeGrid({ days, map, now, day, create, onDay }: { days: string[]; map: Map<string, Entry[]>; now: string; day: string; create: (d: string, t: string) => void; onDay: (d: string) => void }) {
  const open = useOpenEntry(), color = useEntryColor(), box = useRef<HTMLDivElement>(null)
  const timed = days.flatMap((d) => (map.get(d) ?? []).filter((e) => e.start))
  const from = Math.min(7, ...timed.map((e) => Number(e.start!.slice(0, 2)))), to = Math.max(21, ...timed.map((e) => Math.ceil(mins(e.end ?? e.start!) / 60) + (e.end ? 0 : 1)))
  const hours = Array.from({ length: Math.min(to, 24) - from }, (_, i) => from + i)
  const [clock, setClock] = useState(nowTime())
  useEffect(() => { const t = setInterval(() => setClock(nowTime()), 30_000); return () => clearInterval(t) }, [])
  useEffect(() => { const e = box.current; if (e && days.includes(now)) e.scrollTop = Math.max(0, (mins(nowTime()) / 60 - from - 2) * H) }, [days[0]]) // eslint-disable-line
  const line = (mins(clock) / 60 - from) * H
  return <>
    {days.length > 1 && <div className="week-list">{days.map((d) => { const l = map.get(d) ?? []; return <section key={d} className="panel" data-today={d === now || undefined}><header><h2>{fmtLong(d)}</h2><button className="icon-btn" aria-label={`Agendar el ${fmtLong(d)}`} onClick={() => create(d, '09:00')}><PlusIcon /></button></header>{l.length ? <ul>{l.map((e) => <EntryLine key={e.key} e={e} />)}</ul> : <p className="muted small">Libre</p>}</section> })}</div>}
    <div className={`panel grid-panel ${days.length > 1 ? 'is-week' : ''}`} style={{ '--n': days.length } as React.CSSProperties}>
      <div className="tg-head"><span />{days.map((d, i) => <div key={d} data-today={d === now || undefined}>
        {days.length > 1 && <button className="week-head" aria-pressed={d === day} onClick={() => onDay(d)}><span>{DAYS_SHORT[i]}</span><b className="num">{Number(d.slice(8))}</b></button>}
        <ul>{(map.get(d) ?? []).filter((e) => !e.start).map((e) => <li key={e.key}><button className="chip" data-c={color(e)} data-done={e.done || undefined} onClick={() => open(e)} title={e.title}><EntryMark e={e} size={12} /><span className="clip">{e.title}</span></button></li>)}</ul>
      </div>)}</div>
      <div className="tg-body" ref={box}><div className="tg-hours">{hours.map((h) => <span key={h} className="num" style={{ height: H }}>{String(h).padStart(2, '0')}:00</span>)}</div>
        {days.map((d) => <div key={d} className="tg-col" style={{ height: hours.length * H }}
          onClick={(e) => { const y = e.clientY - e.currentTarget.getBoundingClientRect().top; const m = Math.floor(((y / H) * 60) / 30) * 30 + from * 60; create(d, `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`) }}>
          {columns((map.get(d) ?? []).filter((e) => e.start).map((e) => { const start = mins(e.start!); return { e, start, end: Math.max(start + 30, e.end ? mins(e.end) : start + (e.type === 'tarea' ? 30 : 60)) } })).map(({ e, start, end, col, cols }) => (
            <button key={e.key} className="block" data-c={color(e)} data-done={e.done || undefined} title={`${e.start}${e.end ? `–${e.end}` : ''} ${e.title}`} onClick={(ev) => { ev.stopPropagation(); open(e) }}
              style={{ top: (start / 60 - from) * H + 1, height: ((end - start) / 60) * H - 3, left: `calc(${(col / cols) * 100}% + 2px)`, width: `calc(${100 / cols}% - 4px)` }}>
              <b>{e.title}</b>{end - start >= 45 && <span className="num">{e.start}{e.end && `–${e.end}`}</span>}{end - start >= 75 && e.detail && <span>{e.detail}</span>}</button>))}
          {d === now && line >= 0 && line <= hours.length * H && <i className="now" style={{ top: line }} />}
        </div>)}</div>
    </div>
  </>
}
