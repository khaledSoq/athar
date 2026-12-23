import file from '../content/lessons.json'
import raw from '../content/quran.json'
import { plain, rng, shuffled } from './content'
import type { Lang } from './i18n'

type Both = Record<Lang, string>
/** `src` is the book id and page ids in the Dalail library where the text was read. */
interface Sourced { ref?: Both; src?: number[]; grade?: Both }
export interface Item extends Both { say?: string[] }
/**
 * matn: the words of Ibn Abd al-Wahhab in the Three Principles. quote: a commentary on it.
 * hadith: its number is in `ref`. Those of the lessons on daily fiqh and manners were read in the six books' open dataset, so they have no `src`.
 * text and lists: our own wording of a ruling, with the page it comes from. diff: where scholars differ.
 */
export type Block = Sourced & (
  | { k: 'matn'; ar: string; en: string; p: number }
  | ({ k: 'quote' | 'hadith' | 'text' | 'head' | 'diff' | 'teacher' } & Both)
  | { k: 'ayah'; id: string }
  | { k: 'list' | 'steps'; items: Item[] }
  | { k: 'table'; cols: Both[]; rows: Both[][] }
)
/** The first choice is the right one. The screen shuffles them. */
export interface Question { q: Both; o: Both[] }
export interface Lesson { id: string; title: Both; blocks: Block[]; quiz: Question[]; go?: 'zakat' }
export interface Course { id: string; title: Both; sub: Both; lessons: Lesson[] }
export interface LessonAyah { id: string; surah: number; from: number; to: number; name: Both; ayat: { n: number; text: string; whole: boolean }[]; en: string; tafsir: string[] }

export const COURSES = file.courses as Course[]
/** The religion as a whole, then the five pillars in order, then the Forty, daily fiqh and manners. */
export const FOUNDATIONS = COURSES.slice(0, 2), PILLARS = COURSES.slice(2, 7), LIFE = COURSES.slice(7)
export const LESSONS = COURSES.flatMap((c) => c.lessons)
export const courseOf = (id: string) => COURSES.find((c) => c.lessons.some((l) => l.id === id))!
export const ayahById = (id: string) => (raw.lessons as LessonAyah[]).find((a) => a.id === id)!

/** Same order every time a question is seen, but not always the right answer first. */
export const choices = (l: Lesson, i: number) =>
  shuffled(l.quiz[i].o.map((o, n) => ({ ...o, right: n === 0 })), rng([...l.id].reduce((a, c) => a * 31 + c.charCodeAt(0), i + 7)))

const words = (b: Block): string[] => 'items' in b ? b.items.flatMap((x) => [x.ar, x.en]) : 'rows' in b ? b.rows.flat().flatMap((x) => [x.ar, x.en]) : 'id' in b ? [...ayahById(b.id).ayat.map((a) => a.text), ayahById(b.id).en] : [b.ar, b.en]
const INDEX = new Map(LESSONS.map((l) => [l.id, plain([l.title.ar, l.title.en, courseOf(l.id).title.ar, courseOf(l.id).title.en, ...l.blocks.flatMap(words)].join(' '))]))
/** Lessons holding every word typed. A match in the title comes first. */
export function findLessons(q: string) {
  const ws = plain(q).split(' ').filter(Boolean), inTitle = (l: Lesson) => ws.every((w) => plain(`${l.title.ar} ${l.title.en}`).includes(w))
  return ws.length ? LESSONS.filter((l) => ws.every((w) => INDEX.get(l.id)!.includes(w))).sort((a, b) => +inTitle(b) - +inTitle(a)) : []
}
