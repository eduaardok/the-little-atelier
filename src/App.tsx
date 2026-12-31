import { lazy, Suspense, useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router'
import { useAtelier } from './lib/db'
import { useReminders } from './lib/reminders'
import { useFocusWatch } from './lib/focus'
import { useTheme } from './lib/prefs'
import { Frame, LoadError, Loading } from './ui/frame'
import { Shell } from './ui/shell'
import Home from './pages/home'

const pages = {
  planner: () => import('./pages/planner'), tareas: () => import('./pages/tasks'), universidad: () => import('./pages/university'), materia: () => import('./pages/subject'),
  habitos: () => import('./pages/habits'), finanzas: () => import('./pages/finances'), notas: () => import('./pages/notes'), inspiracion: () => import('./pages/inspiration'), calificaciones: () => import('./pages/grades'),
  concentracion: () => import('./pages/focus'),
}
const Planner = lazy(pages.planner), Tasks = lazy(pages.tareas), University = lazy(pages.universidad), SubjectPage = lazy(pages.materia), Habits = lazy(pages.habitos),
  Finances = lazy(pages.finanzas), Notes = lazy(pages.notas), Inspiration = lazy(pages.inspiracion), Grades = lazy(pages.calificaciones), Focus = lazy(pages.concentracion)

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
    {phase === 'cargando' ? <Loading /> : phase === 'error' ? <LoadError />
      : <Suspense fallback={<Loading />}><Routes>
        <Route path="/" element={<Home />} /><Route path="/planner" element={<Planner />} /><Route path="/tareas" element={<Tasks />} />
        <Route path="/universidad" element={<University />} /><Route path="/universidad/:id" element={<SubjectPage key={pathname} />} /><Route path="/habitos" element={<Habits />} />
        <Route path="/finanzas" element={<Finances />} /><Route path="/notas" element={<Notes />} /><Route path="/inspiracion" element={<Inspiration />} />
        <Route path="/calificaciones" element={<Grades />} /><Route path="*" element={<Home />} />
      </Routes></Suspense>}
  </Shell>
}

export const App = () => <Frame><Inside /></Frame>
