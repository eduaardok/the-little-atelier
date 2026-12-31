import { Component, useEffect, useRef, useState, type ReactNode } from 'react'
import { MotionConfig } from 'motion/react'
import { Toaster } from 'sonner'
import { supabase } from '../lib/supabase'
import { load, start, stop } from '../lib/db'
import { useMini } from '../lib/focus'
import { STUDY } from '../lib/app'
import { Login, Unwrap } from './login'
import { Leaves, closeLeaf, openLeaf } from './sheet'
import { PasswordForm } from './settings'
import { Empty } from './kit'

export const Loading = () => <div className="page" aria-busy="true" aria-label="Cargando"><div className="skeleton" style={{ height: 70, width: '55%' }} /><div className="skeleton" style={{ height: 150 }} /><div className="skeleton" style={{ height: 320 }} /></div>
export const LoadError = () => <div className="page"><Empty title={STUDY ? 'No pudimos abrir tu espacio' : 'No pudimos abrir tu atelier'} action={<button className="btn main" onClick={() => void load()}>Reintentar</button>}>Revisa tu conexión a internet. Tu información sigue guardada.</Empty></div>

/** Si algo falla al dibujar, ofrece volver en lugar de dejar la página en blanco. */
class Safe extends Component<{ children: ReactNode }, { bad: boolean }> {
  state = { bad: false }
  static getDerivedStateFromError() { return { bad: true } }
  render() { return this.state.bad ? <div className="page" style={{ padding: 40 }}><Empty title="Algo no salió como esperábamos" action={<button className="btn main" onClick={() => location.reload()}>Volver a abrir</button>}>Lo que ya estaba guardado sigue a salvo.</Empty></div> : this.props.children }
}

/** Lo común a las dos apps: la sesión, las ventanas y los avisos. */
export function Frame({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<string | null | undefined>(undefined)
  const [unwrap, setUnwrap] = useState(false)
  const prev = useRef<string | null | undefined>(undefined)
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      const id = session?.user.id ?? null
      if (!STUDY && event === 'SIGNED_IN' && prev.current === null) setUnwrap(true)
      prev.current = id
      setUser(id)
      if (event === 'PASSWORD_RECOVERY') setTimeout(() => openLeaf('Elige tu nueva contraseña', <div className="leaf-body"><PasswordForm onDone={closeLeaf} /></div>), 1200)
    })
    return () => data.subscription.unsubscribe()
  }, [])
  useEffect(() => { if (user) void start(user); else if (user === null) stop() }, [user])
  const mini = useMini()
  return <Safe><MotionConfig reducedMotion="user">
    {user === undefined ? null : user ? children : <Login />}
    {unwrap && <Unwrap onDone={() => setUnwrap(false)} />}
    <Leaves />
    <div className="toasts" popover="manual" ref={(e) => { if (e && !e.matches(':popover-open')) e.showPopover?.() }}><Toaster position="bottom-center" offset={{ bottom: mini && innerWidth < 1140 ? 160 : 24 }} mobileOffset={{ bottom: mini ? 226 : 92 }} toastOptions={{ duration: 5000 }} /></div>
  </MotionConfig></Safe>
}
