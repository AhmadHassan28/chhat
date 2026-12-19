// i18n: Roman Urdu ("ur") is the default; English ("en") is a toggle.
// Every user-facing string goes through t(key). Missing keys fall back to
// Roman Urdu, then to the key itself, so the UI never shows a blank.
import { createContext, createElement, useCallback, useContext, useMemo, useState } from 'react'
import { readPref, writePref } from './prefs.js'

export const STRINGS = {
  ur: {
    'app.name': 'Chhat',
    'app.tagline': 'Mausam nahi, ghar ke faisle.',
    'app.subTagline':
      'Kapray kab daalo, kab utaaro, razai kab dhoop mein rakho, smog mein khidki kab kholo — har subah, tumhare shehar ke liye.',
    'nav.today': 'Aaj',
    'nav.week': 'Hafta',
    'nav.pakistan': 'Pakistan',
    'nav.science': 'Kaise?',
    'nav.label': 'Main navigation',
    'lang.toggle': 'English',
    'lang.toggleLabel': 'Switch language to English',
    'footer.attribution': 'Weather data by Open-Meteo.com (CC BY 4.0)',
    'footer.made': 'Banao Express ke liye 72 ghante mein banaya',
    'footer.privacy': 'Koi login nahi, koi tracking nahi. Location sirf tumhare phone mein.',
    'page.landing.cta': 'Aaj ka card dekho',
    'page.landing.demo': 'Lahore demo',
    'page.today.title': 'Aaj ki dhulai',
    'page.week.title': 'Is hafte',
    'page.pakistan.title': 'Pakistan ki Chhat',
    'page.science.title': 'Yeh kaise kaam karta hai?',
    'placeholder.soon': 'Jald aa raha hai — chhat tayyar ho rahi hai.',
  },
  en: {
    'app.name': 'Chhat',
    'app.tagline': 'Not weather. Household decisions.',
    'app.subTagline':
      'When to hang the washing, when to bring it in, which day the quilt gets sun, when to open windows in smog — every morning, for your city.',
    'nav.today': 'Today',
    'nav.week': 'Week',
    'nav.pakistan': 'Pakistan',
    'nav.science': 'How?',
    'nav.label': 'Main navigation',
    'lang.toggle': 'Urdu',
    'lang.toggleLabel': 'Switch language to Roman Urdu',
    'footer.attribution': 'Weather data by Open-Meteo.com (CC BY 4.0)',
    'footer.made': 'Built in 72 hours for Banao Express',
    'footer.privacy': 'No login, no tracking. Your location stays on your phone.',
    'page.landing.cta': "See today's card",
    'page.landing.demo': 'Lahore demo',
    'page.today.title': "Today's laundry",
    'page.week.title': 'This week',
    'page.pakistan.title': "Pakistan's rooftops",
    'page.science.title': 'How does it work?',
    'placeholder.soon': 'Coming soon — the rooftop is getting ready.',
  },
}

export const LANGS = ['ur', 'en']
const LangContext = createContext(null)

export function translate(lang, key) {
  return STRINGS[lang]?.[key] ?? STRINGS.ur[key] ?? key
}

export function LangProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    const saved = readPref('lang')
    return LANGS.includes(saved) ? saved : 'ur'
  })
  const setLang = useCallback((next) => {
    setLangState(next)
    writePref('lang', next)
    document.documentElement.lang = next === 'en' ? 'en' : 'ur-Latn'
  }, [])
  const value = useMemo(
    () => ({
      lang,
      setLang,
      toggleLang: () => setLang(lang === 'ur' ? 'en' : 'ur'),
      t: (key) => translate(lang, key),
    }),
    [lang, setLang],
  )
  return createElement(LangContext.Provider, { value }, children)
}

export function useI18n() {
  const ctx = useContext(LangContext)
  if (!ctx) throw new Error('useI18n must be used inside <LangProvider>')
  return ctx
}
