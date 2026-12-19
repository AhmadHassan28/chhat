import { useI18n } from '../lib/i18n.js'
import Placeholder from '../components/Placeholder.jsx'

export default function Pakistan() {
  const { t } = useI18n()
  return (
    <>
      <h1 className="pt-2 text-[2rem] leading-tight font-extrabold tracking-tight">{t('page.pakistan.title')}</h1>
      <Placeholder name="#pakistan" />
    </>
  )
}
