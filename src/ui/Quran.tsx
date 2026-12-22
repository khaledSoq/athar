import { useState } from 'preact/hooks'
import { BASMALA, wordsOf, type Passage, type Word } from '../lib/content'
import { num } from '../lib/i18n'
import { useApp } from './ctx'

export const Basmala = () => <p class="quran basmala" lang="ar" dir="rtl">{BASMALA}</p>
/** The font draws these digits as the ayah ornament. */
const mark = (n: number) => <span class="ayah-n" aria-hidden="true">{num(n, 'ar')}</span>

function Hidden({ w, onPeek }: { w: Word; onPeek: (k: string) => void }) {
  const { t } = useApp()
  const [open, setOpen] = useState(false)
  const show = () => { setOpen(true); onPeek(w.key) }, hide = () => setOpen(false)
  return (
    <button type="button" class={`w gap${open ? ' open' : ''}`} aria-label={open ? w.text : t('hidden')}
      onPointerDown={show} onPointerUp={hide} onPointerLeave={hide} onPointerCancel={hide} onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); show() } }} onKeyUp={hide} onBlur={hide}>{w.text}</button>
  )
}
/** Words always stay in their place and order. */
export function Passage_({ p, hidden, onPeek, marked, onMark, upTo }: { p: Passage; hidden?: Set<string>; onPeek?: (k: string) => void; marked?: Set<string>; onMark?: (k: string) => void; upTo?: number }) {
  const words = wordsOf(p)
  return (
    <div class="quran passage" lang="ar" dir="rtl">
      {p.from === 1 && <Basmala />}
      <p>
        {words.map((w, i) => {
          if (upTo !== undefined && i > upTo) return null
          const last = words[i + 1]?.ayah !== w.ayah
          const el = upTo === i ? <span class="w slot" /> : hidden?.has(w.key) ? <Hidden w={w} onPeek={onPeek!} />
            : onMark ? <button type="button" class={`w mark${marked!.has(w.key) ? ' on' : ''}`} aria-pressed={marked!.has(w.key)} onClick={() => onMark(w.key)}>{w.text}</button>
              : <span class="w">{w.text}</span>
          return <span key={w.key}>{el}{last && upTo !== i && <>{' '}{mark(w.ayah)}</>}{' '}</span>
        })}
      </p>
    </div>
  )
}
