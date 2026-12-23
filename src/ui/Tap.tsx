import { useState } from 'preact/hooks'
import { quranById, type Dhikr, type SetId } from '../lib/content'
import { once, updateDay } from '../lib/store'
import { useApp } from './ctx'
import { Passage_ } from './Quran'

/** Counts of the open day, kept while the app is open so that scrolling away or a phone call loses nothing. */
const tally = new Map<string, number>()
export type Scope = SetId | 'list'
const at = (day: string, scope: Scope, d: Dhikr, i: number) => `${day} ${scope} ${d.id} ${i}`
export const fullOf = (day: string, scope: Scope, d: Dhikr) => d.units.every((u, i) => (tally.get(at(day, scope, d, i)) ?? 0) >= u.count)

/** One dhikr, open, with its counter under the words. Nothing to unfold and no other page. */
export function DhikrCard({ d, scope = 'list', onCount }: { d: Dhikr; scope?: Scope; onCount?: () => void }) {
  const { t, lang, now } = useApp(), [, bump] = useState(0)
  const put = (i: number, n: number) => {
    tally.set(at(now.day, scope, d, i), n); bump((x) => x + 1)
    if (n > 0 && fullOf(now.day, scope, d)) updateDay(now.day, (x) => ({ ...x, said: once(x.said, d.id) }))
    onCount?.()
  }
  return (
    <article class={`dhikr-card${d.units.length && fullOf(now.day, scope, d) ? ' said' : ''}`}>
      <h3>{d.cue[lang]}</h3>
      {d.units.map((u, i) => {
        const q = u.quran ? quranById(u.quran) : null, n = tally.get(at(now.day, scope, d, i)) ?? 0, full = n >= u.count
        return <div key={i} class="unit">
          {q ? <Passage_ p={q} /> : <p class="dhikr-ar" lang="ar" dir="rtl">{u.ar}</p>}
          {lang === 'en' && !q && <p class="read">{u.en}</p>}
          <div class="tap-row">
            <button class={`tap${full ? ' full' : ''}`} style={{ '--p': n / u.count }} aria-disabled={full} onClick={() => { if (full) return; navigator.vibrate?.(n + 1 === u.count ? 30 : 8); put(i, n + 1) }}>
              <span>{full ? t('saidIt') : t(u.count === 1 ? 'tapOne' : 'tapN')}</span>{u.count > 1 && <b>{t('ofN', { n, m: u.count })}</b>}</button>
            {n > 0 && <button class="quiet" onClick={() => put(i, full ? 0 : n - 1)}>{t(full ? 'again' : 'undo')}</button>}
          </div>
        </div>
      })}
      {d.reward && <p class="read"><b>{t('reward')}: </b>{d.reward[lang]}</p>}
      <p class="src">{d.ref[lang]}{d.grade && `. ${d.grade[lang]}`}{d.textRef && `. ${d.textRef[lang]}`}{lang === 'en' && `. ${t('ourWords')}.`}</p>
    </article>
  )
}
