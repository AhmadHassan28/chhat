import { useI18n } from '../lib/i18n.js'
import {
  D_GOOD, FABRICS, FABRIC_ORDER, FOG_FACTOR, NIGHT_FACTOR, RAIN_PROB_LIMIT, VERY_HUMID_FACTOR, VERY_HUMID_RH,
} from '../lib/drying.js'
import tests from '../data/rooftop-tests.json'
import { useFeedback } from '../state/FeedbackContext.jsx'
import { MIN_FOR_ACCURACY } from '../lib/feedback.js'

// Science page (CLAUDE.md §9b). Every number shown here is imported from
// drying.js, so the page can never drift from the engine.
const SOURCES = [
  { key: 'metservice', href: 'https://blog.metservice.com/node/1165' },
  { key: 'fao', href: 'https://www.fao.org/4/x0490e/x0490e00.htm' },
  { key: 'openmeteo', href: 'https://open-meteo.com/' },
  {
    key: 'metoffice',
    href: 'https://www.metoffice.gov.uk/about-us/news-and-media/media-centre/weather-and-climate-news/2025/laundry-and-outfit-planning-among-the-leading-motivations-behind-checking-the-forecast-research-reveals',
  },
]

export default function Science() {
  const { t } = useI18n()
  const rules = [
    ['☀️', t('sci.rule.et0')],
    ['🏜️', t('sci.rule.vpd')],
    ['🍃', t('sci.rule.wind')],
    ['🌙', t('sci.rule.night', { f: NIGHT_FACTOR })],
    ['💧', t('sci.rule.humid', { rh: VERY_HUMID_RH, f: VERY_HUMID_FACTOR })],
    ['🌫️', t('sci.rule.fog', { f: FOG_FACTOR })],
    ['🌧️', t('sci.rule.rain', { p: RAIN_PROB_LIMIT })],
  ]
  return (
    <>
      <h1 className="pt-2 text-[2rem] leading-tight font-extrabold tracking-tight">{t('page.science.title')}</h1>
      <p className="-mt-1 text-[1.05rem] leading-relaxed text-ink-soft">{t('sci.intro')}</p>

      <div className="stagger space-y-4">
        {/* The one bold moment: the formula on neel */}
        <section className="rounded-[28px] bg-neel p-5 text-paper shadow-[0_18px_40px_-20px_rgb(14_26_107/0.7)]">
          <h2 className="text-sm font-bold opacity-80">{t('sci.formula.title')}</h2>
          <p className="mt-1 text-[1.6rem] leading-tight font-extrabold tracking-tight">
            {t('sci.formula')}
          </p>
          <p className="mt-3 text-sm leading-relaxed opacity-85">{t('sci.formula.body')}</p>
        </section>

        <Fold title={t('sci.rules.title')} teaser={rules.map(([icon]) => icon).join(' ')}>
          <ul className="space-y-2.5">
            {rules.map(([icon, text]) => (
              <li key={icon} className="flex gap-3 text-sm leading-relaxed">
                <span aria-hidden="true" className="w-6 shrink-0 text-center text-lg leading-6">{icon}</span>
                <span>{text}</span>
              </li>
            ))}
          </ul>
        </Fold>

        <Fold title={t('sci.score.title')} teaser="0 – 10">
          <p className="text-sm leading-relaxed">{t('sci.score.body', { g: D_GOOD })}</p>
        </Fold>

        <Fold title={t('sci.fabric.title')} teaser={FABRIC_ORDER.map((f) => `${t(`fabric.${f}`)} ${FABRICS[f].toFixed(2)}`).join(' · ')}>
          <p className="text-sm leading-relaxed text-ink-soft">{t('sci.fabric.body')}</p>
          <table className="mt-3 w-full text-left text-sm">
            <thead className="text-xs text-ink-soft">
              <tr>
                <th className="pb-1 font-bold">{t('sci.fabric.col.fabric')}</th>
                <th className="pb-1 text-right font-bold">{t('sci.fabric.col.need')}</th>
                <th className="pb-1 text-right font-bold">{t('sci.fabric.col.time')}</th>
              </tr>
            </thead>
            <tbody>
              {FABRIC_ORDER.map((f) => (
                <tr key={f} className="border-t border-ink/8">
                  <td className="py-2 pr-2">
                    <span className="font-bold">{t(`fabric.${f}`)}</span>
                  </td>
                  <td className="py-2 text-right font-bold tabular-nums">{FABRICS[f].toFixed(2)} mm</td>
                  <td className="py-2 pl-2 text-right whitespace-nowrap">{t(`sci.fabric.t.${f}`)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Fold>

        <Fold title={t('sci.time.title')} quiet>
          <p className="text-sm leading-relaxed text-ink-soft">{t('sci.time.body')}</p>
        </Fold>

        <RooftopTests />

        <MyAccuracy />

        <section className="rounded-[28px] bg-dhoop-soft p-5" aria-labelledby="honest-head">
          <h2 id="honest-head" className="text-lg font-extrabold">{t('sci.honest.title')}</h2>
          <ul className="mt-2 space-y-2 text-sm leading-relaxed">
            {[1, 2, 3].map((n) => (
              <li key={n} className="flex gap-2">
                <span aria-hidden="true" className="font-extrabold text-neel">·</span>
                {t(`sci.honest.${n}`)}
              </li>
            ))}
          </ul>
        </section>

        <section className="card" aria-labelledby="src-head">
          <h2 id="src-head" className="text-lg font-extrabold">{t('sci.sources.title')}</h2>
          <ul className="mt-2 space-y-2">
            {SOURCES.map((s) => (
              <li key={s.key}>
                <a
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="tap flex items-center justify-between gap-3 rounded-2xl bg-neel-soft px-4 py-2.5 text-sm font-bold text-neel-deep"
                >
                  <span>{t(`sci.src.${s.key}`)}</span>
                  <span aria-hidden="true">↗</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  )
}

// "Hum ne khud test kiya" — rows come from src/data/rooftop-tests.json.
// Honesty: until a row has a real measured "actual" time, this is shown as a
// test *plan* (app estimates only, no "actual" column). Once any actual is
// filled in, it switches to the results table on its own.
function RooftopTests() {
  const { t } = useI18n()
  const rows = tests.rows ?? []
  const done = rows.some((r) => r.actual)
  const k = done ? 'sci.tests' : 'sci.plan'
  const cell = (v) => (v ? v : '—')
  const fabric = (f) => (f ? t(`fabric.${f}`, {}) : '')
  const cols = done ? ['date', 'city', 'fabric', 'app', 'actual'] : ['date', 'city', 'fabric', 'app']
  return (
    <section className="card !px-3" aria-labelledby="tests-head" data-state={done ? 'results' : 'plan'}>
      <h2 id="tests-head" className="px-2 text-lg font-extrabold">{t(`${k}.title`)}</h2>
      <p className="mt-1 px-2 text-sm leading-relaxed text-ink-soft">{t(`${k}.body`)}</p>
      <table className="mt-3 w-full table-fixed text-left text-xs">
        <thead className="text-ink-soft">
          <tr>
            {cols.map((c) => (
              <th key={c} className="px-1.5 pb-1 font-bold first:pl-2">{t(c === 'app' && !done ? 'sci.plan.col.app' : `sci.tests.col.${c}`)}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-t border-ink/8 align-top">
              <td className="px-1.5 py-2 pl-2 tabular-nums">{cell(r.date)}</td>
              <td className="truncate px-1.5 py-2">{cell(r.city)}</td>
              <td className="px-1.5 py-2">{cell(fabric(r.fabric))}</td>
              <td className="px-1.5 py-2 font-bold">{cell(r.estimate)}</td>
              {done && <td className="px-1.5 py-2 font-bold text-neel">{cell(r.actual)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
      {!done && <p className="mt-2 px-2 text-xs leading-relaxed text-ink-soft">{t('sci.plan.how')}</p>}
    </section>
  )
}

// "Tumhari chhat par accuracy" — from this phone's feedback answers only.
function MyAccuracy() {
  const { t } = useI18n()
  const { accuracy: acc, multipliers, attempts, clear } = useFeedback()
  const learned = FABRIC_ORDER.filter((f) => multipliers[f] !== undefined)
  const pctOf = (m) => Math.round(Math.abs(m - 1) * 100)
  return (
    <section className={acc.ready ? 'card' : 'card-quiet'} aria-labelledby="acc-head">
      <h2 id="acc-head" className="font-extrabold">{t('sci.acc.title')}</h2>
      {acc.ready ? (
        <p className="mt-1 flex items-baseline gap-3">
          <span className="text-[2.6rem] leading-none font-extrabold tracking-tight text-neel tabular-nums">{acc.pct}%</span>
          <span className="text-sm font-bold text-ink-soft">{t('sci.acc.count', { total: acc.total, correct: acc.correct })}</span>
        </p>
      ) : (
        <p className="mt-1 text-sm leading-relaxed text-ink-soft">
          {t('sci.acc.empty')}
          {acc.total > 0 && <> {t('fb.accSoon', { n: MIN_FOR_ACCURACY - acc.total })}</>}
        </p>
      )}
      {learned.length > 0 && (
        <>
          <p className="mt-3 text-sm font-bold">{t('sci.acc.learned')}</p>
          <ul className="mt-1 text-sm">
            {learned.map((f) => {
              const m = multipliers[f]
              const key = m > 1.001 ? 'slower' : m < 0.999 ? 'faster' : 'same'
              return (
                <li key={f} className="flex justify-between border-t border-ink/8 py-1.5">
                  <span>{t(`fabric.${f}`)}</span>
                  <span className="font-bold">{t(`sci.acc.${key}`, { pct: pctOf(m) })}</span>
                </li>
              )
            })}
          </ul>
        </>
      )}
      {attempts.length > 0 && (
        <button type="button" onClick={clear} className="tap mt-2 min-h-11 text-sm font-bold text-mirch-ink underline underline-offset-2">
          {t('sci.acc.clear')}
        </button>
      )}
    </section>
  )
}

// A section that opens on tap: the title (and a one-line teaser) stays
// visible, the detail waits. Native <details>, so it works without JS too.
function Fold({ title, teaser, quiet = false, children }) {
  return (
    <details className={`fold group ${quiet ? 'card-quiet' : 'card'}`}>
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
        <div className="min-w-0">
          <h2 className="text-lg leading-tight font-extrabold">{title}</h2>
          {teaser && <p className="mt-0.5 truncate text-sm font-semibold text-ink-soft">{teaser}</p>}
        </div>
        <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-neel-soft text-neel transition-transform duration-[var(--dur-ui)] group-open:rotate-180">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6" /></svg>
        </span>
      </summary>
      <div className="fold-body mt-3">{children}</div>
    </details>
  )
}
