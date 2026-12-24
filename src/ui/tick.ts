import { useEffect, useRef } from 'preact/hooks'

/** Calls `f` with the seconds that passed, while `on` is true and the page can be seen. */
export function useTick(on: boolean, f: (sec: number) => void) {
  const cur = useRef(f); cur.current = f
  useEffect(() => {
    if (!on) return
    let last = performance.now()
    const id = setInterval(() => { const now = performance.now(), sec = document.hidden ? 0 : Math.min(0.5, (now - last) / 1000); last = now; if (sec) cur.current(sec) }, 60)
    return () => clearInterval(id)
  }, [on])
}

let ctx: AudioContext | null = null
/** A short knock, made here and not a recording. No tune and no music. */
function knock(freq: number, len: number, loud: number, wait = 0) {
  try {
    ctx ??= new AudioContext(); if (ctx.state === 'suspended') void ctx.resume()
    const n = Math.floor(ctx.sampleRate * len), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0)
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 6)
    const s = ctx.createBufferSource(), band = ctx.createBiquadFilter(), g = ctx.createGain()
    s.buffer = b; band.type = 'bandpass'; band.frequency.value = freq; band.Q.value = 2.2; g.gain.value = loud
    s.connect(band).connect(g).connect(ctx.destination); s.start(ctx.currentTime + wait)
  } catch { /* no sound on this device */ }
}
export const feel = (what: 'yes' | 'no' | 'win' | 'tap', mute?: boolean) => {
  try { navigator.vibrate?.(what === 'yes' ? 14 : what === 'tap' ? 8 : what === 'no' ? 55 : [20, 60, 20]) } catch { /* no vibration */ }
  if (mute) return
  if (what === 'tap') knock(900, 0.05, 0.6); else if (what === 'yes') knock(1900, 0.06, 0.9); else if (what === 'no') knock(240, 0.14, 1.6); else { knock(1300, 0.07, 0.9); knock(1700, 0.07, 0.9, 0.11); knock(2100, 0.09, 0.9, 0.22) }
}
