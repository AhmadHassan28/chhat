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
    'landing.kicker': 'Ghar ka mausam',
    'landing.h1a': 'Mausam nahi,',
    'landing.h1b': 'ghar ke faisle.',
    'landing.sticker': 'Pakistan mein pehli dafa',
    'landing.f1.title': 'Dhulai score',
    'landing.f1.body': 'Kab daalo, kab utaaro — 0 se 10 tak.',
    'landing.f2.title': 'Kab tak chahiye?',
    'landing.f2.body': 'Kal subah 8 baje uniform sookhi chahiye? Hum batayenge kab dhona hai.',
    'landing.f3.title': 'Khidki & smog',
    'landing.f3.body': 'Smog mein khidki kholne ka sab se behtar waqt.',
    'landing.free': 'Free · bina login · har subah',
    'demo.badge': 'Demo data',
    'demo.explain': 'Internet se mausam nahi mila — Lahore ka asli mehfooz snapshot dikha rahe hain.',
    'demo.forced': 'Lahore demo — asli mausam ka mehfooz snapshot, aaj ki tareekh par.',
    'demo.exit': 'Live data',
    'stale.badge': 'Purana data',
    'stale.explain': 'Internet nahi mila — pichli dafa ka mausam dikha rahe hain.',
    'city.change': 'Shehar badlo',
    'city.title': 'Apna shehar chuno',
    'city.prompt': 'Abhi Lahore dikha rahe hain. Apna shehar chuno?',
    'city.promptCta': 'Chuno',
    'city.myLocation': 'Meri location',
    'city.locating': 'Dhoond rahe hain…',
    'city.denied': 'Location ki ijazat nahi mili — neeche se shehar chun lo.',
    'city.unavailable': 'Location nahi mil saki — neeche se shehar chun lo.',
    'city.search': 'Shehar dhoondo',
    'city.searchPlaceholder': 'Masalan: Jhelum',
    'city.searching': 'Dhoond rahe hain…',
    'city.noResults': 'Kuch nahi mila. Spelling check karo?',
    'city.popular': 'Bade shehar',
    'city.close': 'Band karo',
    'today.updated': 'Update',
    'today.refresh': 'Refresh',
    'today.loading': 'Mausam la rahe hain…',
    'today.now': 'Abhi',
    'today.temp': 'Garmi',
    'today.humidity': 'Nami',
    'today.wind': 'Hawa',
    'today.aqi': 'AQI',
    'today.sun': 'Dhoop',
    'today.dataCheck': 'Mausam ka data mil gaya — dhulai card agle qadam mein.',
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
    'landing.kicker': 'Weather for your home',
    'landing.h1a': 'Not weather.',
    'landing.h1b': 'Home decisions.',
    'landing.sticker': 'A first for Pakistan',
    'landing.f1.title': 'Laundry score',
    'landing.f1.body': 'When to hang it, when to bring it in — scored 0 to 10.',
    'landing.f2.title': 'Need it by when?',
    'landing.f2.body': "Uniform needed dry by 8 AM tomorrow? We'll tell you when to wash.",
    'landing.f3.title': 'Windows & smog',
    'landing.f3.body': 'The best hour to open the windows in smog.',
    'landing.free': 'Free · no login · every morning',
    'demo.badge': 'Demo data',
    'demo.explain': "Couldn't reach the weather service — showing a real saved Lahore snapshot.",
    'demo.forced': "Lahore demo — a real saved weather snapshot, moved to today's date.",
    'demo.exit': 'Live data',
    'stale.badge': 'Old data',
    'stale.explain': "No internet — showing the last forecast we saved.",
    'city.change': 'Change city',
    'city.title': 'Choose your city',
    'city.prompt': 'Showing Lahore for now. Pick your city?',
    'city.promptCta': 'Pick',
    'city.myLocation': 'My location',
    'city.locating': 'Finding you…',
    'city.denied': 'Location permission was denied — pick a city below.',
    'city.unavailable': "Couldn't get your location — pick a city below.",
    'city.search': 'Search a city',
    'city.searchPlaceholder': 'e.g. Jhelum',
    'city.searching': 'Searching…',
    'city.noResults': 'Nothing found. Check the spelling?',
    'city.popular': 'Big cities',
    'city.close': 'Close',
    'today.updated': 'Updated',
    'today.refresh': 'Refresh',
    'today.loading': 'Fetching the weather…',
    'today.now': 'Now',
    'today.temp': 'Temp',
    'today.humidity': 'Humidity',
    'today.wind': 'Wind',
    'today.aqi': 'AQI',
    'today.sun': 'Sun',
    'today.dataCheck': 'Weather data is in — the laundry card comes next.',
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
