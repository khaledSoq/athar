import adhkar from '../content/adhkar.json'
import raw from '../content/quran.json'
import type { Lang } from './i18n'

export interface Ayah { n: number; id: number; text: string; ar: { text: string; notes: string }; en: { text: string; notes: string }; /** Set for a piece of an ayah: the index of its first word, and whether the ayah ends here. */ start?: number; ends?: boolean }
export interface Passage { id: string; surah: number; from: number; to: number; name: Record<Lang, string>; ayat: Ayah[] }
/** The short surahs inside the adhkar. The garden has its own index, in garden.ts. */
const SHORT = raw.passages as Passage[]
export const BASMALA = raw.basmala
export const EDITIONS = raw.editions
export const quranById = (id: string) => [...SHORT, ...(raw.extra as Passage[])].find((p) => p.id === id)!

export interface Word { key: string; text: string; ayah: number; index: number; lead: boolean }
export const wordsOf = (p: Passage): Word[] =>
  p.ayat.flatMap((a) => a.text.split(' ').map((text, index) => ({ key: `${a.n}:${index + (a.start ?? 0)}`, text, ayah: a.n, index: index + (a.start ?? 0), lead: index === 0 })))

/** Letters only, to avoid offering two choices that sound the same. */
export const letters = (s: string) => s.replace(/[^\u0621-\u064A\u0671]/g, '')

/** Small seeded generator so a round is stable while it is on screen. */
export function rng(seed: number) {
  let a = seed >>> 0
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
export function shuffled<T>(xs: T[], rand: () => number): T[] {
  const a = [...xs]
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }
  return a
}
/** Which words are hidden in learning round 1, 2 or 3. Each round keeps the earlier gaps and adds more. */
export function hiddenIn(p: Passage, round: number, seed: number): Set<string> {
  // The first word of each ayah always stays, as a cue.
  const order = shuffled(wordsOf(p).filter((w) => !w.lead), rng(seed))
  return new Set(order.slice(0, Math.ceil((order.length * round) / 3)).map((w) => w.key))
}
/** Three choices for the next word: the right one and two others from the same passage, or from `more` when it is too short. */
export function choicesFor(p: Passage, at: number, seed: number, more: string[] = []): string[] {
  const words = wordsOf(p), right = words[at].text, rand = rng(seed + at * 7919)
  const seen = new Set([letters(right)]), wrong: string[] = []
  const pool = [...shuffled(words.map((w) => w.text), rand), ...shuffled(more, rand)]
  for (const w of pool) { const l = letters(w); if (l && !seen.has(l)) { seen.add(l); wrong.push(w) } if (wrong.length === 2) break }
  return shuffled([right, ...wrong], rand)
}

/** Occasions of revelation. Only passages with a report in al-Wadi'i's collection of authentic reports have one. */
export const OCCASIONS: Record<string, { text: Record<Lang, string>; source: Record<Lang, string> }> = {
  '111': {
    text: {
      ar: 'لما نزل ﴿وَأَنْذِرْ عَشِيرَتَكَ الْأَقْرَبِينَ﴾ صعد النبي ﷺ الصفا ونادى بطون قريش حتى اجتمعوا. سألهم: لو أخبرتكم أن خيلًا بالوادي تريد أن تغير عليكم، أكنتم مصدقيّ؟ قالوا: نعم، ما جربنا عليك إلا صدقًا. فأنذرهم عذابًا شديدًا، فقال أبو لهب: تبًّا لك سائر اليوم، ألهذا جمعتنا؟ فنزلت السورة.',
      en: 'After the command came to warn his closest kin, the Prophet ﷺ climbed the hill of Safa and called the clans of Quraysh together. He asked whether they would believe him if he said riders were about to attack. They said yes, they had only known him to be truthful. He then warned them of a severe punishment. Abu Lahab cursed him for gathering them for this, and the surah was revealed.',
    },
    source: { ar: 'البخاري ومسلم عن ابن عباس. الصحيح المسند من أسباب النزول، ص ٢٣٨', en: 'Bukhari and Muslim, from Ibn Abbas. Al-Sahih al-Musnad min Asbab al-Nuzul, p. 238' },
  },
  '93:1-5': {
    text: {
      ar: 'مرض رسول الله ﷺ فلم يقم ليلتين أو ثلاثًا، فجاءت امرأة تعيّره بأن الوحي قد انقطع عنه. فأنزل الله ﴿وَالضُّحَى ۝ وَاللَّيْلِ إِذَا سَجَى ۝ مَا وَدَّعَكَ رَبُّكَ وَمَا قَلَى﴾.',
      en: 'The Messenger of Allah ﷺ fell ill and did not rise to pray for two or three nights. A woman taunted him that he had been abandoned. Allah then revealed the opening of this surah: his Lord had not left him.',
    },
    source: { ar: 'البخاري ومسلم عن جندب بن سفيان. الصحيح المسند من أسباب النزول، ص ٢٣٣', en: 'Bukhari and Muslim, from Jundub ibn Sufyan. Al-Sahih al-Musnad min Asbab al-Nuzul, p. 233' },
  },
}

type Both = Record<Lang, string>
/** One thing to say, a number of times. Either hadith wording or a Quran passage. */
export interface Unit { ar?: string; quran?: string; en: string; count: number }
export type SetId = 'morning' | 'evening' | 'sleep'
export type Group = 'daily' | 'after' | 'any' | 'prayer' | 'salah' | 'night' | 'home' | 'people' | 'hardship' | 'travel' | 'seasons'
export interface Dhikr { id: string; group: Group; doors: (SetId | 'any')[]; cue: Both; units: Unit[]; more?: (SetId | 'after' | 'after-fajr')[]; reward?: Both; ref: Both; grade?: Both; textRef?: Both; src: number[] }
/**
 * Authentic adhkar by occasion. `reward` is there only when the hadith reports one. `doors` puts an entry in the short
 * set of that time, `more` in the full set only. Entries without units are an instruction, not words to say. `src` is the book and page id in the Dalail library where the
 * wording was read. `reward.ar` is the hadith's own words; `reward.en` and the English meanings are ours.
 */
export const DHIKR = adhkar as Dhikr[]
export const GROUPS: Group[] = ['daily', 'after', 'any', 'prayer', 'salah', 'night', 'home', 'people', 'hardship', 'travel', 'seasons']
export const dhikrById = (id: string) => DHIKR.find((d) => d.id === id)!
export const inSet = (id: SetId | 'any') => DHIKR.filter((d) => d.doors.includes(id))
/** The short set, then the rest. "Aslamtu" stays at the end, since the hadith asks for it to be the last words before sleep. */
export function fullSet(id: SetId): Dhikr[] {
  const all = [...inSet(id), ...DHIKR.filter((d) => d.more?.includes(id))]
  return [...all.filter((d) => d.id !== 'aslamtu'), ...all.filter((d) => d.id === 'aslamtu')]
}
export type Step = Unit & { ref: Both; cue?: Both }
export const stepsOf = (d: Dhikr): Step[] => d.units.map((u) => ({ ...u, ref: d.ref, cue: d.cue }))

const M591 = { ar: 'صحيح مسلم ٥٩١', en: 'Sahih Muslim 591' }, M597 = { ar: 'صحيح مسلم ٥٩٧', en: 'Sahih Muslim 597' }
export const AFTER_PRAYER: (Unit & { ref: Both })[] = [
  { ar: 'أَسْتَغْفِرُ اللهَ', en: 'I ask Allah for forgiveness', count: 3, ref: M591 },
  { ar: 'اللَّهُمَّ أَنْتَ السَّلَامُ، وَمِنْكَ السَّلَامُ، تَبَارَكْتَ ذَا الْجَلَالِ وَالْإِكْرَامِ', en: 'O Allah, You are Peace and from You is peace. Blessed are You, Owner of majesty and honour', count: 1, ref: M591 },
  { ar: 'سُبْحَانَ اللهِ', en: 'Glory be to Allah', count: 33, ref: M597 },
  { ar: 'الْحَمْدُ لِلهِ', en: 'All praise is for Allah', count: 33, ref: M597 },
  { ar: 'اللهُ أَكْبَرُ', en: 'Allah is the Greatest', count: 33, ref: M597 },
  { ar: 'لَا إِلَهَ إِلَّا اللهُ وَحْدَهُ لَا شَرِيكَ لَهُ لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ', en: 'There is no god but Allah alone, without partner. His is the dominion and His is the praise, and He has power over all things', count: 1, ref: M597 },
]
export const AFTER_PRAYER_REWARD = { ar: 'غُفِرَتْ خَطَايَاهُ وَإِنْ كَانَتْ مِثْلَ زَبَدِ الْبَحْرِ', en: 'His sins are forgiven, even if they were like the foam of the sea', ref: M597 }

/** Everything reported after the prayer: the short set with the longer tahlils before the tasbih, then the rest. */
export function fullAfterPrayer(fajr: boolean): Step[] {
  const get = (...ids: string[]) => ids.flatMap((id) => dhikrById(id).units.map((u) => ({ ...u, ref: dhikrById(id).ref })))
  return [...AFTER_PRAYER.slice(0, 2), ...get('mani', 'naabud'), ...AFTER_PRAYER.slice(2), ...get('quls-prayer', 'ainni', 'rabbi-qini'), ...(fajr ? get('nafi') : [])]
}

/** Search text: letters only, one form of alif, lower case. */
export const plain = (x: string) => x.toLowerCase().normalize('NFC').replace(/[\u0640\u064B-\u065F\u0670\u06D6-\u06ED]/g, '').replace(/[\u0622\u0623\u0625\u0671]/g, '\u0627').replace(/\u0649/g, '\u064a').replace(/\u0629/g, '\u0647').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
const INDEX = new Map(DHIKR.map((d) => [d.id, plain([d.cue.ar, d.cue.en, d.reward?.ar, d.reward?.en, d.ref.ar, d.ref.en, ...d.units.flatMap((u) => [u.ar, u.en])].join(' '))]))
/** Every word typed must be found in the entry. */
export const findDhikr = (q: string) => { const ws = plain(q).split(' ').filter(Boolean); return ws.length ? DHIKR.filter((d) => ws.every((w) => INDEX.get(d.id)!.includes(w))) : [] }

/** A list title from a long dhikr. It only ever stops at a comma, so a phrase such as "no god but Allah" is never cut. */
export function opening(text: string) {
  const size = (x: string) => letters(x).length
  if (size(text) <= 48) return text
  const parts = text.split('،')
  let out = parts[0]
  for (const x of parts.slice(1)) { if (size(out + x) > 48) break; out += '،' + x }
  return out === text ? text : out + ' …'
}
