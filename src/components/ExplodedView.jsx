import { useEffect, useRef, useState } from 'react'
import { useI18n } from '../lib/i18n.js'
import SunMeter from './SunMeter.jsx'
import Jaali from './Jaali.jsx'
import { FABRIC_ICONS } from './Icons.jsx'

// "Card ke andar kya hai?" — an exploded view of the Dhulai card.
//
// Three scroll-driven moves (pinned section):
//   1. Tilt   — the flat card swings into an isometric 3D view.
//   2. Explode — its five layers lift apart one by one (staggered).
//   3. Label  — a leader line draws out to each layer and its name fades in;
//               at the end the stack closes and turns flat again.
// Pure DOM + CSS 3D (preserve-3d): text stays crisp, no WebGL needed.
// JS only writes a few CSS variables per frame. Reduced motion gets the
// exploded state as a still picture.

const LAYERS = ['data', 'engine', 'kapre', 'awaaz', 'meter'] // bottom → top
const TILT_X = 58
const TILT_Z = -30
const GAP = 74 // px between layers when fully exploded

const clamp01 = (x) => Math.min(1, Math.max(0, x))
const smooth = (a, b, p) => {
  const x = clamp01((p - a) / (b - a))
  return x * x * (3 - 2 * x)
}
const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

export default function ExplodedView() {
  const { t } = useI18n()
  const wrap = useRef(null)
  const stage = useRef(null)
  const [still] = useState(reducedMotion)

  useEffect(() => {
    const st = stage.current
    if (!st) return
    const set = (k, v) => st.style.setProperty(k, v.toFixed(3))
    let lastQ = 0
    const apply = (q) => {
      lastQ = q
      const close = smooth(0.84, 0.97, q)
      set('--tilt', smooth(0.03, 0.22, q) * (1 - close))
      LAYERS.forEach((_, i) => {
        const k = LAYERS.length - 1 - i // top layer lifts first
        set(`--x${i}`, smooth(0.2 + k * 0.045, 0.42 + k * 0.045, q) * (1 - close))
        set(`--l${i}`, smooth(0.4 + k * 0.05, 0.48 + k * 0.05, q) * (1 - smooth(0.78, 0.86, q)))
      })
      set('--cap0', 1 - smooth(0.12, 0.2, q))
      set('--cap1', smooth(0.16, 0.24, q) * (1 - smooth(0.37, 0.42, q)))
      set('--cap2', smooth(0.44, 0.49, q) * (1 - smooth(0.78, 0.84, q)))
      set('--cap3', smooth(0.86, 0.94, q))
      st.dataset.end = q > 0.9 ? '1' : '0'
      if (q > 0.36 && q < 0.88) place()
    }
    // Stack scale + callout column, measured from the real projected anchors.
    const world = st.querySelector('.xv-world')
    const anchors = [...st.querySelectorAll('.xv-anchor')]
    const tags = [...st.querySelectorAll('.xv-tag')]
    const lines = [...st.querySelectorAll('.xv-lines g')]
    const TAG_W = 136
    const TAG_H = 40
    const fit = () => {
      // fit the fully exploded stack (≈250 px wide, ≈450 px tall at scale 1)
      // beside the label column and below the caption
      const w = world.clientWidth
      const h = world.clientHeight
      st.style.setProperty('--s', Math.min(1, (w - TAG_W - 18) / 250, (h - 24) / 470).toFixed(3))
    }
    const place = () => {
      const wr = world.getBoundingClientRect()
      const colX = wr.width - TAG_W - 2
      const pts = anchors.map((a) => {
        const r = a.getBoundingClientRect()
        return { i: +a.dataset.i, x: r.left - wr.left, y: r.top - wr.top }
      })
      pts.sort((a, b) => a.y - b.y)
      let prev = -Infinity
      for (const pt of pts) {
        const y = Math.max(pt.y - TAG_H / 2, prev + TAG_H + 6)
        prev = y
        tags[pt.i].style.transform = `translate(${colX.toFixed(1)}px, ${y.toFixed(1)}px)`
        const g = lines[pt.i]
        const ln = g.firstChild
        ln.setAttribute('x1', colX.toFixed(1))
        ln.setAttribute('y1', (y + TAG_H / 2).toFixed(1))
        ln.setAttribute('x2', pt.x.toFixed(1))
        ln.setAttribute('y2', pt.y.toFixed(1))
        g.lastChild.setAttribute('cx', pt.x.toFixed(1))
        g.lastChild.setAttribute('cy', pt.y.toFixed(1))
      }
    }
    fit()
    // Layout can shift after fonts load: re-measure when the world resizes.
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => {
      fit()
      apply(lastQ)
    }) : null
    ro?.observe(world)
    // Off-screen boxes may not be laid out yet: measure again when it shows.
    const io = typeof IntersectionObserver === 'function' ? new IntersectionObserver((es) => {
      if (es.some((e) => e.isIntersecting)) apply(lastQ)
    }) : null
    io?.observe(st)
    const later = () => requestAnimationFrame(() => requestAnimationFrame(() => apply(lastQ)))
    document.fonts?.ready.then(later)
    addEventListener('load', later)
    if (still) {
      apply(0.72) // every layer apart and labelled, before the close
      later()
      return () => {
        ro?.disconnect()
        io?.disconnect()
        removeEventListener('load', later)
      }
    }
    let frame = 0
    const update = () => {
      frame = 0
      const r = wrap.current.getBoundingClientRect()
      const span = r.height - st.offsetHeight
      apply(clamp01(-r.top / Math.max(1, span)))
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    const onResize = () => {
      fit()
      onScroll()
    }
    update()
    addEventListener('scroll', onScroll, { passive: true })
    addEventListener('resize', onResize)
    return () => {
      removeEventListener('scroll', onScroll)
      removeEventListener('resize', onResize)
      cancelAnimationFrame(frame)
      ro?.disconnect()
      io?.disconnect()
      removeEventListener('load', later)
    }
  }, [still])

  return (
    <section
      ref={wrap}
      className={`xv relative -mx-4 ${still ? '' : 'h-[400svh]'}`}
      aria-labelledby="xv-head"
    >
      <div
        ref={stage}
        className={`xv-stage mx-auto flex flex-col px-4 ${
          still ? 'h-[620px]' : 'sticky top-2 h-[calc(100svh-6.5rem)] max-h-[760px] min-h-[540px]'
        }`}
      >
        <div className="relative z-10 pt-2 text-center">
          <h2 id="xv-head" className="text-[1.7rem] leading-tight font-extrabold tracking-[-0.025em]">
            {t('xv.title')}
          </h2>
          <div className="relative mx-auto mt-1 h-10 max-w-[32ch] text-sm leading-snug text-ink-soft">
            {[0, 1, 2, 3].map((i) => (
              <p key={i} className="xv-cap absolute inset-x-0 top-0 mx-auto w-fit rounded-2xl bg-cream/85 px-3 py-0.5 backdrop-blur-sm" style={{ '--v': `var(--cap${i})` }}>
                {t(`xv.cap${i}`)}
              </p>
            ))}
          </div>
        </div>

        <div className="xv-world relative flex-1">
          <div className="xv-shadow absolute top-1/2 left-1/2" aria-hidden="true" />
          <div className="xv-rig absolute top-1/2 left-1/2">
            {LAYERS.map((id, i) => (
              <div key={id} className="xv-layer" style={{ '--x': `var(--x${i})`, '--l': `var(--l${i})`, '--z': i }}>
                <div className="xv-edge" aria-hidden="true" />
                <Plate id={id} />
                <span className="xv-anchor" data-i={i} aria-hidden="true" />
              </div>
            ))}
          </div>
          <svg className="xv-lines pointer-events-none absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
            {LAYERS.map((id, i) => (
              <g key={id} data-i={i} style={{ '--l': `var(--l${i})` }}>
                <line pathLength="1" />
                <circle r="3.5" />
              </g>
            ))}
          </svg>
          {LAYERS.map((id, i) => (
            <Callout key={id} id={id} i={i} n={LAYERS.length - i} />
          ))}
        </div>

        <a href="#today" className="xv-cta btn btn-primary relative z-10 mx-auto mb-3 w-full max-w-xs">
          {t('page.landing.cta')} <span aria-hidden="true">→</span>
        </a>
      </div>
    </section>
  )
}

// Callout: a name tag in a tidy column on the right. The leader line runs
// from the tag to an anchor on its layer; JS measures the anchors each frame
// so tags never hide behind other layers or overlap each other.
function Callout({ id, n, i }) {
  const { t } = useI18n()
  return (
    <div className="xv-tag" data-i={i} style={{ '--l': `var(--l${i})` }}>
      <p className="truncate text-[0.8rem] leading-tight font-extrabold text-ink">
        <span className="mr-1 text-neel tabular-nums">{n}</span>
        {t(`xv.${id}.title`)}
      </p>
      <p className="truncate text-[0.68rem] leading-snug text-ink-soft">{t(`xv.${id}.sub`)}</p>
    </div>
  )
}

const BARS = [18, 26, 40, 62, 80, 92, 88, 74, 56, 38, 22, 14]

function Plate({ id }) {
  const { t } = useI18n()
  if (id === 'data')
    return (
      <div className="xv-plate bg-sky text-ink">
        <p className="text-[0.62rem] font-extrabold text-neel">Open-Meteo · Lahore</p>
        <div className="mt-2 flex h-20 items-end gap-[3px]">
          {BARS.map((h, i) => (
            <span key={i} className="flex-1 rounded-t-[3px] bg-neel/70" style={{ height: `${h}%` }} />
          ))}
        </div>
        <div className="mt-2 grid grid-cols-3 gap-1 text-center text-[0.62rem] font-bold">
          <span className="rounded-md bg-paper/70 py-1">☀️ 512 W</span>
          <span className="rounded-md bg-paper/70 py-1">💧 48%</span>
          <span className="rounded-md bg-paper/70 py-1">🍃 9 km/h</span>
        </div>
        <p className="mt-2 font-mono text-[0.58rem] leading-relaxed text-ink-soft">
          et0 · vpd · rh · wind · rain · cloud · aqi
        </p>
      </div>
    )
  if (id === 'engine')
    return (
      <div className="xv-plate bg-ink text-paper">
        <p className="text-[0.62rem] font-extrabold text-dhoop">FAO-56 · Penman-Monteith</p>
        <p className="mt-2 text-[1.05rem] leading-tight font-extrabold">ET0 × chhat ki corrections</p>
        <ul className="mt-3 space-y-1 font-mono text-[0.62rem] text-paper/80">
          <li>🌙 raat × 0.35</li>
          <li>💧 nami ≥ 90% × 0.2</li>
          <li>🌫️ dhund × 0.3</li>
          <li>🌧️ baarish ≥ 50% → 0</li>
        </ul>
      </div>
    )
  if (id === 'kapre')
    return (
      <div className="xv-plate bg-paper text-ink">
        <p className="text-[0.62rem] font-extrabold text-neel">{t('xv.kapre.plate')}</p>
        <ul className="mt-1.5 divide-y divide-ink/[0.07]">
          {[
            ['halke', '12:24'],
            ['mota', '1:10'],
            ['jeans', '2:45'],
            ['kambal', '—'],
          ].map(([f, time]) => {
            const Icon = FABRIC_ICONS[f]
            return (
              <li key={f} className="flex items-center gap-2 py-1.5">
                <span className={`grid size-7 place-items-center rounded-lg [&_svg]:size-4 ${time === '—' ? 'bg-ink/[0.06] text-ink-soft' : 'bg-neel text-paper'}`}>
                  <Icon />
                </span>
                <span className="flex-1 text-[0.72rem] font-bold">{t(`fabric.${f}`)}</span>
                <span className={`text-[0.72rem] font-extrabold ${time === '—' ? 'text-mirch-ink' : 'text-sabz-ink'}`}>{time}</span>
              </li>
            )
          })}
        </ul>
      </div>
    )
  if (id === 'awaaz')
    return (
      <div className="xv-plate bg-blush text-ink">
        <div className="flex gap-1.5 text-lg" aria-hidden="true">
          <span className="grid size-8 place-items-center rounded-full bg-dhoop">👩‍👧</span>
          <span className="grid size-8 place-items-center rounded-full bg-paper/70">📺</span>
          <span className="grid size-8 place-items-center rounded-full bg-paper/70">😎</span>
        </div>
        <p className="mt-3 rounded-2xl rounded-tl-sm bg-paper p-3 text-[0.9rem] leading-snug font-extrabold">
          {t('xv.awaaz.line')}
        </p>
      </div>
    )
  return (
    <div className="xv-plate overflow-hidden !p-0 bg-neel text-paper">
      <div className="flex items-center gap-2 px-3 pt-3">
        <SunMeter score={8} band="high" still size={92} className="size-[92px] shrink-0" label="8/10" />
        <div className="min-w-0">
          <p className="text-[0.62rem] font-semibold text-paper/75">Dhulai score 8/10</p>
          <p className="text-[1.05rem] leading-[1.05] font-extrabold">{t('band.high')}</p>
        </div>
      </div>
      <div className="mt-2 grid grid-cols-2 gap-1.5 px-3">
        <p className="rounded-xl bg-dhoop px-2 py-1.5 text-ink">
          <span className="block text-[0.58rem] font-bold">{t('xv.meter.daalo')}</span>
          <span className="text-[0.95rem] font-extrabold">11:00</span>
        </p>
        <p className="rounded-xl bg-paper px-2 py-1.5 text-ink">
          <span className="block text-[0.58rem] font-bold">{t('xv.meter.utaaro')}</span>
          <span className="text-[0.95rem] font-extrabold">3:30</span>
        </p>
      </div>
      <div className="absolute inset-x-0 bottom-0">
        <Jaali />
      </div>
    </div>
  )
}
