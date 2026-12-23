import { rng, shuffled, letters } from './content'
import { LESSONS, courseOf } from './lessons'
import type { Lang } from './i18n'

type Both = Record<Lang, string>
/** Where to read more: a stop of a journey or a lesson. */
export interface From { stop?: string; lesson?: string }
/** The first choice is the right one. `l` is how hard it is, 1 to 3. `why` is the context shown after the round. */
export interface PQ extends From { id: string; l: number; q: Both; o: Both[]; why?: Both; ref?: Both }
export interface Stop { id: string; title: Both; story: Both; ref: Both; qs: PQ[] }
export interface Journey { id: JourneyId; title: Both; sub: Both; stops: Stop[] }
/** Things to put in order. They are written in the right order. */
export interface Order extends From { id: string; l: number; title: Both; items: Both[]; why: Both; ref?: Both }
/** One hadith whose words fall. */
export interface Catch { id: string; l: number; words: string[]; en: string; ref: Both; lesson: string }
export type JourneyId = 'hijrah' | 'prophets' | 'seerah' | 'sahabah' | 'history'
export type TopicId = JourneyId | 'quran' | 'worship' | 'mix'
export type GameId = 'race' | 'order' | 'catch' | 'trivia'
export const GAMES: GameId[] = ['race', 'trivia', 'order', 'catch']

export interface Content { journeys: Journey[]; topics: { id: TopicId; title: Both; qs: PQ[] }[]; orders: Order[]; catch: Catch[] }
let content: Content | null = null
export const playContent = () => content
/** The questions are a file of their own, so the rest of the app opens without them. */
export async function loadPlay(): Promise<Content> {
  if (content) return content
  const c = (await import('../content/play.json')).default as unknown as Content
  for (const j of c.journeys) for (const s of j.stops) for (const q of s.qs) q.stop = s.id
  return (content = c)
}
/** Questions of the lessons. They have three choices and point back to their lesson. */
export const LESSON_QS: PQ[] = LESSONS.flatMap((l) => l.quiz.map((q, i) => ({ id: `l-${l.id}-${i}`, l: 1, q: q.q, o: q.o, lesson: l.id })))
const RULES = new Set(['shahadah', 'salah', 'zakah', 'sawm', 'hajj', 'fiqh', 'adab'])
export const stopById = (id: string) => content?.journeys.flatMap((j) => j.stops).find((s) => s.id === id)
export const journeyOf = (stop: string) => content?.journeys.find((j) => j.stops.some((s) => s.id === stop))
/** Every question of a topic. Worship also takes the questions of the lessons on it. */
export function bank(topic: TopicId): PQ[] {
  const c = content!, j = c.journeys.find((x) => x.id === topic)
  if (j) return j.stops.flatMap((s) => s.qs)
  if (topic === 'mix') return [...c.journeys.flatMap((x) => x.stops.flatMap((s) => s.qs)), ...c.topics.flatMap((x) => x.qs)]
  return [...c.topics.find((x) => x.id === topic)!.qs, ...(topic === 'worship' ? LESSON_QS.filter((q) => RULES.has(courseOf(q.lesson!).id)) : [])]
}
const everything = () => [...bank('mix'), ...LESSON_QS]
export const questionById = (id: string) => everything().find((q) => q.id === id)

/** What a teen has done in the games. It says nothing about worship, which never earns points here. */
export interface PlayState {
  best: Partial<Record<GameId, number>>
  /** Stars of each stop, and of the last challenge of a journey under `end-` and its id. */
  stars: Record<string, number>
  /** Questions answered wrongly. They come back first, until they are answered well. */
  miss: string[]
  /** Questions met lately, so that a round brings new ones. */
  seen: string[]
  /** From 1 to 3. It moves with each answer and chooses how hard the next round is. */
  skill: number
  daily?: { day: string; marks: string }
  /** Minutes played on this day, for the break. */
  time?: { day: string; sec: number; told?: boolean }
  mute?: boolean
}
export const freshPlay = (): PlayState => ({ best: {}, stars: {}, miss: [], seen: [], skill: 1 })
export const SEEN = 110, BREAK_AFTER = 20 * 60

/** One thing that was asked in a round, for the page after it. */
export interface Mark extends From { id: string; q: Both; a: Both; ok: boolean; why?: Both; ref?: Both }
export const markOf = (q: PQ, ok: boolean): Mark => ({ id: q.id, q: q.q, a: q.o[0], ok, why: q.why, ref: q.ref, stop: q.stop, lesson: q.lesson })

const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x))
/** Saves a round: what to bring back, what was seen, and how hard to go on. */
export function learnFrom(p: PlayState, marks: Mark[]): PlayState {
  const good = new Set(marks.filter((m) => m.ok).map((m) => m.id)), bad = marks.filter((m) => !m.ok).map((m) => m.id), ids = marks.map((m) => m.id)
  return {
    ...p, miss: [...new Set([...p.miss.filter((x) => !good.has(x)), ...bad])].slice(-60), seen: [...p.seen.filter((x) => !ids.includes(x)), ...ids].slice(-SEEN),
    skill: Math.round(clamp(marks.reduce((k, m) => k + (m.ok ? 0.06 : -0.09), p.skill), 1, 3) * 100) / 100,
  }
}
/** Points are multiplied after three right answers in a row, then six, then ten. One mistake starts again. */
export const times = (streak: number) => (streak >= 10 ? 4 : streak >= 6 ? 3 : streak >= 3 ? 2 : 1)

/** Questions for a round: a few that were missed before, then new ones near the right level, easy ones first. */
export function pick(from: PQ[], n: number, p: PlayState, rand: () => number): PQ[] {
  const back = shuffled(from.filter((q) => p.miss.includes(q.id)), rand).slice(0, Math.ceil(n / 4)), used = new Set(back.map((q) => q.id))
  const rate = (q: PQ) => Math.abs(q.l - p.skill) + (p.seen.includes(q.id) ? 2 + p.seen.indexOf(q.id) / SEEN : 0) + rand() * 0.9
  const rest = from.filter((q) => !used.has(q.id)).map((q) => [rate(q), q] as const).sort((a, b) => a[0] - b[0]).slice(0, n - back.length).map((x) => x[1])
  return shuffled([...back, ...rest], rand).sort((a, b) => a.l - b.l)
}
export const seedOf = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7)
/** The same ten questions for everyone on this day, three easy, four medium and three hard. */
export function dailyOf(day: string): PQ[] {
  const rand = rng(seedOf(`athar ${day}`)), all = bank('mix')
  return [1, 2, 3].flatMap((l) => shuffled(all.filter((q) => q.l === l), rand).slice(0, l === 2 ? 4 : 3))
}
/** The choices of a question in a new order. */
export const shuffleChoices = (q: PQ, rand: () => number) => shuffled(q.o.map((o, i) => ({ ...o, right: i === 0 })), rand)

export interface Claim { q: PQ; said: Both; truth: boolean }
/** A question with one answer beside it, right half of the time. */
export function claims(from: PQ[], rand: () => number): Claim[] {
  let run = 0, last = false
  return from.map((q) => {
    let truth = rand() < 0.5
    if (truth === last && ++run >= 3) { truth = !truth; run = 0 } else if (truth !== last) run = 0
    last = truth
    return { q, truth, said: truth ? q.o[0] : q.o[1 + Math.floor(rand() * (q.o.length - 1))] }
  })
}
/** Questions for the minute, enough for a fast player. */
export const raceSet = (p: PlayState, rand: () => number) => claims(pick([...everything()], 60, p, rand).sort((a, b) => a.l - b.l || rand() - 0.5), rand)

/** Puzzles for one round, from easy to hard, the ones not met lately first. */
export const orderSet = (p: PlayState, n: number, rand: () => number) => {
  const late = (o: Order) => (p.seen.includes(o.id) ? 2 : 0) - (p.miss.includes(o.id) ? 1 : 0)
  return [...content!.orders].map((o) => [Math.max(0, o.l - p.skill - 0.5) + late(o) + rand() * 0.8, o] as const).sort((a, b) => a[0] - b[0]).slice(0, n).map((x) => x[1]).sort((a, b) => a.l - b.l)
}
/** Never the right order to begin with. */
export function mixed<T>(xs: T[], rand: () => number): T[] { for (;;) { const y = shuffled(xs, rand); if (y.some((x, i) => x !== xs[i])) return y } }

/** The name of Allah is never one of the falling words. It is written in its place for the player. */
export const holy = (w: string) => /^[وف]?(ا|با|كا|تا|وا|فا|ل)?لله$|^اللهم$/.test(letters(w)) || w.includes('ﷺ')
export const catchSet = (p: PlayState, rand: () => number) =>
  content!.catch.map((c) => [Math.max(0, c.l - p.skill - 0.5) + (p.seen.includes(c.id) ? 2 : 0) - (p.miss.includes(c.id) ? 1 : 0) + rand() * 0.8, c] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1])
/** The next word and two others that do not belong here. */
export function fall(c: Catch, at: number, rand: () => number): string[] {
  const right = c.words[at], seen = new Set([letters(right)]), out: string[] = []
  for (const w of shuffled([...c.words.slice(at + 2), ...content!.catch.filter((x) => x !== c).flatMap((x) => x.words)], rand)) {
    const l = letters(w); if (l.length > 1 && !seen.has(l) && !holy(w)) { seen.add(l); out.push(w) } if (out.length === 2) break
  }
  return shuffled([right, ...out], rand)
}
/** Milliseconds a row of words takes to fall. Faster with skill and with each hadith. */
export const fallTime = (skill: number, done: number) => Math.max(2400, 7000 - skill * 700 - done * 600)

export const STOP_N = 7, END_N = 12, PASS = 0.6
/** A stop asks its own questions, and a few from the stops before it. */
export function stopSet(id: string, p: PlayState, rand: () => number): PQ[] {
  const j = journeyOf(id)!, i = j.stops.findIndex((s) => s.id === id), old = j.stops.slice(0, i).flatMap((s) => s.qs)
  return [...j.stops[i].qs].sort((a, b) => a.l - b.l).concat(pick(old, Math.min(old.length, STOP_N - j.stops[i].qs.length), p, rand))
}
/** The last challenge of a journey: its hardest questions. */
export const endSet = (id: JourneyId, rand: () => number) => shuffled(bank(id), rand).sort((a, b) => b.l - a.l).slice(0, END_N).sort((a, b) => a.l - b.l)
export const starsFor = (right: number, of: number) => (right === of ? 3 : right / of >= 0.8 ? 2 : right / of >= PASS ? 1 : 0)
/** The first stop is open. Each other stop opens when the one before it has a star, and the last challenge after all of them. */
export const isOpen = (j: Journey, i: number, stars: Record<string, number>) => i === 0 || !!stars[j.stops[i - 1].id]
export const doneIn = (j: Journey, stars: Record<string, number>) => j.stops.filter((s) => stars[s.id]).length

/** Adds the seconds of a round. A new day starts from nothing. */
export const playTime = (p: PlayState, day: string, sec: number): PlayState => ({ ...p, time: p.time?.day === day ? { ...p.time, sec: p.time.sec + sec } : { day, sec } })
export const needsBreak = (p: PlayState, day: string) => p.time?.day === day && p.time.sec >= BREAK_AFTER && !p.time.told
