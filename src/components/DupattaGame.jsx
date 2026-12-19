import { useEffect, useRef, useState } from 'react'
import { useI18n } from '../lib/i18n.js'
import { readPref, writePref } from '../lib/prefs.js'

// "Dupatta pakdo": a tiny game. The wind takes the dupatta off the header
// clothesline; tap it before it lands on the neighbour's roof. Started from
// the header dupatta or the wind alert. One fixed layer, transform-only
// animation, off entirely for prefers-reduced-motion.
const EVENT = 'chhat:dupatta'
const FLY_MS = 6500

export const reducedMotion = () =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

export function startDupattaGame() {
  if (reducedMotion()) return
  writePref('dupatta.played', true)
  window.dispatchEvent(new Event(EVENT))
}

export function DupattaShape({ size = 64 }) {
  return (
    <svg viewBox="0 0 48 60" width={size} height={size * 1.25} aria-hidden="true">
      <path d="M6 6 L42 3 L45 48 L9 51 Z" fill="#FF8A6B" />
      <path d="M8 40 L44 37" stroke="#FFFBF3" strokeWidth="2.6" />
      <path d="M8 44 L44 41" stroke="#FFB81C" strokeWidth="1.6" />
      <path d="M11 51 l0 6 M17 50.5 l0 6 M23 50 l0 6 M29 49.5 l0 6 M35 49 l0 6 M41 48.5 l0 6" stroke="#FF8A6B" strokeWidth="2" strokeLinecap="round" />
      <rect x="10" y="1" width="5" height="9" rx="2" fill="#D98E00" />
      <rect x="34" y="0" width="5" height="9" rx="2" fill="#D98E00" />
    </svg>
  )
}

export default function DupattaGame() {
  const { t } = useI18n()
  const [phase, setPhase] = useState('idle') // idle | fly | caught | missed
  const [msg, setMsg] = useState(null)
  const btn = useRef(null)
  const run = useRef({ raf: 0, t0: 0, x: 0, y: 0, timer: 0 })

  useEffect(() => {
    const start = () => setPhase((p) => (p === 'idle' ? 'fly' : p))
    window.addEventListener(EVENT, start)
    return () => window.removeEventListener(EVENT, start)
  }, [])

  // header dupatta hides while its twin is flying
  useEffect(() => {
    document.documentElement.dataset.dupatta = phase === 'idle' ? '' : 'away'
  }, [phase])

  useEffect(() => {
    if (phase !== 'fly') return
    const R = run.current
    R.t0 = performance.now()
    const W = window.innerWidth
    const H = window.innerHeight
    const size = 72
    const A = Math.max(60, Math.min(W / 2 - size, 170))
    const step = (now) => {
      const e = (now - R.t0) / 1000
      const k = e / (FLY_MS / 1000)
      if (k >= 1) {
        setPhase('missed')
        return
      }
      const x = W / 2 + A * Math.sin(e * 3.4 + 0.9) - size / 2
      const y = 30 + (H * 0.6) * k + 22 * Math.sin(e * 6.5)
      const rot = 28 * Math.sin(e * 4.1)
      R.x = x
      R.y = y
      if (btn.current) btn.current.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${rot.toFixed(1)}deg)`
      R.raf = requestAnimationFrame(step)
    }
    R.raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(R.raf)
  }, [phase])

  useEffect(() => {
    if (phase !== 'caught' && phase !== 'missed') return
    const R = run.current
    if (phase === 'caught') {
      const n = (readPref('dupatta.caught', 0) || 0) + 1
      writePref('dupatta.caught', n)
      setMsg({ text: t('dupatta.caught'), sub: t('dupatta.count', { n }) })
    } else {
      setMsg({ text: t('dupatta.missed') })
    }
    R.timer = setTimeout(() => {
      setMsg(null)
      setPhase('idle')
    }, 2200)
    return () => clearTimeout(R.timer)
  }, [phase, t])

  const catchIt = (e) => {
    e.preventDefault()
    if (phase === 'fly') setPhase('caught')
  }

  if (phase === 'idle') return null
  return (
    <div className="pointer-events-none fixed inset-0 z-[60]">
      {phase === 'fly' && (
        <>
          <p className="toast absolute inset-x-0 top-[calc(env(safe-area-inset-top)+12px)] mx-auto w-fit rounded-full bg-ink px-4 py-2 text-sm font-extrabold text-paper shadow-xl">
            {t('dupatta.go')}
          </p>
          <button
            ref={btn}
            type="button"
            onPointerDown={catchIt}
            onClick={catchIt}
            aria-label={t('dupatta.label')}
            className="pointer-events-auto absolute top-0 left-0 grid size-[88px] touch-manipulation place-items-center rounded-full will-change-transform focus-visible:outline-4"
            style={{ transform: 'translate3d(-200px,-200px,0)' }}
          >
            <DupattaShape size={58} />
          </button>
        </>
      )}
      {msg && (
        <div aria-live="polite" className="absolute inset-x-0 top-1/3 flex justify-center px-6">
          <div className="toast rounded-3xl bg-ink px-5 py-4 text-center text-paper shadow-2xl">
            {phase === 'caught' && (
              <div className="mx-auto mb-1 w-fit">
                <DupattaShape size={40} />
              </div>
            )}
            <p className="text-lg font-extrabold">{msg.text}</p>
            {msg.sub && <p className="mt-0.5 text-sm font-bold text-paper/70">{msg.sub}</p>}
          </div>
        </div>
      )}
    </div>
  )
}
