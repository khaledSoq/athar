import { clock as fmt } from '../lib/i18n'
import { PRAYERS } from '../lib/time'
import { useApp } from './ctx'

/** The day as a sky: the sun or moon sits where it really is between sunrise, sunset and Fajr. */
export function Sky() {
  const { s, now, clock, t, lang, city, open } = useApp()
  const { times, window: w } = now
  const day = clock >= times.sunrise && clock < times.maghrib
  const [from, to] = day ? [+times.sunrise, +times.maghrib] : clock >= times.maghrib || clock < times.fajr || w === 'isha' ? [+times.maghrib, +times.maghrib + 12 * 36e5] : [+times.fajr - 9 * 36e5, +times.sunrise]
  const p = Math.max(0.03, Math.min(0.97, (+clock - from) / (to - from)))
  const x = lang === 'ar' ? 372 - p * 344 : 28 + p * 344, y = 168 - Math.sin(Math.PI * p) * 116
  const next = now.next.prayer
  return (
    <header class={`sky sky-${w}`}>
      <svg viewBox="0 0 400 190" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        {!day && [[52, 40], [118, 70], [168, 28], [231, 62], [296, 34], [344, 82], [84, 104], [262, 100]].map(([a, b], i) => <circle key={i} cx={a} cy={b} r={i % 3 ? 1 : 1.6} class="star" />)}
        <path d="M28 168A172 116 0 0 1 372 168" class="arc" />
        {day ? <circle cx={x} cy={y} r="13" class="sun" /> : <path transform={`translate(${x} ${y})`} d="M4 -12A12.5 12.5 0 1 0 4 12A10 10 0 0 1 4 -12Z" class="moon" />}
        <path d="M0 176Q70 150 150 168T300 160T400 170V190H0Z" class="dune-far" />
        <path d="M0 184Q90 168 190 180T400 176V190H0Z" class="dune" />
      </svg>
      <p class="place">{city.name[lang]}</p>
      {s.ready && <button class="to-qibla" onClick={() => open({ kind: 'qibla' })}><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M15.500 8.500l-2 5l-5 2l2-5z" /></svg>{t('qibla')}</button>}
      <ol class="times">
        {PRAYERS.map((q) => (
          <li key={q} class={q === next ? 'next' : now.times[q] <= clock && now.day ? 'past' : ''} aria-current={q === next ? 'time' : undefined}>
            <span>{t(q)}</span><b>{fmt(q === 'fajr' && next === 'fajr' ? now.next.at : times[q], city.tz, lang).replace(/\s?(am|pm|ص|م)$/i, '')}</b>
          </li>
        ))}
      </ol>
    </header>
  )
}
