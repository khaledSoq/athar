import { useEffect, useState } from 'preact/hooks'
import { nowId, partById } from './garden'
import type { Day, PlanItem, State } from './model'

const KEY = 'athar.v1'
const fresh = (): State => ({ v: 1, lang: (typeof navigator !== 'undefined' && navigator.language.startsWith('en')) ? 'en' : 'ar', city: 'riyadh', ready: false, trees: {}, days: {}, deeds: [] })
/** Version 0.2 kept one plan with one choice, beside the days. Version 0.3 had nine passages. */
export function upgrade(s: State & { plan?: PlanItem & { for: string } }): State {
  const { plan, ...old } = s, ids = (xs?: string[]) => xs?.map(nowId).filter(partById)
  // Passages had other names before the whole Quran came in.
  const trees = Object.fromEntries(Object.entries(old.trees).map(([id, t]) => [nowId(id), t] as const).filter(([id]) => partById(id)))
  const days = Object.fromEntries(Object.entries(old.days).map(([k, d]) => [k, { ...d, ...(d.learned && { learned: ids(d.learned) }), ...(d.practised && { practised: ids(d.practised) }), ...(d.recalled && { recalled: ids(d.recalled) }) }]))
  const rest: State = { ...old, trees, days }
  if (!plan || rest.days[plan.for]?.plan) return rest
  return { ...rest, days: { ...rest.days, [plan.for]: { ...rest.days[plan.for], plan: [{ after: plan.after, act: plan.act }] } } }
}
function load(): State {
  try { const s = JSON.parse(localStorage.getItem(KEY) ?? 'null'); return s?.v === 1 ? upgrade({ ...fresh(), ...s }) : fresh() } catch { return fresh() }
}
let state = load()
export let saveFailed = false
const subs = new Set<() => void>()
export const getState = () => state
export function update(f: (s: State) => State) {
  state = f(state)
  try { localStorage.setItem(KEY, JSON.stringify(state)); saveFailed = false } catch { saveFailed = true }
  subs.forEach((x) => x())
}
export const updateDay = (day: string, f: (d: Day) => Day) => update((s) => ({ ...s, days: { ...s.days, [day]: f(s.days[day] ?? {}) } }))
export function eraseAll() { try { localStorage.removeItem(KEY) } catch { /* nothing stored */ } const lang = state.lang; state = { ...fresh(), lang }; subs.forEach((x) => x()) }
export function useStore(): State {
  const [, bump] = useState(0)
  useEffect(() => { const f = () => bump((n) => n + 1); subs.add(f); return () => { subs.delete(f) } }, [])
  return state
}
/** Adds a value to a list once. */
export const once = <T,>(xs: T[] | undefined, x: T): T[] => (xs?.includes(x) ? xs : [...(xs ?? []), x])
