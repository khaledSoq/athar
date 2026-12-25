import { render } from 'preact'
import { useEffect, useMemo, useRef, useState } from 'preact/hooks'
import '@fontsource/reem-kufi/latin-500.css'
import '@fontsource/ibm-plex-sans-arabic/latin-400.css'
import '@fontsource/ibm-plex-sans-arabic/latin-600.css'
import '@fontsource/ibm-plex-sans-arabic/latin-ext-400.css'
import './style.css'
import { cityOf } from './lib/cities'
import { tr, type Key } from './lib/i18n'
import { barsFor, leaveApp, startApp, syncReminders } from './lib/native'
import { useStore } from './lib/store'
import { addDays, timesFor, whereAreWe, type Window } from './lib/time'
import { AppCtx, type Flow } from './ui/ctx'
import { pushTab, push, spot } from './ui/page'
import { AfterPrayer, Close, DhikrSet, Learn, Practice, Recall, Say, Tafsir } from './screens/flows'
import { Duas } from './screens/duas'
import { Qibla } from './screens/qibla'
import { LearnTab } from './screens/learn'
import { PlayFlow } from './screens/games'
import { PlayTab } from './screens/play'
import { Mushaf } from './screens/mushaf'
import { Library, Me, Today, Welcome } from './screens/tabs'

/** `me` has no place in the bar: a button on top of اليوم opens it. */
type Tab = 'today' | 'dhikr' | 'duas' | 'mushaf' | 'learnT' | 'play' | 'me'
const BAR = ['today', 'mushaf', 'dhikr', 'duas', 'learnT', 'play'] as const
const ICONS: Record<(typeof BAR)[number], string> = { mushaf: 'M6 3.500h11.500a1.500 1.500 0 0 1 1.500 1.500v14.500a1 1 0 0 1-1 1H6.500A1.500 1.500 0 0 1 5 19V4.500a1 1 0 0 1 1-1zM5 18.500a1.500 1.500 0 0 1 1.500-1.500H19M12 6.700l3.300 3.300L12 13.300 8.700 10z', play: 'M8 8h8a5 5 0 0 1 5 5.500c0 3-1 5-2.500 5S16 16 14.500 16h-5C8 16 7 18.500 5.500 18.500S3 16.500 3 13.500A5 5 0 0 1 8 8zM8 10.500v3.500M6.200 12.200h3.600M15.500 11v.01M17.500 13.200v.01', today: 'M4 17h16M7 17a5 5 0 0 1 10 0M12 5v3M4.5 9.5l2 1.6M19.5 9.5l-2 1.6', dhikr: 'M12 4.500a1.700 1.700 0 1 0 0 .01M17.300 7a1.700 1.700 0 1 0 0 .01M18.800 12.500a1.700 1.700 0 1 0 0 .01M6.700 7a1.700 1.700 0 1 0 0 .01M5.200 12.500a1.700 1.700 0 1 0 0 .01M8.500 17a1.700 1.700 0 1 0 0 .01M15.500 17a1.700 1.700 0 1 0 0 .01M12 18v4', duas: 'M11 20c-4-1.200-6.500-4.200-6.500-8.500V7.500c0-1.800 2.500-1.800 2.500 0V11c1.500 1 4 3 4 5.500zM13 20c4-1.200 6.500-4.200 6.500-8.500V7.500c0-1.800-2.500-1.800-2.500 0V11c-1.500 1-4 3-4 5.500zM12 3v3M9 4.500l1 1.500M15 4.500l-1 1.500', learnT: 'M12 6.500C10 5 7 4.500 3.500 4.800V18c3.500-.3 6.500.2 8.500 1.700c2-1.500 5-2 8.500-1.700V4.800C17 4.500 14 5 12 6.500zM12 6.500V19.700' }

function App() {
  const s = useStore(), city = useMemo(() => cityOf(s), [s.city, s.place]), t = useMemo(() => tr(s.lang), [s.lang])
  const [tab, setTab] = useState<Tab>((spot().tab as Tab) ?? 'today'), [leaving, setLeaving] = useState(false), [flow, setFlow] = useState<Flow | null>(null)
  /** How deep the open activity is. A card inside it may go deeper and come back. */
  const flowAt = useRef(0)
  const [real, setReal] = useState(() => new Date()), [preview, setPreview] = useState<Window | null>(null)
  useEffect(() => {
    const tick = () => setReal(new Date()), id = setInterval(tick, 20000)
    document.addEventListener('visibilitychange', tick)
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', tick) }
  }, [])
  // Back closes an open activity, then goes up a page, then to the tab before, and finds each page where it was left.
  useEffect(() => { history.scrollRestoration = 'manual'; const f = () => { if ((spot().depth ?? 0) < flowAt.current) setFlow(null); setTab((spot().tab as Tab) ?? 'today'); requestAnimationFrame(() => scrollTo(0, spot().y ?? 0)) }; addEventListener('popstate', f); return () => removeEventListener('popstate', f) }, [])
  useEffect(() => { document.documentElement.lang = s.lang; document.documentElement.dir = s.lang === 'ar' ? 'rtl' : 'ltr'; document.title = t('app') }, [s.lang])
  const clock = useMemo(() => {
    if (!preview) return real
    const day = whereAreWe(real, city).day, x = timesFor(day, city)
    const span: Record<Window, [Date, Date]> = { fajr: [x.fajr, x.sunrise], morning: [x.sunrise, x.dhuhr], dhuhr: [x.dhuhr, x.asr], asr: [x.asr, x.maghrib], maghrib: [x.maghrib, x.isha], isha: [x.isha, timesFor(addDays(day, 1), city).fajr] }
    const [a, b] = span[preview]; return new Date(+a + (+b - +a) * 0.35)
  }, [real, preview, city])
  const now = useMemo(() => whereAreWe(clock, city), [clock, city])
  // `over` is a card that the activity takes the place of, so that closing it goes back to the page under the card.
  const open = (f: Flow, over?: string) => { if (over) { const { [over]: _, ...here } = spot(); history.replaceState({ ...here, flow: 1 }, '') } else push({ flow: 1 }); flowAt.current = spot().depth ?? 0; setFlow(f); scrollTo(0, 0) }
  const toTab = (x: Tab) => { if (pushTab(x)) { setTab(x); scrollTo(0, 0) } }
  const close = () => { if (spot().flow) history.back(); else setFlow(null) }
  // Reminders follow the chosen city and language, and stop when the data is erased.
  useEffect(() => { startApp((id) => open(id === 'close' ? { kind: 'close' } : { kind: 'set', id }), () => setLeaving((x) => !x)) }, [])
  useEffect(() => { syncReminders() }, [city, s.lang, !s.remind])
  // A strip behind the clock and battery once the page moves under them.
  useEffect(() => { const f = () => document.documentElement.classList.toggle('scrolled', scrollY > 4); addEventListener('scroll', f, { passive: true }); return () => removeEventListener('scroll', f) }, [])
  const dark = now.window === 'isha' || now.window === 'fajr'
  useEffect(() => { barsFor(dark); document.documentElement.dataset.sky = dark ? 'night' : 'day'; document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#0F1B2B' : '#EDF2EC') }, [dark])
  const F = flow && (flow.kind === 'learn' ? <Learn id={flow.id} /> : flow.kind === 'practice' ? <Practice id={flow.id} /> : flow.kind === 'recall' ? <Recall ids={flow.ids} /> : flow.kind === 'tafsir' ? <Tafsir ids={flow.ids} /> : flow.kind === 'adhkar' ? <AfterPrayer prayer={flow.prayer} /> : flow.kind === 'set' ? <DhikrSet id={flow.id} /> : flow.kind === 'say' ? <Say id={flow.id} /> : flow.kind === 'qibla' ? <Qibla /> : flow.kind === 'play' ? <PlayFlow round={flow} /> : <Close />)
  return (
    <AppCtx.Provider value={{ s, t, lang: s.lang, city, now, clock, open, close }}>
      {!s.ready ? <Welcome /> : F || <>
        {tab === 'today' ? <Today me={() => toTab('me')} /> : tab === 'mushaf' ? <Mushaf /> : tab === 'dhikr' ? <Library /> : tab === 'duas' ? <Duas /> : tab === 'learnT' ? <LearnTab /> : tab === 'play' ? <PlayTab /> : <Me preview={preview} setPreview={setPreview} up={() => toTab('today')} />}
        <nav>{BAR.map((x) => <button key={x} aria-current={tab === x ? 'page' : undefined} onClick={() => toTab(x)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICONS[x]} /></svg>{t(x as Key)}</button>)}</nav>
      </>}
      <div class="strip" aria-hidden="true" />
      {leaving && <div class="scrim mid" onClick={(e) => e.target === e.currentTarget && setLeaving(false)}><div class="askbox" role="alertdialog" aria-modal="true" aria-label={t('leaveQ')}><h2>{t('leaveQ')}</h2><div class="two"><button class="line" onClick={() => setLeaving(false)}>{t('leaveNo')}</button><button class="go" onClick={() => { setLeaving(false); leaveApp() }}>{t('leaveYes')}</button></div></div></div>}
    </AppCtx.Provider>
  )
}
render(<App />, document.getElementById('app')!)
