import type { ReactNode } from 'react'
import { NavLink, useLocation } from 'react-router'
import { BarbellIcon, CalendarBlankIcon, CloudArrowUpIcon, CloudCheckIcon, CloudSlashIcon, DotsThreeIcon, HourglassMediumIcon, LinkIcon, NotebookIcon, SunIcon, UserIcon, WalletIcon } from '@phosphor-icons/react'
import { useAtelier } from '../lib/db'
import { closeLeaf, openLeaf } from '../ui/sheet'
import { TimerButton, TimerFloat } from '../ui/timer'

export const NAV = [
  { to: '/', name: 'Hoy', sub: 'Ideas, hábitos y lo que viene', icon: SunIcon },
  { to: '/detalles', name: 'Detalles', sub: 'Lo que le gusta y conviene recordar', icon: NotebookIcon },
  { to: '/habitos', name: 'Hábitos', sub: 'Entrenamiento y rutinas', icon: BarbellIcon },
  { to: '/dinero', name: 'Dinero', sub: 'Gastos, ingresos y ahorros', icon: WalletIcon },
  { to: '/planes', name: 'Planes', sub: 'Planes y fechas importantes', icon: CalendarBlankIcon },
  { to: '/enlaces', name: 'Enlaces', sub: 'Enlaces y recursos', icon: LinkIcon },
  { to: '/concentracion', name: 'Concentración', sub: 'Temporizador a pantalla completa', icon: HourglassMediumIcon },
  { to: '/yo', name: 'Yo', sub: 'Apariencia y ajustes', icon: UserIcon },
] as const
const SYNC = { guardado: ['Todo guardado', CloudCheckIcon], guardando: ['Guardando…', CloudArrowUpIcon], 'sin-conexion': ['Sin conexión: se guardará al volver', CloudSlashIcon] } as const
function SyncMark() { const s = useAtelier((x) => x.sync), [text, I] = SYNC[s]; return <span className="t-sync" role="status" title={text}><I size={19} /><span className={s === 'sin-conexion' ? '' : 'sr'}>{text}</span></span> }

const More = () => <div className="leaf-body"><ul className="more">{NAV.slice(4).map((n) => <li key={n.to}><NavLink to={n.to} onClick={closeLeaf}><n.icon size={24} /><span><b>{n.name}</b><small className="muted">{n.sub}</small></span></NavLink></li>)}</ul></div>

export function Shell({ children }: { children: ReactNode }) {
  const { pathname } = useLocation(), here = NAV.findIndex((n) => n.to === pathname)
  return <div className="t-app">
    <a className="skip" href="#contenido" onClick={(e) => { e.preventDefault(); document.getElementById('contenido')?.focus() }}>Saltar al contenido</a>
    <aside className="t-side"><NavLink to="/" className="t-mark" aria-label="The Study, inicio">The Study</NavLink>
      <nav aria-label="Secciones">{NAV.map((n) => <NavLink key={n.to} to={n.to}><n.icon size={21} />{n.name}</NavLink>)}</nav></aside>
    <div className="t-content">
      <div className="t-top"><NavLink to="/" className="t-mark">The Study</NavLink><span className="grow" /><SyncMark /><TimerButton /></div>
      <main id="contenido" tabIndex={-1} style={{ outline: 'none' }}>{children}</main>
    </div>
    <TimerFloat />
    <nav className="t-bottom" aria-label="Secciones principales">{NAV.slice(0, 4).map((n) => <NavLink key={n.to} to={n.to}><n.icon size={22} />{n.name}</NavLink>)}
      <button data-on={here > 3 || undefined} onClick={() => openLeaf('Más secciones', <More />)}><DotsThreeIcon size={22} weight="bold" />Más</button></nav>
  </div>
}
