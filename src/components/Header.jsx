import Clothesline from './Clothesline.jsx'
import PersonaSwitch from './PersonaSwitch.jsx'
import { useI18n } from '../lib/i18n.js'
import { readPref, writePref } from '../lib/prefs.js'
import { reducedMotion, startDupattaGame } from './DupattaGame.jsx'
import { useEffect, useState } from 'react'

export default function Header() {
  const { t, lang, toggleLang } = useI18n()
  return (
    <header className="relative pt-[env(safe-area-inset-top)]">
      {/* on wide screens the line stays phone-sized instead of zooming in */}
      <div className="absolute inset-x-0 top-0 mx-auto h-[96px] max-w-[520px]">
        <Clothesline className="absolute inset-0 h-full w-full" />
        <DupattaTrigger />
      </div>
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
  const [nudge, setNudge] = useState(false)
  useEffect(() => {
    const off = () => {
      setFresh(false)
      setNudge(false)
    }
    window.addEventListener('chhat:dupatta', off)
    return () => window.removeEventListener('chhat:dupatta', off)
  }, [])
  // once per device: a gentle hint that the dupatta can be tapped
  useEffect(() => {
    if (still || !fresh || readPref('dupatta.nudged', false)) return
    const a = setTimeout(() => {
      setNudge(true)
      writePref('dupatta.nudged', true)
    }, 2500)
    const b = setTimeout(() => setNudge(false), 8000)
    return () => {
      clearTimeout(a)
      clearTimeout(b)
    }
  }, [still, fresh])
  if (still) return null
  const play = () => {
    setFresh(false)
    setNudge(false)
    startDupattaGame()
  }
  return (
    <>
    {nudge && (
      <button
        type="button"
        onClick={play}
        className="toast nudge absolute top-[30px] right-[44%] z-20 min-h-11 max-w-[52%] rounded-2xl bg-ink px-3 py-2 text-left text-[0.8rem] leading-tight font-extrabold text-paper shadow-xl"
      >
        {t('dupatta.nudge')}
      </button>
    )}
    <button
      type="button"
      aria-label={t('dupatta.label')}
      onClick={play}
      className="dupatta-hit absolute top-0 left-[57%] z-10 h-[78px] w-[14%] min-w-11 rounded-2xl focus-visible:outline-4"
    >
      {fresh && <span className={`hint-dot absolute top-[46px] right-0 rounded-full bg-neel ring-2 ring-paper ${nudge ? 'size-4' : 'size-3'}`} aria-hidden="true" />}
    </button>
    </>
  )
}
