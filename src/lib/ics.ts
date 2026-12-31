import { APP } from './app'
import type { CalEvent, Task } from './types'
import { addDays } from './dates'
import { eventTitle } from './special'

const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n')
const day = (d: string) => d.replace(/-/g, '')
const stamp = (d: string, t: string) => `${day(d)}T${t.replace(':', '')}00`
const FREQ = { diario: 'DAILY', semanal: 'WEEKLY', mensual: 'MONTHLY', anual: 'YEARLY' } as const
/** Corta a 75 octetos por línea, como pide el estándar iCalendar. */
const fold = (l: string) => {
  const out: string[] = []; let cur = '', n = 0
  for (const ch of l) { const b = new TextEncoder().encode(ch).length; if (n + b > 73) { out.push(cur); cur = ' '; n = 1 } cur += ch; n += b }
  return [...out, cur].join('\r\n')
}
export function toIcs(events: CalEvent[], tasks: Task[]) {
  const now = new Date().toISOString().replace(/[-:]|\.\d{3}/g, '')
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', `PRODID:-//${APP.name}//ES`, 'CALSCALE:GREGORIAN']
  const one = (id: string, title: string, d: string, s: string | null, e: string | null, remind: number | null, extra: string[]) => {
    lines.push('BEGIN:VEVENT', `UID:${id}@atelier`, `DTSTAMP:${now}`, `SUMMARY:${esc(title)}`)
    if (s) { lines.push(`DTSTART:${stamp(d, s)}`); lines.push(e ? `DTEND:${stamp(d, e)}` : 'DURATION:PT1H') }
    else lines.push(`DTSTART;VALUE=DATE:${day(d)}`, `DTEND;VALUE=DATE:${day(addDays(d, 1))}`)
    lines.push(...extra)
    // Los eventos de todo el día empiezan a las 0:00; la app avisa tomando las 9:00.
    if (remind != null) { const m = remind - (s ? 0 : 540); lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(title)}`, `TRIGGER:${m >= 0 ? '-' : ''}PT${Math.abs(m)}M`, 'END:VALARM') }
    lines.push('END:VEVENT')
  }
  for (const e of events) one(e.id, eventTitle(e), e.date, e.start_time, e.end_time, e.remind_minutes, [
    ...(e.location ? [`LOCATION:${esc(e.location)}`] : []), ...(e.notes ? [`DESCRIPTION:${esc(e.notes)}`] : []),
    ...(e.repeat !== 'no' ? [`RRULE:FREQ=${FREQ[e.repeat]}${e.repeat_until ? `;UNTIL=${day(e.repeat_until)}${e.start_time ? 'T235959' : ''}` : ''}`] : [])])
  for (const t of tasks) if (t.due_date && !t.done) one(t.id, t.title, t.due_date, t.due_time, null, t.remind_minutes, t.notes ? [`DESCRIPTION:${esc(t.notes)}`] : [])
  lines.push('END:VCALENDAR')
  return lines.map(fold).join('\r\n') + '\r\n'
}
export const download = (name: string, content: BlobPart, type: string) => {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([content], { type })); a.download = name; a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}
export const downloadIcs = (e: CalEvent[], t: Task[]) => download(e.length === 1 && !t.length ? 'evento.ics' : 'mi-planner.ics', toIcs(e, t), 'text/calendar')
