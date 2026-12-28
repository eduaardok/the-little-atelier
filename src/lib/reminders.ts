import { useEffect } from 'react'
import { toast } from 'sonner'
import { getState } from './db'
import { reminders } from './agenda'
import { addDays, today } from './dates'

const KEY = 'atelier:avisados'
export async function notify(title: string, body: string) {
  toast(title, { description: body, duration: 12_000 })
  if (!('Notification' in window) || Notification.permission !== 'granted') return
  const reg = await navigator.serviceWorker?.getRegistration()
  // En Android solo funciona a través del service worker.
  if (reg) await reg.showNotification(title, { body, icon: 'icon-192.png' }).catch(() => {}); else try { new Notification(title, { body, icon: 'icon-192.png' }) } catch { /* no disponible */ }
}
/** Revisa cada 20 s si toca avisar algo, mientras la página está abierta. */
export function useReminders() {
  useEffect(() => {
    const tick = () => {
      const { data, profile, phase } = getState()
      if (phase !== 'listo') return
      const now = Date.now()
      let sent: Record<string, number> = {}
      try { sent = JSON.parse(localStorage.getItem(KEY) ?? '{}') } catch { /* vacío */ }
      // Desde ayer, para no perder avisos de cosas que empezaron antes de medianoche.
      const due = reminders(data, profile, addDays(today(), -1)).filter((r) => r.when <= now && now < r.until && !sent[r.key])
      if (!due.length) return
      due.forEach((r) => { sent[r.key] = now; void notify(r.title, r.body) })
      localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(Object.entries(sent).filter(([, t]) => now - t < 30 * 864e5))))
    }
    const first = setTimeout(tick, 2500), t = setInterval(tick, 20_000)
    return () => { clearTimeout(first); clearInterval(t) }
  }, [])
}
