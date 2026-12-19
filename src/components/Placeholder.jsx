import { useI18n } from '../lib/i18n.js'

// Temporary friendly card for features not built yet. Never a blank screen.
export default function Placeholder({ name }) {
  const { t } = useI18n()
  return (
    <div className="card border-2 border-dashed border-navy/15 bg-white/60 text-sm text-navy-soft">
      <span className="font-bold text-navy">{name}</span> · {t('placeholder.soon')}
    </div>
  )
}
