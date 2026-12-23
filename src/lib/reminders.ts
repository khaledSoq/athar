import type { City } from './cities'
import type { SetId } from './content'
import { num, tr, type Key, type Lang } from './i18n'
import { addDays, cityDate, PRAYERS, timesFor, type Prayer } from './time'

export const SOUNDS = ['tone', 'makkah', 'madinah', 'vibrate', 'silent'] as const
export type Sound = (typeof SOUNDS)[number]
/** All off until the person turns one on. `sleep` is a clock time on this phone, as HH:MM. */
export interface Remind { prayers: Prayer[]; before: 0 | 10 | 20; morning: boolean; evening: boolean; sleep: string | null; close: boolean; sound: Sound }
export const NONE: Remind = { prayers: [], before: 0, morning: false, evening: false, sleep: null, close: false, sound: 'tone' }
/** Settings saved by an older version lack the newer choices. */
export const remindOf = (s: { remind?: Partial<Remind> }): Remind => ({ ...NONE, ...s.remind })
export const anyOn = (r: Remind) => r.prayers.length > 0 || r.morning || r.evening || r.sleep !== null || r.close

/** Reminders are planned this many days ahead, and planned again each time the app opens. */
export const DAYS = 30
/** Minutes after Fajr and Asr, so the reminder comes after the prayer and well inside the time of the adhkar. */
const AFTER = 30
/** Minutes after the adhan of Isha, so the prayer itself is over. */
export const AFTER_ISHA = 45
export type Opens = SetId | 'close'
export interface Reminder { id: number; at: Date; title: string; body: string; channel: string; set?: Opens }

const ADHAN = (s: Sound): s is 'makkah' | 'madinah' => s === 'makkah' || s === 'madinah'
/** The takbir is heard only when the time has truly begun, never before it. */
export const prayerSound = (r: Remind): Sound => (ADHAN(r.sound) && r.before ? 'tone' : r.sound)
const prayerChannel = (r: Remind, p: Prayer) => { const s = prayerSound(r); return `prayer-${s}${ADHAN(s) && p === 'fajr' ? '-fajr' : ''}` }
const softChannel = (r: Remind) => `adhkar-${ADHAN(r.sound) ? 'tone' : r.sound}`
/** Android ties a sound to a notification channel for good, so each sound has its own. `file` is in android/app/src/main/res/raw. */
export interface Channel { id: string; name: string; high: boolean; sound: 'phone' | 'none' | 'file'; file?: string; vibrate: boolean }
export function channelsFor(r: Remind, lang: Lang): Channel[] {
  const t = tr(lang), s = prayerSound(r), soft = softChannel(r)
  const main: Channel = { id: `prayer-${s}`, name: t('rPrayers'), high: true, sound: ADHAN(s) ? 'file' : s === 'tone' ? 'phone' : 'none', vibrate: s !== 'silent', ...(ADHAN(s) && { file: `takbir_${s}` }) }
  const low: Channel = { id: soft, name: t('rOthers'), high: false, sound: soft.endsWith('tone') ? 'phone' : 'none', vibrate: !soft.endsWith('silent') }
  return ADHAN(s) ? [main, { ...main, id: `prayer-${s}-fajr`, name: t('fajr'), file: `fajr_${s}` }, low] : [main, low]
}

/** Every reminder still ahead, worked out on the phone from the chosen city. `closed` leaves out a day already closed. */
export function planReminders(r: Remind, city: City, lang: Lang, now: Date, closed: (day: string) => boolean = () => false): Reminder[] {
  const t = tr(lang), out: Reminder[] = [], today = cityDate(now, city.tz)
  for (let i = 0; i < DAYS; i++) {
    const day = addDays(today, i), at = timesFor(day, city), base = Math.floor(Date.parse(day + 'T00:00:00Z') / 864e5) * 10
    const later = (d: Date, min: number) => new Date(+d + min * 6e4)
    PRAYERS.forEach((p, n) => {
      if (!r.prayers.includes(p)) return
      const name = t(p as Key)
      out.push({ id: base + n, at: later(at[p], -r.before), channel: prayerChannel(r, p), title: r.before ? t('rSoon', { p: name, n: num(r.before, lang) }) : t('rNow', { p: name }), body: t('rCity', { c: city.name[lang] }) })
    })
    const set = (n: number, id: Opens, when: Date, body: Key) => out.push({ id: base + n, at: when, channel: softChannel(r), set: id, title: t(id === 'close' ? 'closeTask' : (`s_${id}` as Key)), body: t(body) })
    if (r.morning) set(5, 'morning', later(at.fajr, AFTER), 'rMorning')
    if (r.evening) set(6, 'evening', later(at.asr, AFTER), 'rEvening')
    if (r.sleep) { const [y, m, d] = day.split('-').map(Number), [hh, mm] = r.sleep.split(':').map(Number); set(7, 'sleep', new Date(y, m - 1, d, hh, mm), 'rSleep') }
    if (r.close && !closed(day)) set(8, 'close', later(at.isha, AFTER_ISHA), 'rClose')
  }
  return out.filter((x) => x.at > now).sort((a, b) => +a.at - +b.at)
}
