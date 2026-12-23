import type { ComponentChildren } from 'preact'
import { useEffect, useRef } from 'preact/hooks'
import { useApp } from './ctx'

/** Full-screen activity: one bar on top, one action at the bottom. `still` keeps the page where it is when the step changes. */
export function Shell({ title, step, steps, still, children, foot }: { title: string; step?: number; steps?: number; still?: boolean; children: ComponentChildren; foot?: ComponentChildren }) {
  const { t, close } = useApp()
  const head = useRef<HTMLHeadingElement>(null), body = useRef<HTMLDivElement>(null)
  useEffect(() => { head.current?.focus({ preventScroll: true }); body.current?.scrollTo(0, 0) }, [title, still ? 0 : step])
  return (
    <div class="flow" role="dialog" aria-modal="true" aria-label={title}>
      <div class="bar">
        <button class="x" onClick={close} aria-label={t('close')}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
        <h1 ref={head} tabIndex={-1}>{title}</h1>
        {steps && steps > 8 ? <span class="steps">{t('ofN', { n: (step ?? 0) + 1, m: steps })}</span> : steps ? <span class="steps" role="img" aria-label={`${(step ?? 0) + 1}/${steps}`}>{Array.from({ length: steps }, (_, i) => <i key={i} class={i <= (step ?? 0) ? 'on' : ''} />)}</span> : <span class="steps" />}
      </div>
      <div class="body" ref={body}>{children}</div>
      {foot && <div class="foot">{foot}</div>}
    </div>
  )
}
export function Draft() { const { t } = useApp(); return <p class="draft">{t('draft')}</p> }

/** A card that rises from the bottom over the page. The phone's back button and a tap outside close it. */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ComponentChildren }) {
  const { t } = useApp(), box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    box.current?.focus({ preventScroll: true }); document.documentElement.classList.add('held')
    const key = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    addEventListener('keydown', key)
    return () => { document.documentElement.classList.remove('held'); removeEventListener('keydown', key) }
  }, [])
  return (
    <div class="scrim" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div class="rise" role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={box}>
        <div class="rise-top"><h2>{title}</h2><button class="x" onClick={onClose} aria-label={t('close')}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button></div>
        {children}
      </div>
    </div>
  )
}
