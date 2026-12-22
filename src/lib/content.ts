import raw from '../content/quran.json'
import type { Lang } from './i18n'

export interface Ayah { n: number; id: number; text: string; ar: { text: string; notes: string }; en: { text: string; notes: string } }
export interface Passage { id: string; surah: number; from: number; to: number; name: Record<Lang, string>; ayat: Ayah[] }
export const PASSAGES = raw.passages as Passage[]
export const BASMALA = raw.basmala
export const EDITIONS = raw.editions
export const passageById = (id: string) => PASSAGES.find((p) => p.id === id)!

export interface Word { key: string; text: string; ayah: number; index: number }
export const wordsOf = (p: Passage): Word[] =>
  p.ayat.flatMap((a) => a.text.split(' ').map((text, index) => ({ key: `${a.n}:${index}`, text, ayah: a.n, index })))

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
  const order = shuffled(wordsOf(p).filter((w) => w.index > 0), rng(seed))
  return new Set(order.slice(0, Math.ceil((order.length * round) / 3)).map((w) => w.key))
}
/** Three choices for the next word: the right one and two others from the same passage. */
export function choicesFor(p: Passage, at: number, seed: number): string[] {
  const words = wordsOf(p), right = words[at].text, rand = rng(seed + at * 7919)
  const seen = new Set([letters(right)]), wrong: string[] = []
  const pool = shuffled([...words, ...PASSAGES.filter((x) => x.id !== p.id).flatMap(wordsOf)].slice(0, Math.max(words.length, 12)), rand)
  for (const w of pool) { const l = letters(w.text); if (l && !seen.has(l)) { seen.add(l); wrong.push(w.text) } if (wrong.length === 2) break }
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
  '93a': {
    text: {
      ar: 'مرض رسول الله ﷺ فلم يقم ليلتين أو ثلاثًا، فجاءت امرأة تعيّره بأن الوحي قد انقطع عنه. فأنزل الله ﴿وَالضُّحَى ۝ وَاللَّيْلِ إِذَا سَجَى ۝ مَا وَدَّعَكَ رَبُّكَ وَمَا قَلَى﴾.',
      en: 'The Messenger of Allah ﷺ fell ill and did not rise to pray for two or three nights. A woman taunted him that he had been abandoned. Allah then revealed the opening of this surah: his Lord had not left him.',
    },
    source: { ar: 'البخاري ومسلم عن جندب بن سفيان. الصحيح المسند من أسباب النزول، ص ٢٣٣', en: 'Bukhari and Muslim, from Jundub ibn Sufyan. Al-Sahih al-Musnad min Asbab al-Nuzul, p. 233' },
  },
}

export interface Dhikr { id: string; ar: string; en: string; count: number; ref: Record<Lang, string> }
const M591 = { ar: 'صحيح مسلم ٥٩١', en: 'Sahih Muslim 591' }, M597 = { ar: 'صحيح مسلم ٥٩٧', en: 'Sahih Muslim 597' }
export const ADHKAR: Dhikr[] = [
  { id: 'istighfar', ar: 'أَسْتَغْفِرُ اللهَ', en: 'I ask Allah for forgiveness', count: 3, ref: M591 },
  { id: 'salam', ar: 'اللَّهُمَّ أَنْتَ السَّلَامُ، وَمِنْكَ السَّلَامُ، تَبَارَكْتَ ذَا الْجَلَالِ وَالْإِكْرَامِ', en: 'O Allah, You are Peace and from You is peace. Blessed are You, Owner of majesty and honour', count: 1, ref: M591 },
  { id: 'tasbih', ar: 'سُبْحَانَ اللهِ', en: 'Glory be to Allah', count: 33, ref: M597 },
  { id: 'tahmid', ar: 'الْحَمْدُ لِلهِ', en: 'All praise is for Allah', count: 33, ref: M597 },
  { id: 'takbir', ar: 'اللهُ أَكْبَرُ', en: 'Allah is the Greatest', count: 33, ref: M597 },
  { id: 'tahlil', ar: 'لَا إِلَهَ إِلَّا اللهُ وَحْدَهُ لَا شَرِيكَ لَهُ لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ', en: 'There is no god but Allah alone, without partner. His is the dominion and His is the praise, and He has power over all things', count: 1, ref: M597 },
]
