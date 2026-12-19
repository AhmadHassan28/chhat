import { useI18n } from '../lib/i18n.js'
import { PERSONA_EMOJI, PERSONA_IDS } from '../lib/personas.js'
import { usePersona } from '../state/PersonaContext.jsx'

// Three emoji chips (Ammi / PTV Anchor / Gen Z) with a sliding highlight.
export default function PersonaSwitch() {
  const { t } = useI18n()
  const { persona, setPersona } = usePersona()
  const idx = PERSONA_IDS.indexOf(persona)
  return (
    <div
      role="radiogroup"
      aria-label={t('persona.label')}
      className="relative grid grid-cols-3 rounded-full bg-paper/90 p-1 shadow-[var(--shadow-card)] ring-1 ring-ink/10"
    >
      <span
        aria-hidden="true"
        className="absolute inset-y-1 left-1 w-[calc((100%-8px)/3)] rounded-full bg-dhoop transition-transform duration-[380ms] ease-[var(--ease-spring)]"
        style={{ transform: `translateX(${idx * 100}%)` }}
      />
      {PERSONA_IDS.map((p) => (
        <button
          key={p}
          type="button"
          role="radio"
          aria-checked={persona === p}
          aria-label={t(`persona.${p}`)}
          title={t(`persona.${p}`)}
          onClick={() => setPersona(p)}
          className={`relative grid size-11 place-items-center rounded-full text-xl transition-transform duration-[var(--dur-fast)] active:scale-90 ${
            persona === p ? '' : 'opacity-70 grayscale-[35%] hover:opacity-100'
          }`}
        >
          <span aria-hidden="true">{PERSONA_EMOJI[p]}</span>
        </button>
      ))}
    </div>
  )
}
