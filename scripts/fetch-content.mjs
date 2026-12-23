// Builds src/content/quran.json from QuranEnc and checks the Arabic text
// against two independent services. Run: npm run content
// Nothing here is typed by hand: a mismatch stops the script.
import { writeFile } from 'node:fs/promises'
import { DUAS } from './quran-duas.mjs'
import { readFile } from 'node:fs/promises'

// Ayat quoted in the lessons: id -> [surah, first ayah, last ayah, [Arabic start, end], [English start, end]]
const LESSONS = Object.entries(JSON.parse(await readFile(new URL('./quran-lessons.json', import.meta.url), 'utf8')))

const QE = 'https://quranenc.com/api/v1'
const EDITIONS = { ar: 'arabic_moyassar', en: 'english_saheeh' }
// id, surah, first ayah, last ayah. Order = suggested learning order.
const PASSAGES = [
  ['112', 112, 1, 4], ['113', 113, 1, 5], ['114', 114, 1, 6], ['103', 103, 1, 3],
  ['108', 108, 1, 3], ['110', 110, 1, 3], ['111', 111, 1, 5],
  ['93a', 93, 1, 5], ['93b', 93, 6, 11],
]
// Ayat used in the adhkar and on the return screen, not for memorizing.
const EXTRA = [['kursi', 2, 255, 255], ['baqarah-end', 2, 285, 286], ['return', 39, 53, 53]]
const USED = [...PASSAGES, ...EXTRA, ...DUAS.map(([id, , s, a, b]) => [id, s, a, b]), ...LESSONS.map(([id, [s, a, b]]) => [id, s, a, b])]
const used = (s, n) => USED.some(([, x, a, b]) => x === s && n >= a && n <= b)

const get = async (url) => {
  for (let i = 0; ; i++) {
    const r = await fetch(url)
    if (r.ok) return r.json()
    if (i === 3) throw new Error(`${r.status} ${url}`)
    await new Promise((s) => setTimeout(s, 800 * (i + 1)))
  }
}

// Letters only: drops vowel signs, pause marks and spelling variants of the
// same letter, so texts encoded for different fonts can be compared.
export const skeleton = (s) =>
  s.normalize('NFC')
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u08D3-\u08FF\u0640\u200c-\u200f\ufeff\u00a0]/g, '')
    .replace(/[\u0622\u0623\u0625\u0671]/g, '\u0627').replace(/[\u0649\u06cc]/g, '\u064a')
    .replace(/[\u0621\u0654\u0655]/g, '').replace(/\u0624/g, '\u0648').replace(/\u0626/g, '\u064a')
    .replace(/\s+/g, '')

// Vowel signs too. The two encodings write sukun and the "open" tanween with
// different code points; these are mapped to one form before comparing.
// QuranEnc uses U+0652 for the "silent letter" circle, so it is dropped there.
export const vowelled = (s, kfgqpc) =>
  (kfgqpc ? s.replace(/\u0652/g, '') : s)
    // hamza + fatha + alif is also written as one alif with hamza and madda
    .replace(/\u0640[\u064e\u0654]{2}\u0627/g, '\u0627')
    .normalize('NFC')
    .replace(/\u06e1/g, '\u0652').replace(/\u0657/g, '\u064b').replace(/\u0656/g, '\u064d').replace(/\u065e/g, '\u064c')
    .replace(/\u064b\u06e2/g, '\u064e').replace(/\u064c\u06e2/g, '\u064f').replace(/\u064d\u06ed/g, '\u0650')
    .replace(/\u0649\u0670/g, '\u0649').replace(/[\u0670\u0640\u0653\u06d6-\u06ed\u200c-\u200f\ufeff\u00a0]/g, '')
    .replace(/[\u0622\u0623\u0625\u0671]/g, '\u0627').replace(/[\u0649\u06cc]/g, '\u064a')
    .replace(/[\u0621\u0654\u0655]/g, '').replace(/\u0624/g, '\u0648').replace(/\u0626/g, '\u064a')
    // same sign order around shadda
    .replace(/([\u064b-\u0650\u0652])\u0651/g, '\u0651$1')
    .replace(/\s+/g, '')

const list = (await get(`${QE}/translations/list`)).translations
const versions = await get(`${QE}/translations/versions/0`)
const edition = (key) => {
  const meta = list.find((t) => t.key === key) ?? {}
  const v = versions.find((t) => t.key === key)
  return { key, title: meta.title ?? null, version: meta.version ?? v?.version ?? null }
}

const names = { ar: await get(`${QE}/translations/sowar_names?iso_code=ar`), en: await get(`${QE}/translations/sowar_names?iso_code=en`) }
names.ar[14] = 'إبراهيم' // the service prints it without the hamza
const surahs = [...new Set(USED.map((p) => p[1]))]
const data = {}
for (const s of surahs) {
  const [ar, en, tanzil, qcom] = await Promise.all([
    get(`${QE}/translation/sura/${EDITIONS.ar}/${s}`), get(`${QE}/translation/sura/${EDITIONS.en}/${s}`),
    get(`https://api.alquran.cloud/v1/surah/${s}/quran-uthmani`),
    get(`https://api.quran.com/api/v4/quran/verses/uthmani?chapter_number=${s}`),
  ])
  if (ar.result.length !== tanzil.data.numberOfAyahs) throw new Error(`Ayah count ${s}`)
  data[s] = ar.result.map((row, i) => {
    if (!used(s, i + 1)) return null
    const e = en.result[i]
    if (row.arabic_text !== e.arabic_text) throw new Error(`QuranEnc editions differ at ${s}:${i + 1}`)
    const mine = skeleton(row.arabic_text)
    let t = skeleton(tanzil.data.ayahs[i].text)
    // This service prefixes the basmala to ayah 1.
    const b = skeleton('بسم الله الرحمن الرحيم')
    if (i === 0 && t.startsWith(b)) t = t.slice(b.length)
    const q = skeleton(qcom.verses[i].text_uthmani)
    if (mine !== t || mine !== q) throw new Error(`Text mismatch ${s}:${i + 1}\n${mine}\n${t}\n${q}`)
    const v = vowelled(row.arabic_text, true), vq = vowelled(qcom.verses[i].text_uthmani)
    if (v !== vq) throw new Error(`Vowel mismatch ${s}:${i + 1}\n${row.arabic_text}\n${qcom.verses[i].text_uthmani}\n${[...v].map((c) => c.codePointAt(0).toString(16)).join(' ')}\n${[...vq].map((c) => c.codePointAt(0).toString(16)).join(' ')}`)
    return { n: Number(row.aya), id: Number(row.id), text: row.arabic_text, ar: { text: row.translation, notes: row.footnotes || '' }, en: { text: e.translation, notes: e.footnotes || '' } }
  })
  console.log(`surah ${s}: ${data[s].filter(Boolean).length} ayat match (letters in 3 sources, vowels in 2)`)
}
const basmala = (await get(`${QE}/translation/aya/${EDITIONS.en}/1/1`)).result.arabic_text
const build = ([id, s, a, b]) => ({ id, surah: s, from: a, to: b, name: { ar: names.ar[s], en: names.en[s] }, ayat: data[s].slice(a - 1, b) })

/** Cuts a dua out of its ayat, on whole words. The words themselves are never changed. */
function cut([id, sec, s, a, b, [from, to], [enFrom, enTo], whoAr, whoEn], loose) {
  // loose: the anchor may be in everyday spelling, which writes long vowels the mushaf marks above the line
  const ayat = data[s].slice(a - 1, b), key = (x) => loose ? skeleton(x).replace(/[اوي]/g, '').replace(/ة/g, 'ه') : skeleton(x), at = (ws, q, end) => {
    const need = q.split(' ').map(key)
    for (let i = 0; i <= ws.length - need.length; i++) if (need.every((w, j) => key(ws[i + j]) === w)) return end ? i + need.length : i
    throw new Error(`${id}: "${q}" not found in ${ws.map(key).join(' ')}`)
  }
  const parts = ayat.map((x, i) => {
    const ws = x.text.replace(/^\u06de\s*/, '').split(' ')
    const i0 = i === 0 && from ? at(ws, from) : 0, rest = ws.slice(i0), i1 = i === ayat.length - 1 && to ? at(rest, to, true) : rest.length
    return { n: x.n, text: rest.slice(0, i1).join(' '), whole: i1 === rest.length }
  })
  let en = ayat.map((x) => x.en.text).join(' ').replace(/\[\d+\]/g, '')
  if (enFrom) { const i = en.indexOf(enFrom); if (i < 0) throw new Error(`${id}: ${enFrom}`); en = en.slice(i) }
  if (enTo) { const i = en.indexOf(enTo); if (i < 0) throw new Error(`${id}: ${enTo}`); en = en.slice(0, i + enTo.length) }
  return { id, sec, surah: s, from: a, to: b, name: { ar: names.ar[s], en: names.en[s] }, ayat: parts, en: en.replace(/["\u201c\u201d]/g, '').trim(), tafsir: [...new Set(ayat.map((x) => x.ar.text))], who: { ar: whoAr, en: whoEn } }
}
const out = {
  basmala,
  editions: { ar: edition(EDITIONS.ar), en: edition(EDITIONS.en) },
  passages: PASSAGES.map(build),
  extra: EXTRA.map(build),
  duas: DUAS.map((d) => cut(d)),
  lessons: LESSONS.map(([id, [s, a, b, ar, en]]) => { const { sec, who, ...x } = cut([id, '', s, a, b, ar, en, '', ''], true); return x }),
}
await writeFile(new URL('../src/content/quran.json', import.meta.url), JSON.stringify(out, null, 1) + '\n')
console.log(JSON.stringify(out.editions))
