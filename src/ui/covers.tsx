import type { ReactNode } from 'react'
import type { Cover } from '../lib/types'

const PETAL = 'M0 -3C-8 -7 -9.5 -17 -4.5 -21C-2.5 -22.5 -1 -21 0 -19.5C1 -21 2.5 -22.5 4.5 -21C9.5 -17 8 -7 0 -3Z'
const Bloom = ({ x, y, s, r = 0 }: { x: number; y: number; s: number; r?: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>{[0, 72, 144, 216, 288].map((a) => <path key={a} d={PETAL} transform={`rotate(${a})`} />)}<circle r="3.4" /></g>
)
const ART: Record<Exclude<Cover, 'lisa'>, ReactNode> = {
  lazo: <>
    <path d="M12 176H79M121 176H200M12 186H78M122 186H200" />
    <path d="M97 179C84 160 62 151 53 157c-9 6-7 30 2 36 10 6 30-3 42-12zM103 179c13-19 35-28 44-22 9 6 7 30-2 36-10 6-30-3-42-12z" />
    <path d="M94 177c3-3 9-3 12 0 3 4 3 8 0 12-3 3-9 3-12 0-3-4-3-8 0-12zM96 190c-5 13-13 23-24 34l11-2 5 8c6-13 10-24 11-39zM104 190c5 13 13 23 24 34l-11-2-5 8c-6-13-10-24-11-39z" />
    <path d="M61 163c10 2 21 8 29 15M139 163c-10 2-21 8-29 15" opacity=".6" />
  </>,
  flores: <>
    <Bloom x={168} y={206} s={1.35} r={10} /><Bloom x={126} y={226} s={.85} r={40} /><Bloom x={182} y={160} s={.7} r={-14} /><Bloom x={36} y={26} s={.9} r={20} /><Bloom x={70} y={12} s={.55} />
    <path d="M150 190c-14-12-34-14-52-6M98 184c4-9 13-12 21-9-3 9-12 13-21 9zM98 184c-3 9 2 17 10 19 3-9-1-17-10-19zM52 38c12 6 26 5 38-4M90 34c-2-8-9-12-17-10 1 8 8 13 17 10z" />
  </>,
  encaje: <>
    {Array.from({ length: 10 }, (_, i) => <g key={i} transform={`translate(${22 + i * 20} 0)`}>
      <path d="M-10 184a10 11 0 0 1 20 0" /><circle cx="0" cy="184" r="3" /><path d="M-10 198l10-7 10 7-10 7z" /><circle cx="0" cy="198" r="1.3" /></g>)}
    <path d="M12 184H212M12 191H212M12 205H212" opacity=".75" />
    {Array.from({ length: 10 }, (_, i) => <path key={i} d={`M${12 + i * 20} 205a10 11 0 0 0 20 0`} />)}
  </>,
}
/** Dibujo de la portada, estampado como lámina sobre la tela. */
export const CoverArt = ({ kind }: { kind?: Cover | null }) => !kind || kind === 'lisa' || !ART[kind] ? null : (
  <svg className="cover-art" viewBox="0 0 200 245" preserveAspectRatio="xMidYMax slice" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{ART[kind]}</svg>
)
