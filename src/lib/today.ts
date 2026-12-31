import { useEffect, useState } from 'react'
import { today } from './dates'

/** La fecha de hoy, que cambia sola si la página queda abierta toda la noche. */
export function useToday() {
  const [d, set] = useState(today())
  useEffect(() => { const t = setInterval(() => set(today()), 30_000); return () => clearInterval(t) }, [])
  return d
}
