import { lazy, Suspense, useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router'
import { useAtelier } from '../lib/db'
import { useReminders } from '../lib/reminders'
import { useFocusWatch } from '../lib/focus'
import { Frame, LoadError, Loading } from '../ui/frame'
import { Shell } from './shell'
import { useLook } from './look'
import Hoy from './hoy'

const pages = { detalles: () => import('./detalles'), planes: () => import('./planes'), enlaces: () => import('./enlaces'), yo: () => import('./yo'), habitos: () => import('../pages/habits'), dinero: () => import('../pages/finances'), foco: () => import('../pages/focus') }
const Detalles = lazy(pages.detalles), Planes = lazy(pages.planes), Enlaces = lazy(pages.enlaces), Yo = lazy(pages.yo), Habitos = lazy(pages.habitos), Dinero = lazy(pages.dinero), Foco = lazy(pages.foco)

function Inside() {
  const phase = useAtelier((s) => s.phase), { pathname } = useLocation()
  useReminders()
  useLook()
  useFocusWatch(phase === 'listo')
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  useEffect(() => { if (phase !== 'listo') return; const t = setTimeout(() => Object.values(pages).forEach((p) => void p().catch(() => {})), 1200); return () => clearTimeout(t) }, [phase])
  if (pathname === '/concentracion' && phase === 'listo') return <Suspense fallback={null}><Foco /></Suspense>
  return <Shell>{phase === 'cargando' ? <Loading /> : phase === 'error' ? <LoadError /> : <Suspense fallback={<Loading />}><Routes>
    <Route path="/detalles" element={<Detalles />} /><Route path="/planes" element={<Planes />} /><Route path="/enlaces" element={<Enlaces />} /><Route path="/yo" element={<Yo />} />
    <Route path="/habitos" element={<Habitos />} /><Route path="/dinero" element={<Dinero />} /><Route path="*" element={<Hoy />} />
  </Routes></Suspense>}</Shell>
}
export const App = () => <Frame><Inside /></Frame>
