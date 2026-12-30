import { useEffect } from 'react'
import { getState, saveProfile, useProfile } from './db'
import type { Prefs } from './types'

export const THEMES = [['vino', 'Vino'], ['rosa', 'Palo rosa'], ['cacao', 'Cacao']] as const
export const GLASS = [['no', 'Sólido', 'Superficies lisas, sin transparencias.'], ['medio', 'Vidrio', 'Ventanas, buscador, temporizador y barra del celular translúcidos.'], ['alto', 'Más vidrio', 'También las tarjetas, con más color de fondo.']] as const
export const BLOCKS = [['semana', 'Mi semana'], ['pendientes', 'Pendientes'], ['temporizador', 'Temporizador'], ['fechas', 'Cumpleaños y fechas importantes'], ['avance', 'Tu avance'], ['proximas', 'Próximas entregas y eventos'], ['accesos', 'Accesos rápidos']] as const
export type Theme = (typeof THEMES)[number][0]
export type Block = (typeof BLOCKS)[number][0]

const KEY = 'atelier:tema', GLASS_KEY = 'atelier:vidrio'
export const usePrefs = (): Prefs => useProfile()?.prefs ?? {}
export const savePrefs = (patch: Partial<Prefs>) => saveProfile({ prefs: { ...getState().profile?.prefs, ...patch } })

export function paint(theme?: string | null) {
  const t = THEMES.find(([k]) => k === theme)?.[0] ?? 'vino'
  document.documentElement.dataset.theme = t
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', { vino: '#6a1b32', rosa: '#e8c3c1', cacao: '#4b302a' }[t])
}
/** Cuánto vidrio se ve. Sin elegir, el punto medio. */
export function paintGlass(glass?: string | null) { document.documentElement.dataset.glass = GLASS.find(([k]) => k === glass)?.[0] ?? 'medio' }
/** Usa el último aspecto de este dispositivo desde el primer instante, antes de que carguen los datos. */
export const paintSaved = () => { try { paint(localStorage.getItem(KEY)); paintGlass(localStorage.getItem(GLASS_KEY)) } catch { paint(); paintGlass() } }
export function useTheme() {
  const p = useProfile(), theme = p?.prefs?.theme, glass = p?.prefs?.glass
  useEffect(() => { if (!p) return; paint(theme); paintGlass(glass); try { localStorage.setItem(KEY, theme ?? 'vino'); localStorage.setItem(GLASS_KEY, glass ?? 'medio') } catch { /* bloqueado */ } }, [!p, theme, glass])
}
