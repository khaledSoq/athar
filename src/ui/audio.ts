import { useEffect, useRef, useState } from 'preact/hooks'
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
