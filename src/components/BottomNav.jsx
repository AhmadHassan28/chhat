import { useI18n } from '../lib/i18n.js'

const ITEMS = [
  { route: 'today', key: 'nav.today', icon: SunIcon },
  { route: 'week', key: 'nav.week', icon: CalendarIcon },
  { route: 'pakistan', key: 'nav.pakistan', icon: PinIcon },
  { route: 'science', key: 'nav.science', icon: FlaskIcon },
]

export default function BottomNav({ route }) {
  const { t } = useI18n()
  const activeIndex = ITEMS.findIndex((i) => i.route === route)
  return (
    <nav
      aria-label={t('nav.label')}
      className="fixed inset-x-0 bottom-0 z-20 px-3 pb-[max(env(safe-area-inset-bottom),10px)]"
    >
      <ul className="relative mx-auto grid max-w-md grid-cols-4 rounded-[26px] bg-ink p-1.5 shadow-[0_12px_30px_-10px_rgb(20_25_56/0.55)]">
        {/* sliding sun pill behind the active tab */}
        <span
          aria-hidden="true"
          className="absolute inset-y-1.5 left-1.5 w-[calc((100%-12px)/4)] rounded-[20px] bg-dhoop transition-[transform,opacity] duration-[380ms] ease-[var(--ease-spring)]"
          style={{
            transform: `translateX(${Math.max(activeIndex, 0) * 100}%)`,
            opacity: activeIndex < 0 ? 0 : 1,
          }}
        />
        {ITEMS.map(({ route: r, key, icon: Icon }) => {
          const active = route === r
          return (
            <li key={r} className="relative">
              <a
                href={`#${r}`}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-[54px] flex-col items-center justify-center gap-0.5 text-[0.72rem] font-bold transition-colors duration-[var(--dur-ui)] ease-[var(--ease-out)] active:scale-95 ${
                  active ? 'text-ink' : 'text-paper/75 hover:text-paper'
                }`}
              >
                <Icon />
                {t(key)}
              </a>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

const svgProps = {
  width: 22, height: 22, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
  strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
}
function SunIcon() {
  return (
    <svg {...svgProps}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>
  )
}
function CalendarIcon() {
  return (
    <svg {...svgProps}>
      <rect x="3" y="5" width="18" height="16" rx="3" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </svg>
  )
}
function PinIcon() {
  return (
    <svg {...svgProps}>
      <path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" />
      <circle cx="12" cy="9.5" r="2.5" />
    </svg>
  )
}
function FlaskIcon() {
  return (
    <svg {...svgProps}>
      <path d="M9 3h6M10 3v6L4.5 18.5A2 2 0 0 0 6.2 21.5h11.6a2 2 0 0 0 1.7-3L14 9V3" />
      <path d="M7.5 15h9" />
    </svg>
  )
}
