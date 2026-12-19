import { useI18n } from '../lib/i18n.js'
import { formatTime, spokenTime } from '../lib/time.js'
import { halfHours } from '../lib/today.js'
import { FABRIC_ICONS } from './Icons.jsx'

// One fabric: icon, name, and "~2½ ghante · 12:24 tak" or "Aaj nahi sookhega".
// `hang` (today only, before bring-in time): { onLine: attempt | null, onHang }
// adds the "Maine daal diye" button that starts the feedback loop (§3 P1-5).
export default function FabricRow({ fabric, result, date, which, hang }) {
  const { t } = useI18n()
  const Icon = FABRIC_ICONS[fabric]
  const ok = result.dryToday
  const nextDay = !ok && result.finishTime && !result.finishTime.startsWith(date)

  return (
    <li className="py-3">
      <div className="flex items-center gap-3">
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
      </div>
      {hang && (
        <div className="mt-2 pl-14">
          {hang.onLine ? (
            <p className="persona-swap inline-flex min-h-9 items-center gap-1.5 rounded-full bg-sabz/12 px-3 text-xs font-bold text-sabz-ink">
              <span aria-hidden="true">📌</span>
              {t('fb.onLine', { start: spokenTime(hang.onLine.start), time: formatTime(hang.onLine.predictedFinish) })}
            </p>
          ) : (
            <button
              type="button"
              onClick={hang.onHang}
              className="tap inline-flex min-h-11 items-center gap-1.5 rounded-full border border-ink/15 px-4 text-sm font-bold text-ink active:bg-neel-soft"
            >
              <span aria-hidden="true">🧺</span>
              {t('fb.hung')}
            </button>
          )}
        </div>
      )}
    </li>
  )
}
