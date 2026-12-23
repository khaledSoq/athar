import { describe, expect, it } from 'vitest'
import { cityById } from '../src/lib/cities'
import { choicesFor, DHIKR, findDhikr, fullAfterPrayer, fullSet, GROUPS, inSet, stepsOf, hiddenIn, letters, OCCASIONS, PASSAGES, quranById, wordsOf } from '../src/lib/content'
import { claim, dhikrOfDay, isReturn, last30, openSet, pickTask, plant, review, type State } from '../src/lib/model'
import { opening } from '../src/lib/content'
import { DUAS, duasIn, findDuas, HADITH_DUAS, isQuran, linked, MANNERS, QURAN_DUAS, SECTIONS, titleOf } from '../src/lib/duas'
import { tr } from '../src/lib/i18n'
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

describe('open doors', () => {
  it('opens each set only in its real time', () => {
    expect((['fajr', 'morning', 'dhuhr', 'asr', 'maghrib', 'isha'] as const).map(openSet)).toEqual(['morning', null, null, 'evening', null, 'sleep'])
  })
  it('every dhikr has a source, a place it was read and both languages', () => {
    expect(new Set(DHIKR.map((d) => d.id)).size).toBe(DHIKR.length)
    for (const d of DHIKR) {
      for (const x of [d.ref, d.cue, ...(d.reward ? [d.reward] : []), ...(d.grade ? [d.grade] : [])]) expect(x.ar && x.en, d.id).toBeTruthy()
      expect(GROUPS, d.id).toContain(d.group)
      if (d.doors.length) expect(d.reward, d.id).toBeTruthy()
      expect(d.src, d.id).toHaveLength(2)
      // Anything outside Bukhari and Muslim shows its grade.
      if (![1681, 735, 1284, 711].includes(d.src[0])) expect(d.grade?.ar, d.id).toBeTruthy()
      for (const u of d.units) { expect(u.count).toBeGreaterThan(0); expect(u.en, d.id).toBeTruthy(); expect(!!u.ar !== !!u.quran, d.id).toBe(true); if (u.quran) expect(quranById(u.quran), d.id).toBeTruthy() }
    }
  })
  it('leaves out the reports the sources dispute', () => {
    const all = JSON.stringify(DHIKR)
    expect(all).not.toMatch(/3474|دُبُرِ كُلِّ صَلَاةٍ مَكْتُوبَةٍ|أَجِرْنِي مِنَ النَّارِ|التَّوَّابِينَ|اكْفِنِي بِحَلَالِكَ/)
    expect(all).not.toMatch(/\u2014|[⦗⦘¬_*]/)
  })
  it('the full set holds the short one, and sleep still ends with aslamtu', () => {
    for (const id of ['morning', 'evening', 'sleep'] as const) {
      const full = fullSet(id); expect(new Set(full).size).toBe(full.length); expect(full.length).toBeGreaterThan(inSet(id).length)
      for (const d of inSet(id)) expect(full).toContain(d)
      for (const s of full.flatMap(stepsOf)) expect(s.ref.ar).toBeTruthy()
    }
    expect(fullSet('sleep').at(-1)!.id).toBe('aslamtu')
    // Morning wording never opens in the evening, nor the reverse.
    expect(JSON.stringify(fullSet('evening').map((d) => d.units))).not.toMatch(/أَصْبَحْن/)
    expect(JSON.stringify(fullSet('morning').filter((d) => !d.id.startsWith('bika')).map((d) => d.units))).not.toMatch(/أَمْسَيْن/)
    expect(fullAfterPrayer(true).length).toBe(fullAfterPrayer(false).length + 1)
  })
  it('finds adhkar by a word in either language, with or without vowels', () => {
    const ids = (q: string) => findDhikr(q).map((d) => d.id)
    expect(ids('مطر')).toContain('rain'); expect(ids('rain')).toContain('rain'); expect(ids('سفر')).toContain('travel'); expect(ids('استخيرك')).toContain('istikhara'); expect(ids('  ')).toEqual([]); expect(ids('zzzz')).toEqual([])
  })
  it('welcomes back after quiet days without counting them', () => {
    const s = { v: 1, lang: 'ar', city: 'riyadh', ready: true, trees: {}, deeds: [], days: { '2026-12-10': { closed: true } } } as unknown as State
    expect(isReturn(s, '2026-12-22')).toBe(true)
    expect(isReturn(s, '2026-12-13')).toBe(false)
    expect(isReturn({ ...s, days: { ...s.days, '2026-12-22': { said: ['palm'] } } }, '2026-12-22')).toBe(false)
    expect(isReturn({ ...s, days: {} }, '2026-12-22')).toBe(false)
  })
  it('shows one dhikr for the whole day and moves on the next', () => {
    expect(dhikrOfDay('2026-12-22').id).toBe(dhikrOfDay('2026-12-22').id)
    expect(dhikrOfDay('2026-12-23').id).not.toBe(dhikrOfDay('2026-12-22').id)
  })
})

describe('adhkar titles', () => {
  it('never cut a phrase short', () => {
    for (const d of DHIKR) for (const u of d.units) if (u.ar) {
      const t = opening(u.ar).replace(/ …$/, '')
      expect(u.ar.startsWith(t), d.id).toBe(true)
      expect(t === u.ar || u.ar[t.length] === '،', d.id).toBe(true)
    }
  })
})

describe('duas', () => {
  it('have unique ids, a source, a grade outside Bukhari and Muslim, and both languages', () => {
    const ids = [...DUAS, ...MANNERS].map((d) => d.id); expect(new Set(ids).size).toBe(ids.length)
    for (const d of [...HADITH_DUAS, ...MANNERS]) {
      for (const x of [d.ref, ...(d.grade ? [d.grade] : []), ...('cue' in d && d.cue ? [d.cue] : []), ...('reward' in d && d.reward ? [d.reward] : [])]) expect(x.ar && x.en, d.id).toBeTruthy()
      expect(d.ar && d.en, d.id).toBeTruthy(); expect(d.src, d.id).toHaveLength(2)
      if (![1681, 735, 711].includes(d.src[0])) expect(d.grade?.ar, d.id).toBeTruthy()
      expect(d.ar, d.id).not.toMatch(/[()\[\]⦗⦘¬_*«»!?\u2014]/)
    }
  })
  it('Quranic duas name their surah, speaker and tafsir, and every section has content', () => {
    for (const d of QURAN_DUAS) { expect(d.ayat.map((a) => a.n)).toEqual(Array.from({ length: d.to - d.from + 1 }, (_, i) => d.from + i)); expect(d.who.ar && d.who.en && d.en && d.tafsir.length, d.id).toBeTruthy(); expect(d.en).not.toMatch(/\[\d+\]/) }
    for (const s of SECTIONS) expect(duasIn(s).length, s).toBeGreaterThan(0)
    expect(DUAS.every((d) => (SECTIONS as string[]).includes(d.sec))).toBe(true)
  })
  it('never repeat a dhikr: those are linked', () => {
    const said = new Set(DHIKR.flatMap((d) => d.units.map((u) => u.ar && letters(u.ar))))
    for (const d of HADITH_DUAS) expect(said.has(letters(d.ar)), d.id).toBe(false)
    for (const s of SECTIONS) for (const d of linked(s)) expect(d, s).toBeTruthy()
  })
  it('titles are a true beginning of the text', () => {
    for (const d of DUAS) { const t = titleOf(d).replace(/ …$/, ''); expect((isQuran(d) ? d.ayat[0].text : d.ar).startsWith(t), d.id).toBe(true) }
  })
  it('leaves out the duas whose notes dispute them', () => expect(JSON.stringify(HADITH_DUAS)).not.toMatch(/نَاصِيَتِي|حِسَابًا يَسِيرًا|ارْزُقْنِي حُبَّكَ/))
  it('search finds duas by need, word and speaker', () => {
    const f = (q: string) => findDuas(q, (s) => [tr('ar')(`d_${s}` as never), tr('en')(`d_${s}` as never)]).map((d) => d.id)
    expect(f('parents')).toContain('q-rabbayani'); expect(f('علما')).toContain('q-ilma'); expect(f('musa')).toContain('q-sadri'); expect(f('الرزق')).toContain('wassi'); expect(f('والدي')).not.toContain('ghalaba'); expect(f('')).toEqual([]); expect(f('zzzz')).toEqual([])
  })
})
