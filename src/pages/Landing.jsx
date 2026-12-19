import { useI18n } from '../lib/i18n.js'
import { useData } from '../state/DataContext.jsx'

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
          <p className="text-xs font-extrabold tracking-[0.18em] text-neel uppercase">{t('landing.kicker')}</p>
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
    </>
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
