import { useState } from 'preact/hooks'
import { CITIES } from '../lib/cities'
import { EDITIONS, passageById, PASSAGES } from '../lib/content'
import { clock as fmt, num, type Key, type Lang } from '../lib/i18n'
import { dueTrees, last30, pickTask, RAWATIB, claim } from '../lib/model'
import { eraseAll, once, saveFailed, update, updateDay } from '../lib/store'
import { prayerOf, type Window } from '../lib/time'
import { useApp } from '../ui/ctx'
import { Palm } from '../ui/Palm'
import { Sky } from '../ui/Sky'
import { Draft } from '../ui/Shell'
import { dayName, nameOf, rangeOf } from './flows'

export function Today() {
  const { s, t, lang, now, city, open } = useApp()
  const task = pickTask(s, now.window, now.day), d = s.days[now.day] ?? {}, prayer = prayerOf(now.window)
  const at = fmt(now.next.at, city.tz, lang)
  const plan = s.plan?.for === now.day ? s.plan : undefined
  const p = 'id' in task ? passageById(task.id) : undefined
  const hasRawatib = RAWATIB.filter((r) => r.prayer === prayer), doneRak = (d.rawatib?.length ?? 0) * 2
  return (
    <main class="today">
      <Sky />
      {saveFailed && <p class="warn" role="alert">{t('saveFail')}</p>}
      <section class="task">
        {task.kind === 'rest' ? <>
          <h1>{task.closed ? t('closedT') : t('restT')}</h1>
          <p>{task.closed || now.next.prayer === 'fajr' ? t('closedB', { t: at }) : t('restB', { p: t(now.next.prayer), t: at })}</p>
        </> : <>
          <p class="when">{t(`w_${now.window}` as Key)}</p>
          <h1>{t(`${task.kind}Task` as Key)}</h1>
          {p && <p class="what">{nameOf(p, lang)} {rangeOf(p, t)}</p>}
          <button class="go" onClick={() => open(task.kind === 'close' ? { kind: 'close' } : { kind: task.kind, id: (task as { id: string }).id })}>{t(`${task.kind}Btn` as Key)}</button>
        </>}
        {plan && <p class="planline">{t('planLine', { p: t(plan.after), a: t(`a_${plan.act}` as Key) })}</p>}
      </section>
      <section class="with">
        <h2>{t('afterPrayer', { p: t(prayer) })}</h2>
        <button class={`row${d.adhkar?.includes(prayer) ? ' did' : ''}`} onClick={() => open({ kind: 'adhkar', prayer })}>
          <span>{d.adhkar?.includes(prayer) ? t('adhkarDone') : t('adhkar')}</span><Chevron />
        </button>
        {hasRawatib.map((r) => {
          const on = !!d.rawatib?.includes(r.id)
          return <label key={r.id} class="row"><span>{t(r.when, { p: t(r.prayer) })}</span><input type="checkbox" checked={on} onChange={() => updateDay(now.day, (x) => ({ ...x, rawatib: on ? x.rawatib!.filter((y) => y !== r.id) : once(x.rawatib, r.id) }))} /></label>
        })}
        <p class="src">{t('rawatib')}: {t('rakahs', { n: doneRak })}. {t('rawatibSrc')}.</p>
      </section>
      <Draft />
    </main>
  )
}
const Chevron = () => <svg viewBox="0 0 24 24" class="chev" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>

export function Garden() {
  const { s, t, lang, now, open } = useApp()
  const [sel, setSel] = useState<string | null>(null)
  const due = new Set(dueTrees(s, now.day)), planted = PASSAGES.filter((p) => s.trees[p.id]), rest = PASSAGES.filter((p) => !s.trees[p.id])
  const room = Math.max(0, ...planted.map((p) => s.trees[p.id].stage))
  const cur = sel ? passageById(sel) : null, tree = sel ? s.trees[sel] : null
  return (
    <main class="garden">
      <h1>{t('garden')}</h1>
      {planted.length === 0 ? <div class="end"><Palm stage={0} health={1} /><h2>{t('gardenEmpty')}</h2><p>{t('gardenEmptyB')}</p></div> : <>
        <p class="hint">{t('gardenHow')}</p>
        <ul class="grove">{planted.map((p) => (
          <li key={p.id}><button aria-expanded={sel === p.id} class={sel === p.id ? 'sel' : ''} onClick={() => setSel(sel === p.id ? null : p.id)}>
            <Palm stage={s.trees[p.id].stage} health={s.trees[p.id].health} seed={p.surah + p.from} room={room} />
            <span>{nameOf(p, lang)}</span>{rangeOf(p, t) && <small>{num(`${p.from}–${p.to}`, lang)}</small>}{due.has(p.id) && <em>{t('dueNow')}</em>}
          </button></li>))}</ul></>}
      {cur && tree && <section class="sheet" aria-live="polite">
        <h2>{nameOf(cur, lang)} {rangeOf(cur, t)}</h2>
        <dl><dt>{t('lastRecall')}</dt><dd>{tree.health === null ? t('notYet') : num(Math.round(tree.health * 100), lang) + (lang === 'ar' ? '٪' : '%')}</dd><dt>{t('nextReview')}</dt><dd>{dayName(tree.due, now.day, t, lang)}</dd></dl>
        <button class="go" onClick={() => open({ kind: 'recall', id: cur.id })}>{t('reciteNow')}</button>
        <div class="two"><button class="line" onClick={() => open({ kind: 'practice', id: cur.id })}>{t('practiseIt')}</button><button class="line" onClick={() => open({ kind: 'learn', id: cur.id })}>{t('readIt2')}</button></div>
      </section>}
      {rest.length > 0 && <section class="with"><h2>{t('notPlanted')}</h2>{rest.map((p) => <button key={p.id} class="row" onClick={() => open({ kind: 'learn', id: p.id })}><span>{nameOf(p, lang)} {rangeOf(p, t)}</span><Chevron /></button>)}</section>}
      <Draft />
    </main>
  )
}

const LangPick = () => { const { lang } = useApp(); return <div class="chips">{(['ar', 'en'] as Lang[]).map((l) => <button key={l} lang={l} aria-pressed={lang === l} onClick={() => update((s) => ({ ...s, lang: l }))}>{l === 'ar' ? 'العربية' : 'English'}</button>)}</div> }
const CityPick = () => { const { s, t, lang } = useApp(); return <label class="field"><span>{t('yourCity')}</span><select value={s.city} onChange={(e) => { const city = e.currentTarget.value; update((x) => ({ ...x, city })) }}>{CITIES.map((c) => <option key={c.id} value={c.id}>{c.name[lang]}</option>)}</select></label> }

export function Me({ preview, setPreview }: { preview: Window | null; setPreview: (w: Window | null) => void }) {
  const { s, t, now } = useApp()
  const [text, setText] = useState(''), [ask, setAsk] = useState(false)
  const m = last30(s, now.day)
  const add = (e: Event) => { e.preventDefault(); const v = text.trim(); if (!v) return; update((x) => ({ ...x, deeds: [{ id: Date.now(), day: now.day, text: v }, ...x.deeds] })); setText('') }
  return (
    <main class="me">
      <h1>{t('meter', { n: m.filter(Boolean).length })}</h1>
      <div class="meter" role="img" aria-label={t('meter', { n: m.filter(Boolean).length })}>{m.map((on, i) => <i key={i} class={on ? 'on' : ''} />)}</div>
      <p class="hint">{t('meterB')}</p>
      <section><h2>{t('deeds')}</h2><p class="hint">{t('deedsB')}</p>
        <form class="add" onSubmit={add}><input value={text} maxLength={120} dir="auto" placeholder={t('deedPh')} aria-label={t('deedPh')} onInput={(e) => setText(e.currentTarget.value)} /><button class="line">{t('add')}</button></form>
        <ul class="deeds">{s.deeds.map((d) => <li key={d.id}><span dir="auto">{d.text}</span><button class="quiet" aria-label={`${t('remove')}: ${d.text}`} onClick={() => update((x) => ({ ...x, deeds: x.deeds.filter((y) => y.id !== d.id) }))}>{t('remove')}</button></li>)}</ul></section>
      <section><h2>{t('settings')}</h2><LangPick /><CityPick /><p class="hint">{t('timesNote')}</p>
        <label class="field"><span>{t('preview')}</span><select value={preview ?? ''} onChange={(e) => setPreview((e.currentTarget.value || null) as Window | null)}><option value="">{t('realTime')}</option>{(['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as Window[]).map((w) => <option key={w} value={w}>{t(`w_${w}` as Key)}</option>)}</select></label></section>
      <section><h2>{t('sources')}</h2>{(['srcText', 'srcAr', 'srcEn', 'srcAudio'] as Key[]).map((k) => <p key={k} class="note">{t(k, { v: EDITIONS.en.version ?? '' })}</p>)}</section>
      <section><p class="hint">{t('privacy')}</p>
        {ask ? <div class="danger"><p>{t('eraseQ')}</p><div class="two"><button class="line" onClick={() => setAsk(false)}>{t('cancel')}</button><button class="line red" onClick={eraseAll}>{t('eraseYes')}</button></div></div> : <button class="line red" onClick={() => setAsk(true)}>{t('erase')}</button>}</section>
      <Draft />
    </main>
  )
}

export function Welcome() {
  const { t, lang, now } = useApp()
  const [step, setStep] = useState(0), [known, setKnown] = useState<string[]>([])
  const start = () => update((s) => ({ ...s, ready: true, trees: Object.fromEntries(known.map((id) => [id, claim(now.day)])) }))
  return (
    <div class="welcome">
      <Sky />
      {step === 0 ? <div class="body"><h1>{t('hi')}</h1><p class="lead">{t('hi2')}</p><LangPick /><CityPick /><p class="hint">{t('cityWhy')}</p></div>
        : <div class="body"><h1>{t('known')}</h1><p class="hint">{t('knownWhy')}</p><div class="known">{PASSAGES.map((p) => { const on = known.includes(p.id); return <label key={p.id} class="row"><span>{nameOf(p, lang)} {rangeOf(p, t)}</span><input type="checkbox" checked={on} onChange={() => setKnown(on ? known.filter((x) => x !== p.id) : [...known, p.id])} /></label> })}</div><p class="hint">{t('privacy')}</p></div>}
      <div class="foot">{step > 0 && <button class="quiet" onClick={() => setStep(0)}>{t('back')}</button>}<button class="go" onClick={() => (step ? start() : setStep(1))}>{step ? t('start') : t('next')}</button></div>
    </div>
  )
}
