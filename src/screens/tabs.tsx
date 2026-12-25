import { useState } from 'preact/hooks'
import { AFTER_PRAYER_REWARD, DHIKR, EDITIONS, findDhikr, GROUPS, inSet, opening, quranById, type Dhikr, type Group } from '../lib/content'
import { ORDER, palmById, partById, surahName } from '../lib/garden'
import { clock as fmt, num, type Key, type Lang } from '../lib/i18n'
import { claimAll, dhikrOfDay, isReturn, last30, nextSet, openSet, pickTask, RAWATIB } from '../lib/model'
import { eraseAll, once, saveFailed, update, updateDay } from '../lib/store'
import { prayerOf, timesFor, addDays, type Window } from '../lib/time'
import { useApp } from '../ui/ctx'
import { Sky } from '../ui/Sky'
import { Draft } from '../ui/Shell'
import { DhikrCard } from '../ui/Tap'
import { Passage_ } from '../ui/Quran'
import { usePage } from '../ui/page'
import { palmTitle, partTitle } from './flows'
import { DayPage, Deeds, fullDate, PlanList } from './log'
import { Feedback, PlacePick, Reminders } from './settings'

const PERSON = 'M12 12a4 4 0 1 0 0-8a4 4 0 0 0 0 8M4.500 20c1-4 4-5.500 7.500-5.500s6.500 1.500 7.500 5.500'
export function Today({ me }: { me: () => void }) {
  const { s, t, lang, now, city, open } = useApp()
  const task = pickTask(s, now.window, now.day), d = s.days[now.day] ?? {}, prayer = prayerOf(now.window)
  const at = fmt(now.next.at, city.tz, lang)
  const plan = d.plan, ahead = s.days[addDays(now.day, 1)]?.plan
  const part = task.kind === 'learn' || task.kind === 'practice' ? partById(task.id) : task.kind === 'recall' && task.ids.length === 1 ? partById(task.ids[0]) : undefined
  const what = part ? partTitle(part, lang, t) : task.kind === 'recall' ? palmTitle(palmById(partById(task.ids[0])!.palm)!, lang, t) : ''
  const hasRawatib = RAWATIB.filter((r) => r.prayer === prayer), doneRak = (d.rawatib?.length ?? 0) * 2
  const set = openSet(now.window), one = dhikrOfDay(now.day), soon = nextSet(now.window)
  const soonAt = soon.at === 'fajr' ? timesFor(addDays(now.day, 1), city).fajr : now.times[soon.at]
  const back = isReturn(s, now.day) ? RETURN : null
  return (
    <main class="today">
      <Sky />
      <button class="me-btn" onClick={me}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={PERSON} /></svg>{t('me')}</button>
      {saveFailed && <p class="warn" role="alert">{t('saveFail')}</p>}
      {back && <section class="return">
        <h2>{t('returnT')}</h2>
        <Passage_ p={back} />
        {lang === 'en' && <p class="read">{back.ayat[0].en.text.replace(/\[\d+\]/g, '')}</p>}
        <p class="src">{surahName(39)[lang]} {num(53, lang)}</p>
        <p>{t('returnB')}</p>
      </section>}
      <section class="task">
        {task.kind === 'rest' ? <>
          <h1>{task.closed ? t('closedT') : t('restT')}</h1>
          <p>{task.closed || now.next.prayer === 'fajr' ? t('closedB', { t: at }) : t('restB', { p: t(now.next.prayer), t: at })}</p>
        </> : <>
          <p class="when">{t(`w_${now.window}` as Key)}</p>
          <h1>{t(`${task.kind}Task` as Key)}</h1>
          {what && <p class="what">{what}</p>}
          <button class="go" onClick={() => open(task)}>{t(`${task.kind}Btn` as Key)}</button>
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

export function Me({ preview, setPreview, up: home }: { preview: Window | null; setPreview: (w: Window | null) => void; up: () => void }) {
  const { s, t, lang, now } = useApp()
  const [ask, setAsk] = useState(false), [day, goDay, up] = usePage<string>('day')
  if (day) return <DayPage day={day} go={(x) => goDay(x, 'replace')} up={up} />
  const m = last30(s, now.day), date = (i: number) => addDays(now.day, i - 29)
  return (
    <main class="me">
      <button class="line back" onClick={home}>{t('backToday')}</button>
      <h1>{t('meter', { n: m.filter(Boolean).length })}</h1>
      <div class="meter">{m.map((on, i) => <button key={i} class={on ? 'on' : ''} aria-label={fullDate(date(i), lang)} onClick={() => goDay(date(i))}><i /></button>)}</div>
      <p class="hint">{t('meterTap')} {t('meterB')}</p>
      <Deeds />
      <section><h2>{t('settings')}</h2><LangPick /><PlacePick /><p class="hint">{t('timesNote')}</p>
        <label class="field"><span>{t('preview')}</span><select value={preview ?? ''} onChange={(e) => setPreview((e.currentTarget.value || null) as Window | null)}><option value="">{t('realTime')}</option>{(['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as Window[]).map((w) => <option key={w} value={w}>{t(`w_${w}` as Key)}</option>)}</select></label></section>
      <Reminders />
      <Feedback />
      <section><h2>{t('sources')}</h2>{(['srcText', 'srcPages', 'srcAr', 'srcEn', 'srcGloss', 'srcAudio', 'srcLessons'] as Key[]).map((k) => <p key={k} class="note">{t(k, { v: EDITIONS.en.version ?? '' })}</p>)}</section>
      <section><p class="hint">{t('privacy')} <a class="link" href="./privacy.html">{t('privacyMore')}</a></p>
        {ask ? <div class="danger"><p>{t('eraseQ')}</p><div class="two"><button class="line" onClick={() => setAsk(false)}>{t('cancel')}</button><button class="line red" onClick={eraseAll}>{t('eraseYes')}</button></div></div> : <button class="line red" onClick={() => setAsk(true)}>{t('erase')}</button>}</section>
      <Draft />
    </main>
  )
}

/** Al-Fatihah and juz Amma, from an-Nas back. The rest can be added in the garden. */
const KNOWN = ORDER.filter((p) => p.juz === 30 || p.surah === 1)
export function Welcome() {
  const { t, lang, now } = useApp()
  const [step, setStep] = useState(0), [known, setKnown] = useState<string[]>([]), [more, setMore] = useState(false)
  const start = () => { update((s) => ({ ...s, ready: true, trees: claimAll({}, KNOWN.filter((p) => known.includes(p.id)).flatMap((p) => p.parts.map((x) => x.id)), now.day) })); scrollTo(0, 0) }
  return (
    <div class="welcome">
      <Sky />
      {step === 0 ? <div class="body"><h1>{t('hi')}</h1><p class="lead">{t('hi2')}</p><LangPick /><PlacePick /><p class="hint">{t('cityWhy')}</p></div>
        : <div class="body"><h1>{t('known')}</h1><p class="hint">{t('knownWhy')}</p><div class="known">{(more ? KNOWN : KNOWN.slice(0, 13)).map((p) => { const on = known.includes(p.id); return <label key={p.id} class="row"><span>{palmTitle(p, lang, t)}</span><input type="checkbox" checked={on} onChange={() => setKnown(on ? known.filter((x) => x !== p.id) : [...known, p.id])} /></label> })}</div>{!more && <button class="line wide" onClick={() => setMore(true)}>{t('knownMore')}</button>}<p class="hint later">{t('knownRest')} {t('privacy')}</p></div>}
      <div class="foot">{step > 0 && <button class="quiet" onClick={() => setStep(0)}>{t('back')}</button>}<button class="go" onClick={() => (step ? start() : setStep(1))}>{step ? t('start') : t('next')}</button></div>
    </div>
  )
}
