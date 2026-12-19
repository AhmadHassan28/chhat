import { useEffect, useState } from 'react'
import { useI18n } from '../lib/i18n.js'
import { useData } from '../state/DataContext.jsx'
import { getNational, todayIn } from '../lib/api.js'
import { CITIES } from '../lib/location.js'
import { cityScores, formatPeople, GOOD_THRESHOLD, peopleWithGoodDhulai } from '../lib/national.js'
import Jaali from '../components/Jaali.jsx'

const METOFFICE =
  'https://www.metoffice.gov.uk/about-us/news-and-media/media-centre/weather-and-climate-news/2025/laundry-and-outfit-planning-among-the-leading-motivations-behind-checking-the-forecast-research-reveals'
const WHY = [
  { key: 'metoffice', icon: '🇬🇧', href: METOFFICE },
  { key: 'indexes', icon: '📈', href: 'https://blog.metservice.com/node/1165' },
  { key: 'first', icon: '🇵🇰' },
]

const FEATURES = [
  { n: 'f1', icon: ScoreIcon, tile: 'bg-neel text-paper' },
  { n: 'f2', icon: ClockIcon, tile: 'bg-dhoop text-ink' },
  { n: 'f3', icon: WindowIcon, tile: 'bg-blush text-mirch-ink' },
]

export default function Landing() {
  const { t } = useI18n()
  const { startDemo } = useData()
  return (
    <>
      <section className="relative pt-3">
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs font-extrabold text-neel">{t('landing.kicker')}</p>
          <Sticker label={t('landing.sticker')} />
        </div>
        <h1 className="mt-1 max-w-[15ch] text-[2.9rem] leading-[0.98] font-extrabold tracking-[-0.035em]">
          {t('landing.h1a')} <span className="marker">{t('landing.h1b')}</span>
        </h1>
        <p className="mt-4 max-w-[34ch] text-[1.05rem] leading-relaxed text-ink-soft">{t('app.subTagline')}</p>
      </section>

      <BigNumber />

      <div className="flex flex-col gap-3 pt-1 min-[380px]:flex-row">
        <a href="#today" className="btn btn-primary flex-1">
          {t('page.landing.cta')}
          <span aria-hidden="true">→</span>
        </a>
        <a href="#today" onClick={startDemo} className="btn btn-ghost flex-1">
          {t('page.landing.demo')}
        </a>
      </div>
      <p className="text-center text-xs font-semibold text-ink-soft">{t('landing.free')}</p>

      <ul className="stagger grid gap-3 pt-2">
        {FEATURES.map(({ n, icon: Icon, tile }) => (
          <li key={n} className="card flex items-start gap-4">
            <span className={`grid size-12 shrink-0 place-items-center rounded-2xl ${tile}`}>
              <Icon />
            </span>
            <div>
              <h2 className="text-lg leading-snug font-extrabold">{t(`landing.${n}.title`)}</h2>
              <p className="mt-0.5 text-sm leading-relaxed text-ink-soft">{t(`landing.${n}.body`)}</p>
            </div>
          </li>
        ))}
      </ul>

      <section className="card-quiet" aria-labelledby="why-head">
        <h2 id="why-head" className="text-lg font-extrabold">{t('landing.why.title')}</h2>
        <ul className="mt-2 space-y-3">
          {WHY.map(({ key, icon, href }) => (
            <li key={key} className="flex gap-3 text-sm leading-relaxed">
              <span aria-hidden="true" className="w-6 shrink-0 text-center text-lg leading-6">{icon}</span>
              <span>
                {t(`landing.why.${key}`)}
                {href && (
                  <>
                    {' '}
                    <a href={href} target="_blank" rel="noopener noreferrer" className="font-bold whitespace-nowrap text-neel underline underline-offset-2">
                      {t('landing.why.source')} ↗
                    </a>
                  </>
                )}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-[28px] bg-dhoop-soft p-5">
        <p className="text-[1.7rem] leading-[1.08] font-extrabold tracking-[-0.02em]">🌾 {t('landing.potential')}</p>
        <p className="mt-2 text-sm leading-relaxed text-ink-soft">{t('landing.potential.body')}</p>
      </section>

      <a href="#science" className="tap flex items-center justify-between rounded-2xl px-1 text-base font-extrabold text-neel">
        {t('landing.how')}
        <span aria-hidden="true">→</span>
      </a>
    </>
  )
}

// Live big number (§9.3). Shares the 60-min 'national' cache with the
// Pakistan page, so landing → today stays within 3 network calls.
function BigNumber() {
  const { t, lang } = useI18n()
  const [nat, setNat] = useState(null)
  useEffect(() => {
    let alive = true
    getNational(CITIES).then((r) => alive && setNat(r))
    return () => {
      alive = false
    }
  }, [])
  const scores = nat ? cityScores(nat.items, todayIn('Asia/Karachi')) : []
  const people = peopleWithGoodDhulai(scores, GOOD_THRESHOLD)
  const big = formatPeople(people, lang)
  return (
    <a
      href="#pakistan"
      className="block overflow-hidden rounded-[28px] bg-neel text-paper shadow-[0_18px_40px_-20px_rgb(14_26_107/0.7)]"
      aria-live="polite"
    >
      <div className="p-5">
        {!nat || scores.length === 0 ? (
          <p className="text-lg font-bold opacity-80" aria-busy="true">{t('landing.big.loading')}</p>
        ) : people > 0 ? (
          <p className="text-lg leading-snug font-bold">
            {t('pk.big.aaj')}{' '}
            <span className="block py-1 text-[3.2rem] leading-none font-extrabold tracking-tight text-dhoop">
              {big.value} {big.unit}
            </span>
            {t('pk.big.post')}
          </p>
        ) : (
          <p className="text-xl leading-snug font-extrabold">{t('pk.big.none')}</p>
        )}
        <p className="mt-3 flex items-center justify-between gap-2 text-sm font-bold">
          <span className="opacity-80">{nat?.isDemo ? t('pk.demo') : t('landing.big.more')}</span>
          <span aria-hidden="true" className="text-dhoop">→</span>
        </p>
      </div>
      <Jaali />
    </a>
  )
}

// Rotating starburst sticker (Yay-style), sits top-right of the hero.
function Sticker({ label }) {
  const points = Array.from({ length: 24 }, (_, i) => {
    const r = i % 2 ? 40 : 48
    const a = (i / 24) * Math.PI * 2
    return `${50 + r * Math.cos(a)},${50 + r * Math.sin(a)}`
  }).join(' ')
  return (
    <div className="pointer-events-none relative size-[84px] shrink-0 rotate-12" aria-hidden="true">
      <svg viewBox="0 0 100 100" className="sticker-spin absolute inset-0 drop-shadow-[0_3px_0_rgb(20_25_56/0.9)]">
        <polygon points={points} fill="#FFB81C" stroke="#141938" strokeWidth="2.5" strokeLinejoin="round" />
      </svg>
      <span className="absolute inset-0 grid place-items-center px-4 text-center text-[0.62rem] leading-tight font-extrabold uppercase">
        {label}
      </span>
    </div>
  )
}

const ip = {
  width: 24, height: 24, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
  strokeWidth: 2.2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
}
function ScoreIcon() {
  return (
    <svg {...ip}>
      <path d="M4 16a8 8 0 1 1 16 0" />
      <path d="M12 16l4-5" />
    </svg>
  )
}
function ClockIcon() {
  return (
    <svg {...ip}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </svg>
  )
}
function WindowIcon() {
  return (
    <svg {...ip}>
      <rect x="4" y="3.5" width="16" height="17" rx="2" />
      <path d="M12 3.5v17M4 12h16" />
    </svg>
  )
}
