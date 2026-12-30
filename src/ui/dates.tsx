import { CakeIcon, CalendarHeartIcon, PlusIcon } from '@phosphor-icons/react'
import { getState, useData } from '../lib/db'
import { fmtLong } from '../lib/dates'
import { specialDates, specialText, turnsText, type Special } from '../lib/special'
import { usePrefs } from '../lib/prefs'
import { openBirthday, openEvent } from './forms'
import { openSettings } from './settings'

export const openSpecial = (s: { id: string; own?: boolean }) => { if (s.own) return openSettings(); const e = getState().data.events.find((x) => x.id === s.id); if (e) openEvent(e) }

const rest = (s: Special) => (s.days === 0 ? 'Hoy' : s.days === 1 ? 'Mañana' : `${s.days} días`)
/** Cuenta regresiva de Home: las tres fechas más cercanas, en una tarjeta pequeña. */
export function DatesCard({ now }: { now: string }) {
  const list = specialDates(useData(), usePrefs().birth, now).slice(0, 3)
  return <section className="panel dates" aria-label="Cumpleaños y fechas importantes">
    <header><h2>Fechas especiales</h2><button className="icon-btn" aria-label="Añadir cumpleaños o fecha importante" title="Añadir" onClick={openBirthday}><PlusIcon size={19} /></button></header>
    {list.length ? <ul>{list.map((s) => <li key={s.key}><button aria-label={[specialText(s), fmtLong(s.date), turnsText(s)].filter(Boolean).join('. ')} onClick={() => openSpecial(s)}>
      {s.birthday ? <CakeIcon size={20} /> : <CalendarHeartIcon size={20} />}<span className="grow"><span className="t">{s.title}</span><span className="muted small">{[fmtLong(s.date), turnsText(s)].filter(Boolean).join(' · ')}</span></span><b className="tag" data-today={s.days === 0 || undefined}>{rest(s)}</b></button></li>)}</ul>
      : <p className="muted small">Guarda un cumpleaños o una fecha importante y verás aquí cuántos días faltan.</p>}
  </section>
}
