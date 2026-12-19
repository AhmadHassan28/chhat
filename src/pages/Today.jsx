import { lazy, Suspense, useMemo, useState } from 'react'
import Boundary from '../components/Boundary.jsx'
import SpeakButton from '../components/SpeakButton.jsx'
import ReminderButton from '../components/ReminderButton.jsx'
import { useI18n } from '../lib/i18n.js'
import { useData } from '../state/DataContext.jsx'
import { buildDayReports, dayExtras } from '../lib/today.js'
import { FABRIC_ORDER, simulateDrying, weekRazaiDay } from '../lib/drying.js'
import { useFeedback } from '../state/FeedbackContext.jsx'
import FeedbackPrompt from '../components/FeedbackPrompt.jsx'

// P2 replay is lazy-loaded (§11): its code arrives after the card is up.
const ReplayScene = lazy(() => import('../components/ReplayScene.jsx'))
import { currentHourIndex, formatClock, formatTime, partsInTz, spokenRange } from '../lib/time.js'
import CityPicker, { CityPrompt } from '../components/CityPicker.jsx'
import DemoBadge from '../components/DemoBadge.jsx'
import SunMeter from '../components/SunMeter.jsx'
import Jaali from '../components/Jaali.jsx'
import FabricRow from '../components/FabricRow.jsx'
import HourStrip from '../components/HourStrip.jsx'
import { RainIcon, REASON_ICONS, RefreshIcon, ShareIcon } from '../components/Icons.jsx'
import AlertCard from '../components/AlertCard.jsx'
import DeadlinePlanner from '../components/DeadlinePlanner.jsx'
import { usePersona } from '../state/PersonaContext.jsx'
import { PERSONA_EMOJI } from '../lib/personas.js'
import { shareSummary, shareText } from '../lib/share.js'
import ShareCard from '../components/ShareCard.jsx'
import TextForward from '../components/TextForward.jsx'
import Toast, { useToast } from '../components/Toast.jsx'
import { DhoopFunCard, DupattaAlert, FUN_EMOJI, KhidkiCard } from '../components/HomeCards.jsx'

export default function Today() {
  const { t } = useI18n()
  const { status, forecast } = useData()
  const ready = status === 'ready' && forecast
  const [cityOpen, setCityOpen] = useState(false)
  const [picked, setPicked] = useState(null)
  const { multipliers } = useFeedback()
  const built = useMemo(() => (forecast ? buildDayReports(forecast, multipliers) : null), [forecast, multipliers])
  const which = picked && built?.reports[picked] ? picked : built?.auto ?? 'aaj'

  return (
    <>
      <h1 className="pt-2 text-[2rem] leading-tight font-extrabold tracking-tight">
        {t(which === 'kal' ? 'page.today.titleKal' : 'page.today.title')}
      </h1>
      <div className="flex items-center justify-between gap-2">
        <CityPicker open={cityOpen} setOpen={setCityOpen} />
        {ready && <DaySwitch value={which} onChange={setPicked} hasKal={Boolean(built.reports.kal)} />}
      </div>
      <CityPrompt onOpen={() => setCityOpen(true)} />
      <DemoBadge />
      {ready && built.reports[which] ? (
        <TodayContent key={forecast.location.name + forecast.fetchedAt + which} r={built.reports[which]} which={which} nowStamp={built.nowStamp} />
      ) : (
        <TodaySkeleton />
      )}
    </>
  )
}

function TodayContent({ r, which, nowStamp }) {
  const { t } = useI18n()
  const { forecast, air } = useData()
  const extras = useMemo(() => dayExtras(forecast, air, r.date), [forecast, air, r.date])
  const headKey = `${which === 'kal' ? 'headlineKal' : 'headline'}.${r.band}`
  const summary = useShareSummary(r, headKey, nowStamp, extras)
  const [shareOpen, setShareOpen] = useState(false)
  const [toast, showToast] = useToast()
  const { say, persona } = usePersona()
  const bringTime = formatTime(r.bringInBy)
  const fb = useFeedback()
  // "Maine daal diye": only for today, while there is still time to dry.
  const canHang = which === 'aaj' && nowStamp < r.bringInBy && nowStamp.slice(11) >= '06:00'
  const hangNow = (fabric) => {
    const sim = simulateDrying(forecast.hours, nowStamp, fabric, fb.multipliers)
    if (!sim.finishTime) return showToast(t('fb.toastNo'))
    fb.hung({ fabric, start: nowStamp, predictedFinish: sim.finishTime, city: forecast.location.name })
    showToast(t('fb.toast', { time: formatTime(sim.finishTime) }))
  }

  return (
    <div className="space-y-4">
      <Hero
        r={r}
        headKey={headKey}
        onShare={() => setShareOpen(true)}
        remind={nowStamp < r.bringInBy && r.bestWindow ? { city: forecast.location.name, timezone: forecast.location.timezone, onDone: showToast } : null}
      />
      <FeedbackPrompt nowStamp={nowStamp} />

      {r.rainCapped && (
        <AlertCard icon={RainIcon} title={t('alert.rain')}>
          <span key={persona} className="persona-swap block">{say('rain', { date: r.date, vars: { time: bringTime } })}</span>
        </AlertCard>
      )}
      <DupattaAlert wind={extras.wind} date={r.date} />

      <DeadlinePlanner hours={forecast.hours} nowStamp={nowStamp} multipliers={fb.multipliers} />

      {/* Per fabric */}
      <section className="card" aria-labelledby="fabrics-head">
        <h2 id="fabrics-head" className="text-lg font-extrabold">{t('fabrics.title')}</h2>
        <p className="text-sm text-ink-soft">
          {t('fabrics.hint', { time: formatTime(r.bestWindow?.start ?? `${r.date}T11:00`) })}
        </p>
        <ul className="mt-1 divide-y divide-ink/[0.07]">
          {FABRIC_ORDER.map((f) => (
            <FabricRow
              key={f}
              fabric={f}
              result={r.perFabric[f]}
              date={r.date}
              which={which}
              hang={canHang ? { onLine: fb.active(f), onHang: () => hangNow(f) } : null}
            />
          ))}
        </ul>
      </section>

      {/* Hour strip */}
      <section className="card" aria-labelledby="strip-head">
        <h2 id="strip-head" className="mb-4 text-lg font-extrabold">{t('strip.title')}</h2>
        <HourStrip strip={r.strip} nowStamp={which === 'aaj' ? nowStamp : null} />
      </section>

      <Boundary>
      <Suspense fallback={<div className="card skeleton h-96" aria-hidden="true" />}>
        <ReplayScene
          hours={forecast.hours}
          date={r.date}
          hangAt={r.bestWindow?.start ?? `${r.date}T11:00`}
          day={forecast.days.find((d) => d.date === r.date)}
          multipliers={fb.multipliers}
        />
      </Suspense>
      </Boundary>

      <a href="#khel" className="tap flex items-center gap-3 rounded-2xl bg-neel-soft px-4 py-3 transition-transform active:scale-[0.98]">
        <span aria-hidden="true" className="text-2xl">🌧️</span>
        <span className="min-w-0 flex-1">
          <span className="block font-extrabold">{t('more.khel')}</span>
          <span className="block text-sm text-ink-soft">{t('khel.today')}</span>
        </span>
        <span aria-hidden="true" className="font-extrabold text-neel">→</span>
      </a>

      {/* The smaller household decisions: quieter, no card chrome */}
      <KhidkiCard vent={extras.vent} date={r.date} />
      <DhoopFunCard sun={extras.sun} fun={extras.fun} date={r.date} />

      <section className="space-y-3 rounded-[28px] bg-dhoop-soft p-5" aria-labelledby="share-head">
        <div>
          <h2 id="share-head" className="text-xl font-extrabold">{t('share.title')}</h2>
          <p className="text-sm text-ink-soft">{t('share.sub')}</p>
        </div>
        <ShareCard summary={summary} onToast={showToast} open={shareOpen} setOpen={setShareOpen} />
        <TextForward text={shareText(summary, t)} onDone={showToast} />
      </section>

      <NowFooter />
      <p className="px-2 text-center text-xs leading-relaxed text-ink-soft">{t('andaza.note')}</p>
      <Toast msg={toast} />
    </div>
  )
}

const HERO_PILL =
  'tap inline-flex items-center gap-1.5 rounded-full whitespace-nowrap bg-paper/12 px-3 text-sm font-bold ring-1 ring-paper/25 transition-colors hover:bg-paper/20'

// The hero is the rooftop sky: neel panel, the Dhoop-meter, the persona's
// verdict, when to hang and when to bring in, and a jaali parapet below.
function Hero({ r, headKey, onShare, remind }) {
  const { t } = useI18n()
  const { say, persona } = usePersona()
  const bringTime = formatTime(r.bringInBy)
  return (
    <section className="relative overflow-hidden rounded-[28px] bg-neel text-paper shadow-[0_18px_40px_-20px_rgb(14_26_107/0.7)]" aria-labelledby="score-head">
      <div className="space-y-4 px-5 pt-4 pb-5">
        <div className="flex items-center gap-3">
          <SunMeter score={r.score} band={r.band} label={`${t('score.label')}: ${r.score} ${t('score.outOf')}`} size={150} className="size-[118px] min-[360px]:size-[150px]" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-paper/75">{t('score.label')} {r.score}/10</p>
            <p className="mt-0.5 text-[1.65rem] leading-[1.05] font-extrabold tracking-tight">{t(`band.${r.band}`)}</p>
            <div className="mt-3 -ml-1 flex flex-wrap gap-2">
              <button type="button" onClick={onShare} className={HERO_PILL}>
                <ShareIcon size={16} />
                {t('hero.share')}
              </button>
              <SpeakButton text={say(headKey, { date: r.date })} className={HERO_PILL} />
            </div>
          </div>
        </div>

        <figure key={persona} className="persona-swap">
          <figcaption className="flex items-center gap-1.5 text-sm font-semibold text-paper/75">
            <span aria-hidden="true">{PERSONA_EMOJI[persona]}</span>
            {t(`persona.says.${persona}`)}
          </figcaption>
          <h2 id="score-head" className="mt-1 text-[1.4rem] leading-snug font-extrabold tracking-tight">
            {say(headKey, { date: r.date })}
          </h2>
        </figure>

        {r.bestWindow ? (
          <div className="grid grid-cols-2 gap-2">
            <PlanTile label={t('plan.daalo')} value={formatTime(r.bestWindow.start)} sub={t('plan.atShort')} tone="dhoop" />
            <PlanTile label={t('plan.utaaro')} value={bringTime} sub={t('plan.beforeShort')} tone="paper" />
          </div>
        ) : (
          <p className="rounded-2xl bg-paper/12 px-4 py-3 text-sm font-bold">{t('plan.noWindow')}</p>
        )}
        {remind && (
          <ReminderButton
            at={r.bringInBy}
            city={remind.city}
            timezone={remind.timezone}
            onDone={remind.onDone}
            className="tap flex w-full items-center justify-center gap-2 rounded-2xl bg-paper/12 px-4 text-sm font-extrabold ring-1 ring-paper/25 transition-colors hover:bg-paper/20 active:scale-[0.98]"
          />
        )}

        <ul className="flex flex-wrap gap-2" aria-label={t('reasons.title')}>
          {(r.reasons.length ? r.reasons : ['none']).map((key) => {
            const Icon = REASON_ICONS[key]
            const bad = ['nami', 'dhund', 'baarish'].includes(key)
            return (
              <li
                key={key}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-bold ${
                  bad ? 'bg-blush text-mirch-ink' : 'bg-paper/12 text-paper ring-1 ring-paper/20'
                }`}
              >
                {Icon && <Icon size={16} />}
                {t(`reason.${key}`)}
              </li>
            )
          })}
        </ul>
      </div>
      <Jaali />
    </section>
  )
}

// Everything both share formats need, for the shown day.
function useShareSummary(r, headKey, nowStamp, extras) {
  const { t, lang } = useI18n()
  const { forecast } = useData()
  const { say, persona } = usePersona()
  const razai = useMemo(() => weekRazaiDay(forecast.hours, forecast.days), [forecast])
  return useMemo(
    () =>
      shareSummary({
        report: r,
        cityName: forecast.location.name,
        razai,
        todayISO: nowStamp.slice(0, 10),
        lang,
        t,
        headline: say(headKey, { date: r.date }),
        personaLabel: t(`persona.says.${persona}`),
        extras: {
          khidki: extras.vent ? t(`khidki.share.${extras.vent.verdict}`, { time: spokenRange(extras.vent.start, extras.vent.end) }) : null,
          funIcon: extras.fun ? FUN_EMOJI[extras.fun.key] : null,
          fun: extras.fun ? `${t(`fun.${extras.fun.key}`)}: ${t(`fun.${extras.fun.key}.${extras.fun.level}`)}` : null,
        },
      }),
    // t and say change with lang and persona, which are listed
    [r, forecast, razai, nowStamp, lang, persona, headKey, extras],
  )
}

function DaySwitch({ value, onChange, hasKal }) {
  const { t } = useI18n()
  if (!hasKal) return null
  return (
    <div role="radiogroup" aria-label={t('day.switch')} className="relative grid w-fit grid-cols-2 rounded-full bg-ink/[0.06] p-1">
      <span
        aria-hidden="true"
        className="absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-full bg-paper shadow-sm transition-transform duration-[var(--dur-ui)] ease-[var(--ease-spring)]"
        style={{ transform: value === 'kal' ? 'translateX(100%)' : 'none' }}
      />
      {['aaj', 'kal'].map((d) => (
        <button
          key={d}
          type="button"
          role="radio"
          aria-checked={value === d}
          onClick={() => onChange(d)}
          className={`tap relative px-4 text-sm font-extrabold transition-colors ${value === d ? 'text-ink' : 'text-ink-soft'}`}
        >
          {t(`day.${d}`)}
        </button>
      ))}
    </div>
  )
}

function PlanTile({ label, value, sub, tone }) {
  return (
    <div className={`rounded-2xl px-4 py-3 text-ink ${tone === 'dhoop' ? 'bg-dhoop' : 'bg-paper'}`}>
      <p className="text-sm font-bold opacity-75">{label}</p>
      <p className="text-[1.9rem] leading-none font-extrabold tracking-tight tabular-nums">
        {value}
      </p>
      {sub && <p className="mt-1 text-sm font-bold opacity-80">{sub}</p>}
    </div>
  )
}

// Current conditions + last updated + refresh.
function NowFooter() {
  const { t } = useI18n()
  const { forecast, air, refresh, status } = useData()
  const tz = forecast.location.timezone
  const h = forecast.hours[currentHourIndex(forecast.hours, tz)]
  const aqi = air?.hours.find((x) => x.time === h.time)?.aqi
  const upd = partsInTz(tz, new Date(forecast.fetchedAt))
  const stats = [
    { k: 'today.temp', v: h.temp != null ? `${Math.round(h.temp)}°` : '–' },
    { k: 'today.humidity', v: h.rh != null ? `${h.rh}%` : '–' },
    { k: 'today.wind', v: h.wind != null ? Math.round(h.wind) : '–', unit: 'km/h' },
    { k: 'today.aqi', v: aqi ?? '–' },
  ]
  return (
    <section className="card !p-4" aria-label={t('today.now')}>
      <dl className="grid grid-cols-4 gap-2 text-center">
        {stats.map((s) => (
          <div key={s.k}>
            <dt className="text-[0.72rem] font-bold text-ink-soft">{t(s.k)}</dt>
            <dd className="text-base font-extrabold">
              {s.v}
              {s.unit && <span className="ml-0.5 text-[0.6rem] font-bold text-ink-soft">{s.unit}</span>}
            </dd>
          </div>
        ))}
      </dl>
      <div className="mt-3 flex items-center justify-between border-t border-ink/10 pt-2 text-sm">
        <span className="text-ink-soft">
          {t('today.updated')} {formatClock(upd.h, upd.m)}
        </span>
        <button
          type="button"
          onClick={refresh}
          disabled={status === 'loading'}
          className="tap -my-2 inline-flex items-center gap-1.5 rounded-full px-3 font-bold text-neel active:scale-95 disabled:opacity-50"
        >
          <RefreshIcon size={16} className={status === 'loading' ? 'animate-spin' : ''} />
          {t('today.refresh')}
        </button>
      </div>
    </section>
  )
}

function TodaySkeleton() {
  const { t } = useI18n()
  return (
    <div className="space-y-4" aria-busy="true" aria-label={t('today.loading')}>
      <div className="card flex items-center gap-4">
        <div className="skeleton size-[148px] !rounded-full" />
        <div className="flex-1 space-y-2">
          <div className="skeleton h-3 w-1/2" />
          <div className="skeleton h-6 w-full" />
          <div className="skeleton h-6 w-3/4" />
        </div>
      </div>
      <div className="card space-y-3">
        {[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-11" />)}
      </div>
    </div>
  )
}
