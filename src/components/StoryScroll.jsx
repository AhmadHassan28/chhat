import { useEffect, useRef, useState } from 'react'
import { useI18n } from '../lib/i18n.js'

// "Ek din, ek chhat" — the landing page told as one scroll story.
//
// A tall section holds a sticky rooftop scene. Scroll progress p (0 → 1)
// drives the day: dhund at 7 AM, the sun turning into the Dhoop-meter,
// the washing drying as the sun crosses the sky, the uniform question,
// evening smog and the khidki answer, then night over Pakistan with the
// live big number.
//
// Performance: one passive scroll listener + requestAnimationFrame writes
// a handful of CSS custom properties on the scene; React does not re-render
// while scrolling. Only transform and opacity are animated.
// Depth is plain CSS 3D (perspective + parallax layers) — no WebGL library.
// prefers-reduced-motion gets the same story as simple stacked cards.

const CHAPTERS = [
  [0, 0.15],
  [0.15, 0.32],
  [0.32, 0.55],
  [0.55, 0.69],
  [0.69, 0.84],
  [0.84, 1.01],
]
const FADE = 0.035

const clamp01 = (x) => Math.min(1, Math.max(0, x))
const smooth = (a, b, p) => {
  const x = clamp01((p - a) / (b - a))
  return x * x * (3 - 2 * x)
}
const vis = (p, [a, b], i) => {
  const inn = i === 0 ? 1 : smooth(a - FADE, a + FADE, p)
  const out = i === CHAPTERS.length - 1 ? 1 : 1 - smooth(b - FADE, b + FADE, p)
  return Math.min(inn, out)
}
const clock = (p) => {
  // 11:00 → 15:30 across the drying chapter
  const m = 11 * 60 + Math.round(smooth(0.34, 0.54, p) * 270 / 10) * 10
  const h = Math.floor(m / 60)
  return `${h > 12 ? h - 12 : h}:${String(m % 60).padStart(2, '0')}`
}

const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

export default function StoryScroll({ big }) {
  const [still] = useState(reducedMotion)
  return still ? <StoryStatic big={big} /> : <StoryLive big={big} />
}

function useStoryText(big) {
  const { t } = useI18n()
  return CHAPTERS.map((_, i) => ({
    eyebrow: t(`story.${i}.eyebrow`),
    title: t(`story.${i}.title`, { big: big ? `${big.value} ${big.unit}` : t('story.5.many') }),
    body: t(`story.${i}.body`),
  }))
}

function StoryLive({ big }) {
  const { t } = useI18n()
  const wrap = useRef(null)
  const scene = useRef(null)
  const clockRef = useRef(null)
  const canvas = useRef(null)
  const three = useRef(null)
  const [is3d, setIs3d] = useState(false)
  const text = useStoryText(big)

  // Real 3D: load three.js only here, only if WebGL works; else keep 2D.
  useEffect(() => {
    let alive = true
    let io = null
    const ok = (() => {
      try {
        const c = document.createElement('canvas')
        return Boolean(c.getContext('webgl2') || c.getContext('webgl'))
      } catch {
        return false
      }
    })()
    if (!ok || navigator.connection?.saveData) return
    // fetch three.js only when the story is about to scroll into view
    const near = new Promise((resolve) => {
      const pre = new IntersectionObserver(([e]) => {
        if (e.isIntersecting) {
          pre.disconnect()
          resolve()
        }
      }, { rootMargin: '600px' })
      pre.observe(wrap.current)
    })
    near
      .then(() => import('../three/story3d.js'))
      .then(({ createStory3D }) => {
        if (!alive || !canvas.current) return
        const api = createStory3D(canvas.current)
        three.current = api
        api.setProgress(Number(scene.current?.style.getPropertyValue('--p')) || 0)
        io = new IntersectionObserver(([e]) => api.setActive(e.isIntersecting), { rootMargin: '100px' })
        io.observe(wrap.current)
        setIs3d(true)
      })
      .catch(() => {})
    return () => {
      alive = false
      io?.disconnect()
      three.current?.dispose()
      three.current = null
    }
  }, [])

  useEffect(() => {
    let frame = 0
    const update = () => {
      frame = 0
      const el = wrap.current
      const sc = scene.current
      if (!el || !sc) return
      const r = el.getBoundingClientRect()
      const span = r.height - sc.offsetHeight
      const p = clamp01(-r.top / Math.max(1, span))
      const set = (k, v) => sc.style.setProperty(k, v.toFixed(3))
      set('--p', p)
      CHAPTERS.forEach((c, i) => set(`--c${i}`, vis(p, c, i)))
      set('--intro', smooth(0, 0.08, p))
      set('--fog', 1 - smooth(0.13, 0.24, p))
      const sunT = smooth(0.02, 0.62, p)
      set('--sx', 46 + 268 * sunT)
      set('--sy', 322 - 62 * Math.sin(Math.PI * sunT) + 90 * smooth(0.7, 0.86, p))
      set('--score', smooth(0.17, 0.27, p) * 8)
      set('--meter', smooth(0.16, 0.22, p) * (1 - smooth(0.5, 0.56, p)))
      set('--d1', smooth(0.35, 0.42, p))
      set('--d2', smooth(0.36, 0.46, p))
      set('--d3', smooth(0.38, 0.53, p))
      set('--uni', smooth(0.56, 0.62, p) * (1 - smooth(0.68, 0.72, p)))
      set('--eve', smooth(0.66, 0.78, p))
      set('--smog', smooth(0.7, 0.76, p) * (1 - smooth(0.82, 0.88, p)))
      set('--night', smooth(0.82, 0.92, p))
      sc.dataset.end = p > 0.88 ? '1' : '0'
      three.current?.setProgress(p)
      if (clockRef.current) clockRef.current.textContent = clock(p)
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    addEventListener('scroll', onScroll, { passive: true })
    addEventListener('resize', onScroll)
    return () => {
      removeEventListener('scroll', onScroll)
      removeEventListener('resize', onScroll)
      cancelAnimationFrame(frame)
    }
  }, [])

  return (
    <section ref={wrap} className="story relative -mx-4 h-[440svh]" aria-labelledby="story-head">
      <h2 id="story-head" className="sr-only">{t('story.title')}</h2>
      <div ref={scene} className="story-scene sticky top-2 mx-auto h-[calc(100svh-6.5rem)] max-h-[760px] min-h-[500px] px-3">
        <div className="story-stage relative h-full overflow-hidden rounded-[30px] shadow-[0_24px_50px_-28px_rgb(14_26_107/0.6)]">
          <div className={`absolute inset-0 transition-opacity duration-700 ${is3d ? 'opacity-0' : ''}`}>
            <RooftopScene />
          </div>
          <canvas
            ref={canvas}
            className={`absolute inset-0 h-full w-full transition-opacity duration-700 ${is3d ? 'opacity-100' : 'opacity-0'}`}
            aria-hidden="true"
          />

          {/* progress rail */}
          <div className="absolute top-3 right-4 left-4 z-20 flex gap-1" aria-hidden="true">
            {CHAPTERS.map((_, i) => (
              <span key={i} className="h-1 flex-1 overflow-hidden rounded-full bg-paper/35">
                <span className="story-rail block h-full origin-left bg-paper" style={{ '--i': i }} />
              </span>
            ))}
          </div>

          {/* chapter cards */}
          {text.map((c, i) => (
            <article
              key={i}
              className="story-card absolute top-7 right-3 left-3 z-20 rounded-[22px] bg-paper/92 p-4 text-ink shadow-[0_10px_30px_-18px_rgb(20_25_56/0.6)] backdrop-blur-sm"
              style={{ '--v': `var(--c${i})` }}
            >
              <p className="text-xs font-extrabold text-neel">
                {i === 2 ? (
                  <>
                    {c.eyebrow} · <span ref={clockRef} className="tabular-nums">11:00</span>
                  </>
                ) : (
                  c.eyebrow
                )}
              </p>
              <h3 className="mt-0.5 text-[1.45rem] leading-[1.08] font-extrabold tracking-[-0.02em]">{c.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{c.body}</p>
              {i === 0 && (
                <p className="mt-2 inline-flex items-center gap-2 rounded-xl bg-ink/[0.06] px-3 py-1.5 text-sm font-bold">
                  <span aria-hidden="true">📱</span> {t('story.0.app')}
                </p>
              )}
              {i === 1 && <p className="mt-1.5 text-[0.7rem] font-semibold text-ink-soft/80">{t('story.example')}</p>}
              {i === 2 && <DryChips />}
              {i === 5 && (
                <a href="#today" className="story-cta btn btn-primary mt-3 w-full">
                  {t('page.landing.cta')} <span aria-hidden="true">→</span>
                </a>
              )}
            </article>
          ))}

          <p className="story-hint absolute inset-x-0 bottom-[4.8rem] z-20 text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-ink/80 px-3.5 py-1.5 text-sm font-extrabold text-paper">
              {t('story.hint')} <span aria-hidden="true" className="inline-block animate-bounce">↓</span>
            </span>
          </p>
        </div>
      </div>
    </section>
  )
}

function DryChips() {
  const { t } = useI18n()
  const items = [
    ['--d1', t('story.2.dupatta'), '12:10'],
    ['--d2', t('story.2.kurta'), '1:10'],
    ['--d3', t('story.2.jeans'), '2:45'],
  ]
  return (
    <div className="mt-2 flex flex-wrap gap-1.5">
      {items.map(([v, name, time]) => (
        <span key={v} className="story-chip relative overflow-hidden rounded-full bg-ink/[0.06] px-2.5 py-1 text-xs font-bold" style={{ '--d': `var(${v})` }}>
          <span className="story-chip-fill absolute inset-0 origin-left bg-sabz/20" aria-hidden="true" />
          <span className="relative">
            {name} <span className="story-chip-done text-sabz-ink">✓ {time}</span>
          </span>
        </span>
      ))}
    </div>
  )
}

// ── The rooftop, in depth layers ───────────────────────────────────
// Back to front: sky → sun/meter → far rooftops → clothesline → munder.
// Each layer moves by a different amount as you scroll (parallax), and the
// whole stage tilts from "looking at the sky" to "standing on the roof".
function RooftopScene() {
  const rays = Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5
    return { i, x1: Math.cos(a) * 30, y1: Math.sin(a) * 30, x2: Math.cos(a) * 42, y2: Math.sin(a) * 42 }
  })
  return (
    <div className="story-3d absolute inset-0" aria-hidden="true">
      {/* sky layers */}
      <div className="absolute inset-0 bg-gradient-to-b from-sky to-cream" />
      <div className="story-eve absolute inset-0 bg-gradient-to-b from-[#7C86E0] to-blush" />
      <div className="story-smog absolute inset-0 bg-gradient-to-b from-[#B9A58A] to-[#E6D7BF]" />
      <div className="story-night absolute inset-0 bg-gradient-to-b from-neel-deep to-[#25309A]" />
      <svg className="story-night absolute inset-0 h-full w-full" viewBox="0 0 360 600" preserveAspectRatio="xMidYMid slice">
        {[[40, 90], [90, 160], [150, 70], [210, 130], [280, 80], [320, 170], [60, 230], [250, 210], [180, 190]].map(([x, y], k) => (
          <circle key={k} cx={x} cy={y} r={k % 3 ? 1.6 : 2.4} fill="#FFE7A8" />
        ))}
      </svg>

      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 360 600" preserveAspectRatio="xMidYMax slice">
        {/* sun = the Dhoop-meter */}
        <g className="story-sun">
          <circle r="38" fill="#FFB81C" opacity="0.2" />
          <g strokeWidth="7" strokeLinecap="round">
            {rays.map((r) => (
              <line key={r.i} className="story-ray" style={{ '--r': r.i }} x1={r.x1} y1={r.y1} x2={r.x2} y2={r.y2} />
            ))}
          </g>
          <circle r="24" fill="#FFB81C" />
          <g className="story-meter">
            <text y="9" textAnchor="middle" fontFamily="Shrikhand" fontSize="26" fill="#141938">8</text>
          </g>
        </g>

        {/* far rooftops (slow layer) */}
        <g className="story-far" fill="#9AA6E8">
          <path d="M0 420 h46 v-30 h20 v30 h40 v-50 h34 v50 h30 v-22 h48 v22 h36 v-40 h26 v40 h40 v-28 h40 v28 V600 H0z" />
          {/* water tanks */}
          <rect x="52" y="372" width="12" height="18" rx="3" fill="#7F8BDA" />
          <rect x="208" y="368" width="14" height="20" rx="3" fill="#7F8BDA" />
          <rect x="300" y="380" width="12" height="16" rx="3" fill="#7F8BDA" />
        </g>
        <g className="story-mid" fill="#5D6BD6">
          <path d="M0 470 h70 v-36 h56 v36 h50 v-24 h64 v24 h44 v-44 h76 V600 H0z" />
          <rect x="140" y="420" width="16" height="22" rx="3" fill="#4A57C4" />
        </g>

        {/* clothesline (near layer) */}
        <g className="story-near">
          <line x1="22" y1="330" x2="22" y2="560" stroke="#141938" strokeWidth="5" strokeLinecap="round" />
          <line x1="338" y1="330" x2="338" y2="560" stroke="#141938" strokeWidth="5" strokeLinecap="round" />
          <path d="M22 338 Q180 362 338 338" stroke="#141938" strokeWidth="2.4" fill="none" />
          <Cloth d="--d1" wet="#8A2B4F" dry="#E2577F">
            <path d="M48 344 h44 l-4 92 h-36z" />
          </Cloth>
          <Cloth d="--d2" wet="#0B4A2E" dry="#12A05E">
            <path d="M118 348 L158 348 L174 364 L165 372 L156 364 L156 430 L120 430 L120 364 L111 372 L102 364 Z" />
          </Cloth>
          <Cloth d="--d3" wet="#0E1A6B" dry="#3346E0">
            <path d="M210 352 L254 352 L258 440 L240 440 L232 392 L224 440 L206 440 Z" />
          </Cloth>
          {/* school uniform appears for the deadline chapter */}
          <g className="story-uni">
            <path d="M282 346 L314 346 L326 358 L319 365 L312 358 L312 414 L284 414 L284 358 L277 365 L270 358 Z" fill="#FFFBF3" stroke="#141938" strokeWidth="1.5" />
            <rect x="292" y="346" width="12" height="7" fill="#1D2FD0" />
          </g>
          {/* pegs */}
          {[52, 84, 122, 150, 214, 248].map((x) => (
            <rect key={x} x={x} y={x < 100 ? 338 : 342} width="5" height="11" rx="2" fill="#D98E00" />
          ))}
        </g>

        {/* night falls on the roofs too */}
        <rect className="story-night" width="360" height="600" fill="#0E1A6B" fillOpacity="0.4" />

        {/* fog in front of everything but the munder */}
        <g className="story-fog" fill="#FFFBF3">
          <rect width="360" height="600" opacity="0.6" />
          <rect y="300" width="360" height="40" rx="20" opacity="0.7" />
          <rect y="400" width="360" height="30" rx="15" opacity="0.6" />
        </g>

        {/* munder (parapet) with jaali */}
        <defs>
          <pattern id="story-jaali" width="24" height="30" patternUnits="userSpaceOnUse">
            <rect width="24" height="30" fill="#0E1A6B" />
            <path d="M12 6 L20 15 L12 24 L4 15 Z" fill="none" stroke="#FFB81C" strokeWidth="1.8" />
          </pattern>
        </defs>
        <rect y="536" width="360" height="64" fill="url(#story-jaali)" />
        <rect y="530" width="360" height="7" fill="#FFB81C" />
      </svg>
    </div>
  )
}

function Cloth({ d, wet, dry, children }) {
  return (
    <g>
      <g fill={wet}>{children}</g>
      <g fill={dry} className="story-dry" style={{ '--d': `var(${d})` }}>
        {children}
      </g>
    </g>
  )
}

// Reduced motion: the same six beats as plain cards.
function StoryStatic({ big }) {
  const { t } = useI18n()
  const text = useStoryText(big)
  return (
    <section className="space-y-3" aria-labelledby="story-head">
      <h2 id="story-head" className="text-xl font-extrabold">{t('story.title')}</h2>
      {text.map((c, i) => (
        <article key={i} className={i === 5 ? 'rounded-[28px] bg-neel p-5 text-paper' : 'card'}>
          <p className={`text-xs font-extrabold ${i === 5 ? 'text-dhoop' : 'text-neel'}`}>{c.eyebrow}</p>
          <h3 className="mt-0.5 text-xl leading-tight font-extrabold">{c.title}</h3>
          <p className={`mt-1 text-sm leading-relaxed ${i === 5 ? 'opacity-85' : 'text-ink-soft'}`}>{c.body}</p>
        </article>
      ))}
      <p className="text-xs text-ink-soft">{t('story.example')}</p>
    </section>
  )
}
