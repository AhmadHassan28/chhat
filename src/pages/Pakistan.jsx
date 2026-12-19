import { useEffect, useMemo, useState } from 'react'
import { useI18n } from '../lib/i18n.js'
import { useData } from '../state/DataContext.jsx'
import { getNational, todayIn } from '../lib/api.js'
import { CITIES } from '../lib/location.js'
import { cityScores, formatPeople, GOOD_THRESHOLD, peopleWithGoodDhulai } from '../lib/national.js'
import { addMinutes, partsInTz, shortDate } from '../lib/time.js'
import { APP_URL } from '../lib/share.js'
import PakistanMap from '../components/PakistanMap.jsx'
import Jaali from '../components/Jaali.jsx'
import { ShareImageSheet } from '../components/ShareCard.jsx'
import Toast, { useToast } from '../components/Toast.jsx'

// Pakistan ki Chhat (CLAUDE.md §3 P1-4): 20 cities in one network call
// (cached 60 min, demo snapshot on failure), a map, champion and last
// place, the big number and a 9:16 ranking card.
const BAND_FILL = { high: 'bg-sabz', mid: 'bg-narangi', low: 'bg-mirch', none: 'bg-dhund' }
const TZ = 'Asia/Karachi'

export default function Pakistan() {
  const { t } = useI18n()
  const [nat, setNat] = useState(null)
  useEffect(() => {
    let alive = true
    getNational(CITIES).then((r) => alive && setNat(r))
    return () => {
      alive = false
    }
  }, [])

  return (
    <>
      <h1 className="pt-2 text-[2rem] leading-tight font-extrabold tracking-tight">{t('page.pakistan.title')}</h1>
      <p className="-mt-2 text-ink-soft">{t('pk.sub')}</p>
      {nat ? <PakistanContent nat={nat} /> : <PakistanSkeleton />}
    </>
  )
}

function PakistanContent({ nat }) {
  const { t, lang } = useI18n()
  const { setLocation } = useData()
  const [toast, showToast] = useToast()
  const today = todayIn(TZ)
  const tomorrow = addMinutes(`${today}T00:00`, 24 * 60).slice(0, 10)
  // After 5 PM the useful question is tomorrow's rooftop.
  const [which, setWhich] = useState(() => (partsInTz(TZ).h >= 17 ? 'kal' : 'aaj'))
  const date = which === 'kal' ? tomorrow : today
  const scores = useMemo(() => cityScores(nat.items, date), [nat, date])
  const [selected, setSelected] = useState(null)
  const [sharing, setSharing] = useState(false)

  if (scores.length === 0) return <PakistanSkeleton />
  const people = peopleWithGoodDhulai(scores, GOOD_THRESHOLD)
  const big = formatPeople(people, lang)
  const champ = scores[0]
  const last = scores[scores.length - 1]
  const lastKey = last.score >= GOOD_THRESHOLD ? 'allGood' : (last.villain ?? 'none')
  const dayWordLower = t(`pk.day.${which}`)
  const sel = scores.find((c) => c.city.name === selected)

  const facts = { which, date, big, people, champ, last, lastKey, dayWordLower, scores }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <DaySwitch value={which} onChange={setWhich} />
        {(nat.isDemo || nat.isStale) && (
          <span className="rounded-full bg-dhoop-soft px-3 py-1 text-xs font-bold">{t(nat.isDemo ? 'pk.demo' : 'pk.stale')}</span>
        )}
      </div>

      {/* Big number */}
      <section className="overflow-hidden rounded-[28px] bg-neel text-paper shadow-[0_18px_40px_-20px_rgb(14_26_107/0.7)]" aria-live="polite">
        <div className="p-5">
          {people > 0 ? (
            <p className="text-lg leading-snug font-bold">
              {t(`pk.big.${which}`)}{' '}
              <span className="block py-1 text-[3.2rem] leading-none font-extrabold tracking-tight text-dhoop">
                {big.value} {big.unit}
              </span>
              {t('pk.big.post')}
            </p>
          ) : (
            <p className="text-xl leading-snug font-extrabold">{t('pk.big.none')}</p>
          )}
          <p className="mt-3 text-xs leading-relaxed opacity-75">{t('pk.big.note')}</p>
        </div>
        <Jaali />
      </section>

      {/* Champion + last place */}
      <div className="grid gap-2">
        <Podium icon="🏆" label={t(`pk.champion.${which}`)} city={champ} />
        <Podium icon={lastKey === 'allGood' ? '☀️' : '🫠'} label={t('pk.last')} city={last} line={t(`pk.last.${lastKey}`, { day: dayWordLower })} muted />
      </div>

      {/* Map */}
      <section className="card !px-3" aria-labelledby="map-head">
        <h2 id="map-head" className="px-2 text-lg font-extrabold">{shortDate(date)} · {t('pk.tap')}</h2>
        <div className="mx-auto mt-2 max-w-[360px]">
          <PakistanMap scores={scores} selected={selected} onSelect={(n) => setSelected(n === selected ? null : n)} label={t('pk.map')} />
        </div>
        <Legend />
        {sel && (
          <div className="persona-swap mx-2 mt-3 flex items-center justify-between gap-3 rounded-2xl bg-ink px-4 py-3 text-paper">
            <div className="min-w-0">
              <p className="font-extrabold">{sel.city.name} · {sel.score}/10</p>
              <p className="text-sm opacity-80">{t(sel.band === 'none' ? 'week.band.none' : `band.${sel.band}`)}</p>
            </div>
            <a
              href="#today"
              onClick={() => setLocation(sel.city)}
              className="tap inline-flex shrink-0 items-center rounded-full bg-dhoop px-4 text-sm font-extrabold text-ink"
            >
              {t('pk.open')} →
            </a>
          </div>
        )}
        <p className="mt-3 px-2 text-xs text-ink-soft">{t('pk.mapNote')}</p>
      </section>

      {/* Ranking */}
      <section className="card !px-3" aria-labelledby="rank-head">
        <h2 id="rank-head" className="px-2 text-lg font-extrabold">{t('pk.rank')}</h2>
        <ol className="mt-1">
          {scores.map((c, i) => (
            <li key={c.city.name}>
              <button
                type="button"
                onClick={() => setSelected(c.city.name)}
                className={`grid w-full grid-cols-[1.6rem_1fr_4.5rem_2rem] items-center gap-2 rounded-xl px-2 py-1.5 text-left ${
                  selected === c.city.name ? 'bg-neel-soft' : ''
                }`}
              >
                <span className="text-sm font-bold text-ink-soft tabular-nums">{i + 1}</span>
                <span className="truncate font-bold">
                  {c.city.name}
                  {c.city.approximate && <span className="text-ink-soft" title="approx">*</span>}
                </span>
                <span className="h-2 overflow-hidden rounded-full bg-ink/10" aria-hidden="true">
                  <span className={`bar-x block h-full rounded-full ${BAND_FILL[c.band]}`} style={{ width: `${c.score * 10}%` }} />
                </span>
                <span className="text-right font-extrabold tabular-nums">{c.score}</span>
              </button>
            </li>
          ))}
        </ol>
      </section>

      <button type="button" className="btn btn-primary w-full" onClick={() => setSharing(true)}>
        <span aria-hidden="true">🖼️</span>
        {t('pk.share')}
      </button>
      {sharing && (
        <ShareImageSheet
          fileName={`chhat-pakistan-${date}.png`}
          shareText={`${t('page.pakistan.title')} · ${shortDate(date)}`}
          onClose={() => setSharing(false)}
          onToast={showToast}
          renderArt={(ref) => <RankingArt ref={ref} f={facts} t={t} />}
        />
      )}
      <Toast msg={toast} />
      <p className="px-2 text-center text-xs leading-relaxed text-ink-soft">{t('andaza.note')}</p>
    </div>
  )
}

function Podium({ icon, label, city, line, muted }) {
  return (
    <div className={`flex items-center gap-3 rounded-[20px] px-4 py-3 ${muted ? 'bg-blush' : 'bg-dhoop-soft'}`}>
      <span className="text-3xl" aria-hidden="true">{icon}</span>
      <div className="min-w-0">
        <p className="text-xs font-extrabold text-ink-soft">{label}</p>
        <p className="text-lg leading-tight font-extrabold">
          {city.city.name} {city.score}/10
          {line && <span className="font-bold text-ink-soft"> — {line}</span>}
        </p>
      </div>
    </div>
  )
}

function Legend() {
  const { t } = useI18n()
  const items = [
    ['high', '7–10'],
    ['mid', '4–6'],
    ['low', '1–3'],
    ['none', '0'],
  ]
  return (
    <ul className="mt-2 flex flex-wrap justify-center gap-x-3 gap-y-1 px-2 text-xs font-bold text-ink-soft">
      {items.map(([b, r]) => (
        <li key={b} className="inline-flex items-center gap-1.5">
          <span className={`inline-block size-2.5 rounded-full ${BAND_FILL[b]}`} />
          {r} · {t(b === 'none' ? 'week.band.none' : `band.${b}`)}
        </li>
      ))}
    </ul>
  )
}

function DaySwitch({ value, onChange }) {
  const { t } = useI18n()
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

// 360×640 ranking card → 1080×1920 PNG (same pipeline as the daily card).
function RankingArt({ ref, f, t }) {
  const rows = f.scores
  return (
    <div ref={ref} className="flex flex-col overflow-hidden bg-cream font-sans text-ink" style={{ width: 360, height: 640 }}>
      <div className="bg-neel px-5 pt-4 pb-3 text-paper">
        <div className="flex items-baseline justify-between">
          <p className="font-script text-[30px] leading-none text-dhoop">{t('app.name')}</p>
          <p className="text-[13px] font-bold opacity-80">{shortDate(f.date)}</p>
        </div>
        <p className="mt-1 text-[20px] leading-tight font-extrabold">{t('page.pakistan.title')}</p>
        {f.people > 0 ? (
          <p className="mt-1 text-[12px] leading-snug font-bold opacity-90">
            {t(`pk.big.${f.which}`)} <span className="text-[15px] font-extrabold text-dhoop">{f.big.value} {f.big.unit}</span> {t('pk.big.post')}
          </p>
        ) : (
          <p className="mt-1 text-[12px] font-bold">{t('pk.big.none')}</p>
        )}
      </div>

      <div className="flex items-center gap-2 px-4 pt-3">
        <div className="w-[150px] shrink-0">
          <PakistanMap scores={rows} compact label={t('pk.map')} />
        </div>
        <div className="min-w-0 space-y-2">
          <div className="rounded-2xl bg-dhoop-soft px-3 py-2">
            <p className="text-[10px] font-extrabold opacity-70">🏆 {t(`pk.champion.${f.which}`)}</p>
            <p className="text-[17px] leading-tight font-extrabold">{f.champ.city.name} {f.champ.score}/10</p>
          </div>
          <div className="rounded-2xl bg-blush px-3 py-2">
            <p className="text-[10px] font-extrabold opacity-70">{t('pk.last')}</p>
            <p className="text-[14px] leading-tight font-extrabold">{f.last.city.name} {f.last.score}/10</p>
            <p className="text-[11px] leading-snug font-bold opacity-80">{t(`pk.last.${f.lastKey}`, { day: f.dayWordLower })}</p>
          </div>
        </div>
      </div>

      <ol className="mx-4 mt-3 grid flex-1 grid-flow-col grid-cols-2 grid-rows-10 gap-x-3 rounded-2xl bg-paper px-3 py-2">
        {rows.map((c, i) => (
          <li key={c.city.name} className="flex items-center gap-1.5 text-[11.5px] leading-none">
            <span className="w-4 text-right font-bold opacity-50">{i + 1}</span>
            <span className={`inline-block size-2 shrink-0 rounded-full ${BAND_FILL[c.band]}`} />
            <span className="min-w-0 flex-1 truncate font-bold">{c.city.name}</span>
            <span className="font-extrabold tabular-nums">{c.score}</span>
          </li>
        ))}
      </ol>

      <div className="mt-3 flex shrink-0 items-end justify-between gap-3 bg-ink px-5 py-3.5 text-paper">
        <div className="min-w-0">
          <p className="text-[12px] font-extrabold text-dhoop">{t('share.footer')}</p>
          <p className="text-[16px] leading-tight font-extrabold whitespace-nowrap">{APP_URL}</p>
        </div>
        <p className="shrink-0 text-right text-[10px] leading-snug opacity-70">{t('share.data')}</p>
      </div>
    </div>
  )
}

function PakistanSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true">
      <div className="card skeleton h-40" />
      <div className="card skeleton h-72" />
    </div>
  )
}
