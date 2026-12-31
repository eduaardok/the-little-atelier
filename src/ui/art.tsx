import type { CSSProperties } from 'react'
import { STUDY } from '../lib/app'

/** Lazo de satén. */
export function Bow({ size = 48, style }: { size?: number; style?: CSSProperties }) {
  return (
    <svg className="bow" width={size} height={size * 0.72} viewBox="0 0 120 86" fill="none" aria-hidden style={style}>
      <g className="bow-tails">
        <path d="M57 38C50 52 40 64 26 79l13-3 7 8c8-14 13-28 15-43z" fill="#8e2f48" />
        <path d="M63 38c7 14 17 26 31 41l-13-3-7 8c-8-14-13-28-15-43z" fill="#7a2340" />
      </g>
      <g className="bow-l">
        <path d="M59 34C46 14 24 2 12 7 1 12 3 40 13 48c11 7 33 0 46-10z" fill="#a8465e" />
        <path d="M59 35C46 28 30 21 17 22c-3 7-2 15 1 20 13-1 28-3 41-7z" fill="#6a1b32" />
        <path d="M14 9c14 2 30 11 41 23" stroke="#d58f9b" strokeWidth="1.6" strokeLinecap="round" opacity=".7" />
      </g>
      <g className="bow-r">
        <path d="M61 34C74 14 96 2 108 7c11 5 9 33-1 41-11 7-33 0-46-10z" fill="#9b3b54" />
        <path d="M61 35c13-7 29-14 42-13 3 7 2 15-1 20-13-1-28-3-41-7z" fill="#5d152b" />
        <path d="M106 9c-14 2-30 11-41 23" stroke="#d58f9b" strokeWidth="1.6" strokeLinecap="round" opacity=".6" />
      </g>
      <path d="M53 28c4-3 10-3 14 0 3 5 3 11 0 16-4 3-10 3-14 0-3-5-3-11 0-16z" fill="#b2536a" />
      <path d="M56 30c-1 4-1 8 0 12M61 29c1 4 1 9 0 13" stroke="#7a2340" strokeWidth="1.3" strokeLinecap="round" opacity=".7" />
    </svg>
  )
}

const PETAL = 'M0 -3C-8 -7 -9.5 -17 -4.5 -21C-2.5 -22.5 -1 -21 0 -19.5C1 -21 2.5 -22.5 4.5 -21C9.5 -17 8 -7 0 -3Z'
/** Flor de cinco pétalos: `bloom` (0–1) dice cuánto floreció. */
/** En The Study, lo mismo con barras que suben. */
function Bars({ bloom, size = 28, faint }: { bloom: number | null; size?: number; faint?: boolean }) {
  const n = bloom ? Math.max(1, Math.round(bloom * 5)) : 0
  return <svg className="level" width={size} height={size * .86} viewBox="0 0 40 34" aria-hidden style={{ opacity: faint ? .35 : 1 }}>{[0, 1, 2, 3, 4].map((i) => <rect key={i} data-on={i < n || undefined} x={1 + i * 8} y={24 - i * 5} width="5" height={9 + i * 5} rx="1.5" />)}</svg>
}
export const Flower = STUDY ? Bars : Blossom
function Blossom({ bloom, size = 28, faint }: { bloom: number | null; size?: number; faint?: boolean }) {
  const open = bloom == null ? 0 : bloom > 0 ? Math.max(1, Math.round(bloom * 5)) : 0
  return (
    <svg className="flower" data-full={bloom === 1 || undefined} width={size} height={size} viewBox="-25 -25 50 50" aria-hidden style={{ opacity: faint ? 0.35 : 1 }}>
      {[0, 1, 2, 3, 4].map((i) => (
        <g key={i} transform={`rotate(${i * 72})`}>
          <path d={PETAL} fill="none" stroke="#dcbdb6" strokeWidth="1.4" />
          <path className="petal" data-on={i < open || undefined} d={PETAL} fill={bloom === 1 ? '#8e2f48' : '#cf8f95'} />
        </g>
      ))}
      <circle r="4.4" fill={open ? '#e9c48a' : '#fffdfa'} stroke={open ? '#c9974f' : '#dcbdb6'} strokeWidth="1.2" />
    </svg>
  )
}

/** Ramita dibujada a línea para los espacios vacíos. */
export function Sprig({ size = 86 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" fill="none" stroke="#b98984" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M50 96C50 76 47 60 52 40" />
      <path d="M50 82c-10 1-19-4-24-14 11-2 20 3 24 14zM50 70c9-1 17-7 20-17-10 0-18 6-20 17z" />
      <g fill="#fbeeeb">
        <path d="M52 40c-9 3-19-1-22-10 6-5 16-3 22 10z" /><path d="M52 40c-9-5-13-16-8-24 8 2 12 12 8 24z" />
        <path d="M52 40c-1-11 6-20 16-21 3 8-3 18-16 21z" /><path d="M52 40c7-8 18-9 24-2-4 8-15 10-24 2z" />
        <path d="M52 40c6 4 7 13 1 18-7-3-8-13-1-18z" />
      </g>
      <circle cx="52" cy="39" r="4" fill="#e9c48a" stroke="#c9974f" />
    </svg>
  )
}
export const Wordmark = ({ light }: { light?: boolean }) => (
  <span className={`wordmark ${light ? 'light' : ''}`}><small>The Little</small><b>Atelier</b></span>
)
