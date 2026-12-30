import type { CalEvent, Data, EventKind, Prefs } from './types'
import { addDays, daysBetween } from './dates'
import { occurrences } from './agenda'

/** Año que se guarda cuando no se sabe el de nacimiento. Es bisiesto para que exista el 29 de febrero. */
export const NO_YEAR = 2024
/** El título que se lee en la agenda. En un cumpleaños se guarda solo el nombre de la persona. */
export const eventTitle = (e: { title: string; kind: EventKind }) => (e.kind !== 'cumple' || /^cumple/i.test(e.title.trim()) ? e.title : `Cumpleaños de ${e.title.trim()}`)

const OWN = 'yo'
/** Su propio cumpleaños, como un evento más. Vive en sus ajustes, no en la tabla de eventos. */
export const ownBirthday = (birth: Prefs['birth']): CalEvent | null => !birth ? null : {
  id: OWN, created_at: '', title: 'Tu cumpleaños', kind: 'cumple', area: 'personal', date: birth.date, start_time: null, end_time: null, location: '', notes: '',
  repeat: 'anual', repeat_until: null, remind_minutes: null, subject_id: null, birth_year: birth.year,
}
export const isOwn = (id: string) => id === OWN

export interface Special { key: string; id: string; date: string; days: number; title: string; birthday: boolean; own: boolean; turns: number | null }
/** Cumpleaños, fechas importantes y todo lo que se repite cada año, de la más cercana a la más lejana. */
export function specialDates(data: Data, birth: Prefs['birth'], now: string): Special[] {
  const own = ownBirthday(birth), to = addDays(now, 366), out: Special[] = []
  for (const e of own ? [...data.events, own] : data.events) {
    if (e.kind !== 'cumple' && e.kind !== 'fecha' && e.repeat !== 'anual') continue
    const date = occurrences(e, now, to)[0]
    if (!date) continue
    const turns = e.kind === 'cumple' && e.birth_year ? Number(date.slice(0, 4)) - e.birth_year : null
    out.push({ key: `e:${e.id}:${date}`, id: e.id, date, days: daysBetween(now, date), title: isOwn(e.id) ? e.title : eventTitle(e), birthday: e.kind === 'cumple' || /^cumple/i.test(e.title), own: isOwn(e.id), turns: turns && turns > 0 ? turns : null })
  }
  return out.sort((a, b) => a.date.localeCompare(b.date) || Number(b.own) - Number(a.own) || a.title.localeCompare(b.title))
}
/** "Faltan 12 días para el cumpleaños de Mamá". */
export const specialText = (s: Special) => {
  const what = s.own ? 'tu cumpleaños' : s.birthday ? `el ${s.title.charAt(0).toLowerCase()}${s.title.slice(1)}` : s.title
  if (s.days === 0) return s.birthday ? `Hoy es ${what}` : `Hoy: ${what}`
  const n = s.days === 1 ? 'Falta 1 día' : `Faltan ${s.days} días`
  return s.birthday ? `${n} para ${what}` : `${n}: ${what}`
}
/** "Cumple 22 años", si se sabe el año. */
export const turnsText = (s: Special) => (s.turns ? `${s.own ? 'Cumples' : 'Cumple'} ${s.turns} ${s.turns === 1 ? 'año' : 'años'}` : '')
