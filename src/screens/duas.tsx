import { useState } from 'preact/hooks'
import { DUAS, duasIn, findDuas, HADITH_DUAS, isQuran, linked, MANNERS, QURAN_DUAS, refOf, SECTIONS, titleOf, UJIB, type Dua, type QuranDua, type Section } from '../lib/duas'
import { num, tr, type Key } from '../lib/i18n'
import { once, update } from '../lib/store'
import { useApp } from '../ui/ctx'
import { Draft } from '../ui/Shell'
import { Chevron, List } from './tabs'

const QuranText = ({ d }: { d: QuranDua }) => <p class="quran dua-q" lang="ar" dir="rtl">{d.ayat.map((a) => <span key={a.n}>{a.text} {a.whole && <span class="ayah-n" aria-hidden="true">{num(a.n, 'ar')}</span>} </span>)}</p>

function Body({ d }: { d: Dua }) {
  const { t, lang, s } = useApp()
  const on = !!s.saved?.includes(d.id), q = isQuran(d)
  return (
    <div class="entry">
      {q ? <QuranText d={d} /> : <p class="dhikr-ar" lang="ar" dir="rtl">{d.ar}</p>}
      {lang === 'en' && <p class="read">{d.en}</p>}
      {q ? <p class="hint">{d.who[lang]}</p> : d.cue && <p class="hint">{d.cue[lang]}</p>}
      {q && lang === 'ar' && <details class="tafsir"><summary>{t('tafsirOf')}</summary>{d.tafsir.map((x, i) => <p key={i} class="read">{x}</p>)}<p class="src">{t('srcAr')}</p></details>}
      {!q && d.reward && <><h3>{t('saidOfIt')}</h3><p class="read">{d.reward[lang]}</p></>}
      <p class="src">{refOf(d)[lang]}{!q && d.grade && `. ${d.grade[lang]}`}{lang === 'en' && (q ? '. Saheeh International' : `. ${t('ourWords')}.`)}</p>
      <button class={`line save${on ? ' on' : ''}`} aria-pressed={on} onClick={() => update((x) => ({ ...x, saved: on ? x.saved!.filter((y) => y !== d.id) : once(x.saved, d.id) }))}>{t(on ? 'unsaveDua' : 'saveDua')}</button>
    </div>
  )
}
const Duas_ = ({ of }: { of: Dua[] }) => {
  const { lang } = useApp()
  return <>{of.map((d) => <details key={d.id} class="dh"><summary><span><b lang="ar" dir="rtl" class={isQuran(d) ? 'quran' : ''}>{titleOf(d)}</b><small>{refOf(d)[lang]}</small></span><Chevron /></summary><Body d={d} /></details>)}</>
}

type Page = Section | 'mine' | 'manners' | null
/** Duas by need, from the Quran and the authentic Sunnah. For asking, so there is no counter. */
export function Duas() {
  const { t, lang, s } = useApp()
  const [page, setPage] = useState<Page>(null), [q, setQ] = useState('')
  const go = (p: Page) => { setPage(p); scrollTo(0, 0) }
  const Back = () => <button class="line back" onClick={() => go(null)}>{t('allDuas')}</button>
  if (page === 'manners') return (
    <main class="garden"><Back />
      <h1>{t('manners')}</h1>
      <QuranText d={UJIB} />{lang === 'en' && <p class="read">{UJIB.en}</p>}<p class="src">{refOf(UJIB)[lang]}</p>
      {(['how', 'when'] as const).map((part) => <section key={part} class="with"><h2>{t(part === 'how' ? 'mannersHow' : 'mannersWhen')}</h2>
        {MANNERS.filter((m) => m.part === part).map((m) => <div key={m.id} class="manner"><h3>{m.title[lang]}</h3><p class="dhikr-ar" lang="ar" dir="rtl">{m.ar}</p>{lang === 'en' && <p class="read">{m.en}</p>}<p class="src">{m.ref[lang]}{m.grade && `. ${m.grade[lang]}`}</p></div>)}
      </section>)}
      <Draft />
    </main>
  )
  if (page) {
    const mine = page === 'mine', list = mine ? (s.saved ?? []).map((id) => DUAS.find((d) => d.id === id)).filter((d) => !!d) : duasIn(page)
    const fromQ = list.filter(isQuran), fromH = list.filter((d) => !isQuran(d)), more = mine ? [] : linked(page)
    return (
      <main class="garden"><Back />
        <h1>{t(mine ? 'myDuas' : (`d_${page}` as Key))}</h1>
        {mine && <p class="hint">{t(list.length ? 'myDuasB' : 'myDuasEmpty')}</p>}
        {fromQ.length > 0 && <section class="with"><h2>{t('fromQuran')}</h2><Duas_ of={fromQ} /></section>}
        {fromH.length > 0 && <section class="with"><h2>{t('fromSunnah')}</h2><Duas_ of={fromH} /></section>}
        {more.length > 0 && <section class="with"><h2>{t('fromAdhkar')}</h2><List of={more} /></section>}
        <p class="src">{t('gradeNote')}</p>
        <Draft />
      </main>
    )
  }
  const hits = findDuas(q, (x) => [tr('ar')(`d_${x}` as Key), tr('en')(`d_${x}` as Key)])
  const Row = ({ p, name, n }: { p: Page; name: string; n: number }) => <button class="row" onClick={() => go(p)}><span>{name}</span><span class="tail">{num(n, lang)}<Chevron /></span></button>
  return (
    <main class="garden">
      <h1>{t('duas')}</h1><p class="hint">{t('duasIntro', { q: QURAN_DUAS.length, h: HADITH_DUAS.length })}</p>
      <input class="find" type="search" value={q} dir="auto" placeholder={t('findDua')} aria-label={t('findDua')} onInput={(e) => setQ(e.currentTarget.value)} />
      {q.trim() ? <section class="with"><p class="hint" role="status">{hits.length ? t('found', { n: hits.length }) : t('noHit')}</p><Duas_ of={hits} /></section> : <>
        <section class="with"><Row p="mine" name={t('myDuas')} n={s.saved?.length ?? 0} /><button class="row" onClick={() => go('manners')}><span>{t('manners')}</span><Chevron /></button></section>
        <section class="with"><h2>{t('byNeed')}</h2>{SECTIONS.map((x) => <Row key={x} p={x} name={t(`d_${x}` as Key)} n={duasIn(x).length + linked(x).length} />)}</section></>}
      <p class="src">{t('gradeNote')}</p>
      <Draft />
    </main>
  )
}
