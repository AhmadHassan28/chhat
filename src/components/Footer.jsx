import { useI18n } from '../lib/i18n.js'

export default function Footer() {
  const { t } = useI18n()
  return (
    <footer className="mx-auto max-w-md px-6 pt-10 pb-32 text-center text-xs leading-relaxed text-ink-soft">
      <p>
        <a
          href="https://open-meteo.com/"
          target="_blank"
          rel="noopener noreferrer"
          className="font-bold text-ink underline decoration-dhoop decoration-[3px] underline-offset-4"
        >
          {t('footer.attribution')}
        </a>
      </p>
      <p className="mt-2">{t('footer.privacy')}</p>
      <p className="mt-1">
        {t('footer.made')} ☀️ ·{' '}
        <a href="https://github.com/AhmadHassan28/chhat" target="_blank" rel="noopener noreferrer" className="font-bold text-ink underline underline-offset-2">
          {t('footer.github')}
        </a>
      </p>
    </footer>
  )
}
