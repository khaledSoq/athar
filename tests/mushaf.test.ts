// @ts-nocheck Node's own modules are used here
import { readFileSync } from 'fs'
import { gunzipSync } from 'zlib'
import '@quran.ws/engine'
import { beforeAll, describe, expect, it } from 'vitest'
import raw from '../src/content/pages.json'
import hidden from '../docs/hidden-meanings.json'
import meanings from '../src/content/meanings.json'
import { ayahIn, JUZ, loadJuz, PALMS } from '../src/lib/garden'
import { firstOf, idOf, INK, JUZ_LIST, juzOfAyah, juzOfPage, lastAyah, meaningOf, pageOf, ruleOf, RULES, SURAH_LIST, type At, type Meanings } from '../src/lib/mushaf'

const B = meanings as unknown as Meanings, G = B.ayat
/** Letters only, so that two ways of writing the same vowel or hamzah count as one. */
const bare = (x: string) => x.normalize('NFKD').replace(/\u0670/g, 'ا').replace(/[^\u0621-\u064a\u0671]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/[ىيئ]/g, 'ي').replace(/ؤ/g, 'و').replace(/ة/g, 'ه').replace(/[ءـ]/g, '')
const thin = (x: string) => bare(x).replace(/[اوي]/g, '')
/** The book spells some words as they are said: بقية for بقيت, بسطة for بصطة, الليل for اليل. */
const said = (x: string) => thin(x).replace(/ه/g, 'ت').replace(/ص/g, 'س').replace(/ل+/g, 'ل')
const all = SURAH_LIST.flatMap((s) => Array.from({ length: s.ayat }, (_, i) => [s.n, i + 1] as At))
beforeAll(async () => { for (let j = 1; j <= 30; j++) await loadJuz(j) })

describe('the map of the mushaf', () => {
  it('has 604 pages, 30 juz and 6,236 ayat, numbered as the recitation files are', () => {
    expect(raw.from).toHaveLength(604); expect(JUZ_LIST).toHaveLength(30); expect(all).toHaveLength(6236)
    expect(all.every((a, i) => idOf(a) === i + 1)).toBe(true); expect(ayahIn(29, 67, 1)!.id).toBe(idOf([67, 1])); expect(lastAyah(2)).toBe(286)
  })
  // The garden counts pages as Quran.com does, by the older print. The 1441 print moved 56 ayat to the page beside theirs.
  it('agrees with the garden, which was checked against two other sources', () => {
    const moved = PALMS.filter((p) => !p.parts[0].cut && pageOf([p.surah, p.parts[0].from]) !== p.leaf); expect(moved.every((p) => Math.abs(pageOf([p.surah, p.parts[0].from]) - p.leaf) === 1)).toBe(true); expect(moved.length).toBeLessThan(12)
    for (const p of PALMS) { const x = p.parts[0]; expect(juzOfAyah([x.surah, x.from]), p.id).toBe(p.juz) }
    for (const j of JUZ_LIST) expect(j.at).toEqual([JUZ[j.n - 1][0].surah, JUZ[j.n - 1][0].parts[0].from])
  })
  it('starts listening from an ayah that begins on the page', () => { for (let p = 1; p <= 604; p++) expect(pageOf(firstOf(p))).toBe(p); expect(juzOfPage(604)).toBe(30) })
})

describe('the pages, opened with the engine', () => {
  it('hold every ayah word for word, take their colours, and match every meaning to its word', async () => {
    const E = globalThis.QVP.QvpEngine
    const engine = await E.init(readFileSync('node_modules/@quran.ws/engine/web/qvp_ffi.wasm')), tajweed = engine.loadTajweed(readFileSync('src/content/tajweed/qurancom.qtd'))
    expect(tajweed.classes).toHaveLength(17); for (const c of tajweed.classes) expect(RULES, c.id).toContain(ruleOf(c.id))
    const words = new Map<string, string[]>(); let coloured = 0
    for (let n = 1; n <= 604; n++) {
      const b = gunzipSync(readFileSync(`public/pages/${raw.version}/${String(n).padStart(3, '0')}.qz`)), cut = 4 + b.readUInt32LE(0), page = engine.loadPage(new Uint8Array(b.subarray(4, cut)))
      expect(page.attachLetters(new Uint8Array(b.subarray(cut))), `letters of page ${n}`).toBe(true); expect([page.words[0].surah, page.words[0].ayah], `page ${n}`).toEqual(raw.from[n - 1])
      page.words.forEach((w, i) => { const k = `${w.surah}:${w.ayah}`, xs = words.get(k) ?? []; xs[w.word - 1] = w.text; words.set(k, xs); if (n % 40 === 0) for (let a = 0; a < 12; a++) if (page.tajweedClassAt(tajweed, i, a) !== null) coloured++ })
      page.free()
    }
    expect(words.size).toBe(6236); expect(coloured).toBeGreaterThan(1500)
    for (const a of all) { const mine = ayahIn(juzOfAyah(a), a[0], a[1])!.text; expect(thin(words.get(a.join(':'))!.join('')), a.join(':')).toBe(thin(mine)) }
    let n = 0; const odd: string[] = []
    for (const [k, xs] of Object.entries(G)) for (const [from, to, text, meaning] of xs) { n++; const w = words.get(k)!; expect(to, k).toBeLessThanOrEqual(w.length); expect(from).toBeGreaterThan(0); expect(meaning.length).toBeGreaterThan(1); const x = said(w.slice(from - 1, to).join('')), y = said(text); if (!x.includes(y) && !y.includes(x)) odd.push(`${k} ${text} / ${w.slice(from - 1, to).join(' ')}`) }
    expect(n).toBe(2275); expect(odd, odd.join('\n')).toHaveLength(0)
  }, 120000)
  it('explains a word from the old books, stays silent where none does, and never where the word speaks of Allah', () => {
    expect(meaningOf(B, [67, 3], 16).here.length + meaningOf(B, [67, 3], 15).here.length + meaningOf(B, [67, 3], 17).here.length).toBeGreaterThan(0)
    expect(meaningOf(B, [2, 4], 1)).toEqual({ here: [], root: undefined }); expect(meaningOf(B, [2, 255])).toEqual({ here: [] })
    for (const [k, ws] of Object.entries(hidden.places as Record<string, number[]>)) for (const w of ws) { const m = meaningOf(B, k.split(':').map(Number) as unknown as At, w); expect(m.here.length + (m.root ? 1 : 0), `${k} word ${w}`).toBe(0) }
    for (const ws of Object.values(B.words)) for (let i = 1; i < ws.length; i += 2) expect(B.roots[ws[i]!]).toBeTruthy()
  })
  it('gives each group of rules its own colour, readable on the page', () => {
    const lum = (h: string) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b }, ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05) }
    for (const [sky, bg] of [['day', '#EDF2EC'], ['night', '#0F1B2B']] as const) { expect(new Set(Object.values(INK[sky])).size).toBe(RULES.length); for (const r of RULES) expect(ratio(INK[sky][r], bg), `${sky} ${r}`).toBeGreaterThan(r === 'sil' ? 2.5 : 3) }
  })
})
