import Clothesline from './Clothesline.jsx'
import PersonaSwitch from './PersonaSwitch.jsx'
import { useI18n } from '../lib/i18n.js'

export default function Header() {
  const { t, lang, toggleLang } = useI18n()
  return (
    <header className="relative pt-[env(safe-area-inset-top)]">
      <Clothesline className="absolute inset-x-0 top-0 h-[96px] w-full" />
      <div className="relative mx-auto flex max-w-md items-center justify-between gap-3 px-4 pt-[86px] pb-1">
        <a
          href="#landing"
          aria-label="Chhat — home"
          className="tap -ml-1 flex items-center px-1 font-script text-[2.1rem] leading-none text-neel transition-transform duration-[var(--dur-ui)] ease-[var(--ease-spring)] active:scale-95"
        >
          {t('app.name')}
          <span className="ml-1 mt-2 size-2.5 rounded-full bg-dhoop" aria-hidden="true" />
        </a>
        <div className="flex items-center gap-2">
          <PersonaSwitch />
          <button
            type="button"
            onClick={toggleLang}
            aria-label={t('lang.toggleLabel')}
            className="tap flex items-center gap-1 rounded-full bg-paper/90 p-1 text-sm font-bold shadow-[var(--shadow-card)] ring-1 ring-ink/10"
          >
            {['ur', 'en'].map((l) => (
              <span
                key={l}
                className={`rounded-full px-3 py-1.5 transition-colors duration-[var(--dur-ui)] ease-[var(--ease-out)] ${
                  lang === l ? 'bg-ink text-paper' : 'text-ink-soft'
                }`}
              >
                {l === 'ur' ? 'Urdu' : 'Eng'}
              </span>
            ))}
          </button>
        </div>
      </div>
    </header>
  )
}
