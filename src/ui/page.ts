import { useEffect, useState } from 'preact/hooks'

/** A page inside a tab, kept in the browser history so the phone's back button goes up one page. */
export function usePage<T>(key: string) {
  const read = () => (history.state?.[key] ?? null) as T | null
  const [page, setPage] = useState<T | null>(read)
  useEffect(() => { const f = () => { setPage(read()); scrollTo(0, 0) }; addEventListener('popstate', f); return () => removeEventListener('popstate', f) }, [])
  const go = (p: T, replace = false) => { history[replace ? 'replaceState' : 'pushState']({ [key]: p }, ''); setPage(p); scrollTo(0, 0) }
  return [page, go, () => history.back()] as const
}
