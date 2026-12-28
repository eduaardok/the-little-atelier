import { useState } from 'react'
import { PlusIcon } from '@phosphor-icons/react'
import { add } from '../lib/db'
import type { Task } from '../lib/types'
/** Escribir y Enter: la forma más rápida de anotar una tarea. */
export function QuickTask({ base = {}, placeholder = 'Añadir una tarea' }: { base?: Partial<Task>; placeholder?: string }) {
  const [t, setT] = useState('')
  return <form className="quick" onSubmit={(e) => { e.preventDefault(); if (!t.trim()) return; add('tasks', { ...base, title: t.trim() }); setT('') }}>
    <PlusIcon size={18} /><input aria-label={placeholder} placeholder={placeholder} maxLength={200} value={t} onChange={(e) => setT(e.target.value)} />{t.trim() && <button className="btn tight main">Añadir</button>}
  </form>
}
