import { useMemo, useState } from 'react'
import { useI18n } from '../lib/i18n.js'
import { useData } from '../state/DataContext.jsx'
import { usePersona } from '../state/PersonaContext.jsx'
import { dayLaundryReport, weekRazaiDay } from '../lib/drying.js'
import { partsInTz, shortDate, weekdayName } from '../lib/time.js'
import { dayWord } from '../lib/share.js'
import { weekStreak } from '../lib/streak.js'
import CityPicker, { CityPrompt } from '../components/CityPicker.jsx'
import DemoBadge from '../components/DemoBadge.jsx'
import { CrownIcon, RainIcon } from '../components/Icons.jsx'

// Hafta (CLAUDE.md §3 P1-1): 7 days of dhulai score, rain warning, min/max,
// and the razai day (sun-airing, not washing) with a crown.
const BAND_FILL = { high: 'bg-sabz', mid: 'bg-narangi', low: 'bg-mirch', none: 'bg-dhund' }
const BAND_TEXT = { high: 'text-sabz-ink', mid: 'text-narangi-ink', low: 'text-mirch-ink', none: 'text-ink-soft' }

export default function Week() {
  const { t } = useI18n()
  const { status, forecast } = useData()
  const [cityOpen, setCityOpen] = useState(false)
  const ready = status === 'ready' && forecast
  return (
    <>
      <h1 className="pt-2 text-[2rem] leading-tight font-extrabold tracking-tight">{t('page.week.title')}</h1>
      <p className="-mt-2 text-ink-soft">{t('week.sub')}</p>
      <CityPicker open={cityOpen} setOpen={setCityOpen} />
      <CityPrompt onOpen={() => setCityOpen(true)} />
      <DemoBadge />
      {ready ? <WeekContent key={forecast.location.name + forecast.fetchedAt} forecast={forecast} /> : <WeekSkeleton />}
    </>
  )
}

function WeekContent({ forecast }) {
  const { t, lang } = useI18n()
  const { say, persona } = usePersona()
  const today = partsInTz(forecast.location.timezone).date
  const days = useMemo(
    () =>
      forecast.days
        .filter((d) => d.date >= today)
        .slice(0, 7)
        .map((d) => ({ day: d, r: dayLaundryReport(forecast.hours, d.date, {}, d) })),
    [forecast, today],
  )
  const razai = useMemo(() => weekRazaiDay(forecast.hours, days.map((x) => x.day)), [forecast, days])
  const streak = useMemo(() => weekStreak(days.map((x) => x.r.score)), [days])
  const label = (date) => dayWord(date, today, lang, t)
  // inside a sentence "Aaj"/"Kal" are lower case; weekday names stay capitalised
  const dayVar = (date) => (label(date) === weekdayName(date, lang) ? label(date) : label(date).toLowerCase())

  return (
    <div className="space-y-4">
      <section className="card relative overflow-hidden" aria-labelledby="razai-head">
        <div className="flex items-center gap-4">
          <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-dhoop text-ink shadow-[0_4px_0_var(--color-narangi)]">
            <CrownIcon size={30} />
          </span>
          <div className="min-w-0">
            <p id="razai-head" className="text-xs font-extrabold text-neel">{t('week.razai.title')}</p>
            {razai ? (
              <p className="text-[1.9rem] leading-none font-extrabold tracking-tight">
                {label(razai.date)}
                <span className="ml-2 text-base font-bold text-ink-soft">{shortDate(razai.date)}</span>
              </p>
            ) : (
              <p className="text-lg leading-snug font-extrabold">{t('week.razai.none')}</p>
            )}
          </div>
        </div>
        {razai && (
          <>
            <p className="mt-3 text-sm font-bold text-ink-soft">
              {t('week.razai.reason', { hours: razai.goodHours, rh: razai.avgRh })}
            </p>
            <p key={persona} className="persona-swap mt-2 text-[1.1rem] leading-snug font-extrabold">
              {capitalize(say('razaiDay', { date: today, vars: { day: dayVar(razai.date) } }))}
            </p>
          </>
        )}
        <p className="mt-3 rounded-2xl bg-dhoop-soft px-3 py-2 text-xs leading-relaxed font-semibold">{t('week.razai.note')}</p>
      </section>

      <section className="card !px-3" aria-labelledby="days-head">
        <h2 id="days-head" className="px-2 text-lg font-extrabold">{t('week.days')}</h2>
        <SunStreak streak={streak} days={days} label={label} />
        <ol className="stagger mt-1">
          {days.map(({ day, r }) => {
            const rain = Math.max(day.rainProbMax ?? 0, 0)
            const crowned = razai?.date === day.date
            return (
              <li
                key={day.date}
                className={`grid grid-cols-[6.3rem_1fr_3.6rem] items-center gap-3 rounded-2xl px-2 py-2.5 ${crowned ? 'bg-dhoop-soft/70' : ''}`}
              >
                <div className="min-w-0">
                  <p className="flex items-center gap-1 leading-tight font-extrabold">
                    {label(day.date)}
                    {crowned && <span aria-label={t('week.razai.title')}>👑</span>}
                  </p>
                  <p className="text-xs font-bold text-ink-soft">{shortDate(day.date)}</p>
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="w-9 text-lg leading-none font-extrabold tabular-nums">{r.score}</span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-ink/10" aria-hidden="true">
                      <div className={`bar-x h-full rounded-full ${BAND_FILL[r.band]}`} style={{ width: `${r.score * 10}%` }} />
                    </div>
                  </div>
                  <p className={`mt-0.5 truncate text-xs font-bold ${BAND_TEXT[r.band]}`}>
                    {t(r.band === 'none' ? 'week.band.none' : `band.${r.band}`)}
                    {(rain >= 30 || r.rainCapped) && (
                      <span className="ml-1.5 inline-flex items-center gap-0.5 rounded-full bg-blush px-1.5 text-mirch-ink">
                        <RainIcon size={12} />
                        {t('week.rain', { p: rain })}
                      </span>
                    )}
                  </p>
                </div>
                <p className="text-right text-sm font-bold tabular-nums">
                  <span>{Math.round(day.tMax)}°</span>
                  <span className="ml-1 text-ink-soft">{Math.round(day.tMin)}°</span>
                </p>
              </li>
            )
          })}
        </ol>
      </section>
      <p className="px-2 text-center text-xs leading-relaxed text-ink-soft">{t('andaza.note')}</p>
    </div>
  )
}

// Hafte ki dhoop: one sun per good laundry day, a cloud for the rest.
function SunStreak({ streak, days, label }) {
  const { t } = useI18n()
  return (
    <div className="mx-2 mt-2 mb-1 rounded-2xl bg-dhoop-soft px-3 py-2.5" aria-labelledby="streak-head">
      <div className="flex items-baseline justify-between gap-2">
        <p id="streak-head" className="text-xs font-extrabold text-ink-soft">{t('streak.title')}</p>
        {streak.bestRun >= 2 && <p className="text-xs font-extrabold text-sabz-ink">🔥 {t('streak.run', { n: streak.bestRun })}</p>}
      </div>
      <ol className="mt-1 flex justify-between" aria-label={t('streak.good', { good: streak.good, total: streak.total })}>
        {days.map(({ day }, i) => (
          <li key={day.date} className="flex flex-col items-center">
            <span className={`sun-pop text-[1.45rem] leading-none ${streak.marks[i] ? '' : 'opacity-45 grayscale'}`} style={{ animationDelay: `${i * 60}ms` }} aria-hidden="true">
              {streak.marks[i] ? '☀️' : '☁️'}
            </span>
            <span className="mt-0.5 text-[0.62rem] font-bold text-ink-soft" aria-hidden="true">{i < 2 ? label(day.date) : day.date.slice(8).replace(/^0/, "")}</span>
          </li>
        ))}
      </ol>
      <p className="mt-1 text-sm font-extrabold">
        {streak.good ? t('streak.good', { good: streak.good, total: streak.total }) : t('streak.none')}
      </p>
    </div>
  )
}

function WeekSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true">
      <div className="card skeleton h-36" />
      <div className="card space-y-3">
        {Array.from({ length: 7 }, (_, i) => <div key={i} className="skeleton h-10" />)}
      </div>
    </div>
  )
}

const capitalize = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s)
