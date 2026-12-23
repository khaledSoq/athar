import { addDays, PRAYERS, type Prayer, type Window } from './time'
import { inSet, PASSAGES, type Dhikr, type SetId } from './content'
import type { Place } from './cities'
import type { Lang } from './i18n'
import type { Remind } from './reminders'
import type { Vault } from './vault'

/** Days until the next review after each successful recall. A starting point to test, not a proven schedule. */
export const INTERVALS = [1, 3, 7, 14, 21, 30]
export const REVIEWS_PER_DAY = 3

export interface Tree { stage: number; due: string; health: number | null; last: string | null }
export type Rawatib = 'fajr-before' | 'dhuhr-before' | 'dhuhr-after' | 'maghrib-after' | 'isha-after'
export interface Day { learned?: string[]; practised?: string[]; recalled?: string[]; adhkar?: Prayer[]; rawatib?: Rawatib[]; sets?: SetId[]; said?: string[]; read?: string[]; closed?: boolean; note?: string; plan?: PlanItem[] }
/** One thing planned the evening before, for after one prayer of this day. */
export interface PlanItem { after: Prayer; act: PlanAct; done?: boolean }
export type PlanAct = 'adhkar' | 'review' | 'parents' | 'read' | 'early'
export const ACTS: PlanAct[] = ['adhkar', 'review', 'parents', 'read', 'early']
export interface Deed { id: number; day: string; text: string }
export interface State { v: 1; lang: Lang; city: string; ready: boolean; trees: Record<string, Tree>; days: Record<string, Day>; deeds: Deed[]; vault?: Vault; saved?: string[]; lessons?: string[]; remind?: Remind; place?: Place }

export const plant = (today: string): Tree => ({ stage: 0, due: addDays(today, 1), health: null, last: null })
/** Passages the teen says they already know are checked first, not taken on trust. */
export const claim = (today: string): Tree => ({ stage: 0, due: today, health: null, last: null })

/** Health is the share of words recalled last time. Time away never lowers it. */
export function review(t: Tree, missed: number, total: number, today: string): Tree {
  const health = Math.max(0, 1 - missed / total)
  const stage = health >= 0.9 ? Math.min(t.stage + 1, INTERVALS.length) : health >= 0.7 ? t.stage : Math.max(0, t.stage - 1)
  const wait = health >= 0.9 ? INTERVALS[Math.min(stage, INTERVALS.length) - 1] : health >= 0.7 ? Math.max(1, Math.floor(INTERVALS[Math.max(0, t.stage - 1)] / 2)) : 1
  return { stage, health, last: today, due: addDays(today, wait) }
}

export const dueTrees = (s: State, today: string) =>
  Object.entries(s.trees).filter(([, t]) => t.due <= today).sort((a, b) => a[1].due.localeCompare(b[1].due) || (a[1].health ?? 1) - (b[1].health ?? 1)).map(([id]) => id)
export const nextNew = (s: State) => PASSAGES.find((p) => !s.trees[p.id])?.id

export type Task = { kind: 'learn' | 'practice' | 'recall'; id: string } | { kind: 'close' } | { kind: 'rest'; closed: boolean }
/** One task for this part of the day. */
export function pickTask(s: State, w: Window, today: string): Task {
  const d = s.days[today] ?? {}
  if (d.closed) return { kind: 'rest', closed: true }
  const planted = Object.keys(s.trees)
  const due = (d.recalled?.length ?? 0) < REVIEWS_PER_DAY ? dueTrees(s, today)[0] : undefined
  const fresh = d.learned?.length ? undefined : nextNew(s)
  const rest: Task = { kind: 'rest', closed: false }
  if (w === 'fajr' || w === 'morning') return fresh ? { kind: 'learn', id: fresh } : due ? { kind: 'recall', id: due } : rest
  if (w === 'dhuhr' || w === 'asr') {
    if (!planted.length) return fresh ? { kind: 'learn', id: fresh } : rest
    if (d.practised?.length) return rest
    // Practise what was learned today, else the weakest passage.
    const id = d.learned?.at(-1) ?? planted.sort((a, b) => (s.trees[a].health ?? 0) - (s.trees[b].health ?? 0))[0]
    return { kind: 'practice', id }
  }
  if (w === 'maghrib') return due ? { kind: 'recall', id: due } : !planted.length && fresh ? { kind: 'learn', id: fresh } : rest
  return !planted.length && fresh ? { kind: 'learn', id: fresh } : { kind: 'close' }
}

export const isActive = (d?: Day) => !!d && !!(d.learned?.length || d.practised?.length || d.recalled?.length || d.adhkar?.length || d.rawatib?.length || d.sets?.length || d.said?.length || d.read?.length || d.closed || d.plan?.some((x) => x.done))
/** The last 30 days, oldest first. A missed day is one empty mark and resets nothing. */
export const last30 = (s: State, today: string) => Array.from({ length: 30 }, (_, i) => isActive(s.days[addDays(today, i - 29)]))

/** Adds the choice, or takes it away if it is there. Kept in the order of the day. */
export function togglePlan(plan: PlanItem[], after: Prayer, act: PlanAct): PlanItem[] {
  const rest = plan.filter((x) => x.after !== after || x.act !== act)
  if (rest.length < plan.length) return rest
  return [...rest, { after, act }].sort((a, b) => PRAYERS.indexOf(a.after) - PRAYERS.indexOf(b.after) || ACTS.indexOf(a.act) - ACTS.indexOf(b.act))
}

/** Ten rak'ahs: Ibn Umar's hadith in 'Umdat al-Fiqh, p. 27. */
export const RAWATIB: { id: Rawatib; prayer: Prayer; when: 'before' | 'after' }[] = [
  { id: 'fajr-before', prayer: 'fajr', when: 'before' }, { id: 'dhuhr-before', prayer: 'dhuhr', when: 'before' }, { id: 'dhuhr-after', prayer: 'dhuhr', when: 'after' },
  { id: 'maghrib-after', prayer: 'maghrib', when: 'after' }, { id: 'isha-after', prayer: 'isha', when: 'after' },
]

/**
 * Which set of adhkar is open now. Morning is Fajr to sunrise and evening is Asr to sunset, the two ends of the
 * day as Ibn al-Qayyim defines them in al-Wabil al-Sayyib (p. 239). These are real times, never a made-up countdown.
 */
export const openSet = (w: Window): SetId | null => (w === 'fajr' ? 'morning' : w === 'asr' ? 'evening' : w === 'isha' ? 'sleep' : null)
export function nextSet(w: Window): { id: SetId; at: 'asr' | 'isha' | 'fajr' } {
  return w === 'morning' || w === 'dhuhr' ? { id: 'evening', at: 'asr' } : w === 'asr' || w === 'maghrib' ? { id: 'sleep', at: 'isha' } : w === 'isha' ? { id: 'morning', at: 'fajr' } : { id: 'evening', at: 'asr' }
}
/** One short dhikr for the day, the same all day, moving through the list in order. */
export function dhikrOfDay(today: string): Dhikr {
  const xs = inSet('any').filter((d) => d.units.every((u) => u.count === 1))
  return xs[Math.floor(Date.parse(today + 'T00:00:00Z') / 864e5) % xs.length]
}
/** True on the first visit after four or more quiet days. Nothing counts or lists those days. */
export function isReturn(s: State, today: string) {
  if (isActive(s.days[today])) return false
  const last = Object.keys(s.days).filter((d) => d < today && isActive(s.days[d])).sort().at(-1)
  return !!last && last < addDays(today, -4)
}
