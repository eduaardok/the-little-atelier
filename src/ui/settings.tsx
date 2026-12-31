import { useState } from 'react'
import { toast } from 'sonner'
import { PaletteIcon } from '@phosphor-icons/react'
import { supabase } from '../lib/supabase'
import { flush, getState, pending, saveProfile, stop, useProfile } from '../lib/db'
import { download, downloadIcs } from '../lib/ics'
import { forgetUrls } from '../lib/media'
import { today } from '../lib/dates'
import { clearRun } from '../lib/focus'
import { Field, Num } from './kit'
import { BirthIn } from './forms'
import { NO_YEAR } from '../lib/special'
import { savePrefs, usePrefs } from '../lib/prefs'
import { openStyle } from './style'
import { APP, STUDY } from '../lib/app'
import { BusyButton, clearLeaves, closeLeaf, confirmLeaf, openLeaf } from './sheet'

export async function signOut() {
  const leave = async () => { clearLeaves(); clearRun(); stop(); forgetUrls(); await supabase.auth.signOut({ scope: 'local' }) }
  if (await flush()) return leave()
  confirmLeaf('Hay cambios sin guardar', `Sin conexión no pude guardar ${pending()} cambio(s). Quedarán en este dispositivo y se enviarán cuando vuelvas a entrar aquí.`, 'Salir igual', () => void leave())
}
export function PasswordForm({ onDone }: { onDone?: () => void }) {
  const [p, setP] = useState('')
  return <div className="stack">
    <Field label="Nueva contraseña" hint="Mínimo 8 caracteres."><input className="input" type="password" autoComplete="new-password" value={p} onChange={(e) => setP(e.target.value)} /></Field>
    <BusyButton className="btn" disabled={p.length < 8} run={async () => {
      const { error } = await supabase.auth.updateUser({ password: p })
      if (error) toast.error(/different/i.test(error.message) ? 'Elige una contraseña distinta a la actual.' : 'No se pudo cambiar. Cierra sesión, entra de nuevo y repite.')
      else { setP(''); toast('Contraseña actualizada'); onDone?.() }
    }}>Cambiar contraseña</BusyButton>
  </div>
}
export function Birthday() {
  const birth = usePrefs().birth
  return birth ? <><BirthIn date={birth.date} year={birth.year} onChange={(date, year) => savePrefs({ birth: { date, year } })} />
    <button className="btn quiet tight" style={{ justifySelf: 'start' }} onClick={() => savePrefs({ birth: null })}>Quitar</button></>
    : <button className="btn" style={{ justifySelf: 'start' }} onClick={() => savePrefs({ birth: { date: `${NO_YEAR}-${today().slice(5)}`, year: null } })}>Añadir mi cumpleaños</button>
}
export function Reminders() {
  const can = 'Notification' in window
  const [perm, setPerm] = useState(can ? Notification.permission : 'denied')
  return <><p className="muted small">{STUDY ? 'La app' : 'El Atelier'} te avisa mientras la página está abierta. Para que tu celular te avise siempre, descarga tu agenda y ábrela con el calendario del teléfono.</p>
    <div className="row wrap">
      {can && perm === 'default' && <button className="btn" onClick={async () => setPerm(await Notification.requestPermission())}>Activar notificaciones</button>}
      {perm === 'granted' && <span className="tag">Notificaciones activadas</span>}
      {can && perm === 'denied' && <span className="muted small">Las notificaciones están bloqueadas en los permisos del navegador.</span>}
      <button className="btn" onClick={() => { const { events, tasks } = getState().data; downloadIcs(events, tasks) }}>Descargar agenda (.ics)</button>
    </div></>
}
export const Safety = () => <><PasswordForm />
  <div className="row wrap">
    <button className="btn" onClick={() => { const { data, profile } = getState(); download(`${APP.file}-${today()}.json`, JSON.stringify({ perfil: profile, ...data }, null, 2), 'application/json') }}>Descargar mis datos</button>
    <BusyButton className="btn quiet" run={async () => { clearLeaves(); await signOut() }}>Cerrar sesión</BusyButton>
  </div></>
function Settings() {
  const p = useProfile()
  if (!p) return null
  return <div className="leaf-body" style={{ gap: 22 }}>
    <button className="btn" onClick={() => { closeLeaf(); openStyle() }}><PaletteIcon size={19} />Personalizar mi atelier</button>
    <div className="two">
      <Field label="Tu nombre"><input className="input" maxLength={60} value={p.display_name} onChange={(e) => saveProfile({ display_name: e.target.value })} /></Field>
      <Field label="Símbolo de moneda"><input className="input" maxLength={4} defaultValue={p.currency} onChange={(e) => e.target.value.trim() && saveProfile({ currency: e.target.value.trim() })} /></Field>
    </div>
    <div className="stack"><h3>Tu cumpleaños</h3>
      <Birthday />
    </div>
    <div className="stack"><h3>Semestre</h3>
      <Field label="Nombre"><input className="input" placeholder="Quinto semestre" value={p.semester_name} onChange={(e) => saveProfile({ semester_name: e.target.value })} /></Field>
      <div className="two">
        <Field label="Empieza"><input type="date" className="input" value={p.semester_start ?? ''} onChange={(e) => saveProfile({ semester_start: e.target.value || null })} /></Field>
        <Field label="Termina"><input type="date" className="input" value={p.semester_end ?? ''} onChange={(e) => saveProfile({ semester_end: e.target.value || null })} /></Field>
        <Field label="Notas sobre"><Num value={p.grade_scale} onChange={(n) => n && saveProfile({ grade_scale: n })} /></Field>
        <Field label="Se aprueba con"><Num value={p.pass_mark} onChange={(n) => n != null && saveProfile({ pass_mark: n })} /></Field>
      </div>
      <p className="muted small">Las clases aparecen en la agenda solo entre estas fechas.</p>
    </div>
    <div className="stack"><h3>Recordatorios</h3>
      <Reminders />
    </div>
    <div className="stack"><h3>Seguridad y respaldo</h3>
      <Safety />
    </div>
  </div>
}
export const openSettings = () => openLeaf('Ajustes', <Settings />)
