import { useEffect, useState } from 'preact/hooks'
import { CITIES } from '../lib/cities'
import { num, type Key } from '../lib/i18n'
import { allowed, askExact, askToNotify, isApp, isExact, onReturn, shareText, syncReminders, tryReminder, savePlace, type Allowed, type NoPlace } from '../lib/native'
import { anyOn, prayerSound, remindOf, SOUNDS, type Remind, type Sound } from '../lib/reminders'
import { once, update } from '../lib/store'
import { PRAYERS } from '../lib/time'
import { useApp } from '../ui/ctx'

/** The saved choices, whether the phone allows them, and a way to change them. Permission is asked for on the first choice only. */
function useRemind() {
  const { s } = useApp(), r = remindOf(s)
  const [ok, setOk] = useState<Allowed>('ask'), [exact, setExact] = useState(true)
  const look = () => { allowed().then(setOk); isExact().then(setExact) }
  useEffect(() => { if (!isApp) return; look(); return onReturn(look) }, [])
  const set = async (x: Partial<Remind>) => {
    const next = { ...r, ...x }
    update((y) => ({ ...y, remind: next }))
    if (anyOn(next) && ok !== 'yes') setOk(await askToNotify())
    syncReminders()
  }
  return { r, ok, exact, set }
}
const flag = (label: string, note: string, on: boolean, f: () => void) => <label class="row two-line"><span><b>{label}</b><small>{note}</small></span><input type="checkbox" checked={on} onChange={f} /></label>
/** The same choice as in the settings, offered where the day is closed. */
export function CloseReminder() {
  const { t } = useApp(), { r, ok, set } = useRemind()
  if (!isApp) return null
  return <div class="remind"><div class="rows">{flag(t('remindClose'), t('rCloseB'), r.close, () => set({ close: !r.close }))}</div>{r.close && ok === 'no' && <p class="aside" role="status">{t('rBlocked')}</p>}</div>
}

/** Reminders are planned on the phone, so they work without internet. Everything starts off. */
export function Reminders() {
  const { t, lang, city } = useApp(), { r, ok, exact, set } = useRemind()
  const [tried, setTried] = useState(false), adhan = r.sound === 'makkah' || r.sound === 'madinah'
  if (!isApp) return <section><h2>{t('remindT')}</h2><p class="hint">{t('remindWeb')}</p></section>
  return (
    <section class="remind"><h2>{t('remindT')}</h2><p class="hint">{t('remindB')}</p>
      <h3>{t('rPrayers')}</h3>
      <div class="chips">{PRAYERS.map((p) => { const on = r.prayers.includes(p); return <button key={p} aria-pressed={on} onClick={() => set({ prayers: on ? r.prayers.filter((y) => y !== p) : once(r.prayers, p) })}>{t(p as Key)}</button> })}</div>
      {r.prayers.length > 0 && <label class="field"><span>{t('rWhen')}</span><select value={r.before} onChange={(e) => set({ before: Number(e.currentTarget.value) as Remind['before'] })}>{([0, 10, 20] as const).map((m) => <option key={m} value={m}>{m ? t('rBefore', { n: num(m, lang) }) : t('rAt')}</option>)}</select></label>}
      <div class="rows">
        {flag(t('s_morning'), t('rMorningB'), r.morning, () => set({ morning: !r.morning }))}
        {flag(t('s_evening'), t('rEveningB'), r.evening, () => set({ evening: !r.evening }))}
        {flag(t('s_sleep'), t('rSleepB'), r.sleep !== null, () => set({ sleep: r.sleep === null ? '22:00' : null }))}
        {flag(t('closeTask'), t('rCloseB'), r.close, () => set({ close: !r.close }))}
      </div>
      {r.sleep !== null && <label class="field"><span>{t('rSleepAt')}</span><input type="time" value={r.sleep} onChange={(e) => e.currentTarget.value && set({ sleep: e.currentTarget.value })} /></label>}
      {anyOn(r) && <label class="field sound"><span>{t('rSound')}</span><select value={r.sound} onChange={(e) => { setTried(false); set({ sound: e.currentTarget.value as Sound }) }}>{SOUNDS.map((x) => <option key={x} value={x}>{t(`snd_${x}` as Key)}</option>)}</select></label>}
      {anyOn(r) && adhan && <p class="hint">{t(prayerSound(r) === r.sound ? 'rAdhanB' : 'rAdhanLate')}</p>}
      {anyOn(r) && ok === 'no' && <p class="aside" role="status">{t('rBlocked')}</p>}
      {anyOn(r) && ok === 'yes' && <>
        <p class="hint">{t('rFrom', { c: city.name[lang] })}</p>
        {!exact && <div class="aside"><p>{t('rLate')}</p><button class="line" onClick={() => askExact()}>{t('rExact')}</button></div>}
        <div class="tries"><button class="line" onClick={() => { tryReminder(); setTried(true) }}>{t('rTry')}</button>{adhan && !r.before && <button class="line" onClick={() => { tryReminder(true); setTried(true) }}>{t('rTryFajrBtn')}</button>}</div>{tried && <p class="hint" role="status">{t('rTried')}</p>}
      </>}
    </section>
  )
}

/** Testers write here and send it themselves. The app has no address to send to and adds only its version and language. */
export function Feedback() {
  const { t, lang } = useApp(), [text, setText] = useState(''), [went, setWent] = useState<Key | null>(null)
  const send = async (e: Event) => {
    e.preventDefault(); if (!text.trim()) return
    const how = await shareText(`${t('fbHead')}\n\n${text.trim()}\n\n${__VERSION__} ${isApp ? 'Android' : 'Web'} ${lang}`)
    setWent(how === 'copied' ? 'fbCopied' : how === 'failed' ? 'fbFailed' : null)
  }
  return (
    <section><h2>{t('fbT')}</h2><p class="hint">{t('fbB')}</p>
      <form onSubmit={send}><textarea rows={4} maxLength={2000} dir="auto" value={text} placeholder={t('fbPh')} aria-label={t('fbT')} onInput={(e) => { setText(e.currentTarget.value); setWent(null) }} /><button class="line" disabled={!text.trim()}>{t('fbSend')}</button></form>
      {went && <p class="hint" role="status">{t(went)}</p>}
    </section>
  )
}

/** A city from the list, or the phone's own approximate place. Location is asked for only on a tap here. */
export function PlacePick() {
  const { s, t, lang, city } = useApp(), [state, setState] = useState<'idle' | 'busy' | NoPlace>('idle')
  const find = async () => { setState('busy'); setState((await savePlace()) ?? 'idle') }
  const ask = <button class="line" disabled={state === 'busy'} onClick={find}>{t(state === 'busy' ? 'gpsBusy' : s.place ? 'gpsAgain' : 'gpsUse')}</button>
  return (
    <div class="place-pick">
      {s.place
        ? <><p class="field"><span>{t('yourPlace')}</span></p><p>{city.name[lang]}</p><p class="hint">{t('gpsOn', { m: t(`m_${city.method}` as Key) })}</p>
            <div class="two">{ask}<button class="line" onClick={() => { setState('idle'); update((x) => ({ ...x, place: undefined })) }}>{t('gpsOff')}</button></div></>
        : <><label class="field"><span>{t('yourCity')}</span><select value={s.city} onChange={(e) => { const v = e.currentTarget.value; update((x) => ({ ...x, city: v })) }}>{CITIES.map((c) => <option key={c.id} value={c.id}>{c.name[lang]}</option>)}</select></label>{ask}</>}
      {state !== 'idle' && state !== 'busy' && <p class="hint" role="status">{t(`gps_${state}` as Key)}</p>}
    </div>
  )
}
