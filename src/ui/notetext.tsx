import { useEffect, useImperativeHandle, useLayoutEffect, useRef, type Ref } from 'react'
import type { ImageBlock, Mark, NoteBlock, TextBlock } from '../lib/types'
import { images, isImage, isPen, paint, sameDoc, tidy, type Pen, type Spot } from '../lib/notedoc'
import { signed } from '../lib/media'

const ROW = 32
export interface TextApi {
  /** Lo que está seleccionado, si hay algo. */
  selection: () => [Spot, Spot] | null
  /** Convierte la línea del cursor en subtítulo o viñeta, o la devuelve a texto normal. */
  kind: (k: 'h' | 'l') => void
  /** Bloque donde estuvo el cursor por última vez. */
  at: () => number | null
}
interface Props {
  doc: NoteBlock[]; pen: Pen | 'no' | null; picked: string | null; font: string; api: Ref<TextApi>
  onType: (doc: NoteBlock[]) => void; onPaint: (doc: NoteBlock[]) => void; onPick: (id: string | null) => void; onWidth: (id: string, w: number) => void; onFiles: (f: File[]) => void
}

// ───── De bloques a página y de página a bloques. El texto entra siempre como texto, nunca como HTML ─────
function paragraph(b: TextBlock) {
  const p = document.createElement('p'); let at = 0
  if (b.k) p.dataset.k = b.k
  for (const [s, e, c] of tidy(b.x, b.m ?? [])) {
    if (!isPen(c) || s < at) continue
    if (s > at) p.append(b.x.slice(at, s))
    const m = document.createElement('mark'); m.dataset.m = c; m.append(b.x.slice(s, e)); p.append(m); at = e
  }
  if (at < b.x.length) p.append(b.x.slice(at)); else if (!b.x) p.append(document.createElement('br'))
  return p
}
function read(root: HTMLElement, pics: Map<string, ImageBlock>): NoteBlock[] {
  const out: NoteBlock[] = []; let cur: TextBlock | null = null, marks: Mark[] = []
  const open = (k?: string) => { cur = { t: 'p', x: '', ...(k === 'h' || k === 'l' ? { k } : {}) }; marks = [] }
  const close = () => { if (!cur) return; const m = tidy(cur.x, marks); out.push(m.length ? { ...cur, m } : cur); cur = null }
  const walk = (n: Node, color: string | null) => {
    if (n instanceof Text) { if (!cur) open(); const x = n.data.replace(/\u00a0/g, ' ').replace(/\n/g, ' '), s = cur!.x.length; cur!.x += x; if (color && x) marks.push([s, s + x.length, color]) }
    else if (n instanceof HTMLBRElement) { if (!cur) open(); if (n.nextSibling) { const k = cur!.k; close(); open(k) } }
    else if (n instanceof HTMLElement) {
      if (n.dataset.id) { close(); const b = pics.get(n.dataset.id); if (b) out.push(b); return }
      const block = /^(P|DIV|LI|H\d)$/.test(n.tagName)
      if (block) { close(); open(n.dataset.k) }
      n.childNodes.forEach((c) => walk(c, n.tagName === 'MARK' && isPen(n.dataset.m) ? n.dataset.m : color))
      if (block) close()
    }
  }
  root.childNodes.forEach((n) => walk(n, null)); close()
  return out.length ? out : [{ t: 'p', x: '' }]
}
const blockOf = (root: HTMLElement, n: Node | null) => { while (n && n.parentNode !== root) n = n.parentNode; return n instanceof HTMLElement ? n : null }
/** Las imágenes ocupan renglones enteros: el texto siempre cae sobre la línea. */
const fit = (root: HTMLElement) => root.querySelectorAll('figure').forEach((f) => { f.style.marginBottom = `${Math.ceil((f.offsetHeight + 14) / ROW) * ROW - f.offsetHeight}px` })

interface Word { b: number; s: number; e: number; r: DOMRect }
function words(root: HTMLElement): Word[] {
  const out: Word[] = [], range = document.createRange()
  Array.from(root.children).forEach((el, b) => {
    if (el.tagName !== 'P') return
    const parts: [Text, number][] = [], w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let len = 0
    while (w.nextNode()) { parts.push([w.currentNode as Text, len]); len += (w.currentNode as Text).data.length }
    const place = (i: number, end: boolean): [Text, number] => { const p = parts.findLast(([, at]) => (end ? at < i : at <= i))!; return [p[0], i - p[1]] }
    for (const m of (el.textContent ?? '').matchAll(/\S+/g)) { const s = m.index, e = s + m[0].length; range.setStart(...place(s, false)); range.setEnd(...place(e, true)); for (const r of range.getClientRects()) if (r.width) out.push({ b, s, e, r }) }
  })
  return out
}
function near(all: Word[], x: number, y: number) {
  let hit = -1, best = 160
  all.forEach(({ r }, i) => { const d = Math.max(r.top - y, 0, y - r.bottom) * 6 + Math.max(r.left - x, 0, x - r.right); if (d < best) { best = d; hit = i } })
  return hit
}

export function NoteText(props: Props) {
  const { doc, pen, picked, font, api } = props
  const root = useRef<HTMLDivElement>(null), ghost = useRef<HTMLDivElement>(null), live = useRef(props); live.current = props
  const shown = useRef<NoteBlock[] | null>(null), figs = useRef(new Map<string, HTMLElement>()), pics = useRef(new Map<string, ImageBlock>()), last = useRef<number | null>(null), head = useRef<HTMLElement | null>(null)

  const figure = (b: ImageBlock) => {
    let f = figs.current.get(b.id)
    if (!f) {
      f = document.createElement('figure'); f.contentEditable = 'false'; f.dataset.id = b.id; f.tabIndex = 0; f.setAttribute('role', 'button'); f.setAttribute('aria-label', 'Imagen de la nota. Abre sus opciones')
      const img = new Image(); img.alt = ''; img.draggable = false; f.append(img, Object.assign(document.createElement('span'), { className: 'nb-grip' }))
      void signed(b.path).then((u) => { if (u) img.src = u; else f!.dataset.off = '' })
      figs.current.set(b.id, f)
    }
    Object.assign(f.dataset, { side: b.side, frame: b.frame }); f.style.setProperty('--w', `${b.w}%`); (f.firstChild as HTMLElement).style.aspectRatio = b.frame === 'redonda' ? '1' : String(1 / b.ratio)
    return f
  }
  const empty = () => { const r = root.current!; r.toggleAttribute('data-empty', r.children.length < 2 && !r.textContent && !r.querySelector('figure')) }
  const draw = (d: NoteBlock[]) => {
    const nodes = d.map((b) => (isImage(b) ? figure(b) : paragraph(b)))
    // Después de una imagen final siempre queda una línea para seguir escribiendo.
    if (isImage(d.at(-1)!)) nodes.push(paragraph({ t: 'p', x: '' }))
    root.current!.replaceChildren(...nodes); fit(root.current!); empty()
  }
  // Solo vuelve a dibujar cuando el cambio no salió de lo que se está escribiendo.
  useLayoutEffect(() => {
    pics.current = new Map([...pics.current, ...images(doc).map((b) => [b.id, b] as const)])
    if (!shown.current || !sameDoc(shown.current, doc)) draw(doc)
    shown.current = doc
  }, [doc]) // eslint-disable-line
  useLayoutEffect(() => { figs.current.forEach((f, id) => f.toggleAttribute('data-on', id === picked)) }, [picked, doc])
  useEffect(() => {
    try { document.execCommand('defaultParagraphSeparator', false, 'p') } catch { /* ya usa párrafos */ }
    let w = 0; const o = new ResizeObserver(([e]) => { if (e.contentRect.width !== w) { w = e.contentRect.width; if (root.current) fit(root.current) } }); o.observe(root.current!)
    const track = () => { const s = getSelection(), b = root.current && s?.rangeCount && root.current.contains(s.anchorNode) ? blockOf(root.current, s.anchorNode) : null; if (b) last.current = Array.from(root.current!.children).indexOf(b) }
    document.addEventListener('selectionchange', track)
    return () => { o.disconnect(); document.removeEventListener('selectionchange', track) }
  }, [])

  const typed = () => {
    const r = root.current!
    if (head.current) { const next = blockOf(r, getSelection()?.anchorNode ?? null); if (next && next !== head.current && !next.textContent) delete next.dataset.k; head.current = null }
    const d = read(r, pics.current)
    // Al pegar varias líneas o borrar todo, el navegador deja la página a su manera: se rehace y el cursor vuelve a su lugar.
    if (r.childNodes.length !== d.length || Array.from(r.childNodes).some((n) => !/^(P|FIGURE)$/.test(n.nodeName))) {
      const s = getSelection(); let to: Spot | null = null
      if (s?.rangeCount && r.contains(s.focusNode)) { const x = document.createRange(), box = document.createElement('div'); x.setStart(r, 0); x.setEnd(s.focusNode!, s.focusOffset); box.append(x.cloneContents()); const before = read(box, pics.current), end = before.at(-1)!; to = [before.length - 1, isImage(end) ? 0 : end.x.length] }
      draw(d)
      if (s && to) { const p = r.children[Math.min(to[0], r.children.length - 1)], w = document.createTreeWalker(p, NodeFilter.SHOW_TEXT); let left = to[1], n = w.nextNode() as Text | null; while (n && left > n.data.length) { left -= n.data.length; n = w.nextNode() as Text | null } if (n) s.collapse(n, left); else s.collapse(p, 0) }
    }
    shown.current = d; empty(); live.current.onType(d)
  }
  const spot = (n: Node, o: number): Spot | null => { const r = root.current!, b = blockOf(r, n); if (!b) return null; const x = document.createRange(); x.setStart(b, 0); x.setEnd(n, o); return [Array.from(r.children).indexOf(b), b.tagName === 'P' ? x.toString().length : 0] }
  useImperativeHandle(api, () => ({
    selection: () => { const s = getSelection(); if (!s?.rangeCount || s.isCollapsed || !root.current!.contains(s.anchorNode) || !root.current!.contains(s.focusNode)) return null; const a = spot(s.anchorNode!, s.anchorOffset), z = spot(s.focusNode!, s.focusOffset); return a && z ? [a, z] : null },
    kind: (k) => { const r = root.current!, el = r.children[last.current ?? r.children.length - 1]; if (!(el instanceof HTMLElement) || el.tagName !== 'P') return; if (el.dataset.k === k) delete el.dataset.k; else el.dataset.k = k; typed() },
    at: () => last.current,
  }))

  // Se escucha el aviso del navegador y no la tecla: los teclados de celular no siempre dicen cuál se tocó.
  useEffect(() => {
    const r = root.current!
    const before = (e: InputEvent) => {
      if (e.inputType.startsWith('format')) return e.preventDefault()
      if (e.inputType !== 'insertParagraph') return
      // Enter en una viñeta vacía termina la lista; después de un subtítulo sigue texto normal.
      const s = getSelection(), b = s && blockOf(r, s.anchorNode)
      if (b?.dataset.k && !b.textContent) { e.preventDefault(); delete b.dataset.k; typed() }
      else head.current = b?.dataset.k === 'h' ? b : null
    }
    r.addEventListener('beforeinput', before)
    return () => r.removeEventListener('beforeinput', before)
  }, []) // eslint-disable-line

  // Mover la esquina de una imagen, o pasar el dedo sobre las palabras con el resaltador.
  useEffect(() => {
    const r = root.current!; let all: Word[] = [], from = -1, to = -1
    const show = () => {
      const o = r.getBoundingClientRect(), [i, j] = from < to ? [from, to] : [to, from], rows: { t: number; l: number; r: number; h: number }[] = []
      for (const { r: b } of from < 0 ? [] : all.slice(i, j + 1)) { const l = rows.at(-1); if (l && Math.abs(l.t - b.top) < 8) l.r = b.right; else rows.push({ t: b.top, l: b.left, r: b.right, h: b.height }) }
      ghost.current!.replaceChildren(...rows.map((l) => { const x = document.createElement('i'); x.dataset.m = live.current.pen ?? ''; Object.assign(x.style, { left: `${l.l - o.left - 3}px`, top: `${l.t - o.top}px`, width: `${l.r - l.l + 6}px`, height: `${l.h}px` }); return x }))
    }
    const down = (e: PointerEvent) => {
      const g = (e.target as HTMLElement).closest('.nb-grip')
      if (live.current.pen) {
        if (e.button) return
        if (e.pointerType === 'mouse') e.preventDefault()
        all = words(r); from = to = near(all, e.clientX, e.clientY)
        if (from >= 0) { try { r.setPointerCapture(e.pointerId) } catch { /* el puntero ya no está */ } show() }
      } else if (g) {
        e.preventDefault(); const f = g.parentElement!, id = f.dataset.id!, x0 = e.clientX, w0 = f.offsetWidth, k = f.dataset.side === 'c' ? 2 : f.dataset.side === 'r' ? -1 : 1; let w = pics.current.get(id)!.w
        const drag = (v: PointerEvent) => { w = Math.round(Math.max(20, Math.min(100, ((w0 + (v.clientX - x0) * k) / r.clientWidth) * 100))); f.style.setProperty('--w', `${w}%`); fit(r) }
        const stop = () => { removeEventListener('pointermove', drag); removeEventListener('pointerup', stop); removeEventListener('pointercancel', stop); live.current.onWidth(id, w) }
        addEventListener('pointermove', drag); addEventListener('pointerup', stop); addEventListener('pointercancel', stop)
      }
    }
    const move = (e: PointerEvent) => { if (from < 0) return; const i = near(all, e.clientX, e.clientY); if (i >= 0 && i !== to) { to = i; show() } }
    const end = (ok: boolean) => {
      if (from < 0) return
      const [a, z] = from < to ? [all[from], all[to]] : [all[to], all[from]], p = live.current.pen
      from = -1; show(); if (ok && p) live.current.onPaint(paint(shown.current!, [a.b, a.s], [z.b, z.e], p === 'no' ? null : p))
    }
    const up = () => end(true), cancel = () => end(false)
    r.addEventListener('pointerdown', down); r.addEventListener('pointermove', move); r.addEventListener('pointerup', up); r.addEventListener('pointercancel', cancel)
    return () => { r.removeEventListener('pointerdown', down); r.removeEventListener('pointermove', move); r.removeEventListener('pointerup', up); r.removeEventListener('pointercancel', cancel) }
  }, [])

  // Al empezar a resaltar, la página se vuelve a dibujar tal como está guardada para que cada palabra tenga su lugar exacto.
  useLayoutEffect(() => { if (pen) draw(doc) }, [!pen]) // eslint-disable-line

  return <div className="nb-textbox"><div ref={root} className="nb-text" data-bf={font} data-pen={pen ?? undefined} contentEditable={!pen} suppressContentEditableWarning role="textbox" aria-multiline aria-label="Contenido" data-hint="Escribe aquí…"
    onInput={typed}
    onKeyDown={(e) => {
      const f = (e.target as HTMLElement).closest('figure')
      if (f && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); live.current.onPick(f.dataset.id!) }
    }}
    onPaste={(e) => { e.preventDefault(); e.stopPropagation(); const f = Array.from(e.clipboardData.files).filter((x) => x.type.startsWith('image/')); if (f.length) return props.onFiles(f); document.execCommand('insertText', false, e.clipboardData.getData('text/plain').replace(/\r/g, '')) }}
    onClick={(e) => { if (!pen) props.onPick((e.target as HTMLElement).closest('figure')?.dataset.id ?? null) }} />
    <div ref={ghost} className="nb-ghost" aria-hidden /></div>
}
