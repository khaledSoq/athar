import file from '../content/duas.json'
import raw from '../content/quran.json'
import { dhikrById, letters, opening, plain, type Dhikr } from './content'
import type { Lang } from './i18n'

type Both = Record<Lang, string>
export type Section = 'forgive' | 'guide' | 'study' | 'family' | 'worry' | 'protect' | 'character' | 'provision' | 'hereafter' | 'all'
export const SECTIONS: Section[] = ['forgive', 'guide', 'study', 'family', 'worry', 'protect', 'character', 'provision', 'hereafter', 'all']
/** A dua from the Quran, cut from the checked ayat by scripts/fetch-content.mjs. `whole` is false when the ayah goes on. */
export interface QuranDua { id: string; sec: string; surah: number; from: number; to: number; name: Both; ayat: { n: number; text: string; whole: boolean }[]; en: string; tafsir: string[]; who: Both }
/** A dua from the hadith. `src` is the book and page id in the Dalail library where the wording was read. */
export interface HadithDua { id: string; sec: string; ar: string; en: string; cue?: Both; reward?: Both; ref: Both; grade?: Both; src: number[] }
export type Dua = QuranDua | HadithDua
export interface Manner { id: string; part: 'how' | 'when'; title: Both; ar: string; en: string; ref: Both; grade?: Both; src: number[] }

const quran = raw.duas as QuranDua[]
export const HADITH_DUAS = file.duas as HadithDua[]
export const QURAN_DUAS = quran.filter((d) => d.sec !== 'adab')
/** "I respond to the caller when he calls upon Me", at the top of the page on manners. */
export const UJIB = quran.find((d) => d.sec === 'adab')!
export const MANNERS = file.adab as Manner[]
export const DUAS: Dua[] = [...QURAN_DUAS, ...HADITH_DUAS]
export const isQuran = (d: Dua): d is QuranDua => 'ayat' in d
export const duasIn = (s: Section) => DUAS.filter((d) => d.sec === s)
/** Duas that already live in the Adhkar tab: shown from there, never copied. */
export const LINKS = file.links as Partial<Record<Section, string[]>>
export const linked = (s: Section): Dhikr[] => (LINKS[s] ?? []).map(dhikrById)

export const ayahRef = (d: QuranDua): Both => ({
  ar: `سورة ${d.name.ar} ${d.from}${d.to > d.from ? `–${d.to}` : ''}`.replace(/\d/g, (x) => '٠١٢٣٤٥٦٧٨٩'[+x]),
  en: `${d.name.en} ${d.surah}:${d.from}${d.to > d.from ? `–${d.to}` : ''}`,
})
export const refOf = (d: Dua): Both => (isQuran(d) ? ayahRef(d) : d.ref)
/** A list title. Quran text only ever stops at the end of an ayah or at a printed pause mark. */
export function titleOf(d: Dua): string {
  if (!isQuran(d)) return opening(d.ar)
  const text = d.ayat[0].text, more = d.ayat.length > 1
  if (letters(text).length <= 48) return more ? text + ' …' : text
  const at = [...text.matchAll(/[\u06D6-\u06DB]/g)].map((m) => m.index! + 1).filter((i) => letters(text.slice(0, i)).length >= 12 && text.slice(i).trim())
  return at.length ? text.slice(0, at[0]) + ' …' : more ? text + ' …' : text
}
const INDEX = new Map(DUAS.map((d) => [d.id, plain((isQuran(d) ? [...d.ayat.map((a) => a.text), d.en, d.who.ar, d.who.en, ...d.tafsir] : [d.ar, d.en, d.cue?.ar, d.cue?.en, d.reward?.en]).concat(refOf(d).ar, refOf(d).en).join(' '))]))
/** Every word typed must be found. Whole words of a section name count too, so "forgiveness" finds the whole section. */
export function findDuas(q: string, sectionName: (s: Section) => string[]) {
  const ws = plain(q).split(' ').filter(Boolean)
  if (!ws.length) return []
  const names = new Map(SECTIONS.map((s) => [s as string, new Set(plain(sectionName(s).join(' ')).split(' '))]))
  return DUAS.filter((d) => ws.every((w) => INDEX.get(d.id)!.includes(w) || names.get(d.sec)!.has(w)))
}
