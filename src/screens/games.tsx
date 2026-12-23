import type { ComponentChildren } from 'preact'
import { useEffect, useMemo, useRef, useState } from 'preact/hooks'
import { rng } from '../lib/content'
import { num, type Key } from '../lib/i18n'
import { LESSONS } from '../lib/lessons'
import { shareText } from '../lib/native'
import { bank, catchSet, dailyOf, END_N, endSet, fall, fallTime, freshPlay, holy, isOpen, journeyOf, learnFrom, loadPlay, markOf, mixed, needsBreak, orderSet, pick, playContent, playTime, raceSet, shuffleChoices, starsFor, stopById, stopSet, times, type Catch, type From, type GameId, type JourneyId, type Mark, type Order, type PlayState, type PQ, type TopicId } from '../lib/play'
import { getState, update } from '../lib/store'
import { useApp } from '../ui/ctx'
import { Glyph, Stars } from '../ui/Marks'
import { usePage } from '../ui/page'
import { Draft, Sheet, Shell } from '../ui/Shell'
import { feel, useTick } from '../ui/tick'
import { Part } from './learn'

export type Round = { game: 'race' | 'order' | 'catch' } | { game: 'trivia'; topic?: TopicId } | { game: 'daily' } | { game: 'stop'; stop: string } | { game: 'end'; journey: JourneyId }
/** Everything a game needs. It calls `done` once, with the points and what was asked. */
interface Run { p: PlayState; paused: boolean; seed: number; done: (score: number, marks: Mark[]) => void }
const fmt = (x: number, l: 'ar' | 'en') => num(Math.ceil(x), l)

function Hud({ score, streak, lives, left, of, children }: { score: number; streak: number; lives?: number; left?: number; of?: number; children?: ComponentChildren }) {
  const { t, lang } = useApp(), x = times(streak)
  return <div class="hud">
    <div class="hud-top"><b class="score" aria-label={t('scoreN', { n: score })}>{num(score, lang)}</b>{x > 1 && <em key={x} class="combo">{t('timesN', { n: x })}</em>}<span class="hud-end">{children}{lives !== undefined && <span class="lives" role="img" aria-label={t('livesN', { n: lives })}>{[0, 1, 2].map((i) => <i key={i} class={i < lives ? 'on' : ''} />)}</span>}{left !== undefined && <b class={`secs${left <= 5 ? ' low' : ''}`}>{fmt(left, lang)}</b>}</span></div>
    {left !== undefined && of && <div class="timebar" aria-hidden="true"><i class={left <= 5 ? 'low' : ''} style={{ transform: `scaleX(${Math.max(0, Math.min(1, left / of))})` }} /></div>}
  </div>
}

/** Sixty seconds of right or wrong. The clock stops while a mistake is put right. */
function Race({ p, paused, seed, done }: Run) {
  const { t, lang } = useApp(), rand = useMemo(() => rng(seed), []), set = useMemo(() => raceSet(p, rand), [])
  const [at, setAt] = useState(0), [left, setLeft] = useState(60), [score, setScore] = useState(0), [streak, setStreak] = useState(0), [fix, setFix] = useState(false), [x, setX] = useState(0), [out, setOut] = useState(0)
  const marks = useRef<Mark[]>([]), from = useRef<number | null>(null), over = useRef(false), c = set[at % set.length]
  useTick(!paused && !fix && left > 0, (d) => setLeft((v) => Math.max(0, v - d)))
  useEffect(() => { if (left <= 0 && !fix && !over.current) { over.current = true; done(score, marks.current) } }, [left, fix])
  const next = () => { setFix(false); setX(0); setOut(0); setAt((n) => n + 1) }
  const say = (truth: boolean) => {
    if (fix || out || left <= 0 || paused) return
    const ok = truth === c.truth, dir = truth ? 1 : -1
    marks.current.push(markOf(c.q, ok)); feel(ok ? 'yes' : 'no', p.mute)
    if (ok) { setScore((v) => v + 10 * times(streak + 1)); setStreak((v) => v + 1); setOut(dir); setTimeout(next, 130) } else { setStreak(0); setX(0); setFix(true); setTimeout(next, 1500) }
  }
  // The right side of the screen always means "right".
  const Yes = <button key="y" class="say yes" onClick={() => say(true)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500" /></svg>{t('sayYes')}</button>, No = <button key="n" class="say no" onClick={() => say(false)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.500 6.500l11 11M17.500 6.500l-11 11" /></svg>{t('sayNo')}</button>
  return <>
    <Hud score={score} streak={streak} left={left} of={60} />
    <div class="race">
      <div key={at} class={`claim${fix ? ' fix' : ''}${out ? ' gone' : ''}`} style={{ transform: out ? `translateX(${out * 130}%) rotate(${out * 14}deg)` : `translateX(${x}px) rotate(${x / 22}deg)`, '--lean': Math.max(-1, Math.min(1, x / 90)) }}
        onPointerDown={(e) => { if (!fix) { from.current = e.clientX; e.currentTarget.setPointerCapture(e.pointerId) } }} onPointerMove={(e) => { if (from.current !== null) setX(e.clientX - from.current) }}
        onPointerUp={() => { from.current = null; if (Math.abs(x) > 80) say(x > 0); else setX(0) }} onPointerCancel={() => { from.current = null; setX(0) }}>
        <p class="ask">{c.q.q[lang]}</p><p class="said">{c.said[lang]}</p>
        <p class="put" role="status">{fix ? <>{t(c.truth ? 'wasRight' : 'rightIs')}{!c.truth && <b> {c.q.o[0][lang]}</b>}</> : ''}</p>
      </div>
    </div>
    <div class="says" dir="ltr">{No}{Yes}</div>
  </>
}

/** Tap the pieces in their order. */
function Ordering({ p, paused, seed, done }: Run) {
  const { t, lang } = useApp(), rand = useMemo(() => rng(seed), []), set = useMemo(() => orderSet(p, 3, rand), []), secs = (o: Order) => 12 + o.items.length * 5
  const [at, setAt] = useState(0), o = set[at], bag = useMemo(() => mixed(o.items.map((_, i) => i), rand), [at])
  const [n, setN] = useState(0), [left, setLeft] = useState(secs(set[0])), [score, setScore] = useState(0), [streak, setStreak] = useState(0), [slips, setSlips] = useState(0), [bad, setBad] = useState(-1), [end, setEnd] = useState(false), marks = useRef<Mark[]>([])
  const finish = (ok: boolean) => {
    if (end) return
    setEnd(true); marks.current.push(orderMark(o, ok)); feel(ok ? 'win' : 'no', p.mute)
  }
  useTick(!paused && !end, (d) => setLeft((v) => Math.max(0, v - d)))
  useEffect(() => { if (left <= 0) finish(false) }, [left])
  const tap = (i: number) => {
    if (end || paused) return
    if (i !== n) { feel('no', p.mute); setSlips(slips + 1); setStreak(0); setBad(i); setTimeout(() => setBad(-1), 350); setLeft((v) => Math.max(0, v - 3)); return }
    const last = n + 1 === o.items.length
    setN(n + 1); setStreak(streak + 1); setScore(score + 10 * times(streak + 1) + (last ? Math.ceil(left) * 2 + (slips ? 0 : 30) : 0))
    if (last) finish(slips < 2); else feel('yes', p.mute)
  }
  const next = () => { if (at + 1 === set.length) return done(score, marks.current); setAt(at + 1); setN(0); setSlips(0); setEnd(false); setLeft(secs(set[at + 1])) }
  const shown = end ? o.items.length : n
  return <>
    <Hud score={score} streak={streak} left={left} of={secs(o)}><span class="hint">{t('ofN', { n: at + 1, m: set.length })}</span></Hud>
    <h2 class="gt">{o.title[lang]}</h2><p class="hint">{t(end ? (n === o.items.length ? 'orderDone' : 'orderLate') : 'orderHow')}</p>
    <ol class="laid">{o.items.map((x, i) => <li key={i} class={i < shown ? (i < n ? 'in' : 'late') : ''}><i>{num(i + 1, lang)}</i><span>{i < shown ? x[lang] : ''}</span></li>)}</ol>
    {end ? <button class="go" onClick={next}>{t(at + 1 === set.length ? 'seeScore' : 'nextOne')}</button> : <div class="pieces">{bag.filter((i) => i >= n).map((i) => <button key={i} class={bad === i ? 'bad' : ''} onClick={() => tap(i)}>{o.items[i][lang]}</button>)}</div>}
  </>
}
const orderMark = (o: Order, ok: boolean): Mark => ({ id: o.id, ok, why: o.why, ref: o.ref, stop: o.stop, lesson: o.lesson, q: { ar: `رتّب: ${o.title.ar}`, en: `In order: ${o.title.en}` }, a: { ar: o.items.map((x) => x.ar).join('، ثم '), en: o.items.map((x) => x.en).join(', then ') } })
const catchMark = (c: Catch, ok: boolean): Mark => ({ id: c.id, ok, ref: c.ref, lesson: c.lesson, q: { ar: `${c.words.slice(0, 3).join(' ')} …`, en: `“${c.en.split(' ').slice(0, 5).join(' ')} …”` }, a: { ar: c.words.join(' '), en: c.en } })

/** Three words fall together. Tap the one that comes next in the hadith. */
function Catching({ p, paused, seed, done }: Run) {
  const { t, lang } = useApp(), rand = useMemo(() => rng(seed), []), set = useMemo(() => catchSet(p, rand), []), still = useMemo(() => matchMedia('(prefers-reduced-motion: reduce)').matches, [])
  const start = (c: Catch, i = 1) => { let k = i; while (k < c.words.length && holy(c.words[k])) k++; return k }
  const [n, setN] = useState(0), c = set[n % set.length], [at, setAt] = useState(start(set[0])), [y, setY] = useState(0), [turn, setTurn] = useState(0), [lives, setLives] = useState(3), [score, setScore] = useState(0), [streak, setStreak] = useState(0), [bad, setBad] = useState(''), [slip, setSlip] = useState(false), [rest, setRest] = useState(false)
  const marks = useRef<Mark[]>([]), whole = at >= c.words.length, row = useMemo(() => (whole ? [] : fall(c, at, rand)), [n, at, turn]), end = useRef(false)
  const lose = (w = '') => {
    if (end.current) return
    feel('no', p.mute); setStreak(0); setSlip(true); setBad(w); const k = lives - 1; setLives(k)
    if (k <= 0) { end.current = true; marks.current.push(catchMark(c, false)); setTimeout(() => done(score, marks.current), 900); return }
    setRest(true); setTimeout(() => { setBad(''); setY(0); setTurn((v) => v + 1); setRest(false) }, 550)
  }
  useTick(!paused && !rest && !whole && lives > 0, (d) => setY((v) => v + d / (fallTime(p.skill, n) / 1000)))
  useEffect(() => { if (y >= 1 && !rest && lives > 0) lose() }, [y])
  const tap = (w: string) => {
    if (rest || paused || whole || lives <= 0) return
    if (w !== c.words[at]) return lose(w)
    feel('yes', p.mute); setScore(score + 10 * times(streak + 1)); setStreak(streak + 1); setY(0); setAt(start(c, at + 1))
  }
  useEffect(() => {
    if (!whole || lives <= 0) return
    marks.current.push(catchMark(c, !slip)); feel('win', p.mute); setScore((v) => v + (slip ? 20 : 50))
    const id = setTimeout(() => { if (n + 1 >= 6) { end.current = true; done(score + (slip ? 20 : 50), marks.current) } else { setN(n + 1); setAt(start(set[(n + 1) % set.length])); setY(0); setSlip(false) } }, 1700)
    return () => clearTimeout(id)
  }, [whole])
  return <>
    <Hud score={score} streak={streak} lives={lives} {...(still ? { left: (1 - y) * 6, of: 6 } : {})}><span class="hint">{t('ofN', { n: Math.min(n + 1, 6), m: 6 })}</span></Hud>
    <p class="built" lang="ar" dir="rtl">{c.words.slice(0, at).join(' ')} {!whole && <i class="hole" />}</p>
    {lang === 'en' && <p class="hint">{c.en}</p>}
    {whole ? <p class="src">{c.ref[lang]}</p> : null}
    <div class="air" dir="rtl"><div class="drop" style={{ top: `${(still ? 0.35 : Math.min(1, y)) * 100}%`, transform: `translateY(-${(still ? 0.35 : Math.min(1, y)) * 100}%)` }}>{lives > 0 && row.map((w) => <button key={w} lang="ar" class={bad === w ? 'bad' : bad && w === c.words[at] ? 'good' : ''} onPointerDown={(e) => { e.preventDefault(); tap(w) }} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && tap(w)}>{w}</button>)}</div></div>
  </>
}

/** Questions with choices. `lives` ends the round after three mistakes. */
function Trivia({ p, paused, seed, done, set, helps, lives: hasLives }: Run & { set: PQ[]; helps?: boolean; lives?: boolean }) {
  const { t, lang } = useApp(), rand = useMemo(() => rng(seed + 5), []), SEC = 20
  const [at, setAt] = useState(0), q = set[at], opts = useMemo(() => shuffleChoices(q, rand), [at])
  const [left, setLeft] = useState(SEC), [score, setScore] = useState(0), [streak, setStreak] = useState(0), [tapped, setTapped] = useState<number | null>(null), [gone, setGone] = useState<number[]>([]), [used, setUsed] = useState<string[]>([]), [lives, setLives] = useState(3)
  const marks = useRef<Mark[]>([]), shown = tapped !== null
  const answer = (i: number) => {
    if (shown || paused) return
    const ok = i >= 0 && opts[i].right; setTapped(i); marks.current.push(markOf(q, ok)); feel(ok ? 'yes' : 'no', p.mute)
    if (ok) { setScore(score + (10 * q.l + Math.floor(left / 2)) * times(streak + 1)); setStreak(streak + 1) } else { setStreak(0); setLives(lives - 1) }
  }
  useTick(!paused && !shown, (d) => setLeft((v) => Math.max(0, v - d)))
  useEffect(() => { if (left <= 0) answer(-1) }, [left])
  const go = () => { if (at + 1 >= set.length || (hasLives && lives <= 0)) return done(score, marks.current); setAt(at + 1); setTapped(null); setGone([]); setLeft(SEC) }
  const help = (k: 'half' | 'time' | 'skip') => {
    if (shown || used.includes(k)) return
    setUsed([...used, k])
    if (k === 'time') setLeft((v) => v + 10); else if (k === 'half') { const w = opts.map((_, i) => i).filter((i) => !opts[i].right); setGone(w.slice(0, opts.length - 2)) } else { if (at + 1 >= set.length) return done(score, marks.current); setAt(at + 1); setGone([]); setLeft(SEC) }
  }
  return <>
    <Hud score={score} streak={streak} left={left} of={SEC} lives={hasLives ? Math.max(0, lives) : undefined}><span class="hint">{t('ofN', { n: at + 1, m: set.length })}</span></Hud>
    <h2 class="gt ask" key={at}>{q.q[lang]}</h2>
    <div class="opts">{opts.map((o, i) => <button key={`${at}-${i}`} class={`pickone${shown && o.right ? ' yes' : ''}${tapped === i && !o.right ? ' no' : ''}`} disabled={gone.includes(i) || (shown && !o.right && tapped !== i)} aria-pressed={tapped === i} onClick={() => answer(i)}>{o[lang]}</button>)}</div>
    {shown ? <><p class="told" role="status">{t(tapped === -1 ? 'timeUp' : opts[tapped!].right ? 'checkYes' : 'rightIs')}{!(tapped! >= 0 && opts[tapped!].right) && <b> {tapped === -1 ? `${t('rightIs')} ` : ''}{q.o[0][lang]}</b>}</p><button class="go" onClick={go}>{t(at + 1 >= set.length || (hasLives && lives <= 0) ? 'seeScore' : 'nextOne')}</button></>
      : helps && <div class="helps">{(['half', 'time', 'skip'] as const).map((k) => <button key={k} class="line" disabled={used.includes(k) || (k === 'half' && opts.length < 4)} onClick={() => help(k)}>{t(`help_${k}` as Key)}</button>)}</div>}
  </>
}

/** A story or a lesson, over the page of the round. */
export function ReadMore({ from, up }: { from: From; up: () => void }) {
  const { t, lang } = useApp(), st = from.stop ? stopById(from.stop) : undefined, l = from.lesson ? LESSONS.find((x) => x.id === from.lesson) : undefined
  if (st) return <Sheet title={st.title[lang]} onClose={up}><p class="read">{st.story[lang]}</p><p class="src">{st.ref[lang]}</p><h3>{t('alsoKnow')}</h3><ul class="points">{st.qs.filter((q) => q.why).map((q) => <li key={q.id}><span>{q.why![lang]}</span><p class="src">{q.ref?.[lang]}</p></li>)}</ul><Draft /></Sheet>
  return l ? <Sheet title={l.title[lang]} onClose={up}><div class="lesson">{l.blocks.map((b, i) => <Part key={i} b={b} />)}<Draft /></div></Sheet> : null
}

interface Result { score: number; marks: Mark[]; best: number; fresh: boolean; stars?: number }
function After({ r, round, again, onward }: { r: Result; round: Round; again: () => void; onward?: () => void }) {
  const { s, t, lang, now, close } = useApp(), right = r.marks.filter((m) => m.ok).length, counted = round.game === 'daily' || round.game === 'stop' || round.game === 'end'
  const [read, goRead, up] = usePage<From>('read'), [copied, setCopied] = useState(false), list = [...r.marks].filter((m, i, xs) => xs.findIndex((y) => y.id === m.id) === i).sort((a, b) => +a.ok - +b.ok), tired = needsBreak(s.play ?? freshPlay(), now.day)
  const share = async () => setCopied((await shareText(`${t('dailyT')} ${t('ofN', { n: right, m: r.marks.length })}\n${r.marks.map((m) => (m.ok ? '🟩' : '🟧')).join('')}\nhttps://khaledsoq.github.io/athar/`)) === 'copied')
  const more = r.best - r.score
  return <Shell title={t('roundOver')} foot={<><button class="quiet" onClick={close}>{t('endPlay')}</button>{round.game === 'daily' ? <button class="go" onClick={share}>{t(copied ? 'copiedIt' : 'shareIt')}</button> : <button class="go" onClick={onward ?? again}>{t(onward ? 'nextStop' : 'oneMore')}</button>}</>}>
    <div class="after">
      {counted ? <><p class="big">{t('ofN', { n: right, m: r.marks.length })}</p>{r.stars !== undefined && <Stars n={r.stars} label={t('starsN', { n: r.stars })} />}<p>{t(round.game === 'daily' ? 'dailyDone' : r.stars ? (round.game === 'end' ? 'endWon' : 'stopWon') : 'stopLost')}</p></>
        : <><p class="big">{num(r.score, lang)}</p><p>{r.fresh ? <b class="new">{t('newBest')}</b> : more > 0 && more <= 60 ? t('nearBest', { n: more }) : t('bestIs', { n: r.best })}</p></>}
      {onward && <button class="line wide" onClick={again}>{t('oneMore')}</button>}
    </div>
    {tired && <aside class="aside"><b>{t('breakT')}</b><p>{t('breakB')}</p><button class="line wide" onClick={() => { update((x) => ({ ...x, play: { ...x.play!, time: { ...x.play!.time!, told: true } } })); close() }}>{t('breakYes')}</button></aside>}
    <section class="review"><h2>{t('knowMore')}</h2><p class="hint">{t('knowMoreB')}</p>
      {list.map((m, i) => <details key={m.id} class={m.ok ? 'ok' : 'missed'} open={i === 0 && !m.ok}><summary><i aria-label={t(m.ok ? 'gotIt' : 'missedIt')} role="img"><svg viewBox="0 0 24 24" aria-hidden="true"><path d={m.ok ? 'M5 12.500l4.500 4.500L19 7.500' : 'M6.500 6.500l11 11M17.500 6.500l-11 11'} /></svg></i><span>{m.q[lang]}</span></summary>
        <p class="ans">{m.a[lang]}</p>{m.why && <p class="read">{m.why[lang]}</p>}{!m.why && m.lesson && <p class="hint">{t('fromLesson', { l: LESSONS.find((x) => x.id === m.lesson)!.title[lang] })}</p>}
        {m.ref && <p class="src">{m.ref[lang]}</p>}{(m.stop || m.lesson) && <button class="line" onClick={() => goRead(m.stop ? { stop: m.stop } : { lesson: m.lesson }, 'still')}>{t('readMore')}</button>}</details>)}
      <Draft />
    </section>
    {read && <ReadMore from={read} up={up} />}
  </Shell>
}

const HOW: Record<GameId, Key> = { race: 'howRace', order: 'howOrder', catch: 'howCatch', trivia: 'howTrivia' }
export function PlayFlow({ round: first }: { round: Round }) {
  const { s, t, lang, now, close } = useApp(), [round, setRound] = useState(first), [ready, setReady] = useState(!!playContent()), [failed, setFailed] = useState(false)
  const named = round.game === 'race' || round.game === 'order' || round.game === 'catch' || round.game === 'trivia', game = named ? (round.game as GameId) : null
  const [phase, setPhase] = useState<'ready' | 'run' | 'end'>(named ? 'ready' : 'run'), [topic, setTopic] = useState<TopicId>((round.game === 'trivia' && round.topic) || 'mix'), [seed, setSeed] = useState(() => Math.floor(Math.random() * 1e9)), [res, setRes] = useState<Result | null>(null)
  const load = () => { setFailed(false); loadPlay().then(() => setReady(true), () => setFailed(true)) }
  useEffect(() => { if (!ready) load() }, [])
  // When a prayer comes in, the game waits.
  const began = useRef(now.window), [called, setCalled] = useState(false)
  useEffect(() => { if (now.window !== began.current) { began.current = now.window; if (now.window !== 'morning' && phase === 'run') setCalled(true) } }, [now.window])
  const clock = useRef(0); useTick(phase === 'run' && !called, (d) => { clock.current += d })
  const p = s.play ?? freshPlay(), title = game ? t(`g_${game}` as Key) : round.game === 'daily' ? t('dailyT') : round.game === 'stop' ? stopById(round.stop)?.title[lang] ?? '' : round.game === 'end' ? t('lastT') : ''
  const set = useMemo<PQ[]>(() => { if (!ready) return []; const r = rng(seed), q = getState().play ?? freshPlay(); return round.game === 'daily' ? dailyOf(now.day) : round.game === 'stop' ? stopSet(round.stop, q, r) : round.game === 'end' ? endSet(round.journey, r) : round.game === 'trivia' ? pick(bank(topic), 10, q, r) : [] }, [ready, seed, topic, round])
  const finish = (score: number, marks: Mark[]) => {
    const old = p.best[game ?? 'race'] ?? 0, right = marks.filter((m) => m.ok).length, stars = round.game === 'stop' ? starsFor(right, marks.length) : round.game === 'end' ? (marks.length < END_N && marks.length < set.length ? 0 : starsFor(right, set.length)) : undefined
    const id = round.game === 'stop' ? round.stop : round.game === 'end' ? `end-${round.journey}` : null, sec = Math.round(clock.current); clock.current = 0
    update((x) => {
      let y = playTime(learnFrom(x.play ?? freshPlay(), marks), now.day, sec)
      if (game && score > old) y = { ...y, best: { ...y.best, [game]: score } }
      if (id && stars) y = { ...y, stars: { ...y.stars, [id]: Math.max(y.stars[id] ?? 0, stars) } }
      if (round.game === 'daily' && y.daily?.day !== now.day) y = { ...y, daily: { day: now.day, marks: marks.map((m) => (m.ok ? 1 : 0)).join('') } }
      return { ...x, play: y }
    })
    setRes({ score, marks, best: Math.max(old, score), fresh: score > old && score > 0, stars }); setPhase('end')
  }
  const again = () => { setSeed(Math.floor(Math.random() * 1e9)); setRes(null); setPhase('run') }
  if (!ready) return <Shell title={title} foot={failed ? <button class="go" onClick={load}>{t('tryLoad')}</button> : undefined}><p class="hint" role="status">{t(failed ? 'loadFailed' : 'loading')}</p></Shell>
  if (phase === 'ready' && game) return <Shell title={title} foot={<button class="go" onClick={() => setPhase('run')}>{t('startPlay')}</button>}>
    <div class="rules"><Glyph of={game} /><p class="read">{t(HOW[game])}</p>{p.best[game] ? <p class="hint">{t('bestIs', { n: p.best[game]! })}</p> : null}</div>
    {game === 'trivia' && <fieldset class="chips"><legend>{t('pickTopic')}</legend>{(['mix', ...playContent()!.journeys.map((j) => j.id), ...playContent()!.topics.map((x) => x.id)] as TopicId[]).map((k) => <button key={k} aria-pressed={topic === k} onClick={() => setTopic(k)}>{k === 'mix' ? t('mixT') : (playContent()!.journeys.find((j) => j.id === k) ?? playContent()!.topics.find((x) => x.id === k))!.title[lang]}</button>)}</fieldset>}
  </Shell>
  if (phase === 'ready' && round.game === 'stop') { const st = stopById(round.stop)!; return <Shell title={title} foot={<button class="go" onClick={() => setPhase('run')}>{t('playStop')}</button>}><div class="rules"><Glyph of={st.id} /><p class="read">{st.story[lang]}</p><p class="src">{st.ref[lang]}</p></div><Draft /></Shell> }
  if (phase === 'end' && res) {
    const j = round.game === 'stop' ? journeyOf(round.stop) : undefined, i = j ? j.stops.findIndex((x) => x.id === (round as { stop: string }).stop) : -1, nx = j && res.stars ? j.stops[i + 1] : undefined
    return <After r={res} round={round} again={again} onward={nx && isOpen(j!, i + 1, p.stars) ? () => { setRound({ game: 'stop', stop: nx.id }); setSeed(seed + 1); setRes(null); setPhase('ready') } : undefined} />
  }
  const run: Run = { p, paused: called, seed, done: finish }
  return <Shell title={title} still>
    <div class="play" key={seed}>{round.game === 'race' ? <Race {...run} /> : round.game === 'order' ? <Ordering {...run} /> : round.game === 'catch' ? <Catching {...run} /> : <Trivia {...run} set={set} helps={round.game === 'trivia'} lives={round.game === 'end'} />}</div>
    {called && <div class="scrim mid"><div class="askbox" role="alertdialog" aria-modal="true" aria-label={t('prayNow', { p: t(`w_${now.window}` as Key) })}><h2>{t('prayNow', { p: t(`w_${now.window}` as Key) })}</h2><p>{t('prayNowB')}</p><div class="two"><button class="line" onClick={() => setCalled(false)}>{t('prayLater')}</button><button class="go" onClick={close}>{t('prayGo')}</button></div></div></div>}
  </Shell>
}
