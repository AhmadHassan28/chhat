import { useI18n } from '../lib/i18n.js'
import { useData } from '../state/DataContext.jsx'
import { currentHourIndex, formatTime, partsInTz, formatClock } from '../lib/time.js'
import CityPicker from '../components/CityPicker.jsx'
import DemoBadge from '../components/DemoBadge.jsx'

export default function Today() {
  const { t } = useI18n()
  const { status, forecast } = useData()
  return (
    <>
      <div className="flex items-end justify-between gap-3 pt-2">
        <h1 className="text-[2rem] leading-tight font-extrabold tracking-tight">{t('page.today.title')}</h1>
      </div>
      <CityPicker />
      <DemoBadge />
      {status === 'loading' || !forecast ? <SkeletonCard /> : <DataCheck />}
    </>
  )
}

// Temporary card (until Prompt 3): proves real normalized data is flowing.
function DataCheck() {
  const { t } = useI18n()
  const { forecast, air, refresh, status } = useData()
  const tz = forecast.location.timezone
  const i = currentHourIndex(forecast.hours, tz)
  const h = forecast.hours[i]
  const aqi = air?.hours.find((x) => x.time === h.time)?.aqi
  const day = forecast.days[0]
  const upd = partsInTz(tz, new Date(forecast.fetchedAt))
  const stats = [
    { k: 'today.temp', v: h.temp != null ? `${Math.round(h.temp)}°` : '–' },
    { k: 'today.humidity', v: h.rh != null ? `${h.rh}%` : '–' },
    { k: 'today.wind', v: h.wind != null ? Math.round(h.wind) : '–', unit: 'km/h' },
    { k: 'today.aqi', v: aqi ?? '–' },
  ]
  return (
    <section className="card space-y-4" aria-labelledby="now-title">
      <div className="flex items-baseline justify-between">
        <h2 id="now-title" className="text-lg font-extrabold">
          {t('today.now')} · {formatTime(h.time)}
        </h2>
        {day?.sunrise && (
          <p className="text-sm font-semibold text-ink-soft">
            {t('today.sun')} {formatTime(day.sunrise)}–{formatTime(day.sunset)}
          </p>
        )}
      </div>
      <dl className="grid grid-cols-4 gap-2">
        {stats.map((s) => (
          <div key={s.k} className="rounded-2xl bg-cream px-2 py-3 text-center">
            <dt className="text-[0.7rem] font-bold text-ink-soft uppercase">{t(s.k)}</dt>
            <dd className="mt-0.5 text-lg font-extrabold">
              {s.v}
              {s.unit && <span className="block text-[0.65rem] font-bold text-ink-soft">{s.unit}</span>}
            </dd>
          </div>
        ))}
      </dl>
      <p className="text-sm text-ink-soft">{t('today.dataCheck')}</p>
      <div className="flex items-center justify-between border-t border-ink/10 pt-3 text-sm">
        <span className="text-ink-soft">
          {t('today.updated')} {formatClock(upd.h, upd.m)}
        </span>
        <button
          type="button"
          onClick={refresh}
          disabled={status === 'loading'}
          className="tap -my-2 rounded-full px-3 font-bold text-neel transition-transform active:scale-95"
        >
          ↻ {t('today.refresh')}
        </button>
      </div>
    </section>
  )
}

function SkeletonCard() {
  const { t } = useI18n()
  return (
    <div className="card space-y-4" aria-busy="true" aria-label={t('today.loading')}>
      <div className="skeleton h-6 w-2/5" />
      <div className="grid grid-cols-4 gap-2">
        {[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-16" />)}
      </div>
      <div className="skeleton h-4 w-4/5" />
    </div>
  )
}
