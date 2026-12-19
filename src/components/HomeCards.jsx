// Small household cards on Today: dupatta (wind) alert, khidki (smog
// window), dhoop + the daily fun index. All numbers come from dayExtras()
// in lib/today.js; every sentence is in the persona's voice.
import { useI18n } from '../lib/i18n.js'
import { usePersona } from '../state/PersonaContext.jsx'
import { formatTime, spokenRange } from '../lib/time.js'
import AlertCard from './AlertCard.jsx'
import { SunIcon, WindIcon, WindowIcon } from './Icons.jsx'
import { reducedMotion, startDupattaGame } from './DupattaGame.jsx'

const VERDICT_STYLE = {
  open: 'bg-sabz text-paper',
  short: 'bg-narangi text-ink',
  closed: 'bg-mirch text-paper',
}

export function DupattaAlert({ wind, date }) {
  const { t } = useI18n()
  const { say, persona } = usePersona()
  if (!wind) return null
  return (
    <AlertCard icon={WindIcon} title={t('wind.title')}>
      <span key={persona} className="persona-swap block">{say('wind', { date })}</span>
      <span className="mt-1 block text-sm font-bold text-ink-soft">
        {t('wind.gust', { gust: wind.gust, time: formatTime(wind.time) })}
      </span>
      {!reducedMotion() && (
        <button
          type="button"
          onClick={startDupattaGame}
          className="tap mt-2 inline-flex items-center rounded-full bg-blush px-4 text-sm font-extrabold text-ink transition-transform active:scale-95"
        >
          {t('dupatta.btn')}
        </button>
      )}
    </AlertCard>
  )
}

export function KhidkiCard({ vent, date }) {
  const { t } = useI18n()
  const { say, persona } = usePersona()
  if (!vent) return null
  const range = spokenRange(vent.start, vent.end)
  return (
    <section className="card-quiet space-y-3" aria-labelledby="khidki-head">
      <div className="flex items-center gap-3">
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-neel-soft text-neel">
          <WindowIcon size={24} />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id="khidki-head" className="text-lg leading-tight font-extrabold">{t('khidki.title')}</h2>
          <span className={`mt-1 inline-block rounded-full px-3 py-0.5 text-sm font-extrabold ${VERDICT_STYLE[vent.verdict]}`}>
            {t(`khidki.v.${vent.verdict}`)}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-[1fr_auto] items-end gap-2 rounded-2xl bg-ink/[0.04] px-4 py-3">
        <div>
          <p className="text-xs font-bold text-ink-soft">
            {t(vent.verdict === 'closed' ? 'khidki.leastBad' : 'khidki.best')}
          </p>
          <p className="text-[1.6rem] leading-none font-extrabold tracking-tight tabular-nums">
            {t('time.range', { range })}
          </p>
        </div>
        <div className="text-right">
          <p className="text-xs font-bold text-ink-soft">{t('khidki.aqi')}</p>
          <p className="text-xl leading-none font-extrabold tabular-nums">{vent.aqi}</p>
        </div>
      </div>

      <p key={persona} className="persona-swap leading-snug font-semibold">
        {say(`khidki.${vent.verdict}`, { date, vars: { time: range } })}
      </p>
      <details className="group text-xs leading-relaxed text-ink-soft">
        <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-1 font-bold text-neel [&::-webkit-details-marker]:hidden">
          {t('khidki.more')}
          <span aria-hidden="true" className="transition-transform group-open:rotate-180">⌄</span>
        </summary>
        {/* the general smog note only where today's forecast agrees with it */}
        {Number(vent.start.slice(11, 13)) >= 10 && `${t('khidki.note')} `}
        {t('khidki.worst', { aqi: vent.worst })}. {t('khidki.source')}
      </details>
    </section>
  )
}

export function DhoopFunCard({ sun, fun, date }) {
  const { t } = useI18n()
  const { say, persona } = usePersona()
  return (
    <section className="card-quiet divide-y divide-ink/[0.07] !py-2" aria-label={`${t('dhoop.title')} · ${t('fun.title')}`}>
      <div className="flex gap-3 py-3">
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-dhoop-soft text-ink">
          <SunIcon size={24} />
        </span>
        <div className="min-w-0">
          <p className="text-xs font-bold text-ink-soft">{t('dhoop.title')}</p>
          <p className="text-lg leading-tight font-extrabold">
            {sun ? t('time.range', { range: spokenRange(sun.start, sun.end) }) : t('dhoop.none')}
            {sun && <span className="ml-1.5 text-sm font-bold text-ink-soft">{t('dhoop.temp', { temp: sun.temp })}</span>}
          </p>
          <p key={persona} className="persona-swap mt-0.5 text-sm leading-snug text-ink-soft">
            {sun ? say('dhoop', { date, vars: { time: spokenRange(sun.start, sun.end) } }) : say('dhoop.none', { date })}
          </p>
        </div>
      </div>

      {fun && (
        <div className="flex gap-3 py-3">
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-blush text-2xl" aria-hidden="true">
            {FUN_EMOJI[fun.key]}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-ink-soft">{t('fun.title')}</p>
            <p className="text-lg leading-tight font-extrabold">
              {t(`fun.${fun.key}`)}: {t(`fun.${fun.key}.${fun.level}`)}
            </p>
            <Meter score={fun.score} label={`${t(`fun.${fun.key}`)} ${fun.score}/10`} />
            <p key={persona} className="persona-swap mt-1 text-sm leading-snug text-ink-soft">
              {say(`${fun.key}.${fun.level}`, { date })}
            </p>
          </div>
        </div>
      )}
    </section>
  )
}

export const FUN_EMOJI = { pakoray: '😋', razaiNikalna: '🛌', chai: '☕' }

function Meter({ score, label }) {
  return (
    <div className="mt-1.5 flex items-center gap-2" role="img" aria-label={label}>
      <div className="flex flex-1 gap-[3px]" aria-hidden="true">
        {Array.from({ length: 10 }, (_, i) => (
          <span
            key={i}
            className={`bar h-2 flex-1 rounded-full ${i < score ? 'bg-dhoop' : 'bg-ink/10'}`}
            style={{ animationDelay: `${i * 30}ms` }}
          />
        ))}
      </div>
      <span className="text-xs font-extrabold tabular-nums">{score}/10</span>
    </div>
  )
}
