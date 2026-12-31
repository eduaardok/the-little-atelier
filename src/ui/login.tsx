import { useEffect, useState, type FormEvent } from 'react'
import { supabase, configured } from '../lib/supabase'
import { Bow, Wordmark } from './art'
import { Field } from './kit'
import { APP, STUDY } from '../lib/app'

const say = (m: string) =>
  /invalid login/i.test(m) ? 'El correo o la contraseña no coinciden. Revísalos e inténtalo otra vez.'
  : /not confirmed/i.test(m) ? 'Falta confirmar tu correo. Abre el enlace que te enviamos y vuelve a entrar.'
  : /ya tiene dueña|database error saving/i.test(m) ? STUDY ? 'Este correo todavía no está autorizado para crear una cuenta.' : 'Este atelier ya tiene dueña. Entra con tu cuenta.'
  : /password/i.test(m) ? 'Elige una contraseña de al menos 8 caracteres, difícil de adivinar.'
  : /rate limit|too many/i.test(m) ? 'Demasiados intentos seguidos. Espera unos minutos y vuelve a probar.'
  : 'No pudimos conectarnos. Revisa tu internet e inténtalo de nuevo.'

type Mode = 'entrar' | 'crear' | 'olvide'
export function Login() {
  const [mode, setMode] = useState<Mode>('entrar')
  const [name, setName] = useState(''), [email, setEmail] = useState(''), [pass, setPass] = useState('')
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [info, setInfo] = useState('')
  const [show, setShow] = useState(false)
  useEffect(() => { document.title = APP.name; if (configured && !STUDY) void supabase.rpc('atelier_disponible').then(({ data }) => data === true && setMode('crear')) }, [])

  const submit = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setError(''); setInfo('')
    const back = location.origin + location.pathname
    try {
      if (mode === 'olvide') {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: back })
        if (error) throw error
        setInfo('Si ese correo es el de tu cuenta, te llegará un enlace para elegir otra contraseña. Ábrelo en este mismo navegador.')
      } else if (mode === 'crear') {
        const { data, error } = await supabase.auth.signUp({ email: email.trim(), password: pass, options: { data: { display_name: name.trim() }, emailRedirectTo: back } })
        if (error) throw error
        if (!data.session) { setMode('entrar'); setInfo('Te enviamos un correo para confirmar tu cuenta. Ábrelo en este mismo navegador y tu cuenta quedará lista.') }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: pass })
        if (error) throw error
      }
    } catch (x) { setError(say((x as Error).message ?? '')) } finally { setBusy(false) }
  }
  const T = { entrar: [STUDY ? 'Hola de nuevo' : 'Qué bueno verte', 'Entra a tu espacio.'], crear: ['Este espacio es tuyo', STUDY ? 'Crea tu cuenta con el correo autorizado. Solo tú verás lo tuyo.' : 'Crea tu cuenta para estrenarlo. Solo tú podrás entrar.'], olvide: ['Recupera tu acceso', 'Te enviaremos un enlace a tu correo.'] }[mode]
  return (
    <main className="login">
      <Cover />
      <form className="login-form" onSubmit={submit}>
        <div><h1>{T[0]}</h1><p className="muted">{T[1]}</p></div>
        {!configured && <p className="notice bad">Falta conectar la base de datos. Configura VITE_SUPABASE_URL y VITE_SUPABASE_KEY.</p>}
        {mode === 'crear' && <Field label="¿Cómo te llamas?"><input className="input" required maxLength={60} autoComplete="given-name" value={name} onChange={(e) => setName(e.target.value)} /></Field>}
        <Field label="Correo"><input className="input" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
        {mode !== 'olvide' && <Field label="Contraseña" hint={mode === 'crear' ? 'Mínimo 8 caracteres.' : undefined}>
          <span className="pass"><input className="input" type={show ? 'text' : 'password'} required minLength={mode === 'crear' ? 8 : undefined} autoComplete={mode === 'crear' ? 'new-password' : 'current-password'} value={pass} onChange={(e) => setPass(e.target.value)} /><button type="button" className="btn quiet tight" onClick={() => setShow(!show)}>{show ? 'Ocultar' : 'Ver'}</button></span>
        </Field>}
        <div aria-live="polite">{error && <p className="notice bad">{error}</p>}{info && <p className="notice">{info}</p>}</div>
        <button className="btn main" disabled={busy || !configured}>{busy ? 'Un momento…' : { entrar: 'Entrar', crear: 'Crear mi cuenta', olvide: 'Enviar enlace' }[mode]}</button>
        {mode === 'entrar' && <button type="button" className="btn quiet" onClick={() => { setMode('olvide'); setError('') }}>Olvidé mi contraseña</button>}
        {STUDY && mode === 'entrar' && <button type="button" className="btn quiet" onClick={() => { setMode('crear'); setError('') }}>Crear mi cuenta</button>}
        {mode !== 'entrar' && <button type="button" className="btn quiet" onClick={() => { setMode('entrar'); setError(''); setInfo('') }}>{mode === 'crear' ? 'Ya tengo cuenta' : 'Volver'}</button>}
      </form>
    </main>
  )
}
const Cover = () => STUDY ? <div className="cover"><div className="cover-in"><b className="t-mark">The Study</b><p>Tus cosas y los detalles que importan.</p></div></div> : <div className="cover"><div className="cover-in"><Wordmark light /><div className="cover-ribbon"><Bow size={190} /></div><p>Universidad, proyectos y vida, en un mismo cuaderno.</p></div></div>
/** Al entrar, el lazo se desata y la tapa se pliega hasta volverse el menú. */
export const Unwrap = ({ onDone }: { onDone: () => void }) => <div className="unwrap" aria-hidden onAnimationEnd={(e) => e.target === e.currentTarget && onDone()}><Cover /></div>
