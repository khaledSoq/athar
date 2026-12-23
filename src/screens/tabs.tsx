import { useState } from 'preact/hooks'
import { AFTER_PRAYER_REWARD, DHIKR, EDITIONS, findDhikr, GROUPS, inSet, opening, passageById, PASSAGES, quranById, type Dhikr, type Group } from '../lib/content'
import { clock as fmt, num, type Key, type Lang } from '../lib/i18n'
import { claim, dhikrOfDay, dueTrees, isReturn, last30, nextSet, openSet, pickTask, RAWATIB } from '../lib/model'
import { eraseAll, once, saveFailed, update, updateDay } from '../lib/store'
import { prayerOf, timesFor, addDays, type Window } from '../lib/time'
import { useApp } from '../ui/ctx'
import { Palm } from '../ui/Palm'
import { Sky } from '../ui/Sky'
import { Draft, Sheet } from '../ui/Shell'
import { DhikrCard } from '../ui/Tap'
import { Passage_ } from '../ui/Quran'
import { usePage } from '../ui/page'
import { dayName, nameOf, rangeOf } from './flows'
import { DayPage, Deeds, fullDate, PlanList } from './log'
import { Feedback, PlacePick, Reminders } from './settings'

export function Today() {
  const { s, t, lang, now, city, open } = useApp()
  const task = pickTask(s, now.window, now.day), d = s.days[now.day] ?? {}, prayer = prayerOf(now.window)
  const at = fmt(now.next.at, city.tz, lang)
  const plan = d.plan, ahead = s.days[addDays(now.day, 1)]?.plan
  const p = 'id' in task ? passageById(task.id) : undefined
  const hasRawatib = RAWATIB.filter((r) => r.prayer === prayer), doneRak = (d.rawatib?.length ?? 0) * 2
  const set = openSet(now.window), one = dhikrOfDay(now.day), soon = nextSet(now.window)
  const soonAt = soon.at === 'fajr' ? timesFor(addDays(now.day, 1), city).fajr : now.times[soon.at]
  const back = isReturn(s, now.day) ? RETURN : null
  return (
    <main class="today">
      <Sky />
      {saveFailed && <p class="warn" role="alert">{t('saveFail')}</p>}
      {back && <section class="return">
        <h2>{t('returnT')}</h2>
        <Passage_ p={back} />
        {lang === 'en' && <p class="read">{back.ayat[0].en.text.replace(/\[\d+\]/g, '')}</p>}
        <p class="src">{nameOf(back, lang)} {num(53, lang)}</p>
        <p>{t('returnB')}</p>
      </section>}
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
      </section>
      {!d.closed && !!plan?.length && <section class="with planned"><h2>{t('planToday')}</h2><p class="hint">{t('planTodayB')}</p><PlanList day={now.day} plan={plan} /></section>}
      {d.closed && <section class="with planned">{!!ahead?.length && <><h2>{t('planTomorrow')}</h2><PlanList day={addDays(now.day, 1)} plan={ahead} fixed /></>}<button class="line" onClick={() => open({ kind: 'close' })}>{t(ahead?.length ? 'planEdit' : 'planAdd')}</button></section>}
      <section class="with">
        <h2>{t('openNow')}</h2>
        <Door title={t('afterPrayer', { p: t(prayer) })} reward={AFTER_PRAYER_REWARD[lang]} src={AFTER_PRAYER_REWARD.ref[lang]} did={!!d.adhkar?.includes(prayer)} go={() => open({ kind: 'adhkar', prayer })} />
        {set && <Door title={t(`s_${set}` as Key)} reward={lead(set).reward?.[lang]} src={lead(set).ref[lang]} did={!!d.sets?.includes(set)} go={() => open({ kind: 'set', id: set })} />}
        <Door title={t('ofDay')} text={one.units[0].quran ? undefined : one.units[0].ar} reward={one.reward?.[lang]} src={one.ref[lang]} did={!!d.said?.includes(one.id)} go={() => open({ kind: 'say', id: one.id })} />
        <p class="hint later">{t('nextDoor', { s: t(`s_${soon.id}` as Key), p: t(soon.at), t: fmt(soonAt, city.tz, lang) })}</p>
      </section>
      {hasRawatib.length > 0 && <section class="with sunnah">
        <h2>{t('rawatib')}</h2>
        {hasRawatib.map((r) => {
          const on = !!d.rawatib?.includes(r.id)
          return <label key={r.id} class="row"><span>{t(r.when, { p: t(r.prayer) })}</span><input type="checkbox" checked={on} onChange={() => updateDay(now.day, (x) => ({ ...x, rawatib: on ? x.rawatib!.filter((y) => y !== r.id) : once(x.rawatib, r.id) }))} /></label>
        })}
        <p class="src">{t('rakahs', { n: doneRak })}. {t('rawatibSrc')}.</p>
      </section>}
      <Draft />
    </main>
  )
}
/** The ayah without the section mark that the mushaf prints before it. */
const RETURN = (() => { const p = quranById('return'); return { ...p, ayat: p.ayat.map((a) => ({ ...a, text: a.text.replace(/^\u06de\s*/, '') })) } })()
/** The set's own short reward line: the bedtime guardian, the "nothing better" hadith for the two ends of the day. */
const lead = (set: 'morning' | 'evening' | 'sleep') => inSet(set).find((x) => x.id === (set === 'sleep' ? 'kursi' : 'hundred'))!
function Door({ title, text, reward, src, did, go }: { title: string; text?: string; reward?: string; src: string; did: boolean; go: () => void }) {
  const { t } = useApp()
  return <button class={`row door${did ? ' did' : ''}`} onClick={go}><span><b>{title}</b>{text && <i lang="ar" dir="rtl">{text}</i>}{reward && <q>{reward}</q>}<small>{src}</small></span>{did ? <em>{t('saidIt')}</em> : <Chevron />}</button>
}
export const Chevron = () => <svg viewBox="0 0 24 24" class="chev" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>

export function Garden({ back }: { back?: preact.ComponentChildren }) {
  const { s, t, lang, now, open } = useApp()
  const [sel, setSel, up] = usePage<string>('palm')
  const due = new Set(dueTrees(s, now.day)), planted = PASSAGES.filter((p) => s.trees[p.id]), rest = PASSAGES.filter((p) => !s.trees[p.id])
  const room = Math.max(0, ...planted.map((p) => s.trees[p.id].stage))
  const cur = sel ? passageById(sel) : null, tree = sel ? s.trees[sel] : null
  return (
    <main class="garden">{back}
      <h1>{t('garden')}</h1>
      {planted.length === 0 ? <div class="end"><Palm stage={0} health={1} /><h2>{t('gardenEmpty')}</h2><p>{t('gardenEmptyB')}</p></div> : <>
        <p class="hint">{t('gardenHow')} {t('palmNote')}</p>
        <ul class="grove">{planted.map((p) => (
          <li key={p.id}><button aria-haspopup="dialog" class={sel === p.id ? 'sel' : ''} onClick={() => setSel(p.id, 'still')}>
            <Palm stage={s.trees[p.id].stage} health={s.trees[p.id].health} seed={p.surah + p.from} room={room} />
            <span>{nameOf(p, lang)}</span>{rangeOf(p, t) && <small>{num(`${p.from}–${p.to}`, lang)}</small>}{due.has(p.id) && <em>{t('dueNow')}</em>}
          </button></li>))}</ul></>}
      {cur && tree && <Sheet title={`${nameOf(cur, lang)} ${rangeOf(cur, t)}`.trim()} onClose={up}>
        <dl><dt>{t('lastRecall')}</dt><dd>{tree.health === null ? t('notYet') : num(Math.round(tree.health * 100), lang) + (lang === 'ar' ? '٪' : '%')}</dd><dt>{t('nextReview')}</dt><dd>{dayName(tree.due, now.day, t, lang)}</dd></dl>
        <button class="go" onClick={() => open({ kind: 'recall', id: cur.id })}>{t('reciteNow')}</button>
        <div class="two"><button class="line" onClick={() => open({ kind: 'practice', id: cur.id })}>{t('practiseIt')}</button><button class="line" onClick={() => open({ kind: 'tafsir', id: cur.id })}>{t('tafsirBtn')}</button></div>
        <button class="line wide" onClick={() => open({ kind: 'learn', id: cur.id })}>{t('readIt2')}</button>
      </Sheet>}
      {rest.length > 0 && <section class="with"><h2>{t('notPlanted')}</h2>{rest.map((p) => <button key={p.id} class="row" onClick={() => open({ kind: 'learn', id: p.id })}><span>{nameOf(p, lang)} {rangeOf(p, t)}</span><Chevron /></button>)}</section>}
      <Draft />
    </main>
  )
}

/** What a dhikr is called in a list: its opening words. */
export const label = (d: Dhikr) => { const u = d.units[0]; return !u ? null : u.quran ? (d.units.length > 1 ? 'الإخلاص والفلق والناس' : u.quran === 'kursi' ? 'آية الكرسي' : u.quran === 'baqarah-end' ? 'آخر آيتين من سورة البقرة' : 'سورة الإخلاص') : opening(u.ar!) }
/** Folded, for a dhikr that belongs to a lesson or sits among the duas. It opens and counts in place. */
export const List = ({ of }: { of: Dhikr[] }) => {
  const { lang } = useApp()
  return <>{of.map((d) => <details key={d.id} class="dh"><summary><span>{label(d) && <b lang="ar" dir="rtl">{label(d)}</b>}<small class={label(d) ? '' : 'big'}>{d.cue[lang]}</small></span><Chevron /></summary><DhikrCard d={d} /></details>)}</>
}
/** Every dhikr in the app, by occasion or by search. Always open, whatever the time. */
export function Library() {
  const { t, lang } = useApp()
  const [group, pick, up] = usePage<Group>('group'), [q, setQ] = useState('')
  const hits = findDhikr(q)
  if (group) return (
    <main class="garden">
      <button class="line back" onClick={up}>{t('occasions')}</button>
      <h1>{t(`g_${group}` as Key)}</h1>
      {group === 'daily' && <p class="src">{t('timing')}</p>}
      {group === 'salah' && <p class="hint">{t('salahNote')}</p>}
      <section class="with cards">{DHIKR.filter((d) => d.group === group).map((d) => <DhikrCard key={d.id} d={d} />)}</section>
      <p class="src">{t('gradeNote')}</p>
      <Draft />
    </main>
  )
  return (
    <main class="garden">
      <h1>{t('dhikr')}</h1><p class="hint">{t('dhikrIntro')}</p>
      <input class="find" type="search" value={q} dir="auto" placeholder={t('find')} aria-label={t('find')} onInput={(e) => setQ(e.currentTarget.value)} />
      {q.trim() ? <section class="with cards"><p class="hint" role="status">{hits.length ? t('found', { n: hits.length }) : t('noHit')}</p>{hits.map((d) => <DhikrCard key={d.id} d={d} />)}</section>
        : <section class="with">{GROUPS.map((g) => <button key={g} class="row" onClick={() => pick(g)}><span>{t(`g_${g}` as Key)}</span><span class="tail">{num(DHIKR.filter((d) => d.group === g).length, lang)}<Chevron /></span></button>)}</section>}
      <p class="src">{t('gradeNote')}</p>
      <Draft />
    </main>
  )
}

const LangPick = () => { const { lang } = useApp(); return <div class="chips">{(['ar', 'en'] as Lang[]).map((l) => <button key={l} lang={l} aria-pressed={lang === l} onClick={() => update((s) => ({ ...s, lang: l }))}>{l === 'ar' ? 'العربية' : 'English'}</button>)}</div> }

export function Me({ preview, setPreview }: { preview: Window | null; setPreview: (w: Window | null) => void }) {
  const { s, t, lang, now } = useApp()
  const [ask, setAsk] = useState(false), [day, goDay, up] = usePage<string>('day')
  if (day) return <DayPage day={day} go={(x) => goDay(x, 'replace')} up={up} />
  const m = last30(s, now.day), date = (i: number) => addDays(now.day, i - 29)
  return (
    <main class="me">
      <h1>{t('meter', { n: m.filter(Boolean).length })}</h1>
      <div class="meter">{m.map((on, i) => <button key={i} class={on ? 'on' : ''} aria-label={fullDate(date(i), lang)} onClick={() => goDay(date(i))}><i /></button>)}</div>
      <p class="hint">{t('meterTap')} {t('meterB')}</p>
      <Deeds />
      <section><h2>{t('settings')}</h2><LangPick /><PlacePick /><p class="hint">{t('timesNote')}</p>
        <label class="field"><span>{t('preview')}</span><select value={preview ?? ''} onChange={(e) => setPreview((e.currentTarget.value || null) as Window | null)}><option value="">{t('realTime')}</option>{(['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as Window[]).map((w) => <option key={w} value={w}>{t(`w_${w}` as Key)}</option>)}</select></label></section>
      <Reminders />
      <Feedback />
      <section><h2>{t('sources')}</h2>{(['srcText', 'srcAr', 'srcEn', 'srcAudio', 'srcLessons'] as Key[]).map((k) => <p key={k} class="note">{t(k, { v: EDITIONS.en.version ?? '' })}</p>)}</section>
      <section><p class="hint">{t('privacy')} <a class="link" href="./privacy.html">{t('privacyMore')}</a></p>
        {ask ? <div class="danger"><p>{t('eraseQ')}</p><div class="two"><button class="line" onClick={() => setAsk(false)}>{t('cancel')}</button><button class="line red" onClick={eraseAll}>{t('eraseYes')}</button></div></div> : <button class="line red" onClick={() => setAsk(true)}>{t('erase')}</button>}</section>
      <Draft />
    </main>
  )
}

export function Welcome() {
  const { t, lang, now } = useApp()
  const [step, setStep] = useState(0), [known, setKnown] = useState<string[]>([])
  const start = () => { update((s) => ({ ...s, ready: true, trees: Object.fromEntries(known.map((id) => [id, claim(now.day)])) })); scrollTo(0, 0) }
  return (
    <div class="welcome">
      <Sky />
      {step === 0 ? <div class="body"><h1>{t('hi')}</h1><p class="lead">{t('hi2')}</p><LangPick /><PlacePick /><p class="hint">{t('cityWhy')}</p></div>
        : <div class="body"><h1>{t('known')}</h1><p class="hint">{t('knownWhy')}</p><div class="known">{PASSAGES.map((p) => { const on = known.includes(p.id); return <label key={p.id} class="row"><span>{nameOf(p, lang)} {rangeOf(p, t)}</span><input type="checkbox" checked={on} onChange={() => setKnown(on ? known.filter((x) => x !== p.id) : [...known, p.id])} /></label> })}</div><p class="hint">{t('privacy')}</p></div>}
      <div class="foot">{step > 0 && <button class="quiet" onClick={() => setStep(0)}>{t('back')}</button>}<button class="go" onClick={() => (step ? start() : setStep(1))}>{step ? t('start') : t('next')}</button></div>
    </div>
  )
}
