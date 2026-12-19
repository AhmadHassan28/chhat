import { useI18n } from '../lib/i18n.js'
import Placeholder from '../components/Placeholder.jsx'

export default function Science() {
  const { t } = useI18n()
  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-black text-navy">{t('page.science.title')}</h1>
      <Placeholder name="#science" />
    </section>
  )
}
