import { useI18n } from '../lib/i18n.js'

export default function Footer() {
  const { t } = useI18n()
  return (
    <footer className="mx-auto max-w-md px-4 pt-8 pb-28 text-center text-xs leading-relaxed text-navy-soft">
      <p>
        <a
          href="https://open-meteo.com/"
          target="_blank"
          rel="noopener noreferrer"
          className="font-bold underline decoration-sun decoration-2 underline-offset-2"
        >
          {t('footer.attribution')}
        </a>
      </p>
      <p className="mt-1">{t('footer.privacy')}</p>
      <p className="mt-1">{t('footer.made')} ☀️</p>
    </footer>
  )
}
