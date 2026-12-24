import { rng } from '../src/lib/content'
import { describe, expect, it } from 'vitest'
import { CITIES, cityById, cityOf, kmBetween, methodFor, placeAt } from '../src/lib/cities'
import { declination, kmToKaaba, pointOf, qiblaFrom, trueHeading, turnTo } from '../src/lib/qibla'
import { choicesFor, DHIKR, findDhikr, fullAfterPrayer, fullSet, GROUPS, inSet, stepsOf, hiddenIn, letters, OCCASIONS, quranById, wordsOf } from '../src/lib/content'
import { claim, claimAll, dhikrOfDay, dueRun, isReturn, last30, nextNew, openSet, palmState, pickTask, plant, review, togglePlan, type State } from '../src/lib/model'
import { JUZ, loadJuz, nearby, ORDER, palmAfter, palmById, PALMS, palmOf, partById, partOfWord, readParts, runsOf, SURAHS } from '../src/lib/garden'
import { startsSurah } from '../src/ui/Quran'
import { opening } from '../src/lib/content'
import { DUAS, duasIn, findDuas, HADITH_DUAS, isQuran, linked, MANNERS, QURAN_DUAS, SECTIONS, titleOf } from '../src/lib/duas'
import { tr } from '../src/lib/i18n'
import { upgrade } from '../src/lib/store'
import { byDay, digits, lockWith, seal, unlock } from '../src/lib/vault'
import { AFTER_ISHA, channelsFor, DAYS, NONE, planReminders, remindOf, SOUNDS } from '../src/lib/reminders'
import { bank, claims, dailyOf, freshPlay, isOpen, learnFrom, LESSON_QS, loadPlay, markOf, meet, mixed, needsBreak, personById, pick, playTime, saidChoices, saidSet, starsFor, stopById, stopSet, whoChoices, whoSet, worth } from '../src/lib/play'
import { DRAWN } from '../src/ui/Marks'
import { ayahById, choices, findLessons, LESSONS, LIFE, PILLARS } from '../src/lib/lessons'
import { amount, pure, zakat, type Wealth } from '../src/lib/zakat'
import { dhikrById } from '../src/lib/content'
import { addDays, isRamadan, timesFor, whereAreWe } from '../src/lib/time'

const S = (x: Partial<State> = {}): State => ({ v: 1, lang: 'ar', city: 'riyadh', ready: true, trees: {}, days: {}, deeds: [], ...x })
const D = '2026-12-22'
for (let j = 1; j <= 30; j++) await loadJuz(j)
const PARTS = PALMS.flatMap((p) => p.parts), PASSAGES = PARTS.map((x) => readParts([x]))

describe('Quran text', () => {
  const whole = PALMS.map((p) => readParts(p.parts))
  it('holds all 6236 ayat of the 114 surahs once, in order', () => {
    const ids = PALMS.flatMap((_, i) => whole[i].ayat.map((a) => a.id)); expect(ids).toEqual(Array.from({ length: 6236 }, (_, i) => i + 1)); expect(SURAHS).toHaveLength(114)
    for (const p of whole) { expect(p.ayat.map((a) => a.n)).toEqual(Array.from({ length: p.to - p.from + 1 }, (_, i) => p.from + i)); for (const a of p.ayat) expect(a.ar.text && a.en.text).toBeTruthy() }
  })
  it('has thirty groves that start where each juz starts', () => {
    expect(JUZ.map((x) => { const p = x[0].parts[0]; return `${p.surah}:${p.from}` }).join(' ')).toBe('1:1 2:142 2:253 3:93 4:24 4:148 5:82 6:111 7:88 8:41 9:93 11:6 12:53 15:1 17:1 18:75 21:1 23:1 25:21 27:56 29:46 33:31 36:28 39:32 41:47 46:1 51:31 58:1 67:1 78:1')
    expect(new Set(PALMS.map((p) => p.id)).size).toBe(PALMS.length); expect(new Set(PARTS.map((p) => p.id)).size).toBe(PARTS.length)
    expect(PALMS.filter((p) => p.surah === 2).map((p) => p.page).at(-1)).toBe(48); expect(PALMS.find((p) => p.surah === 2)).toMatchObject({ page: 1, leaf: 2 }); expect(PALMS.at(-1)).toMatchObject({ surah: 114, page: 0, leaf: 604 })
  })
  it('cuts a long ayah only where the mushaf allows a stop, and joins it again unchanged', () => {
    for (const x of PARTS) if (x.cut && x.cut.k < x.cut.of) expect(readParts([x]).ayat[0].text, x.id).toMatch(/[\u06d6\u06d7\u06d8\u06da][\u06dd-\u06ed]*$/)
    for (const p of PALMS) { const ws = p.parts.flatMap((x) => wordsOf(readParts([x]))), all = wordsOf(readParts(p.parts)); expect(ws.map((w) => w.key + w.text)).toEqual(all.map((w) => w.key + w.text)); for (const w of all) expect(partOfWord(p.parts, w.key)).toBeDefined() }
  })
  it('shows the basmala before every surah but two', () => { expect(PASSAGES.filter(startsSurah)).toHaveLength(112) })
  it('splitting into words never changes an ayah', () => { for (const p of PASSAGES) for (const a of p.ayat) expect(wordsOf(p).filter((w) => w.ayah === a.n).map((w) => w.text).join(' ')).toBe(a.text) })
  it('every word has letters (no loose pause marks)', () => { for (const p of PASSAGES) for (const w of wordsOf(p)) expect(letters(w.text).length).toBeGreaterThan(0) })
  it('occasions point at real passages', () => { for (const id of Object.keys(OCCASIONS)) expect(partById(id)?.id).toBe(id) })
})
describe('games', () => {
  it('each round keeps the earlier gaps, adds more and leaves the first words', () => {
    for (const p of PASSAGES) {
      const [a, b, c] = [1, 2, 3].map((r) => hiddenIn(p, r, 5))
      expect(a.size).toBeGreaterThan(0)
      for (const k of a) expect(b.has(k)).toBe(true)
      for (const k of b) expect(c.has(k)).toBe(true)
      expect(c.size).toBe(wordsOf(p).filter((w) => !w.lead).length)
    }
  })
  it('always offers three different choices with the right one', () => {
    for (const palm of PALMS) { const more = nearby(palm); for (const x of palm.parts) { const p = readParts([x]); wordsOf(p).forEach((w, i) => { const c = choicesFor(p, i, 3, more); if (new Set(c.map(letters)).size !== 3 || !c.includes(w.text)) throw new Error(`${x.id} ${w.text}: ${c}`) }) } }
  })
})
describe('reviews', () => {
  it('spaces out good recalls', () => {
    let t = plant(D), day = D; const gaps: number[] = []
    for (let i = 0; i < 7; i++) { day = t.due; t = review(t, 0, 10, day); gaps.push((Date.parse(t.due) - Date.parse(day)) / 864e5) }
    expect(gaps).toEqual([1, 3, 7, 14, 21, 30, 30])
  })
  it('brings a weak recall back tomorrow', () => { const t = review({ stage: 3, due: D, health: 1, last: null }, 5, 10, D); expect(t).toMatchObject({ stage: 2, health: 0.5, due: addDays(D, 1) }) })
  it('does not grow a palm faster for reciting before its day', () => { const t = { stage: 2, due: addDays(D, 5), health: 0.9, last: null }; expect(review(t, 0, 10, D)).toMatchObject({ stage: 2, due: t.due, health: 1 }); expect(review(t, 5, 10, D).stage).toBe(1) })
  it('checks claimed passages the same day', () => expect(claim(D).due).toBe(D))
})
describe('one task at a time', () => {
  it('starts with learning whatever the hour', () => { for (const w of ['fajr', 'morning', 'dhuhr', 'asr', 'maghrib', 'isha'] as const) expect(pickTask(S(), w, D)).toEqual({ kind: 'learn', id: '1' }) })
  it('follows the day', () => {
    const s = S({ trees: { '112': plant(D), '113': claim(D) }, days: { [D]: { learned: ['112'] } } })
    expect(pickTask(s, 'dhuhr', D)).toEqual({ kind: 'practice', id: '112' })
    expect(pickTask(s, 'maghrib', D)).toEqual({ kind: 'recall', ids: ['113'] })
    expect(pickTask(s, 'isha', D)).toEqual({ kind: 'close' })
  })
  it('stops after three reviews and after closing the day', () => {
    const trees = Object.fromEntries(['112', '113', '114', '111'].map((id) => [id, claim(D)]))
    expect(pickTask(S({ trees, days: { [D]: { recalled: ['112', '113', '114'] } } }), 'maghrib', D).kind).toBe('rest')
    expect(pickTask(S({ trees, days: { [D]: { closed: true } } }), 'fajr', D)).toEqual({ kind: 'rest', closed: true })
  })
  it('a missed day is only one gap', () => { const m = last30(S({ days: { [D]: { closed: true }, [addDays(D, -2)]: { closed: true } } }), D); expect(m.filter(Boolean).length).toBe(2); expect(m.at(-2)).toBe(false) })
})
describe('the garden', () => {
  const T = (due: string, stage = 1, health: number | null = 1) => ({ stage, due, health, last: null }), page = palmById('2p1j1')!, trees = (ids: string[], due = D) => Object.fromEntries(ids.map((id) => [id, T(due)]))
  it('goes from al-Fatihah to an-Nas back to an-Naba, then the other juz', () => {
    expect(new Set(ORDER).size).toBe(PALMS.length); expect(ORDER.slice(0, 5).map((p) => p.id)).toEqual(['1', '114', '113', '112', '111']); expect(ORDER[42].surah).toBe(78); expect(ORDER[43].surah).toBe(67); expect(palmAfter(palmById('2p20j1')!)?.id).toBe('2p21j2')
  })
  it('finishes a palm, then the surah, before anything else', () => {
    const [a, b] = page.parts; expect(nextNew(S({ at: a.id, trees: trees([a.id]) }))).toBe(b.id)
    const full = trees(page.parts.map((x) => x.id)); expect(palmOf(nextNew(S({ at: b.id, trees: full }))!).page).toBe(2)
    expect(nextNew(S({ trees: trees(['1']) }))).toBe('114'); expect(nextNew(S({ trees: trees(PARTS.map((x) => x.id)) }))).toBeUndefined()
  })
  it('recites due passages of one palm together, three at most, and never over a gap', () => {
    const p = PALMS.find((x) => x.parts.length >= 6)!, ids = p.parts.map((x) => x.id)
    expect(dueRun(S({ trees: trees(ids) }), D)).toEqual(ids.slice(0, 3)); expect(dueRun(S({ trees: trees([ids[0], ids[2], ids[3]]) }), D)).toEqual([ids[0]]); expect(dueRun(S({ trees: trees(ids, addDays(D, 1)) }), D)).toEqual([])
    expect(runsOf(p.parts, (id) => id !== ids[1]).map((x) => x.length)).toEqual([1, ids.length - 2])
  })
  it('a palm grows with all its passages', () => {
    const ids = page.parts.map((x) => x.id), st = (t: State['trees']) => palmState(S({ trees: t }), page, D)
    expect(st({})).toMatchObject({ planted: 0, stage: 0, health: null }); expect(st({ [ids[0]]: T(D, 6) }).stage).toBeLessThan(6); expect(st(Object.fromEntries(ids.map((id) => [id, T(D, 6)]))).stage).toBe(6)
  })
  it('spreads a known juz over the days, and leaves what is planted', () => {
    const ids = JUZ[29].flatMap((p) => p.parts.map((x) => x.id)), t = claimAll({ '112': T('2027-02-01', 5) }, ids, D), n = (d: string) => Object.values(t).filter((x) => x.due === d).length
    expect(t['112'].stage).toBe(5); expect(n(D)).toBe(3); expect(n(addDays(D, 1))).toBe(3); expect(Object.keys(t)).toHaveLength(ids.length)
  })
  it('moves the palms of version 0.3 to their new names', () => {
    const s = upgrade(S({ trees: { '93a': T(D, 3), '93b': T(D), '112': T(D, 6), nothing: T(D) }, days: { [D]: { learned: ['93a'], recalled: ['112', 'nothing'] } } }))
    expect(Object.keys(s.trees).sort()).toEqual(['112', '93:1-5', '93:6-11']); expect(s.trees['93:1-5'].stage).toBe(3); expect(s.days[D]).toEqual({ learned: ['93:1-5'], recalled: ['112'] })
    for (const id of ['112', '113', '114', '103', '108', '110', '111']) expect(partById(id)?.id).toBe(id)
  })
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

describe('lessons', () => {
  const both = (x: { ar: string; en: string }) => !!x.ar && !!x.en
  it('have unique ids, both languages, and links that lead somewhere', () => {
    expect(new Set(LESSONS.map((l) => l.id)).size).toBe(LESSONS.length)
    for (const l of LESSONS) {
      expect(both(l.title) && l.blocks.length > 0, l.id).toBe(true)
      for (const b of l.blocks) {
        if (b.k === 'ayah') { const a = ayahById(b.id); expect(a?.en && a.tafsir.length && a.ayat.every((x) => x.text), b.id).toBeTruthy(); continue }
        const parts: { ar: string; en: string }[] = 'items' in b ? b.items : 'rows' in b ? [...b.cols, ...b.rows.flat()] : [b]
        for (const x of parts) { expect(both(x), `${l.id} ${x.ar}`).toBe(true); expect(x.en, l.id).not.toMatch(/[\u0600-\u06FF]/); expect(x.ar + x.en, l.id).not.toMatch(/[\u2014⦗⦘¬_*]/) }
        if (b.k === 'list' || b.k === 'steps') for (const x of b.items) for (const id of x.say ?? []) expect(dhikrById(id), id).toBeTruthy()
        if (b.k === 'table') for (const r of b.rows) expect(r).toHaveLength(b.cols.length)
      }
    }
  })
  it('name the page behind every quotation and hadith', () => {
    for (const l of LESSONS) for (const b of l.blocks) {
      if (b.k === 'hadith' || b.k === 'quote') expect(b.ref && both(b.ref) && ((b.src?.length ?? 0) >= 2 || (b.k === 'hadith' && /^(Sahih|Jami‘|Sunan) .+ \d+$/.test(b.ref.en))), `${l.id} ${b.k}`).toBe(true)
      if (b.k === 'matn') expect(b.src).toEqual([239, b.p])
      if (b.k === 'hadith' && ![735, 711].includes(b.src?.[0] ?? 0) && !/Sahih (al-Bukhari|Muslim) \d/.test(b.ref!.en)) expect(b.grade?.ar, l.id).toBeTruthy()
    }
    // Every pillar but the first carries rulings with a page of 'Umdat al-Fiqh, a hadith and an ayah.
    for (const c of PILLARS.slice(1)) for (const want of ['11315', 'hadith', 'ayah']) expect(c.lessons.some((l) => l.blocks.some((b) => b.k === want || String(b.src?.[0]) === want)), `${c.id} ${want}`).toBe(true)
  })
  it('have the Forty in order, each with its hadith, what it teaches and one question', () => {
    const [forty, fiqh, adab] = LIFE
    expect(forty.lessons.map((l) => l.id)).toEqual(Array.from({ length: 42 }, (_, i) => `n${i + 1}`))
    for (const l of forty.lessons) { expect(l.blocks[0].k, l.id).toBe('hadith'); expect(l.blocks.some((b) => b.k === 'list' && b.ref), l.id).toBe(true); expect(l.quiz, l.id).toHaveLength(1) }
    for (const id of ['n30', 'n41']) expect(LESSONS.find((l) => l.id === id)!.blocks.some((b) => b.k === 'diff' && b.ref), id).toBe(true)
    for (const id of ['n8', 'n14', 'n34']) expect(LESSONS.find((l) => l.id === id)!.blocks.some((b) => b.k === 'teacher'), id).toBe(true)
    for (const l of [...fiqh.lessons, ...adab.lessons]) expect(l.blocks.some((b) => b.k === 'hadith' || b.k === 'ayah') && l.quiz.length, l.id).toBeTruthy()
  })
  it('questions have one right answer and do not always show it first', () => {
    const firsts = LESSONS.flatMap((l) => l.quiz.map((q, i) => { const xs = choices(l, i); expect(xs.filter((x) => x.right)).toHaveLength(1); expect(new Set(q.o.map((o) => o.ar)).size).toBe(q.o.length); return xs[0].right }))
    expect(firsts.filter(Boolean).length / firsts.length).toBeLessThan(0.6)
  })
  it('keeps the hard passages of the text whole and marked', () => {
    for (const id of ['u2', 'u5', 'u7', 'u9']) expect(LESSONS.find((l) => l.id === id)!.blocks.some((b) => b.k === 'teacher'), id).toBe(true)
  })
  it('search finds a lesson by its title first and by its text', () => {
    expect(findLessons('الوضوء')[0].id).toBe('p2'); expect(findLessons('umrah')[0].id).toBe('h4'); expect(findLessons('nisab').map((l) => l.id)).toContain('z2'); expect(findLessons('الوالدان')[0].id).toBe('a11'); expect(findLessons('gambling').map((l) => l.id)).toContain('l8'); expect(findLessons('')).toEqual([])
  })
})

describe('zakat', () => {
  const none: Wealth = { goldPrice: 400, silverPrice: 5, cash: 0, goods: 0, owedToMe: 0, silver: 0, gold: {}, worn: {}, debts: 0, countWorn: false, lessDebts: true }
  const z = (w: Partial<Wealth>) => zakat({ ...none, ...w })
  it('uses the lower nisab for money and goods', () => {
    expect(z({ cash: 2974 })).toMatchObject({ by: 'silver', nisab: 2975, due: false, zakat: 0 })
    expect(z({ cash: 2975 }).zakat).toBeCloseTo(74.375); expect(z({ cash: 10000 }).zakat).toBeCloseTo(250)
    expect(z({ cash: 10000, silverPrice: 90 })).toMatchObject({ by: 'gold', nisab: 34000, due: false })
    expect(z({ cash: 1000, goods: 1500, owedToMe: 500 }).zakat).toBeCloseTo(75)
  })
  it('measures metal alone by its own weight, and by karat', () => {
    expect(z({ gold: { 24: 84.9 } }).due).toBe(false); expect(z({ gold: { 24: 85 } }).zakat).toBeCloseTo(850)
    expect(pure({ 21: 80, 18: 40 })).toBeCloseTo(100); expect(z({ gold: { 21: 97 } }).due).toBe(false); expect(z({ gold: { 21: 98 } }).due).toBe(true)
    expect(z({ silver: 594 }).due).toBe(false); expect(z({ silver: 595 }).zakat).toBeCloseTo(74.375)
    expect(z({ gold: { 24: 42.5 }, silver: 297.5 })).toMatchObject({ by: 'parts', due: true }); expect(z({ gold: { 24: 42 }, silver: 297 }).due).toBe(false)
    expect(z({ gold: { 24: 85 }, silverPrice: 0 }).due).toBe(true)
  })
  it('lets the person choose on worn gold and on debts', () => {
    expect(z({ worn: { 24: 100 } }).due).toBe(false); expect(z({ worn: { 24: 100 }, countWorn: true }).zakat).toBeCloseTo(1000)
    expect(z({ cash: 5000, debts: 2500 }).due).toBe(false); expect(z({ cash: 5000, debts: 2500, lessDebts: false }).zakat).toBeCloseTo(125); expect(z({ cash: 100, debts: 900 }).net).toBe(0)
    expect(z({ gold: { 24: 100 }, debts: 8000 }).due).toBe(false)
  })
  it('waits for both prices before judging money', () => expect(z({ cash: 9999, silverPrice: 0 })).toMatchObject({ ready: false, due: false, zakat: 0 }))
  it('reads Arabic and Latin digits and refuses words', () => {
    expect(amount('١٢٬٥٠٠٫٧٥')).toBe(12500.75); expect(amount('12,500.75')).toBe(12500.75); expect(amount('')).toBe(0); expect(amount('abc')).toBeNull(); expect(amount('-5')).toBeNull(); expect(amount('1.2.3')).toBeNull()
  })
})

describe('reminders', () => {
  const riyadh = cityById('riyadh'), now = new Date('2026-12-23T09:00:00Z'), day = '2026-12-23'
  const all = { prayers: ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const, before: 0 as const, morning: true, evening: true, sleep: '22:00', close: true }
  const plan = (r: object, at = now, l: 'ar' | 'en' = 'en') => planReminders({ ...NONE, ...r }, riyadh, l, at)
  it('plans nothing until something is chosen', () => expect(plan({})).toEqual([]))
  it('plans only what is ahead, in order, with one id each, and stays under the phone limit', () => {
    const xs = plan(all)
    expect(xs.every((x) => x.at > now)).toBe(true); expect(xs.map((x) => +x.at)).toEqual([...xs.map((x) => +x.at)].sort((a, b) => a - b))
    expect(new Set(xs.map((x) => x.id)).size).toBe(xs.length); expect(xs.length).toBeLessThanOrEqual(DAYS * 9); expect(xs.length).toBeLessThan(500); expect(xs.every((x) => x.id < 2 ** 31)).toBe(true)
  })
  it('follows the prayer times of the city', () => {
    const t = timesFor(day, riyadh)
    expect(plan({ prayers: ['maghrib'] })[0]).toMatchObject({ at: t.maghrib, title: 'It is time for Maghrib', body: 'Riyadh time' })
    expect(+plan({ prayers: ['maghrib'], before: 20 })[0].at).toBe(+t.maghrib - 20 * 6e4)
    expect(plan({ prayers: ['maghrib'], before: 20 }, now, 'ar')[0].title).toBe('بقي ٢٠ دقيقة على المغرب')
  })
  it('opens the adhkar inside their own time, all year and in every city', () => {
    for (const c of CITIES) for (const d of ['2026-06-21', '2026-12-21', '2027-02-20']) {
      const t = timesFor(d, c), xs = planReminders({ ...NONE, morning: true, evening: true }, c, 'en', new Date(+t.fajr - 6e4))
      expect(xs[0].set, `${c.id} ${d}`).toBe('morning'); expect(xs[0].at < t.sunrise, `${c.id} ${d}`).toBe(true)
      expect(xs[1].set, `${c.id} ${d}`).toBe('evening'); expect(xs[1].at < t.maghrib, `${c.id} ${d}`).toBe(true)
    }
  })
  it('reminds to close the day after Isha, on days not closed yet', () => {
    const t = timesFor(day, riyadh), xs = plan({ close: true })
    expect(xs[0]).toMatchObject({ set: 'close', at: new Date(+t.isha + AFTER_ISHA * 6e4) }); expect(xs).toHaveLength(DAYS)
    expect(planReminders({ ...NONE, close: true }, riyadh, 'ar', now, (d) => d === day)[0].at.toISOString().slice(0, 10)).toBe('2026-12-24')
  })
  it('gives every reminder a channel that exists, and every sound a file', () => {
    const files = Object.keys(import.meta.glob('/android/app/src/main/res/raw/*.ogg'))
    for (const sound of SOUNDS) for (const before of [0, 10] as const) {
      const r = { ...NONE, ...all, prayers: [...all.prayers], sound, before }, list = channelsFor(r, 'ar'), ids = new Set(list.map((x) => x.id))
      for (const x of planReminders(r, riyadh, 'ar', now)) expect(ids.has(x.channel), x.channel).toBe(true)
      for (const c of list) { expect(c.sound === 'file').toBe(!!c.file); if (c.file) expect(files, c.file).toContain(`/android/app/src/main/res/raw/${c.file}.ogg`) }
    }
  })
  it('sounds the takbir only when the time begins, with its own words for Fajr', () => {
    const at = (r: object) => new Set(plan({ prayers: ['fajr', 'dhuhr'], sound: 'makkah', ...r }).map((x) => x.channel))
    expect(at({})).toEqual(new Set(['prayer-makkah', 'prayer-makkah-fajr'])); expect(at({ before: 10 })).toEqual(new Set(['prayer-tone']))
    expect(plan({ morning: true, sound: 'madinah' })[0].channel).toBe('adhkar-tone'); expect(plan({ morning: true, sound: 'vibrate' })[0].channel).toBe('adhkar-vibrate')
  })
  it('fills in choices that an older version did not have', () => expect(remindOf({ remind: { prayers: ['asr'], before: 10 } })).toMatchObject({ prayers: ['asr'], close: false, sound: 'tone' }))
  it('never blames or counts', () => { for (const l of ['ar', 'en'] as const) for (const x of plan(all, now, l)) expect(x.title + x.body).not.toMatch(/miss|late|streak|فات|تأخر|نسيت/i) })
})

describe('place', () => {
  const khobar = placeAt(26.28734, 50.20812, 'Asia/Riyadh')
  it('is rounded, and named after a city only when one is near', () => {
    expect(khobar).toEqual({ lat: 26.287, lng: 50.208, tz: 'Asia/Riyadh', method: 'UmmAlQura' })
    expect(cityOf({ city: 'riyadh', place: khobar }).name.en).toMatch(/\(my location\)$/)
    expect(cityOf({ city: 'riyadh', place: placeAt(20, 50, 'Asia/Riyadh') }).name.en).toBe('My location')
    expect(cityOf({ city: 'jeddah' }).id).toBe('jeddah')
  })
  it('gives the same times as the city it stands in, within a minute', () => {
    const a = timesFor('2027-02-20', cityOf({ city: 'riyadh', place: placeAt(26.2172, 50.1971, 'Asia/Riyadh') })), b = timesFor('2027-02-20', cityById('khobar'))
    for (const k of ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'] as const) expect(Math.abs(+a[k] - +b[k])).toBeLessThanOrEqual(6e4)
  })
  it('is not misled by a phone set to another time zone', () => expect(placeAt(26.287, 50.208, 'UTC')).toEqual(khobar))
  it('uses the method of the country, and every listed city agrees with it', () => {
    for (const c of CITIES) expect(methodFor(c.tz), c.id).toBe(c.method)
    expect(methodFor('America/New_York')).toBe('NorthAmerica'); expect(methodFor('Africa/Lagos')).toBe('MuslimWorldLeague')
  })
})

describe('qibla', () => {
  // The same bearing worked out a second way, with vectors instead of the library's formula.
  const second = (p: { lat: number; lng: number }) => {
    const r = Math.PI / 180, v = (a: number, o: number) => [Math.cos(a * r) * Math.cos(o * r), Math.cos(a * r) * Math.sin(o * r), Math.sin(a * r)], k = v(21.4225241, 39.8261818)
    const n = [-Math.sin(p.lat * r) * Math.cos(p.lng * r), -Math.sin(p.lat * r) * Math.sin(p.lng * r), Math.cos(p.lat * r)], e = [-Math.sin(p.lng * r), Math.cos(p.lng * r), 0], dot = (a: number[], b: number[]) => a.reduce((s, x, i) => s + x * b[i], 0)
    return ((Math.atan2(dot(k, e), dot(k, n)) / r) + 360) % 360
  }
  it('points to the Kabah from every city, checked by a second method', () => {
    for (const c of CITIES) if (kmToKaaba(c) > 5) expect(Math.abs(turnTo(qiblaFrom(c), second(c))), c.id).toBeLessThan(0.05)
    expect(qiblaFrom(cityById('london'))).toBeCloseTo(119, 0); expect(qiblaFrom({ lat: 40.7128, lng: -74.0059 })).toBeCloseTo(58.5, 0)
  })
  it('knows distances and points of the compass', () => {
    expect(kmToKaaba(cityById('jeddah'))).toBeGreaterThan(60); expect(kmToKaaba(cityById('jeddah'))).toBeLessThan(75); expect(kmBetween(cityById('riyadh'), cityById('khobar'))).toBeCloseTo(390, -1.5)
    expect(pointOf(qiblaFrom(cityById('riyadh')))).toBe('sw'); expect(pointOf(359)).toBe('n'); expect(pointOf(qiblaFrom(cityById('jakarta')))).toBe('nw')
  })
  it('corrects the compass to true north with the current magnetic model', () => {
    // First line of NOAA's published test values for WMM2025: 80 N, 0 E, sea level, 2025.0.
    expect(declination({ lat: 80, lng: 0 }, new Date('2025-01-01T00:00:00Z'))).toBeCloseTo(1.28, 1)
    const d = declination(cityById('riyadh'), new Date('2026-12-23')); expect(d).toBeGreaterThan(2); expect(d).toBeLessThan(5)
    expect(trueHeading(359, cityById('riyadh'), new Date('2026-12-23'))).toBeCloseTo(359 + d - 360, 5)
  })
  it('turns the shorter way', () => { expect(turnTo(350, 10)).toBe(20); expect(turnTo(10, 350)).toBe(-20); expect(turnTo(0, 244)).toBe(-116); expect(turnTo(730, 10)).toBe(0) })
})

describe('the plan for tomorrow', () => {
  it('takes several choices for several prayers, in the order of the day', () => {
    const p = togglePlan(togglePlan(togglePlan([], 'isha', 'read'), 'fajr', 'review'), 'fajr', 'adhkar')
    expect(p.map((x) => `${x.after} ${x.act}`)).toEqual(['fajr adhkar', 'fajr review', 'isha read'])
    expect(togglePlan(p, 'fajr', 'review').map((x) => x.act)).toEqual(['adhkar', 'read'])
  })
  it('keeps the plan written with version 0.2', () => {
    const old = { v: 1, lang: 'ar', city: 'riyadh', ready: true, trees: {}, deeds: [], days: { '2026-12-23': { closed: true } }, plan: { after: 'fajr', act: 'read', for: '2026-12-24' } } as unknown as Parameters<typeof upgrade>[0]
    const s = upgrade(old); expect(s.days['2026-12-24']?.plan).toEqual([{ after: 'fajr', act: 'read' }]); expect(s).not.toHaveProperty('plan'); expect(upgrade(s)).toEqual(s)
  })
})

describe('private deeds', () => {
  const deeds = [{ id: 1, day: '2026-12-20', text: 'سقيت قطة' }, { id: 3, day: '2026-12-23', text: 'b' }, { id: 2, day: '2026-12-23', text: 'a' }]
  it('open with the right PIN only, and nothing readable is stored', async () => {
    const v = await seal(await lockWith('4821', deeds))
    expect((await unlock(v, '4821'))?.deeds).toEqual(deeds); expect(await unlock(v, '4822')).toBeNull(); expect(JSON.stringify(v)).not.toMatch(/قطة|4821/)
  })
  it('are listed by date, newest first', () => expect(byDay(deeds).map(([d, xs]) => [d, xs.map((x) => x.id)])).toEqual([['2026-12-23', [3, 2]], ['2026-12-20', [1]]]))
  it('take a PIN from an Arabic keyboard', () => expect(digits('٤٨a21٩')).toBe('4821'))
})

describe('games', async () => {
  const c = await loadPlay(), rand = () => rng(5), all = [...bank('mix'), ...LESSON_QS], p = freshPlay()
  const both = (x?: { ar: string; en: string }) => !!x && !!x.ar && !!x.en && !/[\u0600-\u06FF]/.test(x.en.replace(/ﷺ/g, ''))
  it('every question has one right answer, context, a source and somewhere to read more', () => {
    const qs = bank('mix'); expect(qs.length).toBeGreaterThan(160); expect(new Set(all.map((q) => q.id)).size).toBe(all.length)
    for (const q of qs) {
      expect(both(q.q) && both(q.why) && both(q.ref) && q.o.every(both), q.id).toBe(true); expect(q.o, q.id).toHaveLength(4); expect(new Set(q.o.map((o) => o.ar)).size, q.id).toBe(4); expect([1, 2, 3], q.id).toContain(q.l)
      expect(q.stop ? stopById(q.stop) : LESSONS.find((l) => l.id === q.lesson), q.id).toBeTruthy()
    }
    expect(JSON.stringify(c)).not.toMatch(/\u2014/)
  })
  it('stops have a story, a source and a drawing', () => {
    for (const j of c.journeys) for (const s of j.stops) { expect(both(s.title) && both(s.story) && both(s.ref) && s.qs.length >= 3, s.id).toBe(true); expect(DRAWN.has(s.id), s.id).toBe(true) }
  })
  it('ordering puzzles never start solved and lead somewhere', () => {
    for (const o of c.orders) { expect(o.items.length, o.id).toBeGreaterThan(3); expect(new Set(o.items.map((x) => x.ar)).size, o.id).toBe(o.items.length); expect(o.stop ? stopById(o.stop) : LESSONS.find((l) => l.id === o.lesson), o.id).toBeTruthy(); expect(both(o.why), o.id).toBe(true); expect(mixed(o.items, rand())).not.toEqual(o.items) }
  })
  it('a hundred people, each with three hints, a story and a source, and no hint gives the name', () => {
    expect(c.people).toHaveLength(100); expect(new Set(c.people.map((x) => x.id)).size).toBe(100); expect(new Set(c.people.map((x) => x.name.ar)).size).toBe(100)
    for (const x of c.people) { expect([x.name, x.clue, ...x.hints, x.story, x.ref].every(both), x.id).toBe(true); expect(x.hints, x.id).toHaveLength(3); expect([x.clue, ...x.hints].some((h) => h.ar.includes(x.name.ar) || h.en.includes(x.name.en)), x.id).toBe(false) }
  })
  it('no one comes back before all hundred have come', () => {
    let q = p; const order: string[] = []
    for (let k = 0; k < 10; k++) { const set = whoSet(q, rng(k + 1)); expect(set).toHaveLength(10); for (const x of set) { order.push(x.id); q = meet(q, [x.id], []) } }
    expect(new Set(order).size).toBe(100); expect(q.met).toEqual([]); expect(whoSet({ ...p, met: c.people.slice(0, 96).map((x) => x.id) }, rand())).toHaveLength(10)
  })
  it('each hint takes a quarter, and the choices are four people of one kind', () => {
    expect([0, 1, 2, 3].map(worth)).toEqual([100, 75, 50, 25])
    for (const x of c.people) { const o = whoChoices(x, rand()); expect(new Set(o.map((y) => y.id)).size, x.id).toBe(4); expect(o.includes(x) && o.every((y) => y.g === x.g), x.id).toBe(true) }
  })
  it('each hadith is whole, sourced, hides its narrator and never offers another who narrated it', () => {
    expect(new Set(c.said.map((x) => x.id)).size).toBe(c.said.length); expect(c.said.length).toBeGreaterThan(50)
    for (const x of c.said) {
      const w = personById(x.who)!; expect(w, x.id).toBeTruthy(); expect(both(x.ref) && !!x.ar && !/[\u0600-\u06FF]/.test(x.en.replace(/ﷺ/g, '')), x.id).toBe(true); expect(x.en.includes(w.name.en), x.id).toBe(false); expect(x.ar, x.id).not.toMatch(/\uFFFD/); expect((x.ar.match(/«/g) ?? []).length, x.id).toBe((x.ar.match(/»/g) ?? []).length)
      for (let k = 0; k < 6; k++) { const o = saidChoices(x, rng(k)); expect(new Set(o.map((y) => y.id)).size, x.id).toBe(4); expect(o.includes(w), x.id).toBe(true); expect(o.some((y) => x.not.includes(y.id)), x.id).toBe(false) }
    }
    const set = saidSet(p, rand()); expect(set).toHaveLength(8); expect(new Set(set.map((x) => x.id)).size).toBe(8)
  })
  it('the challenge of the day is the same for everyone and changes each day', () => {
    const a = dailyOf('2026-12-24').map((q) => q.id); expect(a).toHaveLength(10); expect(new Set(a).size).toBe(10); expect(dailyOf('2026-12-24').map((q) => q.id)).toEqual(a); expect(dailyOf('2026-12-25').map((q) => q.id)).not.toEqual(a)
  })
  it('missed questions come back first, and leave once they are answered', () => {
    const q = bank('hijrah')[3], one = learnFrom(p, [markOf(q, false)]); expect(one.miss).toEqual([q.id]); expect(one.skill).toBe(1)
    expect(pick(bank('hijrah'), 10, one, rand()).map((x) => x.id)).toContain(q.id); expect(learnFrom(one, [markOf(q, true)]).miss).toEqual([])
  })
  it('gets harder with right answers and easier with mistakes', () => {
    const good = learnFrom({ ...p, skill: 1.5 }, bank('history').slice(0, 10).map((q) => markOf(q, true))), poor = learnFrom({ ...p, skill: 1.5 }, bank('history').slice(0, 10).map((q) => markOf(q, false)))
    expect(good.skill).toBeGreaterThan(1.5); expect(poor.skill).toBeLessThan(1.5)
    const mean = (skill: number) => pick(bank('mix'), 20, { ...p, skill }, rand()).reduce((a, q) => a + q.l, 0) / 20; expect(mean(3)).toBeGreaterThan(mean(1) + 0.8)
  })
  it('does not repeat what was met lately', () => {
    const first = pick(bank('mix'), 10, p, rand()), next = learnFrom(p, first.map((q) => markOf(q, true))); expect(pick(bank('mix'), 10, next, rng(9)).some((q) => first.includes(q))).toBe(false)
  })
  it('race answers are right about half of the time and never the same four times', () => {
    const xs = claims(all, rand()), yes = xs.filter((x) => x.truth).length / xs.length; expect(yes).toBeGreaterThan(0.38); expect(yes).toBeLessThan(0.62)
    for (const x of xs) expect(x.truth).toBe(x.said === x.q.o[0]); expect(xs.map((x) => +x.truth).join('')).not.toMatch(/0{5}|1{5}/)
  })
  it('stops open one after another and stars need six right of ten', () => {
    const j = c.journeys[0]; expect(j.stops.map((_, i) => isOpen(j, i, {}))).toEqual([true, false, false, false, false, false]); expect(isOpen(j, 1, { hj1: 1 })).toBe(true); expect([5, 6, 8, 10].map((n) => starsFor(n, 10))).toEqual([0, 1, 2, 3])
    for (const s of j.stops) { const set = stopSet(s.id, p, rand()); expect(new Set(set.map((q) => q.id)).size).toBe(set.length); expect(s.qs.every((q) => set.includes(q))).toBe(true) }
  })
  it('counts the minutes of one day and asks for a break once', () => {
    let x = playTime(p, 'a', 1100); expect(needsBreak(x, 'a')).toBe(false); x = playTime(x, 'a', 200); expect(needsBreak(x, 'a')).toBe(true); expect(needsBreak(x, 'b')).toBe(false); expect(needsBreak({ ...x, time: { ...x.time!, told: true } }, 'a')).toBe(false); expect(playTime(x, 'b', 5).time).toEqual({ day: 'b', sec: 5 })
  })
})
