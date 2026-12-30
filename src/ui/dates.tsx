import { CakeIcon, PlusIcon } from '@phosphor-icons/react'
import { getState, useData } from '../lib/db'
import { fmtLong } from '../lib/dates'
import { specialDates, specialText, turnsText, type Special } from '../lib/special'
import { usePrefs } from '../lib/prefs'
import { Flower } from './art'
import { openBirthday, openEvent } from './forms'
import { openSettings } from './settings'

export const openSpecial = (s: { id: string; own?: boolean }) => { if (s.own) return openSettings(); const e = getState().data.events.find((x) => x.id === s.id); if (e) openEvent(e) }

const rest = (s: Special) => (s.days === 0 ? 'Hoy' : s.days === 1 ? 'Mañana' : `${s.days} días`)
/** Cuenta regresiva de Home: la fecha más cercana en grande y las dos siguientes en pequeño. */
export function DatesCard({ now }: { now: string }) {
  const [first, ...more] = specialDates(useData(), usePrefs().birth, now)
  if (!first) return <section className="dates dates-empty" aria-label="Cumpleaños y fechas importantes">
    <CakeIcon size={26} /><p className="grow">¿A quién quieres felicitar a tiempo? Guarda cumpleaños y fechas importantes y verás aquí cuántos días faltan.</p>
    <button className="btn main tight" onClick={() => openBirthday()}><PlusIcon size={16} />Añadir cumpleaños</button></section>
  const what = first.own ? 'tu cumpleaños' : first.birthday ? first.title.replace(/^C/, 'c') : first.title
  return <section className="dates" aria-label="Cumpleaños y fechas importantes" data-today={first.days === 0 || undefined}>
    <button className="dates-main" aria-label={[specialText(first), fmtLong(first.date), turnsText(first)].filter(Boolean).join('. ')} onClick={() => openSpecial(first)}>
      {first.days === 0 ? <Flower size={72} bloom={1} /> : <span className="dates-n"><b className="num">{first.days}</b><span>{first.days === 1 ? 'día' : 'días'}</span></span>}
      <span className="grow"><span className="dates-for">{first.days === 0 ? (first.birthday ? 'Hoy es' : 'Hoy') : first.birthday ? `${first.days === 1 ? 'Falta' : 'Faltan'} para` : first.days === 1 ? 'Falta para' : 'Faltan para'}</span>
        <strong>{first.birthday && !first.own ? `el ${what}` : what}</strong><span className="dates-for">{[fmtLong(first.date), turnsText(first)].filter(Boolean).join(' · ')}</span></span>
    </button>
    <div className="dates-more"><ul>{more.slice(0, 2).map((s) => <li key={s.key}><button onClick={() => openSpecial(s)}><span className="grow"><span className="t">{s.title}</span><span className="small">{[fmtLong(s.date), turnsText(s)].filter(Boolean).join(' · ')}</span></span><b className="num">{rest(s)}</b></button></li>)}</ul>
      <button className="btn tight" onClick={() => openBirthday()}><PlusIcon size={16} />Añadir fecha</button></div>
  </section>
}
