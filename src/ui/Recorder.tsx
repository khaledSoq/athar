import { useEffect, useRef, useState } from 'preact/hooks'
import { num, type Key } from '../lib/i18n'
import { useApp } from './ctx'

export const canRecord = () => !!navigator.mediaDevices?.getUserMedia && 'MediaRecorder' in globalThis
/** One recording, kept in the memory of this screen only. Nothing is written to the phone or sent, and leaving erases it. */
export function useRecorder() {
  const [state, setState] = useState<'idle' | 'asking' | 'on' | 'ready'>('idle'), [problem, setProblem] = useState<Key | null>(null)
  const [secs, setSecs] = useState(0), [playing, setPlaying] = useState(false), [at, setAt] = useState(0)
  const rec = useRef<MediaRecorder | null>(null), mic = useRef<MediaStream | null>(null), url = useRef<string | null>(null), el = useRef<HTMLAudioElement | null>(null), begun = useRef(0), gone = useRef(false), length = useRef(0)
  const hush = () => { mic.current?.getTracks().forEach((x) => x.stop()); mic.current = null }
  const drop = () => { el.current?.pause(); el.current = null; if (url.current) URL.revokeObjectURL(url.current); url.current = null; setPlaying(false); setAt(0) }
  const start = async () => {
    drop(); setProblem(null); setState('asking')
    try {
      const m = await navigator.mediaDevices.getUserMedia({ audio: true })
      if (gone.current) return m.getTracks().forEach((x) => x.stop())
      mic.current = m
      const r = new MediaRecorder(m), bits: Blob[] = []
      r.ondataavailable = (e) => { if (e.data.size) bits.push(e.data) }
      r.onstop = () => { hush(); length.current = (Date.now() - begun.current) / 1000; if (gone.current || rec.current !== r || !bits.length) return; url.current = URL.createObjectURL(new Blob(bits, { type: r.mimeType })); setState('ready') }
      rec.current = r; begun.current = Date.now(); setSecs(0); r.start(1000); setState('on')
    } catch (e) { hush(); if (!gone.current) { setState('idle'); setProblem((e as { name?: string }).name === 'NotAllowedError' ? 'recNo' : 'recFail') } }
  }
  const stop = () => { if (rec.current?.state === 'recording') rec.current.stop() }
  const erase = () => { rec.current = null; drop(); setState('idle') }
  const play = () => {
    if (!url.current) return
    if (playing) { el.current?.pause(); return setPlaying(false) }
    const a = (el.current ??= new Audio(url.current))
    a.ontimeupdate = () => setAt(Math.min(1, a.currentTime / length.current)); a.onended = () => { setPlaying(false); setAt(0) }
    a.onerror = () => { setPlaying(false); setProblem('recFail') }
    setPlaying(true); a.play().catch(() => setPlaying(false))
  }
  useEffect(() => { if (state !== 'on') return; const id = setInterval(() => setSecs(Math.floor((Date.now() - begun.current) / 1000)), 500); return () => clearInterval(id) }, [state])
  useEffect(() => {
    const away = () => { if (document.hidden) { stop(); el.current?.pause(); setPlaying(false) } }
    document.addEventListener('visibilitychange', away)
    return () => { gone.current = true; document.removeEventListener('visibilitychange', away); stop(); hush(); drop() }
  }, [])
  return { state, problem, secs, playing, at, start, stop, erase, play }
}
export type Recorder = ReturnType<typeof useRecorder>
const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

export function RecordButton({ r }: { r: Recorder }) {
  const { t, lang } = useApp()
  if (!canRecord()) return null
  return <div class="record">
    {r.state === 'on' ? <button class="line rec on" onClick={r.stop}><i aria-hidden="true" />{t('recStop')} <b>{num(clock(r.secs), lang)}</b></button>
      : <button class="line rec" disabled={r.state === 'asking'} onClick={r.start}><i aria-hidden="true" />{t(r.state === 'ready' ? 'recAgain' : 'recStart')}</button>}
    <p class="hint" role="status">{t(r.problem ?? (r.state === 'ready' ? 'recReady' : 'recNote'))}</p>
  </div>
}
export function PlayButton({ r }: { r: Recorder }) {
  const { t } = useApp()
  if (r.state !== 'ready') return null
  return <div class="record"><div class="tap-row"><button class="tap" style={{ '--p': r.at }} onClick={r.play}><span>{t(r.playing ? 'stop' : 'recPlay')}</span></button><button class="quiet" onClick={r.erase}>{t('recErase')}</button></div>
    <p class="hint" role="status">{t(r.problem ?? 'recGone')}</p></div>
}
