import type { Lang } from './i18n'
export type Method = 'UmmAlQura' | 'Kuwait' | 'Dubai' | 'Qatar' | 'Egyptian' | 'Karachi' | 'Singapore' | 'MoonsightingCommittee' | 'MuslimWorldLeague' | 'NorthAmerica' | 'Turkey' | 'Tehran'
export interface City { id: string; name: Record<Lang, string>; lat: number; lng: number; tz: string; method: Method }
const sa = (id: string, ar: string, en: string, lat: number, lng: number): City =>
  ({ id, name: { ar, en }, lat, lng, tz: 'Asia/Riyadh', method: 'UmmAlQura' })
export const CITIES: City[] = [
  sa('riyadh', 'الرياض', 'Riyadh', 24.7136, 46.6753), sa('makkah', 'مكة المكرمة', 'Makkah', 21.4225, 39.8262),
  sa('madinah', 'المدينة المنورة', 'Madinah', 24.4672, 39.6111), sa('jeddah', 'جدة', 'Jeddah', 21.5433, 39.1728),
  sa('dammam', 'الدمام', 'Dammam', 26.4207, 50.0888), sa('khobar', 'الخبر', 'Khobar', 26.2172, 50.1971),
  sa('dhahran', 'الظهران', 'Dhahran', 26.2361, 50.0393), sa('ahsa', 'الأحساء', 'Al Ahsa', 25.3833, 49.5867),
  sa('buraydah', 'بريدة', 'Buraydah', 26.3260, 43.9750), sa('hail', 'حائل', 'Hail', 27.5219, 41.6907),
  sa('tabuk', 'تبوك', 'Tabuk', 28.3838, 36.5550), sa('taif', 'الطائف', 'Taif', 21.2703, 40.4158),
  sa('abha', 'أبها', 'Abha', 18.2164, 42.5053), sa('jazan', 'جازان', 'Jazan', 16.8892, 42.5511),
  sa('najran', 'نجران', 'Najran', 17.4917, 44.1322),
  { id: 'kuwait', name: { ar: 'الكويت', en: 'Kuwait City' }, lat: 29.3759, lng: 47.9774, tz: 'Asia/Kuwait', method: 'Kuwait' },
  { id: 'dubai', name: { ar: 'دبي', en: 'Dubai' }, lat: 25.2048, lng: 55.2708, tz: 'Asia/Dubai', method: 'Dubai' },
  { id: 'doha', name: { ar: 'الدوحة', en: 'Doha' }, lat: 25.2854, lng: 51.5310, tz: 'Asia/Qatar', method: 'Qatar' },
  { id: 'cairo', name: { ar: 'القاهرة', en: 'Cairo' }, lat: 30.0444, lng: 31.2357, tz: 'Africa/Cairo', method: 'Egyptian' },
  { id: 'karachi', name: { ar: 'كراتشي', en: 'Karachi' }, lat: 24.8607, lng: 67.0011, tz: 'Asia/Karachi', method: 'Karachi' },
  { id: 'jakarta', name: { ar: 'جاكرتا', en: 'Jakarta' }, lat: -6.2088, lng: 106.8456, tz: 'Asia/Jakarta', method: 'Singapore' },
  { id: 'london', name: { ar: 'لندن', en: 'London' }, lat: 51.5072, lng: -0.1276, tz: 'Europe/London', method: 'MoonsightingCommittee' },
]
export const cityById = (id: string) => CITIES.find((c) => c.id === id) ?? CITIES[0]

/** Where the phone says it is, when the person chose that instead of a city. Kept on the phone, to about 100 metres. */
export interface Place { lat: number; lng: number; tz: string; method: Method }
const METHODS: [RegExp, Method][] = [
  [/^Asia\/(Riyadh|Aden)$/, 'UmmAlQura'], [/^Asia\/Kuwait$/, 'Kuwait'], [/^Asia\/Dubai$/, 'Dubai'], [/^Asia\/Qatar$/, 'Qatar'], [/^Africa\/Cairo$/, 'Egyptian'],
  [/^Asia\/(Karachi|Kolkata|Calcutta|Dhaka|Kabul)$/, 'Karachi'], [/^Asia\/(Jakarta|Pontianak|Makassar|Jayapura|Kuala_Lumpur|Kuching|Singapore|Brunei)$/, 'Singapore'],
  [/^(Europe|Asia)\/Istanbul$/, 'Turkey'], [/^Asia\/Tehran$/, 'Tehran'], [/^Europe\/(London|Dublin|Belfast)$/, 'MoonsightingCommittee'], [/^America\//, 'NorthAmerica'],
]
/** The method commonly used where this time zone is. The Muslim World League's where we have no better answer. */
export const methodFor = (tz: string): Method => METHODS.find(([r]) => r.test(tz))?.[1] ?? 'MuslimWorldLeague'
/** Near a listed city its own zone and method are used, so a phone whose clock is set to another zone still gets the right times. */
export function placeAt(lat: number, lng: number, phoneTz: string): Place {
  const near = nearest({ lat, lng }), tz = near.km <= 40 ? near.c.tz : phoneTz
  return { lat: Math.round(lat * 1e3) / 1e3, lng: Math.round(lng * 1e3) / 1e3, tz, method: methodFor(tz) }
}
const nearest = (p: { lat: number; lng: number }) => CITIES.map((c) => ({ c, km: kmBetween(c, p) })).sort((a, b) => a.km - b.km)[0]

/** Kilometres between two points on the earth. */
export function kmBetween(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const r = Math.PI / 180, h = Math.sin(((b.lat - a.lat) * r) / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lng - a.lng) * r) / 2) ** 2
  return 12742 * Math.asin(Math.min(1, Math.sqrt(h)))
}
/** The chosen city, or the saved place named after a city within 40 km of it. */
export function cityOf(s: { city: string; place?: Place }): City {
  if (!s.place) return cityById(s.city)
  const near = nearest(s.place)
  return { id: 'here', ...s.place, name: near.km <= 40 ? { ar: `${near.c.name.ar} (موقعي)`, en: `${near.c.name.en} (my location)` } : { ar: 'موقعي', en: 'My location' } }
}
