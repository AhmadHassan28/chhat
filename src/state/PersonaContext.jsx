// Selected persona, saved in localStorage. `say(key, opts)` returns the
// persona's line in the current language for a given date.
import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import { DEFAULT_PERSONA, PERSONA_IDS, personaLine } from '../lib/personas.js'
import { readPref, writePref } from '../lib/prefs.js'
import { useI18n } from '../lib/i18n.js'

const PersonaContext = createContext(null)

export function PersonaProvider({ children }) {
  const { lang } = useI18n()
  const [persona, setPersonaState] = useState(() => {
    const saved = readPref('persona')
    return PERSONA_IDS.includes(saved) ? saved : DEFAULT_PERSONA
  })
  const setPersona = useCallback((p) => {
    if (!PERSONA_IDS.includes(p)) return
    setPersonaState(p)
    writePref('persona', p)
  }, [])
  const value = useMemo(
    () => ({
      persona,
      setPersona,
      say: (key, { date, vars } = {}) => personaLine(key, { persona, lang, date, vars }),
    }),
    [persona, setPersona, lang],
  )
  return <PersonaContext.Provider value={value}>{children}</PersonaContext.Provider>
}

export function usePersona() {
  const ctx = useContext(PersonaContext)
  if (!ctx) throw new Error('usePersona must be used inside <PersonaProvider>')
  return ctx
}
