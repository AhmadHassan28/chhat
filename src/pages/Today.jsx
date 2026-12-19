import { useI18n } from '../lib/i18n.js'
import Placeholder from '../components/Placeholder.jsx'

export default function Today() {
  const { t } = useI18n()
  return (
    <>
      <h1 className="pt-2 text-[2rem] leading-tight font-extrabold tracking-tight">{t('page.today.title')}</h1>
      <Placeholder name="#today" />
    </>
  )
}
