import { useEffect, useMemo, useRef, useState } from 'react'
import { useI18n } from '../lib/i18n.js'
import { frameAt, replayDay, REPLAY_ITEMS } from '../lib/replay.js'
import { formatTime, spokenTime, toMinutes } from '../lib/time.js'

// Din ka Replay (CLAUDE.md §3 P2-1). Lazy-loaded from Today. The numbers
// come from lib/replay.js (same engine as the card); this file only draws.
// Autoplays once when it scrolls into view (≈10 s for the whole day);
// with prefers-reduced-motion it never autoplays and drips/rain stand still.
const DURATION_MS = 10000

const COLORS = {
  kurta: { dry: '#12A05E', wet: '#0B4A2E' },
  jeans: { dry: '#3346E0', wet: '#0E1A6B' },
  kambal: { dry: '#F07D1A', wet: '#6E3306' },
}

function mix(a, b, t) {
  const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
  const A = p(a)
  const B = p(b)
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(' ')})`
}

const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

export default function ReplayScene({ hours, date, hangAt, day, multipliers }) {
  const { t } = useI18n()
  const replay = useMemo(() => replayDay(hours, date, hangAt, multipliers), [hours, date, hangAt, multipliers])
  const [p, setP] = useState(0)
  const [playing, setPlaying] = useState(false)
  const raf = useRef(0)
  const box = useRef(null)
  const started = useRef(false)

  // Autoplay once, when the card is actually on screen.
  useEffect(() => {
    if (reduced() || !box.current || typeof IntersectionObserver !== 'function') return
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting && !started.current) {
          started.current = true
          setPlaying(true)
        }
      },
      { threshold: 0.6 },
    )
    io.observe(box.current)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    if (!playing) return
    let last = performance.now()
    const tick = (now) => {
      const dt = now - last
      last = now
      let done = false
      setP((v) => {
        const n = Math.min(1, v + dt / DURATION_MS)
        if (n >= 1) done = true
        return n
      })
      if (done) setPlaying(false)
      else raf.current = requestAnimationFrame(tick)
    }
    raf.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf.current)
  }, [playing])

  const f = frameAt(replay, p)
  const hang = toMinutes(hangAt)
  const hungUp = f.minute >= hang
  const firstDone = replay.first && f.minute >= toMinutes(replay.first.time)
  const name = (id) => t(`replay.${id}`)

  let banner
  if (!hungUp) banner = t('replay.waiting', { time: spokenTime(hangAt) })
  else if (firstDone) banner = t('replay.first', { name: name(replay.first.id), time: formatTime(replay.first.time) })
  else if (!replay.first) banner = t('replay.none')
  else banner = t('replay.wet')

  const toggle = () => {
    if (!playing && p >= 1) setP(0)
    started.current = true
    setPlaying((v) => !v)
  }

  return (
    <section ref={box} className="card space-y-3 !px-3" aria-labelledby="replay-head">
      <div className="px-2">
        <h2 id="replay-head" className="text-lg font-extrabold">{t('replay.title')}</h2>
        <p className="text-sm text-ink-soft">{t('replay.sub', { time: spokenTime(hangAt) })}</p>
      </div>

      <div className="relative overflow-hidden rounded-[20px]">
        <Sky minute={f.minute} sky={f.sky} day={day} date={date} dry={f.dry} hungUp={hungUp} />
        <p
          key={banner}
          className="persona-swap absolute top-2 left-2 rounded-full bg-paper/90 px-3 py-1 text-xs font-extrabold text-ink shadow-sm"
          aria-live="polite"
        >
          {banner}
        </p>
        <p className="absolute top-2 right-2 rounded-full bg-ink/80 px-3 py-1 text-sm font-extrabold text-paper tabular-nums">
          {formatTime(f.time)}
        </p>
      </div>

      <div className="flex items-center gap-3 px-2">
        <button
          type="button"
          onClick={toggle}
          className="tap grid size-11 shrink-0 place-items-center rounded-full bg-neel text-paper"
          aria-label={t(playing ? 'replay.pause' : 'replay.play')}
        >
          {playing ? (
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="2" width="3.5" height="12" rx="1" fill="currentColor" /><rect x="9.5" y="2" width="3.5" height="12" rx="1" fill="currentColor" /></svg>
          ) : (
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2.5v11l9.5-5.5z" fill="currentColor" /></svg>
          )}
        </button>
        <label className="min-w-0 flex-1">
          <span className="sr-only">{t('replay.slider')}</span>
          <input
            type="range"
            min="0"
            max="1000"
            value={Math.round(p * 1000)}
            onChange={(e) => {
              setPlaying(false)
              started.current = true
              setP(Number(e.target.value) / 1000)
            }}
            className="replay-range w-full"
            aria-valuetext={formatTime(f.time)}
          />
          <span className="flex justify-between text-[0.7rem] font-semibold text-ink-soft">
            <span>8:00</span>
            <span>1:00</span>
            <span>6:00</span>
          </span>
        </label>
      </div>

      <ul className="grid grid-cols-3 gap-2 px-1">
        {REPLAY_ITEMS.map(({ id }) => {
          const d = hungUp ? f.dry[id] : 0
          const done = d >= 1
          return (
            <li key={id} className="rounded-2xl bg-ink/[0.04] px-2.5 py-2">
              <p className="truncate text-xs font-extrabold">{name(id)}</p>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-ink/10">
                <div className="h-full origin-left rounded-full bg-sabz" style={{ transform: `scaleX(${d})` }} />
              </div>
              <p className={`mt-1 text-xs font-bold tabular-nums ${done ? 'text-sabz-ink' : 'text-ink-soft'}`}>
                {done ? `✓ ${formatTime(replay.finish[id])}` : `${Math.round(d * 100)}%`}
              </p>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

// ── The drawing ────────────────────────────────────────────────────

function Sky({ minute, sky, day, date, dry, hungUp }) {
  const rise = toMinutes(day?.sunrise ?? `${date}T07:00`)
  const set = toMinutes(day?.sunset ?? `${date}T17:15`)
  const sp = (minute - rise) / (set - rise) // 0 sunrise → 1 sunset
  const sunX = 28 + 304 * Math.min(1, Math.max(0, sp))
  const sunY = 150 - 105 * Math.sin(Math.PI * Math.min(1, Math.max(0, sp)))
  // evening glow during the last hour, night after sunset
  const evening = Math.min(1, Math.max(0, (minute - (set - 70)) / 60))
  const night = Math.min(1, Math.max(0, (minute - set) / 40))
  const grey = sky === 'fog' || sky === 'rain' || sky === 'cloud'

  return (
    <svg viewBox="0 0 360 230" className="block w-full" role="img" aria-label="Rooftop replay">
      <defs>
        <linearGradient id="rp-day" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#CFE2FF" />
          <stop offset="1" stopColor="#FFF4E2" />
        </linearGradient>
        <linearGradient id="rp-eve" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8A93E8" />
          <stop offset="1" stopColor="#FFDCC9" />
        </linearGradient>
        <pattern id="rp-jaali" width="22" height="22" patternUnits="userSpaceOnUse">
          <rect width="22" height="22" fill="#0E1A6B" />
          <path d="M11 4 L18 11 L11 18 L4 11 Z" fill="none" stroke="#FFB81C" strokeWidth="1.6" />
        </pattern>
      </defs>

      <rect width="360" height="230" fill="url(#rp-day)" />
      <rect width="360" height="230" fill="url(#rp-eve)" opacity={evening} />
      <rect width="360" height="230" fill="#0E1A6B" opacity={night * 0.9} />

      {/* sun */}
      <g opacity={(1 - night) * (grey ? 0.35 : 1)}>
        <circle cx={sunX} cy={sunY} r="26" fill="#FFB81C" opacity="0.25" />
        <circle cx={sunX} cy={sunY} r="17" fill="#FFB81C" />
      </g>

      {/* clouds (cloud / rain / fog) */}
      <g className="fade-layer" opacity={grey ? 1 : 0}>
        <SkyCloud x={60} y={42} s={1.1} />
        <SkyCloud x={210} y={30} s={1.3} />
      </g>

      {/* poles + line */}
      <line x1="18" y1="52" x2="18" y2="200" stroke="#141938" strokeWidth="4" strokeLinecap="round" />
      <line x1="342" y1="52" x2="342" y2="200" stroke="#141938" strokeWidth="4" strokeLinecap="round" />
      <path d="M18 58 Q180 76 342 58" stroke="#141938" strokeWidth="2" fill="none" />

      <g className="fade-layer" opacity={hungUp ? 1 : 0.22}>
        <Kurta d={dry.kurta} on={hungUp} />
        <Jeans d={dry.jeans} on={hungUp} />
        <Kambal d={dry.kambal} on={hungUp} />
      </g>

      {/* rain */}
      <g className="fade-layer" opacity={sky === 'rain' ? 1 : 0} stroke="#4B5170" strokeWidth="2" strokeLinecap="round">
        {sky === 'rain' &&
          Array.from({ length: 22 }, (_, i) => (
            <line key={i} className="rain-fall" style={{ animationDelay: `${(i % 7) * 0.1}s` }} x1={10 + i * 16} y1={20 + (i % 5) * 34} x2={4 + i * 16} y2={34 + (i % 5) * 34} />
          ))}
      </g>

      {/* fog */}
      <g className="fade-layer" opacity={sky === 'fog' ? 0.75 : 0} fill="#FFFBF3">
        <rect y="0" width="360" height="230" opacity="0.55" />
        <rect y="70" width="360" height="22" rx="11" opacity="0.6" />
        <rect y="120" width="360" height="18" rx="9" opacity="0.5" />
      </g>

      {/* munder (parapet) */}
      <rect x="0" y="196" width="360" height="34" fill="url(#rp-jaali)" />
      <rect x="0" y="192" width="360" height="5" fill="#FFB81C" />
    </svg>
  )
}

function SkyCloud({ x, y, s }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill="#E3E6F0">
      <ellipse cx="26" cy="12" rx="26" ry="10" />
      <ellipse cx="16" cy="6" rx="12" ry="9" />
      <ellipse cx="36" cy="4" rx="14" ry="10" />
    </g>
  )
}

function Drips({ x, y, d, on }) {
  if (!on || d >= 0.85) return null
  const o = Math.min(1, (0.85 - d) * 2)
  return (
    <g fill="#3AA0FF" opacity={o}>
      <ellipse className="drip" cx={x - 9} cy={y} rx="2" ry="3" />
      <ellipse className="drip drip-2" cx={x + 2} cy={y} rx="2" ry="3" />
      <ellipse className="drip drip-3" cx={x + 11} cy={y} rx="2" ry="3" />
    </g>
  )
}

const Peg = ({ x, y }) => <rect x={x} y={y} width="4" height="9" rx="1.5" fill="#D98E00" />

function Kurta({ d, on }) {
  const c = COLORS.kurta
  return (
    <g>
      <path d="M58 66 L94 66 L108 80 L100 87 L92 80 L92 132 L60 132 L60 80 L52 87 L44 80 Z" fill={mix(c.wet, c.dry, d)} />
      <path d="M70 66 L76 76 L82 66" stroke="#FFFBF3" strokeWidth="1.8" fill="none" strokeLinejoin="round" />
      <Peg x={60} y={60} />
      <Peg x={88} y={61} />
      <Drips x={76} y={138} d={d} on={on} />
    </g>
  )
}

function Jeans({ d, on }) {
  const c = COLORS.jeans
  return (
    <g>
      <path d="M160 70 L198 70 L201 140 L185 140 L179 98 L173 140 L157 140 Z" fill={mix(c.wet, c.dry, d)} />
      <line x1="160" y1="77" x2="198" y2="77" stroke="#0E1A6B" strokeWidth="1.6" />
      <Peg x={162} y={64} />
      <Peg x={192} y={64} />
      <Drips x={179} y={146} d={d} on={on} />
    </g>
  )
}

function Kambal({ d, on }) {
  const c = COLORS.kambal
  return (
    <g>
      <rect x="236" y="64" width="84" height="104" rx="4" fill={mix(c.wet, c.dry, d)} />
      {[84, 104, 124, 144].map((y) => (
        <line key={y} x1="236" y1={y} x2="320" y2={y} stroke="#FFE7A8" strokeWidth="3" opacity={0.35 + 0.5 * d} />
      ))}
      <path d="M236 64 L320 64 L320 74 L236 74 Z" fill="#141938" opacity="0.12" />
      <Peg x={240} y={58} />
      <Peg x={276} y={60} />
      <Peg x={312} y={58} />
      <Drips x={278} y={174} d={d} on={on} />
    </g>
  )
}
