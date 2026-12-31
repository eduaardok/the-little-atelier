import { useEffect } from 'react'
import { useProfile } from '../lib/db'
import { GLASS } from '../lib/prefs'

export const MODES = [['claro', 'Claro'], ['oscuro', 'Oscuro'], ['auto', 'Automático']] as const
export const GLASS_NOTE = { no: 'Superficies lisas, sin transparencias.', medio: 'La barra y las ventanas dejan ver lo de atrás.', alto: 'También las tarjetas, con más color de fondo.' } as const
const KEY = 'study:aspecto', dark = () => matchMedia('(prefers-color-scheme: dark)')

function paint(modo?: string, glass?: string) {
  const el = document.documentElement, on = modo === 'oscuro' || (modo === 'auto' && dark().matches)
  el.dataset.theme = 'study'
  el.dataset.modo = on ? 'oscuro' : 'claro'
  el.dataset.glass = GLASS.find(([k]) => k === glass)?.[0] ?? 'medio'
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', on ? '#1f1d21' : '#26262a')
}
/** El último aspecto de este dispositivo, antes de que carguen los datos. */
export function paintSaved() { try { const [m, g] = JSON.parse(localStorage.getItem(KEY) ?? '[]'); paint(m, g) } catch { paint() } }
export function useLook() {
  const p = useProfile(), modo = p?.prefs?.modo, glass = p?.prefs?.glass
  useEffect(() => {
    if (!p) return
    const go = () => paint(modo, glass), q = dark()
    go(); try { localStorage.setItem(KEY, JSON.stringify([modo, glass])) } catch { /* bloqueado */ }
    q.addEventListener('change', go); return () => q.removeEventListener('change', go)
  }, [!p, modo, glass])
}
