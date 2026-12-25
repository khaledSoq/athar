import { useEffect, useRef, useState } from 'preact/hooks'
import { idOf, lastAyah, type At, type Voice } from '../lib/mushaf'
/** Streams one ayah or a run of ayat. Nothing is requested until the teen taps play. */
export function useRecitation() {
  const [playing, setPlaying] = useState<number | null>(null), [failed, setFailed] = useState(false)
  const el = useRef<HTMLAudioElement | null>(null), queue = useRef<number[]>([])
  const stop = () => { queue.current = []; el.current?.pause(); setPlaying(null) }
  const next = () => {
    const id = queue.current.shift()
    if (id === undefined) return setPlaying(null)
    const a = (el.current ??= new Audio())
    a.onended = next; a.onerror = () => { queue.current = []; setPlaying(null); setFailed(true) }
    a.src = `https://cdn.islamic.network/quran/audio/64/ar.husary/${id}.mp3`
    setPlaying(id); setFailed(false)
    a.play().catch((e) => { if (e?.name !== 'AbortError') a.onerror?.(e) })
  }
  useEffect(() => stop, [])
  return { playing, failed, stop, play: (ids: number[]) => { el.current?.pause(); queue.current = [...ids]; next() } }
}

const FROM: Record<Voice, string> = { plain: 'ar.husary', slow: 'ar.husarymujawwad' }
const fileOf = (id: number, v: Voice) => `https://cdn.islamic.network/quran/audio/64/${FROM[v]}/${id}.mp3`
export interface Reciting { at: At; to: number; on: boolean; /** The basmala before the first ayah is being recited. */ opening: boolean }
/** One ayah, or an ayah and all that follows it to the end of its surah. `onAt` is told of each ayah, and of null when the last one has ended. */
export function useReciter(voice: Voice, onAt: (at: At | null) => void) {
  const [now, setNow] = useState<Reciting | null>(null), [failed, setFailed] = useState(false)
  const el = useRef<HTMLAudioElement | null>(null), cur = useRef<Reciting | null>(null), how = useRef(voice), tell = useRef(onAt)
  how.current = voice; tell.current = onAt
  const put = (r: Reciting | null) => { cur.current = r; setNow(r) }
  const start = (r: Reciting) => {
    const a = (el.current ??= new Audio())
    a.onended = () => {
      const c = cur.current; if (!c) return
      if (c.opening) return start({ ...c, opening: false })
      if (c.at[1] < c.to) return start({ ...c, at: [c.at[0], c.at[1] + 1] })
      const whole = c.to === lastAyah(c.at[0]); put(null); if (whole) tell.current(null)
    }
    a.onerror = () => { setFailed(true); if (cur.current) put({ ...cur.current, on: false }) }
    a.src = fileOf(r.opening ? 1 : idOf(r.at), how.current)
    put({ ...r, on: true }); setFailed(false); if (!r.opening) tell.current(r.at)
    a.play().catch((e) => { if (e?.name !== 'AbortError') a.onerror?.(e) })
    // The next ayah is fetched early, so that the recitation does not stop between them.
    const next: At | null = r.opening ? r.at : r.at[1] < r.to ? [r.at[0], r.at[1] + 1] : null
    if (next) { const warm = new Audio(); warm.preload = 'auto'; warm.src = fileOf(idOf(next), how.current) }
  }
  const play = (at: At, toEnd: boolean) => start({ at, to: toEnd ? lastAyah(at[0]) : at[1], on: true, opening: toEnd && at[1] === 1 && at[0] !== 1 && at[0] !== 9 })
  const stop = () => { el.current?.pause(); put(null); setFailed(false) }
  const pause = () => { const c = cur.current; if (!c) return; if (c.on) { el.current?.pause(); put({ ...c, on: false }) } else if (failed || !el.current || el.current.error) start(c); else { put({ ...c, on: true }); el.current.play().catch(() => el.current?.onerror?.('')) } }
  const step = (by: 1 | -1) => { const c = cur.current; if (!c) return; const a = c.at[1] + by; if (a >= 1 && a <= lastAyah(c.at[0])) start({ at: [c.at[0], a], to: Math.max(c.to, a), on: true, opening: false }) }
  // A change of voice is heard at once.
  useEffect(() => { if (cur.current?.on) start(cur.current) }, [voice])
  useEffect(() => stop, [])
  return { now, failed, play, stop, pause, step }
}
