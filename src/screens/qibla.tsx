import { useEffect, useMemo, useRef, useState } from 'preact/hooks'
import { num, type Key } from '../lib/i18n'
import { isApp, watchHeading } from '../lib/native'
import { declination, FACING, kmToKaaba, NEAR_KM, pointOf, qiblaFrom, turnTo } from '../lib/qibla'
import { money } from '../lib/zakat'
import { useApp } from '../ui/ctx'
import { Draft, Shell } from '../ui/Shell'

// Browsers want a tap before they share the compass. The installed app reads it directly.
const ASKS = !isApp && typeof DeviceOrientationEvent !== 'undefined' && 'requestPermission' in DeviceOrientationEvent
/** The dial turns so that its north stays on the real north. The mark on its edge is the qibla. */
export function Qibla() {
  const { t, lang, city } = useApp()
  const target = useMemo(() => qiblaFrom(city), [city]), shift = useMemo(() => declination(city, new Date()), [city]), km = kmToKaaba(city)
  const [see, setSee] = useState<{ angle: number; flat: boolean; accuracy: number } | null>(null), [none, setNone] = useState(false), [on, setOn] = useState(!ASKS)
  const smooth = useRef<number | null>(null)
  useEffect(() => {
    if (!on) return
    const stop = watchHeading((h) => {
      if (!h) { setNone(true); return }
      setNone(false); const real = h.heading + shift
      // Ease toward the new reading along the shorter way, so the dial neither shakes nor spins round at north.
      smooth.current = smooth.current === null ? real : smooth.current + turnTo(smooth.current, real) * 0.25
      setSee({ angle: smooth.current, flat: h.tilt < 50, accuracy: h.accuracy })
    })
    const wait = setTimeout(() => { if (smooth.current === null) setNone(true) }, 4000)
    return () => { clearTimeout(wait); stop() }
  }, [on, shift])
  const live = see && !none, turn = live ? turnTo(see.angle, target) : 0, facing = !!live && see.flat && Math.abs(turn) <= FACING
  useEffect(() => { if (facing) navigator.vibrate?.(40) }, [facing])
  const says = !on ? '' : none ? '' : !live ? t('qWait') : !see.flat ? t('qFlat') : facing ? t('qFacing') : t(turn > 0 ? 'qRight' : 'qLeft')
  const deg = Math.round(target) % 360, letters = lang === 'ar' ? ['ش', 'ق', 'ج', 'غ'] : ['N', 'E', 'S', 'W']
  return (
    <Shell title={t('qibla')}>
      <div class="qibla">
        <svg viewBox="0 0 300 300" class={`dial${facing ? ' on' : ''}${live && !see.flat ? ' lost' : ''}`} role="img" aria-label={t('qFrom', { c: city.name[lang], d: deg, p: t(`dir_${pointOf(target)}` as Key), k: money(Math.round(km), lang) })}>
          <circle cx="150" cy="150" r="126" class="ring" />
          <g class="turning" transform={`rotate(${live ? -see.angle : 0} 150 150)`}>
            {Array.from({ length: 36 }, (_, i) => <path key={i} class="tick" d={`M150 ${i % 9 ? 34 : 30}V40`} transform={`rotate(${i * 10} 150 150)`} />)}
            {letters.map((l, i) => { const a = (i * Math.PI) / 2, x = 150 + 92 * Math.sin(a), y = 150 - 92 * Math.cos(a); return <text key={l} x={x} y={y} class={i ? '' : 'north'} transform={`rotate(${live ? see.angle : 0} ${x} ${y})`}>{l}</text> })}
            <g transform={`rotate(${target} 150 150)`}><path d="M150 138V52" class="line-to" /><rect x="137" y="26" width="26" height="28" rx="2" class="kaaba" /><path d="M137 34h26v4h-26z" class="band" /></g>
          </g>
          <circle cx="150" cy="150" r="6" class="top" />{live && <path d="M150 2l11 18h-22z" class="top" />}
        </svg>
        <div role="status"><h2>{says}</h2></div>
        {!on && <button class="go" onClick={() => setOn(true)}>{t('qStart')}</button>}
        {none && <p>{t('qNone')}</p>}
        {live && see.flat && !facing && <p class="hint">{num(Math.abs(Math.round(turn)), lang)}°</p>}
        {km < NEAR_KM ? <p class="aside">{t('qNear')}</p> : live && (see.accuracy === 0 || see.accuracy === 1) && <p class="aside">{t('qCal')}</p>}
        <p>{t('qFrom', { c: city.name[lang], d: deg, p: t(`dir_${pointOf(target)}` as Key), k: money(Math.round(km), lang) })}</p>
        <p class="hint">{t('qNote')}</p>
        <Draft />
      </div>
    </Shell>
  )
}
