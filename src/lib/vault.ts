import type { Deed } from './model'

/** Private deeds, locked with a PIN. The PIN itself is never kept, so nobody can recover a forgotten one. */
export interface Vault { salt: string; iv: string; data: string }
export interface Unlocked { key: CryptoKey; salt: string; deeds: Deed[] }

const b64 = (x: Uint8Array) => btoa(Array.from(x, (c) => String.fromCharCode(c)).join(''))
const raw = (x: string) => Uint8Array.from(atob(x), (c) => c.charCodeAt(0))
async function keyFrom(pin: string, salt: string) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: raw(salt), iterations: 250000 }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
}
export async function seal({ key, salt, deeds }: Unlocked): Promise<Vault> {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(deeds)))
  return { salt, iv: b64(iv), data: b64(new Uint8Array(data)) }
}
/** A new PIN for these deeds. */
export async function lockWith(pin: string, deeds: Deed[]): Promise<Unlocked> {
  const salt = b64(crypto.getRandomValues(new Uint8Array(16)))
  return { key: await keyFrom(pin, salt), salt, deeds }
}
/** The deeds, or null when the PIN is wrong. */
export async function unlock(v: Vault, pin: string): Promise<Unlocked | null> {
  const key = await keyFrom(pin, v.salt)
  try { return { key, salt: v.salt, deeds: JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: raw(v.iv) }, key, raw(v.data)))) } } catch { return null }
}
/** Digits only, whichever keyboard typed them. */
export const digits = (x: string) => x.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/\D/g, '').slice(0, 4)
/** Newest day first, and the newest deed first within a day. */
export function byDay(deeds: Deed[]): [string, Deed[]][] {
  const out = new Map<string, Deed[]>()
  for (const d of [...deeds].sort((a, b) => b.day.localeCompare(a.day) || b.id - a.id)) out.set(d.day, [...(out.get(d.day) ?? []), d])
  return [...out]
}
