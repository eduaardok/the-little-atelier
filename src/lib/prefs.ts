import { useEffect } from 'react'
import { getState, saveProfile, useProfile } from './db'
import type { Prefs } from './types'

export const THEMES = [['vino', 'Vino'], ['rosa', 'Palo rosa'], ['cacao', 'Cacao']] as const
export const BLOCKS = [['semana', 'Mi semana'], ['fechas', 'Cumpleaños y fechas importantes'], ['pendientes', 'Pendientes'], ['temporizador', 'Temporizador'], ['avance', 'Tu avance'], ['proximas', 'Próximas entregas y eventos'], ['accesos', 'Accesos rápidos']] as const
export type Theme = (typeof THEMES)[number][0]
export type Block = (typeof BLOCKS)[number][0]

const KEY = 'atelier:tema'
export const usePrefs = (): Prefs => useProfile()?.prefs ?? {}
export const savePrefs = (patch: Partial<Prefs>) => saveProfile({ prefs: { ...getState().profile?.prefs, ...patch } })

export function paint(theme?: string | null) {
  const t = THEMES.find(([k]) => k === theme)?.[0] ?? 'vino'
  document.documentElement.dataset.theme = t
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', { vino: '#6a1b32', rosa: '#e8c3c1', cacao: '#4b302a' }[t])
}
/** Usa el último tema de este dispositivo desde el primer instante, antes de que carguen los datos. */
export const paintSaved = () => { try { paint(localStorage.getItem(KEY)) } catch { paint() } }
export function useTheme() {
  const p = useProfile(), theme = p?.prefs?.theme
  useEffect(() => { if (!p) return; paint(theme); try { localStorage.setItem(KEY, theme ?? 'vino') } catch { /* bloqueado */ } }, [!p, theme])
}
