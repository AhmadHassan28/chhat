import { useI18n } from '../lib/i18n.js'
import { formatTime } from '../lib/time.js'
import { halfHours } from '../lib/today.js'
import { FABRIC_ICONS } from './Icons.jsx'

// One fabric: icon, name, and "~2½ ghante · 12:24 tak" or "Aaj nahi sookhega".
export default function FabricRow({ fabric, result, date, which }) {
  const { t } = useI18n()
  const Icon = FABRIC_ICONS[fabric]
  const ok = result.dryToday
  const nextDay = !ok && result.finishTime && !result.finishTime.startsWith(date)

  return (
    <li className="flex items-center gap-3 py-3">
      <span
        className={`grid size-11 shrink-0 place-items-center rounded-2xl ${
          ok ? 'bg-neel text-paper' : 'bg-ink/[0.06] text-ink-soft'
        }`}
      >
        <Icon />
      </span>
      <div className="min-w-0 flex-1">
        <p className="leading-tight font-extrabold">{t(`fabric.${fabric}`)}</p>
        <p className="truncate text-xs text-ink-soft">{t(`fabric.${fabric}.sub`)}</p>
      </div>
      <div className="text-right">
        {ok ? (
          <>
            <p className="font-extrabold text-sabz-ink">{t('fabric.until', { time: formatTime(result.finishTime) })}</p>
            <p className="text-xs font-semibold text-ink-soft">{t('fabric.hours', { n: halfHours(result.hoursNeeded) })}</p>
          </>
        ) : (
          <>
            <p className="font-extrabold text-mirch-ink">{t(`fabric.notSameDay.${which}`)}</p>
            {nextDay && (
              <p className="text-xs font-semibold text-ink-soft">{t('fabric.nextDay', { time: formatTime(result.finishTime) })}</p>
            )}
          </>
        )}
      </div>
    </li>
  )
}
