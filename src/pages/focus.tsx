import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { XIcon, PlayIcon, PauseIcon, StopIcon, BellIcon, BellSlashIcon, CornersOutIcon, CornersInIcon, CoffeeIcon, PictureInPictureIcon } from '@phosphor-icons/react'
import { useData } from '../lib/db'
import { begin, clearRun, clock, finishEarly, leftOf, pause, resume, setMini, takeBreak, useNow, useRun, type Run } from '../lib/focus'
import { savePrefs, usePrefs } from '../lib/prefs'
import { fmtFull } from '../lib/dates'
import { duration } from '../lib/labels'
import { byUrgency } from '../ui/entries'
import { Num, Seg, Select } from '../ui/kit'
import { Bloom, Digits, REST } from '../ui/timer'
import { useToday } from '../lib/today'
import { APP, STUDY } from '../lib/app'

/** Mantiene encendida la pantalla mientras corre el tiempo, si el dispositivo lo permite. */
function useAwake(on: boolean) {
  useEffect(() => {
    if (!on || !('wakeLock' in navigator)) return
    let lock: WakeLockSentinel | null = null, off = false
    const ask = () => { if (document.visibilityState === 'visible') navigator.wakeLock.request('screen').then((l) => { if (off) void l.release(); else lock = l }).catch(() => {}) }
    ask(); document.addEventListener('visibilitychange', ask)
    return () => { off = true; document.removeEventListener('visibilitychange', ask); void lock?.release().catch(() => {}) }
  }, [on])
}

const PRESETS = [['25', '25 / 5'], ['50', '50 / 10'], ['otro', 'A mi medida']] as const
function Setup() {
  const prefs = usePrefs(), data = useData()
  const [f, setF] = useState(prefs.focus ?? { work: 25, rest: 5 })
  const [subject, setSubject] = useState(''), [task, setTask] = useState(''), [what, setWhat] = useState('')
  const save = (n: typeof f) => { setF(n); if (n.work >= 1 && n.rest >= 1) savePrefs({ focus: n }) }
  const preset = f.custom ? 'otro' : f.work === 50 ? '50' : '25'
  const tasks = data.tasks.filter((t) => !t.done && (!subject || t.subject_id === subject)).sort(byUrgency)
  const picked = data.tasks.find((t) => t.id === task), ok = f.work >= 1 && f.work <= 180 && f.rest >= 1 && f.rest <= 60
  const start = () => ok && begin({ minutes: Math.round(f.work), rest: Math.round(f.rest), subject_id: subject || null, task_id: task || null, title: STUDY ? what.trim() : picked?.title ?? '', sound: !f.mute })
  return <>
    <p className="focus-time"><span className="sr">{f.work || 0} minutos</span><Digits text={clock((f.work || 0) * 60_000)} /></p>
    <form className="focus-setup" onSubmit={(e) => { e.preventDefault(); start() }}>
      <Seg full label="Duración" value={preset} options={PRESETS} onChange={(k) => save(k === 'otro' ? { ...f, custom: true } : { ...f, custom: false, work: Number(k), rest: REST[k] })} />
      {f.custom && <div className="two"><label className="field"><span>Minutos de concentración</span><Num value={f.work || null} onChange={(n) => save({ ...f, work: Math.round(n ?? 0) })} /></label><label className="field"><span>Minutos de descanso</span><Num value={f.rest || null} onChange={(n) => save({ ...f, rest: Math.round(n ?? 0) })} /></label></div>}
      {!ok && <p className="small">Usa de 1 a 180 minutos para concentrarte y de 1 a 60 para descansar.</p>}
      {STUDY ? <input className="input" aria-label="¿En qué vas a trabajar?" placeholder="¿En qué vas a trabajar? (opcional)" maxLength={80} value={what} onChange={(e) => setWhat(e.target.value)} /> : <div className="two">
        <Select label="Materia" value={subject} options={[['', 'Cualquier materia'], ...data.subjects.filter((s) => !s.archived).map((s) => [s.id, s.name] as const)]} onChange={(v) => { setSubject(v); if (v && picked?.subject_id !== v) setTask('') }} />
        <Select label="Tarea" value={task} options={[['', 'Sin tarea'], ...tasks.map((t) => [t.id, t.title] as const)]} onChange={(v) => { setTask(v); const s = data.tasks.find((t) => t.id === v)?.subject_id; if (s) setSubject(s) }} />
      </div>}
      <div className="focus-actions"><button className="focus-go" disabled={!ok}><PlayIcon size={20} weight="fill" />Empezar</button>
        <button type="button" className="focus-icon" aria-pressed={!f.mute} aria-label={f.mute ? 'Activar sonido al terminar' : 'Silenciar sonido al terminar'} title={f.mute ? 'Sin sonido al terminar' : 'Con sonido al terminar'} onClick={() => save({ ...f, mute: !f.mute })}>{f.mute ? <BellSlashIcon /> : <BellIcon />}</button></div>
    </form>
  </>
}
function Running({ r, now }: { r: Run; now: number }) {
  const { subjects } = useData(), left = leftOf(r, now), work = r.kind === 'foco'
  const about = [r.title, subjects.find((s) => s.id === r.subject_id)?.name].filter(Boolean).join(' · ')
  if (r.status === 'fin') return <>
    <h1 className="focus-done" role="status">{work ? 'Bloque terminado' : 'Descanso terminado'}</h1>
    <p className="focus-about">{work ? `${duration(Math.round(r.total / 60_000))} ${STUDY ? 'sumados a tu registro.' : 'sumados a tu registro de estudio.'}` : 'Cuando quieras, empieza otro bloque.'}</p>
    <div className="focus-actions">{work && <button className="focus-go" onClick={takeBreak}><CoffeeIcon size={20} />Descansar {r.rest} min</button>}<button className={work ? 'focus-quiet' : 'focus-go'} onClick={clearRun}>Otro bloque</button></div>
  </>
  return <>
    <p className="focus-time" role="timer"><span className="sr">Quedan {Math.ceil(left / 60_000)} minutos</span><Digits text={clock(left)} /></p>
    <p className="focus-about">{r.status === 'pausa' ? 'En pausa' : work ? about || 'Un bloque a la vez.' : 'Descansa, estira y toma agua.'}</p>
    <div className="focus-actions">
      {r.status === 'pausa' ? <button className="focus-go" onClick={resume}><PlayIcon size={20} weight="fill" />Continuar</button> : <button className="focus-go" onClick={pause}><PauseIcon size={20} weight="fill" />Pausar</button>}
      <button className="focus-quiet" onClick={work ? finishEarly : clearRun}><StopIcon size={18} weight="fill" />{work ? 'Terminar' : 'Saltar'}</button>
    </div>
  </>
}
export default function Focus() {
  const r = useRun(), go = useNavigate(), today = useToday(), { activities } = useData()
  const [view, setView] = useState<'temporizador' | 'reloj'>('temporizador'), [full, setFull] = useState(!!document.fullscreenElement)
  const live = r?.status === 'corriendo', now = useNow(live || view === 'reloj'), d = new Date(now)
  useAwake(live || view === 'reloj')
  const minutes = activities.filter((a) => a.kind === 'estudio' && a.date === today).reduce((n, a) => n + a.minutes, 0)
  const left = r && r.status !== 'fin' ? clock(leftOf(r, now)) : ''
  useEffect(() => { document.title = `${left ? `${left} · ` : ''}${STUDY ? 'Concentración' : 'My Focus'} · ${APP.name}` }, [left])
  const leave = () => { if (document.fullscreenElement) void document.exitFullscreen(); if (history.state?.idx > 0) go(-1); else go('/') }
  useEffect(() => { const f = () => setFull(!!document.fullscreenElement); document.addEventListener('fullscreenchange', f); return () => document.removeEventListener('fullscreenchange', f) }, [])
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape' && !document.fullscreenElement && !document.querySelector('dialog[open]')) leave() }; addEventListener('keydown', k); return () => removeEventListener('keydown', k) })
  return <main className="focus" data-rest={r?.kind === 'descanso' || undefined}>
    <header><Seg label="Vista" value={view} options={[['temporizador', 'Temporizador'], ['reloj', 'Reloj']]} onChange={setView} /><span className="grow" />
      <button className="focus-icon" aria-label="Ver en pequeño" title="Ver en pequeño" onClick={() => { setMini(true); leave() }}><PictureInPictureIcon /></button>
      {document.fullscreenEnabled && <button className="focus-icon only-big" aria-label={full ? 'Salir de pantalla completa' : 'Pantalla completa'} onClick={() => void (full ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {})}>{full ? <CornersInIcon /> : <CornersOutIcon />}</button>}
      <button className="focus-icon" aria-label={STUDY ? 'Volver' : 'Volver al atelier'} onClick={leave}><XIcon /></button></header>
    <section>
      {view === 'reloj' ? <><Bloom value={(d.getHours() * 60 + d.getMinutes()) / 1440} /><p className="focus-time"><span className="sr">{d.toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' })}</span><Digits text={`${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`} /></p><p className="focus-about">{fmtFull(today)}</p>{left && <p className="focus-about num">Tu bloque sigue: {left}</p>}</>
        : <><Bloom value={!r ? 0 : r.kind === 'descanso' ? 1 : 1 - leftOf(r, now) / r.total} />{r ? <Running r={r} now={now} /> : <Setup />}</>}
    </section>
    <footer>{minutes ? `Hoy llevas ${duration(minutes)} de ${STUDY ? 'concentración' : 'estudio'}` : r?.status === 'corriendo' ? 'Tu primer bloque de hoy' : 'Tu primer bloque de hoy te espera'}</footer>
  </main>
}
