import raw from '../content/pages.json'
import tajweedUrl from '../content/tajweed/qurancom.qtd?url'
import { SURAHS } from './garden'
import type { EnginePage, QvpEngine, Tajweed } from '@quran.ws/engine'

/** An ayah: surah and number. */
export type At = [surah: number, ayah: number]
/** What is kept of the reading: the page, the ayah that was marked, and the ayah that was last heard. */
export interface MushafState { page?: number; mark?: At; heard?: At; size?: number; plain?: true; voice?: Voice }
export type Voice = 'plain' | 'slow'
export const PAGE_COUNT = 604
const FROM = raw.from as At[], JUZ_AT = raw.juz as [number, number, number][], INFO = raw.surahs as [number, number, number][]
const before = (a: At, b: At) => a[0] < b[0] || (a[0] === b[0] && a[1] <= b[1])
/** The page of the Madinah mushaf on which this ayah begins. */
export const pageOf = (at: At) => { let lo = 0, hi = FROM.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (before(FROM[m], at)) lo = m; else hi = m - 1 } return lo + 1 }
export const juzOfAyah = (at: At) => JUZ_AT.reduce((n, [s, a], i) => (before([s, a], at) ? i + 1 : n), 1)
export const juzOfPage = (p: number) => juzOfAyah(FROM[p - 1])
/** The first ayah that begins on this page. A page can open in the middle of an ayah. */
export const firstOf = (p: number): At => { const at = FROM[p - 1]; return pageOf(at) === p ? at : at[1] < INFO[at[0] - 1][1] ? [at[0], at[1] + 1] : [at[0] + 1, 1] }
export const surahOfPage = (p: number) => FROM[p - 1][0]
export const SURAH_LIST = SURAHS.map(([ar, en], i) => ({ n: i + 1, ar, en, page: INFO[i][0], ayat: INFO[i][1], madinan: !!INFO[i][2] }))
export const JUZ_LIST = JUZ_AT.map(([surah, ayah, page], i) => ({ n: i + 1, at: [surah, ayah] as At, page }))
export const lastAyah = (s: number) => INFO[s - 1][1]
/** The number of an ayah in the whole Quran, which the recitation files are named by. */
export const idOf = ([s, a]: At) => INFO.slice(0, s - 1).reduce((n, x) => n + x[1], 0) + a
export const same = (a?: At | null, b?: At | null) => !!a && !!b && a[0] === b[0] && a[1] === b[1]

/* The colours are this app's own. Which letters take them comes from Quran.com's tajweed classes, unchanged. */
export const RULES = ['m6', 'm4', 'm246', 'm2', 'gh', 'idg', 'qal', 'sil'] as const
export type Rule = (typeof RULES)[number]
const CLASS: Record<string, Rule> = {
  'madda-necessary': 'm6', 'madda-obligatory': 'm4', 'madda-permissible': 'm246', 'madda-normal': 'm2',
  ghunnah: 'gh', ikhafa: 'gh', 'ikhafa-shafawi': 'gh', iqlab: 'gh', 'idgham-ghunnah': 'gh', 'idgham-shafawi': 'gh', 'idgham-wo-ghunnah': 'idg',
  qalaqah: 'qal', 'ham-wasl': 'sil', 'laam-shamsiyah': 'sil', slnt: 'sil', 'idgham-mutajanisayn': 'sil', 'idgham-mutaqaribayn': 'sil',
}
export const ruleOf = (id: string) => CLASS[id]
export const INK: Record<'day' | 'night', Record<Rule, string>> = {
  day: { m6: '#7B1FA2', m4: '#C6262E', m246: '#D96A00', m2: '#A07A00', gh: '#1B8A3E', idg: '#00808A', qal: '#1769D2', sil: '#8E9692' },
  night: { m6: '#D79BF0', m4: '#FF8A85', m246: '#FFB05C', m2: '#E6CF63', gh: '#74D68E', idg: '#5FD3DB', qal: '#8CBCFF', sil: '#8494A0' },
}

/* The engine and each page are loaded when the tab is first opened. In the installed app they are already on the phone. */
const bytes = async (url: string | URL) => { const r = await fetch(url); if (!r.ok) throw new Error(String(r.status)); return new Uint8Array(await r.arrayBuffer()) }
let kit: Promise<{ engine: QvpEngine; tajweed: Tajweed; E: typeof import('@quran.ws/engine') }> | undefined
export const loadKit = () => (kit ??= (async () => {
  const E = await import('@quran.ws/engine'), [wasm, qtd] = await Promise.all([bytes(E.wasmUrl), bytes(tajweedUrl)])
  const engine = await E.QvpEngine.init(wasm)
  return { engine, tajweed: engine.loadTajweed(qtd), E }
})().catch((e) => { kit = undefined; throw e }))
export async function loadPage(n: number): Promise<EnginePage> {
  const [{ engine }, packed] = await Promise.all([loadKit(), fetch(`./pages/${raw.version}/${String(n).padStart(3, '0')}.qz`)])
  if (!packed.ok || !packed.body) throw new Error(String(packed.status))
  const all = new Uint8Array(await new Response(packed.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
  const cut = 4 + new DataView(all.buffer).getUint32(0, true), page = engine.loadPage(all.slice(4, cut))
  page.attachLetters(all.slice(cut))
  return page
}

/** A meaning in the ayah: the first and last word it explains, those words as the book writes them, what they mean, and which book (0 Ibn al-Haim, 1 Ibn al-Jawzi). */
export type Gloss = [from: number, to: number, text: string, meaning: string, book: number]
export interface Meanings { ayat: Record<string, Gloss[]>; roots: string[]; words: Record<string, number[]> }
let meanings: Promise<Meanings> | undefined
export const loadMeanings = () => (meanings ??= import('../content/meanings.json').then((m) => m.default as unknown as Meanings).catch((e) => { meanings = undefined; throw e }))
/** What the old books say about one word: its meaning here, and al-Raghib's opening definition of the word itself. Empty when no book explains it, or when it speaks of Allah. */
export function meaningOf(m: Meanings, at: At, word?: number): { here: Gloss[]; root?: string } {
  if (!word) return { here: [] }
  const k = at.join(':'), w = m.words[k] ?? []
  let root: string | undefined
  for (let i = 0; i < w.length; i += 2) if (w[i] === word) root = m.roots[w[i + 1]!]
  return { here: (m.ayat[k] ?? []).filter((g) => word >= g[0] && word <= g[1]), root }
}
