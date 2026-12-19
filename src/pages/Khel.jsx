import { useEffect, useMemo, useRef, useState } from 'react'
import { useI18n } from '../lib/i18n.js'
import { readPref, writePref } from '../lib/prefs.js'
import { formatDecimalHour, spokenTime } from '../lib/time.js'
import { LEVELS, ITEMS, DRY_EPS, EVENING_LEAD_H, levelHours, appAdvice, result, rowAt, levelById } from '../lib/game.js'
import { hourlyDryingRate } from '../lib/drying.js'
import { startGame } from '../game/engine.js'

// "Kapre bachao" (#khel): a short rooftop game. Guddu hangs the washing; the
// real drying engine dries it; a rain alert comes an hour early — exactly
// what the Today card does for a real roof. Rules: src/lib/game.js.
const STARS_KEY = 'khel.stars'
const reduceMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
const SWATCH = { kurta: 'bg-[#FF8A6B]', tauliya: 'bg-dhoop', jeans: 'bg-[#3D5AD8]' }

export default function Khel() {
  const { t } = useI18n()
  const [levelId, setLevelId] = useState(null)
  const [stars, setStars] = useState(() => readPref(STARS_KEY, {}))
  const [round, setRound] = useState(0)

  const saveStars = (id, n) => {
    setStars((s) => {
      const next = { ...s, [id]: Math.max(n, s[id] ?? 0) }
      writePref(STARS_KEY, next)
      return next
    })
  }

  if (levelId) {
    const idx = LEVELS.findIndex((l) => l.id === levelId)
    const next = LEVELS[idx + 1]
    return (
      <Play
        key={levelId + round}
        level={levelById(levelId)}
        number={idx + 1}
        onStars={(n) => saveStars(levelId, n)}
        onRetry={() => setRound((r) => r + 1)}
        onNext={next ? () => setLevelId(next.id) : null}
        onMenu={() => setLevelId(null)}
      />
    )
  }

  return (
    <>
      <h1 className="pt-2 text-[2rem] leading-tight font-extrabold tracking-tight">{t('khel.title')}</h1>
      <p className="-mt-2 text-ink-soft">{t('khel.sub')}</p>
      <ol className="space-y-2.5">
        {LEVELS.map((l, i) => (
          <li key={l.id}>
            <button type="button" onClick={() => setLevelId(l.id)} className="card tap flex w-full items-center gap-3 !p-3.5 text-left transition-transform active:scale-[0.98]">
              <span aria-hidden="true" className="grid size-12 shrink-0 place-items-center rounded-2xl bg-neel-soft text-2xl">{l.emoji}</span>
              <span className="min-w-0 flex-1">
                <span className="block font-extrabold">
                  {i + 1}. {t(`khel.level.${l.id}`)}
                </span>
                <span className="block text-sm text-ink-soft">
                  {l.city} · {t(`khel.level.${l.id}.sub`)}
                </span>
              </span>
              <Stars n={stars[l.id] ?? 0} small />
            </button>
          </li>
        ))}
      </ol>
      <p className="card-quiet text-sm leading-relaxed">
        <span aria-hidden="true">🔬 </span>
        {t('khel.science')}{' '}
        <a href="#science" className="font-bold text-neel underline underline-offset-2">{t('khel.science.link')}</a>
      </p>
    </>
  )
}

function Stars({ n, small = false, pop = false }) {
  const { t } = useI18n()
  return (
    <span className={`flex shrink-0 gap-0.5 ${small ? 'text-lg' : 'text-4xl'}`} role="img" aria-label={t('khel.stars', { n })}>
      {[0, 1, 2].map((i) => (
        <span key={i} aria-hidden="true" className={`${i < n ? '' : 'opacity-25 grayscale'} ${pop && i < n ? 'khel-star' : ''}`} style={pop ? { animationDelay: `${150 + i * 220}ms` } : undefined}>
          ⭐
        </span>
      ))}
    </span>
  )
}

function weatherKey(hours, t, alert) {
  if (alert?.now) return 'rain'
  if (alert) return 'soon'
  const r = hourlyDryingRate(rowAt(hours, t)).reasons
  if (r.includes('dhund')) return 'fog'
  return 'sun'
}

function Play({ level, number, onStars, onRetry, onNext, onMenu }) {
  const { t } = useI18n()
  const hours = useMemo(() => levelHours(level), [level])
  const advice = useMemo(() => appAdvice(level, hours), [level, hours])
  const canvas = useRef(null)
  const game = useRef(null)
  const [hud, setHud] = useState(null)
  const [phase, setPhase] = useState('brief') // brief | play | paused | end
  const [end, setEnd] = useState(null)

  useEffect(() => {
    const reduced = reduceMotion()
    const g = startGame(canvas.current, {
      level,
      hours,
      reduced,
      labels: { dry: t('khel.float.dry'), collected: t('khel.float.in') },
      onHud: setHud,
      onEvent: (name) => {
        if (name === 'rainStart' && !reduced) navigator.vibrate?.(40)
      },
      onEnd: (state) => {
        const r = result(state)
        onStars(r.stars)
        setEnd(r)
        setPhase('end')
      },
    })
    g.pause()
    game.current = g
    window.__khel = g // lets the e2e test fast-forward a level
    return () => g.destroy()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const start = () => {
    setPhase('play')
    game.current?.resume()
  }
  const togglePause = () => {
    if (phase === 'play') {
      game.current?.pause()
      setPhase('paused')
    } else if (phase === 'paused') start()
  }

  const alert = hud?.alert
  const evening = hud && hud.t >= level.end - EVENING_LEAD_H && hud.items.some((i) => i.at === 'line')
  const wk = hud ? weatherKey(hours, hud.t, alert) : 'sun'
  const adviceRain = advice.rain.map(([a, b]) => `${spokenTime(`T${pad(a)}:00`)}–${spokenTime(`T${pad(b)}:00`)}`).join(', ')

  return (
    <>
      <div className="flex items-center justify-between gap-2 pt-2">
        <button type="button" onClick={onMenu} className="tap -ml-2 rounded-full px-2 font-bold text-neel">
          ← {t('khel.levels')}
        </button>
        {(phase === 'play' || phase === 'paused') && (
          <button type="button" onClick={togglePause} aria-pressed={phase === 'paused'} className="tap rounded-full bg-paper px-4 font-bold shadow-[0_0_0_1px_rgb(20_25_56/0.1)]">
            {phase === 'paused' ? `▶ ${t('khel.resume')}` : `⏸ ${t('khel.pause')}`}
          </button>
        )}
      </div>

      <section aria-labelledby="khel-head" className="relative overflow-hidden rounded-[24px] bg-neel text-paper shadow-[0_10px_30px_-18px_rgb(14_26_107/0.8)]">
        <div className="flex items-end justify-between gap-2 px-4 pt-3 pb-2">
          <div className="min-w-0">
            <h1 id="khel-head" className="truncate text-sm font-bold opacity-85">
              {number}. {t(`khel.level.${level.id}`)} · {level.city}
            </h1>
            <p className="text-[2rem] leading-none font-extrabold tabular-nums" aria-live="off">
              {formatDecimalHour(hud?.t ?? level.start)}
            </p>
          </div>
          <span className="rounded-full bg-paper/15 px-3 py-1 text-sm font-bold whitespace-nowrap">{t(`khel.wx.${wk}`)}</span>
        </div>
        <div className="relative">
          <canvas
            ref={canvas}
            className="block aspect-[6/5] w-full touch-manipulation select-none"
            role="img"
            aria-label={t('khel.canvas')}
          />
          <div aria-live="assertive" className="pointer-events-none absolute inset-x-2 top-2">
            {!alert && evening && phase !== 'end' && (
              <p className="khel-alert rounded-2xl bg-ink px-3 py-2 text-sm font-extrabold text-paper shadow-lg">
                {t('khel.alert.evening', { time: spokenTime(`T${pad(level.end)}:00`) })}
              </p>
            )}
            {alert && phase !== 'end' && (
              <p key={alert.now ? 'now' : 'soon'} className="khel-alert rounded-2xl bg-mirch px-3 py-2 text-sm font-extrabold text-paper shadow-lg">
                {alert.now ? t('khel.alert.now') : t('khel.alert.soon', { time: spokenTime(`T${pad(alert.start)}:00`) })}
              </p>
            )}
          </div>
          {phase === 'brief' && <Brief level={level} advice={advice} adviceRain={adviceRain} onStart={start} />}
          {phase === 'paused' && (
            <div className="absolute inset-0 grid place-items-center bg-neel-deep/55">
              <button type="button" onClick={start} className="btn btn-primary">▶ {t('khel.resume')}</button>
            </div>
          )}
        </div>
        {phase === 'end' && end && <End r={end} onRetry={onRetry} onNext={onNext} />}
      </section>

      <ul className="grid grid-cols-3 gap-2" aria-label={t('khel.items')}>
        {ITEMS.map(({ id }) => {
          const it = hud?.items.find((i) => i.id === id) ?? { at: 'basket', wet: 1, soaked: 0 }
          const busy = hud?.busy.includes(id)
          const dry = it.wet <= DRY_EPS
          const pct = dry ? 100 : Math.min(99, Math.round((1 - it.wet) * 100))
          const done = dry && it.at === 'basket'
          const label = busy ? t('khel.busy') : done ? t('khel.done') : it.at === 'line' ? t('khel.take') : t('khel.hang')
          const act = () => (it.at === 'line' ? game.current?.take(id) : game.current?.hang(id))
          return (
            <li key={id}>
              <button
                type="button"
                onClick={act}
                disabled={phase !== 'play' || busy || done}
                className={`tap flex w-full flex-col items-start gap-1 rounded-2xl px-2.5 py-2 text-left transition-transform active:scale-[0.96] disabled:active:scale-100 ${phase !== 'play' && !done ? 'opacity-60' : ''} ${
                  it.at === 'line' && alert ? 'bg-mirch text-paper' : done ? 'bg-sabz/15' : 'bg-paper shadow-[0_0_0_1px_rgb(20_25_56/0.08)]'
                }`}
              >
                <span className="flex w-full items-center gap-1.5">
                  <span aria-hidden="true" className={`size-3 shrink-0 rounded-full ${SWATCH[id]}`} />
                  <span className="truncate text-sm font-extrabold">{t(`khel.item.${id}`)}</span>
                </span>
                <span className="h-1.5 w-full overflow-hidden rounded-full bg-ink/10" aria-hidden="true">
                  <span className={`block h-full rounded-full ${dry ? 'bg-sabz' : 'bg-neel'}`} style={{ width: `${pct}%` }} />
                </span>
                <span className="text-xs font-bold">
                  {label}
                  <span className="sr-only"> · {t('khel.dryPct', { n: pct })}</span>
                </span>
              </button>
            </li>
          )
        })}
      </ul>
      <p className="text-center text-xs text-ink-soft">{t('khel.how')}</p>
    </>
  )
}

const pad = (n) => String(n).padStart(2, '0')

function Brief({ level, advice, adviceRain, onStart }) {
  const { t } = useI18n()
  return (
    <div className="absolute inset-0 flex items-end bg-gradient-to-t from-neel-deep/80 via-neel-deep/30 to-transparent p-3">
      <div className="khel-pop w-full rounded-[20px] bg-paper p-4 text-ink shadow-xl">
        <p className="text-xs font-bold text-neel">📱 {t('khel.advice')}</p>
        <ul className="mt-1.5 space-y-0.5 text-[15px] leading-snug font-extrabold">
          {advice.rain.length > 0 && <li className="text-mirch-ink">🌧️ {t('khel.advice.rain', { times: adviceRain })}</li>}
          {advice.start && <li>☀️ {t('khel.advice.start', { time: spokenTime(advice.start) })}</li>}
          {level.fog && <li>🌫️ {t('khel.advice.fog', { time: spokenTime(`T${pad(Math.ceil(level.fog[1]))}:00`) })}</li>}
          <li>🧺 {t('khel.advice.in', { time: advice.bringInBy ? spokenTime(advice.bringInBy) : '5' })}</li>
        </ul>
        <button type="button" onClick={onStart} className="btn btn-primary mt-3 w-full">
          ▶ {t('khel.start')}
        </button>
      </div>
    </div>
  )
}

function End({ r, onRetry, onNext }) {
  const { t } = useI18n()
  const title = r.stars === 3 ? (r.soaked ? 'khel.end.3wet' : 'khel.end.3') : r.stars === 0 ? 'khel.end.0' : 'khel.end.some'
  return (
    <div className="absolute inset-0 flex items-center bg-neel-deep/65 p-3">
      <div className="khel-pop w-full rounded-[20px] bg-paper p-4 text-center text-ink shadow-xl">
        <div className="flex justify-center">
          <Stars n={r.stars} pop />
        </div>
        <p className="mt-1 text-lg leading-tight font-extrabold">{t(title)}</p>
        <ul className="mt-2.5 flex flex-wrap justify-center gap-1.5 text-xs font-bold">
          {r.items.map((i) => (
            <li key={i.id} className={`rounded-full px-2.5 py-1 ${i.outcome === 'dry' ? 'bg-sabz/15 text-sabz-ink' : 'bg-mirch/12 text-mirch-ink'}`}>
              {t(`khel.item.${i.id}`)}: {t(`khel.out.${i.outcome}`)}
              {i.soaked > 0 && ` · 🌧️×${i.soaked}`}
            </li>
          ))}
        </ul>
        <p className="mt-2.5 text-sm leading-snug text-ink-soft">{t('khel.end.real')}</p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button type="button" onClick={onRetry} className="btn btn-ghost !px-3 whitespace-nowrap">↻ {t('khel.retry')}</button>
          {onNext ? (
            <button type="button" onClick={onNext} className="btn btn-primary !px-3 whitespace-nowrap">{t('khel.next')} →</button>
          ) : (
            <a href="#today" className="btn btn-primary !px-3 whitespace-nowrap">{t('khel.real')} →</a>
          )}
        </div>
      </div>
    </div>
  )
}
