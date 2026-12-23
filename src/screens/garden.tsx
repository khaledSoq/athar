import { useState } from 'preact/hooks'
import { claimAll, nextNew, palmState } from '../lib/model'
import { JUZ, ORDER, PALMS, palmById, partById, type PalmRef } from '../lib/garden'
import { num } from '../lib/i18n'
import { update } from '../lib/store'
import { useApp } from '../ui/ctx'
import { usePage } from '../ui/page'
import { Grove, GroveDefs, Palm } from '../ui/Palm'
import { Draft, Sheet } from '../ui/Shell'
import { dayName, palmTitle, partTitle, rangeOf } from './flows'
import { Chevron } from './tabs'

const pct = (x: number, lang: 'ar' | 'en') => num(Math.round(x * 100), lang) + (lang === 'ar' ? '٪' : '%')
/** Juz Amma is shown the way it is usually learned, from an-Nas back. */
const shown = (juz: number) => (juz === 30 ? ORDER.filter((p) => p.juz === 30) : JUZ[juz - 1])

/** Everything about one palm, over the page: recite it, learn the next passage, practise, tafsir. */
function PalmSheet({ p, up }: { p: PalmRef; up: () => void }) {
  const { s, t, lang, now, open } = useApp(), st = palmState(s, p, now.day), [sure, setSure] = useState(false)
  const on = p.parts.filter((x) => s.trees[x.id]), next = p.parts.find((x) => !s.trees[x.id]), weakest = [...on].sort((a, b) => (s.trees[a.id].health ?? 0) - (s.trees[b.id].health ?? 0))[0]
  const a = p.parts[0].from, b = p.parts.at(-1)!.to
  const learn = (id: string) => open({ kind: 'learn', id })
  const remove = () => { update((x) => ({ ...x, trees: Object.fromEntries(Object.entries(x.trees).filter(([id]) => !p.parts.some((y) => y.id === id))) })); up() }
  return (
    <Sheet title={palmTitle(p, lang, t)} onClose={up}>
      <p class="hint">{t('leafOf', { a: a === b ? t('ayahOne', { a }) : t('ayat', { a, b }), p: p.leaf })}</p>
      {on.length > 0 && <dl><dt>{t('lastRecall')}</dt><dd>{st.health === null ? t('notYet') : pct(st.health, lang)}</dd><dt>{t('nextReview')}</dt><dd>{dayName(st.next!, now.day, t, lang)}</dd></dl>}
      {on.length > 0 ? <button class="go" onClick={() => open({ kind: 'recall', ids: on.map((x) => x.id) })}>{t('reciteNow')}</button> : <button class="go" onClick={() => learn(next!.id)}>{t('startPalm')}</button>}
      {on.length > 0 && next && <button class="line wide" onClick={() => learn(next.id)}>{t('nextPart', { p: rangeOf(next, t) })}</button>}
      <div class="two">{on.length > 0 ? <button class="line" onClick={() => open({ kind: 'practice', id: weakest.id })}>{t('practiseIt')}</button> : <button class="line" onClick={() => { update((x) => ({ ...x, trees: claimAll(x.trees, p.parts.map((y) => y.id), now.day) })); up() }}>{t('iKnowIt')}</button>}<button class="line" onClick={() => open({ kind: 'tafsir', ids: p.parts.map((x) => x.id) })}>{t('tafsirBtn')}</button></div>
      {p.parts.length === 1 ? on.length > 0 && <button class="line wide" onClick={() => learn(p.parts[0].id)}>{t('readIt2')}</button>
        : <div class="parts"><h3>{t('partsT')}</h3>{p.parts.map((x) => { const tr = s.trees[x.id]; return <button key={x.id} class="row" onClick={() => learn(x.id)}><span>{rangeOf(x, t)}</span><span class={`tail${tr && tr.due <= now.day ? ' due' : ''}`}>{!tr ? t('partNew') : tr.due <= now.day ? t('dueNow') : tr.health === null ? t('partNow') : pct(tr.health, lang)}<Chevron /></span></button> })}</div>}
      {on.length > 0 && (sure ? <div class="danger"><p>{t('removeQ')}</p><div class="two"><button class="line" onClick={() => setSure(false)}>{t('cancel')}</button><button class="line red" onClick={remove}>{t('removeYes')}</button></div></div> : <button class="quiet" onClick={() => setSure(true)}>{t('removePalm')}</button>)}
    </Sheet>
  )
}

function JuzPage({ juz, back, pick }: { juz: number; back: () => void; pick: (id: string) => void }) {
  const { s, t, lang, now } = useApp(), list = shown(juz), states = list.map((p) => palmState(s, p, now.day)), [sure, setSure] = useState(false)
  const first = JUZ[juz - 1][0], last = JUZ[juz - 1].at(-1)!, room = Math.max(1, ...states.map((x) => x.stage)), ids = list.flatMap((p) => p.parts.map((x) => x.id)), left = ids.filter((id) => !s.trees[id]).length
  return (
    <main class="garden"><button class="line back" onClick={back}>{t('garden')}</button>
      <h1>{t('juzN', { n: juz })}</h1>
      <p class="hint">{t('juzFrom', { a: `${partTitleSurah(first, lang)} ${num(first.parts[0].from, lang)}`, b: `${partTitleSurah(last, lang)} ${num(last.parts.at(-1)!.to, lang)}` })}</p>
      <div class="juz-art"><Grove palms={states.map((x) => (x.planted ? x.stage : null))} seed={juz} /></div>
      <ul class="grove">{list.map((p, i) => { const x = states[i]; return (
        <li key={p.id}><button aria-haspopup="dialog" class={x.planted ? '' : 'unplanted'} onClick={() => pick(p.id)}>
          <Palm stage={x.planted ? x.stage : 1} health={x.health} seed={p.surah + p.page} room={room} ghost={!x.planted} />
          <span>{partTitleSurah(p, lang)}</span>{p.page > 0 && <small>{t('pageN', { n: p.page })}</small>}
          {x.due > 0 ? <em>{t('dueNow')}</em> : x.planted > 0 && x.planted < x.of && <small>{t('ofN', { n: x.planted, m: x.of })}</small>}
        </button></li>) })}</ul>
      {left > 0 && (sure ? <div class="danger all"><p>{t('knowJuzQ')}</p><div class="two"><button class="line" onClick={() => setSure(false)}>{t('cancel')}</button><button class="line" onClick={() => { update((x) => ({ ...x, trees: claimAll(x.trees, ids, now.day) })); setSure(false) }}>{t('knowJuzYes')}</button></div></div> : <button class="line wide all" onClick={() => setSure(true)}>{t('knowJuz')}</button>)}
      <Draft />
    </main>
  )
}
const partTitleSurah = (p: PalmRef, lang: 'ar' | 'en') => palmTitle({ ...p, page: 0 }, lang)

export function Garden({ back }: { back?: preact.ComponentChildren }) {
  const { s, t, lang, now, open } = useApp()
  const [juz, goJuz, upJuz] = usePage<number>('juz'), [sel, setSel, up] = usePage<string>('palm')
  const cur = sel ? palmById(sel) : undefined, sheet = cur && <PalmSheet key={cur.id} p={cur} up={up} />, pick = (id: string) => setSel(id, 'still')
  if (juz) return <><GroveDefs /><JuzPage key={juz} juz={juz} back={upJuz} pick={pick} />{sheet}</>
  const live = PALMS.filter((p) => p.parts.some((x) => s.trees[x.id])), due = live.filter((p) => palmState(s, p, now.day).due), fresh = nextNew(s), next = fresh ? partById(fresh) : undefined
  const Card = ({ n: j }: { n: number }) => { const xs = shown(j).map((p) => palmState(s, p, now.day)), n = xs.filter((x) => x.planted).length, first = JUZ[j - 1][0]; return (
    <li><button onClick={() => goJuz(j)}><Grove palms={xs.map((x) => (x.planted ? x.stage : null))} seed={j} /><b>{t('juzN', { n: j })}</b>
      <small>{n ? t('palmsOf', { n, m: xs.length }) : `${partTitleSurah(first, lang)} ${num(first.parts[0].from, lang)}`}</small></button></li>) }
  const mine = JUZ.map((ps, i) => [i + 1, ps.filter((p) => live.includes(p)).length]).filter(([, n]) => n).sort((x, y) => y[1] - x[1]).slice(0, 4).map(([j]) => j)
  return (
    <main class="garden"><GroveDefs />{back}
      <h1>{t('garden')}</h1>
      <p class="hint">{live.length ? `${t('gardenN', { n: live.length })} ${t('gardenHow')} ${t('palmNote')}` : t('gardenEmptyB')}</p>
      {due.length > 0 && <section class="with"><h2>{t('dueNow')}</h2>{due.slice(0, 4).map((p) => <button key={p.id} class="row" onClick={() => pick(p.id)}><span>{palmTitle(p, lang, t)}</span><Chevron /></button>)}{due.length > 4 && <p class="hint later">{t('dueMore', { n: due.length - 4 })}</p>}</section>}
      {next && <section class="with"><h2>{t('nextUp')}</h2><button class="row" onClick={() => open({ kind: 'learn', id: next.id })}><span>{partTitle(next, lang, t)}</span><Chevron /></button></section>}
      {mine.length > 0 && <section class="with mine"><h2>{t('myGroves')}</h2><ul class="juzes">{mine.map((j) => <Card key={j} n={j} />)}</ul></section>}
      <section class="with every"><h2>{t('groves')}</h2><ul class="juzes">{JUZ.map((_, i) => <Card key={i} n={i + 1} />)}</ul></section>
      {sheet}
      <Draft />
    </main>
  )
}
