import { useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { BookBookmarkIcon, FileIcon, FrameCornersIcon, PencilLineIcon, SquaresFourIcon, TextAaIcon, type Icon } from '@phosphor-icons/react'
import { savePrefs, usePrefs } from '../lib/prefs'
import type { ImageBlock, NoteLook } from '../lib/types'
import { BODY_FONTS, DENS, DOODLES, EDGES, FS, HEADS, HUES, lookOf, lookVars, MINIS, PAPERS, sameLook, SETS, SIZE, TALL, TINTS, TITLE_FONTS } from '../lib/notelook'

const TABS: [string, string, Icon][] = [['listos', 'Listos', SquaresFourIcon], ['hoja', 'Hoja', FileIcon], ['dibujos', 'Dibujos', PencilLineIcon], ['borde', 'Borde', FrameCornersIcon], ['titulo', 'Título', BookBookmarkIcon], ['letra', 'Letra', TextAaIcon]]
const MAX = 12
let tab = 'listos'

export const Edge = ({ kind }: { kind: string }) => kind === 'no' ? null : <span className="nb-edge" data-e={kind} aria-hidden />
/** Muestra en pequeño de una hoja con ese diseño. */
const Sample = ({ look, show, children }: { look: NoteLook; show: 'todo' | 'dibujo' | 'borde' | 'cabeza' | 'nada'; children?: ReactNode }) =>
  <span className="nb-sw" style={lookVars(look)} aria-hidden>{show === 'todo' && <span className="nb-paper" data-paper={look.paper} />}{(show === 'todo' || show === 'dibujo') && <span className="nb-doodles" />}{(show === 'todo' || show === 'cabeza') && look.head !== 'no' && <span className="nb-head" data-full={show === 'cabeza' || undefined} />}{(show === 'todo' || show === 'borde') && <Edge kind={look.edge} />}{children}</span>

const Group = ({ title, note, children }: { title: string; note?: string; children: ReactNode }) => <section><h3>{title}</h3>{note && <p className="muted small">{note}</p>}{children}</section>
const Option = ({ on, label, onClick, children }: { on: boolean; label: string; onClick: () => void; children: ReactNode }) => <button type="button" className="nb-opt" aria-pressed={on} onClick={onClick}>{children}<span>{label}</span></button>
const Chips = ({ title, value, options, onPick }: { title: string; value: string; options: [string, string][]; onPick: (k: string) => void }) =>
  <Group title={title}><div className="nb-chips" role="group" aria-label={title}>{options.map(([k, t]) => <button type="button" key={k} aria-pressed={k === value} onClick={() => onPick(k)}>{t}</button>)}</div></Group>
const names = (o: Record<string, [string, ...unknown[]]>) => Object.entries(o).map(([k, v]) => [k, v[0]] as [string, string])

function Panel({ title, tabs, onClose, children }: { title: string; tabs?: ReactNode; onClose: () => void; children: ReactNode }) {
  return <aside className="panel nb-panel" aria-label={title}><div className="nb-panel-top"><div className="row between"><h2>{title}</h2><button type="button" className="btn quiet tight" onClick={onClose}>Listo</button></div>{tabs}</div>{children}</aside>
}

export function Decorate({ look, onLook, onClose }: { look: NoteLook; onLook: (l: NoteLook) => void; onClose: () => void }) {
  const [at, setAt] = useState(tab), mine = usePrefs().looks ?? [], [name, setName] = useState(''), box = useRef<HTMLDivElement>(null)
  const go = (k: string) => { tab = k; setAt(k); box.current?.closest('.nb-panel')?.scrollTo(0, 0) }
  const put = (p: Partial<NoteLook>) => onLook({ ...look, ...p })
  const grid = (title: string, key: keyof NoteLook, list: [string, string][], draw: (k: string) => ReactNode, note?: string) =>
    <Group title={title} note={note}><div className="nb-opts" role="group" aria-label={title}>{list.map(([k, t]) => <Option key={k} on={look[key] === k} label={t} onClick={() => put({ [key]: k })}>{draw(k)}</Option>)}</div></Group>
  const own = mine.findIndex((m) => sameLook(lookOf(m.look), look))
  const keep = () => { const n = name.trim(); if (!n || mine.length >= MAX) return; savePrefs({ looks: [...mine, { name: n, look }] }); setName('') }
  return <Panel title="Decorar" onClose={onClose} tabs={<div className="nb-tabs" role="tablist" aria-label="Qué quieres cambiar" ref={box}
    onKeyDown={(e) => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return; const i = (TABS.findIndex(([k]) => k === at) + d + TABS.length) % TABS.length; go(TABS[i][0]); (e.currentTarget.children[i] as HTMLElement).focus() }}>
    {TABS.map(([k, t, I]) => <button type="button" role="tab" key={k} aria-selected={k === at} tabIndex={k === at ? 0 : -1} onClick={() => go(k)}><I size={21} />{t}</button>)}</div>}>
    {at === 'listos' && <>
      <Group title="Conjuntos listos" note="Cambian todo el diseño de una vez. Tu texto no se toca."><div className="nb-opts">{Object.entries(SETS).map(([k, l]) => <Option key={k} on={sameLook(l, look)} label={k} onClick={() => onLook({ ...l })}><Sample look={l} show="todo" /></Option>)}</div></Group>
      <Group title="Mis conjuntos" note={mine.length ? undefined : 'Guarda el diseño de esta nota para usarlo en otras.'}>
        {mine.length > 0 && <div className="nb-opts">{mine.map((m, i) => { const l = lookOf(m.look); return <Option key={i} on={i === own} label={m.name} onClick={() => onLook(l)}><Sample look={l} show="todo" /></Option> })}</div>}
        {own >= 0 ? <button type="button" className="btn danger tight" onClick={() => savePrefs({ looks: mine.filter((_, i) => i !== own) })}>Quitar «{mine[own].name}» de mis conjuntos</button>
          : mine.length >= MAX ? <p className="muted small">Ya tienes {MAX}. Quita uno para guardar otro.</p>
          : <form className="nb-keep" onSubmit={(e) => { e.preventDefault(); keep() }}><input className="input" aria-label="Nombre del diseño" placeholder="Nombre del diseño" maxLength={18} value={name} onChange={(e) => setName(e.target.value)} /><button className="btn" disabled={!name.trim()}>Guardar</button></form>}
      </Group></>}
    {at === 'hoja' && <>
      {grid('Color de la hoja', 'tint', names(TINTS), (k) => <i className="nb-dot" style={{ background: TINTS[k][1], '--ring': TINTS[k][3] } as CSSProperties} />)}
      {grid('Color de los adornos', 'acc', [['igual', 'Igual que la hoja'], ...Object.entries(HUES)], (k) => { const c = TINTS[k === 'igual' ? look.tint : k]; return <i className="nb-dot" style={{ background: c[5], '--ring': c[4] } as CSSProperties} /> }, 'Pinta juntos los dibujos, el borde y el encabezado para que combinen.')}
      {grid('Papel', 'paper', Object.entries(PAPERS), (k) => <Sample look={look} show="nada"><span className="nb-paper" data-paper={k} /></Sample>)}</>}
    {at === 'dibujos' && <>
      {grid('Dibujos de fondo', 'dood', names(DOODLES as Record<string, [string]>), (k) => <Sample look={{ ...look, dood: k, size: 'medio' }} show="dibujo" />)}
      {look.dood !== 'no' && <><Chips title="Tamaño" value={look.size} options={names(SIZE)} onPick={(size) => put({ size })} /><Chips title="Intensidad" value={look.dens} options={names(DENS)} onPick={(dens) => put({ dens })} /></>}</>}
    {at === 'borde' && grid('Borde de la hoja', 'edge', Object.entries(EDGES), (k) => <Sample look={{ ...look, edge: k }} show="borde" />)}
    {at === 'titulo' && <>
      {grid('Encabezado', 'head', [['no', 'Ninguno'], ...names(HEADS)], (k) => <Sample look={{ ...look, head: k }} show="cabeza" />)}
      {look.head !== 'no' && <Chips title="Alto del encabezado" value={look.tall} options={names(TALL)} onPick={(tall) => put({ tall })} />}
      {grid('Dibujo junto al título', 'mini', Object.entries(MINIS), (k) => <Sample look={{ ...look, mini: k }} show="nada"><span className="nb-mini" /></Sample>)}</>}
    {at === 'letra' && <>
      {grid('Letra del título', 'tf', Object.entries(TITLE_FONTS), (k) => <span className="nb-sw nb-aa" style={lookVars(look)} data-tf={k} aria-hidden>Aa</span>)}
      {grid('Letra del texto', 'bf', Object.entries(BODY_FONTS), (k) => <span className="nb-sw nb-aa" style={lookVars(look)} data-bf={k} aria-hidden>Aa</span>)}
      <Chips title="Tamaño del texto" value={look.fs} options={names(FS)} onPick={(fs) => put({ fs })} /></>}
  </Panel>
}

const WIDTHS: [string, string][] = [['30', 'Chica'], ['50', 'Mediana'], ['75', 'Grande'], ['100', 'Todo el ancho']]
export function ImagePanel({ pic, onPic, onMove, onDelete, onClose }: { pic: ImageBlock; onPic: (p: Partial<ImageBlock>) => void; onMove: (by: -1 | 1) => void; onDelete: () => void; onClose: () => void }) {
  return <Panel title="Imagen" onClose={onClose}>
    <Chips title="Tamaño" value={String(pic.w)} options={WIDTHS} onPick={(w) => onPic({ w: Number(w) })} />
    <Chips title="Lugar" value={pic.side} options={[['l', 'Izquierda'], ['c', 'Centro'], ['r', 'Derecha']]} onPick={(s) => onPic({ side: s as ImageBlock['side'] })} />
    <Group title="Mover en la nota"><div className="nb-chips"><button type="button" onClick={() => onMove(-1)}>Subir</button><button type="button" onClick={() => onMove(1)}>Bajar</button></div></Group>
    <Chips title="Marco" value={pic.frame} options={[['sencilla', 'Sencillo'], ['cinta', 'Con cinta'], ['polaroid', 'Polaroid'], ['redonda', 'Redondo']]} onPick={(f) => onPic({ frame: f as ImageBlock['frame'] })} />
    <p className="muted small">También puedes arrastrar el punto de la esquina para cambiar el tamaño.</p>
    <button type="button" className="btn danger" style={{ justifySelf: 'start' }} onClick={onDelete}>Quitar imagen</button>
  </Panel>
}
