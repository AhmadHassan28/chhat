import { useI18n } from '../lib/i18n.js'
import { useData } from '../state/DataContext.jsx'

// Visible whenever we are NOT showing live data (CLAUDE.md §2.2).
export default function DemoBadge() {
  const { t } = useI18n()
  const { isDemo, isStale, forceDemo, refresh, setLocation, location } = useData()
  if (!isDemo && !isStale) return null
  const demo = isDemo
  return (
    <div
      role="status"
      className={`flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl px-4 py-3 text-sm ring-1 ${
        demo ? 'bg-dhoop-soft ring-dhoop/60' : 'bg-neel-soft ring-neel/20'
      }`}
    >
      <span className="shrink-0 rounded-full bg-ink px-2.5 py-0.5 text-[0.7rem] font-extrabold tracking-wide text-paper uppercase">
        {demo ? t('demo.badge') : t('stale.badge')}
      </span>
      <p className="order-last basis-full leading-snug text-ink">
        {demo ? (forceDemo ? t('demo.forced') : t('demo.explain')) : t('stale.explain')}
      </p>
      {forceDemo ? (
        <button
          type="button"
          onClick={() => setLocation(location)}
          className="tap -my-2 ml-auto shrink-0 font-bold text-neel underline underline-offset-4"
        >
          {t('demo.exit')}
        </button>
      ) : (
        <button
          type="button"
          onClick={refresh}
          className="tap -my-2 ml-auto shrink-0 font-bold text-neel underline underline-offset-4"
        >
          {t('today.refresh')}
        </button>
      )}
    </div>
  )
}
