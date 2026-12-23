import { useEffect, useState } from 'preact/hooks'

/**
 * Where the person is, kept in the browser history so the phone's back button always goes to the page before.
 * `depth` counts the pages below this one, and `base` is the depth of the top of the current tab.
 */
export interface Spot { tab?: string; depth?: number; base?: number; y?: number; flow?: 1; [page: string]: unknown }
export const spot = (): Spot => (history.state as Spot | null) ?? {}
const rest = () => { const { y: _, ...here } = spot(); return here }
/** Goes one page deeper and remembers how far down this page was scrolled. */
export function push(add: Spot) {
  const here = rest()
  history.replaceState({ ...here, y: scrollY }, '')
  history.pushState({ ...here, ...add, depth: (here.depth ?? 0) + 1 }, '')
}
/** Moves to a tab. اليوم is always the first page, so going there unwinds the way back. Returns false when nothing changed at once. */
export function pushTab(tab: string): boolean {
  const { tab: from = 'today', depth = 0, base = 0 } = spot()
  if (tab === 'today' || tab === from) { const up = depth - (tab === 'today' ? 0 : base); if (up) history.go(-up); else scrollTo(0, 0); return false }
  const here = rest()
  history.replaceState({ ...here, y: scrollY }, '')
  history.pushState({ tab, depth: depth + 1, base: depth + 1 }, '')
  return true
}

/** A page or card inside a tab. `still` keeps the page where it is, for a card that opens over it. */
export function usePage<T>(key: string) {
  const read = () => (spot()[key] ?? null) as T | null
  const [page, setPage] = useState<T | null>(read)
  useEffect(() => { const f = () => setPage(read()); addEventListener('popstate', f); return () => removeEventListener('popstate', f) }, [])
  const go = (p: T, how?: 'replace' | 'still') => {
    if (how === 'replace') history.replaceState({ ...rest(), [key]: p }, ''); else push({ [key]: p })
    setPage(p); if (how !== 'still') scrollTo(0, 0)
  }
  return [page, go, () => history.back()] as const
}
