import { CalculationMethod, Coordinates, PrayerTimes } from 'adhan'
import type { City } from './cities'

export type Prayer = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha'
export type Window = 'fajr' | 'morning' | 'dhuhr' | 'asr' | 'maghrib' | 'isha'
export const PRAYERS: Prayer[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha']
export type Times = Record<Prayer | 'sunrise', Date>

const pad = (n: number) => String(n).padStart(2, '0')
/** Calendar date in the chosen city, as YYYY-MM-DD. */
export function cityDate(now: Date, tz: string): string {
  const p = new Intl.DateTimeFormat('en-u-ca-gregory-nu-latn', { timeZone: tz, year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(now)
  const g = (t: string) => Number(p.find((x) => x.type === t)!.value)
  return `${g('year')}-${pad(g('month'))}-${pad(g('day'))}`
}
export function addDays(day: string, n: number): string {
  const [y, m, d] = day.split('-').map(Number)
  const t = new Date(Date.UTC(y, m - 1, d + n))
  return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`
}
/** Ramadan is Hijri month 9 in the Umm al-Qura calendar. */
export function isRamadan(day: string): boolean {
  const [y, m, d] = day.split('-').map(Number)
  const month = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { month: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, d, 12)))
  return parseInt(month, 10) === 9
}
export function timesFor(day: string, city: City): Times {
  const [y, m, d] = day.split('-').map(Number)
  const params = CalculationMethod[city.method]()
  // Umm al-Qura: Isha is 90 minutes after Maghrib, 120 in Ramadan.
  if (city.method === 'UmmAlQura' && isRamadan(day)) params.adjustments.isha += 30
  const t = new PrayerTimes(new Coordinates(city.lat, city.lng), new Date(y, m - 1, d), params)
  return { fajr: t.fajr, sunrise: t.sunrise, dhuhr: t.dhuhr, asr: t.asr, maghrib: t.maghrib, isha: t.isha }
}
export interface Now { day: string; window: Window; times: Times; next: { prayer: Prayer; at: Date } }
/** The app's day runs from Fajr to Fajr, so the hours after midnight still belong to the evening before. */
export function whereAreWe(now: Date, city: City): Now {
  let day = cityDate(now, city.tz)
  let times = timesFor(day, city)
  if (now < times.fajr) { const fajr = times.fajr; day = addDays(day, -1); times = timesFor(day, city); return { day, window: 'isha', times, next: { prayer: 'fajr', at: fajr } } }
  const window: Window = now < times.sunrise ? 'fajr' : now < times.dhuhr ? 'morning' : now < times.asr ? 'dhuhr' : now < times.maghrib ? 'asr' : now < times.isha ? 'maghrib' : 'isha'
  const p = PRAYERS.find((x) => times[x] > now)
  return { day, window, times, next: p ? { prayer: p, at: times[p] } : { prayer: 'fajr', at: timesFor(addDays(day, 1), city).fajr } }
}
export const prayerOf = (w: Window): Prayer => (w === 'morning' ? 'fajr' : w)
