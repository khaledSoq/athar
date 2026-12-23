import { useState } from 'preact/hooks'
import { BASMALA, wordsOf, type Passage, type Word } from '../lib/content'
import { num } from '../lib/i18n'
import { useApp } from './ctx'

export const Basmala = () => <p class="quran basmala" lang="ar" dir="rtl">{BASMALA}</p>
/** The basmala is an ayah of al-Fatihah already, and at-Tawbah has none. */
export const startsSurah = (p: Passage) => p.from === 1 && !p.ayat[0].start && p.surah !== 1 && p.surah !== 9
/** The font draws these digits as the ayah ornament. */
const mark = (n: number) => <span class="ayah-n" aria-hidden="true">{num(n, 'ar')}</span>

function Hidden({ w, onPeek }: { w: Word; onPeek: (k: string) => void }) {
  const { t } = useApp()
  const [open, setOpen] = useState<{ x: number; y: number } | null>(null)
  // The finger covers the word itself, so it is also shown in a bubble well above the finger.
  const show = (e: { currentTarget: HTMLElement }) => { const b = e.currentTarget.getBoundingClientRect(); setOpen({ x: Math.max(84, Math.min(innerWidth - 84, b.left + b.width / 2)), y: Math.max(12, b.top - 104) }); onPeek(w.key) }
  const hide = () => setOpen(null)
  return (<>
    {open && <span class="bubble" aria-hidden="true" style={{ left: `${open.x}px`, top: `${open.y}px` }}>{w.text}</span>}
    <button type="button" class={`w gap${open ? ' open' : ''}`} aria-label={open ? w.text : t('hidden')}
      onPointerDown={show} onPointerUp={hide} onPointerLeave={hide} onPointerCancel={hide} onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); show(e) } }} onKeyUp={hide} onBlur={hide}>{w.text}</button>
  </>)
}
/** Words always stay in their place and order. */
export function Passage_({ p, hidden, onPeek, marked, onMark, upTo }: { p: Passage; hidden?: Set<string>; onPeek?: (k: string) => void; marked?: Set<string>; onMark?: (k: string) => void; upTo?: number }) {
  const words = wordsOf(p), open = new Set(p.ayat.filter((a) => a.ends === false).map((a) => a.n))
  return (
    <div class="quran passage" lang="ar" dir="rtl">
      {startsSurah(p) && <Basmala />}
      <p>
        {words.map((w, i) => {
          if (upTo !== undefined && i > upTo) return null
          const last = words[i + 1]?.ayah !== w.ayah
          const el = upTo === i ? <span class="w slot" /> : hidden?.has(w.key) ? <Hidden w={w} onPeek={onPeek!} />
            : onMark ? <button type="button" class={`w mark${marked!.has(w.key) ? ' on' : ''}`} aria-pressed={marked!.has(w.key)} onClick={() => onMark(w.key)}>{w.text}</button>
              : <span class="w">{w.text}</span>
          return <span key={w.key}>{el}{last && upTo !== i && !open.has(w.ayah) && <>{' '}{mark(w.ayah)}</>}{' '}</span>
        })}
      </p>
    </div>
  )
}
