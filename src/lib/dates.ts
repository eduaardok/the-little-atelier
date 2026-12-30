// Las fechas viajan como 'AAAA-MM-DD' en hora local; nunca en UTC, para que "hoy" sea hoy.
const pad = (n: number) => String(n).padStart(2, '0')
export const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const parse = (s: string) => {
  const [y, m, d] = s.slice(0, 10).split('-').map(Number)
  return new Date(y, m - 1, d, 12)
}
export const today = () => iso(new Date())
export const nowTime = () => { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}` }
export const addDays = (s: string, n: number) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d) }
export const daysBetween = (a: string, b: string) => Math.round((parse(b).getTime() - parse(a).getTime()) / 864e5)
/** 0 = lunes … 6 = domingo */
export const weekday = (s: string) => (parse(s).getDay() + 6) % 7
export const startOfWeek = (s: string) => addDays(s, -weekday(s))
export const startOfMonth = (s: string) => s.slice(0, 8) + '01'
export const daysInMonth = (y: number, m1: number) => new Date(y, m1, 0).getDate()
export const endOfMonth = (s: string) => {
  const d = parse(s)
  return s.slice(0, 8) + pad(daysInMonth(d.getFullYear(), d.getMonth() + 1))
}
/** Suma meses y, si el día no existe (31 → febrero), usa el último del mes. */
export const addMonths = (s: string, n: number) => {
  const d = parse(s)
  const total = d.getFullYear() * 12 + d.getMonth() + n
  const y = Math.floor(total / 12), m = (total % 12) + 1
  return `${y}-${pad(m)}-${pad(Math.min(d.getDate(), daysInMonth(y, m)))}`
}
export const range = (from: string, n: number) => Array.from({ length: n }, (_, i) => addDays(from, i))
export const monthGrid = (s: string) => {
  const start = startOfWeek(startOfMonth(s))
  const weeks = Math.ceil((daysBetween(start, endOfMonth(s)) + 1) / 7)
  return range(start, weeks * 7)
}
export const localDate = (ts: string) => iso(new Date(ts))

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
const f = (o: Intl.DateTimeFormatOptions) => { const x = new Intl.DateTimeFormat('es', o); return (s: string) => x.format(parse(s)) }
const _long = f({ weekday: 'long', day: 'numeric', month: 'long' })
const _full = f({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
const _month = f({ month: 'long', year: 'numeric' })
const _short = f({ day: 'numeric', month: 'short' })
export const fmtLong = (s: string) => cap(_long(s))
export const fmtFull = (s: string) => cap(_full(s))
export const fmtMonth = (s: string) => cap(_month(s).replace(' de ', ' '))
export const fmtShort = (s: string) => _short(s).replace('.', '')
export const fmtMonthShort = (s: string) => cap(f({ month: 'short' })(s).replace('.', ''))
export const MONTHS = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']
export const DAYS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo']
export const DAYS_SHORT = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']
export const DAYS_MIN = ['L', 'M', 'X', 'J', 'V', 'S', 'D']

export const relative = (s: string, base = today()) => {
  const n = daysBetween(base, s)
  if (n === 0) return 'Hoy'
  if (n === 1) return 'Mañana'
  if (n === -1) return 'Ayer'
  if (n < 0) return `Hace ${-n} días`
  if (n < 7) return DAYS[weekday(s)]
  return fmtShort(s)
}
export const countdown = (s: string, base = today()) => {
  const n = daysBetween(base, s)
  return n < 0 ? 'Vencida' : n === 0 ? 'Hoy' : n === 1 ? 'Mañana' : `En ${n} días`
}
export const mins = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5))
export const at = (date: string, time: string) => {
  const d = parse(date); d.setHours(Number(time.slice(0, 2)), Number(time.slice(3, 5)), 0, 0); return d
}
