import { useI18n } from '../lib/i18n.js'

const ITEMS = [
  { route: 'today', key: 'nav.today', icon: SunIcon },
  { route: 'week', key: 'nav.week', icon: CalendarIcon },
  { route: 'pakistan', key: 'nav.pakistan', icon: PinIcon },
  { route: 'science', key: 'nav.science', icon: FlaskIcon },
]

export default function BottomNav({ route }) {
  const { t } = useI18n()
  return (
    <nav
      aria-label={t('nav.label')}
      className="fixed inset-x-0 bottom-0 z-20 border-t border-navy/10 bg-cream/95 pb-[env(safe-area-inset-bottom)] backdrop-blur"
    >
      <ul className="mx-auto grid max-w-md grid-cols-4">
        {ITEMS.map(({ route: r, key, icon: Icon }) => {
          const active = route === r
          return (
            <li key={r}>
              <a
                href={`#${r}`}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-[56px] flex-col items-center justify-center gap-0.5 text-xs font-bold transition ${
                  active ? 'text-navy' : 'text-navy-soft'
                }`}
              >
                <span className={`rounded-full px-4 py-1 transition ${active ? 'bg-sun/40' : ''}`}>
                  <Icon />
                </span>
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
