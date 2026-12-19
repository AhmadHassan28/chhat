import { useEffect, useState } from 'react'
import { useI18n } from '../lib/i18n.js'
import { useData } from '../state/DataContext.jsx'
import { getNational, todayIn } from '../lib/api.js'
import { CITIES } from '../lib/location.js'
import { cityScores, formatPeople, GOOD_THRESHOLD, peopleWithGoodDhulai } from '../lib/national.js'
import Jaali from '../components/Jaali.jsx'
import StoryScroll from '../components/StoryScroll.jsx'
import ExplodedView from '../components/ExplodedView.jsx'
import { useVoice } from '../components/SpeakButton.jsx'
import { reducedMotion, startDupattaGame } from '../components/DupattaGame.jsx'

const METOFFICE =
  'https://www.metoffice.gov.uk/about-us/news-and-media/media-centre/weather-and-climate-news/2025/laundry-and-outfit-planning-among-the-leading-motivations-behind-checking-the-forecast-research-reveals'
const WHY = [
  { key: 'metoffice', icon: '🇬🇧', href: METOFFICE },
  { key: 'indexes', icon: '📈', href: 'https://blog.metservice.com/node/1165' },
  { key: 'first', icon: '🇵🇰' },
]

export default function Landing() {
  const { t } = useI18n()
  const { startDemo } = useData()
  const nat = useNationalBig()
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

      <FunTiles />

      <ExplodedView />

      <BigNumber nat={nat} />

      <StoryScroll big={nat.people > 0 ? nat.big : null} />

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

// "Aur bhi mazay": the small extras, one tap each, so nobody misses them.
function FunTiles() {
  const { t, lang } = useI18n()
  const voice = useVoice(lang)
  const [still] = useState(reducedMotion)
  const tiles = [
    { key: 'khel', emoji: '🌧️', href: '#khel' },
    { key: 'remind', emoji: '📅', href: '#today' },
    voice && { key: 'suno', emoji: '🔊', href: '#today' },
    !still && { key: 'dupatta', emoji: '🧣', onClick: startDupattaGame },
    { key: 'week', emoji: '☀️', href: '#week' },
  ].filter(Boolean)
  const cls =
    'tap flex h-full flex-col items-start gap-1.5 rounded-2xl bg-paper px-3 py-3 text-left shadow-[0_0_0_1px_rgb(20_25_56/0.07),0_8px_18px_-14px_rgb(20_25_56/0.5)] transition-transform active:scale-[0.97]'
  const body = ({ key, emoji }) => (
    <>
      <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-xl bg-dhoop-soft text-lg">{emoji}</span>
      <span className="min-w-0 w-full">
        <span className="block text-sm leading-tight font-extrabold">{t(`more.${key}`)}</span>
        <span className="block text-xs font-semibold text-ink-soft">{t(`more.${key}.sub`)}</span>
      </span>
    </>
  )
  return (
    <section aria-labelledby="more-head" className="pt-2">
      <h2 id="more-head" className="mb-2 text-sm font-extrabold text-neel">{t('more.title')}</h2>
      <ul className="grid grid-cols-2 gap-2 [&>li:last-child:nth-child(odd)]:col-span-2">
        {tiles.map((x) => (
          <li key={x.key}>
            {x.href ? (
              <a href={x.href} className={cls}>{body(x)}</a>
            ) : (
              <button type="button" onClick={x.onClick} className={`${cls} w-full`}>{body(x)}</button>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}

// Live big number (§9.3). Shares the 60-min 'national' cache with the
// Pakistan page, so landing → today stays within 3 network calls.
function useNationalBig() {
  const { lang } = useI18n()
  const [data, setData] = useState(null)
  useEffect(() => {
    let alive = true
    getNational(CITIES).then((r) => alive && setData(r))
    return () => {
      alive = false
    }
  }, [])
  const scores = data ? cityScores(data.items, todayIn('Asia/Karachi')) : []
  const people = peopleWithGoodDhulai(scores, GOOD_THRESHOLD)
  return { data, scores, people, big: formatPeople(people, lang), isDemo: Boolean(data?.isDemo) }
}

function BigNumber({ nat: { data, scores, people, big, isDemo } }) {
  const { t } = useI18n()
  const nat = data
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
          <span className="opacity-80">{isDemo ? t('pk.demo') : t('landing.big.more')}</span>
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
