import { useEffect, useState } from 'preact/hooks'
import { type Key } from '../lib/i18n'
import { doneIn, freshPlay, GAMES, isOpen, loadPlay, playContent, type Journey } from '../lib/play'
import { update } from '../lib/store'
import { useApp } from '../ui/ctx'
import { Glyph, Stars } from '../ui/Marks'
import { usePage } from '../ui/page'
import { Draft, Sheet } from '../ui/Shell'
import { Chevron } from './tabs'

const W = 340, x = (i: number) => W / 2 + Math.sin(i * 1.25 + 0.6) * 92
/** The road of a journey, from its first stop at the top to the last challenge at the bottom. */
function Road({ j, pick, last }: { j: Journey; pick: (id: string) => void; last: () => void }) {
  const { s, t, lang } = useApp(), stars = s.play?.stars ?? {}, n = j.stops.length
  // English names take two lines, so its stops stand further apart.
  const STEP = lang === 'ar' ? 118 : 158, y = (i: number) => 62 + i * STEP, H = y(n) + (lang === 'ar' ? 112 : 142), done = doneIn(j, stars), all = done === n
  const road = (to: number) => Array.from({ length: to }, (_, i) => `${i ? '' : `M${x(0)} ${y(0)}`}C${x(i)} ${y(i) + STEP * 0.55} ${x(i + 1)} ${y(i + 1) - STEP * 0.55} ${x(i + 1)} ${y(i + 1)}`).join('')
  const lit = j.stops.findIndex((_, i) => !stars[j.stops[i].id]), here = lit < 0 ? n : lit
  const at = (i: number) => ({ left: `${(x(i) / W) * 100}%`, top: `${(y(i) / H) * 100}%` })
  return (
    <div class="road" style={{ aspectRatio: `${W} / ${H}` }}>
      <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
        {Array.from({ length: Math.ceil(H / 150) }, (_, i) => <path key={i} class={`d${(i % 3) + 1}`} d={`M0 ${i * 150 + 70}Q${W * (i % 2 ? 0.3 : 0.7)} ${i * 150 + (i % 2 ? 10 : 24)} ${W} ${i * 150 + 84}V${H}H0Z`} />)}
        <path class="way" d={road(n)} />{here > 0 && <path class="way walked" d={road(here)} />}
      </svg>
      {j.stops.map((st, i) => { const open = isOpen(j, i, stars), k = stars[st.id] ?? 0; return (
        <button key={st.id} class={`stop${k ? ' won' : open ? ' now' : ' shut'}`} style={at(i)} onClick={() => pick(st.id)} aria-haspopup="dialog"><span class="medal"><Glyph of={st.id} /></span><b>{st.title[lang]}</b>{k > 0 && <Stars n={k} label={t('starsN', { n: k })} />}</button>) })}
      <button class={`stop end${stars[`end-${j.id}`] ? ' won' : all ? ' now' : ' shut'}`} style={at(n)} disabled={!all} onClick={last}><span class="medal"><Glyph of="trivia" /></span><b>{t('lastT')}</b>{stars[`end-${j.id}`] > 0 && <Stars n={stars[`end-${j.id}`]} label={t('starsN', { n: stars[`end-${j.id}`] })} />}</button>
    </div>
  )
}

function JourneyPage({ j, back }: { j: Journey; back: () => void }) {
  const { s, t, lang, open } = useApp(), [sel, go, up] = usePage<string>('stop'), stars = s.play?.stars ?? {}, i = j.stops.findIndex((x) => x.id === sel), st = j.stops[i]
  return <main class="garden"><button class="line back" onClick={back}>{t('back')}</button><h1>{j.title[lang]}</h1><p class="hint">{j.sub[lang]}</p>
    <Road j={j} pick={(id) => go(id, 'still')} last={() => open({ kind: 'play', game: 'end', journey: j.id })} />
    {doneIn(j, stars) < j.stops.length ? <p class="hint">{t('lastHow')}</p> : null}
    {st && <Sheet title={st.title[lang]} onClose={up}><p class="read">{st.story[lang]}</p><p class="src">{st.ref[lang]}</p>
      {isOpen(j, i, stars) ? <button class="go wide" onClick={() => open({ kind: 'play', game: 'stop', stop: st.id }, 'stop')}>{t(stars[st.id] ? 'playAgain' : 'playStop')}</button> : <p class="hint shut-note">{t('stopShut', { s: j.stops[i - 1].title[lang] })}</p>}<Draft /></Sheet>}
    <Draft />
  </main>
}

export function PlayTab() {
  const { s, t, lang, now, open } = useApp(), [ready, setReady] = useState(!!playContent()), [failed, setFailed] = useState(false), [jid, goJ, upJ] = usePage<string>('journey')
  const load = () => { setFailed(false); loadPlay().then(() => setReady(true), () => setFailed(true)) }
  useEffect(() => { if (!ready) load() }, [])
  if (!ready) return <main class="garden"><h1>{t('play')}</h1><p class="hint" role="status">{t(failed ? 'loadFailed' : 'loading')}</p>{failed && <button class="go wide" onClick={load}>{t('tryLoad')}</button>}</main>
  const js = playContent()!.journeys, cur = js.find((j) => j.id === jid), p = s.play ?? freshPlay(), today = p.daily?.day === now.day ? p.daily.marks : null, right = today ? [...today].filter((c) => c === '1').length : 0
  if (cur) return <JourneyPage key={cur.id} j={cur} back={upJ} />
  return (
    <main class="garden playtab">
      <h1>{t('play')}</h1><p class="hint">{t('playB')}</p>
      <button class={`daily${today ? ' did' : ''}`} onClick={() => open({ kind: 'play', game: 'daily' })} disabled={!!today}><span><b>{t('dailyT')}</b><small>{today ? t('dailyWas', { n: right, m: today.length }) : t('dailyB')}</small>{today && <span class="dots" aria-hidden="true">{[...today].map((c, i) => <i key={i} class={c === '1' ? 'on' : ''} />)}</span>}</span>{!today && <em>{t('startPlay')}</em>}</button>
      <ul class="tiles">{GAMES.map((g) => <li key={g}><button class={`tile t-${g}`} onClick={() => open({ kind: 'play', game: g })}><Glyph of={g} /><b>{t(`g_${g}` as Key)}</b><small>{g === 'who' && p.known?.length ? `${t('metN', { n: p.known.length, m: playContent()!.people.length })}. ` : ''}{p.best[g] ? t('bestIs', { n: p.best[g]! }) : t(`s_${g}` as Key)}</small></button></li>)}</ul>
      <section class="with"><h2>{t('journeysT')}</h2>{js.map((j) => { const n = doneIn(j, p.stars); return <button key={j.id} class="row jrow" onClick={() => goJ(j.id)}><span class="medal"><Glyph of={j.id} /></span><span class="jt"><b>{j.title[lang]}</b><small>{j.sub[lang]}</small></span><span class="tail">{n > 0 && t('ofN', { n, m: j.stops.length })}<Chevron /></span></button> })}</section>
      <section class="with"><label class="row"><span>{t('soundOn')}</span><input type="checkbox" checked={!p.mute} onChange={() => update((x) => ({ ...x, play: { ...(x.play ?? freshPlay()), mute: !p.mute } }))} /></label></section>
      <p class="src">{t('playNote')}</p>
      {p.time?.day === now.day && p.time.sec >= 60 && <p class="src">{t('playedN', { n: Math.round(p.time.sec / 60) })}</p>}
      <Draft />
    </main>
  )
}
