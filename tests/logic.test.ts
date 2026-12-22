import { describe, expect, it } from 'vitest'
import { cityById } from '../src/lib/cities'
import { choicesFor, hiddenIn, letters, OCCASIONS, PASSAGES, wordsOf } from '../src/lib/content'
import { claim, last30, pickTask, plant, review, type State } from '../src/lib/model'
import { addDays, isRamadan, timesFor, whereAreWe } from '../src/lib/time'

const S = (x: Partial<State> = {}): State => ({ v: 1, lang: 'ar', city: 'riyadh', ready: true, trees: {}, days: {}, deeds: [], ...x })
const D = '2026-12-22'

describe('Quran text', () => {
  it('has the right number of ayat, in order', () => {
    const count: Record<number, number> = {}
    for (const p of PASSAGES) { expect(p.ayat.map((a) => a.n)).toEqual(Array.from({ length: p.to - p.from + 1 }, (_, i) => p.from + i)); count[p.surah] = (count[p.surah] ?? 0) + p.ayat.length }
    expect(count).toEqual({ 112: 4, 113: 5, 114: 6, 103: 3, 108: 3, 110: 3, 111: 5, 93: 11 })
  })
  it('splitting into words never changes an ayah', () => {
    for (const p of PASSAGES) for (const a of p.ayat) expect(wordsOf(p).filter((w) => w.ayah === a.n).map((w) => w.text).join(' ')).toBe(a.text)
  })
  it('every word has letters (no loose pause marks)', () => { for (const p of PASSAGES) for (const w of wordsOf(p)) expect(letters(w.text).length).toBeGreaterThan(0) })
  it('occasions point at real passages', () => { for (const id of Object.keys(OCCASIONS)) expect(PASSAGES.some((p) => p.id === id)).toBe(true) })
})
describe('games', () => {
  it('each round keeps the earlier gaps, adds more and leaves the first words', () => {
    for (const p of PASSAGES) {
      const [a, b, c] = [1, 2, 3].map((r) => hiddenIn(p, r, 5))
      expect(a.size).toBeGreaterThan(0)
      for (const k of a) expect(b.has(k)).toBe(true)
      for (const k of b) expect(c.has(k)).toBe(true)
      expect(c.size).toBe(wordsOf(p).filter((w) => w.index > 0).length)
    }
  })
  it('always offers three different choices with the right one', () => {
    for (const p of PASSAGES) wordsOf(p).forEach((w, i) => { const c = choicesFor(p, i, 3); expect(new Set(c.map(letters)).size).toBe(3); expect(c).toContain(w.text) })
  })
})
describe('reviews', () => {
  it('spaces out good recalls', () => {
    let t = plant(D), day = D; const gaps: number[] = []
    for (let i = 0; i < 7; i++) { day = t.due; t = review(t, 0, 10, day); gaps.push((Date.parse(t.due) - Date.parse(day)) / 864e5) }
    expect(gaps).toEqual([1, 3, 7, 14, 21, 30, 30])
  })
  it('brings a weak recall back tomorrow', () => { const t = review({ stage: 3, due: D, health: 1, last: null }, 5, 10, D); expect(t).toMatchObject({ stage: 2, health: 0.5, due: addDays(D, 1) }) })
  it('checks claimed passages the same day', () => expect(claim(D).due).toBe(D))
})
describe('one task at a time', () => {
  it('starts with learning whatever the hour', () => { for (const w of ['fajr', 'morning', 'dhuhr', 'asr', 'maghrib', 'isha'] as const) expect(pickTask(S(), w, D)).toEqual({ kind: 'learn', id: '112' }) })
  it('follows the day', () => {
    const s = S({ trees: { '112': plant(D), '113': claim(D) }, days: { [D]: { learned: ['112'] } } })
    expect(pickTask(s, 'dhuhr', D)).toEqual({ kind: 'practice', id: '112' })
    expect(pickTask(s, 'maghrib', D)).toEqual({ kind: 'recall', id: '113' })
    expect(pickTask(s, 'isha', D)).toEqual({ kind: 'close' })
  })
  it('stops after three reviews and after closing the day', () => {
    const trees = Object.fromEntries(PASSAGES.map((p) => [p.id, claim(D)]))
    expect(pickTask(S({ trees, days: { [D]: { recalled: ['112', '113', '114'] } } }), 'maghrib', D).kind).toBe('rest')
    expect(pickTask(S({ trees, days: { [D]: { closed: true } } }), 'fajr', D)).toEqual({ kind: 'rest', closed: true })
  })
  it('a missed day is only one gap', () => { const m = last30(S({ days: { [D]: { closed: true }, [addDays(D, -2)]: { closed: true } } }), D); expect(m.filter(Boolean).length).toBe(2); expect(m.at(-2)).toBe(false) })
})
describe('prayer times', () => {
  const riyadh = cityById('riyadh')
  it('are in order, with Isha 90 minutes after Maghrib', () => { const t = timesFor(D, riyadh); expect(t.fajr < t.sunrise && t.sunrise < t.dhuhr && t.dhuhr < t.asr && t.asr < t.maghrib).toBe(true); expect((+t.isha - +t.maghrib) / 6e4).toBe(90) })
  it('add 30 minutes to Isha in Ramadan', () => { const r = Array.from({ length: 365 }, (_, i) => addDays('2027-01-01', i)).filter(isRamadan); expect([29, 30]).toContain(r.length); const t = timesFor(r[3], riyadh); expect((+t.isha - +t.maghrib) / 6e4).toBe(120) })
  it('count the hours after midnight as the evening before', () => { const w = whereAreWe(new Date('2026-12-22T22:30:00Z'), riyadh); expect(w.window).toBe('isha'); expect(w.day).toBe(D); expect(w.next.prayer).toBe('fajr') })
  it('knows the window by the city clock', () => { expect(whereAreWe(new Date('2026-12-22T10:00:00Z'), riyadh).window).toBe('dhuhr'); expect(whereAreWe(new Date('2026-12-22T10:00:00Z'), cityById('jakarta')).window).toBe('asr') })
})
