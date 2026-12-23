import { useMemo, useState } from 'preact/hooks'
import { AFTER_PRAYER, AFTER_PRAYER_REWARD, choicesFor, dhikrById, EDITIONS, fullAfterPrayer, fullSet, hiddenIn, inSet, letters, OCCASIONS, passageById, quranById, stepsOf, wordsOf, type Passage, type SetId, type Step } from '../lib/content'
import { num, type Key, type T, type Lang } from '../lib/i18n'
import { ACTS, plant, review, togglePlan, type PlanItem } from '../lib/model'
import { syncReminders } from '../lib/native'
import { once, update, updateDay } from '../lib/store'
import { addDays, PRAYERS, type Prayer } from '../lib/time'
import { useRecitation } from '../ui/audio'
import { useApp } from '../ui/ctx'
import { Palm } from '../ui/Palm'
import { Basmala, Passage_ } from '../ui/Quran'
import { Draft, Shell } from '../ui/Shell'
import { DhikrCard, fullOf } from '../ui/Tap'
import { PlanList } from './log'
import { CloseReminder } from './settings'

export const nameOf = (p: Passage, l: Lang) => p.name[l]
export const rangeOf = (p: Passage, t: T) => (p.id !== String(p.surah) ? t('ayat', { a: p.from, b: p.to }) : '')
const label = (p: Passage, l: Lang, t: T) => [nameOf(p, l), rangeOf(p, t)].filter(Boolean).join(l === 'ar' ? '، ' : ', ')
export function dayName(day: string, today: string, t: T, l: Lang) {
  if (day <= today) return t('todayW')
  if (day === addDays(today, 1)) return t('tomorrow')
  return new Intl.DateTimeFormat(l === 'ar' ? 'ar-SA-u-ca-gregory-nu-arab' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(day + 'T12:00:00Z'))
}

/** Listen, meaning, why (if reported), then three rounds with more words hidden each time. */
export function Learn({ id }: { id: string }) {
  const { t, lang, now, close, s } = useApp()
  const p = passageById(id), why = OCCASIONS[id]
  const cards: ('listen' | 'meaning' | 'why')[] = why ? ['listen', 'meaning', 'why'] : ['listen', 'meaning']
  const [step, setStep] = useState(0), [seed] = useState(() => Math.floor(Math.random() * 1e9))
  const au = useRecitation()
  const total = cards.length + 3, round = step - cards.length + 1
  const hidden = useMemo(() => (round > 0 ? hiddenIn(p, Math.min(round, 3), seed) : undefined), [p, round, seed])
  const go = (n: number) => { au.stop(); setStep(n) }
  const finish = () => {
    if (!s.trees[id]) { update((x) => ({ ...x, trees: { ...x.trees, [id]: plant(now.day) } })); updateDay(now.day, (d) => ({ ...d, learned: once(d.learned, id) })) }
    go(total)
  }
  if (step === total) return (
    <Shell title={label(p, lang, t)} foot={<button class="go" onClick={close}>{t('done')}</button>}>
      <div class="end"><Palm stage={0} health={1} seed={p.surah} /><h2>{t('plantedT', { s: label(p, lang, t) })}</h2><p>{t('plantedB')}</p></div>
    </Shell>
  )
  const card = cards[step]
  return (
    <Shell title={label(p, lang, t)} step={step} steps={total} foot={<>
      {step > 0 && <button class="quiet" onClick={() => go(step - 1)}>{t('back')}</button>}
      <button class="go" onClick={() => (round === 3 ? finish() : go(step + 1))}>{round > 0 ? t('readIt') : t('next')}</button></>}>
      {card === 'listen' && <>
        <h2>{t('listen')}</h2>
        {p.from === 1 && <Basmala />}
        <ul class="ayat" dir="rtl">{p.ayat.map((a) => (
          <li key={a.n}><button lang="ar" class={`quran ayah${au.playing === a.id ? ' on' : ''}`} onClick={() => (au.playing === a.id ? au.stop() : au.play([a.id]))}>{a.text} <span class="ayah-n">{num(a.n, 'ar')}</span></button></li>))}</ul>
        <button class="line" onClick={() => (au.playing ? au.stop() : au.play(p.ayat.map((a) => a.id)))}>{au.playing ? t('stop') : t('playAll')}</button>
        <p class="hint" role="status">{au.failed ? t('audioErr') : t('tapAyah')}</p>
        <p class="src">{t('reciter')}</p>
      </>}
      {card === 'meaning' && <Meaning p={p} />}
      {card === 'why' && why && <><h2>{t('why')}</h2><p class="read">{why.text[lang]}</p><p class="src">{why.source[lang]}</p></>}
      {round > 0 && <><h2>{t('roundT', { n: round })}</h2><p class="hint">{t('roundB')}</p><Passage_ key={round} p={p} hidden={hidden} onPeek={() => {}} /></>}
      <Draft />
    </Shell>
  )
}

/** The translators' footnotes keep their published numbers in the data; readers see 1, 2, 3. */
function noted(text: string, order: string[]) {
  return text.split(/(\[\d+\])/).map((x, i) => (i % 2 ? <sup key={i}>{order.indexOf(x) + 1}</sup> : x))
}
function Meaning({ p, title }: { p: Passage; title?: string }) {
  const { t, lang } = useApp()
  const order = p.ayat.flatMap((a) => a[lang].text.match(/\[\d+\]/g) ?? [])
  const notes = p.ayat.map((a) => a[lang].notes).filter(Boolean)
  return <>
    <h2>{title ?? t('meaning')}</h2>
    {p.ayat.map((a, i) => {
      // Al-Muyassar explains some ayat as a group and repeats the text for each: show it once, after the group.
      const same = p.ayat[i + 1]?.[lang].text === a[lang].text
      return <div key={a.n} class={`pair${same ? ' joined' : ''}`}><p class="quran" lang="ar" dir="rtl">{a.text} <span class="ayah-n">{num(a.n, 'ar')}</span></p>{!same && <p class="read">{noted(a[lang].text, order)}</p>}</div>
    })}
    {notes.length > 0 && <details><summary>{t('notes')}</summary>{notes.map((n, i) => <p key={i} class="note">{noted(n, order)}</p>)}</details>}
    <p class="src">{lang === 'ar' ? t('srcAr') : t('srcEn', { v: EDITIONS.en.version ?? '' })}</p>
  </>
}

export function Practice({ id }: { id: string }) {
  const { t, lang, now, close } = useApp()
  const p = passageById(id), words = wordsOf(p)
  const [seed] = useState(() => Math.floor(Math.random() * 1e9))
  const [at, setAt] = useState(1), [wrong, setWrong] = useState<string[]>([]), [first, setFirst] = useState(0)
  const over = at >= words.length
  const choices = useMemo(() => (over ? [] : choicesFor(p, at, seed)), [p, at, seed, over])
  const pick = (c: string) => {
    if (letters(c) !== letters(words[at].text)) return setWrong(once(wrong, c))
    if (!wrong.length) setFirst(first + 1)
    setWrong([])
    if (at + 1 >= words.length) updateDay(now.day, (d) => ({ ...d, practised: once(d.practised, id) }))
    setAt(at + 1)
  }
  return (
    <Shell title={label(p, lang, t)} foot={over ? <button class="go" onClick={close}>{t('done')}</button>
      : <div class="choices" dir="rtl">{choices.map((c) => <button key={c} lang="ar" class={`quran${wrong.includes(c) ? ' no' : ''}`} disabled={wrong.includes(c)} onClick={() => pick(c)}>{c}</button>)}</div>}>
      {over ? <><h2>{t('practiceDoneT')}</h2><p class="hint">{t('practiceDoneB', { n: first, m: words.length - 1 })}</p><Passage_ p={p} /></>
        : <><p class="hint" role="status">{wrong.length ? t('tryAgain') : t('practiceB')}</p><Passage_ p={p} upTo={at} /></>}
      <Draft />
    </Shell>
  )
}

export function Recall({ id }: { id: string }) {
  const { t, lang, now, close, s } = useApp()
  const p = passageById(id), words = wordsOf(p), tree = s.trees[id]
  const [phase, setPhase] = useState<'say' | 'mark' | 'end'>('say')
  const [missed, setMissed] = useState<Set<string>>(new Set())
  // The first word of each ayah is a cue until the passage is firmly known.
  const hidden = useMemo(() => new Set(words.filter((w) => w.index > 0 || (tree?.stage ?? 0) >= 2).map((w) => w.key)), [id])
  const flip = (k: string) => setMissed((m) => { const n = new Set(m); n.has(k) ? n.delete(k) : n.add(k); return n })
  const save = () => {
    update((x) => ({ ...x, trees: { ...x.trees, [id]: review(x.trees[id], missed.size, words.length, now.day) } }))
    updateDay(now.day, (d) => ({ ...d, recalled: once(d.recalled, id) }))
    setPhase('end')
  }
  if (phase === 'end') {
    const pct = Math.round((tree.health ?? 0) * 100)
    return <Shell title={label(p, lang, t)} foot={<button class="go" onClick={close}>{t('done')}</button>}>
      <div class="end"><Palm stage={tree.stage} health={tree.health} seed={p.surah} /><h2>{t('resT', { p: num(pct, lang) + (lang === 'ar' ? '٪' : '%') })}</h2><p>{t('resB', { d: dayName(tree.due, now.day, t, lang) })}</p><p class="src">{t('teacher')}</p></div>
    </Shell>
  }
  return (
    <Shell title={label(p, lang, t)} step={phase === 'say' ? 0 : 1} steps={2} foot={phase === 'say'
      ? <button class="go" onClick={() => setPhase('mark')}>{t('recited')}</button> : <button class="go" onClick={save}>{t('save')}</button>}>
      {phase === 'say' ? <><p class="hint">{t('recallB')}</p><Passage_ p={p} hidden={hidden} onPeek={(k) => setMissed((m) => new Set(m).add(k))} /></>
        : <><h2>{t('markT')}</h2><p class="hint">{t('markB')}</p><Passage_ p={p} marked={missed} onMark={flip} /></>}
      <Draft />
    </Shell>
  )
}

/** A tap counter. The ring sits at the bottom so one thumb can reach it, however long the text is. */
function Counter({ title, steps: short, full, reward, onDone }: { title: string; steps: Step[]; full?: Step[]; reward?: { text: Record<Lang, string>; ref: Record<Lang, string> }; onDone: () => void }) {
  const { t, lang, close } = useApp()
  const [i, setI] = useState(0), [n, setN] = useState(0), [long, setLong] = useState(false)
  const steps = long && full ? full : short
  const d = steps[i]
  const tap = () => {
    navigator.vibrate?.(n + 1 === d.count ? 30 : 8)
    if (n + 1 < d.count) return setN(n + 1)
    if (i === steps.length - 1) onDone()
    setI(i + 1); setN(0)
  }
  /** On to the next one, finished or not. */
  const skip = () => { if (i === steps.length - 1) onDone(); setI(i + 1); setN(0) }
  const undo = () => { if (n > 0) setN(n - 1); else if (i > 0) { setI(i - 1); setN(steps[i - 1].count - 1) } }
  if (!d) return <Shell title={title} foot={<button class="go" onClick={close}>{t('done')}</button>}><div class="end"><h2>{t('adhkarEnd')}</h2>{reward && <><p class="reward">{reward.text[lang]}</p><p class="src">{reward.ref[lang]}</p></>}</div><Draft /></Shell>
  const R = 92, C = 2 * Math.PI * R, q = d.quran ? quranById(d.quran) : null
  return (
    <Shell title={title} step={i} steps={steps.length} foot={<div class="count">
      <button class="quiet" onClick={undo} disabled={i + n === 0}>{t('undo')}</button>
      <button class="ring" onClick={tap} aria-label={`${t('tapCount')} ${n}/${d.count}`}>
        <svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r={R} /><circle cx="100" cy="100" r={R} class="fill" style={{ strokeDasharray: C, strokeDashoffset: C * (1 - n / d.count) }} /></svg>
        <b>{num(d.count - n, lang)}</b>
      </button><button class="quiet skip" onClick={skip}>{t(i === steps.length - 1 ? 'finish' : 'next')}</button></div>}>
      {full && i + n === 0 && <div class="chips pick">{[false, true].map((x) => <button key={String(x)} aria-pressed={long === x} onClick={() => setLong(x)}>{t(x ? 'full' : 'short', { n: (x ? full : short).length })}</button>)}</div>}
      <div class="dhikr" key={i}>
        {d.cue && <p class="hint">{d.cue[lang]}</p>}
        {q ? <Passage_ p={q} /> : <p class="dhikr-ar" lang="ar" dir="rtl">{d.ar}</p>}
        {lang === 'en' && <p class="read">{d.en}</p>}
        <p class="src">{d.ref[lang]}{lang === 'en' && !q && `. ${t('ourWords')}.`}</p>
      </div>
      <Draft />
    </Shell>
  )
}
export function AfterPrayer({ prayer }: { prayer: Prayer }) {
  const { t, now } = useApp()
  return <Counter title={t('afterPrayer', { p: t(prayer) })} steps={AFTER_PRAYER} full={fullAfterPrayer(prayer === 'fajr')} reward={{ text: AFTER_PRAYER_REWARD, ref: AFTER_PRAYER_REWARD.ref }} onDone={() => updateDay(now.day, (x) => ({ ...x, adhkar: once(x.adhkar, prayer) }))} />
}
/** Morning, evening or bedtime: the whole set on one page, counted while scrolling down. */
export function DhikrSet({ id }: { id: SetId }) {
  const { t, now, close } = useApp(), [long, setLong] = useState(false), [, bump] = useState(0)
  const short = inSet(id), full = fullSet(id), list = long ? full : short, left = list.filter((d) => !fullOf(now.day, id, d)).length
  const finish = () => { updateDay(now.day, (x) => ({ ...x, sets: once(x.sets, id) })); close() }
  return (
    <Shell title={t(`s_${id}` as Key)} still step={list.length - left - 1} steps={list.length} foot={<button class="go" onClick={finish}>{t('setDone')}</button>}>
      {full.length > short.length && <div class="chips pick">{[false, true].map((x) => <button key={String(x)} aria-pressed={long === x} onClick={() => setLong(x)}>{t(x ? 'full' : 'short', { n: (x ? full : short).length })}</button>)}</div>}
      {list.map((d) => <DhikrCard key={d.id} d={d} scope={id} onCount={() => bump((n) => n + 1)} />)}
      <Draft />
    </Shell>
  )
}
export function Say({ id }: { id: string }) {
  const { t, now } = useApp()
  const d = dhikrById(id)
  return <Counter title={t(`g_${d.group}` as Key)} steps={stepsOf(d)} reward={d.reward && { text: d.reward, ref: d.ref }} onDone={() => updateDay(now.day, (x) => ({ ...x, said: once(x.said, id) }))} />
}

/** The evening: today's plan to tick, a line about the day, and a plan for tomorrow. */
export function Close() {
  const { t, now, close, s, lang } = useApp(), next = addDays(now.day, 1), today = s.days[now.day]?.plan
  const [note, setNote] = useState(s.days[now.day]?.note ?? ''), [after, setAfter] = useState<Prayer>('fajr'), [plan, setPlan] = useState<PlanItem[]>(s.days[next]?.plan ?? [])
  const save = () => {
    updateDay(now.day, (d) => ({ ...d, closed: true, note: note.trim() || undefined }))
    updateDay(next, (d) => ({ ...d, plan: plan.length ? plan : undefined }))
    syncReminders(); close()
  }
  return (
    <Shell title={t('closeTask')} foot={<button class="go" onClick={save}>{t('closeBtn')}</button>}>
      {!!today?.length && <section class="block-end"><h2>{t('planToday')}</h2><p class="hint">{t('planTodayB')}</p><PlanList day={now.day} plan={today} /></section>}
      <label class="field"><h2>{t('closeQ')}</h2><textarea rows={3} maxLength={300} value={note} dir="auto" placeholder={t('optional')} onInput={(e) => setNote(e.currentTarget.value)} /></label>
      <h2>{t('planQ')}</h2><p class="hint">{t('planHow')}</p>
      <fieldset class="chips"><legend>{t('ifI')}</legend>{PRAYERS.map((p) => { const n = plan.filter((x) => x.after === p).length; return <button type="button" key={p} aria-pressed={after === p} class={n ? 'has' : ''} onClick={() => setAfter(p)}>{t(p)}{n > 0 && <i>{num(n, lang)}</i>}</button> })}</fieldset>
      <fieldset class="chips"><legend>{t('thenI')}</legend>{ACTS.map((a) => <button type="button" key={a} aria-pressed={plan.some((x) => x.after === after && x.act === a)} onClick={() => setPlan(togglePlan(plan, after, a))}>{t(`a_${a}` as Key)}</button>)}</fieldset>
      <h2 class="gap-top">{t('planTomorrow')}</h2>
      {plan.length ? <PlanList day={next} plan={plan} fixed /> : <p class="hint">{t('planNone')}</p>}
      <CloseReminder />
    </Shell>
  )
}
/** The tafsir of one passage, or its translation in English. */
export function Tafsir({ id }: { id: string }) {
  const { t, lang } = useApp(), p = passageById(id)
  return <Shell title={label(p, lang, t)}><Meaning p={p} title={t(lang === 'ar' ? 'tafsirOf' : 'meaning')} /><Draft /></Shell>
}
