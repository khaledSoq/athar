// Builds the garden: the whole Quran with its tafsir and translation, one file for each juz, and an index of the palms.
// Text, tafsir and translation come from QuranEnc. The Arabic is compared with Quran.com (letters and vowels) and
// AlQuran Cloud (letters), and the page and juz of every ayah must be the same in the last two.
// Run: npm run mushaf. Nothing here is typed by hand: a mismatch stops the script.
import { access, mkdir, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { skeleton, vowelled } from './compare.mjs'

const CACHE = process.env.MUSHAF_CACHE ?? join(tmpdir(), 'mushaf')
await mkdir(CACHE, { recursive: true })
const get = async (url) => {
  for (let i = 0; ; i++) {
    try { const r = await fetch(url); if (r.ok) return await r.json(); throw new Error(`${r.status} ${url}`) } catch (e) { if (i === 6) throw e }
    await new Promise((s) => setTimeout(s, 1000 * (i + 1)))
  }
}
const kept = async (name, f) => { const file = join(CACHE, `${name}.json`); if (await access(file).then(() => true, () => false)) return JSON.parse(await readFile(file, 'utf8')); const x = await f(); await writeFile(file, JSON.stringify(x)); return x }
const QE = 'https://quranenc.com/api/v1'
const verses = async (s) => { const out = []; for (let p = 1; p;) { const r = await get(`https://api.quran.com/api/v4/verses/by_chapter/${s}?fields=text_uthmani&per_page=50&page=${p}`); out.push(...r.verses); p = r.pagination.next_page } return out }

/** AlQuran Cloud writes the word "sahibay" with one letter more here. QuranEnc and Quran.com agree with each other. */
const SPELLED = new Set(['12:39', '12:41'])
const names = { ar: await get(`${QE}/translations/sowar_names?iso_code=ar`), en: await get(`${QE}/translations/sowar_names?iso_code=en`) }
names.ar[14] = 'إبراهيم' // the service prints it without the hamza
const all = [], basmala = skeleton('بسم الله الرحمن الرحيم')
for (let s = 1; s <= 114; s++) {
  const [ar, en, tanzil, qcom] = await Promise.all([
    kept(`ar${s}`, () => get(`${QE}/translation/sura/arabic_moyassar/${s}`)), kept(`en${s}`, () => get(`${QE}/translation/sura/english_saheeh/${s}`)),
    kept(`tz${s}`, () => get(`https://api.alquran.cloud/v1/surah/${s}/quran-uthmani`)), kept(`qc${s}`, () => verses(s)),
  ])
  const tz = tanzil.data.ayahs
  if (new Set([ar.result.length, en.result.length, tz.length, qcom.length]).size > 1) throw new Error(`Ayah count ${s}`)
  ar.result.forEach((x, i) => {
    const k = `${s}:${i + 1}`, e = en.result[i], n = all.length + 1
    if (Number(x.id) !== n || tz[i].number !== n || qcom[i].id !== n || Number(x.aya) !== i + 1) throw new Error(`Numbering ${k}`)
    if (x.arabic_text !== e.arabic_text) throw new Error(`QuranEnc editions differ at ${k}`)
    const mine = skeleton(x.arabic_text); let t = skeleton(tz[i].text)
    if (i === 0 && s > 1 && t.startsWith(basmala)) t = t.slice(basmala.length)
    if (mine !== skeleton(qcom[i].text_uthmani) || (mine !== t && !SPELLED.has(k))) throw new Error(`Letters differ at ${k}`)
    if (vowelled(x.arabic_text, true) !== vowelled(qcom[i].text_uthmani)) throw new Error(`Vowels differ at ${k}`)
    if (tz[i].page !== qcom[i].page_number || tz[i].juz !== qcom[i].juz_number) throw new Error(`Page or juz differs at ${k}`)
    if (!x.translation.trim() || !e.translation.trim()) throw new Error(`No meaning at ${k}`)
    all.push({ s, n: i + 1, id: n, page: tz[i].page, juz: tz[i].juz, text: x.arabic_text, ar: [x.translation.trim(), x.footnotes || ''], en: [e.translation.trim(), e.footnotes || ''] })
  })
}

// Short passages. About GOAL words each, never more than MOST unless the mushaf marks no stop to cut at.
const GOAL = 20, MOST = 34, words = (x) => x.text.split(' ')
/** Splits a row of sizes into runs, as near to GOAL as they can be. */
function runs(sizes) {
  const best = [0], from = [0]
  for (let j = 1; j <= sizes.length; j++) {
    best[j] = Infinity
    for (let i = j - 1, sum = 0; i >= 0; i--) { sum += sizes[i]; if (sum > MOST && i < j - 1) break; const c = best[i] + (sum - GOAL) ** 2 + (sum > MOST ? 1e4 : 0); if (c < best[j]) { best[j] = c; from[j] = i } }
  }
  const out = []; for (let j = sizes.length; j > 0; j = from[j]) out.unshift([from[j], j]); return out
}
/** Pause marks where stopping is allowed: jim, qala, sala, and the obligatory meem. Never at "la". */
const STOP = /[\u06d6\u06d7\u06d8\u06da]/
function cuts(x) {
  const w = words(x), bits = []; let a = 0
  w.forEach((v, i) => { if (STOP.test(v) || i === w.length - 1) { bits.push(i + 1 - a); a = i + 1 } })
  let at = 0; return runs(bits).map(([i, j]) => { const n = bits.slice(i, j).reduce((p, q) => p + q, 0); at += n; return [at - n, at] })
}
/** A part is [first ayah, last ayah], or [ayah, ayah, first word, end word] for a piece of a long ayah. */
function partsOf(xs) {
  const out = []; let row = []
  const flush = () => { if (row.length) for (const [i, j] of runs(row.map((x) => words(x).length))) out.push([row[i].n, row[j - 1].n]); row = [] }
  for (const x of xs) { const c = words(x).length > MOST ? cuts(x) : []; if (c.length > 1) { flush(); for (const [a, b] of c) out.push([x.n, x.n, a, b]) } else row.push(x) }
  flush(); return out
}
/** Where the meaning turns, and the passages the first version already planted. */
const KEEP = { 93: [[1, 5], [6, 11]] }
const whole = (s, xs) => KEEP[s] ?? (xs.reduce((n, x) => n + words(x).length, 0) <= MOST ? [[1, xs.length]] : partsOf(xs))

// Palms: a short surah is one palm, a longer one has a palm for each page of the Madinah mushaf. Four pages hold the
// end of one juz and the start of the next, so they have a palm in each.
const WHOLE = 100, palms = []
for (let s = 1; s <= 114; s++) {
  const xs = all.filter((x) => x.s === s), pages = [...new Set(xs.map((x) => x.page))]
  if (pages.length === 1 || xs.reduce((n, x) => n + words(x).length, 0) <= WHOLE) { palms.push([s, 0, pages[0], xs[0].juz, whole(s, xs)]); if (new Set(xs.map((x) => x.juz)).size > 1) throw new Error(`Surah ${s} in two juz`); continue }
  pages.forEach((p, i) => { for (const j of new Set(xs.filter((x) => x.page === p).map((x) => x.juz))) palms.push([s, i + 1, p, j, partsOf(xs.filter((x) => x.page === p && x.juz === j))]) })
}
const dir = new URL('../src/content/', import.meta.url)
await mkdir(new URL('mushaf/', dir), { recursive: true })
let size = 0
for (let j = 1; j <= 30; j++) {
  const rows = all.filter((x) => x.juz === j).map((x) => [x.s, x.n, x.id, x.text, ...x.ar, ...x.en]), text = '[\n' + rows.map((r) => JSON.stringify(r)).join(',\n') + '\n]\n'
  size += Buffer.byteLength(text); await writeFile(new URL(`mushaf/juz-${String(j).padStart(2, '0')}.json`, dir), text)
}
const names_ = Array.from({ length: 114 }, (_, i) => [names.ar[i + 1], names.en[i + 1]])
await writeFile(new URL('garden.json', dir), `{"names":${JSON.stringify(names_)},\n"palms":[\n${palms.map((p) => JSON.stringify(p)).join(',\n')}\n]}\n`)
const parts = palms.flatMap((p) => p[4]), len = palms.flatMap((p) => p[4].map((q) => q.length === 4 ? q[3] - q[2] : all.filter((x) => x.s === p[0] && x.n >= q[0] && x.n <= q[1]).reduce((n, x) => n + words(x).length, 0)))
console.log(`${all.length} ayat match. ${palms.length} palms, ${parts.length} passages of ${Math.min(...len)} to ${Math.max(...len)} words, ${len.filter((n) => n > MOST).length} over ${MOST}. ${(size / 1e6).toFixed(1)} MB`)
