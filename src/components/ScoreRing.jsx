import { useEffect, useState } from 'react'

// Big animated score ring (0–10). The arc fills from empty on mount and
// glides to a new value when the score changes (city / day switch).
const BAND_COLOR = {
  high: 'var(--color-sabz)',
  mid: 'var(--color-narangi)',
  low: 'var(--color-mirch)',
  none: 'var(--color-dhund)',
}
const R = 52
const C = 2 * Math.PI * R

export default function ScoreRing({ score, band, label, outOf }) {
  const [shown, setShown] = useState(0)
  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(score))
    return () => cancelAnimationFrame(id)
  }, [score])
  const color = BAND_COLOR[band] ?? BAND_COLOR.none

  return (
    <div className="relative size-[148px] shrink-0" role="img" aria-label={`${label}: ${score} ${outOf}`}>
      <svg viewBox="0 0 120 120" className="size-full -rotate-90" aria-hidden="true">
        <circle cx="60" cy="60" r={R} fill="none" stroke="var(--color-ink)" strokeOpacity="0.08" strokeWidth="11" />
        <circle
          cx="60" cy="60" r={R} fill="none" stroke={color} strokeWidth="11" strokeLinecap="round"
          strokeDasharray={C}
          strokeDashoffset={C * (1 - shown / 10)}
          style={{ transition: 'stroke-dashoffset 900ms var(--ease-out), stroke 400ms var(--ease-out)' }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center" aria-hidden="true">
        <div className="text-center leading-none">
          <span className="block text-[4.5rem] font-extrabold tracking-[-0.05em]" key={score}>
            <span className="score-pop inline-block">{score}</span>
          </span>
          <span className="mt-1 block text-[0.7rem] font-bold tracking-wide text-ink-soft uppercase">/10</span>
        </div>
      </div>
    </div>
  )
}
