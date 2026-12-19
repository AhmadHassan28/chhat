import { useEffect, useState } from 'react'
import { useI18n } from '../lib/i18n.js'

// "Ammi se suno": reads the verdict aloud with the phone's own voice
// (Web Speech API — free, offline on most phones). Roman Urdu is read best by
// an Urdu, Indian-English or Hindi voice; if the phone has none that fits,
// the button simply does not appear.
const PREFS = { ur: [/^ur/i, /^en[-_]IN/i, /^hi/i], en: [/^en[-_](IN|PK|GB)/i, /^en/i] }

function pickVoice(voices, lang) {
  for (const re of PREFS[lang] || PREFS.en) {
    const v = voices.find((x) => re.test(x.lang))
    if (v) return v
  }
  return null
}

export function useVoice(lang) {
  const [voice, setVoice] = useState(null)
  useEffect(() => {
    const synth = typeof window !== 'undefined' ? window.speechSynthesis : null
    if (!synth || typeof SpeechSynthesisUtterance === 'undefined') return
    const load = () => setVoice(pickVoice(synth.getVoices() || [], lang))
    load()
    synth.addEventListener?.('voiceschanged', load)
    return () => {
      synth.removeEventListener?.('voiceschanged', load)
      synth.cancel()
    }
  }, [lang])
  return voice
}

const clean = (s) => s.replace(/\p{Extended_Pictographic}|\uFE0F/gu, '').replace(/\s+/g, ' ').trim()

export default function SpeakButton({ text, className = '' }) {
  const { t, lang } = useI18n()
  const voice = useVoice(lang)
  const [on, setOn] = useState(false)
  if (!voice) return null
  const toggle = () => {
    const synth = window.speechSynthesis
    synth.cancel()
    if (on) return setOn(false)
    const u = new SpeechSynthesisUtterance(clean(text))
    u.voice = voice
    u.lang = voice.lang
    u.rate = 0.95
    u.onend = u.onerror = () => setOn(false)
    setOn(true)
    synth.speak(u)
  }
  return (
    <button type="button" onClick={toggle} aria-label={t('speak.label')} aria-pressed={on} className={className}>
      <span aria-hidden="true">{on ? '⏹' : '🔊'}</span>
      {t(on ? 'speak.stop' : 'speak.btn')}
    </button>
  )
}
