import raw from '../content/garden.json'
import type { Lang } from './i18n'
import type { Ayah, Passage } from './content'

/** A short passage: the piece that is learned, practised and reviewed. `cut` is set for a piece of one long ayah. */
export interface Part { id: string; surah: number; from: number; to: number; cut?: { a: number; b: number; k: number; of: number }; palm: string }
/** One palm. `page` counts the pages of the surah from 1, and is 0 when the whole surah is one palm. `leaf` is the page of the Madinah mushaf. */
export interface PalmRef { id: string; surah: number; page: number; leaf: number; juz: number; parts: Part[] }

type RawPart = [number, number] | [number, number, number, number]
export const SURAHS = raw.names as [string, string][]
export const surahName = (s: number): Record<Lang, string> => ({ ar: SURAHS[s - 1][0], en: SURAHS[s - 1][1] })

export const PALMS: PalmRef[] = (raw.palms as unknown as [number, number, number, number, RawPart[]][]).map(([surah, page, leaf, juz, ps]) => {
  const id = page ? `${surah}p${page}j${juz}` : `${surah}`
  return { id, surah, page, leaf, juz, parts: ps.map((p) => {
    const [from, to, a, b] = p, same = ps.filter((x) => x.length === 4 && x[0] === from)
    if (a === undefined || b === undefined) return { id: !page && ps.length === 1 ? `${surah}` : `${surah}:${from}-${to}`, surah, from, to, palm: id }
    const k = same.indexOf(p) + 1; return { id: `${surah}:${from}.${k}`, surah, from, to, cut: { a, b, k, of: same.length }, palm: id }
  }) }
})
export const JUZ = Array.from({ length: 30 }, (_, i) => PALMS.filter((p) => p.juz === i + 1))
const palms = new Map(PALMS.map((p) => [p.id, p])), parts = new Map(PALMS.flatMap((p) => p.parts.map((x) => [x.id, x])))
/** Ids that version 0.3 and earlier used. */
const OLD: Record<string, string> = { '93a': '93:1-5', '93b': '93:6-11' }
export const nowId = (id: string) => OLD[id] ?? id
export const palmById = (id: string) => palms.get(id)
export const partById = (id: string) => parts.get(nowId(id))
export const palmOf = (part: string) => palms.get(partById(part)!.palm)!

/** The order of learning when nobody chooses: al-Fatihah, an-Nas back to an-Naba, then juz 29 back to juz 1. */
export const ORDER: PalmRef[] = [JUZ[0][0], ...[...JUZ[29]].sort((a, b) => b.surah - a.surah || a.page - b.page), ...[...JUZ].slice(0, 29).reverse().flat().filter((p) => p !== JUZ[0][0])]
/** The palm after this one: the next page of the same surah, or the next in the order of learning. */
export function palmAfter(p: PalmRef): PalmRef | undefined {
  const near = PALMS[PALMS.indexOf(p) + 1]
  return near?.surah === p.surah ? near : ORDER[ORDER.indexOf(p) + 1]
}

/* The text of a juz is loaded when it is first needed. In the installed app it is already on the phone. */
type Row = [number, number, number, string, string, string, string, string]
const files = import.meta.glob<{ default: Row[] }>('../content/mushaf/*.json')
const text = new Map<number, Map<string, Ayah>>(), going = new Map<number, Promise<void>>()
export const hasJuz = (j: number) => text.has(j)
export function loadJuz(j: number): Promise<void> {
  if (text.has(j)) return Promise.resolve()
  const p = going.get(j) ?? files[`../content/mushaf/juz-${String(j).padStart(2, '0')}.json`]().then((m) => {
    text.set(j, new Map(m.default.map(([s, n, id, t, ar, arN, en, enN]) => [`${s}:${n}`, { n, id, text: t, ar: { text: ar, notes: arN }, en: { text: en, notes: enN } }])))
  }).finally(() => going.delete(j))
  going.set(j, p); return p
}
/** One ayah of a juz that is loaded. */
export const ayahIn = (j: number, surah: number, ayah: number) => text.get(j)?.get(`${surah}:${ayah}`)
/** These passages of one palm, in order, as one text. Pieces of the same ayah are joined again. Its juz must be loaded. */
export function readParts(list: Part[]): Passage {
  const first = list[0], palm = palms.get(first.palm)!, rows = text.get(palm.juz)!, ayat: Ayah[] = []
  for (const p of list) for (let n = p.from; n <= p.to; n++) {
    const a = rows.get(`${p.surah}:${n}`)!, last = ayat.at(-1)
    if (!p.cut) { ayat.push(a); continue }
    const ws = a.text.split(' '), piece = ws.slice(p.cut.a, p.cut.b).join(' '), ends = p.cut.b === ws.length
    if (last?.n === n && p.cut.a > 0) ayat[ayat.length - 1] = { ...last, text: `${last.text} ${piece}`, ends }
    else ayat.push({ ...a, text: piece, start: p.cut.a, ends })
  }
  return { id: list.map((x) => x.id).join(' '), surah: first.surah, from: first.from, to: list.at(-1)!.to, name: surahName(first.surah), ayat }
}
/** Which passage each missed word belongs to. A word key is `ayah:index`, counted from the start of the ayah. */
export const partOfWord = (list: Part[], key: string) => { const [n, i] = key.split(':').map(Number); return list.find((p) => n >= p.from && n <= p.to && (!p.cut || (i >= p.cut.a && i < p.cut.b))) }
/** Words of this palm's juz, for wrong choices that still look like the Quran. */
export const nearby = (p: PalmRef): string[] => PALMS.slice(Math.max(0, PALMS.indexOf(p) - 3), PALMS.indexOf(p) + 4).filter((x) => x.juz === p.juz).flatMap((x) => readParts(x.parts).ayat.flatMap((a) => a.text.split(' ')))
/** Runs of passages that follow one another, so that a recital never jumps over words that were not learned. */
export function runsOf(all: Part[], has: (id: string) => boolean): Part[][] {
  const out: Part[][] = []; let on = false
  for (const p of all) { if (!has(p.id)) { on = false; continue } if (on) out.at(-1)!.push(p); else out.push([p]); on = true }
  return out
}
