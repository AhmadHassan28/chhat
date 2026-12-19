import { useState } from 'react'
import { useI18n } from '../lib/i18n.js'
import { formatTime } from '../lib/time.js'
import { ANSWERS, MIN_FOR_ACCURACY } from '../lib/feedback.js'
import { useFeedback } from '../state/FeedbackContext.jsx'
import { usePersona } from '../state/PersonaContext.jsx'
import { FABRIC_ICONS } from './Icons.jsx'

// "Kurta sookh gaya?" — asked once, after the predicted finish (§3 P1-5).
export default function FeedbackPrompt({ nowStamp }) {
  const { t } = useI18n()
  const { say } = usePersona()
  const fb = useFeedback()
  const pending = fb.pending(nowStamp)
  const [done, setDone] = useState(null) // { answer, fabric }

  if (!pending && !done) return null

  if (done) {
    const reply = done.answer === 'geela' ? say('feedback.wet', { date: nowStamp.slice(0, 10) }) : t(`fb.r.${done.answer}`)
    const acc = fb.accuracy
    return (
      <section className="persona-swap card space-y-2" aria-live="polite">
        <p className="text-lg leading-snug font-extrabold">{reply}</p>
        {done.answer !== 'haan' && <p className="text-sm text-ink-soft">{t('fb.learn')}</p>}
        <p className="text-sm font-bold text-neel">
          {acc.ready
            ? t('fb.acc', { pct: acc.pct, total: acc.total, correct: acc.correct })
            : t('fb.accSoon', { n: MIN_FOR_ACCURACY - acc.total })}
        </p>
        <button type="button" onClick={() => setDone(null)} className="tap min-h-11 text-sm font-extrabold text-ink-soft underline underline-offset-2">
          {t('fb.close')}
        </button>
      </section>
    )
  }

  const Icon = FABRIC_ICONS[pending.fabric]
  const answer = (a) => {
    fb.answer(pending.id, a)
    setDone({ answer: a, fabric: pending.fabric })
  }
  return (
    <section className="card space-y-3 border-2 !border-dhoop" aria-labelledby="fb-head">
      <div className="flex items-center gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-dhoop text-ink">
          <Icon />
        </span>
        <div className="min-w-0">
          <h2 id="fb-head" className="text-lg leading-tight font-extrabold">{t(`fb.q.${pending.fabric}`)}</h2>
          <p className="text-xs text-ink-soft">
            {t('fb.sub', { time: formatTime(pending.predictedFinish), city: pending.city })}
          </p>
        </div>
      </div>
      <div className="grid gap-2">
        {ANSWERS.map((a) => (
          <button
            key={a}
            type="button"
            onClick={() => answer(a)}
            className={`btn ${a === 'haan' ? 'btn-primary' : 'btn-ghost'} w-full`}
          >
            {t(`fb.a.${a}`)}
          </button>
        ))}
      </div>
    </section>
  )
}
