import { useEffect, useMemo, type ReactNode } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router'
import { MagnifyingGlassIcon, BellIcon, GearSixIcon, PlusIcon, DotsThreeIcon, HouseLineIcon, CalendarBlankIcon, CheckCircleIcon, CloudSlashIcon, CloudCheckIcon, CloudArrowUpIcon, NotePencilIcon, WalletIcon, ImagesSquareIcon, CompassToolIcon, FlowerIcon, CakeIcon } from '@phosphor-icons/react'
import { add, useAtelier, useData, useProfile } from '../lib/db'
import { entriesBetween } from '../lib/agenda'
import { addDays, relative, today } from '../lib/dates'
import { Wordmark } from './art'
import { NAV } from './nav'
import { closeLeaf, openLeaf } from './sheet'
import { openSearch } from './search'
import { openSettings } from './settings'
import { openActivity, openBirthday, openEvent, openTask, openTx } from './forms'
import { useOpenEntry } from './entries'
import { Empty } from './kit'
import { TimerButton, TimerFloat } from './timer'

const SYNC = { guardado: ['Todo guardado', CloudCheckIcon], guardando: ['Guardando…', CloudArrowUpIcon], 'sin-conexion': ['Sin conexión: se guardará al volver', CloudSlashIcon] } as const
function SyncMark() {
  const s = useAtelier((x) => x.sync)
  const [text, I] = SYNC[s]
  return <span className={`sync ${s}`} role="status" title={text}><I size={18} /><span>{text}</span></span>
}

function Alerts() {
  const data = useData(), profile = useProfile(), now = today(), open = useOpenEntry()
  const late = data.tasks.filter((t) => !t.done && t.due_date && t.due_date < now).sort((a, b) => b.due_date!.localeCompare(a.due_date!))
  const soon = entriesBetween(data, profile, now, addDays(now, 7)).filter((e) => !e.done && e.type !== 'clase')
  if (!late.length && !soon.length) return <div className="leaf-body"><Empty title="Nada por avisar">No tienes pendientes vencidos ni fechas en los próximos siete días.</Empty></div>
  return <div className="leaf-body">
    {late.length > 0 && <div><h3 style={{ marginBottom: 6 }}>Vencidas</h3><ul>{late.map((t) => <li className="mini" key={t.id}><button className="grow clip" onClick={() => { closeLeaf(); openTask(t) }}>{t.title}</button><span className="tag late">{relative(t.due_date!)}</span></li>)}</ul></div>}
    {soon.length > 0 && <div><h3 style={{ marginBottom: 6 }}>Próximos siete días</h3><ul>{soon.map((e) => <li className="mini" key={e.key}><button className="grow clip" onClick={() => { closeLeaf(); open(e) }}>{e.title}</button><span className="muted small">{relative(e.date)}{e.start ? `, ${e.start}` : ''}</span></li>)}</ul></div>}
  </div>
}
function Bell() {
  const data = useData(), profile = useProfile(), now = today()
  const n = useMemo(() => data.tasks.filter((t) => !t.done && t.due_date && t.due_date < now).length + entriesBetween(data, profile, now, now).filter((e) => !e.done && e.type !== 'clase').length, [data, profile, now])
  return <button className="icon-btn" aria-label={n ? `Avisos: ${n}` : 'Avisos'} onClick={() => openLeaf('Avisos', <Alerts />)}><BellIcon />{n > 0 && <b className="badge">{n > 9 ? '9+' : n}</b>}</button>
}

function Create() {
  const go = useNavigate()
  const items = [
    ['Tarea', CheckCircleIcon, () => openTask(null, {})], ['Evento o cita', CalendarBlankIcon, () => openEvent(null)], ['Cumpleaños o fecha importante', CakeIcon, openBirthday], ['Gasto o ingreso', WalletIcon, () => openTx(null)],
    ['Nota', NotePencilIcon, () => go(`/notas?n=${add('notes', {}).id}`)], ['Imagen', ImagesSquareIcon, () => go('/inspiracion?nueva=1')], ['Movimiento o lectura', FlowerIcon, () => openActivity(null)],
    ['Archivo de una materia', CompassToolIcon, () => go('/universidad')],
  ] as const
  return <div className="leaf-body"><ul className="create">{items.map(([t, I, run]) => <li key={t}><button onClick={() => { closeLeaf(); run() }}><I size={24} /><span>{t}</span></button></li>)}</ul></div>
}
const More = () => <div className="leaf-body"><ul className="more">{NAV.slice(3).map((n) => <li key={n.to}><NavLink to={n.to} onClick={closeLeaf}><n.icon size={24} /><span><b>{n.name}</b><small className="muted">{n.sub}</small></span></NavLink></li>)}</ul>
  <button className="btn" onClick={() => { closeLeaf(); openSettings() }}><GearSixIcon size={20} />Ajustes</button></div>

export function Shell({ children }: { children: ReactNode }) {
  const { pathname } = useLocation()
  const active = NAV.findIndex((n) => (n.to === '/' ? pathname === '/' : pathname.startsWith(n.to)))
  const name = useProfile()?.display_name
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); if (!document.querySelector('.search')) openSearch() } }
    addEventListener('keydown', key); return () => removeEventListener('keydown', key)
  }, [])
  return <div className="app">
    <a className="skip" href="#contenido" onClick={(e) => { e.preventDefault(); document.getElementById('contenido')?.focus() }}>Saltar al contenido</a>
    <aside className="side">
      <NavLink to="/" aria-label="The Little Atelier, inicio"><Wordmark light /></NavLink>
      <button className="side-search" onClick={openSearch}><MagnifyingGlassIcon size={18} /><span>Buscar</span><kbd>Ctrl K</kbd></button>
      <nav aria-label="Secciones"><i className="marker" style={{ transform: `translateY(${Math.max(active, 0) * 44}px)`, opacity: active < 0 ? 0 : 1 }} />
        {NAV.map((n, i) => <NavLink key={n.to} to={n.to} data-on={i === active || undefined}><n.icon size={21} />{n.name}</NavLink>)}</nav>
      <button className="side-me" onClick={openSettings}><GearSixIcon size={20} /><span className="clip">{name || 'Ajustes'}</span></button>
    </aside>
    <div className="content">
      <div className="top"><NavLink to="/" className="top-logo" aria-label="Inicio"><Wordmark /></NavLink><span className="grow" /><SyncMark /><TimerButton />
        <button className="icon-btn only-small" aria-label="Buscar" onClick={openSearch}><MagnifyingGlassIcon /></button><Bell />
        <button className="btn main tight only-big" onClick={() => openLeaf('¿Qué quieres añadir?', <Create />)}><PlusIcon size={17} />Añadir</button></div>
      <main id="contenido" tabIndex={-1} style={{ outline: 'none' }}>{children}</main>
    </div>
    <TimerFloat />
    <nav className="bottom" aria-label="Secciones principales">
      <NavLink to="/"><HouseLineIcon size={24} />Home</NavLink><NavLink to="/planner"><CalendarBlankIcon size={24} />Planner</NavLink>
      <button className="plus" aria-label="Añadir" onClick={() => openLeaf('¿Qué quieres añadir?', <Create />)}><PlusIcon size={24} /></button>
      <NavLink to="/tareas"><CheckCircleIcon size={24} />To-Do</NavLink><button data-on={active > 2 || undefined} onClick={() => openLeaf('Secciones', <More />)}><DotsThreeIcon size={24} weight="bold" />Más</button>
    </nav>
  </div>
}
