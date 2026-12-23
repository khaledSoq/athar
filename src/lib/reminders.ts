import type { City } from './cities'
import type { SetId } from './content'
import { num, tr, type Key, type Lang } from './i18n'
import { addDays, cityDate, PRAYERS, timesFor, type Prayer } from './time'

/** All off until the person turns one on. `sleep` is a clock time on this phone, as HH:MM. */
export interface Remind { prayers: Prayer[]; before: 0 | 10 | 20; morning: boolean; evening: boolean; sleep: string | null }
export const NONE: Remind = { prayers: [], before: 0, morning: false, evening: false, sleep: null }
export const anyOn = (r: Remind) => r.prayers.length > 0 || r.morning || r.evening || r.sleep !== null

/** Reminders are planned this many days ahead, and planned again each time the app opens. */
export const DAYS = 30
/** Minutes after Fajr and Asr, so the reminder comes after the prayer and well inside the time of the adhkar. */
const AFTER = 30
export interface Reminder { id: number; at: Date; title: string; body: string; channel: 'prayer' | 'adhkar'; set?: SetId }

/** Every reminder still ahead, worked out on the phone from the chosen city. */
export function planReminders(r: Remind, city: City, lang: Lang, now: Date): Reminder[] {
  const t = tr(lang), out: Reminder[] = [], today = cityDate(now, city.tz)
  for (let i = 0; i < DAYS; i++) {
    const day = addDays(today, i), at = timesFor(day, city), base = Math.floor(Date.parse(day + 'T00:00:00Z') / 864e5) * 10
    const later = (d: Date, min: number) => new Date(+d + min * 6e4)
    PRAYERS.forEach((p, n) => {
      if (!r.prayers.includes(p)) return
      const name = t(p as Key)
      out.push({ id: base + n, at: later(at[p], -r.before), channel: 'prayer', title: r.before ? t('rSoon', { p: name, n: num(r.before, lang) }) : t('rNow', { p: name }), body: t('rCity', { c: city.name[lang] }) })
    })
    const set = (n: number, id: SetId, when: Date, body: Key) => out.push({ id: base + n, at: when, channel: 'adhkar', set: id, title: t(`s_${id}` as Key), body: t(body) })
    if (r.morning) set(5, 'morning', later(at.fajr, AFTER), 'rMorning')
    if (r.evening) set(6, 'evening', later(at.asr, AFTER), 'rEvening')
    if (r.sleep) { const [y, m, d] = day.split('-').map(Number), [hh, mm] = r.sleep.split(':').map(Number); set(7, 'sleep', new Date(y, m - 1, d, hh, mm), 'rSleep') }
  }
  return out.filter((x) => x.at > now).sort((a, b) => +a.at - +b.at)
}
