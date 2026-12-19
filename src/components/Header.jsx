import Clothesline from './Clothesline.jsx'
import PersonaSwitch from './PersonaSwitch.jsx'
import { useI18n } from '../lib/i18n.js'
import { readPref } from '../lib/prefs.js'
import { reducedMotion, startDupattaGame } from './DupattaGame.jsx'
import { useState } from 'react'

export default function Header() {
  const { t, lang, toggleLang } = useI18n()
  return (
    <header className="relative pt-[env(safe-area-inset-top)]">
      <Clothesline className="absolute inset-x-0 top-0 h-[96px] w-full" />
      <DupattaTrigger />
      <div className="relative mx-auto flex max-w-md items-center justify-between gap-3 px-4 pt-[86px] pb-1">
        <a
          href="#landing"
          aria-label="Chhat — home"
          className="tap -ml-1 flex items-center px-1 font-script text-[1.85rem] leading-none text-neel transition-transform duration-[var(--dur-ui)] ease-[var(--ease-spring)] active:scale-95"
        >
          {t('app.name')}
          <span className="ml-1 mt-2 size-2.5 shrink-0 rounded-full bg-dhoop" aria-hidden="true" />
        </a>
        <div className="flex items-center gap-2">
          <PersonaSwitch />
          <button
            type="button"
            onClick={toggleLang}
            aria-label={t('lang.toggleLabel')}
            className="tap grid place-items-center rounded-full bg-ink px-3 text-sm font-extrabold text-paper shadow-[var(--shadow-card)] transition-transform active:scale-95"
          >
            {lang === 'ur' ? 'EN' : 'UR'}
          </button>
        </div>
      </div>
    </header>
  )
}

// The header dupatta is a secret button: tap it and the wind takes it.
// A small dot invites the first tap; gone once the game has been played.
function DupattaTrigger() {
  const { t } = useI18n()
  const [still] = useState(reducedMotion)
  const [fresh, setFresh] = useState(() => !readPref('dupatta.played', false))
  if (still) return null
  return (
    <button
      type="button"
      aria-label={t('dupatta.label')}
      onClick={() => {
        setFresh(false)
        startDupattaGame()
      }}
      className="dupatta-hit absolute top-0 left-[57%] z-10 h-[78px] w-[14%] min-w-11 rounded-2xl focus-visible:outline-4"
    >
      {fresh && <span className="hint-dot absolute top-[46px] right-0 size-3 rounded-full bg-neel ring-2 ring-paper" aria-hidden="true" />}
    </button>
  )
}
