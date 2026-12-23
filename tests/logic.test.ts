import { describe, expect, it } from 'vitest'
import { CITIES, cityById, cityOf, kmBetween, methodFor, placeAt } from '../src/lib/cities'
import { declination, kmToKaaba, pointOf, qiblaFrom, trueHeading, turnTo } from '../src/lib/qibla'
import { choicesFor, DHIKR, findDhikr, fullAfterPrayer, fullSet, GROUPS, inSet, stepsOf, hiddenIn, letters, OCCASIONS, PASSAGES, quranById, wordsOf } from '../src/lib/content'
import { claim, dhikrOfDay, isReturn, last30, openSet, pickTask, plant, review, togglePlan, type State } from '../src/lib/model'
import { opening } from '../src/lib/content'
import { DUAS, duasIn, findDuas, HADITH_DUAS, isQuran, linked, MANNERS, QURAN_DUAS, SECTIONS, titleOf } from '../src/lib/duas'
import { tr } from '../src/lib/i18n'
import { upgrade } from '../src/lib/store'
import { byDay, digits, lockWith, seal, unlock } from '../src/lib/vault'
import { AFTER_ISHA, channelsFor, DAYS, NONE, planReminders, remindOf, SOUNDS } from '../src/lib/reminders'
import { ayahById, choices, findLessons, LESSONS, PILLARS } from '../src/lib/lessons'
import { amount, pure, zakat, type Wealth } from '../src/lib/zakat'
import { dhikrById } from '../src/lib/content'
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
      if (b.k === 'hadith' || b.k === 'quote') expect(b.ref && both(b.ref) && b.src!.length >= 2, `${l.id} ${b.k}`).toBe(true)
      if (b.k === 'matn') expect(b.src).toEqual([239, b.p])
      if (b.k === 'hadith' && ![735, 711].includes(b.src![0])) expect(b.grade?.ar, l.id).toBeTruthy()
    }
    // Every pillar but the first carries rulings with a page of 'Umdat al-Fiqh, a hadith and an ayah.
    for (const c of PILLARS.slice(1)) for (const want of ['11315', 'hadith', 'ayah']) expect(c.lessons.some((l) => l.blocks.some((b) => b.k === want || String(b.src?.[0]) === want)), `${c.id} ${want}`).toBe(true)
  })
  it('questions have one right answer and do not always show it first', () => {
    const firsts = LESSONS.flatMap((l) => l.quiz.map((q, i) => { const xs = choices(l, i); expect(xs.filter((x) => x.right)).toHaveLength(1); expect(new Set(q.o.map((o) => o.ar)).size).toBe(q.o.length); return xs[0].right }))
    expect(firsts.filter(Boolean).length / firsts.length).toBeLessThan(0.6)
  })
  it('keeps the hard passages of the text whole and marked', () => {
    for (const id of ['u2', 'u5', 'u7', 'u9']) expect(LESSONS.find((l) => l.id === id)!.blocks.some((b) => b.k === 'teacher'), id).toBe(true)
  })
  it('search finds a lesson by its title first and by its text', () => {
    expect(findLessons('الوضوء')[0].id).toBe('p2'); expect(findLessons('umrah')[0].id).toBe('h4'); expect(findLessons('nisab').map((l) => l.id)).toContain('z2'); expect(findLessons('')).toEqual([])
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
