/**
 * Zakah on money, gold, silver and trade goods.
 * Nisab: 20 mithqals of gold and 200 dirhams of silver ('Umdat al-Fiqh, p. 37), which Ibn Uthaymin works out as
 * 85 g and 595 g (Risalah fi Zakat al-Huli, p. 26). Rate: a quarter of a tenth, after one lunar year.
 */
export const GOLD_NISAB = 85, SILVER_NISAB = 595, RATE = 0.025
/** Ibn Uthaymin's weight of the Prophet's sa' in good wheat (Fatawa Arkan al-Islam, p. 429). */
export const SAA_KG = 2.04
export const KARATS = [24, 22, 21, 18] as const
export type Karat = (typeof KARATS)[number]
export type Grams = Partial<Record<Karat, number>>
export interface Wealth {
  goldPrice: number; silverPrice: number // for one pure gram
  cash: number; goods: number; owedToMe: number; silver: number
  gold: Grams; worn: Grams
  debts: number
  countWorn: boolean // Ibn Baz and Ibn Uthaymin: due on worn gold. 'Umdat al-Fiqh, p. 37: not due.
  lessDebts: boolean // 'Umdat al-Fiqh, p. 38: debts are taken off first. Ibn Baz and Ibn Uthaymin: they are not.
}
/** Grams of pure gold in grams of a given karat. */
export const pure = (g: Grams) => KARATS.reduce((sum, k) => sum + (g[k] ?? 0) * (k / 24), 0)

export interface Result { gold: number; goldValue: number; silverValue: number; total: number; net: number; by: 'gold' | 'silver' | 'parts'; nisab: number; due: boolean; zakat: number; ready: boolean }
export function zakat(w: Wealth): Result {
  const gold = pure(w.gold) + (w.countWorn ? pure(w.worn) : 0)
  const goldValue = gold * w.goldPrice, silverValue = w.silver * w.silverPrice
  const money = w.cash + w.goods + w.owedToMe
  const total = money + goldValue + silverValue, net = Math.max(0, total - (w.lessDebts ? w.debts : 0))
  const goldN = GOLD_NISAB * w.goldPrice, silverN = SILVER_NISAB * w.silverPrice
  // Metal alone is measured by its own weight, and gold and silver together by their shares of a nisab
  // (al-Rawd al-Murbi', p. 208). With money or goods in it, the lower of the two values is the nisab.
  if (money === 0) {
    const share = (gold / GOLD_NISAB + w.silver / SILVER_NISAB) * (total ? net / total : 0)
    const by = !w.silver ? 'gold' : !gold ? 'silver' : 'parts'
    const ready = total > 0 && (gold === 0 || w.goldPrice > 0) && (w.silver === 0 || w.silverPrice > 0)
    const due = ready && share >= 1 - 1e-9
    return { gold, goldValue, silverValue, total, net, by, nisab: by === 'gold' ? goldN : by === 'silver' ? silverN : total && share ? net / share : 0, due, zakat: due ? net * RATE : 0, ready }
  }
  const by = goldN <= silverN ? 'gold' : 'silver', nisab = Math.min(goldN, silverN)
  const ready = w.goldPrice > 0 && w.silverPrice > 0, due = ready && net >= nisab - 1e-9
  return { gold, goldValue, silverValue, total, net, by, nisab, due, zakat: due ? net * RATE : 0, ready }
}

/** Reads a typed amount in Arabic or Latin digits. Null when it is not a number. */
export function amount(s: string): number | null {
  const x = s.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).replace(/٫/g, '.').replace(/[٬،,\s\u00a0]/g, '')
  return x === '' ? 0 : /^\d*\.?\d*$/.test(x) && x !== '.' ? Number(x) : null
}
export const money = (n: number, l: 'ar' | 'en') => new Intl.NumberFormat(l === 'ar' ? 'ar-SA-u-nu-arab' : 'en-GB', { maximumFractionDigits: 2 }).format(n)
