import type { Detail } from './types'
import type { Special } from './special'

export interface Idea { id: string; text: string; why: string }
const low = (s: string) => (/^\p{Lu}\p{Ll}/u.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s)
/** Un número fijo para cada día: la idea no cambia al volver a abrir la app. */
const seed = (date: string) => Math.floor(new Date(`${date}T12:00:00Z`).getTime() / 864e5)
const pick = <T,>(l: T[], date: string): T | undefined => (l.length ? l[seed(date) % l.length] : undefined)

/** Como mucho dos ideas al día, y solo con lo que él mismo anotó: nada sale de la app de ella. `dates` son solo las fechas de los dos. */
export function ideasFor(details: Detail[], dates: Special[], date: string): Idea[] {
  const out: Idea[] = [], live = details.filter((d) => !d.done), gifts = live.filter((d) => d.kind === 'regalo')
  const next = dates.find((s) => !s.own && s.days <= 21)
  if (next) {
    const gift = pick(gifts, date), when = next.days === 0 ? 'Es hoy' : next.days === 1 ? 'Es mañana' : `Faltan ${next.days} días`
    out.push(next.days === 0 ? { id: `hoy-${next.id}`, text: `Hoy es el día: ${low(next.title)}`, why: 'Un mensaje temprano siempre suma.' }
      : gift ? { id: `regalo-${gift.id}`, text: `Prepara el regalo: ${low(gift.title)}`, why: `${when}: ${low(next.title)}.` }
      : { id: `fecha-${next.id}`, text: `Piensa en un detalle: ${low(next.title)}`, why: `${when}. Aún no has anotado ideas de regalo.` })
  }
  const small = pick(live.filter((d) => d.kind === 'gusto' || d.kind === 'lugar'), date)
  if (small) out.push(small.kind === 'lugar' ? { id: `lugar-${small.id}`, text: `Un plan para invitarla: ${low(small.title)}`, why: small.note || 'Lo tienes en tus detalles, en Lugares.' }
    : { id: `gusto-${small.id}`, text: `Un detalle pequeño: ${low(small.title)}`, why: small.note || 'Lo tienes en tus detalles, en Gustos.' })
  return out.slice(0, 2)
}
/** Acepta direcciones escritas sin https:// y rechaza lo que no sea una página web. */
export function webUrl(s: string): string | null {
  const t = s.trim()
  if (!t || /\s/.test(t)) return null
  const scheme = /^([a-z][a-z\d+.-]*):(?!\d)/i.exec(t)
  if (scheme && !/^https?$/i.test(scheme[1])) return null
  try { const u = new URL(scheme ? t : `https://${t}`); return u.hostname.includes('.') && u.href.length <= 2000 ? u.href : null } catch { return null }
}
export const host = (url: string) => { try { return new URL(url).hostname.replace(/^www\./, '') } catch { return url } }
