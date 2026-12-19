import { useI18n } from '../lib/i18n.js'

// Temporary friendly card for features not built yet. Never a blank screen.
export default function Placeholder({ name }) {
  const { t } = useI18n()
  return (
    <div className="card flex items-center gap-3 border-2 border-dashed !border-ink/15 bg-paper/70 text-sm text-ink-soft">
      <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-dhoop-soft text-lg" aria-hidden="true">
        🧺
      </span>
      <p>
        <span className="font-bold text-ink">{name}</span> · {t('placeholder.soon')}
      </p>
    </div>
  )
}
