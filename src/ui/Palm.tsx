/** A date palm. Taller with each successful review; droops only when the last recital was weak. */
export function Palm({ stage, health, seed = 0, room = stage }: { stage: number; health: number | null; seed?: number; room?: number }) {
  const h = health ?? 1, trunk = 16 + stage * 9, top = 128 - trunk, n = 6 + Math.min(stage, 5), len = 21 + stage * 3.2
  const weak = Math.max(0, Math.min(1, (0.95 - h) / 0.5))
  const lean = ((seed % 5) - 2) * 1.1
  const cx = 60 + lean * (trunk / 24)
  const fronds = Array.from({ length: n }, (_, i) => {
    const a = Math.PI * (1.06 - (1.12 * i) / (n - 1)), dx = Math.cos(a) * len, up = Math.sin(a) * len * (0.85 - weak * 0.55)
    const ex = cx + dx * (1.05 - weak * 0.25), ey = top - up + 7 + weak * 17 + Math.abs(Math.cos(a)) * 9
    const mx = cx + dx * 0.5, my = top - up - 7 + weak * 7, w = 3.1 + stage * 0.25
    return <path key={i} d={`M${cx} ${top}Q${mx} ${my - w} ${ex} ${ey}Q${mx} ${my + w * 1.7} ${cx} ${top}Z`} />
  })
  // Trees in one grove share a scale, so `room` is the tallest stage beside this one.
  const vt = Math.max(0, 128 - (16 + room * 9) - (30 + room * 3)), vw = Math.max(76, Math.min(120, 76 + room * 11))
  return (
    <svg viewBox={`${60 - vw / 2} ${vt} ${vw} ${134 - vt}`} class="palm" aria-hidden="true">
      <ellipse cx="60" cy="129" rx={13 + stage * 1.6} ry="3.2" class="palm-soil" />
      <path d={`M${57.4} 129Q${59 + lean * 0.4} ${128 - trunk / 2} ${cx - 1.9} ${top}L${cx + 1.9} ${top}Q${62 + lean * 0.4} ${128 - trunk / 2} 63.4 129Z`} class="palm-trunk" />
      {stage >= 4 && [-1, 1].map((d) => <path key={d} d={`M${cx} ${top}q${d * 6} 3 ${d * 7} 13`} class="palm-dates" />)}
      <g class="palm-fronds" style={{ '--weak': weak }}>{fronds}</g>
    </svg>
  )
}
