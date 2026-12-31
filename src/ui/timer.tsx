import type { ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { ArrowsOutSimpleIcon, CoffeeIcon, HourglassMediumIcon, PauseIcon, PlayIcon, StopIcon, XIcon } from '@phosphor-icons/react'
import { useData } from '../lib/db'
import { begin, clearRun, clock, finishEarly, leftOf, pause, resume, setMini, takeBreak, useMini, useNow, useRun } from '../lib/focus'
import { savePrefs, usePrefs } from '../lib/prefs'
import { duration } from '../lib/labels'
import { STUDY } from '../lib/app'
import { Seg } from './kit'

const PETAL = 'M0 -3C-8 -7 -9.5 -17 -4.5 -21C-2.5 -22.5 -1 -21 0 -19.5C1 -21 2.5 -22.5 4.5 -21C9.5 -17 8 -7 0 -3Z'
/** La flor se abre pétalo a pétalo mientras pasa el tiempo. */
export function Bloom({ value }: { value: number }) {
  if (STUDY) return <svg className="focus-flower ring" viewBox="-25 -25 50 50" aria-hidden><circle r="21" pathLength="100" /><circle className="ring-on" r="21" pathLength="100" strokeDasharray={`${Math.max(0, Math.min(1, value)) * 100} 100`} transform="rotate(-90)" /></svg>
  return <svg className="focus-flower" viewBox="-25 -25 50 50" aria-hidden>{[0, 1, 2, 3, 4].map((i) => {
    const p = Math.max(0, Math.min(1, value * 5 - i))
    return <g key={i} transform={`rotate(${i * 72})`}><path d={PETAL} fill="none" stroke="currentColor" strokeWidth=".5" opacity=".5" /><path className="focus-petal" d={PETAL} style={{ transform: `scale(${p})`, opacity: p ? 1 : 0 }} /></g>
  })}<circle r="3.6" fill="#e9c48a" stroke="#c9974f" strokeWidth=".6" /></svg>
}
/** Cada cifra ocupa siempre el mismo ancho, para que el reloj no tiemble. */
export const Digits = ({ text }: { text: string }) => <span className="digits" aria-hidden>{[...text].map((c, i) => <span key={i} data-sep={c === ':' || undefined}>{c}</span>)}</span>

export const REST = { '25': 5, '50': 10 } as const

/** El temporizador en pequeño. Comparte el bloque con la pantalla completa: es el mismo tiempo en todas partes. */
export function MiniTimer({ children }: { children?: ReactNode }) {
  const r = useRun(), now = useNow(r?.status === 'corriendo'), prefs = usePrefs(), { subjects } = useData(), go = useNavigate()
  const saved = prefs.focus ?? { work: 25, rest: 5 }, f = saved.work >= 1 && saved.work <= 180 && saved.rest >= 1 && saved.rest <= 60 ? saved : { ...saved, work: 25, rest: 5, custom: false }
  // A medida solo se muestra aparte si su duración no es una de las fijas.
  const own = f.custom && f.work !== 25 && f.work !== 50, key = own ? 'otro' : f.work === 50 ? '50' : '25', work = r?.kind === 'foco'
  const options = [['25', '25 min'], ['50', '50 min'], ...(own ? [['otro', `${f.work} min`] as const] : [])] as readonly (readonly ['25' | '50' | 'otro', string])[]
  const about = r && ([r.title, subjects.find((s) => s.id === r.subject_id)?.name].find(Boolean) ?? 'Un bloque a la vez.')
  return <section className="mini-timer" data-end={r?.status === 'fin' || undefined} aria-label="Temporizador">
    <Bloom value={!r ? 0 : r.kind === 'descanso' ? 1 : 1 - leftOf(r, now) / r.total} />
    <div className="mini-body">
      {r?.status === 'fin' ? <p className="mini-done" role="status">{work ? 'Bloque terminado' : 'Descanso terminado'}</p>
        : <p className="focus-time" role={r ? 'timer' : undefined}><span className="sr">{r ? `Quedan ${Math.ceil(leftOf(r, now) / 60_000)} minutos` : `${f.work} minutos`}</span><Digits text={clock(r ? leftOf(r, now) : f.work * 60_000)} /></p>}
      {!r ? <Seg label="Duración" value={key} options={options} onChange={(k) => k !== 'otro' && savePrefs({ focus: { ...f, custom: false, work: Number(k), rest: REST[k] } })} />
        : <p className="focus-about clip">{r.status === 'fin' ? work ? `${duration(Math.round(r.total / 60_000))} ${STUDY ? 'guardados' : 'de estudio guardados'}` : 'Cuando quieras, empieza otro.' : r.status === 'pausa' ? 'En pausa' : work ? about : 'Descansa y toma agua.'}</p>}
      <div className="focus-actions">
        {!r && <button data-icon className="focus-go" onClick={() => begin({ minutes: f.work, rest: f.rest, subject_id: null, task_id: null, title: '', sound: !f.mute })}><PlayIcon size={16} weight="fill" /><span>Empezar</span></button>}
        {r?.status === 'corriendo' && <button data-icon className="focus-go" onClick={pause}><PauseIcon size={16} weight="fill" /><span>Pausar</span></button>}
        {r?.status === 'pausa' && <button data-icon className="focus-go" onClick={resume}><PlayIcon size={16} weight="fill" /><span>Continuar</span></button>}
        {r && r.status !== 'fin' && <button data-icon className="focus-quiet" onClick={work ? finishEarly : clearRun}><StopIcon size={15} weight="fill" /><span>{work ? 'Terminar' : 'Saltar'}</span></button>}
        {r?.status === 'fin' && work && <button className="focus-go" onClick={takeBreak}><CoffeeIcon size={17} />Descansar {r.rest} min</button>}
        {r?.status === 'fin' && <button className={work ? 'focus-quiet' : 'focus-go'} onClick={clearRun}>Otro bloque</button>}
      </div>
    </div>
    <div className="mini-tools"><button className="focus-icon" aria-label="Ver en pantalla completa" title="Ver en grande" onClick={() => go('/concentracion')}><ArrowsOutSimpleIcon /></button>{children}</div>
  </section>
}

/** El botón de la barra de arriba. Mientras corre un bloque, muestra el tiempo. */
export function TimerButton() {
  const r = useRun(), now = useNow(r?.status === 'corriendo', 500), open = useMini(), toggle = () => setMini(!open)
  if (!r) return <button className="icon-btn" aria-label="Temporizador" title="Temporizador" aria-expanded={open} onClick={toggle}><HourglassMediumIcon /></button>
  const text = r.status === 'fin' ? 'Listo' : clock(leftOf(r, now))
  return <button className="focus-chip" aria-label={`Temporizador: ${text}`} aria-expanded={open} onClick={toggle}><HourglassMediumIcon size={17} /><span className="num">{text}</span></button>
}
/** La ventanita que acompaña por todas las secciones hasta que se oculta. */
export function TimerFloat() {
  return useMini() ? <div className="mini-float"><MiniTimer><button className="focus-icon" aria-label="Ocultar temporizador" title="Ocultar" onClick={() => setMini(false)}><XIcon /></button></MiniTimer></div> : null
}
