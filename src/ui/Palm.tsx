/** The lines of one date palm, standing at (60, 128). */
function shape(stage: number, weak = 0, seed = 0) {
  const trunk = 16 + stage * 9, top = 128 - trunk, n = 6 + Math.min(Math.round(stage), 5), len = 21 + stage * 3.2
  const lean = ((seed % 5) - 2) * 1.1, cx = 60 + lean * (trunk / 24)
  const fronds = Array.from({ length: n }, (_, i) => {
    const a = Math.PI * (1.06 - (1.12 * i) / (n - 1)), dx = Math.cos(a) * len, up = Math.sin(a) * len * (0.85 - weak * 0.55)
    const ex = cx + dx * (1.05 - weak * 0.25), ey = top - up + 7 + weak * 17 + Math.abs(Math.cos(a)) * 9
    const mx = cx + dx * 0.5, my = top - up - 7 + weak * 7, w = 3.1 + stage * 0.25
    return `M${cx} ${top}Q${mx} ${my - w} ${ex} ${ey}Q${mx} ${my + w * 1.7} ${cx} ${top}Z`
  })
  return { cx, top, fronds, trunk: `M57.4 129Q${59 + lean * 0.4} ${128 - trunk / 2} ${cx - 1.9} ${top}L${cx + 1.9} ${top}Q${62 + lean * 0.4} ${128 - trunk / 2} 63.4 129Z` }
}
/** A date palm. Taller with each successful review; droops only when the last recital was weak. `ghost` is a place not planted yet. */
export function Palm({ stage, health, seed = 0, room = stage, ghost }: { stage: number; health: number | null; seed?: number; room?: number; ghost?: boolean }) {
  const weak = Math.max(0, Math.min(1, (0.95 - (health ?? 1)) / 0.5)), { cx, top, fronds, trunk } = shape(stage, weak, seed)
  // Trees in one grove share a scale, so `room` is the tallest stage beside this one.
  const vt = Math.max(0, 128 - (16 + room * 9) - (30 + room * 3)), vw = Math.max(76, Math.min(120, 76 + room * 11))
  return (
    <svg viewBox={`${60 - vw / 2} ${vt} ${vw} ${134 - vt}`} class={`palm${ghost ? ' ghost' : ''}`} aria-hidden="true">
      <ellipse cx="60" cy="129" rx={13 + stage * 1.6} ry="3.2" class="palm-soil" />
      <path d={trunk} class="palm-trunk" />
      {stage >= 4 && [-1, 1].map((d) => <path key={d} d={`M${cx} ${top}q${d * 6} 3 ${d * 7} 13`} class="palm-dates" />)}
      <g class="palm-fronds" style={{ '--weak': weak }}>{fronds.map((d, i) => <path key={i} d={d} />)}</g>
    </svg>
  )
}

const ONE = shape(4)
/** The palm that every grove picture draws many times. Put it once on the page. */
export const GroveDefs = () => <svg width="0" height="0" class="defs" aria-hidden="true"><symbol id="palm" viewBox="0 0 120 134" overflow="visible"><path d={ONE.trunk} class="t" /><path d={ONE.fronds.join('')} class="f" /></symbol></svg>
const ROWS = [{ share: 0.4, y: 60, k: 0.3 }, { share: 0.34, y: 80, k: 0.39 }, { share: 0.26, y: 106, k: 0.5 }]
/** A juz as a grove: one palm for each palm in it. The first ones to learn stand in front, and planted ones are green. */
export function Grove({ palms, seed }: { palms: (number | null)[]; seed: number }) {
  const n = palms.length, counts = [Math.round(n * ROWS[0].share), Math.round(n * ROWS[1].share)], rows = [counts[0], counts[1], n - counts[0] - counts[1]]
  let taken = n
  return (
    <svg viewBox="0 0 200 116" class="grove-art" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <path d="M0 58Q50 40 104 54T200 46V116H0Z" class="d1" /><path d="M0 78Q64 62 122 76T200 70V116H0Z" class="d2" /><path d="M0 102Q70 88 134 100T200 96V116H0Z" class="d3" />
      {ROWS.map((r, i) => {
        const m = rows[i], from = (taken -= m), gap = 188 / m
        return <g key={i}>{Array.from({ length: m }, (_, j) => {
          const s = palms[from + j], wob = ((seed * 7 + j * 13 + i * 5) % 9) / 9 - 0.5, k = r.k * (s === null ? 0.74 : 0.78 + s * 0.045), x = 194 - gap * (j + 0.5) + wob * gap * 0.4, y = r.y + wob * 5
          return <use key={j} href="#palm" class={s === null ? 'off' : 'on'} width={120 * k} height={134 * k} x={x - 60 * k} y={y - 129 * k} />
        })}</g>
      })}
    </svg>
  )
}
