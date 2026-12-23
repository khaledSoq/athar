import { useEffect, useState } from 'preact/hooks'
import { dhikrById } from '../lib/content'
import { num, type Key } from '../lib/i18n'
import { ayahById, choices, courseOf, COURSES, findLessons, FOUNDATIONS, LESSONS, PILLARS, type Block, type Course, type Item, type Lesson } from '../lib/lessons'
import { once, update } from '../lib/store'
import { amount, KARATS, money, SAA_KG, zakat, type Grams, type Karat } from '../lib/zakat'
import { useApp } from '../ui/ctx'
import { Draft } from '../ui/Shell'
import { Chevron, Garden, List } from './tabs'

const ayahRange = (from: number, to: number) => (to > from ? `${from}–${to}` : `${from}`)
function Ayah({ id }: { id: string }) {
  const { t, lang } = useApp(), a = ayahById(id)
  return (
    <div class="block">
      <p class="quran dua-q" lang="ar" dir="rtl">{a.ayat.map((x) => <span key={x.n}>{x.text} {x.whole && <span class="ayah-n" aria-hidden="true">{num(x.n, 'ar')}</span>} </span>)}</p>
      {lang === 'en' && <p class="read">{a.en}</p>}
      <p class="src">{lang === 'ar' ? `سورة ${a.name.ar} ${num(ayahRange(a.from, a.to), 'ar')}` : `${a.name.en} ${a.surah}:${ayahRange(a.from, a.to)}. Saheeh International`}</p>
      {lang === 'ar' && <details class="tafsir"><summary>{t('tafsirOf')}</summary>{a.tafsir.map((x, i) => <p key={i} class="read">{x}</p>)}<p class="src">{t('srcAr')}</p></details>}
    </div>
  )
}
const Say = ({ x }: { x: Item }) => (x.say ? <List of={x.say.map(dhikrById)} /> : null)
function Part({ b }: { b: Block }) {
  const { t, lang } = useApp()
  const Ref = () => (b.ref ? <p class="src">{b.ref[lang]}{b.grade && `. ${b.grade[lang]}`}</p> : null)
  switch (b.k) {
    case 'head': return <h2>{b[lang]}</h2>
    case 'ayah': return <Ayah id={b.id} />
    case 'matn': return <blockquote class="block matn"><p lang="ar" dir="rtl">{b.ar}</p>{lang === 'en' && <p class="read">{b.en}</p>}<cite class="src">{t('matnRef', { p: b.p })}</cite></blockquote>
    case 'hadith': case 'quote': return <div class="block"><p class={b.k === 'quote' ? 'read' : 'dhikr-ar'} lang="ar" dir="rtl">{b.ar}</p>{lang === 'en' && <p class="read">{b.en}</p>}<Ref /></div>
    case 'text': return <div class="block"><p class="read">{b[lang]}</p><Ref /></div>
    case 'diff': case 'teacher': return <aside class={`block aside ${b.k}`}><b>{t(b.k === 'diff' ? 'noteT' : 'teacherT')}</b><p>{b[lang]}</p><Ref /></aside>
    case 'list': return <div class="block"><ul class="points">{b.items.map((x, i) => <li key={i}><span>{x[lang]}</span><Say x={x} /></li>)}</ul><Ref /></div>
    case 'steps': return <div class="block"><ol class="points">{b.items.map((x, i) => <li key={i}><i aria-hidden="true">{num(i + 1, lang)}</i><div><span>{x[lang]}</span><Say x={x} /></div></li>)}</ol><Ref /></div>
    case 'table': return <div class="block"><table><thead><tr>{b.cols.map((c, i) => <th key={i} scope="col">{c[lang]}</th>)}</tr></thead><tbody>{b.rows.map((r, i) => <tr key={i}>{r.map((c, j) => j ? <td key={j}>{c[lang]}</td> : <th key={j} scope="row">{c[lang]}</th>)}</tr>)}</tbody></table><Ref /></div>
  }
}
/** Recall questions. A wrong tap points back to the lesson. Nothing is scored or stored. */
function Check({ l }: { l: Lesson }) {
  const { t, lang } = useApp(), [tapped, setTapped] = useState<Record<number, number[]>>({})
  return <section class="with check"><h2>{t('checkT')}</h2><p class="hint">{t('checkB')}</p>
    {l.quiz.map((q, i) => { const xs = choices(l, i), on = tapped[i] ?? [], done = on.some((n) => xs[n].right); return (
      <fieldset key={i}><legend>{q.q[lang]}</legend>
        {xs.map((o, n) => <button key={n} class={`pickone${on.includes(n) ? (o.right ? ' yes' : ' no') : ''}`} disabled={done && !o.right} aria-pressed={on.includes(n)} onClick={() => setTapped({ ...tapped, [i]: once(on, n) })}>{o[lang]}</button>)}
        <p class="hint" role="status">{done ? t('checkYes') : on.length ? t('checkNo') : ''}</p>
      </fieldset>) })}
  </section>
}

type Page = { course: string } | { lesson: string } | 'garden' | 'zakat' | null
export function LearnTab() {
  const { s, t, lang } = useApp()
  const [page, setPage] = useState<Page>(() => history.state?.learn ?? null), [q, setQ] = useState('')
  const read = s.lessons ?? []
  // The phone's back button goes up one page inside this tab.
  useEffect(() => { const f = () => { setPage(history.state?.learn ?? null); scrollTo(0, 0) }; addEventListener('popstate', f); return () => removeEventListener('popstate', f) }, [])
  const go = (p: Page, replace = false) => { history[replace ? 'replaceState' : 'pushState']({ learn: p }, ''); setPage(p); scrollTo(0, 0) }
  const Back = ({ to }: { to: string }) => <button class="line back" onClick={() => history.back()}>{to}</button>
  const LessonRow = ({ l, sub }: { l: Lesson; sub?: string }) => <button class="row" onClick={() => go({ lesson: l.id })}><span>{l.title[lang]}{sub && <small>{sub}</small>}</span><span class="tail">{read.includes(l.id) && t('lessonRead')}<Chevron /></span></button>
  const CourseRow = ({ c }: { c: Course }) => <button class="row two-line" onClick={() => go({ course: c.id })}><span><b>{c.title[lang]}</b><small>{c.sub[lang]}</small></span><span class="tail">{num(c.lessons.length, lang)}<Chevron /></span></button>
  if (page === 'garden') return <Garden back={<Back to={t('back')} />} />
  if (page === 'zakat') return <Zakat back={<Back to={t('back')} />} />
  if (page && 'course' in page) {
    const c = COURSES.find((x) => x.id === page.course)!
    return <main class="garden"><Back to={t('back')} /><h1>{c.title[lang]}</h1><p class="hint">{c.sub[lang]}</p>
      <section class="with">{c.lessons.map((l) => <LessonRow key={l.id} l={l} />)}{c.id === 'zakah' && <button class="row" onClick={() => go('zakat')}><b>{t('zakatT')}</b><Chevron /></button>}</section>
      <Draft /></main>
  }
  if (page) {
    const l = LESSONS.find((x) => x.id === page.lesson)!, c = courseOf(l.id), next = c.lessons[c.lessons.indexOf(l) + 1], on = read.includes(l.id)
    return <main class="garden lesson" key={l.id}><Back to={t('back')} /><p class="hint">{c.title[lang]}</p><h1>{l.title[lang]}</h1>
      <Draft />
      {l.blocks.map((b, i) => <Part key={i} b={b} />)}
      {l.go && <button class="go" onClick={() => go('zakat')}>{t('zakatOpen')}</button>}
      {l.quiz.length > 0 && <Check l={l} />}
      <div class="ends"><button class={`line save${on ? ' on' : ''}`} aria-pressed={on} onClick={() => update((x) => ({ ...x, lessons: on ? read.filter((y) => y !== l.id) : once(x.lessons, l.id) }))}>{t(on ? 'unread' : 'markRead')}</button>
        {next && <button class="go" onClick={() => go({ lesson: next.id }, true)}>{t('nextLesson')}: {next.title[lang]}</button>}</div>
    </main>
  }
  const hits = findLessons(q), planted = Object.keys(s.trees).length
  return (
    <main class="garden">
      <h1>{t('learnT')}</h1><p class="hint">{t('learnB')}</p>
      <input class="find" type="search" value={q} dir="auto" placeholder={t('findLesson')} aria-label={t('findLesson')} onInput={(e) => setQ(e.currentTarget.value)} />
      {q.trim() ? <section class="with"><p class="hint" role="status">{hits.length ? t('found', { n: hits.length }) : t('noHit')}</p>{hits.map((l) => <LessonRow key={l.id} l={l} sub={courseOf(l.id).title[lang]} />)}</section> : <>
        <section class="with"><button class="row two-line" onClick={() => go('garden')}><span><b>{t('garden')}</b><small>{t('gardenRow')}</small></span><span class="tail">{planted > 0 && num(planted, lang)}<Chevron /></span></button></section>
        <section class="with"><h2>{t('foundations')}</h2>{FOUNDATIONS.map((c) => <CourseRow key={c.id} c={c} />)}</section>
        <section class="with"><h2>{t('pillars')}</h2>{PILLARS.map((c) => <CourseRow key={c.id} c={c} />)}<button class="row two-line" onClick={() => go('zakat')}><span><b>{t('zakatT')}</b><small>{t('zakatRow')}</small></span><Chevron /></button></section></>}
      <p class="src">{t('lessonsSrc')}</p>
      <Draft />
    </main>
  )
}

const FIELDS = ['cash', 'goods', 'owedToMe', 'debts'] as const
type Field = 'goldPrice' | 'silverPrice' | (typeof FIELDS)[number] | 'silver' | 'people' | `g${Karat}` | `w${Karat}`
/** Typed amounts live only in this screen. They are never saved and never sent. */
function Zakat({ back }: { back: preact.ComponentChildren }) {
  const { t, lang } = useApp()
  const [v, setV] = useState<Partial<Record<Field, string>>>({}), [countWorn, setWorn] = useState(false), [lessDebts, setLess] = useState(true), [year, setYear] = useState(false)
  const n = (k: Field) => amount(v[k] ?? ''), of = (k: Field) => n(k) ?? 0
  const grams = (x: 'g' | 'w'): Grams => Object.fromEntries(KARATS.map((k) => [k, of(`${x}${k}`)]))
  const bad = (Object.keys(v) as Field[]).some((k) => k !== 'people' && n(k) === null)
  const r = zakat({ goldPrice: of('goldPrice'), silverPrice: of('silverPrice'), cash: of('cash'), goods: of('goods'), owedToMe: of('owedToMe'), silver: of('silver'), gold: grams('g'), worn: grams('w'), debts: of('debts'), countWorn, lessDebts })
  const m = (x: number) => money(x, lang), people = Math.floor(of('people'))
  // A plain function, not a component, so the field keeps its focus while typing.
  const field = (k: Field, label: string, hint?: string) => <label class="field" key={k}><span>{label}</span>{hint && <small>{hint}</small>}<input inputMode="decimal" autoComplete="off" value={v[k] ?? ''} placeholder={num(0, lang)} aria-invalid={n(k) === null} onInput={(e) => setV({ ...v, [k]: e.currentTarget.value })} /></label>
  const switch_ = (label: string, note: string, on: boolean, set: (x: boolean) => void) => <label class="row two-line"><span><b>{label}</b><small>{note}</small></span><input type="checkbox" checked={on} onChange={() => set(!on)} /></label>
  const karats = (x: 'g' | 'w') => <div class="grid4">{KARATS.map((k) => field(`${x}${k}`, t('karat', { k })))}</div>
  return (
    <main class="garden zakat">{back}
      <h1>{t('zakatT')}</h1><p class="hint">{t('zakatB')}</p><Draft />
      <section class="with"><h2>{t('zPrices')}</h2><p class="hint">{t('zPricesB')}</p><div class="two">{field('goldPrice', t('zGoldPrice'))}{field('silverPrice', t('zSilverPrice'))}</div></section>
      <section class="with"><h2>{t('zMoney')}</h2>{FIELDS.slice(0, 3).map((k) => field(k, t(`z_${k}` as Key), t(`z_${k}B` as Key)))}</section>
      <section class="with"><h2>{t('zGold')}</h2><p class="hint">{t('zGoldB')}</p>{karats('g')}
        {switch_(t('zWorn'), t('zWornB'), countWorn, setWorn)}{countWorn && karats('w')}
        {field('silver', t('zSilver'))}</section>
      <section class="with"><h2>{t('zDebts')}</h2>{field('debts', t('z_debts'), t('z_debtsB'))}{switch_(t('zLess'), t('zLessB'), lessDebts, setLess)}</section>
      <section class="with">{switch_(t('zYear'), t('zYearB'), year, setYear)}</section>
      <section class="sheet" aria-live="polite"><h2>{t('zResult')}</h2>
        {bad ? <p>{t('zBad')}</p> : r.total === 0 && !r.gold && !of('silver') ? <p class="hint">{t('zEmpty')}</p> : !r.ready ? <p>{t('zNeed')}</p> : <>
          <dl>
            {of('cash') + of('goods') + of('owedToMe') > 0 && <><dt>{t('zMoney')}</dt><dd>{m(of('cash') + of('goods') + of('owedToMe'))}</dd></>}
            {r.gold > 0 && <><dt>{t('zPure', { g: m(r.gold) })}</dt><dd>{m(r.goldValue)}</dd></>}
            {r.silverValue > 0 && <><dt>{t('zSilverV')}</dt><dd>{m(r.silverValue)}</dd></>}
            {lessDebts && of('debts') > 0 && <><dt>{t('zMinus')}</dt><dd>− {m(of('debts'))}</dd></>}
            <dt>{t('zNet')}</dt><dd>{m(r.net)}</dd>
            <dt>{t(r.by === 'gold' ? 'zNisabG' : r.by === 'silver' ? 'zNisabS' : 'zNisabP')}</dt><dd>{m(r.nisab)}</dd>
          </dl>
          {!r.due ? <p><b>{t('zNo')}</b> {t('zNoB')}</p> : <><p class="sum">{m(r.net)} × {num('2.5', lang).replace('.', lang === 'ar' ? '٫' : '.')}{lang === 'ar' ? '٪' : '%'}</p><p class="due">{m(r.zakat)}</p><p>{t(year ? 'zDue' : 'zWait')}</p></>}
        </>}
      </section>
      <section class="with"><h2>{t('zFitr')}</h2>{field('people', t('zPeople'), t('zPeopleB'))}{people > 0 && <p class="read" role="status">{t('zFitrR', { n: people, kg: m(people * SAA_KG) })}</p>}</section>
      <aside class="block aside"><b>{t('noteT')}</b><p>{t('zOut')}</p></aside>
      <p><a class="link" href="https://zakaty.zatca.gov.sa/" target="_blank" rel="noopener noreferrer">{t('zOfficial')}</a></p>
      <p class="src">{t('zSrc')}</p>
    </main>
  )
}
