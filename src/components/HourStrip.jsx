import { useI18n } from '../lib/i18n.js'
import { formatTime, toMinutes } from '../lib/time.js'
import { WEATHER_ICONS } from './Icons.jsx'

// 07:00–19:00, one bar per hour. Each row describes the PRECEDING hour, so
// the bar for "11" is labelled at its start (10–11 → shown at 10). We label
// bars by their start hour, which is what people mean by "10 baje".
export default function HourStrip({ strip, nowStamp }) {
  const { t } = useI18n()
  const max = Math.max(0.3, ...strip.map((s) => s.rate))
  const nowMin = nowStamp ? toMinutes(nowStamp) : null

  return (
    <div>
      <ol className="grid grid-cols-13 items-end gap-[3px]" aria-label={t('strip.title')}>
        {strip.map((s, i) => {
          const end = toMinutes(s.time)
          const startLabel = formatTime(addHour(s.time, -1))
          const isNow = nowMin != null && nowMin >= end - 60 && nowMin < end
          const Icon = WEATHER_ICONS[s.icon]
          const pct = Math.round((s.rate / max) * 100)
          const color =
            s.icon === 'rain' ? 'bg-mirch/70' : s.best ? 'bg-neel' : s.rate > 0.005 ? 'bg-sky' : 'bg-ink/10'
          return (
            <li key={s.time} className="flex flex-col items-center gap-1" aria-label={t('strip.aria', { time: startLabel, pct })}>
              <div className="relative flex h-24 w-full items-end">
                {isNow && (
                  <span className="absolute inset-x-0 -top-1 mx-auto size-2 rounded-full bg-dhoop ring-2 ring-paper" aria-hidden="true" />
                )}
                <div
                  className={`bar w-full rounded-t-[6px] rounded-b-[3px] ${color} ${isNow ? 'ring-2 ring-dhoop' : ''}`}
                  style={{ height: `${Math.max(4, pct)}%`, animationDelay: `${i * 30}ms` }}
                />
              </div>
              <Icon size={14} className={s.icon === 'rain' ? 'text-mirch-ink' : 'text-ink-soft'} />
              <span className={`text-[0.6rem] font-bold tabular-nums ${i % 2 ? 'invisible' : 'text-ink-soft'}`}>
                {startLabel.replace(':00', '')}
              </span>
            </li>
          )
        })}
      </ol>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-semibold text-ink-soft">
        <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-neel" />{t('strip.best')}</span>
        {nowMin != null && (
          <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-dhoop" />{t('strip.now')}</span>
        )}
        <span>{t('strip.legend')}</span>
      </div>
    </div>
  )
}

function addHour(stamp, n) {
  const [d, time] = stamp.split('T')
  const h = Number(time.slice(0, 2)) + n
  return `${d}T${String((h + 24) % 24).padStart(2, '0')}:00`
}
