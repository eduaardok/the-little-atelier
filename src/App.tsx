import { Component, lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import { Route, Routes, useLocation } from 'react-router'
import { MotionConfig } from 'motion/react'
import { Toaster } from 'sonner'
import { supabase } from './lib/supabase'
import { load, start, stop, useAtelier } from './lib/db'
import { useReminders } from './lib/reminders'
import { useFocusWatch, useMini } from './lib/focus'
import { useTheme } from './lib/prefs'
import { Login, Unwrap } from './ui/login'
import { Shell } from './ui/shell'
import { Leaves, closeLeaf, openLeaf } from './ui/sheet'
import { PasswordForm } from './ui/settings'
import { Empty } from './ui/kit'
import Home from './pages/home'

const pages = {
  planner: () => import('./pages/planner'), tareas: () => import('./pages/tasks'), universidad: () => import('./pages/university'), materia: () => import('./pages/subject'),
  habitos: () => import('./pages/habits'), finanzas: () => import('./pages/finances'), notas: () => import('./pages/notes'), inspiracion: () => import('./pages/inspiration'), calificaciones: () => import('./pages/grades'),
  concentracion: () => import('./pages/focus'),
}
const Planner = lazy(pages.planner), Tasks = lazy(pages.tareas), University = lazy(pages.universidad), SubjectPage = lazy(pages.materia), Habits = lazy(pages.habitos),
  Finances = lazy(pages.finanzas), Notes = lazy(pages.notas), Inspiration = lazy(pages.inspiracion), Grades = lazy(pages.calificaciones), Focus = lazy(pages.concentracion)

const Loading = () => <div className="page" aria-busy="true" aria-label="Cargando"><div className="skeleton" style={{ height: 70, width: '55%' }} /><div className="skeleton" style={{ height: 150 }} /><div className="skeleton" style={{ height: 320 }} /></div>

/** Si algo falla al dibujar, ofrece volver en lugar de dejar la página en blanco. */
class Safe extends Component<{ children: ReactNode }, { bad: boolean }> {
  state = { bad: false }
  static getDerivedStateFromError() { return { bad: true } }
  render() { return this.state.bad ? <div className="page" style={{ padding: 40 }}><Empty title="Algo no salió como esperábamos" action={<button className="btn main" onClick={() => location.reload()}>Volver a abrir</button>}>Lo que ya estaba guardado sigue a salvo.</Empty></div> : this.props.children }
}

function Inside() {
  const phase = useAtelier((s) => s.phase)
  const { pathname } = useLocation()
  useReminders()
  useTheme()
  useFocusWatch(phase === 'listo')
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  // Con lo principal ya en pantalla, trae el resto para que cada sección abra al instante.
  useEffect(() => { if (phase !== 'listo') return; const t = setTimeout(() => Object.values(pages).forEach((p) => void p().catch(() => {})), 1200); return () => clearTimeout(t) }, [phase])
  // Concentrarse es a pantalla completa: sin menú ni avisos alrededor.
  if (pathname === '/concentracion' && phase === 'listo') return <Suspense fallback={null}><Focus /></Suspense>
  return <Shell>
    {phase === 'cargando' ? <Loading /> : phase === 'error' ? <div className="page"><Empty title="No pudimos abrir tu atelier" action={<button className="btn main" onClick={() => void load()}>Reintentar</button>}>Revisa tu conexión a internet. Tu información sigue guardada.</Empty></div>
      : <Suspense fallback={<Loading />}><Routes>
        <Route path="/" element={<Home />} /><Route path="/planner" element={<Planner />} /><Route path="/tareas" element={<Tasks />} />
        <Route path="/universidad" element={<University />} /><Route path="/universidad/:id" element={<SubjectPage key={pathname} />} /><Route path="/habitos" element={<Habits />} />
        <Route path="/finanzas" element={<Finances />} /><Route path="/notas" element={<Notes />} /><Route path="/inspiracion" element={<Inspiration />} />
        <Route path="/calificaciones" element={<Grades />} /><Route path="*" element={<Home />} />
      </Routes></Suspense>}
  </Shell>
}

export function App() {
  const [user, setUser] = useState<string | null | undefined>(undefined)
  const [unwrap, setUnwrap] = useState(false)
  const prev = useRef<string | null | undefined>(undefined)
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      const id = session?.user.id ?? null
      if (event === 'SIGNED_IN' && prev.current === null) setUnwrap(true)
      prev.current = id
      setUser(id)
      if (event === 'PASSWORD_RECOVERY') setTimeout(() => openLeaf('Elige tu nueva contraseña', <div className="leaf-body"><PasswordForm onDone={closeLeaf} /></div>), 1200)
    })
    return () => data.subscription.unsubscribe()
  }, [])
  useEffect(() => { if (user) void start(user); else if (user === null) stop() }, [user])
  const mini = useMini()
  return <Safe><MotionConfig reducedMotion="user">
    {user === undefined ? null : user ? <Inside /> : <Login />}
    {unwrap && <Unwrap onDone={() => setUnwrap(false)} />}
    <Leaves />
    <div className="toasts" popover="manual" ref={(e) => { if (e && !e.matches(':popover-open')) e.showPopover?.() }}><Toaster position="bottom-center" offset={{ bottom: mini && innerWidth < 1140 ? 160 : 24 }} mobileOffset={{ bottom: mini ? 226 : 92 }} toastOptions={{ duration: 5000 }} /></div>
  </MotionConfig></Safe>
}
