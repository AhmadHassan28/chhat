import Clothesline from './Clothesline.jsx'
import PersonaSwitch from './PersonaSwitch.jsx'
import { useI18n } from '../lib/i18n.js'

export default function Header() {
  const { t, toggleLang } = useI18n()
  return (
    <header className="relative pt-[env(safe-area-inset-top)]">
      <Clothesline className="absolute inset-x-0 top-0 h-[86px] w-full opacity-90" />
      <div className="relative mx-auto flex max-w-md items-end justify-between gap-3 px-4 pt-[74px] pb-2">
        <a href="#landing" className="tap flex items-center text-3xl font-black tracking-tight text-navy">
          {t('app.name')}
          <span className="ml-1 text-sun" aria-hidden="true">●</span>
        </a>
        <div className="flex items-center gap-2">
          <PersonaSwitch />
          <button
            type="button"
            onClick={toggleLang}
            aria-label={t('lang.toggleLabel')}
            className="tap rounded-full bg-white/80 px-4 text-sm font-bold text-navy shadow-sm transition hover:bg-white"
          >
            {t('lang.toggle')}
          </button>
        </div>
      </div>
    </header>
  )
}
