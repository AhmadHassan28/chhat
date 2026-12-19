import { useI18n } from '../lib/i18n.js'

export default function Landing() {
  const { t } = useI18n()
  return (
    <section className="space-y-5">
      <div className="pt-4">
        <h1 className="text-[2.6rem] leading-[1.05] font-black tracking-tight text-navy">
          {t('app.tagline')}
        </h1>
        <p className="mt-3 text-base leading-relaxed text-navy-soft">{t('app.subTagline')}</p>
      </div>
      <div className="flex flex-wrap gap-3">
        <a
          href="#today"
          className="tap inline-flex items-center rounded-full bg-navy px-6 font-bold text-cream shadow-lg transition hover:-translate-y-0.5"
        >
          {t('page.landing.cta')} →
        </a>
        <a
          href="#today"
          className="tap inline-flex items-center rounded-full bg-white/80 px-6 font-bold text-navy shadow-sm"
        >
          {t('page.landing.demo')}
        </a>
      </div>
    </section>
  )
}
