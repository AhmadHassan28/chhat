import { useI18n } from '../lib/i18n.js'
import Placeholder from '../components/Placeholder.jsx'

export default function Pakistan() {
  const { t } = useI18n()
  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-black text-navy">{t('page.pakistan.title')}</h1>
      <Placeholder name="#pakistan" />
    </section>
  )
}
