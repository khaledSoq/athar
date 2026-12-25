import { useEffect, useMemo, useRef, useState } from 'preact/hooks'
import type { EnginePage, View } from '@quran.ws/engine'
import { ayahIn, hasJuz, loadJuz } from '../lib/garden'
import { num, type Key } from '../lib/i18n'
import { firstOf, INK, JUZ_LIST, juzOfAyah, juzOfPage, loadKit, loadMeanings, loadPage, meaningOf, PAGE_COUNT, pageOf, ruleOf, RULES, same, SURAH_LIST, surahOfPage, type At, type Meanings, type MushafState, type Voice } from '../lib/mushaf'
import { update } from '../lib/store'
import { useReciter } from '../ui/audio'
import { useApp } from '../ui/ctx'
import { usePage } from '../ui/page'
import { Draft, Sheet } from '../ui/Shell'
import { Chevron } from './tabs'

const RATIO = 550 / 345
/** What was tapped: an ayah, or a word of it with its place in the ayah and the ids of its tajweed rules. */
interface Pick { at: At; word?: number; text?: string; rules?: string[] }
type Card = { kind: 'pick'; pick: Pick } | { kind: 'index' | 'view' | 'key' | 'hear' }
const save = (x: Partial<MushafState>) => update((s) => ({ ...s, mushaf: { ...s.mushaf, ...x } }))
/** The name of an ayah: the surah and its number. */
const useNames = () => { const { t, lang } = useApp(); return ([s, a]: At) => t('ayahAt', { s: SURAH_LIST[s - 1][lang], a }) }

const Icon = ({ d }: { d: string }) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>
const I = { list: 'M4 6h16M4 12h16M4 18h10', play: 'M8 5.500v13l10.500-6.500z', pause: 'M8.500 5.500v13M15.500 5.500v13', stop: 'M6 6l12 12M18 6L6 18', next: 'M9 5l7 7-7 7', prev: 'M15 5l-7 7 7 7', view: 'M3 19l5-13 5 13M4.700 15h6.600M14.500 19l3.200-8 3.300 8M15.700 16.500h4.200' }

export function Mushaf() {
  const { s, t, lang } = useApp(), m = s.mushaf ?? {}, name = useNames()
  const [n, setN] = useState(m.page ?? 1), [card, openCard, closeCard] = usePage<Card>('card')
  const colours = !m.plain, size = m.size ?? 0, voice: Voice = m.voice ?? 'plain'
  const go = (p: number) => { const x = Math.max(1, Math.min(PAGE_COUNT, p)); setN(x); save({ page: x }) }
  const here = useRef(n); here.current = n
  const rec = useReciter(voice, (at) => { save({ heard: at ?? undefined }); if (at) { const p = pageOf(at); if (p !== here.current) go(p) } })
  // The key stands under the page when the screen has room for it, and opens with a tap when it has not.
  const mid = useRef<HTMLDivElement>(null), [box, setBox] = useState({ w: 0, h: 0 })
  useEffect(() => { const el = mid.current!, f = () => setBox({ w: el.clientWidth, h: el.clientHeight }); f(); const o = new ResizeObserver(f); o.observe(el); return () => o.disconnect() }, [])
  const room = box.h - box.w * RATIO >= 74 && size === 0
  const surah = SURAH_LIST[surahOfPage(n) - 1], pick = card?.kind === 'pick' ? card.pick : null
  const hear = (at: At, toEnd: boolean) => { rec.play(at, toEnd); closeCard() }
  return (
    <main class="mushaf">
      <header>
        <button class="m-where" onClick={() => openCard({ kind: 'index' }, 'still')}><Icon d={I.list} /><span><b>{surah[lang]}</b><small>{t('juzN', { n: juzOfPage(n) })}{lang === 'ar' ? '، ' : ', '}{t('leafN', { n })}</small></span></button>
        <button class="x" aria-label={t('hearT')} onClick={() => openCard({ kind: 'hear' }, 'still')}><Icon d={I.play} /></button>
        <button class="x" aria-label={t('viewT')} onClick={() => openCard({ kind: 'view' }, 'still')}><Icon d={I.view} /></button>
      </header>
      <div class="m-mid" ref={mid}>
        {box.w > 0 && <Stage n={n} go={go} size={size} colours={colours} lit={rec.now?.at ?? null} pick={pick} onPick={(p) => openCard({ kind: 'pick', pick: p }, 'still')} />}
        {colours && !rec.now && (room
          ? <button class="m-key" aria-label={t('keyT')} onClick={() => openCard({ kind: 'key' }, 'still')}><KeyRow /></button>
          : <button class="m-key small" onClick={() => openCard({ kind: 'key' }, 'still')}><span class="dots" aria-hidden="true">{RULES.map((r) => <i key={r} class={`r-${r}`} />)}</span>{t('keyT')}</button>)}
        {rec.now && <div class="m-play" role="group" aria-label={t('hearT')}>
          <p role="status"><b>{rec.now.opening ? t('basmalaNow') : name(rec.now.at)}</b>{rec.failed && <small>{t('hearNet')}</small>}</p>
          <button class="x flip" aria-label={t('prevAyah')} onClick={() => rec.step(-1)}><Icon d={I.prev} /></button>
          <button class="x main" aria-label={t(rec.now.on ? 'pauseIt' : 'goOn')} onClick={rec.pause}><Icon d={rec.now.on ? I.pause : I.play} /></button>
          <button class="x flip" aria-label={t('nextAyah')} onClick={() => rec.step(1)}><Icon d={I.next} /></button>
          <button class="x" aria-label={t('stop')} onClick={rec.stop}><Icon d={I.stop} /></button>
        </div>}
      </div>
      {pick && <PickCard pick={pick} close={closeCard} hear={hear} mark={m.mark} />}
      {card?.kind === 'index' && <Index n={n} m={m} close={closeCard} go={(p) => { go(p); closeCard() }} />}
      {card?.kind === 'hear' && <Sheet title={t('hearT')} onClose={closeCard}>
        {m.heard && <button class="go" onClick={() => hear(m.heard!, true)}>{t('hearOn', { x: name(m.heard) })}</button>}
        <button class={m.heard ? 'line wide' : 'go'} onClick={() => hear(firstOf(n), true)}>{t('hearPage', { x: name(firstOf(n)) })}</button>
        <VoicePick voice={voice} /><p class="hint">{t('hearNet')}</p>
      </Sheet>}
      {card?.kind === 'view' && <Sheet title={t('viewT')} onClose={closeCard}>
        <label class="row"><span>{t('coloursOn')}</span><input type="checkbox" checked={colours} onChange={() => save({ plain: colours ? true : undefined })} /></label>
        <fieldset class="chips"><legend>{t('sizeT')}</legend>{[0, 1, 2].map((x) => <button key={x} aria-pressed={size === x} onClick={() => save({ size: x })}>{t(`size_${x}` as Key)}</button>)}</fieldset><p class="hint">{t('sizeB')}</p>
        <VoicePick voice={voice} /><p class="src">{t('srcPages')}</p><Draft />
      </Sheet>}
      {card?.kind === 'key' && <Sheet title={t('keyT')} onClose={closeCard}><ul class="m-rules">{RULES.map((r) => <li key={r}><i class={`r-${r}`} /><span><b>{t(`r_${r}` as Key)}</b>{t(`k_${r}` as Key)}</span></li>)}</ul><p class="src">{t('keyB')}</p><Draft /></Sheet>}
    </main>
  )
}
const KeyRow = () => { const { t } = useApp(); return <>{RULES.map((r) => <span key={r}><i class={`r-${r}`} />{t(`r_${r}` as Key)}</span>)}</> }
const VoicePick = ({ voice }: { voice: Voice }) => { const { t } = useApp(); return <fieldset class="chips"><legend>{t('voiceT')}</legend>{(['plain', 'slow'] as Voice[]).map((v) => <button key={v} aria-pressed={voice === v} onClick={() => save({ voice: v })}>{t(`voice_${v}` as Key)}</button>)}</fieldset> }

/** Three pages side by side. The mushaf opens from the right, so the next page comes in from the left when the finger moves right. */
function Stage({ n, go, ...rest }: { n: number; go: (p: number) => void; size: number; colours: boolean; lit: At | null; pick: Pick | null; onPick: (p: Pick) => void }) {
  const { t } = useApp(), el = useRef<HTMLDivElement>(null), [box, setBox] = useState({ w: 0, h: 0 })
  const [slide, setSlide] = useState({ x: 0, ease: false }), from = useRef<{ x: number; y: number; at: number; id: number; side: boolean } | null>(null), dragged = useRef(false)
  useEffect(() => { const f = () => setBox({ w: el.current!.clientWidth, h: el.current!.clientHeight }); f(); const o = new ResizeObserver(f); o.observe(el.current!); return () => o.disconnect() }, [])
  const busy = useRef(0)
  const turn = (by: number) => {
    if (n + by < 1 || n + by > PAGE_COUNT) by = 0
    clearTimeout(busy.current); setSlide({ x: by * box.w, ease: true })
    busy.current = window.setTimeout(() => { setSlide({ x: 0, ease: false }); if (by) go(n + by) }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 230)
  }
  useEffect(() => () => clearTimeout(busy.current), [])
  useEffect(() => { const f = (e: KeyboardEvent) => { if (document.documentElement.classList.contains('held')) return; if (e.key === 'ArrowLeft') turn(1); if (e.key === 'ArrowRight') turn(-1) }; addEventListener('keydown', f); return () => removeEventListener('keydown', f) })
  return (
    <div class="m-stage" ref={el}
      onPointerDown={(e) => { if (slide.ease) return; from.current = { x: e.clientX, y: e.clientY, at: e.timeStamp, id: e.pointerId, side: false }; dragged.current = false }}
      onPointerMove={(e) => {
        const f = from.current; if (!f || f.id !== e.pointerId) return
        const dx = e.clientX - f.x, dy = e.clientY - f.y
        if (!f.side && Math.abs(dx) > 9 && Math.abs(dx) > Math.abs(dy) * 1.2) { f.side = true; dragged.current = true; el.current!.setPointerCapture(e.pointerId) }
        if (f.side) setSlide({ x: (dx > 0 && n === PAGE_COUNT) || (dx < 0 && n === 1) ? dx / 4 : dx, ease: false })
      }}
      onPointerUp={(e) => { const f = from.current; from.current = null; if (!f?.side) return; const dx = e.clientX - f.x, fast = Math.abs(dx) / Math.max(1, e.timeStamp - f.at) > 0.35; turn(Math.abs(dx) > box.w * 0.28 || (fast && Math.abs(dx) > 30) ? Math.sign(dx) : 0) }}
      onPointerCancel={() => { if (from.current?.side) turn(0); from.current = null }}>
      <div class="m-turn"><button onClick={() => turn(-1)} disabled={n === 1}>{t('prevPage')}</button><button onClick={() => turn(1)} disabled={n === PAGE_COUNT}>{t('nextPage')}</button></div>
      {box.w > 0 && [n - 1, n, n + 1].filter((p) => p >= 1 && p <= PAGE_COUNT).map((p) => (
        <div key={p} class="m-pane" aria-hidden={p !== n} style={{ transform: `translateX(${(n - p) * box.w + slide.x}px)`, transition: slide.ease ? 'transform .22s ease-out' : 'none' }}>
          <Leaf p={p} w={box.w} h={box.h} {...rest} front={p === n} onPick={(x) => { if (!dragged.current) rest.onPick(x) }} />
        </div>))}
    </div>
  )
}

function Leaf({ p, w, h, size, colours, lit, pick, onPick, front }: { p: number; w: number; h: number; size: number; colours: boolean; lit: At | null; pick: Pick | null; onPick: (p: Pick) => void; front: boolean }) {
  const { t, now } = useApp(), night = now.window === 'isha' || now.window === 'fajr', name = useNames()
  const [page, setPage] = useState<EnginePage | null>(null), [bad, setBad] = useState(false), [again, setAgain] = useState(0), [tall, setTall] = useState(0)
  const canvas = useRef<HTMLCanvasElement>(null), view = useRef<View>({ scale: 1, offsetX: 0, offsetY: 0 }), draw = useRef(() => {}), pane = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let gone = false, mine: EnginePage | null = null
    setBad(false); loadPage(p).then((x) => { if (gone) x.free(); else { mine = x; setPage(x) } }, () => { if (!gone) setBad(true) })
    return () => { gone = true; mine?.free() }
  }, [p, again])
  // Ink and tajweed colours.
  useEffect(() => {
    if (!page) return
    let hs: number[] = [], gone = false
    const ink = night ? '#E9EFEA' : '#14211D', gold = night ? '#C3A75E' : '#8A6A1F'
    page.setDefaultColor(ink); page.theme({ ink, ayahMark: gold, numeral: ink, headers: ink })
    void loadKit().then(({ tajweed }) => { if (gone) return; if (colours) hs = tajweed.classes.map((c) => page.styleTajweed(tajweed, { classIndex: c.index, color: INK[night ? 'night' : 'day'][ruleOf(c.id)] })); draw.current() })
    return () => { gone = true; try { hs.forEach((x) => page.removeStyle(x)) } catch { /* the page was freed */ } }
  }, [page, colours, night])
  // The size of the page on this screen.
  useEffect(() => {
    if (!page) return
    let gone = false
    void loadKit().then(({ E }) => {
      if (gone) return
      // The ink of some pages reaches the left edge of the print, so only the right margin is cut.
      const c = canvas.current!, side = size ? 10 : 4, spec = { viewportW: w, viewportH: h, fillHeight: true, padLeft: side, padRight: size ? 10 : 2, cropRight: 5 }
      const L = page.layout(size ? { ...spec, reflow: { zoom: page.zoomAtStep(spec, size), fill: 'justified' } } : spec)
      const high = size ? Math.max(h, Math.ceil(L.contentH)) : h, dpr = Math.min(devicePixelRatio || 1, size ? 2 : 3)
      c.width = Math.round(w * dpr); c.height = Math.round(high * dpr); setTall(high)
      view.current = { scale: L.fitScale, offsetX: L.fitX, offsetY: L.fitY }
      const r = new E.CanvasRenderer(c); let frame = 0
      const step = (at: number) => { frame = 0; if (gone) return; const moving = page.tick(at); r.draw(page, view.current, dpr); if (moving) frame = requestAnimationFrame(step) }
      draw.current = () => { if (!frame) frame = requestAnimationFrame(step) }
      draw.current()
    })
    return () => { gone = true; draw.current = () => {} }
  }, [page, w, h, size])
  // The ayah being recited, and the word that was tapped.
  const mark = (target: string | null, band: string) => { if (!page || !target) return; const x = page.highlight(target, { mode: 'band', band, height: 'lineSpacing', padX: 1.2, radius: 2, ms: 120 }); draw.current(); return () => { try { page.removeHighlight(x); draw.current() } catch { /* the page was freed */ } } }
  const litKey = lit?.join(':') ?? null, pickKey = pick ? pick.at.join(':') : null
  useEffect(() => mark(litKey, night ? '#7CCBA438' : '#17644A26'), [page, litKey, night])
  useEffect(() => mark(pickKey !== litKey ? pickKey : null, night ? '#EDA07722' : '#8A3A2214'), [page, pickKey, litKey, night])
  useEffect(() => mark(pick?.word ? `${pickKey}:${pick.word}` : null, night ? '#EDA07755' : '#8A3A2233'), [page, pickKey, pick?.word, night])
  // In the larger sizes the page is scrolled to the ayah that is being recited.
  useEffect(() => { if (!front || !size || !page || !litKey) return; const i = page.words.findIndex((x) => `${x.surah}:${x.ayah}` === litKey); if (i >= 0) pane.current!.scrollTo({ top: page.wordBoundsView(i).y0 - h / 3, behavior: 'smooth' }) }, [front, page, litKey, size, tall])
  const tap = async (e: MouseEvent) => {
    if (!page) return
    const b = canvas.current!.getBoundingClientRect(), q = page.viewToLayout(view.current, e.clientX - b.left, e.clientY - b.top), hit = page.hitTestView(q.x, q.y)
    if (!hit) return
    if (hit.word < 0) { const k = hit.ayahKey?.split(':').map(Number); if (k?.length === 2 && k[1]) onPick({ at: k as unknown as At }); return }
    const x = page.words[hit.word], { tajweed } = await loadKit(), ids = new Set<string>()
    for (let i = 0; i < 40; i++) { const c = page.tajweedClassAt(tajweed, hit.word, i); if (c !== null) ids.add(tajweed.classes[c].id) }
    onPick({ at: [x.surah, x.ayah], word: x.word, text: x.text, rules: [...ids] })
  }
  const ayat = useMemo(() => [...new Set(page?.words.map((x) => `${x.surah}:${x.ayah}`))].map((k) => k.split(':').map(Number) as unknown as At), [page])
  if (bad) return <div class="m-bad"><p>{t('pageErr')}</p><button class="line" onClick={() => setAgain(again + 1)}>{t('retry')}</button></div>
  return (
    <div class={`m-leaf${size ? ' long' : ''}`} ref={pane} data-page={p} data-ready={page && tall ? '1' : undefined}>
      <canvas ref={canvas} style={{ width: `${w}px`, height: `${tall || h}px` }} onClick={tap} role="img" aria-label={t('leafN', { n: p })} />
      {front && <ul class="m-read">{ayat.map((a) => <li key={a.join()}><button onClick={() => onPick({ at: a })}>{name(a)}: {ayahIn(juzOfAyah(a), a[0], a[1])?.text}</button></li>)}</ul>}
    </div>
  )
}

/** One word and its ayah: the meaning of the word, the tafsir of the ayah, and listening. */
function PickCard({ pick, close, hear, mark }: { pick: Pick; close: () => void; hear: (at: At, toEnd: boolean) => void; mark?: At }) {
  const { t, lang } = useApp(), name = useNames(), { at } = pick, juz = juzOfAyah(at)
  const [ready, setReady] = useState(hasJuz(juz)), [books, setBooks] = useState<Meanings | null>(null), [side, setSide] = useState<'word' | 'ayah' | null>(null), [err, setErr] = useState(false)
  useEffect(() => { loadJuz(juz).then(() => setReady(true), () => setErr(true)); loadMeanings().then(setBooks, () => setErr(true)) }, [])
  // A word that no book explains shows the tafsir alone, with nothing said about it.
  const { here, root } = books ? meaningOf(books, at, pick.word) : { here: [], root: undefined }, has = here.length > 0 || !!root
  const row = ready ? ayahIn(juz, at[0], at[1]) : undefined
  // Words as the app's own checked text writes them, when it counts them the same way.
  const ws = row?.text.split(/\s+/).filter((x) => /[\u0621-\u064a\u0671]/.test(x)), word = pick.word ? ws?.[pick.word - 1] : undefined
  const on = !books && !err ? null : has ? side ?? 'word' : 'ayah', isMark = same(mark, at)
  return (
    <Sheet title={name(at)} onClose={close}>
      {pick.word && <p class="quran m-word" lang="ar" dir="rtl">{(at[0] === 27 && at[1] === 20) || (at[0] === 36 && at[1] === 22) ? pick.text : word ?? pick.text}</p>}
      {has && <div class="m-tabs" role="tablist">{(['word', 'ayah'] as const).map((x) => <button key={x} role="tab" aria-selected={on === x} onClick={() => setSide(x)}>{t(x === 'word' ? 'wordMean' : 'ayahMean')}</button>)}</div>}
      {on === 'ayah' && !has && <h3>{t('ayahMean')}</h3>}
      {err && <p class="hint" role="alert">{t('pageErr')}</p>}
      {on === 'word' && <div class="m-mean">
        {here.map((g) => <div key={g[0] + g[3]}><p lang="ar" dir="rtl" class="m-gloss">{g[1] > g[0] && <b>{g[2]}</b>}{g[3]}</p><p class="src">{t(g[4] ? 'srcJawzi' : 'srcHaim')}</p></div>)}
        {root && <>{here.length > 0 && <h3>{t('rootMean')}</h3>}<p lang="ar" dir="rtl" class="m-gloss">{root}</p><p class="src">{t('srcRaghib')}</p></>}
      </div>}
      {on === 'ayah' && row && <div class="m-mean">{lang === 'en' && <p class="read">{row.en.text.replace(/\[\d+\]/g, '')}</p>}<p class="read" lang="ar" dir="rtl">{row.ar.text}</p><p class="src">{lang === 'en' && <>{t('srcEn', { v: '1.1.2' })}<br /></>}{t('srcAr')}</p></div>}
      {!!pick.rules?.length && <div class="m-tj"><h3>{t('wordRules')}</h3><Rules ids={pick.rules} /></div>}
      <h3>{t('hearT')}</h3>
      <div class="two"><button class="line" onClick={() => hear(at, false)}>{t('hearThis')}</button><button class="go" onClick={() => hear(at, true)}>{t('hearRest')}</button></div>
      <button class="quiet" onClick={() => { save({ mark: isMark ? undefined : at }); close() }}>{t(isMark ? 'offMark' : 'setMark')}</button>
      <Draft />
    </Sheet>
  )
}
function Rules({ ids }: { ids: string[] }) {
  const { lang } = useApp(), [names, setNames] = useState<Record<string, string>>({})
  useEffect(() => { void loadKit().then(({ tajweed }) => setNames(Object.fromEntries(tajweed.classes.map((c) => [c.id, c.label[lang]])))) }, [lang])
  return <p class="m-names">{ids.map((x) => <span key={x}><i class={`r-${ruleOf(x)}`} />{names[x]}</span>)}</p>
}

const plain = (x: string) => x.toLowerCase().replace(/[\u064b-\u0652\u0670'’-]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/^(سوره|surah)\s*/, '').trim()
function Index({ n, m, close, go }: { n: number; m: MushafState; close: () => void; go: (p: number) => void }) {
  const { t, lang } = useApp(), name = useNames(), [by, setBy] = useState<'surah' | 'juz'>('surah'), [q, setQ] = useState(''), here = useRef<HTMLButtonElement>(null)
  const want = plain(q), list = SURAH_LIST.filter((x) => !want || String(x.n) === want || plain(x.ar).includes(want) || plain(x.en).includes(want))
  useEffect(() => { here.current?.scrollIntoView({ block: 'center' }) }, [by])
  const cur = surahOfPage(n), juz = juzOfPage(n)
  return (
    <Sheet title={t('indexT')} onClose={close}>
      {m.mark && <button class="row" onClick={() => go(pageOf(m.mark!))}><span>{t('myMark')}: <b>{name(m.mark)}</b></span><Chevron /></button>}
      {m.heard && <button class="row" onClick={() => go(pageOf(m.heard!))}><span>{t('lastHeard')}: <b>{name(m.heard)}</b></span><Chevron /></button>}
      <div class="m-tabs" role="tablist">{(['surah', 'juz'] as const).map((x) => <button key={x} role="tab" aria-selected={by === x} onClick={() => setBy(x)}>{t(x === 'surah' ? 'bySurah' : 'byJuz')}</button>)}</div>
      {by === 'surah' && <input class="find" type="search" value={q} dir="auto" placeholder={t('findSurah')} aria-label={t('findSurah')} onInput={(e) => setQ(e.currentTarget.value)} />}
      <div class="m-list">
        {by === 'surah' ? list.length ? list.map((x) => <button key={x.n} class={`row${x.n === cur ? ' did' : ''}`} ref={x.n === cur ? here : undefined} onClick={() => go(x.page)}><i>{num(x.n, lang)}</i><span><b>{x[lang]}</b><small>{t('ayatN', { n: x.ayat })}</small></span><span class="tail">{num(x.page, lang)}</span></button>) : <p class="hint">{t('noSurah')}</p>
          : JUZ_LIST.map((x) => <button key={x.n} class={`row${x.n === juz ? ' did' : ''}`} ref={x.n === juz ? here : undefined} onClick={() => go(x.page)}><i>{num(x.n, lang)}</i><span><b>{t('juzN', { n: x.n })}</b><small>{name(x.at)}</small></span><span class="tail">{num(x.page, lang)}</span></button>)}
      </div>
    </Sheet>
  )
}
