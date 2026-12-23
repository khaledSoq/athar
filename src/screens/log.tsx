import { useEffect, useRef, useState } from 'preact/hooks'
import { dhikrById } from '../lib/content'
import { partById } from '../lib/garden'
import { type Key, type Lang } from '../lib/i18n'
import { LESSONS } from '../lib/lessons'
import { isActive, type Deed, type PlanItem } from '../lib/model'
import { update, updateDay } from '../lib/store'
import { addDays, PRAYERS } from '../lib/time'
import { byDay, digits, lockWith, seal, unlock, type Unlocked } from '../lib/vault'
import { useApp } from '../ui/ctx'
import { Draft } from '../ui/Shell'
import { partTitle } from './flows'
import { label } from './tabs'

const show = (day: string, locale: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale, { ...o, timeZone: 'UTC' }).format(new Date(day + 'T12:00:00Z'))
export const fullDate = (day: string, l: Lang) => show(day, l === 'ar' ? 'ar-SA-u-ca-gregory-nu-arab' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
const hijri = (day: string, l: Lang) => show(day, l === 'ar' ? 'ar-SA-u-ca-islamic-umalqura-nu-arab' : 'en-GB-u-ca-islamic-umalqura', { day: 'numeric', month: 'long', year: 'numeric' })

/** What was planned, by prayer, each with a tick. Unticked things are left alone, never marked as missed. */
export function PlanList({ day, plan, fixed }: { day: string; plan: PlanItem[]; fixed?: boolean }) {
  const { t } = useApp()
  const flip = (x: PlanItem) => updateDay(day, (d) => ({ ...d, plan: d.plan?.map((y) => (y.after === x.after && y.act === x.act ? { ...y, done: !y.done } : y)) }))
  return <div class="planlist">{PRAYERS.filter((p) => plan.some((x) => x.after === p)).map((p) => <div key={p}><h3>{t('planAt', { p: t(p) })}</h3>
    {plan.filter((x) => x.after === p).map((x) => fixed ? <p key={x.act} class="row">{t(`a_${x.act}` as Key)}</p>
      : <label key={x.act} class="row"><span>{t(`a_${x.act}` as Key)}</span><input type="checkbox" checked={!!x.done} onChange={() => flip(x)} /></label>)}</div>)}</div>
}

/** One day of the last thirty: what was done, the plan and the note. */
export function DayPage({ day, go, up }: { day: string; go: (day: string) => void; up: () => void }) {
  const { s, t, lang, now } = useApp(), d = s.days[day] ?? {}, comma = lang === 'ar' ? '، ' : ', '
  const passages = (ids?: string[]) => ids?.map((id) => partById(id)).filter((p) => !!p).map((p) => partTitle(p, lang, t)).join(lang === 'ar' ? '؛ ' : '; ')
  const rows: [Key, string | undefined][] = [
    ['dLearned', passages(d.learned)], ['dPractised', passages(d.practised)], ['dRecalled', passages(d.recalled)],
    ['dAdhkar', PRAYERS.filter((p) => d.adhkar?.includes(p)).map((p) => t(p)).join(comma)],
    ['dSets', d.sets?.map((x) => t(`s_${x}` as Key)).join(comma)],
    ['dSaid', d.said?.map((id) => dhikrById(id)).filter(Boolean).map((x) => label(x) ?? x.cue[lang]).filter(Boolean).join(comma)],
    ['dSunnah', d.rawatib?.length ? t(d.rawatib.length === 1 ? 'dRak2' : 'dRak', { n: d.rawatib.length * 2 }) : ''],
    ['dRead', d.read?.map((id) => LESSONS.find((l) => l.id === id)?.title[lang]).filter(Boolean).join(comma)],
  ]
  const filled = rows.filter(([, v]) => v), first = addDays(now.day, -29)
  return (
    <main class="me day"><button class="line back" onClick={up}>{t('dBack')}</button>
      <h1>{fullDate(day, lang)}</h1><p class="hint">{hijri(day, lang)}</p>
      <div class="two"><button class="line" disabled={day <= first} onClick={() => go(addDays(day, -1))}>{t('dPrev')}</button><button class="line" disabled={day >= now.day} onClick={() => go(addDays(day, 1))}>{t('dNext')}</button></div>
      {filled.length > 0 && <dl class="log">{filled.map(([k, v]) => <div key={k}><dt>{t(k)}</dt><dd>{v}</dd></div>)}</dl>}
      {!!d.plan?.length && <section><h2>{t('dPlan')}</h2><PlanList day={day} plan={d.plan} /></section>}
      {d.note && <section><h2>{t('dNote')}</h2><p class="read" dir="auto">{d.note}</p></section>}
      {!filled.length && !d.plan?.length && !d.note && <p class="empty">{t(isActive(d) ? 'closedT' : 'dEmpty')}</p>}
      <Draft />
    </main>
  )
}

function Pin({ title, note, bad, onPin }: { title: string; note?: string; bad?: string; onPin: (pin: string) => void }) {
  const box = useRef<HTMLInputElement>(null), [v, setV] = useState('')
  useEffect(() => box.current?.focus({ preventScroll: true }), [])
  return <label class="field pin"><span>{title}</span>{note && <small>{note}</small>}
    <input ref={box} type="tel" inputMode="numeric" autocomplete="off" maxLength={4} value={v} dir="ltr" onInput={(e) => { const x = digits(e.currentTarget.value); const full = x.length === 4; e.currentTarget.value = full ? '' : x; setV(full ? '' : x); if (full) onPin(x) }} />
    <small class="bad" role="status">{bad}</small></label>
}

/** Good deeds between the person and Allah. Shut until asked for, encrypted with a PIN, and shut again when the app is left. */
export function Deeds() {
  const { s, t, lang, now } = useApp()
  const [mode, setMode] = useState<'shut' | 'ask' | 'new' | 'again' | 'forgot' | 'open'>('shut')
  const [box, setBox] = useState<Unlocked | null>(null), [pin, setPin] = useState(''), [bad, setBad] = useState<{ k: Key; n: number } | null>(null), [text, setText] = useState('')
  const live = useRef<Unlocked | null>(null), busy = useRef(false)
  const lock = () => { live.current = null; setBox(null); setMode('shut'); setBad(null); setPin('') }
  useEffect(() => { const f = () => document.hidden && lock(); document.addEventListener('visibilitychange', f); return () => document.removeEventListener('visibilitychange', f) }, [])
  const oops = (k: Key) => setBad((b) => ({ k, n: (b?.n ?? 0) + 1 }))
  /** Shows the change at once, then keeps it. The plain list of older versions goes away with the first PIN. */
  const keep = async (x: Unlocked) => { live.current = x; setBox(x); const vault = await seal(x); if (live.current === x || !live.current) update((y) => ({ ...y, vault, deeds: [] })) }
  const enter = async (p: string) => {
    if (mode === 'new') { setPin(p); setBad(null); return setMode('again') }
    if (busy.current) return
    busy.current = true
    try {
      if (mode === 'again') {
        if (p !== pin) { setMode('new'); return oops('pinDiffer') }
        await keep(await lockWith(p, live.current?.deeds ?? s.deeds)); setBad(null); setMode('open')
      } else {
        const x = await unlock(s.vault!, p)
        if (!x) return oops('pinWrong')
        live.current = x; setBox(x); setBad(null); setMode('open')
      }
    } finally { busy.current = false }
  }
  const change = (deeds: Deed[]) => live.current && keep({ ...live.current, deeds })
  const add = (e: Event) => { e.preventDefault(); const v = text.trim(); if (!v || !box) return; change([{ id: Date.now(), day: now.day, text: v }, ...box.deeds]); setText('') }
  const wrong = bad ? t(bad.k) + '\u200b'.repeat(bad.n % 2) : undefined
  return (
    <section class="deeds"><h2>{t('deeds')}</h2><p class="hint">{t('deedsB')}</p>
      {mode === 'shut' && <button class="line" onClick={() => setMode(s.vault ? 'ask' : 'new')}>{t('pinOpen')}</button>}
      {mode === 'new' && <Pin key="new" title={t('pinNew')} note={t('pinNewB')} bad={wrong} onPin={enter} />}
      {mode === 'again' && <Pin key="again" title={t('pinAgain')} onPin={enter} />}
      {mode === 'ask' && <Pin key="ask" title={t('pinAsk')} bad={wrong} onPin={enter} />}
      {(mode === 'new' || mode === 'again' || mode === 'ask') && <div class="tries"><button class="quiet" onClick={() => (box ? setMode('open') : lock())}>{t('cancel')}</button>{mode === 'ask' && <button class="quiet" onClick={() => setMode('forgot')}>{t('pinForgot')}</button>}</div>}
      {mode === 'forgot' && <div class="danger"><p>{t('pinForgotQ')}</p><div class="two"><button class="line" onClick={() => setMode('ask')}>{t('cancel')}</button><button class="line red" onClick={() => { update((x) => ({ ...x, vault: undefined, deeds: [] })); lock() }}>{t('pinErase')}</button></div></div>}
      {mode === 'open' && box && <>
        <form class="add" onSubmit={add}><input value={text} maxLength={120} dir="auto" placeholder={t('deedPh')} aria-label={t('deedPh')} onInput={(e) => setText(e.currentTarget.value)} /><button class="line">{t('add')}</button></form>
        {!box.deeds.length && <p class="hint empty">{t('pinEmpty')}</p>}
        {byDay(box.deeds).map(([day, xs]) => <div key={day}><h3>{fullDate(day, lang)}</h3><ul>{xs.map((d) => <li key={d.id}><span dir="auto">{d.text}</span><button class="quiet" aria-label={`${t('remove')}: ${d.text}`} onClick={() => change(box.deeds.filter((y) => y.id !== d.id))}>{t('remove')}</button></li>)}</ul></div>)}
        <div class="tries"><button class="line" onClick={lock}>{t('pinClose')}</button><button class="quiet" onClick={() => { setBad(null); setMode('new') }}>{t('pinChange')}</button></div>
      </>}
    </section>
  )
}
