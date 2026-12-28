import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { XIcon } from '@phosphor-icons/react'

interface Leaf { id: number; node: ReactNode; title: string; wide?: boolean; locked?: boolean; closing?: boolean }
let leaves: Leaf[] = []
let next = 1
const ls = new Set<() => void>()
const emit = (l: Leaf[]) => { leaves = l; ls.forEach((f) => f()) }

export function openLeaf(title: string, node: ReactNode, o: { wide?: boolean } = {}) { emit([...leaves, { id: next++, node, title, ...o }]) }
export function closeLeaf() {
  const top = leaves.findLast((l) => !l.closing)
  if (!top) return
  emit(leaves.map((l) => (l === top ? { ...l, closing: true } : l)))
  // El contenido sigue montado mientras la hoja sale.
  setTimeout(() => emit(leaves.filter((l) => l.id !== top.id)), 300)
}
export const clearLeaves = () => emit([])
/** Evita perder un formulario nuevo a medio llenar por un toque fuera de la hoja. */
export function lockLeaf(locked: boolean) {
  const top = leaves.findLast((l) => !l.closing)
  if (top && !!top.locked !== locked) emit(leaves.map((l) => (l === top ? { ...l, locked } : l)))
}

function LeafView({ leaf }: { leaf: Leaf }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!
    if (leaf.closing) return d.close()
    if (d.open) return
    d.showModal()
    const first = d.querySelector<HTMLElement>('[data-autofocus]')
    if (first && matchMedia('(pointer: fine)').matches) first.focus(); else d.focus()
    const t = document.querySelector<HTMLElement>('.toasts')
    if (t?.showPopover) { if (t.matches(':popover-open')) t.hidePopover(); t.showPopover() }
  }, [leaf.closing])
  return (
    <dialog ref={ref} className={`leaf ${leaf.wide ? 'wide' : ''}`} tabIndex={-1} aria-label={leaf.title} style={{ outline: 'none' }}
      onCancel={(e) => { if (e.target !== e.currentTarget) return; e.preventDefault(); closeLeaf() }}
      onPointerDown={(e) => { if (e.target === e.currentTarget && !leaf.locked) closeLeaf() }}>
      <div className="leaf-head"><h2>{leaf.title}</h2><button className="icon-btn" onClick={closeLeaf} aria-label="Cerrar"><XIcon size={20} /></button></div>
      {leaf.node}
    </dialog>
  )
}
export function Leaves() {
  const all = useSyncExternalStore((l) => { ls.add(l); return () => ls.delete(l) }, () => leaves)
  return <>{all.map((l) => <LeafView key={l.id} leaf={l} />)}</>
}

function Confirm({ text, action, onYes }: { text: string; action: string; onYes: () => void }) {
  return <>
    <div className="leaf-body"><p>{text}</p></div>
    <div className="leaf-foot"><button className="btn quiet" onClick={closeLeaf}>Cancelar</button><button className="btn main" style={{ background: 'var(--alert)' }} onClick={() => { closeLeaf(); onYes() }}>{action}</button></div>
  </>
}
export const confirmLeaf = (title: string, text: string, action: string, onYes: () => void) => openLeaf(title, <Confirm {...{ text, action, onYes }} />)

/** Botón que pide una razón visual de espera mientras corre una promesa. */
export function BusyButton({ run, children, className = 'btn main', disabled, type = 'button' }: { run: () => Promise<unknown>; children: ReactNode; className?: string; disabled?: boolean; type?: 'button' | 'submit' }) {
  const [busy, setBusy] = useState(false)
  return <button type={type} className={className} disabled={disabled || busy} aria-busy={busy} onClick={async () => { setBusy(true); try { await run() } finally { setBusy(false) } }}>{busy ? 'Un momento…' : children}</button>
}
